/**
 * Integration modes and webhooks (v0.10.0), from coninsa.checks.json → integrations:
 *
 * - `mode: "read"` + `transport: "sql"`: no INSERT, UPDATE, DELETE, MERGE, CREATE, DROP,
 *   ALTER or TRUNCATE (any case) in the integration's strings and .sql files.
 * - `methods` (or `mode: "read"` + `transport: "http"`, which means GET and HEAD): any other
 *   `method: "…"` in the integration's files is blocked.
 * - `inbound: true`: every handler exported by its webhook routes (`webhookRoutes`, default
 *   `app/api/webhooks/<name>/**\/route.ts`) is `export const POST = createWebhookHandler(…)`
 *   imported from the integration's contract, which verifies the signature before anything
 *   else; and the route is in the route × role matrix as "public-signed".
 */

import { existsSync } from "node:fs";
import { routeOf } from "./check-authz-matrix.mjs";
import { finding, lineOf, loadTypeScript, projectConfig, read } from "./lib.mjs";
import { isContract, label, loadScopes, matchesGlob, resolveImport, scopeOf } from "./scopes.mjs";

const WRITE_SQL = /\b(INSERT|UPDATE|DELETE|MERGE|CREATE|DROP|ALTER|TRUNCATE)\b/gi;
const CODE = /\.(ts|tsx|mts|js|mjs)$/;
const HTTP_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]);

/** Every string in a code file, with its position (TypeScript when installed, else a regex). */
function strings(file, text) {
  const ts = loadTypeScript();
  if (!ts) return [...text.matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*)\1/g)].map((m) => ({ text: m[2], pos: m.index }));
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const found = [];
  const kinds = new Set([
    ts.SyntaxKind.StringLiteral, ts.SyntaxKind.NoSubstitutionTemplateLiteral,
    ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail,
  ]);
  const walk = (node) => {
    if (kinds.has(node.kind)) found.push({ text: node.text, pos: node.getStart(sf) });
    ts.forEachChild(node, walk);
  };
  walk(sf);
  return found;
}

function readOnlySql(file, integration) {
  const text = read(file);
  const pieces = file.endsWith(".sql")
    ? [{ text: text.replace(/--[^\n]*/g, (c) => " ".repeat(c.length)), pos: 0 }]
    : strings(file, text);
  const findings = [];
  for (const piece of pieces) {
    for (const m of piece.text.matchAll(WRITE_SQL)) {
      findings.push(finding(
        file, lineOf(text, piece.pos + (file.endsWith(".sql") ? m.index : 0)),
        `${m[1].toUpperCase()} in ${label(integration)}, which is read-only.`,
        `${integration.name} only reads (mode "read"): another team owns that data. Write a SELECT; if the app `
          + "really needs to write, that is a new integration mode and an ADR first.",
      ));
    }
  }
  return findings;
}

