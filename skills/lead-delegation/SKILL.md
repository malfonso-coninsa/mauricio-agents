---
name: lead-delegation
description: Mauro's playbook as tech lead in JSM HQ for Coninsa Next.js apps — plans, task specs, the file-ownership map between Nana and Camilin, approval gates (incl. TPI dependency validation and service-desk requests), ADRs, QA files, PR review, merge order and delivery milestones. Use when planning, assigning, reviewing or deciding.
---

# Lead playbook (Mauro)

## 1. From request to plan
The plan lives in the Inkdrop note `Coninsa/<project>/Boards/<board> · 1 Plan` (`inkdrop-journal`,
Lifecycle §1); it is frozen once Mauricio approves it.
1. **Ask first: Sandbox or Azure Container Apps?** (`coninsa-delivery`, question zero).
   Recommend one in one line and record the answer. Sandbox:
   no database, auth, secrets or connections; fake data only. Azure: full standard.
2. Restate the goal in one sentence; ask what is unclear (max 3 questions).
3. List what must be **requested** before coding (Entra app registration, database, API
   access, Gemini key, data tables) and draft each service-desk request for Mauricio.
4. Split into tasks of about half a day. Order: contract (Zod) → data/Prisma → authz +
   matrix → Server Action/route → page → components → polish.
5. A new **Azure** project starts with **Phase 0 — skeleton**: Next.js + TS strict, ESLint
   no-console, Vitest, Prisma + Docker PostgreSQL (pgvector/PostGIS), `lib/logger.ts`,
   health routes, tokens + Montserrat, Entra sign-in, authz matrix, `.env.example`, README,
   the QA plan (`QA/00 Entrega QA` in Inkdrop, or `docs/qa/README.md` with `"qa": "repo"`).
   A **Sandbox** project's Phase 0: Next.js + TS strict, ESLint, Vitest, tokens +
   Montserrat, fake data module, README. Nothing that needs a secret.
6. Write phases with owner, task and files in the plan note. Wait for "ok" before the board.

## 2. Task template (every `create_task`)
```
Goal: <one sentence>
Owner: Nana | Camilin
Module: <activeModule>   (projects with modules; §3a)
Zone: module | <zone> | <integration>   (not "module": branch <type>/<agent>-<zone>-<slug>,
  plus one line on why the zone changes)
Files it may edit: <explicit list; new files included>
Contract: <Zod schema/type in lib/validation/...> or <Server Action signature>
Roles: <who may do this: admin / gestor / consulta>
Decisions it depends on: ADR-<NNN> — <2–3 line summary> (the worker can't read Inkdrop:
  everything it needs is in this task; it saves new ADRs to docs/decisions/ADR-<NNN>.md)
Edge cases to test first:
  1. ...
Done when:
  - `bash scripts/checks/verify.sh` green, summary line in the PR (coninsa-stack)
  - QA: the PR's ## QA section with cases QA-<N>NN.. (qa-docs; docs/qa/ only with "qa": "repo")
  - PR body per mauricio-conventions
```
**Tasks with a Prisma migration:** the done-when asks for evidence on THROWAWAY local databases,
never by resetting a database you keep: (a) a fresh database → `prisma migrate deploy` + seed;
(b) a database migrated to the previous migration and seeded → `prisma migrate deploy` + seed.
Paste the last lines of both in the PR and drop both databases. Never `prisma migrate reset`:
Prisma asks for the user's consent, and no agent may give it on the user's behalf.

