---
name: qa-docs
description: How the team writes Coninsa's QA documentation in the repo (docs/qa/) — QA plan, test-case files per feature written in the same PR as the code, manual-check evidence, and the release QA report with raw verification outputs. Use in every task that adds or changes behaviour, and at the end of every board or release.
---

# QA documentation (`docs/qa/`)

Coninsa requires documented, executed tests before an app is delivered. The QA files
live **in the repo, next to the code**, so they are reviewed in the same PR, versioned
with tags, and delivered with the code.

Language: English, unless the project's CLAUDE.md sets `QA language: es` (TPI's choice).

**Where QA lives is a project choice:** `coninsa.checks.json → "qa"`. With `"repo"` (default)
everything below applies. With `"inkdrop"`, PRs carry no `docs/qa/` file: the worker runs
`bash scripts/checks/verify.sh --log-dir <folder>` and pastes the test summary in the PR,
and Mauro writes the QA note in Inkdrop from those logs (the sandboxes can't reach Inkdrop).

## 1. Structure
```
docs/qa/
├── README.md                  # QA plan + index of features and case-ID prefixes
├── <feature>/
│   ├── server.md              # Nana: automated server cases (authz, validation, data, APIs)
│   └── ui.md                  # Camilin: UI cases, automated + manual checks
├── evidence/<feature>/        # screenshots for manual checks: QA-<FEAT>-5xx.png
└── reports/
    ├── vX.Y.Z.md              # release QA report
    └── vX.Y.Z/                # raw outputs: vitest-junit.xml, tsc.log, lint.log, build.log, audit.log
```
Ownership (no collisions): Nana owns `server.md` and `reports/`; Camilin owns `ui.md` and
`evidence/`; `README.md` is one named task at a time.

## 2. Case IDs
`QA-<FEAT>-NNN`, with `<FEAT>` a short uppercase feature code from `README.md`
(e.g. `AUTH`, `SEARCH`). Server cases `001–499`, UI cases `500–999`. IDs never change
or get reused; a removed case is marked `Retired`.

## 3. Case file (written in the same PR as the code)
```markdown
# <Feature> — server cases

Requirement: <one line, link to the plan or ADR>
Last run: YYYY-MM-DD · commit <sha> · PR #<n>

| ID | Case | Type | Role | Preconditions | Test / Steps | Expected | Result | Evidence |
|---|---|---|---|---|---|---|---|---|
| QA-AUTH-001 | No session opens /clientes | authz | — | Signed out | `tests/authz.test.ts` › "/clientes role none" | 401 → redirect to sign-in | ✅ Pass | PR #4 |
| QA-AUTH-002 | consulta exports customers | authz | consulta | Session as consulta | `tests/authz.test.ts` › "/clientes/exportar role consulta" | 403 | ✅ Pass | PR #4 |
```
- **Type**: `unit`, `integration`, `authz`, `validation`, `manual`.
- **Result**: `✅ Pass`, `❌ Fail` (with the defect and PR that fixes it), `⏸ Blocked`
  (with the reason), `Retired`.
- Every row of the PR's edge-case table (`tdd-edge-cases`) appears here.
- **Manual** UI cases (Camilin): numbered steps, role, browser, and a screenshot in
  `evidence/<feature>/QA-<FEAT>-5xx.png`. Always check: each role's navigation, the
  keyboard-only path, 360 px width, 200% zoom, reduced motion, and the loading, empty,
  error and success states.
- Data in cases and screenshots is **synthetic**. Never real names, ID numbers, emails,
  addresses or figures from customers.

## 4. Release QA report (end of board / before delivery)
Mauro assigns a `docs(qa): release report vX.Y.Z` task to Nana. Capture the raw outputs:
```bash
bash scripts/checks/verify.sh --log-dir docs/qa/reports/vX.Y.Z
```
It writes `tsc.log`, `eslint.log`, `checks.log`, `vitest.log`, `vitest-junit.xml`,
`build.log` and `audit.log`.
Review the logs before committing: no secrets, tokens, connection strings or personal data.

Then write `docs/qa/reports/vX.Y.Z.md`:
```markdown
# QA report — <app> vX.Y.Z
Date · commit <sha> · environment: local Docker, Node 22, PostgreSQL <version>

## Scope
Features and PRs included.

## Summary
| Cases | Pass | Fail | Blocked | Retired |
| By type: authz / validation / unit / integration / manual |

## Verification
| Check | Result | Raw output |
| tsc --noEmit | ✅ 0 errors | reports/vX.Y.Z/tsc.log |
| lint | ✅ | … | team checks | ✅ | … | vitest | ✅ N passed | … | build | ✅ | … | npm audit --omit=dev | ✅ 0 high/critical | … |

## Authorization matrix
Routes × roles covered, all allowed/denied as expected (link to QA-*-authz rows).

## Manual functional checks
List with case IDs and evidence.

## Defects
Found → fixed (PR) · open → known issue with risk and owner.

## Personal data
Fixtures, logs and evidence use synthetic data only; how it was checked.

## Sign-off
Prepared by: Nana / Camilin (agents) · Reviewed by: Mauricio Alfonso, YYYY-MM-DD
```
The release can't be proposed while any case is `❌ Fail` without an accepted known issue.

## 5. Sandbox projects
Same structure, lighter: no authz matrix (no login), no audit of server dependencies
beyond `npm audit`; manual checks and synthetic data rules still apply.
