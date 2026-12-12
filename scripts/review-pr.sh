#!/usr/bin/env bash
# Review an agent's PR in Neovim (codediff), then optionally squash-merge it with a clean
# Conventional Commit subject.
#
# Usage (inside the project repo):
#   review-pr <pr-number>
#
# Steps:
#   1. Checks out the PR branch (gh pr checkout).
#   2. Opens Neovim with :CodeDiff between the merge-base and HEAD, so you see exactly
#      what the PR changes (not unrelated commits on the base branch).
#   3. The gate: CodeRabbit must have reviewed the PR's latest commit (not skipped it), an agent
#      branch must not change the rules it is checked against nor a module that is not the
#      active one, and the team verification (scripts/checks/verify.sh) must pass. Nothing
#      runs on GitHub. Projects with modules and zones also get the active module and one
#      warning per zone the PR touches, right before Neovim.
#   4. When you quit Neovim, a PR title that is not `[ID] type(scope): description` must be
#      corrected first (it is updated on GitHub). Then it asks: merge / request changes / leave it.
#      Merge = squash with subject "<conventional header> (#N)", "[TASK-ID] " removed,
#      so your base branch keeps one clean commit per PR. HQ still sees the PR as merged
#      and marks the task done.
#
# Sandbox projects: the Sandbox only deploys commits authored by
# infraestructura@coninsa.co. Set it once in that repo and the merge commit uses it:
#   git config coninsa.mergeEmail infraestructura@coninsa.co
#   git config user.email infraestructura@coninsa.co
set -euo pipefail

PR="${1:?usage: review-pr <pr-number>}"

# Your own uncommitted work travels with gh pr checkout and could end up in the review.
DIRTY="$(git status --porcelain)"
if [[ -n "$DIRTY" ]]; then
  echo "Note: your working tree has uncommitted changes (they are not part of PR #$PR):"
  sed 's/^/     /' <<<"$DIRTY"
  echo "     The checks only judge the PR's commits; commit or stash these when you can."
fi

TITLE="$(gh pr view "$PR" --json title -q .title)"
BASE="$(gh pr view "$PR" --json baseRefName -q .baseRefName)"
HEAD_BRANCH="$(gh pr view "$PR" --json headRefName -q .headRefName)"

# PR title (v0.12.0): the squash commit takes it. An agent's PR must name its task.
TITLE_CHECK="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/.." && pwd)/templates/project/scripts/checks/check-pr-title.mjs"
TITLE_ARGS=()
[[ "$HEAD_BRANCH" =~ ^[a-z]+/(nana|camilin)- ]] && TITLE_ARGS=(--require-id)
title_ok() { node "$TITLE_CHECK" "${TITLE_ARGS[@]}" "$1" >/dev/null; }

gh pr checkout "$PR"
git fetch --quiet origin "$BASE"
MERGE_BASE="$(git merge-base "origin/$BASE" HEAD)"

VERIFY_OK=1

# Gate 1: CodeRabbit reviewed the PR's LATEST commit (check-runs are per commit). A finished
# check-run is not enough: CodeRabbit also finishes as "skipped", without reading the code.
HEAD_SHA="$(gh pr view "$PR" --json headRefOid -q .headRefOid)"
CR_STATUS="$(gh api "repos/{owner}/{repo}/commits/$HEAD_SHA/check-runs" \
  -q '[.check_runs[] | select(.name | test("coderabbit"; "i")) | if .status == "completed" then "completed:\(.conclusion)" else .status end] | first // empty' 2>/dev/null || true)"
if [[ -z "$CR_STATUS" ]]; then
  CR_STATUS="$(gh api "repos/{owner}/{repo}/commits/$HEAD_SHA/status" \
    -q '[.statuses[] | select(.context | test("coderabbit"; "i")) | .state] | first // "missing"' 2>/dev/null || echo "unknown")"
fi
case "$CR_STATUS" in
completed:success | success) echo "CodeRabbit: reviewed the latest commit ${HEAD_SHA:0:7}." ;;
completed:*)
  echo "!! CodeRabbit did not review the latest commit ${HEAD_SHA:0:7} (result: ${CR_STATUS#completed:})."
  echo "   Read its comment on the PR. If it only moves files, there may be nothing to review;"
  echo "   otherwise comment '@coderabbitai full review', then run review-pr again."
  VERIFY_OK=0 ;;
missing)
  echo "!! CodeRabbit has no review on the latest commit ${HEAD_SHA:0:7} (drafts are not reviewed: mark it ready)."
  VERIFY_OK=0 ;;
*)
  echo "!! CodeRabbit has not finished the latest commit ${HEAD_SHA:0:7} (status: $CR_STATUS)."
  echo "   Wait for its review, or comment '@coderabbitai review', then run review-pr again."
  VERIFY_OK=0 ;;
esac

# Gate 2: the agent's branch must not change the team rules, and verification must pass.
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
RULES_CHANGED="$(git diff --name-only "$MERGE_BASE" HEAD -- scripts/checks .claude .agents \
  eslint.config.mjs coninsa.checks.json .coderabbit.yaml ':(glob)**/CLAUDE.md')"
SCOPE_REPORT=""
if [[ -n "$RULES_CHANGED" && "$BRANCH" =~ ^[a-z]+/(nana|camilin)- ]]; then
  echo "!! This agent branch changes the team rules (only Mauricio changes them):"
  sed 's/^/     /' <<<"$RULES_CHANGED"
  VERIFY_OK=0
