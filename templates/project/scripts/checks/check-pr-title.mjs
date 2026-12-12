#!/usr/bin/env node
/**
 * PR title format (v0.12.0). The squash commit on the base branch takes the PR title, so a
 * wrong title ends up in the history.
 *
 *   node scripts/checks/check-pr-title.mjs "<title>"              the task ID is optional
 *   node scripts/checks/check-pr-title.mjs --require-id "<title>" an agent's PR: ID required
 *
 * Format: `[<TASK-ID>] <type>(<scope>): <description>` (mauricio-conventions §5 and §6):
 * a Conventional Commits type, an optional lowercase scope, `!` for a breaking change, and a
 * description that starts in lowercase (or with a number, `code`, an acronym such as FNA or an
 * identifier such as ProjectionTable) and has no final period.
 * Exit code 1 when the title does not follow it.
 */

import { pathToFileURL } from "node:url";

const TYPES = ["feat", "fix", "refactor", "test", "docs", "style", "chore", "perf", "ci", "build", "revert"];
const ID = String.raw`\[[A-Z0-9]+(?:-[A-Z0-9]+)+\] `;
const START = String.raw`(?:[a-z0-9\x60]|[A-Z][A-Z0-9]+\b|[A-Z][a-z0-9]*[A-Z])`;
const HEADER = String.raw`(?:${TYPES.join("|")})(?:\([a-z0-9][a-z0-9./-]*\))?!?: ${START}[^\n]*[^.\s]`;
const WITH_ID = new RegExp(`^${ID}${HEADER}$`);
const OPTIONAL_ID = new RegExp(`^(?:${ID})?${HEADER}$`);
const EXAMPLE = "[GGA-T03] refactor(authz): keep only global routes in the shared policy";

/**
 * Checks a PR title against the team format.
 *
 * @param title - The PR title as GitHub has it.
 * @param options.requireId - True for an agent's PR, which always names its task.
 * @returns Null when the title is valid, otherwise the message to show.
 */
export function checkPrTitle(title, { requireId = false } = {}) {
  const t = String(title ?? "").trim();
  if ((requireId ? WITH_ID : OPTIONAL_ID).test(t)) return null;
  const id = requireId ? "[ID] " : "[ID] (optional) ";
  return `PR title must be \`${id}type(scope): description\`: a Conventional Commits type, `
    + `a lowercase description, no final period. Example: \`${EXAMPLE}\`. `
    + "Fix it with: gh api -X PATCH repos/{owner}/{repo}/pulls/<n> -f title='...'";
}

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const args = process.argv.slice(2);
  const requireId = args[0] === "--require-id";
  const title = (requireId ? args.slice(1) : args).join(" ");
  const problem = checkPrTitle(title, { requireId });
  if (problem) console.log(`ERROR [pr-title] "${title}"\n      why: ${problem}`);
  process.exitCode = problem ? 1 : 0;
}
