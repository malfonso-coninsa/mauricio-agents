/**
 * Comment policy (v0.7.0):
 * - No prose comments in product code. They go stale, and they give an agent a place to
 *   justify a bad pattern instead of fixing it.
 * - Allowed: TSDoc blocks, and section banners in long files and tests.
 * - Required: TSDoc on everything exported from lib/ (the contract Camilin reads).
 * - Also: `import "server-only"` first in every lib/ file.
 * - With modules and zones (v0.10.0) the same holds inside `modules/<name>/` and `shared/`
 *   (their lib/ is server code too), and in `integrations/**` and every `assistant/` or
 *   `messaging/` folder, which are server-only.
 */

import { finding, lineOf, loadTypeScript, projectConfig, read } from "./lib.mjs";
import { layerPath, loadScopes } from "./scopes.mjs";

const SCOPED = Boolean(loadScopes(projectConfig()));
const SCOPE = SCOPED
  ? /^(app|components|lib|tests|assistant|messaging)\/.+\.(ts|tsx)$|^(middleware|instrumentation)\.ts$/
  : /^(app|components|lib|tests)\/.+\.(ts|tsx)$|^(middleware|instrumentation)\.ts$/;
const SERVER_ONLY = SCOPED ? /^(lib|assistant|messaging)\// : /^lib\//;
const BANNER_RULE = /^\/\/ -{10,}$/;
const BANNER_TITLE = /^\/\/ \d+\. [A-Z0-9][A-Z0-9 ×&/(),._-]*$/;
const IS_TEST = /\.(test|spec)\.(ts|tsx)$/;
const IS_TEST_FILE = /^tests\/|\.(test|spec)\.(ts|tsx)$/;
const EXPECT_ERROR = /^\/\/ @ts-expect-error[: —-]+\S.{8,}$/;

const WHY_COMMENT =
  "Code says what; names say intent. A real 'why' goes in TSDoc (@remarks) on an exported lib/ "
  + "function, in the commit body, or in docs/decisions/ADR-NNN.md. Lint and TypeScript "
  + "directives in comments are never honored.";

function layered(file) {
  if (!SCOPED) return file;
  const layer = layerPath(file);
  return file.startsWith("integrations/") && !layer.startsWith("tests/") ? `lib/${file}` : layer;
}

function inScope(file) {
  return SCOPE.test(layered(file)) && !file.endsWith(".d.ts");
}

/** All comment ranges of a file, without the false positives a regex would give. */
function commentRanges(ts, sf, text) {
  const jsxText = [];
  const nodes = [];
  const walk = (node) => {
    if (node.kind === ts.SyntaxKind.JsxText) jsxText.push([node.getFullStart(), node.getEnd()]);
    nodes.push(node);
    for (const child of node.getChildren(sf)) walk(child);
  };
  walk(sf);
  const insideJsxText = (pos) => jsxText.some(([start, end]) => pos >= start && pos < end);
  const ranges = new Map();
  const add = (list) => {
    for (const r of list ?? []) if (!insideJsxText(r.pos)) ranges.set(r.pos, r);
  };
  for (const node of nodes) {
    add(ts.getLeadingCommentRanges(text, node.getFullStart()));
    add(ts.getTrailingCommentRanges(text, node.getEnd()));
  }
  return [...ranges.values()];
}

function isExported(ts, stmt) {
  return (ts.canHaveModifiers?.(stmt) ? ts.getModifiers(stmt) : stmt.modifiers)
    ?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false;
}

function exportedName(ts, stmt) {
  if (stmt.name) return stmt.name.text;
  if (ts.isVariableStatement(stmt)) return stmt.declarationList.declarations.map((d) => d.name.getText()).join(", ");
  return "default export";
}

export function checkSourceFile(file, level) {
  const ts = loadTypeScript();
  if (!ts) return [finding(file, 1, "TypeScript is not installed.", "Run npm ci, then run the checks again.")];
  const text = read(file);
  const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind);
  const findings = [];

  for (const r of commentRanges(ts, sf, text)) {
    const body = text.slice(r.pos, r.end);
    if (body.startsWith("/**") && body !== "/**/") continue;
    if (body.startsWith("/// <reference")) continue;
    if (BANNER_RULE.test(body) || BANNER_TITLE.test(body)) continue;
    if (IS_TEST_FILE.test(layered(file)) && EXPECT_ERROR.test(body)) continue;
    const preview = body.replace(/\s+/g, " ").slice(0, 60);
    findings.push(finding(file, lineOf(text, r.pos), `Comment not allowed: ${preview}`, WHY_COMMENT, level));
  }

  if (SERVER_ONLY.test(layered(file)) && !IS_TEST.test(file) && !IS_TEST_FILE.test(layered(file))) {
    const first = sf.statements[0];
    const hasServerOnly = first && ts.isImportDeclaration(first)
      && first.moduleSpecifier.text === "server-only";
    if (!hasServerOnly) {
      findings.push(finding(
        file, 1, 'The first statement must be `import "server-only";`.',
        "Everything in lib/ is server-only (secrets, data access, authorization). The import makes "
          + "the build fail if a Client Component ever pulls this file into the browser.",
      ));
    }
    for (const stmt of sf.statements) {
      if (!isExported(ts, stmt) && !ts.isExportAssignment(stmt)) continue;
      const docs = (ts.getLeadingCommentRanges(text, stmt.getFullStart()) ?? [])
        .some((r) => text.startsWith("/**", r.pos));
      if (!docs) {
        findings.push(finding(
          file, lineOf(text, stmt.getStart(sf)), `Exported "${exportedName(ts, stmt)}" has no TSDoc.`,
          "Exported lib/ code is the contract the UI and the reviewers read: one summary line in the "
            + "present tense, then @param, @returns and @throws (see mauricio-conventions).",
          level,
        ));
      }
    }
  }
  return findings;
}

const commentsCheck = {
  name: "comments",
  fileLevel: true,
  applies: inScope,
  run(files) {
    const level = projectConfig().comments === "warn" ? "warn" : "error";
    return files.filter(inScope).flatMap((f) => checkSourceFile(f, level));
  },
};

export default commentsCheck;
