// Project ESLint config. Copied once by mauricio-agents/scripts/sync-project.sh.
// Team rules live in scripts/checks/eslint.coninsa.mjs (synced, never edited here).
// Only Mauricio edits this file; agents are blocked by check-ownership.

import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";
import { allowEffects, boundaries, coninsaRules } from "./scripts/checks/eslint.coninsa.mjs";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  ...coninsaRules,
  // Module, zone and integration boundaries from coninsa.checks.json (none when it declares none).
  ...boundaries(),

  // Approved exceptions, one per ADR. Never turn a whole rule off: allow only what the ADR says.
  // ...allowEffects(["components/SearchBox/SearchBox.tsx"]),   // ADR-004: focus the input on open
];
