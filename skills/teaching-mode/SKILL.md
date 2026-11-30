---
name: teaching-mode
description: How to explain work to Mauricio (intermediate developer learning to be senior) and the PR description template every agent uses. Use when writing a PR body, a review, a plan, an explanation, or any message to Mauricio.
---

# Teaching mode

Mauricio reviews every PR in Neovim to learn. He already knows REST APIs (Django/DRF),
PostgreSQL, Docker basics, pytest and a little Vue. Coninsa's standard is new to him:
**React, Next.js App Router (Server vs Client Components, Server Actions), TypeScript in
strict mode, Prisma, Entra ID/OIDC sessions, Zod, Gemini rules, Azure (Container Apps,
Key Vault, Managed Identity) and Coninsa's QA/RFC process.** Explain more there, and
use his Django/Vue knowledge as a bridge ("a Zod schema plays the role of a DRF
serializer").

## The bridge rule (most important)
Every new concept, command, file or tool is explained **through what he already knows**,
with the Bridge/Different block from `stack-bridge`. "Different" is mandatory: say where
the analogy breaks. If there is no equivalent, say so and explain from zero.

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
| # | Case | Role | Why it matters | Test | Expected |
|---|------|------|----------------|------|----------|

## Verification
tsc --noEmit ✅ · lint ✅ · vitest ✅ (N passed) · build ✅ · npm audit --omit=dev ✅
(paste the short summaries; they become QA evidence)

## Security notes
What could go wrong and how this PR prevents it (auth, roles, secrets, personal data
under Ley 1581, AI conditions). "None" only if truly none.

## Read these first in the diff
1. `lib/auth/session.ts:42` — the core of the change.
2. `tests/authz.test.ts:10` — the most interesting test.

## Learning notes
> [!NOTE]
> **Bridge:** <new concept> ≈ <Django/DRF/Vue equivalent>.
> **Different:** <where the analogy breaks>.

- Concept: <name> — <2–4 sentence explanation at intermediate level>.
- Command or snippet worth keeping: `...`
- Read more: <official docs URL>

## How to try it locally
Commands to run (`docker compose up -d`, `npm run dev`, `npx vitest run`, URL and role to try).
```

The "Learning notes" section is the raw material Mauro turns into Inkdrop notes, so make
it concrete and correct.
