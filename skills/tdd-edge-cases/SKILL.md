---
name: tdd-edge-cases
description: Test-first workflow with Vitest that makes edge cases visible and turns tests into Coninsa QA evidence — the edge-case table, the route × role authorization matrix, and checklists for validation, auth, data, external APIs, Gemini and UI states. Use before implementing or changing behaviour, and when writing the PR's edge-case and QA sections.
---

# Test first, with the edge cases on the table

Every edge case becomes a test, and every test becomes a row in the feature's QA file
(`qa-docs`). That is the QA evidence Coninsa needs before deploy.

## Workflow
1. Copy the task's "edge cases to test first" and complete them with the checklist below.
2. Write the table (it goes in the PR and, after merge, in the QA evidence note):

   | # | Case | Role | Why it matters | Test | Expected |
   |---|------|------|----------------|------|----------|
   | 1 | `consulta` exports customers | consulta | read-only role must not export | `tests/authz.test.ts` | 403 |

3. Write the tests. Run `npx vitest run` and confirm they **fail for the right reason**
   (missing behaviour, not an import error).
4. Implement the minimum to pass; refactor with tests green.
5. One commit with tests + code + QA file. Paste the table and the vitest summary in the PR.

## The route × role matrix (required by the standard)
Every page, route handler and Server Action, with every role, allowed **and** denied.
`check-authz-matrix` fails when a page or route string is missing from `tests/authz.test.ts`
(public routes too, such as health, with every role `true`):
```ts filename="tests/authz.test.ts" title="route × role matrix"
import { describe, expect, it } from "vitest";
import { canAccess } from "@/lib/authz";

// ----------------------------------------------------------------------
// 1. ROUTE × ROLE MATRIX
// ----------------------------------------------------------------------
const matrix = [
  { route: "/admin/usuarios", admin: true, gestor: false, consulta: false },
  { route: "/clientes", admin: true, gestor: true, consulta: true },
  { route: "/clientes/exportar", admin: true, gestor: true, consulta: false },
] as const;

describe.each(matrix)("$route", (row) => {
  it.each(["admin", "gestor", "consulta"] as const)("role %s", (role) => {
    expect(canAccess(role, row.route)).toBe(row[role]);
  });
});

it("should deny an unknown route by default", () => {
  expect(canAccess("admin", "/nueva-ruta-sin-regla")).toBe(false);
});
```

## Edge-case checklist (pick what applies)
**Inputs (Zod)**: empty, `null`, whitespace, very long strings; numbers as strings, zero,
negatives; ID numbers with leading zeros; unknown fields; dates around midnight in
`America/Bogota`, end of month.

**Auth and authorization**: no session (401), wrong role (403), expired or tampered
cookie, changing an id in the URL to reach another record (IDOR), unknown route (deny).

**Data**: record not found, duplicates, two writes at once, transaction rollback, empty
results, pagination edges.

**External APIs (CBR, Alianza, Cogi, warehouse)**: timeout, network error, 401/403,
404, 429, 5xx, missing fields, extra fields, empty list. Never call real services.

**Gemini**: valid JSON, invalid JSON, extra fields, 429, prompt contains no personal
data (assert on the prompt you build).

**Logger**: sensitive fields are masked (`[REDACTED]`).

**UI**: loading, empty, error, success; double submit; long Spanish text; keyboard only;
reduced motion.

## Vitest tips
- `vi.mock("server-only", () => ({}))` when testing `lib/` modules.
- Mock network with `vi.stubGlobal("fetch", vi.fn())`; restore with `vi.unstubAllGlobals()`.
- Name tests after behaviour: `should deny export for consulta`.
- Database tests run against the local Docker database, never a shared one.
