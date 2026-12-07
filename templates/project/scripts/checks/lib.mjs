/**
 * Shared helpers for the team checks (mauricio-agents).
 *
 * This folder is synced from mauricio-agents by sync-project.sh and owned by Mauricio:
 * agents never edit it (check-ownership.mjs enforces that).
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

export const ROOT = process.cwd();

const IGNORED_DIRS = new Set([
  "node_modules", ".next", ".git", "coverage", "dist", "build", ".agents", ".turbo",
]);

/**
 * Runs git and returns stdout, or null when git fails (no repo, unknown ref).
 */
export function git(args) {
  try {
    return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return null;
  }
}

/**
 * Lists project files (tracked + untracked, respecting .gitignore), as POSIX paths
 * relative to the project root.
 */
export function listFiles() {
  const out = git(["ls-files", "--cached", "--others", "--exclude-standard"]);
  if (out !== null) {
    return out.split("\n").filter(Boolean).filter((f) => existsSync(path.join(ROOT, f)));
  }
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(path.join(ROOT, dir))) {
      if (IGNORED_DIRS.has(name)) continue;
      const rel = dir ? `${dir}/${name}` : name;
      if (statSync(path.join(ROOT, rel)).isDirectory()) walk(rel);
      else files.push(rel);
    }
  };
  walk("");
  return files;
}

export function read(file) {
  return readFileSync(path.join(ROOT, file), "utf8");
}

/**
 * Converts a small glob (`**`, `*`, `{a,b}`) to a RegExp. Enough for the ownership map.
 */
export function globToRegex(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      re += glob[i + 2] === "/" ? "(?:.*/)?" : ".*";
      i += glob[i + 2] === "/" ? 2 : 1;
    } else if (c === "*") re += "[^/]*";
    else if (c === "{") re += "(?:";
    else if (c === "}") re += ")";
    else if (c === "," ) re += "|";
    else re += c.replace(/[.+^$()|[\]\\?]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

export function matchesAny(file, globs) {
  return globs.some((g) => globToRegex(g).test(file));
}

/**
 * The branch the checks compare against: CHECK_BASE, else origin/main when it exists.
 * Returns null when there is nothing to compare with (diff-based checks are skipped).
 */
export function baseRef() {
  const wanted = process.env.CHECK_BASE || "origin/main";
  return git(["rev-parse", "--verify", "--quiet", wanted]) ? wanted : null;
}

/**
 * Files changed on this branch since it left the base: [{ status, file }]. Includes
 * committed, staged and unstaged changes and new untracked files, so an edit counts as
 * soon as it is on disk, not only after the commit (what an agent needs in its sandbox).
 *
 * With CHECK_COMMITTED_ONLY=1 (set by review-pr) only the commits count: on Mauricio's
 * machine, uncommitted files are his, not the PR author's.
 */
export function changedFiles(base) {
  const forkPoint = (git(["merge-base", base, "HEAD"]) || "").trim() || base;
  if (process.env.CHECK_COMMITTED_ONLY === "1") {
    const committed = git(["diff", "--name-status", "--no-renames", `${forkPoint}..HEAD`]) ?? "";
    return committed.split("\n").filter(Boolean).map((line) => {
      const [status, file] = line.split("\t");
      return { status, file };
    });
  }
  const changes = new Map();
  const diff = git(["diff", "--name-status", "--no-renames", forkPoint]) ?? "";
  for (const line of diff.split("\n").filter(Boolean)) {
    const [status, file] = line.split("\t");
    changes.set(file, { status, file });
  }
  const untracked = git(["ls-files", "--others", "--exclude-standard"]) ?? "";
  for (const file of untracked.split("\n").filter(Boolean)) {
    if (!changes.has(file)) changes.set(file, { status: "A", file });
  }
  return [...changes.values()];
}

export function currentBranch() {
  return (git(["rev-parse", "--abbrev-ref", "HEAD"]) || "").trim();
}

/**
 * The agent that owns a branch named `<type>/<agent>-<slug>`, or null.
 */
export function agentOfBranch(branch) {
  const m = /^[a-z]+\/(nana|camilin)-/.exec(branch);
  return m ? m[1] : null;
}

/**
 * The project's own settings (coninsa.checks.json), merged over the team defaults.
 */
export function projectConfig() {
  const defaults = {
    comments: "error",
    approvedDependencies: [],
    authzMatrixFiles: ["tests/authz.test.ts"],
    acceptedAdvisories: [],
    buildEnv: {},
  };
  const file = path.join(ROOT, "coninsa.checks.json");
  if (!existsSync(file)) return defaults;
  return { ...defaults, ...JSON.parse(readFileSync(file, "utf8")) };
}

/**
 * True when the project's CLAUDE.md says `Target: sandbox` (no login, no database).
 */
export function isSandbox() {
  const file = path.join(ROOT, "CLAUDE.md");
  return existsSync(file) && /Target:\s*`?sandbox/i.test(readFileSync(file, "utf8"));
}

/**
 * Loads the project's TypeScript compiler, or null before `npm ci`.
 */
export function loadTypeScript() {
  try {
    return createRequire(path.join(ROOT, "package.json"))("typescript");
  } catch {
    return null;
  }
}

/**
 * Builds a finding. `why` is the root cause: it is what teaches the agent.
 */
export function finding(file, line, message, why, level = "error") {
  return { file, line, message, why, level };
}

export function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}
