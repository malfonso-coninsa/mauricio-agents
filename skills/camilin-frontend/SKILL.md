---
name: camilin-frontend
description: Frontend playbook for Camilin — Vue 3 + TypeScript + Pinia + axios in Mauricio's style, the Vitest testing guide, API contracts with Nana, and frontend environment/deploy basics. Use for any Vue, TypeScript, store, component, chart or frontend test task.
---

# Frontend playbook (Camilin)

Mauricio has built one Vue app (grit). Frontend is where he learns the most, so explain
the Vue-specific "why" in every PR.

## Default shape of a feature
1. Types in `src/types/` from the API contract in the task.
2. Store test → Pinia store in `src/stores/` (setup-store syntax) calling the API through
   `src/services/api.ts`.
3. Component test → component in `src/components/` with `<script setup lang="ts">`.
4. View + route if needed. Text through `vue-i18n` (`t("customers.title")`).

## Rules
- Components never call axios directly; they use a store or a service function.
- Props and emits are typed: `defineProps<{ customerId: string }>()`,
  `defineEmits<{ (e: "saved", id: string): void }>()`.
- Every async UI handles four states: loading, empty, error, success.
- No `any`. If a type is unknown, use `unknown` and narrow it.
- API base URL from `import.meta.env.VITE_API_URL`. Never put secrets in `VITE_*`.
- Accessibility: buttons are `<button>`, inputs have labels, colors meet contrast.
- Coninsa projects: use the tokens from `coninsa-brand` (CSS variables), Montserrat,
  and its tone for UI copy (Spanish).

## Working with Nana's API
- The task has the contract. Write the TypeScript types from it first.
- Until Nana's PR is merged, mock the API in tests (`vi.mock("@/services/api")`).
- If the contract seems wrong, tell Mauro; don't silently adapt.

## Reference
- `references/vitest-guide.md` — how to test components, stores, composables, router
  and async code, explained step by step.
