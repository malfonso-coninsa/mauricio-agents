/**
 * Team ESLint rules (mauricio-agents). Imported by the project's eslint.config.mjs.
 *
 * Every rule here replaces a "never do X" line that used to live only in a skill.
 * The message is the lesson: it says what to do instead and why.
 */

import path from "node:path";
import { projectConfig } from "./lib.mjs";
import { envViolation, hostViolation, importViolation, loadScopes } from "./scopes.mjs";

const FORBIDDEN_PACKAGES = [
  { name: "xlsx", message: "SheetJS has unfixed vulnerabilities. Use read-excel-file / write-excel-file." },
  { name: "nodemailer", message: "Use Azure Communication Services Email through the outbox (lib/outbox)." },
  { name: "@google/generative-ai", message: "Discontinued. Use @google/genai or REST (nana-backend/references/gemini.md)." },
  { name: "pino", message: "Log only through lib/logger.ts: it masks personal data (Ley 1581)." },
  { name: "winston", message: "Log only through lib/logger.ts: it masks personal data (Ley 1581)." },
];

const UI_IMPORTS = [
  {
    name: "react",
    importNames: ["useEffect", "useLayoutEffect"],
    message: "No effects in product UI. Data: read it in a Server Component through Nana's lib/ function. "
      + "Mutations: a Server Action with useActionState. Derived values: compute them during render. "
      + "If you truly need one (focus, a browser API), ask Mauro: the exception is approved by ADR in eslint.config.mjs.",
  },
  { name: "@prisma/client", message: "The UI never touches the database. Import the type from lib/validation/<feature>.ts." },
];

const COMPONENT_PATTERNS = [
  {
    group: ["@/lib/*", "!@/lib/validation", "@/lib/*/**", "!@/lib/validation/**"],
    message: "components/ only imports types from lib/validation/. Data comes as props from the page "
      + "(a Server Component), so nothing server-only can reach the browser.",
  },
];

/** The same limit for components inside `modules/<name>/`, `integrations/<name>/` and `shared/`. */
const SCOPED_COMPONENT_PATTERNS = [{
  group: [
    ...COMPONENT_PATTERNS[0].group,
    ...["modules/*", "integrations/*", "shared"].flatMap((root) => [
      `@/${root}/lib/*`, `!@/${root}/lib/validation`, `@/${root}/lib/*/**`, `!@/${root}/lib/validation/**`,
    ]),
  ],
  message: COMPONENT_PATTERNS[0].message,
}];

const SCOPED_COMPONENT = /^(?:(?:modules|integrations)\/[^/]+|shared)\/components\//;

const SET_INTERVAL = {
  name: "setInterval",
  message: "No imperative timers in the UI: motion is CSS; refresh is a Server Action or revalidatePath.",
};

function restrictedImports(paths = [], patterns = []) {
  return ["error", { paths: [...FORBIDDEN_PACKAGES, ...paths], patterns }];
}

/**
 * Config block that allows `useEffect` / `useLayoutEffect` in these files only, keeping every
 * other import restriction (forbidden packages, @prisma/client, lib/ boundaries). Use it in the
 * project's eslint.config.mjs for an exception approved by ADR:
 *
 *   ...allowEffects(["components/Policies/PolicyTable.tsx"]),  // ADR-022
 *
 * Components inside `modules/<name>/` and `shared/` keep their own lib/ limits too, so moving
 * an excepted file only needs its new path here.
 */
export function allowEffects(files) {
  const withoutEffects = UI_IMPORTS.filter((p) => p.name !== "react");
  const inComponents = files.filter((f) => f.startsWith("components/"));
  const inScopedComponents = files.filter((f) => SCOPED_COMPONENT.test(f));
  const elsewhere = files.filter((f) => !f.startsWith("components/") && !SCOPED_COMPONENT.test(f));
  const blocks = [];
  if (inComponents.length) {
    blocks.push({ files: inComponents, rules: { "no-restricted-imports": restrictedImports(withoutEffects, COMPONENT_PATTERNS) } });
  }
  if (inScopedComponents.length) {
    blocks.push({ files: inScopedComponents, rules: { "no-restricted-imports": restrictedImports(withoutEffects, SCOPED_COMPONENT_PATTERNS) } });
  }
  if (elsewhere.length) {
    blocks.push({ files: elsewhere, rules: { "no-restricted-imports": restrictedImports(withoutEffects) } });
  }
  return blocks;
}

const TEST_FOCUS = ["describe", "it", "test"].flatMap((object) => ["only", "skip"].map((property) => ({
  object,
  property,
  message: "Never skip or isolate tests: a skipped test is a hidden failure. Fix the code or the test.",
})));

const RAW_SQL = ["$queryRawUnsafe", "$executeRawUnsafe"].map((property) => ({
  property,
  message: "Unsafe raw SQL allows injection. Use Prisma, or a parametrized $queryRaw`…` in lib/db/spatial.ts.",
}));

/**
 * The only test files allowed to run unsafe raw SQL (schema setup, truncate, search_path):
 * tests call these helpers instead of writing raw SQL themselves.
 */
const TEST_DB_HELPERS = ["tests/helpers/db*.ts", "tests/**/db-helper.ts"];

