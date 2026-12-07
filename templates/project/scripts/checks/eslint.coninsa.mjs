/**
 * Team ESLint rules (mauricio-agents). Imported by the project's eslint.config.mjs.
 *
 * Every rule here replaces a "never do X" line that used to live only in a skill.
 * The message is the lesson: it says what to do instead and why.
 */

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

function restrictedImports(paths = [], patterns = []) {
  return ["error", { paths: [...FORBIDDEN_PACKAGES, ...paths], patterns }];
}

/**
 * Config block that allows `useEffect` / `useLayoutEffect` in these files only, keeping every
 * other import restriction (forbidden packages, @prisma/client, lib/ boundaries). Use it in the
 * project's eslint.config.mjs for an exception approved by ADR:
 *
 *   ...allowEffects(["components/Policies/PolicyTable.tsx"]),  // ADR-022
 */
export function allowEffects(files) {
  const withoutEffects = UI_IMPORTS.filter((p) => p.name !== "react");
  const inComponents = files.filter((f) => f.startsWith("components/"));
  const elsewhere = files.filter((f) => !f.startsWith("components/"));
  const blocks = [];
  if (inComponents.length) {
    blocks.push({ files: inComponents, rules: { "no-restricted-imports": restrictedImports(withoutEffects, COMPONENT_PATTERNS) } });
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
      "no-restricted-globals": ["error",
        { name: "setInterval", message: "No imperative timers in the UI: motion is CSS; refresh is a Server Action or revalidatePath." },
      ],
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
    rules: {
      "no-restricted-properties": ["error", ...RAW_SQL, ...TEST_FOCUS],
      "@typescript-eslint/ban-ts-comment": ["error", {
        "ts-ignore": true,
        "ts-nocheck": true,
        "ts-check": false,
        "ts-expect-error": "allow-with-description",
        minimumDescriptionLength: 10,
      }],
    },
  },
  {
    files: TEST_DB_HELPERS,
    rules: {
      "no-restricted-properties": ["error", ...TEST_FOCUS],
    },
  },
];
