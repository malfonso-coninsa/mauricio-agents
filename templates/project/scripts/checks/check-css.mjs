/**
 * CSS Modules use only Coninsa layer-2 tokens and accessible motion.
 */

import { finding, lineOf, read } from "./lib.mjs";

const RULES = [
  {
    re: /#[0-9a-fA-F]{3,8}\b/g,
    message: (m) => `Raw color ${m}.`,
    why: "Components use only layer-2 tokens (var(--color-primary)), so a brand change is one edit "
      + "in styles/tokens.css and TPI sees no off-brand colors.",
  },
  {
    re: /\b(?:rgba?|hsla?)\(/g,
    message: (m) => `Raw color function ${m}…).`,
    why: "Same as raw hex: colors come from styles/tokens.css. Need a new shade? Ask Mauro to add a token.",
  },
  {
    re: /transition(?:-property)?\s*:\s*all\b/g,
    message: () => "`transition: all`.",
    why: "It animates layout properties by accident and hurts performance. Name the properties "
      + "(opacity, transform) and use --duration-* tokens.",
  },
  {
    re: /@(?:tailwind|apply)\b/g,
    message: (m) => `${m} directive.`,
    why: "Tailwind is outside the Coninsa standard: CSS Modules + tokens only.",
  },
];

/** Blanks CSS comments but keeps line numbers. */
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
}

export function checkCssFile(file) {
  const text = stripComments(read(file));
  const findings = [];
  for (const rule of RULES) {
    for (const m of text.matchAll(rule.re)) {
      findings.push(finding(file, lineOf(text, m.index), rule.message(m[0]), rule.why));
    }
  }
  if (/\b(?:transition|animation)\s*:/.test(text) && !/prefers-reduced-motion/.test(text)) {
    findings.push(finding(
      file, 1, "Motion without a prefers-reduced-motion rule.",
      "WCAG: people who turn motion off must get no animation. Add "
        + "@media (prefers-reduced-motion: reduce) { … transition: none; } in this file.",
    ));
  }
  return findings;
}

const cssCheck = {
  name: "css",
  fileLevel: true,
  applies: (file) => file.endsWith(".module.css"),
  run(files) {
    return files.filter(this.applies).flatMap(checkCssFile);
  },
};

export default cssCheck;
