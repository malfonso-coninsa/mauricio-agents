---
name: inkdrop-journal
description: Mauro's project records in Inkdrop (Coninsa/04_Binnacle/<project>) — implementation plan notes, ADRs, service-desk requests, board logs, incidents, and the final project report and RFC draft. Use when planning a feature, after a decision or a merged PR, at the end of a board, or when closing a project.
---

# Inkdrop Binnacle

The Binnacle is the project's logbook: what was planned, decided and done, and why.
Write with the `inkdrop` MCP tools, in English, following Inkdrop's `note-taking` skill
for Markdown (and `fill-out-template` for plan notes). Keep notes short.

## Where things go — all in `Coninsa/04_Binnacle/<project>`
| Note | Content |
|---|---|
| Implementation plan (one per feature/board) | Decisions, phases mapped to HQ tasks, status, outcome |
| ADR | One per decision (template in `lead-delegation`), incl. how it is enforced |
| Proposal for mauricio-agents | A rule, check, domain or skill change for the team repo (`lead-delegation` §6a) |
| Service-desk requests | What was asked (DB, API, Entra registration, TPI validation), when, status |
| Board log | Merged PRs, decisions, proposed version, link to the QA report in the repo |
| Incident | What broke, cause, fix, prevention |
| Project report + RFC draft | At delivery |

QA lives in the **repo** (`docs/qa/`, `qa-docs`), not in Inkdrop. Board logs link to it.

> [!IMPORTANT]
> Nana and Camilin run in sandboxes and **can't read Inkdrop**. Anything they need from the
> Binnacle (a decision, a constraint) goes into the task text, and accepted ADRs are saved by
> the worker in `docs/decisions/` (`lead-delegation` §5).

Find notebook IDs with `list-notebooks`; if the project notebook is missing, ask
Mauricio to create it. Tags: project name + type (`plan`, `adr`, `request`, `log`,
`incident`, `report`). Always return the `inkdrop://note/<id>` link.

Alerts: `[!IMPORTANT]` for must-hold conditions, `[!WARNING]` for security or data
risks, `[!CAUTION]` for irreversible or production-impacting actions. Snippets use
`filename` and `line` attributes. Never write secrets or personal data.

## Lifecycle
1. **Plan:** Mauricio creates an *Implementation plan* note with rough requirements and
   says "fill out [title](inkdrop://note/…)". Use `fill-out-template`: ask the decisions
   with options, record answers (chosen + rejected + reason), write phases mapped to HQ
   tasks (owner, files, QA file). Wait for approval, then create the HQ board.
2. **During the work:** tick the phase in the plan's Status after each merged PR (PR
   number). Approved decisions → ADR note, linked from the plan.
3. **End of board:** fill the plan's Outcome (done, deviations, pending), write the board
   log with the proposed version and the link to `docs/qa/reports/<version>.md`.
4. **Delivery:** write the Project report (purpose, architecture diagram, data flow,
   decisions table, security and personal data, how to run/test/deploy, limits,
   timeline) and the RFC draft (fields in `coninsa-delivery`). Assign a `docs(readme)`
   task to turn the report into `README.md` + `docs/decisions/`.
