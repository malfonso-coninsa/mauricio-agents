---
name: inkdrop-journal
description: Mauro's note-driven workflow in Inkdrop — implementation plan notes per feature, lessons in Coninsa/02_Projects, ADRs and board logs in Coninsa/04_Binnacle, and the final project report + README for Coninsa. Use when planning a feature, after a PR is merged, after a decision, at the end of a board, or when closing a project.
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
| ADR | `Coninsa/04_Binnacle/<project>` | What did we decide and why? |
| Board log / incident | `Coninsa/04_Binnacle/<project>` | What happened? |
| Lesson | `Coninsa/02_Projects/<project>` | How does X work? (reusable knowledge) |
| Project report | `Coninsa/04_Binnacle/<project>` | The whole story, for Coninsa. Exported when the project closes. |

Rule of thumb: **02_Projects = what Mauricio learned; 04_Binnacle = what the project
did and why.**

Find notebook IDs with `list-notebooks`. Before creating a lesson, `search-notes` for the
topic and update it instead of duplicating. Tags: project name + type (`plan`, `adr`,
`log`, `incident`, `lesson`, `report`) + topic (`security`, `deploy`, `api`, `vue-testing`,
`django`, `dbt`, `docker`). Always report back the `inkdrop://note/<id>` link.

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
> `VITE_*` variables are embedded in the JS bundle. Anyone can read them in the browser,
> so an ERP key there is a public key.
```

### Snippets — always point to the real code
Use code-block attributes so the snippet is clickable and explains itself:

````markdown
```python filename="erp/clients/erp_client.py" line=42 title="timeout on every ERP call"
response = self.session.post(url, json=payload, timeout=self.timeout)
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

### 2. During the work
- When a PR is merged, tick its phase in the plan's **Status** (`patch-note`), with the
  PR number.
- Write or update the **lesson** in `02_Projects` from the PR's Learning notes.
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
2. Assign a `docs(readme)` task to the right worker to turn it into the repo's
   `README.md` (+ `docs/decisions/` with the ADRs) — in English, no internal links to
   Inkdrop, no secrets. Mauricio exports the report note (PDF/HTML) for the company.
