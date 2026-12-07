# mauricio-agents

My Coninsa app team: three agents in [JSM HQ](https://github.com/jsmastery-pro/jsm-hq)
that build Coninsa applications (Sandbox or Azure Container Apps) under the company's
Web Application Development standard (v1.5), with tests first and QA documentation in
every PR.

| Agent | Role | Runs in |
|---|---|---|
| **Mauro** | Lead: plans, delegates, reviews, keeps the Inkdrop Binnacle (plans, ADRs, requests, logs, RFC). Never writes app code. | Local mode (reads `~/.claude`, has Inkdrop) |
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
  qa-docs/                docs/qa/: QA plan, case files per feature, evidence, release QA report
  coninsa-brand/          palette, two-layer tokens.css, Montserrat, logos, tone, charts
  mauricio-conventions/   TSDoc, commits, branches, PR template, SemVer tags
  tdd-edge-cases/         Vitest test-first, route × role matrix, edge-case checklist
  lead-delegation/        Mauro: plans, task template, file ownership, approval gates, ADRs
  inkdrop-journal/        Mauro: Binnacle (plans, ADRs, requests, logs, report, RFC)
  nana-backend/           + references: security, external APIs, Gemini, Azure-ready
  camilin-frontend/       + references: UI testing
templates/
  coderabbit.yaml         team CodeRabbit config, copied to each project as .coderabbit.yaml
  project/                the deterministic layer, synced into each project:
    scripts/checks/       team checks, verify.sh, ESLint rules, Claude Code hooks (replaced on sync)
    .claude/settings.json hooks wiring (copied once)
    eslint.config.mjs     project ESLint + ADR exceptions (copied once)
    coninsa.checks.json   approved deps (with ADR), comment level (copied once)
scripts/
  install-global.sh       symlink CLAUDE.md + skills into ~/.claude and ~/.agents
  sync-project.sh         copy skills (+ .coderabbit.yaml if missing) into a project
  hq-team.py              write roles into .jsmhq/config.json (keeps models; CodeRabbit review if configured)
  review-pr.sh            review a PR in Neovim, then squash-merge with a clean subject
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

Step by step in the Inkdrop note *New project setup: mauricio-agents + JSM HQ*. Short form:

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
1. Inkdrop **Implementation plan** note → "fill out [title](inkdrop://note/…)" to Mauro.
   He asks the decisions, lists what must be requested (Entra registration, DB, APIs,
   Gemini key), writes the phases mapped to HQ tasks, and waits for my "ok".
2. Nana and Camilin build test-first on `feat/<agent>-<slug>` branches; each PR brings
   its QA file (`docs/qa/<feature>/server.md` or `ui.md`) and verification results.
3. CodeRabbit reviews automatically and HQ sends its comments to the author; when it
   passes, Mauro reviews, then tells me the merge order and what to read first.
4. `review-pr <number>` → verification gate → Neovim `:CodeDiff` → merge or request changes.
5. "merged" → Mauro ticks the phase in the plan note.
6. End of board → release QA report in `docs/qa/reports/`, proposed version, Binnacle log.
7. Delivery → technical docs and QA report in the repo, RFC draft in Inkdrop.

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

## How the team evolves

1. Edit a skill, role or check (in English). Same correction twice → a check, not more
text. 2. Commit in my style (`feat(skill-camilin): ...`, `feat(checks): ...`).
3. `install-global.sh` only for new skill folders; `sync-project.sh` in active projects;
`hq-team.py --write` if a role changed. Now and then: `scripts/drift.sh <project>`.

## Version history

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
