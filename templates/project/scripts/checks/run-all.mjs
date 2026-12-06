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
import migrations from "./check-migrations.mjs";
import ownership from "./check-ownership.mjs";
import { pathToFileURL } from "node:url";
import { listFiles } from "./lib.mjs";

const CHECKS = [deps, ownership, migrations, comments, css, authzMatrix];

export function runChecks(onlyFiles) {
  const files = onlyFiles ?? listFiles();
  const checks = onlyFiles ? CHECKS.filter((c) => c.fileLevel) : CHECKS;
  return checks.flatMap((check) => check.run(files).map((f) => ({ ...f, check: check.name })));
}

export function format(findings) {
  return findings
    .map((f) => `${f.level === "warn" ? "warn " : "ERROR"} [${f.check}] ${f.file}:${f.line}  ${f.message}\n      why: ${f.why}`)
    .join("\n");
}

const isMain = import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const i = process.argv.indexOf("--files");
  const onlyFiles = i === -1 ? null : process.argv.slice(i + 1);
  const findings = runChecks(onlyFiles);
  const errors = findings.filter((f) => f.level !== "warn");
  if (findings.length) console.log(format(findings));
  console.log(`\nTeam checks: ${errors.length} error(s), ${findings.length - errors.length} warning(s).`);
  process.exitCode = errors.length ? 1 : 0;
}