function httpMethods(file, integration, allowed) {
  const text = read(file);
  const findings = [];
  for (const m of text.matchAll(/\bmethod\s*:\s*["'`]([A-Za-z]+)["'`]/g)) {
    const method = m[1].toUpperCase();
    if (HTTP_METHODS.has(method) && !allowed.includes(method)) {
      findings.push(finding(
        file, lineOf(text, m.index), `HTTP ${method} in ${label(integration)} (allowed: ${allowed.join(", ")}).`,
        `${integration.name} is "${integration.mode}" over http: only ${allowed.join(", ")}. A new kind of call to `
          + "an outside system needs an ADR first; Mauricio then updates coninsa.checks.json.",
      ));
    }
  }
  return findings;
}

const WEBHOOK_WHY =
  "A webhook is public: anyone can call it. Export every handler as `export const POST = "
  + "createWebhookHandler(...)` from the integration's contract, which verifies the signature before "
  + "your code reads the body; signature code written in each route is easy to skip or reorder.";

function webhook(file, integration, s, matrixText) {
  const ts = loadTypeScript();
  if (!ts) return [finding(file, 1, "TypeScript is not installed.", "Run npm ci, then run the checks again.")];
  const text = read(file);
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const factory = integration.webhookFactory;
  const findings = [];
  let local = null;
  for (const stmt of sf.statements) {
    if (!ts.isImportDeclaration(stmt) || !stmt.importClause?.namedBindings) continue;
    const target = resolveImport(file, stmt.moduleSpecifier.text, s);
    if (!target || scopeOf(target, s) !== integration || !isContract(target, integration)) continue;
    const bindings = stmt.importClause.namedBindings;
    if (!ts.isNamedImports(bindings)) continue;
    for (const el of bindings.elements) if ((el.propertyName ?? el.name).text === factory) local = el.name.text;
  }
  const exported = (stmt) => (ts.getModifiers?.(stmt) ?? stmt.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
  const bad = (node, name) => findings.push(finding(
    file, lineOf(text, node.getStart(sf)),
    `${name} in a ${integration.name} webhook route is not \`export const ${name} = ${factory}(...)\`.`, WEBHOOK_WHY,
  ));
  for (const stmt of sf.statements) {
    if (ts.isFunctionDeclaration(stmt) && exported(stmt) && stmt.name && HTTP_METHODS.has(stmt.name.text)) bad(stmt, stmt.name.text);
    if (ts.isVariableStatement(stmt) && exported(stmt)) {
      for (const decl of stmt.declarationList.declarations) {
        const name = decl.name.getText(sf);
        if (!HTTP_METHODS.has(name)) continue;
        const init = decl.initializer;
        const ok = init && ts.isCallExpression(init) && ts.isIdentifier(init.expression) && init.expression.text === local;
        if (!ok) bad(decl, name);
      }
    }
    if (ts.isExportDeclaration(stmt) && stmt.exportClause && ts.isNamedExports(stmt.exportClause)) {
      for (const el of stmt.exportClause.elements) if (HTTP_METHODS.has(el.name.text)) bad(el, el.name.text);
    }
  }
  const route = routeOf(file);
  const row = matrixText.split("\n").some((line) => (line.includes(`"${route}"`) || line.includes(`'${route}'`))
    && line.includes("public-signed"));
  if (route && !row) {
    findings.push(finding(
      file, 1, `Route "${route}" is not in the route × role matrix as "public-signed".`,
      "A webhook has no signed-in user: its matrix row says it is public and protected by the signature "
        + `(for example { route: "${route}", access: "public-signed" }), so nobody mistakes it for a forgotten route.`,
    ));
  }
  return findings;
}

const integrationsCheck = {
  name: "integrations",
  fileLevel: true,
  run(files) {
    const s = loadScopes(projectConfig());
    if (!s) return [];
    const integrations = s.scopes.filter((x) => x.kind === "integration");
    if (!integrations.length) return [];
    const matrixText = projectConfig().authzMatrixFiles.filter((f) => existsSync(f)).map(read).join("\n");
    const findings = [];
    for (const file of files) {
      if (!existsSync(file)) continue;
      const scope = scopeOf(file, s);
      if (scope?.kind === "integration") {
        if (scope.mode === "read" && scope.transport === "sql" && (CODE.test(file) || file.endsWith(".sql"))) {
          findings.push(...readOnlySql(file, scope));
        }
        const allowed = scope.methods ?? (scope.mode === "read" && scope.transport === "http" ? ["GET", "HEAD"] : null);
        if (allowed && CODE.test(file)) findings.push(...httpMethods(file, scope, allowed));
      }
      for (const integration of integrations.filter((x) => x.inbound)) {
        if (integration.webhookRoutes.some((glob) => matchesGlob(glob, file))) {
          findings.push(...webhook(file, integration, s, matrixText));
        }
      }
    }
    return findings;
  },
};

export default integrationsCheck;
