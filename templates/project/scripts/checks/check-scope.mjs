/**
 * One module at a time, zones and integrations only on their own branch (v0.10.0).
 *
 * On an agent branch (`<type>/nana-…`, `<type>/camilin-…`) only the active module
 * (coninsa.checks.json → activeModule) and the files every task may name (SHARED in
 * check-ownership) can change. A zone or integration changes only on its own branch,
 * `<type>/<agent>-<zone>-<slug>`, used by one of its owners; that branch may also touch the
 * active module, nothing else. Without modules, zones or integrations in the config this
 * check is off.
 *
 * Per file (the edit hook, before any commit) and per branch (changedFiles(), which respects
 * CHECK_COMMITTED_ONLY in review-pr).
 */

import { agentOfBranch, baseRef, changedFiles, currentBranch, finding, matchesAny, projectConfig } from "./lib.mjs";
import { MAURICIO_ONLY, SHARED } from "./check-ownership.mjs";
import { branchZone, configProblems, label, loadScopes, scopeOf } from "./scopes.mjs";

const OTHER_MODULE =
  "The team finishes one module before starting the next. Revert this change and ask Mauro for a "
  + "task of that module; switching the active module is Mauricio's decision (scripts/set-module.sh).";

function zoneWhy(zone) {
  return `Every module may use ${zone.name}, so it changes only in a task made for it, on a branch like `
    + `feat/${zone.owners[0]}-${zone.name}-<slug> (owners: ${zone.owners.join(", ")}). Revert it and tell Mauro `
    + `what you need from ${zone.name}.`;
}

/**
 * Judges the given files against the active module and the branch's zone.
 *
 * @param files - POSIX paths relative to the project root.
 * @param s - The result of loadScopes().
 * @param branch - The current branch.
 * @param agent - The branch's agent.
 * @returns The findings.
 */
export function judgeScope(files, s, branch, agent) {
  const findings = [];
  const zone = branchZone(branch, s);
  const hasModules = s.scopes.some((x) => x.kind === "module");
  if (zone && !zone.owners.includes(agent) && files.length) {
    findings.push(finding(
      branch, 1, `${agent} can't work on ${label(zone)} (owners: ${zone.owners.join(", ")}).`,
      `Only its owners change ${zone.name}. Stop and tell Mauro: he gives the task to an owner.`,
    ));
  }
  for (const file of files) {
    if (matchesAny(file, MAURICIO_ONLY) || matchesAny(file, SHARED)) continue;
    const scope = scopeOf(file, s);
    if (!scope) {
      if (hasModules) {
        findings.push(finding(file, 1, "File not in any module or zone.",
          "Mauro: ask Mauricio to add it to a module's or zone's paths in coninsa.checks.json.", "warn"));
      }
    } else if (scope.kind === "module") {
      if (scope.name !== s.active) {
        findings.push(finding(file, 1,
          `${file} belongs to module "${scope.name}"; the active module is "${s.active ?? "none"}".`, OTHER_MODULE));
      }
    } else if (scope !== zone) {
      findings.push(finding(
        file, 1, `${label(scope)} changes only on its own branch${zone ? ` (this one is for ${zone.name})` : ""}.`,
        zoneWhy(scope),
      ));
    }
  }
  return findings;
}

const scopeCheck = {
  name: "scope",
  fileLevel: true,
  run(files, { only = false } = {}) {
    const s = loadScopes(projectConfig());
    if (!s) return [];
    const findings = only ? [] : configProblems(s).map((p) => finding("coninsa.checks.json", 1, p.message, p.why, p.level));
    const branch = currentBranch();
    const agent = agentOfBranch(branch);
    if (!agent) return findings;
    if (only) return [...findings, ...judgeScope(files, s, branch, agent)];
    const base = baseRef();
    if (!base) return findings;
    return [...findings, ...judgeScope(changedFiles(base).map((c) => c.file), s, branch, agent)];
  },
};

export default scopeCheck;
