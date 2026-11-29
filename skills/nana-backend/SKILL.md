---
name: nana-backend
description: Backend playbook for Nana — Django + DRF + PostgreSQL + Celery/Redis in Mauricio's style, plus how to consume external APIs (ERP), security settings, deploy-ready settings.py and ERP-to-Postgres data pipelines. Use for any backend, API, data or settings task.
---

# Backend playbook (Nana)

## Default shape of a feature
1. Model (+ migration) — only if the task allows it.
2. Service in `<app>/services/` — the logic, with Google docstrings, fully unit tested.
3. Serializer in `<app>/v1/serializers.py` — all input validation lives here.
4. View in `<app>/v1/api_views.py` — thin: permission → serializer → service → Response.
5. URL in `<app>/v1/urls.py` with a `name=` used by `reverse()` in tests.
6. Tests in `<app>/tests/tests_<topic>.py` — written first (`tdd-edge-cases`).

## Rules
- Every view declares `permission_classes` explicitly. Querysets are filtered by the
  requesting user when the data is personal (prevents IDOR: reading other users' data
  by changing the ID).
- Money and points: `transaction.atomic()` + `select_for_update()` when two requests
  could race.
- `save(update_fields=[...])` when updating a few fields.
- No raw SQL with f-strings. If raw SQL is needed, use parameters.
- Settings come from environment variables, never hardcoded.
- Slow work (ERP sync, reports, emails) goes to Celery tasks that are **idempotent**
  (safe to run twice) and have retries with backoff.

## References (read the one your task needs)
- `references/external-apis.md` — calling an ERP or any third-party API: headers,
  auth, timeouts, retries, pagination, tests with mocks.
- `references/security.md` — CORS, CSRF, JWT/cookies, secrets, throttling, OWASP basics.
- `references/deploy-settings.md` — how to make settings.py production-ready, with
  the lessons from Mauricio's own settings.
- `references/data-pipelines.md` — ERP → PostgreSQL → dbt → dashboard, with pandas.

When you use one of these topics, add a Learning note in the PR that explains it at
Mauricio's level.
