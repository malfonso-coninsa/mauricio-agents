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
# Every project gets the Coninsa skills (this repo is for Coninsa Azure apps) and the
# design stack (impeccable, make-interfaces-feel-better, 4 GSAP skills). Install the
# third-party ones globally first (see README "Design skills").
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT="${1:?usage: sync-project.sh <project-path>}"
PROJECT="$(cd "$PROJECT" && pwd)"
shift

# Team skills that live in this repo.
OWN=(coninsa-stack coninsa-brand coninsa-delivery mauricio-conventions tdd-edge-cases
  teaching-mode lead-delegation nana-backend camilin-frontend)
# Third-party skills installed globally with `npx skills` (copied from ~/.agents/skills).
# Only the GSAP skills Camilin needs for React; add gsap-plugins/gsap-performance later
# if a task really needs them, so the agents' skill list stays small.
EXTERNAL=(impeccable make-interfaces-feel-better gsap-core gsap-react gsap-timeline
  gsap-scrolltrigger)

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

echo "Third-party skills from ~/.agents/skills"
missing=0
for name in "${EXTERNAL[@]}"; do
  if [[ -d "$HOME/.agents/skills/$name" ]]; then
    install_skill "$name" "$HOME/.agents/skills/$name"
  else
    echo "  ! $name not installed globally (see README \"Design skills\")"
    missing=1
  fi
done

# Skills in the project that this repo no longer ships (e.g. after the v0.3.0 stack change).
echo "Other skills already in the project (not managed here, review them):"
for dir in "$PROJECT"/.agents/skills/*/; do
  name="$(basename "$dir")"
  if [[ ! " ${OWN[*]} ${EXTERNAL[*]} " =~ " $name " ]]; then
    echo "  ? $name"
  fi
done

VERSION="$(git -C "$REPO" describe --tags --always --dirty 2>/dev/null || echo unknown)"
echo "$VERSION" > "$PROJECT/.agents/skills/.mauricio-agents-version"

cat <<EOF

Synced mauricio-agents $VERSION into $PROJECT.
Review with "git status", then commit so JSM HQ clones it into the sandboxes:

  git add .agents/skills .claude/skills
  git commit -m "chore(agents): sync team skills $VERSION"
EOF
exit "$missing"
