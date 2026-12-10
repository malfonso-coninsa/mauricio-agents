#!/usr/bin/env node
/**
 * Every test file in the project is one Vitest runs. A file outside the `include` of
 * vitest.config.ts is skipped in silence: the suite stays green and nobody sees the tests
 * are gone, which is what happens when tests move to `modules/<name>/tests/` or `shared/`.
 *
 * verify.sh runs it after the tests, not run-all: it starts Vitest, too slow for the hooks.
 * An error in projects with modules or zones; a warning in the others.
 */

import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { finding, listFiles, projectConfig, ROOT } from "./lib.mjs";
import { format } from "./run-all.mjs";
import { loadScopes } from "./scopes.mjs";

const TEST_FILE = /\.(test|spec)\.(ts|tsx|mts|js|jsx|mjs)$/;

/**
 * The test files Vitest would run, from its own configuration.
 *
 * @returns POSIX paths relative to the project root, or null when Vitest can't list them.
 */
export function collectedTests() {
  try {
    const out = execFileSync("npx", ["vitest", "list", "--filesOnly", "--json"], {
      cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024,
    });
    const root = realpathSync(ROOT);
    return new Set(JSON.parse(out.slice(out.indexOf("[")))
      .map(({ file }) => path.relative(root, file).split(path.sep).join("/")));
  } catch {
    return null;
  }
}

/**
 * Finds the test files Vitest never runs.
 *
 * @returns One finding per file, or a single one when Vitest can't list its tests.
 */
export function checkTestFiles() {
  const level = loadScopes(projectConfig()) ? "error" : "warn";
  const tests = listFiles().filter((f) => TEST_FILE.test(f));
  if (tests.length === 0) return [];
  const collected = collectedTests();
  if (!collected) {
    return [finding(
      "vitest.config.ts", 1, "Vitest could not list its test files.",
      "Without the list nobody knows if every test runs. See the error with: npx vitest list --filesOnly",
      level,
    )];
  }
  return tests.filter((f) => !collected.has(f)).map((file) => finding(
    file, 1, "Vitest never runs this test file.",
    "A test that doesn't run is a hidden failure: the suite stays green without it. Add its folder "
      + "to `include` in vitest.config.ts (for example \"modules/*/tests/**/*.test.ts\").",
    level,
  ));
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const findings = checkTestFiles().map((f) => ({ ...f, check: "test-files" }));
  if (findings.length) console.log(format(findings, { limit: 20 }));
  process.exitCode = findings.some((f) => f.level !== "warn") ? 1 : 0;
}
