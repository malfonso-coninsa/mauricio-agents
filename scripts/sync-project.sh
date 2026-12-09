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
# Every project gets the same team skills (Coninsa standard, conventions, QA), the
# team's CodeRabbit config (.coderabbit.yaml) if it doesn't have one yet, and the
# deterministic layer from templates/project (v0.7.0):
#   scripts/checks/**              team checks, verify.sh, ESLint rules, Claude Code hooks (always replaced)
#   .claude/settings.json          its "hooks" block is the team's (replaced); other keys are kept
#   eslint.config.mjs              project ESLint, with its ADR exceptions (copied once)
#   coninsa.checks.json            project settings: qa location, approved deps, comment level,
#                                  modules, zones and integrations (copied once, never overwritten)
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

# Deterministic layer: team-owned files are replaced, project-owned files are copied once.
TPL="$REPO/templates/project"
echo "Checks"
rm -rf "$PROJECT/scripts/checks"
mkdir -p "$PROJECT/scripts" "$PROJECT/.claude"
cp -r "$TPL/scripts/checks" "$PROJECT/scripts/checks"
echo "  + scripts/checks (replaced)"

copy_once() {
  # Copies a project-owned file only if the project doesn't have it yet.
  local rel="$1"
  if [[ ! -f "$PROJECT/$rel" ]]; then
    cp "$TPL/$rel" "$PROJECT/$rel"
    echo "  + $rel"
  elif ! cmp -s "$TPL/$rel" "$PROJECT/$rel"; then
    echo "  = $rel kept (yours differs; compare: diff $PROJECT/$rel $TPL/$rel)"
  fi
}
copy_once coninsa.checks.json

# Where QA lives is a project choice (coninsa.checks.json → "qa": "repo" | "inkdrop").
# With Inkdrop, CodeRabbit must not ask every PR for a docs/qa/ file.
if grep -q '"qa": *"inkdrop"' "$PROJECT/coninsa.checks.json" 2>/dev/null \
  && grep -q 'name: "QA file updated"' "$PROJECT/.coderabbit.yaml" 2>/dev/null; then
  sed -i.bak '/^  pre_merge_checks:/,/^[a-z]/{/^[a-z]/!d}' "$PROJECT/.coderabbit.yaml" && rm -f "$PROJECT/.coderabbit.yaml.bak"
  echo "  + .coderabbit.yaml: docs/qa check removed (qa: inkdrop)"
fi
copy_once .claude/settings.json
copy_once eslint.config.mjs

# The "hooks" block is team-owned: replace it, keep any other project setting.
node -e '
  const fs = require("fs");
  const [project, template] = process.argv.slice(1);
  const mine = JSON.parse(fs.readFileSync(project, "utf8"));
  const team = JSON.parse(fs.readFileSync(template, "utf8"));
  if (JSON.stringify(mine.hooks) !== JSON.stringify(team.hooks)) {
    mine.hooks = team.hooks;
    fs.writeFileSync(project, JSON.stringify(mine, null, 2) + "\n");
    console.log("  + .claude/settings.json hooks (replaced, other settings kept)");
  }
' "$PROJECT/.claude/settings.json" "$TPL/.claude/settings.json"
if ! grep -q "coninsaRules" "$PROJECT/eslint.config.mjs"; then
  echo "  ! eslint.config.mjs does not load the team rules: add"
  echo "      import { coninsaRules } from \"./scripts/checks/eslint.coninsa.mjs\";"
  echo "    and spread ...coninsaRules after the Next.js configs (see $TPL/eslint.config.mjs)"
fi
# Modules, zones and integrations (v0.10.0) live only in the project's coninsa.checks.json,
# which sync never overwrites. Their import boundaries need one line in eslint.config.mjs.
if grep -qE '"(modules|zones|integrations)" *:' "$PROJECT/coninsa.checks.json" 2>/dev/null \
  && ! grep -q "boundaries()" "$PROJECT/eslint.config.mjs"; then
  echo "  ! coninsa.checks.json declares modules/zones/integrations but eslint.config.mjs doesn't"
  echo "    enforce their boundaries: import { boundaries } from ./scripts/checks/eslint.coninsa.mjs"
  echo "    and add ...boundaries(), right after ...coninsaRules (see $TPL/eslint.config.mjs)"
fi

VERSION="$(git -C "$REPO" describe --tags --always --dirty 2>/dev/null || echo unknown)"
echo "$VERSION" > "$PROJECT/.agents/skills/.mauricio-agents-version"

cat <<EOF

Synced mauricio-agents $VERSION into $PROJECT.
Review with "git status", then commit so JSM HQ clones it into the sandboxes:

  git add .agents/skills .claude .coderabbit.yaml scripts/checks \\
    eslint.config.mjs coninsa.checks.json
  git commit -m "chore(agents): sync team skills and checks $VERSION"

First run on an existing project? See every finding at once:
  node scripts/checks/run-all.mjs
If there are many old comments, set "comments": "warn" in coninsa.checks.json, clean
them up in one task, then set it back to "error".
EOF
