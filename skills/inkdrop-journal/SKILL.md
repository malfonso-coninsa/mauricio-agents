---
name: inkdrop-journal
description: Write Mauricio's learning notes and project binnacle entries into Inkdrop through the Inkdrop MCP server (notebooks Coninsa/02_Projects and Coninsa/04_Binnacle). Use after a PR is merged, after an ADR is approved, or when Mauricio asks to save a lesson.
---

# Inkdrop journal

Inkdrop is Mauricio's learning brain. You (Mauro) write to it through the `inkdrop` MCP
server tools (`list-notebooks`, `search-notes`, `read-note`, `create-note`,
`update-note`, `list-tags`, `create-tag`). All notes are in English and Markdown.

## Where things go

| Notebook | What | When |
|---|---|---|
| `Coninsa/02_Projects/<project>` | **Lessons**: reusable knowledge learned in this project (a concept, a pattern, a command). Organized by topic. | After a merged PR whose Learning notes contain something new. |
| `Coninsa/04_Binnacle/<project>` | **The project's logbook**: what happened and what was decided, in time order. ADRs, board summaries, incidents. | After an ADR is approved, at the end of each board, after an incident. |

Rule of thumb: **02_Projects answers "how does X work?"; 04_Binnacle answers "what did we
do and why?"**. A lesson can link to the binnacle entry where it happened.

Find notebook IDs with `list-notebooks`. If the project sub-notebook does not exist,
ask Mauricio to create it (or put the note in the parent notebook and tag it with the
project name). Before creating a lesson, `search-notes` for the topic: if a lesson on it
exists, update it instead of creating a duplicate.

Tags: always the project name, plus types (`lesson`, `adr`, `log`, `incident`) and topics
(`security`, `deploy`, `api`, `vue-testing`, `django`, `dbt`, `docker`). Create missing
tags with `create-tag`.

## Lesson note (02_Projects)
Title: `<Topic>: <what you learned>` — e.g. `CORS: why the browser blocked the ERP call`
```markdown
## In one sentence
...

## Why it matters
...

## How it looks in our code
`path/to/file.py` (PR #12)
```python
# short excerpt, max ~20 lines
```

## Common mistakes
- ...

## Check yourself
1. A question Mauricio should be able to answer after reading.
2. ...

## Read more
- <official docs URL>
```

## Binnacle entry (04_Binnacle)
Title: `YYYY-MM-DD · <type> · <short title>` — e.g.
`2026-12-02 · ADR-003 · Sync ERP customers with Celery beat`
- ADRs use the ADR template from `lead-delegation`.
- Board summary:
```markdown
## Board: <name>
Merged: #12 feat(erp): ..., #13 feat(ui): ...
Decisions: ADR-003
Proposed versions: backend-v0.3.0 (feat), frontend-v0.2.1 (fix)
What went well / what to improve: ...
Lessons written: <links to 02_Projects notes>
```
- Incident: what broke, how we noticed, root cause, fix, how to prevent it.

## Quality bar
Notes must be correct and at intermediate level (see `teaching-mode`). Never copy secrets,
tokens, internal URLs with credentials, or customer data into Inkdrop.
