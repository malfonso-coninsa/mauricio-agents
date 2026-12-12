#!/usr/bin/env node
/**
 * Runs the team checks. Exit code 1 when any check finds an error.
 *
 *   node scripts/checks/run-all.mjs                   all checks, whole project
 *   node scripts/checks/run-all.mjs --files a.ts b.css only the per-file checks, on these files
 *
 * CHECK_BASE=origin/main (default) is the branch the git-based checks compare against.
 */

import authzMatrix from "./check-authz-matrix.mjs";
import comments from "./check-comments.mjs";
import css from "./check-css.mjs";
import deps from "./check-deps.mjs";
import envExample from "./check-env-example.mjs";
import migrations from "./check-migrations.mjs";
import integrations from "./check-integrations.mjs";
import ownership from "./check-ownership.mjs";
import scope from "./check-scope.mjs";
import sensitive from "./check-sensitive.mjs";
import { pathToFileURL } from "node:url";
import { listFiles } from "./lib.mjs";

const CHECKS = [deps, ownership, scope, migrations, comments, css, authzMatrix, integrations, sensitive, envExample];

/**
 * Runs the team checks.
 *
 * @param onlyFiles - Files to check with the per-file checks only (the edit hook), or null for
 *   every check on the whole project.
 * @returns The findings, each with its check's name.
 */
export function runChecks(onlyFiles) {
  const files = onlyFiles ?? listFiles();
  const checks = onlyFiles ? CHECKS.filter((c) => c.fileLevel) : CHECKS;
  const options = { only: Boolean(onlyFiles) };
  return checks.flatMap((check) => check.run(files, options).map((f) => ({ ...f, check: check.name })));
}

/**
 * Formats findings for people and agents. Each explanation ("why") is printed once, under
 * the first finding that has it; later findings with the same why point back to it.
 * With `limit`, only the first findings are listed and the rest are counted (hooks use it
 * so an agent's context gets the lesson, not hundreds of repeated lines).
 */
export function format(findings, { limit = Infinity } = {}) {
  const seen = new Map();
  const shown = findings.slice(0, limit);
  const lines = shown.map((f) => {
    const head = `${f.level === "warn" ? "warn " : "ERROR"} [${f.check}] ${f.file}:${f.line}  ${f.message}`;
    if (seen.has(f.why)) return `${head}  (why: see #${seen.get(f.why)})`;
    seen.set(f.why, seen.size + 1);
    return `${head}\n      why #${seen.size}: ${f.why}`;
  });
  if (findings.length > shown.length) {
    lines.push(`… and ${findings.length - shown.length} more. Full list: node scripts/checks/run-all.mjs`);
  }
  return lines.join("\n");
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const i = process.argv.indexOf("--files");
  const onlyFiles = i === -1 ? null : process.argv.slice(i + 1);
  const findings = runChecks(onlyFiles);
  const errors = findings.filter((f) => f.level !== "warn");
  if (findings.length) console.log(format(findings));
  console.log(`\nTeam checks: ${errors.length} error(s), ${findings.length - errors.length} warning(s).`);
  process.exitCode = errors.length ? 1 : 0;
}
