# mauricio-agents

My engineering school: me (Mauricio) split into three agents that work in
[JSM HQ](https://github.com/jsmastery-pro/jsm-hq), building **Coninsa applications on
Azure** that follow the company's Web Application Development standard (v1.5).

| Agent | Role | Runs in |
|---|---|---|
| **Mauro** | Lead: plans, delegates, reviews, **teaches**, keeps Inkdrop (plans, QA evidence, ADRs, RFC). Never writes app code. | Local mode (reads `~/.claude`, has Inkdrop) |
| **Nana** | Server: `lib/`, Prisma, Entra ID sessions + RBAC, Zod, route handlers, Server Actions, Gemini, integrations | Docker Sandbox (2 GB) |
| **Camilin** | UI: pages, components, CSS Modules + Coninsa tokens, accessibility, motion | Docker Sandbox (2 GB) |

I only talk to Mauro. I review every PR in Neovim to learn, and I merge.

## What's in here

```
CLAUDE.md                 global: who I am, the Coninsa stack, teaching contract
roles/                    role text for Mauro, Nana, Camilin (JSM HQ)
skills/
  coninsa-stack/          THE LAW: standard v1.5 (libraries, forbidden, structure, verification)
  coninsa-delivery/       QA evidence, docs, TPI/Cybersecurity review, RFC, data sources, Ley 1581
  coninsa-brand/          palette, two-layer tokens.css, Montserrat, logos, tone, charts
  mauricio-conventions/   TSDoc, commits, branches, PRs, SemVer tags
  tdd-edge-cases/         Vitest test-first, route × role matrix, edge-case checklist
  teaching-mode/          how agents explain + PR template (edge cases, verification)
  lead-delegation/        Mauro: plans, task template, file ownership, approval gates, ADRs
  inkdrop-journal/        Mauro: plans, QA evidence, lessons, binnacle, report, RFC
  nana-backend/           + references: security, external APIs, Gemini, Azure-ready
  camilin-frontend/       + references: design stack, React/Next explained, UI testing
scripts/
  install-global.sh       symlink CLAUDE.md + skills into ~/.claude and ~/.agents
  sync-project.sh         copy skills into a project (sandboxes need real files)
  hq-team.py              write the team into a project's .jsmhq/config.json
  review-pr.sh            review a PR in Neovim, then squash-merge with a clean subject
mcp/inkdrop.md            connect Inkdrop (MCP + official Inkdrop skills)
```

## Design skills (third-party, install once, globally)

Camilin's design stack, and who wins when they disagree, is in
`skills/camilin-frontend/references/design-stack.md`:
**coninsa-brand > impeccable > make-interfaces-feel-better > GSAP**.

```bash
cd ~
npx skills@latest add pbakaus/impeccable --skill impeccable
npx skills@latest add jakubkrehel/make-interfaces-feel-better
npx skills@latest add greensock/gsap-skills    # select ONLY: gsap-core, gsap-react,
                                               # gsap-timeline, gsap-scrolltrigger
```
Pick **Claude Code**, scope **Global**, method **Symlink**.

GSAP the *skill* is installed, but GSAP the *npm package* is outside Coninsa's standard:
it needs an ADR + TPI validation before any project uses it.

## Why skills are copied into projects

JSM HQ clones **my local repo** into each agent's Docker Sandbox. The sandbox can't see
my home folder and only gets committed files. So:

- **Global** (`install-global.sh`): for me and for Mauro (Local mode). Symlinks.
- **Per project** (`sync-project.sh`): real copies committed in the project, for Nana and
  Camilin. `.agents/skills/.mauricio-agents-version` says which version it uses.

## Setup (once)

```bash
./scripts/install-global.sh          # again whenever a NEW skill folder is added
# then follow mcp/inkdrop.md and "Design skills" above
ln -s ~/projects/mauricio-agents/scripts/review-pr.sh ~/.local/bin/review-pr
```

## New project

Step by step in the Inkdrop note *New project setup: mauricio-agents + JSM HQ*. Short form:

```bash
mkdir ~/projects/<app> && cd ~/projects/<app> && git init -b main
# project CLAUDE.md, .gitignore, .env.example, README → first commit
~/projects/mauricio-agents/scripts/sync-project.sh .
git add .agents .claude && git commit -m "chore(agents): sync team skills"
gh repo create <app> --private --source=. --push
npx @therealjsmastery/jsm-hq@latest      # wizard: Mauro, Nana, Camilin → stop HQ
python3 ~/projects/mauricio-agents/scripts/hq-team.py --write .
git add .jsmhq/config.json && git commit -m "chore(hq): apply mauricio-agents team roles" && git push
```

## Daily flow

1. Inkdrop **Implementation plan** note → "fill out [title](inkdrop://note/…)" to Mauro.
   He asks the decisions, lists what must be requested (Entra registration, DB, APIs,
   Gemini key), writes the phases mapped to HQ tasks, and waits for my "ok".
2. Nana and Camilin build test-first on `feat/<agent>-<slug>` branches; PRs titled
   `[T-3] feat(scope): ...` with the edge-case table and verification results.
3. Mauro reviews first, then tells me the merge order and what to read first.
4. `review-pr <number>` → Neovim `:CodeDiff` → merge or request changes.
5. "merged" → Mauro ticks the phase, writes the lesson, appends the QA evidence rows.
6. Project closes → technical docs in the repo, QA document and RFC draft in Inkdrop.

## How the school evolves

1. Edit a skill or role (in English). 2. Commit in my style
(`feat(skill-camilin): ...`). 3. `install-global.sh` only for new skill folders;
`sync-project.sh` in active projects; `hq-team.py --write` if a role changed.

## Version history

- **v0.3.0** — Breaking: Coninsa standard (Next.js/React/TS/Prisma/Entra/Gemini/Azure)
  replaces Django/DRF/Vue/dbt. Adds coninsa-stack, coninsa-delivery and the design stack.
  The old skills live in the history: `git show v0.2.0:skills/nana-backend/SKILL.md`.
- v0.2.0 — Note-driven Inkdrop workflow.
- v0.1.0 — First team.

## Known JSM HQ caveats (checked in its source, Nov 2026)

- Workers are told `git pull origin main`; new projects use `main`.
- The per-agent "Skills" field in Settings → Team is a label; skills must be committed.
- Each agent gets its own full clone, so agents can't step on each other's files.
