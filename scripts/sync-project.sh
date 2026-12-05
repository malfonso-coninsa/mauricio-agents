#!/usr/bin/env bash
# Copies the team's skills INTO a project so sandboxed agents (Nana, Camilin) can read them.
#
# Why copies and not symlinks to ~/.agents: JSM HQ clones your local repo into a Docker
# Sandbox. The sandbox cannot see your home folder, and only committed files are cloned.
# So the skills must be real files committed in the project.
#
# Layout written:
#   <project>/.agents/skills/<skill>/...            real files
#   <project>/.claude/skills/<skill> -> ../../.agents/skills/<skill>
#
# Usage:
#   scripts/sync-project.sh <project-path>
#
# Every project gets the same team skills (Coninsa standard, conventions, QA) and the
# team's CodeRabbit config (.coderabbit.yaml) if it doesn't have one yet.
# No third-party design or animation skills: Coninsa's standard is the only design source.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT="${1:?usage: sync-project.sh <project-path>}"
PROJECT="$(cd "$PROJECT" && pwd)"
shift

# Team skills that live in this repo.
OWN=(coninsa-stack coninsa-brand coninsa-delivery qa-docs mauricio-conventions
  tdd-edge-cases lead-delegation nana-backend camilin-frontend)
for flag in "$@"; do
  case "$flag" in
    --coninsa) ;; # kept for compatibility: Coninsa skills are always included now
    --dbt) echo "--dbt was removed in v0.3.0 (the data area owns pipelines)." >&2; exit 1 ;;
    *) echo "unknown flag: $flag" >&2; exit 1 ;;
  esac
done

mkdir -p "$PROJECT/.agents/skills" "$PROJECT/.claude/skills"

install_skill() {
  # Copies a skill folder (following symlinks) and links it for Claude Code.
  local name="$1" src="$2"
  local dest="$PROJECT/.agents/skills/$name"
  rm -rf "$dest"
  cp -rL "$src" "$dest"
  ln -sfn "../../.agents/skills/$name" "$PROJECT/.claude/skills/$name"
  echo "  + $name"
}

echo "Team skills from $REPO"
for name in "${OWN[@]}"; do
  install_skill "$name" "$REPO/skills/$name"
done

# Skills in the project that this repo no longer ships (e.g. after the v0.3.0 stack change).
echo "Other skills already in the project (not managed here, review them):"
for dir in "$PROJECT"/.agents/skills/*/; do
  name="$(basename "$dir")"
  if [[ ! " ${OWN[*]} " =~ " $name " ]]; then
    echo "  ? $name"
  fi
done

# CodeRabbit config: copied once; never overwrites a project's own copy.
CR_SRC="$REPO/templates/coderabbit.yaml"
CR_DST="$PROJECT/.coderabbit.yaml"
if [[ ! -f "$CR_DST" ]]; then
  cp "$CR_SRC" "$CR_DST"
  echo "CodeRabbit: + .coderabbit.yaml"
elif ! cmp -s "$CR_SRC" "$CR_DST"; then
  echo "CodeRabbit: .coderabbit.yaml differs from the team template (kept yours)."
  echo "  compare: diff $CR_DST $CR_SRC"
fi

VERSION="$(git -C "$REPO" describe --tags --always --dirty 2>/dev/null || echo unknown)"
echo "$VERSION" > "$PROJECT/.agents/skills/.mauricio-agents-version"

cat <<EOF

Synced mauricio-agents $VERSION into $PROJECT.
Review with "git status", then commit so JSM HQ clones it into the sandboxes:

  git add .agents/skills .claude/skills .coderabbit.yaml
  git commit -m "chore(agents): sync team skills $VERSION"
EOF
