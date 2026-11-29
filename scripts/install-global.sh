#!/usr/bin/env bash
# Installs the "Mauricio" brain globally for your own Claude Code sessions
# (and for Mauro, who runs in Local mode in JSM HQ).
#
# - ~/.claude/CLAUDE.md            -> <repo>/CLAUDE.md
# - ~/.agents/skills/<skill>       -> <repo>/skills/<skill>
# - ~/.claude/skills/<skill>       -> ../../.agents/skills/<skill>   (your existing pattern)
#
# Symlinks, so editing the repo updates every session. Existing files are backed up
# with a .bak-<timestamp> suffix; skills you installed with `npx skills` are untouched.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STAMP="$(date +%Y%m%d%H%M%S)"

backup_if_real() {
  # Moves a real file/folder out of the way; leaves symlinks to be replaced.
  local target="$1"
  if [[ -e "$target" && ! -L "$target" ]]; then
    mv "$target" "$target.bak-$STAMP"
    echo "  backed up $target -> $target.bak-$STAMP"
  fi
}

mkdir -p "$HOME/.claude/skills" "$HOME/.agents/skills"

echo "CLAUDE.md"
backup_if_real "$HOME/.claude/CLAUDE.md"
ln -sfn "$REPO/CLAUDE.md" "$HOME/.claude/CLAUDE.md"
echo "  ~/.claude/CLAUDE.md -> $REPO/CLAUDE.md"

echo "Skills"
for dir in "$REPO"/skills/*/; do
  name="$(basename "$dir")"
  backup_if_real "$HOME/.agents/skills/$name"
  ln -sfn "$REPO/skills/$name" "$HOME/.agents/skills/$name"
  backup_if_real "$HOME/.claude/skills/$name"
  ln -sfn "../../.agents/skills/$name" "$HOME/.claude/skills/$name"
  echo "  $name"
done

echo
echo "Done. Check with:"
echo "  find -L ~/.claude/skills -maxdepth 2 -name SKILL.md -printf '%h\\n' | sort"
