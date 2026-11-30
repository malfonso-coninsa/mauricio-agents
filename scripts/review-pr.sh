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
#   3. When you quit Neovim, asks: merge / request changes / leave it.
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
    MERGE_EMAIL="$(git config --get coninsa.mergeEmail || true)"
    if [[ -n "$MERGE_EMAIL" ]]; then
      gh pr merge "$PR" --squash --delete-branch --subject "$SUBJECT" --author-email "$MERGE_EMAIL"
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
