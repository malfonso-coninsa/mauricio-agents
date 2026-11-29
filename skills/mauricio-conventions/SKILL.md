---
name: mauricio-conventions
description: Mauricio's coding, git and versioning conventions (Google-style docstrings, Conventional Commits, branch names, PR titles, SemVer tags, Django/Vue layout). Use before writing any code, commit, branch, PR or release in his projects.
---

# Mauricio's conventions

These come from how Mauricio already works (see `references/examples.md`, taken from his
`grit-monorepo`). Follow them exactly so his review in Neovim feels familiar.

## 1. Language
English for everything you write. UI copy follows the product language (Spanish for
Coninsa); i18n keys stay in English.

## 2. Python docstrings — Google style
Every public function, method, class and **every test module** has a docstring.

```python
def complete_step_process(step, user, points_modifier=1):
    """
    Completes a step for a user and awards points while preventing duplicate
    completions.

    <One paragraph on the behaviour and the important rule behind it.>

    Args:
        step: The step instance to complete. <What about it matters.>
        user: The user completing the step.
        points_modifier (int | float, optional): Multiplier applied to the
            step's difficulty. Defaults to 1.

    Returns:
        tuple[bool, str]: A success flag and a descriptive message.

    Raises:
        ExternalAPIError: When the ERP answers with a 5xx after all retries.

    Notes:
        - Edge cases or design decisions a reviewer should know.
    """
```

- Summary line in the present tense ("Completes…", "Returns…").
- Add `Raises` whenever the function raises on purpose.
- Use `Notes` for the "why": locking, timezone rules, idempotency, security.

## 3. TypeScript — TSDoc
Exported functions, composables, stores and non-trivial components:

```ts
/**
 * Fetches the customer profile from the API and caches it in the store.
 *
 * @param customerId - The ERP identification number of the customer.
 * @returns The normalized customer profile.
 * @throws {ApiError} When the API answers with a non-2xx status.
 */
```

## 4. Comments
Explain **why**, not what. Use section banners in long files and test modules:

```python
# ----------------------------------------------------------------------
# 1. SUBSCRIPTION STATUS VIEW TESTS
# ----------------------------------------------------------------------
```

## 5. Backend layout (per Django app)
```
<app>/
  models.py  admin.py  apps.py
  services/            # business logic, pure and testable
  v1/                  # api_views.py, serializers.py, urls.py, permissions.py
  tests/               # tests_<topic>.py
  migrations/
```
Views stay thin: validate with a serializer, call a service, return a response.

## 6. Frontend layout
```
src/
  services/api.ts      # the single axios instance + interceptors
  stores/              # Pinia stores (+ __tests__)
  components/          # PascalCase.vue (+ __tests__/Name.spec.ts)
  views/  router/  types/  locales/  utils/
```

## 7. Branches
`<type>/<agent>-<short-slug>` from the repo's default branch.
- `feat/nana-erp-client`, `fix/camilin-login-redirect`, `refactor/nana-billing-service`
- One task = one branch = one PR. Never commit directly to `main` or `develop`.

## 8. Commits — Conventional Commits
```
<type>(<scope>): <imperative summary, lowercase, no period>

- Optional bullet explaining a second change.

- Another bullet if needed.
```
- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`, `ci`, `build`.
- Scope = Django app name (`billing`, `accounts`), or `ui`, `stores`, `core`, `docker`,
  `deps`, `dbt`.
- Imperative mood: "add", "fix", "create", not "added" / "adds".
- Do not split red/green/refactor into separate commits. One commit per logical change,
  tests included in the same commit as the code they cover.
- Breaking change: `feat(api)!: rename customer endpoint` and a `BREAKING CHANGE:` line.

## 9. Pull requests
- Title: `[TASK-ID] <conventional commit header>`, e.g.
  `[T-4] feat(erp): add customer sync client`. HQ needs the `[TASK-ID]` prefix to track
  the task; Mauricio's review script strips it when squash-merging, so the history on the
  default branch keeps one clean conventional commit per PR.
- Body: use the template in the `teaching-mode` skill.

## 10. Versioning — SemVer with tags
- Monorepo: one version per package, tags `backend-vX.Y.Z` and `frontend-vX.Y.Z`.
  Single-app repo: `vX.Y.Z`.
- Since the last tag: any `!`/`BREAKING CHANGE` → major (minor while < 1.0.0),
  any `feat` → minor, only `fix`/`perf` → patch, only `docs`/`test`/`chore` → no release.
- Keep `package.json` `version` (and `pyproject`/settings version if present) equal to
  the tag.
- Agents never tag. At the end of a board, Mauro proposes the next versions with the
  list of commits that justify them; Mauricio creates the annotated tag:
  `git tag -a backend-v0.22.0 -m "backend v0.22.0" && git push origin backend-v0.22.0`.
