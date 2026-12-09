/**
 * The file-ownership map of lead-delegation §3, enforced on agent branches
 * (`<type>/nana-<slug>`, `<type>/camilin-<slug>`). Other branches are not checked.
 *
 * With modules and zones (v0.10.0) the same map applies inside `modules/<name>/` and
 * `shared/` (lib/ is Nana's, components/ is Camilin's…), and a zone with a single owner
 * belongs to that owner entirely.
 */

import { agentOfBranch, baseRef, changedFiles, currentBranch, finding, matchesAny, projectConfig } from "./lib.mjs";
import { layerPath, loadScopes, scopeOf } from "./scopes.mjs";

/** Only Mauricio changes these: they are the rules the agents are checked against. */
export const MAURICIO_ONLY = [
  ".github/**", ".claude/**", ".agents/**", "scripts/checks/**", "eslint.config.mjs",
  "coninsa.checks.json", ".coderabbit.yaml", "**/CLAUDE.md", ".jsmhq/**",
];

/**
 * Paths carved out of a broader owner: checked first, so the more specific owner wins
 * (tests/ui/** is Camilin's even though the rest of tests/** is Nana's).
 */
const SPECIFIC = {
  camilin: ["tests/ui/**"],
};

/** Either agent, but only when the task names the file. */
export const SHARED = [
  "package.json", "package-lock.json", "next.config.ts", "tsconfig.json", "vitest.config.{ts,mts}",
  "README.md", "docs/qa/README.md", "docs/decisions/**", "docs/CHANGELOG.md", "docs/*.md",
];

const OWNERS = {
  nana: [
    "lib/**", "prisma/**", "middleware.ts", "instrumentation.ts", "app/api/**", "app/**/actions.ts",
    "tests/**", "docs/qa/*/server.md", "docs/qa/reports/**", ".env.example",
    "docker-compose.yml", "Dockerfile", ".dockerignore", "assistant/**",
  ],
  camilin: [
    "components/**", "styles/**", "public/**", "app/**/page.tsx", "app/**/layout.tsx",
    "app/**/loading.tsx", "app/**/error.tsx", "app/**/not-found.tsx", "app/**/template.tsx",
    "app/**/*.css", "docs/qa/*/ui.md", "docs/qa/evidence/**", "PRODUCT.md", "DESIGN.md",
    ...SPECIFIC.camilin,
  ],
};

/**
 * The agent that owns a file.
 *
 * @param file - A POSIX path relative to the project root.
 * @param s - The result of loadScopes(), or null without modules and zones.
 * @returns The agent, or null when the map doesn't cover the file.
 */
export function ownerOf(file, s = loadScopes(projectConfig())) {
  let layered = file;
  if (s) {
    const scope = scopeOf(file, s);
    if (scope && scope.kind !== "module" && scope.owners.length === 1) return scope.owners[0];
    layered = layerPath(file);
  }
  for (const [agent, globs] of Object.entries(SPECIFIC)) if (matchesAny(layered, globs)) return agent;
  for (const [agent, globs] of Object.entries(OWNERS)) if (matchesAny(layered, globs)) return agent;
  return null;
}

const ownershipCheck = {
  name: "ownership",
  run() {
    const agent = agentOfBranch(currentBranch());
    const base = baseRef();
    if (!agent || !base) return [];
    const other = agent === "nana" ? "camilin" : "nana";
    const scopes = loadScopes(projectConfig());
    const findings = [];
    for (const { file } of changedFiles(base)) {
      const owner = ownerOf(file, scopes);
      if (matchesAny(file, MAURICIO_ONLY)) {
        findings.push(finding(
          file, 1, `${agent} changed a file only Mauricio changes.`,
          "These files are the team rules and the checks themselves. If a rule blocks you and you "
            + "think it is wrong, revert this file and tell Mauro why; he decides with Mauricio.",
        ));
      } else if (matchesAny(file, SHARED) || owner === agent) {
        continue;
      } else if (owner === other) {
        findings.push(finding(
          file, 1, `${agent} changed a file owned by ${other}.`,
          "One owner per file means two agents never collide. Revert it and ask Mauro for a task "
            + `for ${other}, or for the contract you need (lib/validation/ is Nana's).`,
        ));
      } else {
        findings.push(finding(
          file, 1, "File not in the ownership map.",
          "Mauro: add it to lead-delegation §3 and to check-ownership.mjs in mauricio-agents.",
          "warn",
        ));
      }
    }
    return findings;
  },
};

export default ownershipCheck;
