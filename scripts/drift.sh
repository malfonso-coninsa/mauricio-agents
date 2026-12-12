#!/usr/bin/env bash
# What is installed or remembered that is NOT in mauricio-agents?
#
# Usage: scripts/drift.sh <project>     (read-only: it changes nothing)
#
# mauricio-agents is the only source of team rules. This lists everything that could
# have drifted from it: uncommitted edits here, global files that don't point here,
# the project's synced copy, the HQ team (roles, skills, network access), and the
# rules agents saved in their own memory. Each finding is a candidate for a proposal
# (a "Propuesta mauricio-agents" note in Inkdrop Coninsa/_Equipo) or for deletion.
set -uo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT="$(cd "${1:?usage: drift.sh <project>}" && pwd)"
NAME="$(basename "$PROJECT")"

section() { printf '\n== %s\n' "$1"; }

section "1. mauricio-agents itself (must be clean and pushed)"
git -C "$REPO" status --short | sed 's/^/  uncommitted: /'
git -C "$REPO" log --oneline origin/main..HEAD 2>/dev/null | sed 's/^/  not pushed: /'
echo "  version: $(git -C "$REPO" describe --tags --always)"

section "2. Global files (must point into mauricio-agents)"
for f in ~/.claude/CLAUDE.md ~/.claude/skills/*; do
  [[ -e "$f" || -L "$f" ]] || continue
  target="$(readlink -f "$f")"
  [[ "$target" == "$REPO"* ]] || echo "  not from the repo: $f"
done

section "3. Project copy ($NAME)"
synced="$(cat "$PROJECT/.agents/skills/.mauricio-agents-version" 2>/dev/null || echo none)"
echo "  synced version: $synced"
if [[ -d "$PROJECT/scripts/checks" ]]; then
  diff -rq "$REPO/templates/project/scripts/checks" "$PROJECT/scripts/checks" | sed 's/^/  checks differ: /'
fi
for f in CLAUDE.local.md .claude/settings.local.json; do
  [[ -e "$PROJECT/$f" ]] && echo "  local file with possible rules: $f"
done
git -C "$PROJECT" status --short -- .jsmhq .claude .agents scripts/checks eslint.config.mjs coninsa.checks.json CLAUDE.md \
  | sed 's/^/  uncommitted in the project: /'

section "4. HQ team (roles, skills, network access)"
python3 "$REPO/scripts/hq-team.py" --check "$PROJECT"

section "5. Agent memories (rules belong in mauricio-agents, not here)"
found=0
for dir in ~/.claude/projects/*"$NAME"*/memory; do
  [[ -d "$dir" ]] || continue
  for f in "$dir"/*.md; do
    [[ "$(basename "$f")" == "MEMORY.md" ]] && continue
    found=1
    type="$(grep -m1 -E '^\s*type:' "$f" | sed -E 's/.*type:\s*//')"
    desc="$(grep -m1 -E '^description:' "$f" | sed -E 's/^description:\s*//; s/^"//; s/"$//')"
    echo "  [$type] $f"
    echo "         $desc"
  done
done
[[ $found -eq 0 ]] && echo "  none"
echo
echo "Memory types: feedback = a rule someone taught the agent (propose it for mauricio-agents);"
echo "project = a fact or status of this project (fine to keep while it is true)."
