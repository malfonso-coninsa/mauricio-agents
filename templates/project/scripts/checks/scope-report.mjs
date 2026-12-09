#!/usr/bin/env node
/**
 * What a branch touches, for review-pr (v0.10.0): the active module, the modules and zones
 * the branch changes, and one warning per zone (its "warning" in coninsa.checks.json).
 *
 *   CHECK_BASE=origin/main CHECK_COMMITTED_ONLY=1 node scripts/checks/scope-report.mjs
 *
 * Prints nothing when the project declares no modules or zones. Exit code 3 when the branch
 * touches a module that is not the active one (review-pr refuses it).
 */

import { baseRef, changedFiles, projectConfig } from "./lib.mjs";
import { label, loadScopes, scopeOf } from "./scopes.mjs";

const s = loadScopes(projectConfig());
const base = baseRef();
if (s && base) {
  const touched = new Map();
  for (const { file } of changedFiles(base)) {
    const scope = scopeOf(file, s);
    if (scope) touched.set(scope.name, scope);
  }
  const scopes = [...touched.values()];
  console.log(`Active module: ${s.active ?? "(none)"}`);
  console.log(`Touches: ${scopes.length ? scopes.map(label).join(" · ") : "no module or zone"}`);
  for (const scope of scopes.filter((x) => x.kind !== "module")) console.log(`!! ${scope.name}: ${scope.warning}`);
  const others = scopes.filter((x) => x.kind === "module" && x.name !== s.active);
  for (const scope of others) {
    console.log(`!! Changes ${label(scope)}, not the active module "${s.active}". Switching modules is `
      + "Mauricio's call: scripts/set-module.sh.");
  }
  if (others.length) process.exitCode = 3;
}
