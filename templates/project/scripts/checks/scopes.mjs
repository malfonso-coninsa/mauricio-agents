/**
 * Modules, zones and integrations (v0.10.0): which part of the app a file belongs to, who may
 * change it on which branch, and what it may import.
 *
 * Read from coninsa.checks.json. Without "modules", "zones" or "integrations" there,
 * loadScopes() returns null and every check behaves exactly as in v0.9.2. Shared by the team
 * checks and the ESLint rules (eslint.coninsa.mjs), so both judge a file the same way. An
 * integration is a zone with a few more settings (mode, transport, inbound, outbox,
 * sensitiveFields): adding one is configuration only. Node only.
 */

import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { globToRegex, projectConfig, ROOT } from "./lib.mjs";

/** The zone every other part builds on (login, roles, layout, logger). */
export const BASE_ZONE = "shared";

/** The agents that can own files. */
export const AGENTS = ["nana", "camilin"];

/** review-pr warnings when a PR touches a zone; "warning" in the config replaces them. */
const DEFAULT_WARNINGS = {
  shared: "affects every module.",
  assistant: "changes the AI engine of every assistant.",
  messaging: "changes how and to whom messages are sent.",
  sinco: "changes how the app writes to the ERP.",
  analytics: "changes what data the app reads from the analytics platform.",
  alianza: "touches payment data.",
  whatsapp: "changes the message channel with customers.",
};

/** Valid integration settings. "tbd" = not decided yet (an ADR decides it). */
export const MODES = ["read", "write", "read-write", "tbd"];
export const TRANSPORTS = ["sql", "http"];

const CODE_EXT = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs", ".jsx"];
const regexCache = new Map();

/**
 * Tests a project path against a glob, caching the compiled RegExp.
 *
 * @param glob - A glob from the config (`**`, `*`, `{a,b}`).
 * @param file - A POSIX path relative to the project root.
 * @returns True when the path matches.
 */
export function matchesGlob(glob, file) {
  let re = regexCache.get(glob);
  if (!re) {
    re = globToRegex(glob);
    regexCache.set(glob, re);
  }
  return re.test(file);
}

const asList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

function normalize(name, kind, raw = {}) {
  const defaultOwners = kind === "module" || name === BASE_ZONE ? AGENTS : ["nana"];
  return {
    name,
    kind,
    paths: asList(raw.paths),
    contract: asList(raw.contract),
    owners: kind === "module" ? [...AGENTS] : asList(raw.owners ?? defaultOwners),
    envPrefix: raw.envPrefix ?? null,
    importableBy: raw.importableBy ? asList(raw.importableBy) : null,
    packages: asList(raw.packages),
    hosts: asList(raw.hosts),
    warning: kind === "module" ? null
      : raw.warning ?? DEFAULT_WARNINGS[name] ?? `changes the "${name}" ${kind}, which every module may use.`,
    mode: raw.mode ?? null,
    transport: raw.transport ?? null,
    inbound: raw.inbound === true,
    outbox: raw.outbox === true,
    sensitiveFields: asList(raw.sensitiveFields),
    methods: raw.methods ? asList(raw.methods).map((m) => String(m).toUpperCase()) : null,
    webhookRoutes: raw.webhookRoutes ? asList(raw.webhookRoutes) : [`app/api/webhooks/${name}/**/route.ts`],
    webhookFactory: raw.webhookFactory ?? "createWebhookHandler",
    raw,
  };
}

/**
 * Reads the modules, zones and integrations of the project.
 *
 * @param config - The parsed coninsa.checks.json (defaults to the project's).
 * @returns `{ active, scopes, aliases }`, or null when the project declares none (v0.9.2 behavior).
 */
export function loadScopes(config = projectConfig()) {
  if (!config.modules && !config.zones && !config.integrations) return null;
  const scopes = [
    ...Object.entries(config.modules ?? {}).map(([name, raw]) => normalize(name, "module", raw)),
    ...Object.entries(config.zones ?? {}).map(([name, raw]) => normalize(name, "zone", raw)),
    ...Object.entries(config.integrations ?? {}).map(([name, raw]) => normalize(name, "integration", raw)),
  ];
  return { active: config.activeModule ?? null, scopes, aliases: config.importAliases ?? { "@/": "" } };
}

/**
 * Names a scope for messages.
 *
 * @param scope - A module or zone from loadScopes().
 * @returns For example `zone "shared"`.
 */
export function label(scope) {
  return `${scope.kind} "${scope.name}"`;
}

/**
 * Lists a scope's contract files for messages.
 *
 * @param scope - A module or zone from loadScopes().
 * @returns The files, or a hint when none is declared.
 */
export function contractText(scope) {
  if (!scope.contract.length) return "none declared yet: ask Mauro";
  if (scope.contract.length <= 3) return scope.contract.join(", ");
  return `${scope.contract.slice(0, 3).join(", ")} and ${scope.contract.length - 3} more in coninsa.checks.json`;
}

