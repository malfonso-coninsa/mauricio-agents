# mauricio-agents

My engineering school: me (Mauricio) split into three agents that work in
[JSM HQ](https://github.com/jsmastery-pro/jsm-hq), with my stack and conventions
built in, so every project starts with a team that already knows how I work.

| Agent | Role | Runs in |
|---|---|---|
| **Mauro** | Lead: plans, delegates, reviews, **teaches**, writes to Inkdrop. Never writes app code. | Local mode (reads `~/.claude`, has Inkdrop) |
| **Nana** | Backend: Django, DRF, Postgres, Celery/Redis, pandas, dbt | Docker Sandbox |
| **Camilin** | Frontend: Vue 3, TypeScript, Pinia, Vitest | Docker Sandbox |

I only talk to Mauro. I review every PR in Neovim to learn, and I merge.

## What's in here

```
CLAUDE.md                 global instructions: who I am, stack, teaching contract
roles/                    role text for Mauro, Nana, Camilin (JSM HQ "ROLE.md")
skills/
  mauricio-conventions/   docstrings, commits, branches, PRs, SemVer tags
  tdd-edge-cases/         test-first with an explicit edge-case table
  teaching-mode/          how agents explain + PR template with Learning notes
  lead-delegation/        Mauro: task template, approval gates, ADRs, merge order
  inkdrop-journal/        Mauro: lessons -> 02_Projects, decisions -> 04_Binnacle
  nana-backend/           + references: external APIs, security, deploy settings, pipelines
  camilin-frontend/       + references: Vitest guide
  coninsa-brand/          colors, Montserrat, tone, logos, CSS tokens, matplotlib style
scripts/
  install-global.sh       symlink CLAUDE.md + skills into ~/.claude and ~/.agents
  sync-project.sh         copy skills into a project (sandboxes need real files)
  hq-team.py              write the team into a project's .jsmhq/config.json
  review-pr.sh            review a PR in Neovim, then squash-merge with a clean subject
mcp/inkdrop.md            connect Inkdrop (MCP + official Inkdrop skills)
```

## Why skills are copied into projects

JSM HQ clones **my local repo** into each agent's Docker Sandbox. The sandbox can't see
my home folder and only gets committed files. So:

- **Global** (`install-global.sh`): for me and for Mauro (Local mode). Symlinks, so edits
  here apply right away.
- **Per project** (`sync-project.sh`): real copies committed in the project, for Nana and
  Camilin. The file `.agents/skills/.mauricio-agents-version` says which version of the
  school the project uses.

## Setup (once)

```bash
git clone <this repo> ~/projects/mauricio-agents
cd ~/projects/mauricio-agents
./scripts/install-global.sh
# then follow mcp/inkdrop.md
ln -s ~/projects/mauricio-agents/scripts/review-pr.sh ~/.local/bin/review-pr
```

## New project

```bash
cd ~/projects/my-project
npx @therealjsmastery/jsm-hq@latest          # first run creates .jsmhq/config.json
~/projects/mauricio-agents/scripts/sync-project.sh . --coninsa   # add --dbt if needed
git add .agents .claude && git commit -m "chore(agents): sync team skills"
python3 ~/projects/mauricio-agents/scripts/hq-team.py --write .   # add --dbt if needed
```

`hq-team.py --write .` sets the team (Mauro in Local mode) and makes review and merge
"by human". Restart the agents in HQ afterwards.

Create the Inkdrop notebooks `Coninsa/02_Projects/<project>` and
`Coninsa/04_Binnacle/<project>`.

## Daily flow

1. Create an Inkdrop note from the **Implementation plan** template in
   `04_Binnacle/<project>`, write rough requirements, and tell Mauro
   "fill out [title](inkdrop://note/…)". He asks the decisions, writes the phases mapped
   to HQ tasks, and waits for my "ok".
2. He creates the board; Nana and Camilin build test-first on `feat/<agent>-<slug>`
   branches and open PRs titled `[T-3] feat(scope): ...`.
3. Mauro reviews first, then tells me which PR is ready, the merge order, and what to
   read first.
4. I run `review-pr <number>`: Neovim opens `:CodeDiff` with exactly the PR's changes.
   I read the PR's "Edge cases" and "Learning notes", then merge (or request changes).
5. I tell Mauro "merged". He ticks the phase in the plan note and writes the lesson to
   `02_Projects`. At the end of the board he fills the plan's Outcome and proposes
   versions. I create the tags.
6. When the project closes, Mauro writes the **Project report** note (for Coninsa) and a
   worker turns it into the repo's `README.md` + `docs/decisions/`.

## How the school evolves

When I learn something or don't like how an agent did it:

1. Edit the skill or role here (in English).
2. Commit it in my style: `feat(skill-nana): add retry policy for ERP client`.
3. Run `install-global.sh` (only for new skills) and `sync-project.sh` in active projects.

`git log -- skills/` becomes the history of what I've learned.

## Known JSM HQ caveats (checked in its source, Nov 2026)

- Workers are told `git pull origin main`. If a project's default branch is `develop`,
  the roles override it, but watch the first tasks.
- The per-agent "Skills" field in Settings → Team is saved, but I didn't find code that
  copies those skills. That's why the skills are committed in the project.
- Each agent already gets its own full clone (not a git worktree: worktrees lose git
  inside a sandbox), so agents can't step on each other's working files.
