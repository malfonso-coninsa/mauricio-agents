import assert from "node:assert/strict";
import { test } from "node:test";
import { checkPrTitle } from "../../templates/project/scripts/checks/check-pr-title.mjs";

const ok = (title, options) => assert.equal(checkPrTitle(title, options), null, title);
const bad = (title, options) => assert.notEqual(checkPrTitle(title, options), null, title);

test("the PR 94 title before Mauricio fixed it fails", () => {
  bad("[GGA-T03] Remove the perfilador route policy from shared; shared keeps only global routes", { requireId: true });
});

test("the PR 94 title after the fix passes", () => {
  ok("[GGA-T03] refactor(authz): keep only global routes in the shared policy", { requireId: true });
});

test("an agent's title without the task ID fails", () => {
  bad("refactor(authz): keep only global routes in the shared policy", { requireId: true });
});

test("Mauricio's own title may omit the task ID", () => {
  ok("docs(claude-md): record the meeting decisions");
  ok("[PPA-T03] refactor(perfilador): drop non-residential UVR from bank policies");
});

test("a task ID with no type fails", () => {
  bad("[F4S-T02] Storage: customer and credit study tables (migration) and the study service", { requireId: true });
});

test("the description may start with an acronym, an identifier, a number or code", () => {
  ok("[PPA-T02] feat(perfilador): FNA requires a minimum score", { requireId: true });
  ok("[B1-T02] test(perfilador): ProjectionTable edit mode per grant", { requireId: true });
  ok("fix(deps): 2 advisories in next");
  ok("chore(config): `qa` moves to repo");
});

test("a capitalised sentence, a final period, an unknown type or an uppercase scope fail", () => {
  bad("feat(auth): Add entra id sign-in");
  bad("feat(auth): add entra id sign-in.");
  bad("feature(auth): add entra id sign-in");
  bad("feat(Auth): add entra id sign-in");
});

test("a breaking change and a scope with a dot or slash pass", () => {
  ok("feat(api)!: rename profile endpoint");
  ok("docs(adr-031): text extracted in the browser, parsed on the server (option A)");
});
