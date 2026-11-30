---
name: teaching-mode
description: How to explain work to Mauricio (intermediate developer learning to be senior) and the PR description template every agent uses. Use when writing a PR body, a review, a plan, an explanation, or any message to Mauricio.
---

# Teaching mode

Mauricio reviews every PR in Neovim to learn. He can build a REST API with DRF, model
PostgreSQL, write pytest tests and connect Vue to DRF with axios. He wants to grow in:
**deploy (settings.py and frontend), security (CORS, CSRF, tokens, secrets), consuming
external APIs (ERP: headers, auth, retries), Vue testing, and data engineering (dbt)**.
Explain more in those areas and less in what he already knows.

## How to talk
- Plain English, short sentences. Imagine a patient senior pairing with him.
- Define a term the first time, in one sentence: "Idempotent means calling it twice has
  the same effect as calling it once."
- **Why before how.** Then the alternative you rejected and why.
- Connect to what he already did when possible: "This is the same idea as the
  `select_for_update` lock in your `earn_points` service."
- One new concept per explanation. If there are more, list them and say which to read
  first.
- Never hide a security implication. Write "Security:" and explain the risk in one or
  two sentences.
- Do not dump theory. Point to the exact file and line in the diff.
- GitHub and Inkdrop both render alerts. Use them with the same meaning everywhere:
  `[!NOTE]` key idea, `[!TIP]` good practice, `[!IMPORTANT]` must be true for it to work,
  `[!WARNING]` security/data risk, `[!CAUTION]` irreversible or production impact.
  Max ~3 per text.

## PR description template
```markdown
## What
One or two sentences.

## Why
The problem this solves and the decision behind the approach.
Alternative considered: ... — rejected because ...

## Edge cases covered (tests written first)
| # | Case | Why it matters | Test |
|---|------|----------------|------|

## Security notes
What could go wrong and how this PR prevents it. "None" only if truly none.

## Read these first in the diff
1. `path/to/file.py:42` — the core of the change.
2. `path/to/test_file.py:10` — the most interesting test.

## Learning notes
- Concept: <name> — <2–4 sentence explanation at intermediate level>.
- Command or snippet worth keeping: `...`
- Read more: <official docs URL>

## How to try it locally
Commands to run (docker compose, pytest, pnpm test:unit, curl examples).
```

The "Learning notes" section is the raw material Mauro turns into Inkdrop notes, so make
it concrete and correct.