const TEST_RULES = {
  "no-restricted-properties": ["error", ...RAW_SQL, ...TEST_FOCUS],
  "@typescript-eslint/ban-ts-comment": ["error", {
    "ts-ignore": true,
    "ts-nocheck": true,
    "ts-check": false,
    "ts-expect-error": "allow-with-description",
    minimumDescriptionLength: 10,
  }],
};
const TEST_DB_RULES = { "no-restricted-properties": ["error", ...TEST_FOCUS] };

/** The same globs inside every module, integration and shared/. */
function inScopes(globs) {
  return ["modules/*", "integrations/*", "shared"].flatMap((root) => globs.map((glob) => `${root}/${glob}`));
}

function projectFile(context) {
  const cwd = context.cwd ?? context.getCwd();
  const file = context.filename ?? context.getFilename();
  return path.relative(cwd, file).split(path.sep).join("/");
}

function scopesOf(context) {
  return loadScopes(context.settings?.coninsaChecks ?? projectConfig());
}

const boundariesRule = {
  meta: { type: "problem", schema: [], docs: { description: "Module and zone import boundaries (coninsa.checks.json)" } },
  create(context) {
    const s = scopesOf(context);
    if (!s) return {};
    const file = projectFile(context);
    const checkImport = (node) => {
      if (node?.type !== "Literal" || typeof node.value !== "string") return;
      const message = importViolation(file, node.value, s);
      if (message) context.report({ node, message });
    };
    const checkHost = (node, text) => {
      const message = hostViolation(file, text, s);
      if (message) context.report({ node, message });
    };
    return {
      ImportDeclaration: (node) => checkImport(node.source),
      ExportNamedDeclaration: (node) => checkImport(node.source),
      ExportAllDeclaration: (node) => checkImport(node.source),
      ImportExpression: (node) => checkImport(node.source),
      CallExpression: (node) => {
        if (node.callee.type === "Identifier" && node.callee.name === "require") checkImport(node.arguments[0]);
      },
      Literal: (node) => {
        if (typeof node.value === "string") checkHost(node, node.value);
      },
      TemplateElement: (node) => checkHost(node, node.value.raw),
    };
  },
};

const envScopeRule = {
  meta: { type: "problem", schema: [], docs: { description: "Zone environment variables stay in their zone" } },
  create(context) {
    const s = scopesOf(context);
    if (!s) return {};
    const file = projectFile(context);
    const check = (node, name) => {
      const message = envViolation(file, name, s);
      if (message) context.report({ node, message });
    };
    return {
      Identifier: (node) => check(node, node.name),
      Literal: (node) => {
        if (typeof node.value === "string") check(node, node.value);
      },
    };
  },
};

const coninsaPlugin = { meta: { name: "coninsa" }, rules: { boundaries: boundariesRule, "env-scope": envScopeRule } };

/**
 * Config blocks with the module and zone boundaries of coninsa.checks.json (v0.10.0): imports
 * only through contracts, zones never importing modules, `importableBy`, packages and API
 * hosts reserved to a zone, and each zone's `envPrefix` variables read only inside it.
 * Returns no blocks when the project declares no modules or zones, so it is safe in every
 * project. Use it in eslint.config.mjs right after `...coninsaRules`:
 *
 *   ...boundaries(),
 *
 * @param config - The parsed coninsa.checks.json (defaults to the project's).
 * @returns ESLint flat-config blocks.
 */
export function boundaries(config = projectConfig()) {
  if (!loadScopes(config)) return [];
  return [
    {
      files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
      ignores: ["scripts/checks/**", "eslint.config.mjs"],
      plugins: { coninsa: coninsaPlugin },
      settings: { coninsaChecks: config },
      rules: { "coninsa/boundaries": "error", "coninsa/env-scope": "error" },
    },
    {
      files: inScopes(["components/**/*.{ts,tsx}"]),
      rules: {
        "no-restricted-imports": restrictedImports(UI_IMPORTS, SCOPED_COMPONENT_PATTERNS),
        "no-restricted-globals": ["error", SET_INTERVAL],
      },
    },
    { files: inScopes(["tests/**/*.{ts,tsx}"]), rules: TEST_RULES },
    { files: inScopes(TEST_DB_HELPERS), rules: TEST_DB_RULES },
  ];
}

export const coninsaRules = [
  {
    ignores: [".next/**", "node_modules/**", "coverage/**", ".agents/**", "docs/qa/reports/**", "next-env.d.ts"],
  },
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: "off",
    },
    rules: {
      "no-console": ["error"],
      "no-restricted-imports": restrictedImports(),
      "no-restricted-properties": ["error", ...RAW_SQL],
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": ["error", {
        "ts-ignore": true,
        "ts-expect-error": true,
        "ts-nocheck": true,
        "ts-check": false,
      }],
    },
  },
  {
    files: ["app/**/*.tsx", "components/**/*.tsx"],
    rules: {
      "no-restricted-imports": restrictedImports(UI_IMPORTS),
      "no-restricted-globals": ["error", SET_INTERVAL],
    },
  },
  {
    files: ["components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrictedImports(UI_IMPORTS, COMPONENT_PATTERNS),
    },
  },
  {
    files: ["scripts/**/*.{js,mjs,ts}"],
    rules: {
      "no-console": "off",
    },
  },
  {
    files: ["**/*.{test,spec}.{ts,tsx}", "tests/**/*.{ts,tsx}"],
    rules: TEST_RULES,
  },
  {
    files: TEST_DB_HELPERS,
    rules: TEST_DB_RULES,
  },
];