function literalPrefix(glob) {
  const i = glob.search(/[*{]/);
  return i === -1 ? glob.length : i;
}

/**
 * The module or zone a file belongs to. The most specific glob wins (`modules/cartera/**`
 * beats `**`); on a tie a zone wins over a module.
 *
 * @param file - A POSIX path relative to the project root.
 * @param s - The result of loadScopes().
 * @returns The scope, or null when no path covers the file.
 */
export function scopeOf(file, s) {
  let best = null;
  let bestScore = -1;
  for (const scope of s.scopes) {
    for (const glob of [...scope.paths, ...scope.contract]) {
      if (!matchesGlob(glob, file)) continue;
      const score = literalPrefix(glob) * 2 + (scope.kind === "module" ? 0 : 1);
      if (score > bestScore) {
        best = scope;
        bestScore = score;
      }
    }
  }
  return best;
}

const stem = (file) => file.replace(CODE_EXT, "").replace(/\/index$/, "");

/**
 * True when the file is one of the scope's contract files (`lib/auth` and `lib/auth/index.ts`
 * are the same contract).
 *
 * @param file - A POSIX path relative to the project root.
 * @param scope - A module or zone from loadScopes().
 * @returns Whether others may import this file.
 */
export function isContract(file, scope) {
  return scope.contract.some((glob) => matchesGlob(glob, file) || stem(glob) === stem(file));
}

/**
 * The zone a branch is for: `<type>/<agent>-<zone>-<slug>` (feat/nana-sinco-outbox).
 * Zone names are reserved as the first word of a slug.
 *
 * @param branch - The current branch name.
 * @param s - The result of loadScopes().
 * @returns The zone, or null for a module branch.
 */
export function branchZone(branch, s) {
  const m = /^[a-z]+\/(?:nana|camilin)-(.+)$/.exec(branch);
  if (!m) return null;
  const zones = s.scopes.filter((x) => x.kind !== "module").sort((a, b) => b.name.length - a.name.length);
  return zones.find((zone) => m[1].startsWith(`${zone.name}-`)) ?? null;
}

/**
 * The path the layer map of check-ownership judges: inside `modules/<name>/` and `shared/`
 * the folders mean the same as at the root (lib/ is server, components/ is UI).
 *
 * @param file - A POSIX path relative to the project root.
 * @returns The path without the module or shared prefix.
 */
export function layerPath(file) {
  return file.replace(/^(?:modules|integrations)\/[^/]+\//, "").replace(/^shared\//, "");
}

/**
 * Resolves an import to a project file. Handles the aliases in `importAliases`
 * (default `{"@/": ""}`, as in tsconfig `"@/*": ["./*"]`) and relative paths.
 *
 * @param fromFile - The importing file, relative to the project root.
 * @param spec - The import specifier.
 * @param s - The result of loadScopes().
 * @returns The project file (guessed when not on disk yet), or null for a package.
 */
export function resolveImport(fromFile, spec, s) {
  let target = null;
  for (const [alias, dir] of Object.entries(s.aliases)) {
    if (spec.startsWith(alias)) {
      target = path.posix.join(dir || ".", spec.slice(alias.length));
      break;
    }
  }
  if (target === null && spec.startsWith(".")) target = path.posix.join(path.posix.dirname(fromFile), spec);
  if (target === null) return null;
  target = path.posix.normalize(target);
  if (target.startsWith("..")) return null;
  const candidates = [target, ...EXTENSIONS.map((e) => target + e), ...EXTENSIONS.map((e) => `${target}/index${e}`)];
  for (const candidate of candidates) {
    const absolute = path.join(ROOT, candidate);
    if (existsSync(absolute) && statSync(absolute).isFile()) return candidate;
  }
  return /\.[a-z]+$/i.test(target) ? target : `${target}.ts`;
}

/**
 * The npm package of a bare specifier (`@google/genai/web` → `@google/genai`).
 *
 * @param spec - The import specifier.
 * @returns The package name.
 */
export function packageName(spec) {
  const parts = spec.split("/");
  return spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

/**
 * Judges one import against the boundaries: a module imports another part only through its
 * contract; zones never import modules; `importableBy` limits who may import a zone; packages
 * listed in a zone's `packages` are imported only there.
 *
 * @param fromFile - The importing file, relative to the project root.
 * @param spec - The import specifier.
 * @param s - The result of loadScopes().
 * @returns The message (what to do and why), or null when the import is allowed.
 */
export function importViolation(fromFile, spec, s) {
  const from = scopeOf(fromFile, s);
  const target = resolveImport(fromFile, spec, s);
  if (target === null) {
    if (spec.startsWith(".") || spec.startsWith("node:")) return null;
    const pkg = packageName(spec);
    const owner = s.scopes.find((x) => x.packages.includes(pkg));
    if (!owner || owner === from) return null;
    return `"${pkg}" is imported only inside ${label(owner)}. Use its contract (${contractText(owner)}): `
      + "one place holds the client, the keys and the guardrails.";
  }
  const to = scopeOf(target, s);
  if (!to || to === from) return null;
  if (from && from.kind !== "module" && to.kind === "module") {
    return `${label(from)} imports ${label(to)}. Zones never depend on a module (every module depends `
      + "on them): move what you need into the zone, or let the module pass it in.";
  }
  if (to.importableBy && !(from && to.importableBy.includes(from.name))) {
    return `${label(to)} is imported only by ${to.importableBy.join(", ")}. Go through `
      + `${to.importableBy.join(" or ")}: it applies the rules every use of ${to.name} needs.`;
  }
  if (from?.kind === "integration" && to.name !== BASE_ZONE) {
    return `${label(from)} imports ${label(to)}. Integrations import only from ${BASE_ZONE}: each one `
      + "talks to one outside system, and the module that needs two of them combines them.";
  }
  if (!isContract(target, to)) {
    const why = to.outbox
      ? "its contract queues typed actions in the outbox (retries, audit); the client inside is never called directly."
      : "the contract is what its owner keeps stable; the inside can change any day.";
    return `"${spec}" is inside ${label(to)}. Import its contract (${contractText(to)}): ${why}`;
  }
  return null;
}

/**
 * Judges a string that names an API host reserved to a zone (`hosts`, for example the Gemini
 * REST endpoint for the assistant).
 *
 * @param fromFile - The file with the string, relative to the project root.
 * @param text - The string's text.
 * @param s - The result of loadScopes().
 * @returns The message, or null when allowed.
 */
export function hostViolation(fromFile, text, s) {
  for (const scope of s.scopes) {
    const host = scope.hosts.find((h) => text.includes(h));
    if (host && scopeOf(fromFile, s) !== scope) {
      return `${host} is called only from ${label(scope)}. Use its contract (${contractText(scope)}).`;
    }
  }
  return null;
}

/**
 * Judges a name that looks like an environment variable of a zone (`envPrefix`), wherever it
 * appears: `process.env.SINCO_URL`, `{ SINCO_URL }`, a schema key or a string.
 *
 * @param fromFile - The file with the name, relative to the project root.
 * @param name - An identifier or string.
 * @param s - The result of loadScopes().
 * @returns The message, or null when allowed.
 */
export function envViolation(fromFile, name, s) {
  if (!/^[A-Z][A-Z0-9_]*$/.test(name)) return null;
  const scope = s.scopes.find((x) => x.envPrefix && name.startsWith(x.envPrefix) && name.length > x.envPrefix.length);
  if (!scope || scopeOf(fromFile, s) === scope) return null;
  return `${name}: ${scope.envPrefix}* variables are read only inside ${label(scope)}. Use its contract: `
    + "its keys and settings never leave it.";
}

/**
 * Mistakes in the modules and zones of coninsa.checks.json.
 *
 * @param s - The result of loadScopes().
 * @returns Problems as `{ message, why, level }`.
 */
export function configProblems(s) {
  const problems = [];
  const why = "Mauricio fixes coninsa.checks.json (see the README of mauricio-agents, \"Modules, zones "
    + "and integrations\"). Until then the module and zone rules can't judge this project correctly.";
  const add = (message, level = "error") => problems.push({ message, why, level });
  const modules = s.scopes.filter((x) => x.kind === "module");
  const names = new Map();
  for (const scope of s.scopes) {
    if (names.has(scope.name)) add(`"${scope.name}" is both a ${names.get(scope.name)} and a ${scope.kind}.`);
    names.set(scope.name, scope.kind);
    if (!scope.paths.length) add(`${label(scope)} has no "paths".`);
    for (const owner of scope.owners) if (!AGENTS.includes(owner)) add(`${label(scope)}: unknown owner "${owner}".`);
    for (const user of scope.importableBy ?? []) {
      if (!s.scopes.some((x) => x.name === user)) add(`${label(scope)}: importableBy names "${user}", which is not a module or zone.`);
    }
  }
  for (const integration of s.scopes.filter((x) => x.kind === "integration")) {
    const { mode, transport } = integration;
    if (!mode) add(`${label(integration)} has no "mode" (read, write, read-write, or tbd until an ADR decides).`);
    else if (!MODES.includes(mode)) add(`${label(integration)}: mode "${mode}" is not one of ${MODES.join(", ")}.`);
    else if (mode === "tbd") add(`${label(integration)}: mode to be decided by ADR.`, "warn");
    if (transport && !TRANSPORTS.includes(transport)) add(`${label(integration)}: transport "${transport}" is not sql or http.`);
    if (integration.outbox && !integration.contract.length) add(`${label(integration)} uses an outbox but has no contract.`);
  }
  if (modules.length && !s.active) add("\"modules\" is set but \"activeModule\" is not.");
  if (s.active) {
    const active = s.scopes.find((x) => x.name === s.active);
    if (!active) add(`activeModule "${s.active}" is not in "modules".`);
    else if (active.kind !== "module") add(`activeModule "${s.active}" is a ${active.kind}: only a module can be active.`);
  }
  return problems;
}
