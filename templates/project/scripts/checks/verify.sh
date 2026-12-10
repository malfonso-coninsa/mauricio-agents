#!/usr/bin/env bash
# Team verification (mauricio-agents): the one gate, run the same way everywhere.
#   - agents run it before opening a PR (and paste the summary line in the PR)
#   - review-pr runs it on Mauricio's machine before the merge
#   - the release QA report keeps its logs (qa-docs §4)
#
# Usage: bash scripts/checks/verify.sh [--log-dir DIR]
# Exit 1 if any step fails. Every step runs, so you see all problems at once.
# Works with the bash 3.2 that ships with macOS.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"

# No telemetry from our builds: the sandboxes never get network access for it.
export NEXT_TELEMETRY_DISABLED=1 CHECKPOINT_DISABLE=1

# Project variables for verification (coninsa.checks.json → buildEnv). They win over
# .env.local, so a local setting (for example AUTH_ADAPTER=dev) can't break or bend the gate.
if [[ -f coninsa.checks.json ]]; then
  while IFS= read -r pair; do
    [[ -n "$pair" ]] && export "${pair%%=*}=${pair#*=}" && echo "env     ${pair%%=*}=${pair#*=} (coninsa.checks.json buildEnv)"
  done < <(node -e '
    const env = JSON.parse(require("fs").readFileSync("coninsa.checks.json", "utf8")).buildEnv ?? {};
    for (const [k, v] of Object.entries(env)) {
      if (/^[A-Z_][A-Z0-9_]*$/.test(k)) console.log(`${k}=${String(v).replace(/\n/g, " ")}`);
    }')
fi

LOG_DIR=""
if [[ "${1:-}" == "--log-dir" ]]; then
  LOG_DIR="${2:?--log-dir needs a folder}"
  mkdir -p "$LOG_DIR"
fi

VITEST="npx vitest run"
if [[ -n "$LOG_DIR" ]]; then
  VITEST="$VITEST --reporter=default --reporter=junit --outputFile.junit=$LOG_DIR/vitest-junit.xml"
fi

TMP_DIR="$(mktemp -d)"
SUMMARY=""
FAILED=0

run_step() {
  local step="$1" cmd="$2"
  local log="${LOG_DIR:-$TMP_DIR}/$step.log"
  local start=$SECONDS
  printf '%-7s … ' "$step"
  if bash -c "$cmd" >"$log" 2>&1; then
    echo "✅ ($((SECONDS - start))s)"
    SUMMARY="${SUMMARY:+$SUMMARY · }$step ✅"
  else
    echo "❌ ($((SECONDS - start))s)  log: $log"
    tail -n 25 "$log" | sed 's/^/        /'
    SUMMARY="${SUMMARY:+$SUMMARY · }$step ❌"
    FAILED=1
  fi
}

# Next.js leaves one type file per page here; those of moved or deleted pages make tsc fail.
# The build step below generates them again. routes.d.ts stays: next-env.d.ts points to it.
rm -rf .next/types/app .next/types/validator.ts

run_step tsc    "npx tsc --noEmit"
run_step eslint "npx eslint . --max-warnings=0"
run_step checks "node scripts/checks/run-all.mjs"
# Also fails when a test file exists but Vitest doesn't run it (outside `include`).
run_step vitest "$VITEST; rc=\$?; node scripts/checks/check-test-files.mjs && exit \$rc"
run_step build  "npm run build"
run_step audit  "node scripts/checks/check-audit.mjs"

echo
echo "Verification: $SUMMARY"
exit "$FAILED"
