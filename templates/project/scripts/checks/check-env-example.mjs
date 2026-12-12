/**
 * `.env.example` holds names only (v0.12.0). Every line is a comment, blank, `NAME=` or
 * `NAME=<description>` (a placeholder in angle brackets). Any other value is an error, because
 * the file is committed and a real-looking value there is a leaked secret (Cybersecurity
 * review). The message names the variable and never prints its value.
 */

import path from "node:path";
import { finding, read } from "./lib.mjs";

const EXAMPLE = /^\.env(\.[\w-]+)?\.(example|sample|template)$/;
const ENTRY = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/;
const EMPTY = /^\s*(?:""|'')?\s*$/;
const PLACEHOLDER = /^\s*<[^<>]+>\s*$/;

const WHY = "`.env.example` holds names only, because it is committed. Real values go in `.env.local` "
  + "and, in Azure, in Key Vault. If this value was ever real, rotate it.";

/**
 * Checks one `.env.example`-style file.
 *
 * @param file - Path relative to the project root.
 * @param text - The file's content.
 * @returns One finding per line that has a value.
 */
export function checkEnvExample(file, text) {
  const findings = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.replace(/\r$/, "");
    if (!line.trim() || line.trim().startsWith("#")) return;
    const m = ENTRY.exec(line);
    if (!m) {
      findings.push(finding(file, i + 1, "Line is not NAME= (names only).", WHY));
      return;
    }
    const value = m[2].replace(/\s+#.*$/, "");
    if (EMPTY.test(value) || PLACEHOLDER.test(value)) return;
    findings.push(finding(file, i + 1, `${m[1]} has a value (not shown).`, WHY));
  });
  return findings;
}

const envExampleCheck = {
  name: "env-example",
  fileLevel: true,
  run(files) {
    return files.filter((f) => EXAMPLE.test(path.posix.basename(f))).flatMap((f) => checkEnvExample(f, read(f)));
  },
};

export default envExampleCheck;
