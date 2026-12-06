// Project ESLint config. Copied once by mauricio-agents/scripts/sync-project.sh.
// Team rules live in scripts/checks/eslint.coninsa.mjs (synced, never edited here).
// Only Mauricio edits this file; agents are blocked by check-ownership.

import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";
import { coninsaRules } from "./scripts/checks/eslint.coninsa.mjs";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  ...coninsaRules,

  // Approved exceptions, one block per ADR. Example:
  // {
  //   files: ["components/SearchBox/SearchBox.tsx"],
  //   rules: { "no-restricted-imports": "off" },   // ADR-004: focus the input on open
  // },
];
