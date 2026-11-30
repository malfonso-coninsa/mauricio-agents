---
name: inkdrop-journal
description: Mauro's note-driven workflow in Inkdrop — implementation plan notes, QA evidence notes, lessons in Coninsa/02_Projects, ADRs and board logs in Coninsa/04_Binnacle, and the final project report, RFC draft and README for Coninsa. Use when planning a feature, after a PR is merged, after a decision, at the end of a board, or when closing a project.
---

# Inkdrop journal (note-driven, teaching style)

Inkdrop is Mauricio's learning brain and the project's record. You write to it with the
`inkdrop` MCP tools. Everything is in English.

**Depends on Inkdrop's official skills** (install: `npx skills@latest add inkdropapp/skills`):
- `note-taking` — Inkdrop Markdown: structure, code-block attributes, Mermaid, note links.
  Follow it for every note body.
- `fill-out-template` — fills a note created from an Inkdrop template, asks for decisions,
  then waits for approval.
- `mermaid` — readable diagrams. `split-long-note` — when a note passes ~300 lines.

This skill adds **where notes go, the teaching style, and the project lifecycle**.

## Where things go

| Note | Notebook | Answers |
|---|---|---|
| Implementation plan (one per feature/board) | `Coninsa/04_Binnacle/<project>` | What will we build, in which phases, with which decisions? Status as it happens. |
| QA evidence (one per feature) | `Coninsa/04_Binnacle/<project>` | Which cases were tested, how, and with what result? (Coninsa requires it to deploy) |
| Service-desk requests | `Coninsa/04_Binnacle/<project>` | What did we ask for (DB, API access, Entra registration, TPI validation), when, status? |
| ADR | `Coninsa/04_Binnacle/<project>` | What did we decide and why? |
| Board log / incident | `Coninsa/04_Binnacle/<project>` | What happened? |
| Lesson | `Coninsa/02_Projects/<project>` | How does X work? (reusable knowledge) |
| **Stack bridge** (one living note for all projects) | `Coninsa/02_Projects` | What is X in Django/DRF/Vue terms, and where does the analogy break? |
| Project report + RFC draft | `Coninsa/04_Binnacle/<project>` | The whole story and the Change Committee request. Exported at delivery. |

Rule of thumb: **02_Projects = what Mauricio learned; 04_Binnacle = what the project
did and why.**

Find notebook IDs with `list-notebooks`. Before creating a lesson, `search-notes` for the
topic and update it instead of duplicating. Tags: project name + type (`plan`, `adr`,
`log`, `incident`, `lesson`, `report`, `qa`, `request`) + topic (`security`, `react`,
`nextjs`, `prisma`, `entra-id`, `gemini`, `azure`, `testing`, `design`, `docker`). Always report back the `inkdrop://note/<id>` link.

## Teaching style inside notes

### Alerts — use them on purpose, with this meaning
| Alert | Use for |
|---|---|
| `> [!NOTE]` | The key idea to remember, in one or two lines. |
| `> [!TIP]` | A good practice or shortcut a senior would use. |
| `> [!IMPORTANT]` | Something that must be true for the code to work (a setting, an order of steps). |
| `> [!WARNING]` | **Security** or data risk. Always explain the attack or failure in one sentence. |
| `> [!CAUTION]` | Irreversible or production-impacting actions (migrations, deleting data, rotating keys). |

Max ~3 alerts per note, or they stop standing out. Example:

```markdown
> [!WARNING]
> `NEXT_PUBLIC_*` variables are embedded in the JS bundle. Anyone can read them in the
> browser, so an API key there is a public key.
```

### Snippets — always point to the real code
Use code-block attributes so the snippet is clickable and explains itself:

````markdown
```ts filename="lib/integrations/cbr/client.ts" line=24 title="timeout on every CBR call"
signal: AbortSignal.timeout(10_000), // a hung API must not hang our request
```
````

- `filename` + `line` always; `title` says what the snippet teaches (no backticks in it).
- Keep snippets short (≤ 20 lines). Use a ` ```diff ` block for before/after.
- Never paste secrets, tokens, internal URLs with credentials or customer data.

### Diagrams
Flows, sequences and architecture go in a ` ```mermaid ` block (follow `mermaid`).

## Lifecycle

### 1. Plan (before delegating) — note-driven
1. Mauricio creates a note in `04_Binnacle/<project>` from Inkdrop's **Implementation
   plan** template (or a **Codebase exploration** note first on an unfamiliar repo) and
   writes the rough requirements.
2. He says: "fill out [title](inkdrop://note/…)". Use `fill-out-template`: read the note
   with its template, explore the repo, ask the decisions with options, record the
   answers (chosen + rejected options + reason), write the phases.
3. **Map phases to HQ tasks**: each phase lists the task IDs, owner (Nana/Camilin) and
   files. The HQ board is the execution; the note is the *why*.
4. Add a short "What you'll learn in this plan" section with alerts.
5. Wait for Mauricio's approval, then create the HQ board.

### Stack bridge note
One note titled **Stack bridge: Django/DRF/Vue → Coninsa**, a table with columns
`New concept | Bridge | Different | First seen (project, PR) | Lesson link`. Add a row the
first time a concept appears in any project (`search-notes` first to avoid duplicates).
It becomes Mauricio's personal dictionary of the stack.

### 2. During the work
- When a PR is merged, tick its phase in the plan's **Status** (`patch-note`), with the
  PR number.
- Write or update the **lesson** in `02_Projects` from the PR's Learning notes.
- Append the PR's edge-case table to the feature's **QA evidence** note, one row per case
  (format in `coninsa-delivery`), with the PR number and the verification summary.
  Manual UI checks: ask Mauricio for the screenshot and add the row.
- Approved decisions → **ADR** note (template in `lead-delegation`), linked from the plan.

### 3. End of a board
Fill the plan's **Outcome**: what got done, deviations from the plan and why, what's left.
Add the proposed version tags. If the note is too long, use `split-long-note`.

### 4. Closing the project — handover for Coninsa
1. Write the **Project report** note in `04_Binnacle/<project>`:
   - Purpose and users (one paragraph, non-technical)
   - Architecture (Mermaid diagram) and stack
   - Data flow (sources, pipeline, where data lives)
   - Key decisions (table linking every ADR)
   - Security and data protection (what is protected and how)
   - How to run, test and deploy
   - Known limits and next steps
   - Timeline (boards, versions)
2. Assign a `docs(readme)` task to turn it into the repo's `README.md` + `docs/`
   (structure in `coninsa-delivery`; ADRs in `docs/decisions/`) — English, no Inkdrop
   links, no secrets.
3. Consolidate the QA evidence notes into one **QA document** note.
4. Draft the **RFC** note (fields in `coninsa-delivery`) for the next last-business-Friday
   committee. Mauricio exports and sends QA document, documentation and RFC.
