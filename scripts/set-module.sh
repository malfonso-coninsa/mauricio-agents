#!/usr/bin/env bash
# Switches a project's active module (coninsa.checks.json → activeModule). v0.10.0.
#
# The team works on ONE module at a time; agent branches can only change the active module
# (check-scope) and review-pr refuses PRs that change another one. Switching is Mauricio's
# decision, never Mauro's: this script is how he does it.
#
# Usage:
#   scripts/set-module.sh <project-path> <module>
#
# Validates that <module> is in "modules" (and not a zone or integration), sets activeModule,
# commits only coninsa.checks.json on main and prints the push command. It never pushes.
# Works with the bash 3.2 that ships with macOS.
set -euo pipefail

PROJECT="${1:?usage: set-module.sh <project-path> <module>}"
MODULE="${2:?usage: set-module.sh <project-path> <module>}"
cd "$PROJECT"

if [[ ! -f coninsa.checks.json ]]; then
  echo "coninsa.checks.json not found in $PROJECT (run sync-project.sh first)." >&2
  exit 1
fi
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$BRANCH" != "main" ]]; then
  echo "You are on '$BRANCH'. The active module is set on main: git switch main, then run this again." >&2
  exit 1
fi
if ! git diff --quiet -- coninsa.checks.json || ! git diff --cached --quiet -- coninsa.checks.json; then
  echo "coninsa.checks.json has uncommitted changes: commit or stash them first." >&2
  exit 1
fi

# Validates and writes with Node (already required by the checks); the old module goes to a
# temp file (a heredoc inside $(...) is fragile in bash 3.2).
OLD_FILE="$(mktemp)"
trap 'rm -f "$OLD_FILE"' EXIT
node - "$MODULE" "$OLD_FILE" <<'JS'
const fs = require("fs");
const [wanted, oldFile] = process.argv.slice(2);
const config = JSON.parse(fs.readFileSync("coninsa.checks.json", "utf8"));
const modules = Object.keys(config.modules ?? {});
const fail = (message) => { console.error(message); process.exit(1); };
if (!modules.length) fail('coninsa.checks.json has no "modules": add them first (README, "Modules, zones and integrations").');
if (config.zones?.[wanted]) fail(`"${wanted}" is a zone, not a module: zones are never the active module.`);
if (config.integrations?.[wanted]) fail(`"${wanted}" is an integration, not a module: integrations are never the active module.`);
if (!modules.includes(wanted)) fail(`Unknown module "${wanted}". Modules in coninsa.checks.json: ${modules.join(", ")}.`);
fs.writeFileSync(oldFile, config.activeModule ?? "");
if (config.activeModule !== wanted) {
  config.activeModule = wanted;
  fs.writeFileSync("coninsa.checks.json", JSON.stringify(config, null, 2) + "\n");
}
JS
OLD="$(cat "$OLD_FILE")"

if [[ "$OLD" == "$MODULE" ]]; then
  echo "\"$MODULE\" is already the active module. Nothing to do."
  exit 0
fi

git commit -q -m "chore(modules): set active module to $MODULE" \
  -m "Switched from \"${OLD:-none}\" by Mauricio. Agent branches can now change only \"$MODULE\" (check-scope), and review-pr refuses PRs that change another module." \
  -- coninsa.checks.json

cat <<EOF
Active module: ${OLD:-none} -> $MODULE (committed on main, not pushed).
Push it so the sandboxes get it:

  git -C "$(pwd)" push origin main

Open agent PRs that change "${OLD:-none}" are refused by review-pr from now on: merge them
before pushing this, or switch back after one punctual change.
EOF
