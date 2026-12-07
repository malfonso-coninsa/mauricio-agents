/**
 * The full gate an agent passes before its work leaves the sandbox: types, ESLint and every
 * team check. Shared by the Stop hook and the push / PR hook.
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { format, runChecks } from "../run-all.mjs";

/** Runs the gate and returns the problems as text blocks (empty when everything passes). */
export function runGate() {
  process.env.NEXT_TELEMETRY_DISABLED = "1";
  process.env.CHECKPOINT_DISABLE = "1";
  const problems = [];

  if (existsSync("node_modules/.bin/tsc")) {
    const tsc = spawnSync("node_modules/.bin/tsc", ["--noEmit"], { encoding: "utf8" });
    if (tsc.status !== 0) problems.push(`tsc --noEmit:\n${tsc.stdout.split("\n").slice(0, 40).join("\n")}`);
  }

  if (existsSync("node_modules/.bin/eslint")) {
    const lint = spawnSync("node_modules/.bin/eslint", [".", "--max-warnings=0"], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
    if (lint.status !== 0) problems.push(`ESLint:\n${lint.stdout.split("\n").slice(0, 30).join("\n")}${lint.stderr}`);
  }

  const findings = runChecks(null).filter((f) => f.level !== "warn");
  if (findings.length) problems.push(`Team checks:\n${format(findings, { limit: 20 })}`);

  return problems;
}
