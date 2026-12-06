#!/usr/bin/env node
/**
 * Claude Code Stop hook.
 *
 * Before an agent says "done" on its branch (`<type>/nana-…` or `<type>/camilin-…`), it runs
 * the type check and every team check. If something fails it exits 2: Claude Code keeps the
 * agent working and shows it what to fix. review-pr runs the full verification again before the merge.
 *
 * Skipped on other branches (Mauro on main, Mauricio's own work) and on the second stop
 * attempt in a row, so it can never trap an agent in a loop.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { agentOfBranch, currentBranch, git } from "../lib.mjs";
import { format, runChecks } from "../run-all.mjs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
if (input.stop_hook_active) process.exit(0);
if (!agentOfBranch(currentBranch())) process.exit(0);

const committed = git(["log", "--oneline", "origin/main..HEAD"]) ?? "";
const pending = git(["status", "--porcelain"]) ?? "";
if (!committed.trim() && !pending.trim()) process.exit(0);

const problems = [];

if (existsSync("node_modules/.bin/tsc")) {
  const tsc = spawnSync("node_modules/.bin/tsc", ["--noEmit"], { encoding: "utf8" });
  if (tsc.status !== 0) problems.push(`tsc --noEmit:\n${tsc.stdout.split("\n").slice(0, 40).join("\n")}`);
}

const findings = runChecks(null).filter((f) => f.level !== "warn");
if (findings.length) problems.push(`Team checks:\n${format(findings)}`);

if (problems.length) {
  process.stderr.write(
    "Not done yet: the merge gate will fail on these. Fix them, then run bash scripts/checks/verify.sh.\n\n"
      + problems.join("\n\n"),
  );
  process.exitCode = 2;
}
