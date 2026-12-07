#!/usr/bin/env node
/**
 * Claude Code Stop hook.
 *
 * Before an agent says "done" on its branch (`<type>/nana-…` or `<type>/camilin-…`), it runs
 * the full gate (types, ESLint, team checks). If something fails it exits 2: Claude Code keeps
 * the agent working and shows it what to fix.
 *
 * Some turns never fire this hook (for example when JSM HQ starts them), so the push / PR hook
 * (before-push.mjs) runs the same gate on the way out. review-pr runs it again before the merge.
 *
 * Skipped on other branches (Mauro on main, Mauricio's own work) and on the second stop
 * attempt in a row, so it can never trap an agent in a loop.
 */

import { readFileSync } from "node:fs";
import { agentOfBranch, currentBranch, git } from "../lib.mjs";
import { runGate } from "./gate.mjs";

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
const onAgentBranch = !input.stop_hook_active && agentOfBranch(currentBranch());
const committed = onAgentBranch ? git(["log", "--oneline", "origin/main..HEAD"]) ?? "" : "";
const pending = onAgentBranch ? git(["status", "--porcelain"]) ?? "" : "";

if (onAgentBranch && (committed.trim() || pending.trim())) {
  const problems = runGate();
  if (problems.length) {
    process.stderr.write(
      "Not done yet: the merge gate will fail on these. Fix them, then run bash scripts/checks/verify.sh.\n\n"
        + problems.join("\n\n"),
    );
    process.exitCode = 2;
  }
}
