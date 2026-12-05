---
name: mauricio-conventions
description: Mauricio's coding, git and versioning conventions for Coninsa TypeScript/Next.js projects — TSDoc, comments, naming, Conventional Commits, branch names, PR titles and SemVer tags. Use before writing any code, commit, branch, PR or release.
---

# Mauricio's conventions

Commit style comes from how Mauricio already works (see `references/examples.md`).
Folder structure comes from `coninsa-stack`; this skill does not repeat it.

## 1. Language
English for everything you write. UI copy is Spanish (Colombia).

## 2. TSDoc (the TypeScript version of his Google-style docstrings)
Every exported function, component, hook, type and module gets a TSDoc block.

```ts
/**
 * Builds the customer profile from CBR data and our own aggregates.
 *
 * One paragraph on the behaviour and the important rule behind it.
 *
 * @param documentId - Identification number, as a string to keep leading zeros.
 * @param options - Optional flags. `includeContracts` defaults to `false`.
 * @returns The profile, or `null` when the customer does not exist.
 * @throws {CbrApiError} When CBR answers with a 5xx after all retries.
 *
 * @remarks
 * - Edge cases or design decisions a reviewer should know (the "Notes" section).
 */
```
- Summary line in the present tense ("Builds…", "Returns…").
- `@throws` whenever it throws on purpose; `@remarks` for the "why".
- Components: describe what it shows and its props type.

## 3. Comments and naming
- Comments explain **why**, not what. Section banners in long files and test files:
  ```ts
  // ----------------------------------------------------------------------
  // 1. AUTHORIZATION MATRIX
  // ----------------------------------------------------------------------
  ```
- `camelCase` functions/variables, `PascalCase` components/types, `kebab-case` route
  folders, `PascalCase` component folders with `Name.tsx` + `Name.module.css`.
- No `any`. If a type is truly unknown, `unknown` + narrowing (or Zod).

## 4. Branches
`<type>/<agent>-<short-slug>` from `main`: `feat/nana-entra-login`,
`fix/camilin-search-empty-state`. One task = one branch = one PR.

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
