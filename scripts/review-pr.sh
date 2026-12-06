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
#   3. Runs the team verification (scripts/checks/verify.sh) and refuses an agent branch that
#      changes the rules it is checked against. This is the gate: nothing runs on GitHub.
#   4. When you quit Neovim, asks: merge / request changes / leave it.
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

TITLE="$(gh pr view "$PR" --json title -q .title)"
BASE="$(gh pr view "$PR" --json baseRefName -q .baseRefName)"

gh pr checkout "$PR"
git fetch --quiet origin "$BASE"
MERGE_BASE="$(git merge-base "origin/$BASE" HEAD)"

# Gate: the agent's branch must not change the team rules, and verification must pass.
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
VERIFY_OK=1
RULES_CHANGED="$(git diff --name-only "$MERGE_BASE" HEAD -- scripts/checks .claude .agents \
  eslint.config.mjs coninsa.checks.json .coderabbit.yaml CLAUDE.md)"
if [[ -n "$RULES_CHANGED" && "$BRANCH" =~ ^[a-z]+/(nana|camilin)- ]]; then
  echo "!! This agent branch changes the team rules (only Mauricio changes them):"
  sed 's/^/     /' <<<"$RULES_CHANGED"
  VERIFY_OK=0
elif [[ -f scripts/checks/verify.sh ]]; then
  if [[ ! -d node_modules ]] || ! git diff --quiet "$MERGE_BASE" HEAD -- package-lock.json; then
    echo "Installing dependencies (npm ci)..."
    npm ci --no-audit --no-fund >/dev/null
  fi
  echo "Verifying PR #$PR..."
  bash scripts/checks/verify.sh || VERIFY_OK=0
else
  echo "(no scripts/checks/verify.sh in this project yet: run sync-project.sh)"
fi

echo
echo "PR #$PR: $TITLE  (base: $BASE)"
gh pr view "$PR" --json body -q .body | head -n 40
echo
read -r -p "Press Enter to open Neovim..." _

nvim -c "CodeDiff $MERGE_BASE HEAD"

# Strip a leading "[T-12] " so the squash commit is a pure Conventional Commit.
SUBJECT="$(sed -E 's/^\[[^]]+\][[:space:]]*//' <<<"$TITLE") (#$PR)"

echo
echo "Squash commit subject would be:"
echo "  $SUBJECT"
read -r -p "[m]erge, [c]omment / request changes, anything else to leave it: " choice

case "$choice" in
m | M)
  if [[ "$VERIFY_OK" -eq 0 ]]; then
    read -r -p "Verification failed or the rules changed. Type 'merge anyway' to merge: " sure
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
