/**
 * Sensitive fields of an integration (v0.10.0, coninsa.checks.json → integrations.<name>.
 * sensitiveFields, for example card numbers from the payments platform).
 *
 * Lexical, by name (`cardNumber`, `card_number` and `CardNumber` are the same field):
 * - never logged: a `logger.*` or `console.*` call whose arguments name the field, anywhere,
 *   the integration included;
 * - never persisted outside the integration: a Prisma-style write (`create`, `createMany`,
 *   `update`, `updateMany`, `upsert`) with the field as a key, or a model field with that name
 *   in prisma/schema.prisma.
 *
 * Limits (it reads names, not data flow): an alias (`const n = p.cardNumber; logger.info({ n })`),
 * a spread (`logger.info({ ...payment })`) or a computed key gets through; a field of another
 * system with the same name is blocked too. The contract should hand modules masked values
 * (last four digits), so the real field never reaches them. Tests are not checked: their data
 * is synthetic.
 */

import { finding, lineOf, loadTypeScript, projectConfig, read } from "./lib.mjs";
import { label, loadScopes, scopeOf } from "./scopes.mjs";

const CODE = /\.(ts|tsx|mts|js|mjs)$/;
const TEST = /^tests\/|\/tests\/|\.(test|spec)\.(ts|tsx)$/;
const WRITES = new Set(["create", "createMany", "createManyAndReturn", "update", "updateMany", "upsert"]);
const LOGGERS = /^(logger|console)\./;

const key = (name) => name.toLowerCase().replace(/[_-]/g, "");

function sensitiveMap(s) {
  const map = new Map();
  for (const scope of s.scopes) for (const field of scope.sensitiveFields) map.set(key(field), { field, scope });
  return map;
}

function logWhy(hit) {
  return `${hit.field} is sensitive data of ${label(hit.scope)} (Ley 1581, payment data): it never goes to a log, `
    + "not even masked by hand. Log an id or the outcome instead.";
}

function persistWhy(hit) {
  return `${hit.field} is stored only by ${label(hit.scope)}, if at all. Keep the id its contract returns, `
    + "or the masked value (last four digits).";
}

function checkCode(file, fields, s) {
  const ts = loadTypeScript();
  if (!ts) return [finding(file, 1, "TypeScript is not installed.", "Run npm ci, then run the checks again.")];
  const text = read(file);
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const here = scopeOf(file, s);
  const findings = [];
  const names = (node, onlyKeys) => {
    const found = [];
    const walk = (n) => {
      if (onlyKeys) {
        if ((ts.isPropertyAssignment(n) || ts.isShorthandPropertyAssignment(n)) && n.name) found.push(n.name);
      } else if (ts.isIdentifier(n) || ts.isStringLiteral(n)) found.push(n);
      ts.forEachChild(n, walk);
    };
    walk(node);
    return found;
  };
  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression.getText(sf);
      const method = ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : "";
      const isLog = LOGGERS.test(callee);
      const isWrite = !isLog && WRITES.has(method);
      if (isLog || isWrite) {
        const reported = new Set();
        for (const arg of node.arguments) {
          for (const n of names(arg, isWrite)) {
            const hit = fields.get(key(n.text ?? n.getText(sf)));
            if (!hit || reported.has(hit.field) || (isWrite && here === hit.scope)) continue;
            reported.add(hit.field);
            findings.push(finding(
              file, lineOf(text, n.getStart(sf)),
              `${isLog ? "Logs" : "Persists"} ${hit.field} (${callee}).`, isLog ? logWhy(hit) : persistWhy(hit),
            ));
          }
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return findings;
}

function checkPrismaSchema(file, fields) {
  const text = read(file);
  const findings = [];
  let inModel = false;
  let offset = 0;
  for (const line of text.split("\n")) {
    if (/^\s*model\s+\w+\s*\{/.test(line)) inModel = true;
    else if (/^\s*\}/.test(line)) inModel = false;
    else if (inModel) {
      const m = /^\s*(\w+)\s+\w/.exec(line);
      const hit = m && fields.get(key(m[1]));
      if (hit) findings.push(finding(file, lineOf(text, offset), `Model field ${m[1]} stores ${hit.field}.`, persistWhy(hit)));
    }
    offset += line.length + 1;
  }
  return findings;
}

const sensitiveCheck = {
  name: "sensitive",
  fileLevel: true,
  run(files) {
    const s = loadScopes(projectConfig());
    if (!s) return [];
    const fields = sensitiveMap(s);
    if (!fields.size) return [];
    return files.flatMap((file) => {
      if (file === "prisma/schema.prisma") return checkPrismaSchema(file, fields);
      if (!CODE.test(file) || TEST.test(file) || file.endsWith(".d.ts") || file.startsWith("scripts/checks/")) return [];
      return checkCode(file, fields, s);
    });
  },
};

export default sensitiveCheck;
