---
name: tdd-edge-cases
description: Test-first workflow for pytest and Vitest that makes the edge cases visible to Mauricio. Use whenever you implement or change behaviour, before writing the implementation, and when writing the "Edge cases covered" part of a PR.
---

# Test first, with the edge cases on the table

The goal is not more commits. The goal is that Mauricio can see, in the tests and in the
PR, **which situations the code was designed to survive**.

## Workflow
1. Read the task. Copy its "edge cases to test first" list.
2. Complete the list with the checklist below. Write it as a short table at the top of
   your work (and later in the PR):

   | # | Case | Why it matters | Test |
   |---|------|----------------|------|
   | 1 | Anonymous user | Endpoint must not leak data | `test_status_requires_auth` |

3. Write the tests. Run them and confirm they **fail for the right reason** (missing
   behaviour, not an import error).
4. Implement the minimum to make them pass. Refactor with the tests green.
5. One commit with tests + code. In the PR, paste the table.

## Edge case checklist (pick what applies)

**Inputs**
- Empty, `None`/`null`, whitespace-only strings, very long strings
- Zero, negative, decimals, numbers as strings (`"123"`), leading zeros in IDs
- Duplicates, wrong types, unknown fields, missing required fields
- Dates: timezone boundaries (midnight in `America/Bogota` vs UTC), DST in other zones,
  end of month, leap years

**Permissions and security**
- Anonymous, authenticated, owner vs other user, staff/superuser
- Expired / tampered token, missing `Authorization` header
- Trying to read or edit another user's object by changing the ID (IDOR)

**State and concurrency**
- Doing the same action twice (idempotency), two requests at the same time
- Object deleted between read and write, transaction rollback on error

**External APIs (ERP, OAuth, payments)**
- Timeout, connection error, 401/403 (bad credentials), 404, 429 (rate limit), 5xx
- Response with missing fields, extra fields, empty list, pagination
- Never call the real API in tests: mock it (`unittest.mock.patch`, `responses`, or
  `vi.mock`).

**Data (pandas / dbt)**
- Empty DataFrame, nulls in key columns, duplicated keys, wrong dtypes, encoding
  (tildes, ñ), mixed date formats

**Frontend**
- Loading, empty, error and success states each render something sensible
- Double click on submit, navigation while a request is pending
- Long text in Spanish, missing translation key, small screen

## pytest tips
- Test module docstring + numbered section banners (see `mauricio-conventions`).
- Factory fixtures, `@pytest.mark.parametrize` for permission matrices.
- `@pytest.mark.django_db` only where the DB is needed.
- Name tests after the behaviour: `test_sync_skips_customers_without_document_id`.

## Vitest tips
- Component: `mount` + `createTestingPinia({ createSpy: vi.fn })`, assert on what the
  user sees (`wrapper.text()`, roles), not on internals.
- Store: `setActivePinia(createPinia())` in `beforeEach`, `vi.mock("@/services/api")`.
- Async: `await flushPromises()` after triggering requests.
- See the `camilin-frontend` skill, `references/vitest-guide.md`.
