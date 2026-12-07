#!/usr/bin/env node
/**
 * Claude Code PostToolUse hook (Edit / MultiEdit / Write).
 *
 * Checks the file the agent just wrote: ESLint for code, the team per-file checks for code
 * and CSS Modules. On a problem it exits 2, and Claude Code shows the message to the agent
 * right away, before it builds more on top of the mistake.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { format, runChecks } from "../run-all.mjs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const absolute = input.tool_input?.file_path;
if (!absolute) process.exit(0);

const file = path.relative(process.cwd(), absolute).split(path.sep).join("/");
if (file.startsWith("..") || !existsSync(file)) process.exit(0);

const problems = [];

if (/\.(ts|tsx|mjs|js)$/.test(file) && existsSync("node_modules/.bin/eslint")) {
  const lint = spawnSync("node_modules/.bin/eslint", ["--max-warnings=0", file], { encoding: "utf8" });
  if (lint.status !== 0) problems.push(`ESLint:\n${lint.stdout}${lint.stderr}`);
}

const all = runChecks([file]);
const findings = all.filter((f) => f.level !== "warn");
const warnings = all.filter((f) => f.level === "warn");
if (findings.length) problems.push(`Team checks:\n${format(findings, { limit: 20 })}`);

if (problems.length) {
  process.stderr.write(
    `${file} breaks a team rule. Fix the cause (each message says why); do not work around the check.\n\n`
      + problems.join("\n\n"),
  );
  process.exitCode = 2;
} else if (warnings.length) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: `${file} has team warnings (not blocking yet; they will be once the `
        + `project switches them to errors). Fix them if they are in code your task touches:\n${format(warnings, { limit: 10 })}`,
    },
  }));
}
