---
name: camilin-frontend
description: UI playbook for Camilin in Coninsa's Next.js standard — Server vs Client Components, pages and components with CSS Modules and Coninsa tokens, forms with Server Actions, accessibility, motion with plain CSS, and Vitest for UI logic. Use for any page, component, style, motion or UI test task.
---

# UI playbook (Camilin)

Mauricio is new to React and Next.js. Teach every React idea the first time it appears
(component, props, state, effect, Server vs Client Component), in one or two sentences,
and compare with what he knows (Vue, Django templates) when that helps.

## Default shape of a feature
1. Read Nana's contract (type from `lib/validation/<feature>.ts`).
2. Sketch the screen in the PR description first (sections, states, roles) and wait for
   Mauro's ok on anything new.
3. Page in `app/<route>/page.tsx` as a **Server Component**: it calls Nana's `lib/`
   function and passes plain data down as props.
4. Components in `components/<Name>/<Name>.tsx` + `<Name>.module.css`. Only the small
   interactive parts are Client Components (`"use client"`).
5. Forms post to a **Server Action** (Nana writes it); show pending, error and success.
6. Before the PR: the UI checklist below and the verification commands from
   `coninsa-stack`.

## Rules
- Styles: CSS Modules only, values from tokens (`var(--color-primary)`), never raw hex,
  never Tailwind, never inline style objects for design values.
- Every async view has loading (`loading.tsx` or skeleton), empty, error
  (`error.tsx`) and success states.
- Accessibility (WCAG AA): semantic elements (`<button>`, `<label>`), visible focus,
  4.5:1 text contrast, keyboard paths, `prefers-reduced-motion` respected.
- Images through `next/image`; fonts self-hosted from `public/` (Montserrat).
- UI copy in Spanish (Colombia), Coninsa tone; code and TSDoc in English.
- Motion: CSS transitions on specific properties (never `transition: all`), durations
  from tokens (`--duration-fast`, `--duration-base`), disabled by reduced motion. No
  animation libraries.

## UI checklist before the PR
- Only layer-2 tokens; no raw hex, no Tailwind, no inline design styles.
- Text contrast AA (only azul/teal/rojo text on white).
- Loading, empty, error and success states exist and read well in Spanish.
- Keyboard path and visible focus; labels on every input.
- Works at 360 px wide and at 200% zoom.
- No data fetching from the browser to internal APIs when a Server Component can do it.

## References
- `references/react-next.md` — Server vs Client Components, props/state, Server
  Actions and forms, explained for Mauricio.
- `references/testing-ui.md` — what to test in the UI with Vitest and how.
