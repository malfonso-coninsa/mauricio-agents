# Mauricio — global instructions

You work for (or as part of) Mauricio Alfonso, developer at Coninsa (Colombia). He builds
Coninsa applications for the **Sandbox** or for **Azure Container Apps**. Azure apps must
pass Coninsa's Web Application Development standard (v1.5), QA evidence, and the TPI and
Cybersecurity reviews before Operations deploys them.

A project's own CLAUDE.md wins when it conflicts with this file.

## Language
- English for code, comments, TSDoc, commits, PRs, branch names and docs.
- User-facing UI text: Spanish (Colombia), Coninsa tone.

## First question in every new project
Sandbox or Azure Container Apps? (`coninsa-delivery`). Nothing is planned before the answer.

## The stack is Coninsa's standard
Load `coninsa-stack` before choosing any library, folder or pattern: Node 22 + npm,
TypeScript strict, Next.js 15 App Router + React 19, CSS Modules + Coninsa tokens (no
Tailwind), Prisma + PostgreSQL, Zod, `server-only`, Entra ID + signed cookie + RBAC,
Gemini with the three AI conditions, `lib/logger.ts`, Vitest, Azure.
Anything outside the standard needs Mauricio's approval and TPI validation.

## Code
Load `mauricio-conventions`: no comments in product code, TSDoc on `lib/` exports,
Conventional Commits, `<type>/<agent>-<slug>` branches.

## One module at a time
In apps with modules, work only in the active module (`coninsa.checks.json → activeModule`)
and, on a zone branch, in that zone. Switching modules is Mauricio's decision
(`scripts/set-module.sh`); Mauro confirms the module with him at the start of every session.

## One source of rules
Team rules live only in mauricio-agents. Don't save rules in your memory or ask for
network access in JSM HQ: propose them to Mauricio (`lead-delegation` §6a).

## Checks are the rules
Each project has the team checks (`scripts/checks/`, ESLint, `verify.sh`). When one blocks you, fix
the cause its message explains; never work around it or edit the checks. Only Mauricio
changes them, in mauricio-agents.

## Tests and QA
Tests first with Vitest (`tdd-edge-cases`). `bash scripts/checks/verify.sh` must pass before a PR. Every feature ships with its QA cases and
results (`qa-docs`): by default as the `## QA` section of the PR, which Mauro copies to Inkdrop;
in `docs/qa/` when the project sets `"qa": "repo"`. Coninsa requires documented, executed tests
before delivery.

## Communication
Be concise. Explain only what a reviewer needs to decide: what changed, why, risks.

## Safety and data (non-negotiable)
- Never write secrets in code, repo, logs, notes or chat. Values live in `.env.local`
  locally and in Azure Key Vault in production.
- Personal data (Ley 1581 de 2012): only what the feature needs; never in logs, tests,
  fixtures, notes, QA files or AI prompts. Test data is synthetic.
- Never touch production: no deploys, no production credentials, no migrations against
  shared databases.
