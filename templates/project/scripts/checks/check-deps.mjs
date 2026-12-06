/**
 * Every package in package.json must be in the Coninsa standard v1.5 (coninsa-stack)
 * or approved for this project with an ADR (coninsa.checks.json → approvedDependencies).
 */

import { existsSync } from "node:fs";
import { finding, projectConfig, read } from "./lib.mjs";

const STANDARD = {
  dependencies: [
    "next", "react", "react-dom", "@prisma/client", "zod", "server-only",
    "openid-client", "@google/genai", "@azure/communication-email",
    "googleapis", "google-auth-library", "@azure/storage-blob", "@azure/identity",
    "read-excel-file", "write-excel-file", "pdfkit",
  ],
  devDependencies: [
    "typescript", "prisma", "vitest", "tsx", "eslint", "eslint-config-next",
    "@eslint/eslintrc", "@types/node", "@types/react", "@types/react-dom", "@types/pdfkit",
  ],
};

const FORBIDDEN = {
  tailwindcss: "Colors, type and spacing come from Coninsa tokens: use CSS Modules + styles/tokens.css.",
  xlsx: "SheetJS has unfixed vulnerabilities (prototype pollution, ReDoS): use read-excel-file / write-excel-file.",
  nodemailer: "Volume limits: use Azure Communication Services Email with the outbox.",
  "@google/generative-ai": "Discontinued, no security fixes: use @google/genai or REST.",
  pino: "One logger everywhere that masks personal data: use lib/logger.ts.",
  winston: "One logger everywhere that masks personal data: use lib/logger.ts.",
  openai: "Corporate data inside the app is processed only by Gemini.",
  "@anthropic-ai/sdk": "Corporate data inside the app is processed only by Gemini.",
};

const depsCheck = {
  name: "deps",
  run() {
    if (!existsSync("package.json")) return [];
    const pkg = JSON.parse(read("package.json"));
    const approved = new Map(projectConfig().approvedDependencies.map((d) => [d.name, d]));
    const findings = [];
    for (const section of ["dependencies", "devDependencies"]) {
      for (const name of Object.keys(pkg[section] ?? {})) {
        if (FORBIDDEN[name]) {
          findings.push(finding("package.json", 1, `"${name}" is forbidden by the Coninsa standard.`, FORBIDDEN[name]));
          continue;
        }
        if (STANDARD[section].includes(name)) continue;
        const ok = approved.get(name);
        if (ok && ok.adr) continue;
        findings.push(finding(
          "package.json", 1,
          `"${name}" (${section}) is outside the Coninsa standard v1.5.`,
          "TPI validates every package before it is added. Stop and ask Mauro: he logs an ADR and "
            + "Mauricio asks TPI. Once approved, Mauricio adds it to coninsa.checks.json → "
            + "approvedDependencies with its ADR id.",
        ));
      }
    }
    return findings;
  },
};

export default depsCheck;
