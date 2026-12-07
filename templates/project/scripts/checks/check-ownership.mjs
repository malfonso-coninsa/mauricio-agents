/**
 * The file-ownership map of lead-delegation §3, enforced on agent branches
 * (`<type>/nana-<slug>`, `<type>/camilin-<slug>`). Other branches are not checked.
 */

import { agentOfBranch, baseRef, changedFiles, currentBranch, finding, matchesAny } from "./lib.mjs";

/** Only Mauricio changes these: they are the rules the agents are checked against. */
const MAURICIO_ONLY = [
  ".github/**", ".claude/**", ".agents/**", "scripts/checks/**", "eslint.config.mjs",
  "coninsa.checks.json", ".coderabbit.yaml", "CLAUDE.md", ".jsmhq/**",
];

/**
 * Paths carved out of a broader owner: checked first, so the more specific owner wins
 * (tests/ui/** is Camilin's even though the rest of tests/** is Nana's).
 */
const SPECIFIC = {
  camilin: ["tests/ui/**"],
};

/** Either agent, but only when the task names the file. */
const SHARED = [
  "package.json", "package-lock.json", "next.config.ts", "tsconfig.json", "vitest.config.{ts,mts}",
  "README.md", "docs/qa/README.md", "docs/decisions/**", "docs/CHANGELOG.md", "docs/*.md",
];

const OWNERS = {
  nana: [
    "lib/**", "prisma/**", "middleware.ts", "instrumentation.ts", "app/api/**", "app/**/actions.ts",
    "tests/**", "docs/qa/*/server.md", "docs/qa/reports/**", ".env.example",
    "docker-compose.yml", "Dockerfile", ".dockerignore",
  ],
  camilin: [
    "components/**", "styles/**", "public/**", "app/**/page.tsx", "app/**/layout.tsx",
    "app/**/loading.tsx", "app/**/error.tsx", "app/**/not-found.tsx", "app/**/template.tsx",
    "app/**/*.css", "docs/qa/*/ui.md", "docs/qa/evidence/**", "PRODUCT.md", "DESIGN.md",
    ...SPECIFIC.camilin,
  ],
};

/** The agent that owns a file, or null when the map doesn't cover it. */
export function ownerOf(file) {
  for (const [agent, globs] of Object.entries(SPECIFIC)) if (matchesAny(file, globs)) return agent;
  for (const [agent, globs] of Object.entries(OWNERS)) if (matchesAny(file, globs)) return agent;
  return null;
}

const ownershipCheck = {
  name: "ownership",
  run() {
    const agent = agentOfBranch(currentBranch());
    const base = baseRef();
    if (!agent || !base) return [];
    const other = agent === "nana" ? "camilin" : "nana";
    const findings = [];
    for (const { file } of changedFiles(base)) {
      if (matchesAny(file, MAURICIO_ONLY)) {
        findings.push(finding(
          file, 1, `${agent} changed a file only Mauricio changes.`,
          "These files are the team rules and the checks themselves. If a rule blocks you and you "
            + "think it is wrong, revert this file and tell Mauro why; he decides with Mauricio.",
        ));
      } else if (matchesAny(file, SHARED) || ownerOf(file) === agent) {
        continue;
      } else if (ownerOf(file) === other) {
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
