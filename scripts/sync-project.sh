#!/usr/bin/env bash
# Copies the team's skills INTO a project so sandboxed agents (Nana, Camilin) can read them.
#
# Why copies and not symlinks to ~/.agents: JSM HQ clones your local repo into a Docker
# Sandbox. The sandbox cannot see your home folder, and only committed files are cloned.
# So the skills must be real files committed in the project.
#
# Layout written (same as your escrituracion repo):
#   <project>/.agents/skills/<skill>/...            real files
#   <project>/.claude/skills/<skill> -> ../../.agents/skills/<skill>
#
# Usage:
#   scripts/sync-project.sh <project-path> [--coninsa] [--dbt]
#     --coninsa  also add the coninsa-brand skill (every Coninsa project)
#     --dbt      also add the dbt skills (taken from ~/.agents/skills or the project)
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT="${1:?usage: sync-project.sh <project-path> [--coninsa] [--dbt]}"
PROJECT="$(cd "$PROJECT" && pwd)"
shift

# Team skills that live in this repo.
OWN=(mauricio-conventions tdd-edge-cases teaching-mode lead-delegation nana-backend camilin-frontend)
# Third-party skills installed with `npx skills`; copied if found in ~/.agents/skills.
EXTERNAL=(django python pytest vue)
DBT=(using-dbt-for-analytics-engineering adding-dbt-unit-test running-dbt-commands
  maintaining-dbt-documentation fetching-dbt-docs)

for flag in "$@"; do
  case "$flag" in
    --coninsa) OWN+=(coninsa-brand) ;;
    --dbt) EXTERNAL+=("${DBT[@]}") ;;
    *) echo "unknown flag: $flag" >&2; exit 1 ;;
  esac
done

mkdir -p "$PROJECT/.agents/skills" "$PROJECT/.claude/skills"

install_skill() {
  # Copies a skill folder (following symlinks) and links it for Claude Code.
  local name="$1" src="$2"
  local dest="$PROJECT/.agents/skills/$name"
  if [[ "$(cd "$src" && pwd -P)" == "$(cd "$dest" 2>/dev/null && pwd -P)" ]]; then
    echo "  = $name (already in place)"
  else
    rm -rf "$dest"
    cp -rL "$src" "$dest"
    echo "  + $name"
  fi
  ln -sfn "../../.agents/skills/$name" "$PROJECT/.claude/skills/$name"
}

echo "Team skills from $REPO"
for name in "${OWN[@]}"; do
  install_skill "$name" "$REPO/skills/$name"
done

echo "Third-party skills"
for name in "${EXTERNAL[@]}"; do
  if [[ -d "$HOME/.agents/skills/$name" ]]; then
    install_skill "$name" "$HOME/.agents/skills/$name"
  elif [[ -d "$PROJECT/.agents/skills/$name" ]]; then
    ln -sfn "../../.agents/skills/$name" "$PROJECT/.claude/skills/$name"
    echo "  = $name (kept project copy)"
  else
    echo "  ! $name not found. Install it with: npx skills add <source> --skill $name"
  fi
done

# Record which version of the team you synced, so a diff shows when skills evolve.
VERSION="$(git -C "$REPO" describe --tags --always --dirty 2>/dev/null || echo unknown)"
echo "$VERSION" > "$PROJECT/.agents/skills/.mauricio-agents-version"

cat <<EOF

Synced mauricio-agents $VERSION into $PROJECT.
Commit it so JSM HQ clones it into the sandboxes:

  cd "$PROJECT"
  git add .agents/skills .claude/skills
  git commit -m "chore(agents): sync team skills $VERSION"
EOF