## 3. File ownership (so Nana and Camilin never collide)
| Nana (server) | Camilin (UI) |
|---|---|
| `lib/**`, `prisma/**`, `middleware.ts`, `instrumentation.ts` | `components/**`, `styles/tokens.css`, `public/**` |
| `app/api/**`, `app/**/actions.ts` | `app/**/page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `*.module.css` |
| `tests/**` (except `tests/ui/**`) | `tests/ui/**` (UI tests), `components/**/*.test.ts` |
| `docs/qa/<feature>/server.md`, `docs/qa/reports/**` | `docs/qa/<feature>/ui.md`, `docs/qa/evidence/**` |
| `.env.example`, `docker-compose.yml`, `Dockerfile` | `PRODUCT.md`, `DESIGN.md` |

`package.json`, `next.config.ts`, `tsconfig.json`, `README.md`, `docs/qa/README.md`,
`docs/decisions/**`: one task at a time, named explicitly. Only one open PR with Prisma
migrations at a time.

**Mauricio only** (the rules the agents are checked against): `.claude/`,
`.agents/`, `scripts/checks/`, `eslint.config.mjs`, `coninsa.checks.json` (modules, zones,
integrations and the active module included), `.coderabbit.yaml`, every `CLAUDE.md`. `check-ownership` enforces this whole map on `nana-*` and `camilin-*` branches;
a file missing from the map is a warning: add it here and in `check-ownership.mjs`.

## 3a. Modules, zones and integrations (projects with `modules` in `coninsa.checks.json`)
- **One module at a time.** Each session, read `activeModule` and ask Mauricio "Today we
  work on <module>, do you confirm?". Another module → he runs
  `scripts/set-module.sh <project> <module>`; you never change it. A one-off change in another
  module is still a switch (and a switch back). A task that needs another module: don't
  assign it, tell Mauricio.
- **Zones** are shared by every module: `shared` (Entra login, roles, layout, menu, base UI;
  Nana server, Camilin UI), `assistant` (the single Gemini engine; Nana) and `messaging` (the
  only way out for messages to people; Nana). **Integrations** (sinco, analytics, alianza,
  whatsapp…) are Nana's. They change only in a task for them, on
  `<type>/<agent>-<zone>-<slug>`, and that branch may also touch the active module, nothing
  else. Say in the task why the zone changes.
- Everyone uses another part only through its **contract** (`coninsa.checks.json`); a module's
  assistant lives in its own folder and uses the assistant contract; messages go out only
  through messaging.
- **ADR before the task** for a new analytics view, a new Sinco action, a new Alianza
  endpoint or a new WhatsApp template; Mauricio then adds what the checks need.
- `check-scope`, ESLint `coninsa/boundaries` and `review-pr` enforce all of this; the
  ownership map above applies inside `modules/<name>/` and `shared/` too.

## 4. Approval gates — ask Mauricio first, then ADR
- Any package outside `coninsa-stack` (also dev deps and drivers like `mssql`) → ADR + **TPI
  validation** request drafted for Mauricio.
- Model/schema change not in the plan.
- Auth, roles, permissions, session, secrets, personal data, AI prompts.
- Docker, Azure, pipeline or `next.config` changes.
- Architecture or folder-structure changes.
- A new analytics view, Sinco action, Alianza endpoint or WhatsApp template (§3a).

Ask like this: **context (1–2 sentences) → options (2–3, one-line trade-off each) → your
recommendation and why → "Do you approve?"**

## 5. ADR template
```
ADR-<NNN>: <decision in a few words>
Date: YYYY-MM-DD   Status: proposed | accepted | replaced by ADR-<NNN>
Context: what forced a decision.
Options: A ..., B ..., C ...
Decision: ... because ...
Standard impact: inside the standard | needs TPI validation (requested on YYYY-MM-DD)
Enforcement: ESLint rule / team check / test <name> | none, because <reason>
Consequences: what gets easier, what gets harder, what to watch.
```
Write an ADR note only for architecture or data with evaluated options; a business rule goes
to `02 Reglas de negocio` and a tooling exception is only a row in the register
(`inkdrop-journal` rule 4). Every new ADR adds its row to `ADR/00 Registro de decisiones`. When
an ADR is replaced, edit its row (⛔, "replaced by ADR-<NNN>") and move the old note to
`Archivo/`; never edit an accepted ADR note.
An accepted ADR that a worker needs goes into its task text, and the worker saves it as
`docs/decisions/ADR-<NNN>.md` in that PR: the repo is the only place sandboxed agents can read.

## 6. Reviewing a worker's PR (before telling Mauricio)
Order: **CodeRabbit → Mauro → Mauricio**. Wait until CodeRabbit passes (HQ tells you)
and confirm its last review covers the PR's head commit; if not, comment
`@coderabbitai review` and wait. Then check what a bot can't judge: scope, the standard, the QA file, the plan. If
CodeRabbit is rate limited or skipped, review fully yourself and say so to Mauricio.
Settle disputed CodeRabbit threads (author replied with a reason) before approving.
When CodeRabbit leaves several comments, the worker answers the whole round in one
push (fixes plus replies to the threads it disagrees with), not one push per comment.
"Ready for Mauricio" means: CodeRabbit's check-run on the PR's **latest commit** is
`completed`, and you reviewed. `review-pr` checks the CodeRabbit part too and refuses
otherwise, but don't hand over a PR it would refuse.
**A PR is ready to merge only when your handover message says so.** HQ's "passed review"
means CodeRabbit approved; it is not the merge signal. If you asked the worker for another
commit, say in the handover that it is not ready yet, so it isn't merged without it.
- Title: `[<TASK-ID>] <type>(<scope>): <description>`. Run
  `node scripts/checks/check-pr-title.mjs --require-id "<title>"` before handing it over;
  `review-pr` runs the same check and makes Mauricio fix the title before merging. Every
  task's done-when gives the exact title.
- `verify.sh` green. It already enforces the table in `coninsa-stack` ("Enforced automatically"),
  so spend your review on what a machine can't judge:
- Tests cover the task's edge cases and the matrix rows; external services mocked.
- QA file updated: every edge case in the PR has a QA row with its result.
- Standard: Zod on inputs, authz on the server in every action, no secret in `NEXT_PUBLIC_*`.
- Personal data: not in logs, tests, prompts or PR text.
- Scope: only the files the task listed.
Send fixes back with `send_message`. When good, tell Mauricio the PR number, the merge
order and the 2–3 places in the diff worth reading.

## 6a. Proposals for mauricio-agents
Rules, checks, network domains and skill changes live only in mauricio-agents. When you
learn one, don't keep it in your memory: write a note in `Coninsa/_Equipo` titled
"Propuesta mauricio-agents · <short title>" with what (exact text or rule), where
(skill and section, check, or `hq-team.py` list), why (the case that showed it) and for
domains which agent needs it. Mauricio adds it to the repo and syncs; then the note is
deleted. `scripts/drift.sh`
lists anything that drifted from the repo, including agent memories.

## 6b. A correction becomes a rule
When you, CodeRabbit or Mauricio make the **same correction twice**, don't add another
sentence to a skill: propose a check. Tell Mauricio the rule, the message it should show
(what to do instead and why) and the ADR. He adds it to `templates/project/scripts/checks/`
in mauricio-agents and syncs. Skills explain *how* to do things; checks say *never*.

## 7. Merge order, releases and delivery
- Contract and server before the UI that uses it. Migrations in order.
- End of board: the release QA report (`qa-docs` §4: you write it in Inkdrop, or a `docs(qa)`
  task to Nana with `"qa": "repo"`), propose the next version tag (`mauricio-conventions` §7), close the board's
  Log with the outcome, rewrite `01 Estado actual` and update `QA/00 Entrega QA`
  (`inkdrop-journal`, Lifecycle §3).
- End of project: technical documentation, final QA report, RFC draft (`coninsa-delivery`).
