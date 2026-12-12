# mauricio-agents

My Coninsa app team: three agents in [JSM HQ](https://github.com/jsmastery-pro/jsm-hq)
that build Coninsa applications (Sandbox or Azure Container Apps) under the company's
Web Application Development standard (v1.5), with tests first and QA documentation in
every PR.

| Agent | Role | Runs in |
|---|---|---|
| **Mauro** | Lead: plans, delegates, reviews, keeps the project records in Inkdrop (`Coninsa/<project>`: state, rules, ADRs, plans, logs, questions, RFC). Never writes app code. | Local mode (reads `~/.claude`, has Inkdrop) |
| **Nana** | Server: `lib/`, Prisma, Entra ID sessions + RBAC, Zod, route handlers, Server Actions, Gemini, integrations | Docker Sandbox (2 GB) |
| **Camilin** | UI: pages, components, CSS Modules + Coninsa tokens, accessibility, motion | Docker Sandbox (2 GB) |

I only talk to Mauro. I review every PR in Neovim and I merge.

## What's in here

```
CLAUDE.md                 global: the Coninsa stack, conventions, QA and safety rules
roles/                    role text for Mauro, Nana, Camilin (JSM HQ)
skills/
  coninsa-stack/          THE LAW: standard v1.5 (libraries, forbidden, structure, verification)
  coninsa-delivery/       Sandbox vs Azure, docs, TPI/Cybersecurity review, RFC, data sources, Ley 1581
  qa-docs/                QA in Inkdrop (default) or docs/qa/: case IDs and table, evidence, release report
  coninsa-brand/          palette, two-layer tokens.css, Montserrat, logos, tone, charts
  mauricio-conventions/   TSDoc, commits, branches, PR template, SemVer tags
  tdd-edge-cases/         Vitest test-first, route × role matrix, edge-case checklist
  lead-delegation/        Mauro: plans, task template, file ownership, approval gates, ADRs
  inkdrop-journal/        Mauro: Inkdrop records per project (Coninsa/<project>/<folder>)
  inkdrop-new-project/    Mauro: create a new project's Inkdrop folders and 00 notes
  nana-backend/           + references: security, external APIs, Gemini, Azure-ready
  camilin-frontend/       + references: UI testing
templates/
  coderabbit.yaml         team CodeRabbit config, copied to each project as .coderabbit.yaml
  project/                the deterministic layer, synced into each project:
    scripts/checks/       team checks, verify.sh, ESLint rules, Claude Code hooks (replaced on sync)
    .claude/settings.json hooks wiring (copied once)
    eslint.config.mjs     project ESLint + ADR exceptions (copied once)
    coninsa.checks.json   approved deps (with ADR), comment level, modules/zones/integrations (copied once)
  module/CLAUDE.md        example of a module's CLAUDE.md (what it is, contract, data, assistant)
scripts/
  install-global.sh       symlink CLAUDE.md + skills into ~/.claude and ~/.agents
  sync-project.sh         copy skills (+ .coderabbit.yaml if missing) into a project
  hq-team.py              write roles into .jsmhq/config.json (keeps models; CodeRabbit review if configured)
  review-pr.sh            review a PR in Neovim, then squash-merge with a clean subject
  set-module.sh           switch a project's active module (Mauricio only)
  drift.sh                what differs from this repo (HQ team, project copy, agent memories)
mcp/inkdrop.md            connect Inkdrop (MCP + official Inkdrop skills)
```

## Why skills are copied into projects

JSM HQ clones **my local repo** into each agent's Docker Sandbox. The sandbox can't see
my home folder and only gets committed files. So:

- **Global** (`install-global.sh`): for me and for Mauro (Local mode). Symlinks.
- **Per project** (`sync-project.sh`): real copies committed in the project, for Nana and
  Camilin. `.agents/skills/.mauricio-agents-version` says which version it uses.

## Setup (once)

```bash
./scripts/install-global.sh          # again whenever a NEW skill folder is added
# then follow mcp/inkdrop.md
ln -s ~/projects/mauricio-agents/scripts/review-pr.sh ~/.local/bin/review-pr
```

## New project

Inkdrop: Mauro creates `Coninsa/<project>` with `inkdrop-new-project` (structure in
`Coninsa/_Equipo/00 Convención`). Repo and JSM HQ, short form:

```bash
mkdir ~/projects/<app> && cd ~/projects/<app> && git init -b main
# project CLAUDE.md, .gitignore, .env.example, README → first commit
~/projects/mauricio-agents/scripts/sync-project.sh .
git add .agents .claude scripts/checks eslint.config.mjs coninsa.checks.json .coderabbit.yaml
git commit -m "chore(agents): sync team skills and checks"
gh repo create <app> --private --source=. --push
npx @therealjsmastery/jsm-hq@latest      # wizard: Mauro, Nana, Camilin → stop HQ
python3 ~/projects/mauricio-agents/scripts/hq-team.py --write .
git add .jsmhq/config.json && git commit -m "chore(hq): apply mauricio-agents team roles" && git push
```

## Daily flow

0. Mauro asks first: **Sandbox or Azure Container Apps?**
1. Inkdrop `Boards/<board> · 1 Plan` note → "fill out [title](inkdrop://note/…)" to Mauro.
   He asks the decisions, lists what must be requested (Entra registration, DB, APIs,
   Gemini key), writes the phases mapped to HQ tasks, and waits for my "ok".
2. Nana and Camilin build test-first on `feat/<agent>-<slug>` branches; each PR brings
   its QA cases (`## QA` section of the PR) and verification results.
3. CodeRabbit reviews automatically and HQ sends its comments to the author; when it
   passes, Mauro reviews, then tells me the merge order and what to read first.
4. `review-pr <number>` → verification gate → Neovim `:CodeDiff` → merge or request changes.
5. "merged" → Mauro ticks the task's checkbox in the plan (frozen), writes the detail in
   `<board> · 2 Log` and copies the PR's QA rows into `QA/0N <tema>` and `QA/00 Entrega QA`.
   He is the only one who writes in Inkdrop.
6. End of board → release QA report in `QA/00 Entrega QA`, proposed version, Log closed,
   `01 Estado actual` rewritten.
7. Delivery → technical docs in the repo, QA document from Inkdrop (`QA/00` + topics, PDF), RFC draft in Inkdrop.

## Rules are checks, skills are know-how

Skills explain *how* to do things. Anything that says *never* is a check: an ESLint rule or
a script in `templates/project/scripts/checks/`, with a message that says what to do instead
and why. Checks cost no context and agents can't talk their way around them:

- **After every edit** (Claude Code hook): ESLint + per-file checks on that file.
- **Before an agent says "done"** on its branch (Stop hook) and **before `git push` /
  `gh pr create`** (push hook): `tsc` + ESLint + all checks.
- **Before the merge** (`review-pr`, on my machine): `scripts/checks/verify.sh` runs tsc,
  ESLint, checks, Vitest, build and npm audit, and an agent branch that changes the rules is
  refused. No GitHub Actions needed.

Approve an exception: ADR first, then Mauricio edits `eslint.config.mjs` (one block per ADR)
or `coninsa.checks.json`: a package outside the standard in `approvedDependencies`
(`{"name": "fast-check", "adr": "ADR-004", "tpi": "2026-12-10"}`), or a known advisory
without a fix inside the standard in `acceptedAdvisories`
(`{"id": "GHSA-…", "package": "zod", "adr": "ADR-005", "review": "2027-03-01"}`).

## Modules, zones and integrations

An app can grow into several **modules** (perfilador, cartera…). One team builds **one module
at a time**, on top of **zones** every module shares (`shared`, `assistant`, `messaging`) and
**integrations** with outside systems (`sinco`, `analytics`, `alianza`, `whatsapp`…). It all
lives in the project's `coninsa.checks.json` (Mauricio only; sync never overwrites it). It is
optional: without `modules`, `zones` and `integrations` every check behaves exactly as v0.9.2.
With a single module it works the same, so an app per module (if TPI asks) needs nothing new.

**Modules.** `"modules": { "<name>": { "paths": [globs], "contract": "<file>" | [files] } }` and
`"activeModule": "<name>"`. The most specific glob wins, so both layouts work:

```jsonc
// Today: perfilador at the root (lib/, components/, app/, tests/…)
"activeModule": "perfilador",
"modules": { "perfilador": { "paths": ["**"], "contract": [] } }

// Later: new modules in their own folders; perfilador can stay at the root
"activeModule": "cartera",
"modules": {
  "perfilador": { "paths": ["**"], "contract": "lib/perfilador.ts" },
  "cartera": { "paths": ["modules/cartera/**", "app/(app)/cartera/**"], "contract": "modules/cartera/index.ts" }
}
```

Inside `modules/<name>/` and `shared/` the folders mean what they mean at the root (`lib/` is
Nana's, `components/` and `tests/ui/` are Camilin's, `assistant/` is Nana's): one ownership map
for every module. Each module may keep a `CLAUDE.md` (`templates/module/CLAUDE.md`).

**Zones.** `"zones": { "<zone>": { "paths", "contract", "owners", "envPrefix", "importableBy",
"packages", "hosts", "warning" } }`. Never a module, never the active module. `owners` defaults
to `["nana"]` (`shared`: both, split by layer). `packages` and `hosts` are reserved to the zone
(`@google/genai` and `generativelanguage.googleapis.com` for `assistant`). `warning` is what
review-pr shows; the defaults are the texts below.

**Integrations.** `"integrations": { "<name>": { "paths", "contract", "owners", "envPrefix",
"mode": "read" | "write" | "read-write" | "tbd", "transport": "sql" | "http", "inbound",
"outbox", "importableBy", "sensitiveFields", "methods", "webhookRoutes", "webhookFactory" } }`.
An integration is a zone with these extra settings, so a new one is configuration only.

| Rule | Enforced by |
|---|---|
| Agent branches change only the active module (plus SHARED files such as `package.json`); hook on save, before any commit | `check-scope` |
| A zone or integration changes only on `<type>/<agent>-<zone>-<slug>`, used by one of its `owners`; that branch may touch the zone and the active module | `check-scope` |
| Imports only through a contract; zones never import modules; `importableBy`; integrations import only `shared`; `packages` / `hosts` reserved | ESLint `coninsa/boundaries` (`boundaries()` in `eslint.config.mjs`) |
| `envPrefix` variables (`process.env.SINCO_URL`, `{ GEMINI_API_KEY }`, schema keys) only inside their zone | ESLint `coninsa/env-scope` |
| `mode: "read"` + `sql`: no INSERT, UPDATE, DELETE, MERGE, CREATE, DROP, ALTER, TRUNCATE in strings or `.sql` files; `methods` (read + http = GET, HEAD) | `check-integrations` |
| `inbound`: every handler in `webhookRoutes` (default `app/api/webhooks/<name>/**/route.ts`) is `export const POST = createWebhookHandler(...)` from the contract, and the matrix has the route as `"public-signed"` | `check-integrations` |
| `sensitiveFields` never logged (anywhere) nor persisted outside the integration (Prisma writes, `schema.prisma`) | `check-sensitive` |
| Every test file is one Vitest runs (an error with modules or zones, a warning without) | `verify.sh` (`check-test-files`) |
| PRs: active module, what the PR touches, one warning per zone; an agent PR that changes another module is refused | `review-pr` |

Limits worth knowing. `check-sensitive` reads names, not data flow: an alias
(`const n = p.cardNumber; logger.info({ n })`), a spread (`{ ...payment }`) or a computed key gets
through, and another system's field with the same name is blocked too; the contract should hand
modules masked values so the real field never reaches them. `env-scope` also blocks a constant
that merely starts with a reserved prefix (rename it). The SQL check is by keyword, so a string
like "Update failed" inside a read-only SQL integration is blocked; the real protection is a
read-only database user. Imports are resolved for `@/` (`importAliases` in the config) and
relative paths.

**Switching module** is Mauricio's call: `scripts/set-module.sh <project> <module>` validates the
name, commits `coninsa.checks.json` on main and prints the push command. A one-off change in
another module is a switch and a switch back. Mauro asks at the start of every session:
"Today we work on <module>, do you confirm?".

Default review-pr warnings: shared "affects every module" · assistant "changes the AI engine
of every assistant" · messaging "changes how and to whom messages are sent" · sinco "changes how
the app writes to the ERP" · analytics "changes what data the app reads from the analytics
platform" · alianza "touches payment data" · whatsapp "changes the message channel with customers".

### Recipe: the perfilador today (don't apply it blindly; read the notes)

```json
"activeModule": "perfilador",
"modules": {
  "perfilador": { "paths": ["**"], "contract": [] }
},
"zones": {
  "shared": {
    "paths": ["lib/auth/**", "lib/authz/**", "lib/validation/session.ts", "lib/logger.ts", "lib/env.ts",
      "middleware.ts", "app/layout.tsx", "app/(app)/layout.tsx", "app/(app)/actions.ts", "app/login/**",
      "app/api/auth/**", "components/AppShell/**", "styles/**", "public/**", "tests/auth/**", "tests/stubs/**",
      "tests/logger.test.ts", "tests/env.test.ts", "tests/navigation.test.ts", "tests/ui/nav-boundary.test.ts",
      "shared/**"],
    "contract": ["lib/auth/index.ts", "lib/auth/permissions.ts", "lib/auth/authorize.ts",
      "lib/validation/session.ts", "lib/logger.ts", "components/AppShell/AppShell.tsx",
      "components/AppShell/Forbidden.tsx", "components/AppShell/messages.ts",
      "components/AppShell/navigation.ts"],
    "owners": ["nana", "camilin"]
  },
  "assistant": {
    "paths": ["lib/ai/provider.ts", "shared/assistant/**"], "contract": "lib/ai/provider.ts",
    "owners": ["nana"], "envPrefix": "GEMINI_", "packages": ["@google/genai"],
    "hosts": ["generativelanguage.googleapis.com", "aiplatform.googleapis.com"]
  },
  "messaging": {
    "paths": ["shared/messaging/**", "app/api/webhooks/whatsapp/**"],
    "contract": "shared/messaging/index.ts", "owners": ["nana"]
  }
},
"integrations": {
  "sinco": { "paths": ["integrations/sinco/**"], "contract": "integrations/sinco/index.ts", "owners": ["nana"],
    "envPrefix": "SINCO_", "mode": "write", "transport": "http", "outbox": true, "methods": ["POST"] },
  "analytics": { "paths": ["integrations/analytics/**"], "contract": "integrations/analytics/index.ts",
    "owners": ["nana"], "envPrefix": "ANALYTICS_", "mode": "read", "transport": "sql" },
  "alianza": { "paths": ["integrations/alianza/**"], "contract": "integrations/alianza/index.ts",
    "owners": ["nana"], "envPrefix": "ALIANZA_", "mode": "tbd",
    "sensitiveFields": ["cardNumber", "cvv", "cvc", "cardExpiry", "accountNumber", "bankAccount"],
    "note": "Mode by ADR. If the data can arrive through the analytics platform, use analytics instead of a direct integration." },
  "whatsapp": { "paths": ["integrations/whatsapp/**"], "contract": "integrations/whatsapp/index.ts",
    "owners": ["nana"], "envPrefix": "WHATSAPP_", "mode": "read-write", "transport": "http",
    "inbound": true, "importableBy": ["messaging"] }
}
```

Notes on the recipe (dry-run on a copy of the perfilador at v0.9.2):
- It leaves one real finding: `lib/parameters/action.ts` imports `@/lib/auth/session`, an
  inside file of shared. Fix it first (import `getSession` from `@/lib/auth`, which already
  re-exports it) in a normal perfilador task, before adding `boundaries()`.
- `assistant` is `lib/ai/provider.ts`, not `lib/ai/**`: `lib/ai/plan-summary.ts` imports
  perfilador code (copy, validation), so as a zone it would break "zones never import modules".
  It is the perfilador's assistant and stays in the module (later `modules/perfilador/assistant/`).
- The WhatsApp webhook route is in `messaging`: messaging handles inbound messages (BAJA,
  ASESOR… before any AI) and is the only part allowed to import `whatsapp`.
- Route permissions (`lib/auth/permissions.ts`) and the route × role matrix are `shared`: a new
  perfilador route is a shared task (Nana, `feat/nana-shared-…`) that may also touch the module.
- `lib/env.ts` validates every variable in one schema. Keep `GEMINI_*`, `SINCO_*`… out of it:
  each zone validates its own variables (env-scope blocks those names anywhere else).
- `prisma/` stays in the perfilador module. When a second module needs tables, decide by ADR
  (for example one Prisma schema file per module).
- `lib/authz/` doesn't exist today (authorization lives in `lib/auth/`); the glob is harmless.

### Moving a module into `modules/<name>/`

In the same PR as the move, or rules and tests stop applying:
- `vitest.config.ts`: add `"modules/*/tests/**/*.test.ts"` (and `"shared/tests/**/*.test.ts"`)
  to `include`, and compare the number of tests before and after.
- `eslint.config.mjs`: new paths in `allowEffects([...])` and in any other ADR exception.
- `coninsa.checks.json`: zone paths and contracts, and `authzMatrixFiles` if the matrix moves.
- Tests that read source files by path (`readFileSync("components/…")`): not imports, so no
  import rewrite or `tsc` finds them. Delete the old empty folders, or `readdirSync` passes on nothing.
- `.coderabbit.yaml`: sync keeps the project's copy; take the template's `path` globs (v0.10.1).

## How the team evolves

1. Edit a skill, role or check (in English). Same correction twice → a check, not more
text. 2. Commit in my style (`feat(skill-camilin): ...`, `feat(checks): ...`).
3. `install-global.sh` only for new skill folders; `sync-project.sh` in active projects;
`hq-team.py --write` if a role changed. Now and then: `scripts/drift.sh <project>`.

## Version history

- **v0.13.0** — QA lives in Inkdrop by default (`"qa": "inkdrop"` in the template): workers put
  their cases in the PR's `## QA` section and Mauro, the only one who writes in Inkdrop, copies
  them to `QA/0N <tema>` and `QA/00 Entrega QA` after the merge. `"qa": "repo"` stays for a
  project whose QA must travel with the code. Replaces the v0.11.0 "QA always in the repo".
- **v0.12.0** — Two checks from Mauro's proposals. `check-pr-title`: `[TASK-ID] type(scope):
  description` (the ID is required on agent branches); `review-pr` asks Mauricio for a corrected
  title before merging and updates it on GitHub. `check-env-example` (in `run-all` and the edit
  hook): `.env.example` holds names only, and the message never prints the value.
  `lead-delegation` §6: only Mauro's handover is the merge signal; HQ's "passed review" means
  CodeRabbit approved. Tests of the checks: `node --test tests/checks/*.test.mjs`. Run
  `sync-project.sh` in each project.
- **v0.11.0** — Inkdrop follows the new per-project structure (`Coninsa/<project>/<folder>`,
  `Coninsa/_Equipo/00 Convención`): `inkdrop-journal` rewritten (living vs immutable notes, frozen
  plan + board Log, ADR register, open questions, state rewritten at the end of each board);
  new `inkdrop-new-project`; proposals go to `Coninsa/_Equipo`. QA evidence always lives in the
  repo; Inkdrop keeps only the delivery summary (`"qa": "inkdrop"` is legacy). "Harvested for
  Mauricio" removed. Migration evidence on throwaway databases, never `prisma migrate reset`.
  Module pages live in `app/(app)/<name>/`. Run `install-global.sh` (new skill folder) and
  `hq-team.py --write` in each project.
- **v0.10.4** — `review-pr` regenerates the Prisma client for the PR's branch before verifying
  (`npm ci` already did it when the lock changed). A PR that changes `prisma/schema.prisma` no longer
  fails `tsc` and the tests with a client left from another schema. No sync needed.
- **v0.10.3** — `review-pr` no longer reports a commit as reviewed when CodeRabbit skipped it: the
  gate reads the result of the check-run, not only that it finished. A skipped PR (for example one
  that only moves files) needs "merge anyway". No sync needed: the script runs from this repo.
- **v0.10.2** — `verify.sh` removes the page types Next.js generated in an earlier build before it
  runs `tsc`, so moving or deleting a page no longer fails with "Cannot find module" errors from
  `.next/types`. No need to delete `.next` by hand.

- **v0.10.1** — Safe to move code into `modules/<name>/` and `shared/`. `allowEffects()` keeps the
  lib/ import limits on moved components; test helpers there get the same rules as in `tests/`;
  `verify.sh` fails when a test file exists but Vitest never runs it (`check-test-files`; only a
  warning without modules or zones); CodeRabbit's server and Gemini instructions cover the new
  folders; `sync-project.sh` and `review-pr.sh` are executable again.

- **v0.10.0** — Modules, zones and integrations, all optional in `coninsa.checks.json`. One
  active module at a time (`check-scope`, on save too; `scripts/set-module.sh` is Mauricio's);
  zones (`shared`, `assistant`, `messaging`) and integrations (`sinco`, `analytics`, `alianza`,
  `whatsapp`, or any new one by config only) change only on `<type>/<agent>-<zone>-<slug>` by
  their owners; ESLint `boundaries()` keeps imports on contracts, zones off modules, `@google/genai`
  in the assistant and `<PREFIX>_*` variables in their zone; read-only SQL, HTTP methods,
  signed webhooks (`createWebhookHandler`) and sensitive fields are checked; `review-pr` shows
  the active module and one warning per zone, and refuses agent PRs on another module. Mauro
  confirms the module every session; tasks carry `Module:` and `Zone:`; assistant and messaging
  architecture rules in `coninsa-stack`.

- **v0.9.2** — Quieter and current. Each explanation ("why") is printed once, and hooks list
  at most 20 findings plus a count, so agents get the lesson without hundreds of repeated
  lines; `review-pr` judges every PR with the base branch's current rules (unless the PR
  itself changes them on purpose); `"qa": "repo" | "inkdrop"` in `coninsa.checks.json`, and
  sync removes CodeRabbit's docs/qa check for Inkdrop projects; workers answer a CodeRabbit
  round in one push.

- **v0.9.1** — Fixes from the first real `review-pr`: the checks judge only the PR's commits
  there (`CHECK_COMMITTED_ONLY=1`), so Mauricio's own uncommitted files are never blamed on
  the agent, and `review-pr` lists them; `verify.sh` exports `buildEnv` from
  `coninsa.checks.json`, so a local `.env.local` (like `AUTH_ADAPTER=dev`) can't break the build.

- **v0.9.0** — One source of rules. `review-pr` checks that CodeRabbit finished the PR's
  latest commit; agent sessions can't merge (`gh pr merge` blocked); telemetry off in
  `verify.sh` and the hooks; `hq-team.py --check` lists roles, skills and network access
  that differ from the repo (`--write` resets them, removing any "Allow" clicked in HQ);
  `scripts/drift.sh <project>` lists everything that drifted, including agent memories;
  "Harvested for Mauricio" and "Proposal for mauricio-agents" are team rules.

- **v0.8.5** — Fixes from the harness drill: ownership and migrations see uncommitted and
  untracked changes; `allowEffects([...])` allows only effects and keeps every other import
  restriction; a push / PR hook runs the full gate (tsc, ESLint, checks) before `git push`
  and `gh pr create`, so it works however the turn started; the Stop hook runs ESLint too;
  the edit hook shows team warnings to the agent without blocking; the audit lists accepted
  advisories that npm no longer reports; sync replaces the team `hooks` block in
  `.claude/settings.json` and keeps the rest.

- **v0.8.4** — Ownership: `tests/ui/**` belongs to Camilin (UI tests change with the UI);
  the rest of `tests/**` stays Nana's. The more specific owner wins in `check-ownership`.

- **v0.8.3** — Fix: the checks and hooks no longer cut their output when it goes to a pipe
  (`| grep`, `| tail`, the hooks); they set the exit code instead of exiting early.

- **v0.8.2** — Fixes from the first real project: the check files export named objects (no
  Next.js warning); tests may use `@ts-expect-error` with a description; unsafe raw SQL in
  tests only inside the test database helpers.

- **v0.8.1** — `check-audit.mjs` replaces the raw `npm audit` step in `verify.sh`: high and
  critical advisories still fail, except the ones accepted by ADR with a review date in
  `coninsa.checks.json → acceptedAdvisories` (for fixes that would leave the standard).
- **v0.8.0** — CodeRabbit never pauses incremental reviews
  (`auto_pause_after_reviewed_commits: 0`); Mauro confirms CodeRabbit reviewed the
  head commit before handing a PR to Mauricio.
- **v0.7.0** — The deterministic layer (trust pyramid). `templates/project/`: team checks
  (deps allowlist, ownership map, migrations, comments + TSDoc on `lib/` exports +
  `server-only`, CSS tokens and motion, authz matrix coverage), team ESLint rules (no
  `useEffect`/`setInterval` in UI, import boundaries, forbidden packages, no inline disable
  comments), Claude Code hooks (after edit, before stop), `verify.sh` as the single
  verification command, and `review-pr` as the merge gate. New comment policy: no comments in product code, TSDoc only on `lib/` exports.
  Sandboxed agents get decisions through the task text and `docs/decisions/`, never Inkdrop.
- **v0.6.0** — CodeRabbit: team `.coderabbit.yaml` (Coninsa standard, QA check, agents
  can't approve their own PRs), review flow CodeRabbit → Mauro → Mauricio; `hq-team.py`
  keeps models and enables CodeRabbit review.
- **v0.5.0** — Breaking: removes the school (`teaching-mode`, `stack-bridge`, lessons)
  to save tokens; adds `qa-docs` (QA files in `docs/qa/` with every PR and a release QA
  report). Inkdrop keeps only the Binnacle.
- **v0.4.0** — The school: `stack-bridge` (Bridge/Different format, Django/Vue maps,
  Azure data engineering), "Sandbox or Azure?" as question zero, Sandbox merge email in
  `review-pr`. Camilin uses only the Coninsa standard for design (no third-party design
  or animation skills).
- **v0.3.0** — Breaking: Coninsa standard (Next.js/React/TS/Prisma/Entra/Gemini/Azure)
  replaces Django/DRF/Vue/dbt. Adds coninsa-stack and coninsa-delivery.
  The old skills live in the history: `git show v0.2.0:skills/nana-backend/SKILL.md`.
- v0.2.0 — Note-driven Inkdrop workflow.
- v0.1.0 — First team.

## Known JSM HQ caveats (checked in its source, Nov 2026)

- Workers are told `git pull origin main`; new projects use `main`.
- The per-agent "Skills" field in Settings → Team is a label; skills must be committed.
- Each agent gets its own full clone, so agents can't step on each other's files.
