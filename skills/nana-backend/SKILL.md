---
name: nana-backend
description: Server-side playbook for Nana in Coninsa's Next.js standard — lib/ modules, route handlers, Server Actions, Prisma, Entra ID sessions and RBAC, Zod contracts, logger, Gemini, external APIs (CBR, Alianza, Cogi, Azure SQL) and Azure deploy readiness. Use for any server, data, auth, integration or API task.
---

# Server-side playbook (Nana)

## Default shape of a feature
1. **Contract** — Zod schema + inferred type in `lib/validation/<feature>.ts`. Camilin
   imports the type; this is the API contract.
2. **Data** — Prisma model + migration (only if the task allows it) and a data module in
   `lib/db/<feature>.ts`.
3. **Authorization** — permission in `lib/authz/` and rows in the route × role matrix
   (`tests/authz.test.ts`), written first.
4. **Entry point** — a Server Action (`app/<route>/actions.ts`, form mutations) or a route
   handler (`app/api/<feature>/route.ts`, for JSON consumers, webhooks, health).
5. **Tests** — Vitest, written first (`tdd-edge-cases`).
6. **QA** — cases and results in the PR's `## QA` section, or in `docs/qa/<feature>/server.md`
   when the project sets `"qa": "repo"` (`qa-docs`).

## Rules
- `import "server-only";` at the top of every file in `lib/`.
- Every entry point: `getSession()` → `authorize(session, permission)` → `schema.parse()`
  → service → response. Deny by default; 401 without a session, 403 without permission.
- Filter queries by what the user may see (prevents IDOR: reading another record by
  changing its id).
- Several writes that must succeed together → `prisma.$transaction`.
- Migration evidence runs on THROWAWAY local databases (`lead-delegation` §2): a fresh one and
  one migrated to the previous migration and seeded, each `prisma migrate deploy` + seed, then
  drop both. Never `prisma migrate reset`: only the user can consent to it, never an agent.
- Raw SQL only for pgvector/PostGIS, parametrized, in one module (`lib/db/spatial.ts`).
- Errors returned to the client are generic; details go to `logger` (masked).
- Slow side effects (email) go through the **outbox**: write a row in the same
  transaction, a job sends it later. Never send email inside the request.

## References (read the one your task needs)
- `references/security.md` — Entra ID OIDC, signed session cookie, RBAC, middleware,
  CSRF/XSS/CSP, secrets.
- `references/external-apis.md` — CBR/Alianza/Cogi APIs and Azure SQL: client modules,
  headers, timeouts, retries, Zod on responses, mocking in tests.
- `references/gemini.md` — the three AI conditions in code, 429 handling.
- `references/azure-ready.md` — what makes the app deployable on Azure Container Apps:
  env vars, Key Vault, health probes, logging, Docker image, migrations.
