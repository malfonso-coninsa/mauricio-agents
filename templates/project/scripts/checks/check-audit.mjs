#!/usr/bin/env node
/**
 * Production dependencies have no high or critical advisory, except the ones the team
 * accepted on purpose (coninsa.checks.json → acceptedAdvisories, each with an ADR and a
 * review date). A new advisory, or an acceptance past its review date, fails.
 *
 * Runs `npm audit` (needs the npm registry), so it is a step of verify.sh, not of run-all.
 *
 *   node scripts/checks/check-audit.mjs
 */

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { projectConfig } from "./lib.mjs";

const BLOCKING = new Set(["high", "critical"]);

/** Runs npm audit and returns its JSON (npm exits 1 when it finds anything). */
function audit() {
  try {
    return JSON.parse(execFileSync("npm", ["audit", "--omit=dev", "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
  } catch (error) {
    if (error.stdout) return JSON.parse(error.stdout);
    throw error;
  }
}

/** Every blocking advisory as { id, pkg, severity, title, url }. */
export function advisories(report) {
  const found = new Map();
  for (const [pkg, vuln] of Object.entries(report.vulnerabilities ?? {})) {
    for (const via of vuln.via ?? []) {
      if (typeof via !== "object" || !BLOCKING.has(via.severity)) continue;
      const id = /GHSA-[\w-]+/.exec(via.url ?? "")?.[0] ?? String(via.source);
      found.set(`${id}:${pkg}`, { id, pkg, severity: via.severity, title: via.title, url: via.url });
    }
  }
  return [...found.values()];
}

export function evaluate(found, accepted, today = new Date().toISOString().slice(0, 10)) {
  const byId = new Map(accepted.map((a) => [a.id, a]));
  const errors = [];
  const acceptedNow = [];
  for (const adv of found) {
    const ok = byId.get(adv.id);
    if (!ok || !ok.adr) {
      errors.push(`${adv.severity.toUpperCase()} ${adv.id} in ${adv.pkg}: ${adv.title}\n      ${adv.url}\n`
        + "      why: production code can't ship a known high/critical advisory. Update the package if "
        + "the fix stays inside the Coninsa standard; otherwise Mauro logs an ADR (risk, mitigation, "
        + "TPI) and Mauricio adds it to coninsa.checks.json → acceptedAdvisories with a review date.");
    } else if (ok.review && ok.review < today) {
      errors.push(`${adv.id} in ${adv.pkg}: accepted by ${ok.adr} until ${ok.review}, and that date passed.\n`
        + "      why: an accepted risk is reviewed, not forgotten. Check if a fix inside the standard exists "
        + "now; then update the package or renew the review date in the ADR and coninsa.checks.json.");
    } else {
      acceptedNow.push(`${adv.id} (${adv.pkg}) accepted by ${ok.adr} until ${ok.review ?? "—"}`);
    }
  }
  const foundIds = new Set(found.map((a) => a.id));
  const unused = accepted.filter((a) => !foundIds.has(a.id))
    .map((a) => `${a.id} (${a.package ?? "?"}, ${a.adr}) is accepted but npm no longer reports it: `
      + "Mauricio can remove it from coninsa.checks.json and note it in the ADR.");
  return { errors, acceptedNow, unused };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const { errors, acceptedNow, unused } = evaluate(advisories(audit()), projectConfig().acceptedAdvisories ?? []);
  for (const line of acceptedNow) console.log(`accepted  ${line}`);
  for (const line of unused) console.log(`unused    ${line}`);
  for (const line of errors) console.log(`ERROR     ${line}`);
  console.log(`\nAudit: ${errors.length} blocking, ${acceptedNow.length} accepted by ADR.`);
  process.exitCode = errors.length ? 1 : 0;
}
