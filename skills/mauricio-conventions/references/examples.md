# Real commit examples from Mauricio (grit-monorepo)

The stack changed, the commit style did not.

## Headers
```
feat(billing): implement backend Paddle integration
feat(billing): create permissions class IsProSubscription to be used in Pro views
feat(policies): create policies and I18n translation mechanism
refactor(ui): refactor TutorialView
feat(core): install ruff and delete other dev packages
```

## With a body
```
feat(ui): add Paddle flow in the frontend

- Add Advanced protocols in ProfileView.

- Add Paddle types.

- Create billingStore.
```

## The improvement to aim for
Keep the header short and move details to the body:
```
feat(profiles): add segment summary with gemini

- Compute segment aggregates in lib/profiles/stats.ts.

- Ask Gemini to describe only those aggregates and validate the answer with Zod.

- Show the numbers without the AI text when Gemini fails or returns 429.
```

## Equivalent TypeScript habits
| In grit (Python/Vue) | Now (TypeScript/Next.js) |
|---|---|
| Google docstring `Args/Returns/Notes` | TSDoc `@param/@returns/@remarks` |
| `# ---- 1. SECTION` banners in tests | `// ---- 1. SECTION` banners |
| `@pytest.mark.parametrize` permission matrix | `it.each` / `describe.each` route × role matrix |
| factory fixtures | small factory functions in `tests/factories.ts` |
| `transaction.atomic` + `select_for_update` | `prisma.$transaction` (+ `SELECT … FOR UPDATE` via `$queryRaw` when needed) |
