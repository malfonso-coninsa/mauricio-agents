---
name: mauricio-conventions
description: Mauricio's coding, git and versioning conventions for Coninsa TypeScript/Next.js projects — the comment policy, TSDoc on lib/ exports, naming, Conventional Commits, branch names, PR titles and SemVer tags. Use before writing any code, commit, branch, PR or release.
---

# Mauricio's conventions

Commit style comes from how Mauricio already works (see `references/examples.md`).
Folder structure comes from `coninsa-stack`; this skill does not repeat it.

## 1. Language
English for everything you write. UI copy is Spanish (Colombia).

## 2. Comments and TSDoc (enforced by `scripts/checks`)
Comments go stale and give an agent a place to justify a bad pattern instead of fixing it.
So the rule is simple, and the checks enforce it:
- **No comments** in `app/`, `components/`, `lib/`, `tests/`, `middleware.ts`,
  `instrumentation.ts`. Lint and TypeScript directives (`eslint-disable`, `@ts-ignore`) are
  never honored either.
- **TSDoc is required on everything exported from `lib/`**: it is the contract Camilin and
  the reviewers read. Elsewhere TSDoc is allowed, not required.
- **In tests only**, `// @ts-expect-error: <why the input is invalid on purpose>` is allowed,
  to prove that the code rejects bad input. Without a description it fails.
- **Section banners** are allowed in long files and test files:
  ```ts
  // ----------------------------------------------------------------------
  // 1. AUTHORIZATION MATRIX
  // ----------------------------------------------------------------------
  ```

```ts
/**
 * Builds the customer profile from CBR data and our own aggregates.
 *
 * @param documentId - Identification number, as a string to keep leading zeros.
 * @returns The profile, or `null` when the customer does not exist.
 * @throws {CbrApiError} When CBR answers with a 5xx after all retries.
 *
 * @remarks
 * Edge cases or design decisions a reviewer should know.
 */
```

**Where the "why" goes instead:** a clear name first; then `@remarks` on the exported `lib/`
function; the commit body; or `docs/decisions/ADR-NNN.md` when it is a team decision.
The Inkdrop Binnacle is for Mauro and Mauricio: Nana and Camilin can't read it.

**Harvested for Mauricio:** when you delete or move a comment that holds business
knowledge (Crédito policies, tolerances, bank rules, 🧪/⏳ values, why a number is what it
is), list it in the PR body under `## Harvested for Mauricio`, with file, line and the
original text, even if the why also moved to TSDoc or the commit body. It feeds
Mauricio's Zettelkasten; nothing he needs is lost in a diff.

**When a check blocks you:** fix the cause; the message says why. Never work around it. If you
think the rule is wrong, tell Mauro: rules change in mauricio-agents, never in your PR.

## 3. Naming
- `camelCase` functions/variables, `PascalCase` components/types, `kebab-case` route
  folders, `PascalCase` component folders with `Name.tsx` + `Name.module.css`.
- No `any` (enforced). If a type is truly unknown, `unknown` + narrowing (or Zod).

## 4. Branches
`<type>/<agent>-<short-slug>` from `main`: `feat/nana-entra-login`,
`fix/camilin-search-empty-state`. One task = one branch = one PR.
A task for a zone or integration (`Zone:` in the task) starts its slug with that name:
`feat/nana-sinco-outbox`, `feat/camilin-shared-menu`. Those names are reserved: a module task
never starts its slug with one.

## 5. Commits — Conventional Commits
```
<type>(<scope>): <imperative summary, lowercase, no period>

- Optional bullet explaining a second change.
```
- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `chore`, `perf`, `ci`, `build`.
- Scopes: `auth`, `authz`, `db`, `api`, `ai`, `ui`, `tokens`, `logger`, `deps`,
  `docker`, `ci`, or the feature name (`customers`, `profiles`).
- Imperative mood, header ≤ 72 characters, details in the body.
- One commit per logical change, tests in the same commit as the code they cover.
- Breaking change: `feat(api)!: rename profile endpoint` + a `BREAKING CHANGE:` line.

## 6. Pull requests
- Title: `[TASK-ID] <conventional header>`, e.g. `[T-4] feat(auth): add entra id sign-in`.
  Mauricio's `review-pr` strips `[TASK-ID]` when squash-merging.
- Body (keep it short):
  ```markdown
  ## What
  One or two sentences.
  ## Why
  The decision, and the alternative rejected (one line).
  ## Edge cases (tests written first)
  | # | Case | Role | Test | Expected | Result |
  ## Verification
  tsc ✅ · lint ✅ · vitest ✅ (N passed) · build ✅ · npm audit --omit=dev ✅
  ## QA
  `docs/qa/<feature>/server.md` or `ui.md` updated (case IDs QA-…)
  ## Security / personal data
  What could go wrong and how it is prevented, or "None".
  ## Review first
  `path/file.ts:42` — the core of the change.
  ```

## 6b. Review flow with CodeRabbit
When the repo has `.coderabbit.yaml`, CodeRabbit reviews every PR automatically and HQ
sends its comments back to the author.
- Fix **all** comments of a review in one push (each push triggers a new review and
  uses the hourly limit). Then resolve only the threads you actually fixed.
- If you disagree with a comment, reply in the thread with the reason (cite the
  Coninsa standard or the task) and leave it for Mauro; don't resolve it.
- Never use `@coderabbitai` approve/resolve commands, never add `WIP` or
  `[skip review]` to dodge a review, never weaken or skip tests to make it pass.
- If CodeRabbit is rate limited, say so in the PR and wait; don't push empty commits.

## 7. Versioning — SemVer tags
- One repository per app → tags `vX.Y.Z`; `package.json` `version` equals the tag.
- Since the last tag: `!`/`BREAKING CHANGE` → major (minor while < 1.0.0), any `feat` →
  minor, only `fix`/`perf` → patch, only `docs`/`test`/`chore` → no release.
- Agents never tag. At the end of a board Mauro proposes the version with the commits
  that justify it; Mauricio runs `git tag -a vX.Y.Z -m "vX.Y.Z" && git push origin vX.Y.Z`
  and adds the entry to `docs/CHANGELOG.md`.
