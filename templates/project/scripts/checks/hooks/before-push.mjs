#!/usr/bin/env node
/**
 * Claude Code PreToolUse hook (Bash).
 *
 * When an agent on its own branch runs `git push` or `gh pr create` / `gh pr ready`, it runs
 * the full gate first. If something fails it exits 2: Claude Code cancels the command and
 * shows the agent what to fix. This is the gate on the way out of the sandbox, so it works
 * however the turn started (by the agent, by Mauro or by JSM HQ).
 */

import { readFileSync } from "node:fs";
import { agentOfBranch, currentBranch } from "../lib.mjs";
import { runGate } from "./gate.mjs";

const OUTGOING = /\bgit\s+push\b|\bgh\s+pr\s+(?:create|ready)\b/;

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const command = input.tool_input?.command ?? "";

if (OUTGOING.test(command) && agentOfBranch(currentBranch())) {
  const problems = runGate();
  if (problems.length) {
    process.stderr.write(
      "Push blocked: this branch would fail the merge gate. Fix these, run "
        + "`bash scripts/checks/verify.sh`, then push again.\n\n" + problems.join("\n\n"),
    );
    process.exitCode = 2;
  }
}
