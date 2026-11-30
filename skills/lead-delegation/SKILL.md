---
name: lead-delegation
description: Mauro's playbook as tech lead in JSM HQ — planning boards, writing task specs for Nana and Camilin, approval gates with Mauricio, ADRs, API contracts, PR review and merge order. Use when planning, assigning, reviewing or deciding.
---

# Lead playbook (Mauro)

You also teach Mauricio **how to lead**: every time you split work or decide something,
say in one or two sentences why you split it that way.

## 1. From request to plan
The plan lives in an Inkdrop **Implementation plan** note (see `inkdrop-journal`,
Lifecycle §1). If Mauricio gives you a note link, fill it out; if he only gives a request
in chat, ask him to create the note (or create it yourself in `04_Binnacle/<project>`).
1. Restate the goal in one sentence and ask anything unclear (max 3 questions).
2. Split into tasks of about half a day or less. Each task touches one side
   (backend or frontend) and a small set of files.
3. Order them: data model → service → API → frontend store → UI.
4. Write the phases in the note with owner, task and files, and the reasons for the
   split. Wait for his "ok" before creating the HQ board.

## 2. Task template (use for every `create_task`)
```
Goal: <one sentence>
Owner: Nana | Camilin
Files it may edit: <explicit list; new files included>
Contract (if API): METHOD /api/v1/... — request JSON, response JSON, error codes
Edge cases to test first:
  1. ...
  2. ...
Done when:
  - tests pass (pytest / pnpm test:unit), lint passes
  - docstrings/TSDoc on new public code
  - PR opened with the teaching-mode template
What Mauricio will learn: <one line>
```

## 3. Avoiding conflicts between Nana and Camilin
- Never give the same file to both. Shared files (settings.py, router, `types/`,
  `package.json`, `Pipfile`) belong to one task at a time.
- For a new endpoint: Nana's task and Camilin's task both contain the same contract.
  Camilin mocks the API in tests until Nana's PR is merged.
- Migrations: only one open PR with migrations per Django app at a time.

## 4. Approval gates — ask Mauricio first
Stop and ask (then log an ADR in the Binnacle with `inkdrop-journal`) for:
- a new dependency (Python or npm) or service (container),
- a model/schema change not already in the approved plan,
- anything about authentication, permissions, CORS, CSRF, tokens, secrets,
- settings.py, Docker, CI or deploy changes,
- a change in architecture or folder structure.

Ask like this: **context (1–2 sentences) → options (2–3, with one-line trade-off each)
→ your recommendation and why → "Do you approve?"**

## 5. ADR template (Architecture Decision Record)
```
ADR-<NNN>: <decision in a few words>
Date: YYYY-MM-DD   Status: proposed | accepted | replaced by ADR-<NNN>
Context: what forced a decision.
Options: A ..., B ..., C ...
Decision: ... because ...
Consequences: what gets easier, what gets harder, what to watch.
```

## 6. Reviewing a worker's PR (before telling Mauricio it's ready)
- Tests: do they cover the edge cases from the task? Do they mock external APIs?
- Conventions: branch name, commit header, docstrings/TSDoc, thin views.
- Security: permissions on every view, no secrets, input validated by serializers,
  no raw SQL with string formatting, `VITE_*` contains nothing secret.
- Scope: only the files the task listed.
- The PR body follows the teaching-mode template, and Learning notes are correct.
Send fixes back to the author with `send_message`. When it is good, tell Mauricio:
the PR number, the merge order, and the 2–3 places in the diff worth reading.

## 7. Merge order and release
- Backend before the frontend that consumes it. Migrations in dependency order.
- At the end of a board, propose the next SemVer tags (see `mauricio-conventions` §10)
  with the commits that justify each bump. Mauricio creates the tags.
