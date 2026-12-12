import assert from "node:assert/strict";
import { test } from "node:test";
import { checkEnvExample } from "../../templates/project/scripts/checks/check-env-example.mjs";

const FAKE = "abc123-synthetic-not-a-secret";

test("a variable with a value fails and the message never shows the value", () => {
  const findings = checkEnvExample(".env.example", `SESSION_SECRET=${FAKE}\n`);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].line, 1);
  assert.match(findings[0].message, /SESSION_SECRET/);
  assert.ok(!JSON.stringify(findings).includes(FAKE));
});

test("names only, comments and blank lines pass", () => {
  const text = "# Names only.\nDATABASE_URL=\n\nSESSION_SECRET=\nexport LOG_LEVEL=\nAPP_NAME=\"\"\n";
  assert.deepEqual(checkEnvExample(".env.example", text), []);
});

test("a placeholder in angle brackets passes", () => {
  assert.deepEqual(checkEnvExample(".env.example", "ENTRA_TENANT_ID=<tenant id from Entra>\n"), []);
});

test("a line that is not NAME= fails", () => {
  assert.equal(checkEnvExample(".env.example", "just some text\n").length, 1);
});

test("Windows line endings and a trailing comment after an empty value pass", () => {
  assert.deepEqual(checkEnvExample(".env.example", "DATABASE_URL=\r\nGEMINI_MODEL= # set per environment\r\n"), []);
});

test("every line with a value is reported with its line number", () => {
  const findings = checkEnvExample(".env.example", `A=\nB=${FAKE}\n# c\nC=localhost\n`);
  assert.deepEqual(findings.map((f) => f.line), [2, 4]);
});
