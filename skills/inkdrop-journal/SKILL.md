---
name: inkdrop-journal
description: Mauro's project records in Inkdrop (Coninsa/<project>/<folder>) — current state, business rules, ADRs and their register, board plans and logs, open questions, the QA delivery summary and team proposals in Coninsa/_Equipo. Use when planning a board, after a decision, a merged PR or a meeting, at the end of a board, or when closing a project. New project in Inkdrop: `inkdrop-new-project`.
---

# Inkdrop project records

Inkdrop holds what Mauricio needs to decide and to deliver: where the project stands, the
rules in force, the decisions, the plans and what happened on each board. Write with the
`inkdrop` MCP tools, following Inkdrop's `note-taking` skill for Markdown (and
`fill-out-template` for plans). Keep notes short. Read
[`Coninsa/_Equipo/00 Convención`](inkdrop://note/AUxEtVVQ) when in doubt: it wins over this
skill.

## Where things go

```text
Coninsa/
├── _Equipo/          team rules and proposals that serve every project
└── <project>/
    ├── 00 Índice            entry point for Mauricio
    ├── 01 Estado actual     one page; REWRITTEN, never appended to
    ├── 02 Reglas de negocio business rules in force; edited in place
    ├── ADR/        00 Registro de decisiones + ADR-NNN in force
    ├── Boards/     00 Plan maestro · 01 Mapa de fases · <board> · 1 Plan · <board> · 2 Log
    ├── QA/         00 Entrega QA + 0N <tema> (the cases, one note per topic)
    ├── Reuniones/  00 Preguntas abiertas y bloqueos · AAAA-MM-DD <meeting>
    ├── Referencia/ specs, reference policies, legacy material (does not change)
    └── Archivo/    replaced or rejected ADRs, drafts already applied, superseded lists
```

| Folder / note | What goes there | Kind |
|---|---|---|
| `00 Índice` | Reading order and what each folder holds | Living |
| `01 Estado actual` | Where we are, what blocks, what is next; one page | Living, rewritten at the end of each board |
| `02 Reglas de negocio` | Business rules in force, each with its source (ADR, Crédito answer, standard math) | Living |
| `ADR/00 Registro de decisiones` | One row per decision (also tooling exceptions); the row wins over the note | Living |
| `ADR/ADR-NNN: <claim>` | Architecture or data decisions with evaluated options | Immutable |
| `Boards/00 Plan maestro`, `01 Mapa de fases` | Requirements, phases, overall status | Living |
| `Boards/<board> · 1 Plan` | Decisions, phases mapped to HQ tasks, merge order | Frozen when Mauricio approves; only checkboxes change |
| `Boards/<board> · 2 Log` | What happened on each PR: reviews, blockers, deviations, merge, proposed version | One entry per PR while the board is open; never edited after it closes |
| `QA/00 Entrega QA` | Delivery document: one row per topic (cases, ✅, ⏳, ⛔, what blocks), critical cases, what is missing to deliver, release reports | Living |
| `QA/0N <tema>` | The case table of one topic (`qa-docs` §3), rows copied from each merged PR's `## QA` section | Living: new rows appended, results updated in place |
| `Reuniones/00 Preguntas abiertas y bloqueos` | One row per blocking question: code, question, to whom, what it blocks, status | Living |
| `Reuniones/AAAA-MM-DD <meeting>` | Agenda, answers, outcome | Immutable |
| `Referencia/` | Specs, reference policies, legacy | Does not change |
| `Archivo/` | What was replaced, rejected or applied | History only |
| `_Equipo/Propuesta mauricio-agents · <title>` | A rule, check, domain or skill change for the team repo (`lead-delegation` §6a) | Until Mauricio adds it to the repo, then deleted |

QA lives here by default (`qa-docs` §0, `"qa": "inkdrop"`). With `"qa": "repo"` the cases live
in `docs/qa/` and `QA/` keeps only `00 Entrega QA` with links to them.

> [!IMPORTANT]
> **You are the only writer.** Nana and Camilin run in sandboxes and **can't read or write
> Inkdrop**. Anything they need (a decision, a rule, a constraint, the next free QA IDs) goes
> into the task text, and accepted ADRs are saved by the worker in `docs/decisions/`
> (`lead-delegation` §5). What they produce for Inkdrop (QA rows) comes in the PR, and you copy
> it after the merge.

## Rules
1. **Living notes are edited in place**, never given a diary at the end: `01 Estado actual`,
   `02 Reglas de negocio`, `ADR/00 Registro`, `Reuniones/00 Preguntas abiertas`, `QA/00 Entrega QA`
   and the `QA/0N <tema>` notes.
2. **Immutable notes are created once and never edited:** each ADR, each meeting, and each
   board log once the board closes. A decision that changes gets a NEW ADR; edit its row in the
   register and move the old ADR to `Archivo/`.
3. **A plan is not a diary.** It is frozen when Mauricio approves it; afterwards only its
   checkboxes are ticked. Reviews, blockers and deviations go to `<board> · 2 Log`.
4. **A new ADR only for architecture or data with evaluated options.** A business rule goes
   straight to `02 Reglas de negocio`, plus a row in the register. A tooling exception (lint,
   `npm audit`) is only a row in the register, with no note.
5. **A blocking question is a row in `Reuniones/00`.** When answered: ✅ with the date, and the
   answer moves to `02 Reglas de negocio` or to an ADR.
6. **At the end of each board:** rewrite `01 Estado actual` and update `QA/00 Entrega QA`.
7. **Titles sort A→Z:** `00`–`09` for fixed notes, `ADR-NNN: <claim>`, `AAAA-MM-DD` for meetings,
   `<board> · N` in Boards. The notes Mauricio reads (`00`, Estado, Reglas, Reuniones) are in
   Spanish; ADRs, plans and logs may be in English. Code and identifiers stay as they are.
8. **A living note longer than about 300 lines is split** with Inkdrop's `split-long-note`
   skill; what is closed goes to `Archivo/`.
9. Never secrets or real personal data (credit reports, documents); test data is synthetic.

Find notebook IDs with `list-notebooks`; if a folder is missing, create it with
`inkdrop-new-project` or ask Mauricio. Always return the `inkdrop://note/<id>` link.
Alerts: `[!IMPORTANT]` for must-hold conditions, `[!WARNING]` for security or data risks,
`[!CAUTION]` for irreversible or production-impacting actions. Snippets use `filename` and
`line` attributes.

## Lifecycle
1. **Plan:** Mauricio creates `<board> · 1 Plan` in `Boards/` with rough requirements and says
   "fill out [title](inkdrop://note/…)". Use `fill-out-template`: ask the decisions with
   options, record answers (chosen + rejected + reason), write phases mapped to HQ tasks
   (owner, files, QA topic and next free QA IDs). Wait for "ok": the plan is frozen from then on. Create
   the HQ board and `<board> · 2 Log`.
2. **During the board:** after each merged PR, tick its checkbox in the plan and add one entry
   to the Log (PR number, what changed, review notes, deviations). Copy the PR's `## QA` rows
   into `QA/0N <tema>` (PR number as evidence) and update its row in `QA/00 Entrega QA`. Decisions: a row in
   `ADR/00 Registro` (plus an ADR note when rule 4 asks for one); business rules in
   `02 Reglas de negocio`; blocking questions in `Reuniones/00`.
3. **End of board:** close the Log with the outcome (done, deviations, pending) and the proposed
   version; write the release QA report in `QA/00 Entrega QA` (`qa-docs` §4); rewrite
   `01 Estado actual`; list the open `_Equipo` proposals for Mauricio.
4. **Delivery:** write the Project report (purpose, architecture diagram, data flow, decisions
   table, security and personal data, how to run/test/deploy, limits, timeline) and the RFC
   draft (fields in `coninsa-delivery`). Assign a `docs(readme)` task to turn the report into
   `README.md` + `docs/decisions/`.