elif [[ -f scripts/checks/verify.sh ]]; then
  if [[ ! -d node_modules ]] || ! git diff --quiet "$MERGE_BASE" HEAD -- package-lock.json; then
    echo "Installing dependencies (npm ci)..."
    npm ci --no-audit --no-fund >/dev/null
  elif [[ -f prisma/schema.prisma ]]; then
    # npm ci regenerates the Prisma client (postinstall); without it, the client in
    # node_modules may come from another schema and break tsc and the tests.
    echo "Generating the Prisma client for this branch..."
    CHECKPOINT_DISABLE=1 npx --no-install prisma generate >/dev/null || VERIFY_OK=0
  fi
  # Judge the PR with the CURRENT team rules of the base branch, not the copy the branch
  # carried when it was created (safe: the guard above proved the PR didn't change them).
  RULE_FILES=(scripts/checks eslint.config.mjs coninsa.checks.json)
  if [[ -z "$RULES_CHANGED" ]]; then
    git checkout "origin/$BASE" -- "${RULE_FILES[@]}" 2>/dev/null \
      && echo "Rules: using the team rules from origin/$BASE."
  fi
  # Modules and zones (v0.10.0): the active module and what the PR touches, shown before
  # Neovim. Changing a module that isn't active is refused, like changing the rules.
  if [[ -f scripts/checks/scope-report.mjs ]]; then
    SCOPE_RC=0
    SCOPE_REPORT="$(CHECK_COMMITTED_ONLY=1 CHECK_BASE="origin/$BASE" node scripts/checks/scope-report.mjs)" || SCOPE_RC=$?
    if [[ "$SCOPE_RC" -eq 3 && "$BRANCH" =~ ^[a-z]+/(nana|camilin)- ]]; then
      echo "!! This agent branch changes a module that is not the active one."
      VERIFY_OK=0
    fi
  fi
  echo "Verifying PR #$PR..."
  CHECK_COMMITTED_ONLY=1 CHECK_BASE="origin/$BASE" bash scripts/checks/verify.sh || VERIFY_OK=0
  # Put the PR's own files back, so the branch is exactly as the author pushed it.
  git reset -q HEAD -- "${RULE_FILES[@]}" 2>/dev/null || true
  git checkout -q HEAD -- "${RULE_FILES[@]}" 2>/dev/null || true
  git clean -fdq -- scripts/checks 2>/dev/null || true
else
  echo "(no scripts/checks/verify.sh in this project yet: run sync-project.sh)"
fi

echo
echo "PR #$PR: $TITLE  (base: $BASE)"
title_ok "$TITLE" || node "$TITLE_CHECK" "${TITLE_ARGS[@]}" "$TITLE" || true
gh pr view "$PR" --json body -q .body | head -n 40
if [[ -n "$SCOPE_REPORT" ]]; then
  echo
  echo "$SCOPE_REPORT"
fi
echo
read -r -p "Press Enter to open Neovim..." _

nvim -c "CodeDiff $MERGE_BASE HEAD"

# A wrong title is fixed on GitHub before anything else: it becomes the commit on the base branch.
while ! title_ok "$TITLE"; do
  echo
  echo "!! The PR title does not follow [ID] type(scope): description."
  read -r -p "Corrected title (Enter leaves the PR as it is, without merging): " NEW_TITLE
  [[ -n "$NEW_TITLE" ]] || { echo "Left PR #$PR open."; exit 0; }
  if title_ok "$NEW_TITLE"; then
    gh api -X PATCH "repos/{owner}/{repo}/pulls/$PR" -f title="$NEW_TITLE" >/dev/null
    TITLE="$NEW_TITLE"
    echo "Title updated on GitHub."
  else
    node "$TITLE_CHECK" "${TITLE_ARGS[@]}" "$NEW_TITLE" || true
  fi
done

# Strip a leading "[T-12] " so the squash commit is a pure Conventional Commit.
SUBJECT="$(sed -E 's/^\[[^]]+\][[:space:]]*//' <<<"$TITLE") (#$PR)"

echo
echo "Squash commit subject would be:"
echo "  $SUBJECT"
read -r -p "[m]erge, [c]omment / request changes, anything else to leave it: " choice

case "$choice" in
m | M)
  if [[ "$VERIFY_OK" -eq 0 ]]; then
    read -r -p "The gate failed (CodeRabbit, team rules or verification). Type 'merge anyway' to merge: " sure
    [[ "$sure" == "merge anyway" ]] || { echo "Not merged."; exit 1; }
  fi
  MERGE_EMAIL="$(git config --get coninsa.mergeEmail || true)"
  if [[ -n "$MERGE_EMAIL" ]]; then
    gh pr merge "$PR" --squash --delete-branch --subject "$SUBJECT" --author-email "$MERGE_EMAIL" --body ""
  else
    gh pr merge "$PR" --squash --delete-branch --subject "$SUBJECT"
  fi
  git switch "$BASE" && git pull --ff-only origin "$BASE"
  echo "Merged. Tell Mauro: \"PR #$PR merged, write the lesson to Inkdrop.\""
  ;;
c | C)
  gh pr review "$PR" --request-changes
  echo "Your review comments go back to the author through HQ."
  ;;
*)
  echo "Left PR #$PR open."
  ;;
esac
