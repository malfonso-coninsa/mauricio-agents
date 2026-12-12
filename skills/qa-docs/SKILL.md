---
name: qa-docs
description: How the team writes Coninsa's QA documentation — by default in Inkdrop (Coninsa/<project>/QA/, written only by Mauro from the QA rows each PR carries), or in the repo (docs/qa/) when the project sets "qa": "repo". Case IDs, the case table, manual-check evidence and the release QA report. Use in every task that adds or changes behaviour, and at the end of every board or release.
---

# QA documentation

Coninsa requires documented, executed tests before an app is delivered.

Language: English, unless the project's CLAUDE.md sets `QA language: es` (TPI's choice).

## 0. Where QA lives: `coninsa.checks.json → "qa"`

**`"inkdrop"` (team default).** QA lives in Inkdrop, `Coninsa/<project>/QA/`:
`00 Entrega QA` (one row per topic: cases, ✅, ⏳, ⛔, what blocks, note) and one note per
topic, `0N <tema>`, with the case table of §3. Mauricio reads it there.
- **Only Mauro writes in Inkdrop.** Nana and Camilin run in sandboxes and can't reach it (and
  must not: the Inkdrop server gives full access to every note). One writer means no
  conflicts and one format.
- **The worker** puts its cases in the PR body, section `## QA`, as rows of the §3 table with
  their results and the `verify.sh` summary line. No `docs/qa/` file. Manual UI checks name
  their screenshots; Mauricio attaches them in Inkdrop.
- **Mauro**, after each merge: copies the PR's QA rows into `QA/0N <tema>` (new IDs appended,
  changed results updated in place, the PR number as evidence) and updates the counts in
  `QA/00 Entrega QA` (`inkdrop-journal`). A PR without its QA rows is not ready to hand over.
- The release QA report (§4) becomes a section of `QA/00 Entrega QA` at the end of each
  board; the raw verification outputs stay with Mauricio (`verify.sh --log-dir`).

**`"repo"`.** For a project whose QA must travel with the code (TPI asks for files):
everything in §1–§5 lives in `docs/qa/`, written by the workers in the same PR as the code.

§2 (case IDs), §3 (the case table) and §4 (the release report) are the same in both.

## 1. Structure (`"qa": "repo"` only)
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
In Inkdrop the topic number is the prefix instead: `QA-<N>NN`, with `<N>` the topic of
`QA/0N <tema>` (QA-301 is the first case of `03 Motor financiero`). Mauro gives the next free
IDs in the task text.

## 3. Case table (written in the same PR as the code: the PR's `## QA` section, or the case file)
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
- **Manual** UI cases (Camilin): numbered steps, role, browser, and a screenshot
  (`evidence/<feature>/QA-<FEAT>-5xx.png` in the repo; in Inkdrop, attached by Mauricio). Always check: each role's navigation, the
  keyboard-only path, 360 px width, 200% zoom, reduced motion, and the loading, empty,
  error and success states.
- Data in cases and screenshots is **synthetic**. Never real names, ID numbers, emails,
  addresses or figures from customers.

## 4. Release QA report (end of board / before delivery)
In Inkdrop: Mauro runs `bash scripts/checks/verify.sh --log-dir <folder outside the repo>`
locally and writes the report below as a section of `QA/00 Entrega QA`. In the repo:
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
