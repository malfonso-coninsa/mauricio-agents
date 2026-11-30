# The design stack: four skills, one voice

Four sources give design and motion advice. They overlap, so this file decides who
speaks when. Rule of thumb: **brand decides what it looks like, Impeccable decides what
the screen needs, feel-better makes the details right, GSAP only for the one moment that
deserves authorship.**

## Order of authority
| # | Skill | Role | Wins over |
|---|---|---|---|
| 1 | `coninsa-stack` + `coninsa-brand` | **Law**: tokens, Montserrat, CSS Modules, no Tailwind, approved deps, WCAG AA | everything below |
| 2 | `impeccable` | **Direction and review**: mode, layout, hierarchy, motion thesis; `shape`, `critique`, `audit`, `polish`, `harden`, `clarify` | 3 and 4 on *whether* something should exist |
| 3 | `make-interfaces-feel-better` | **Craft details while building**: radius, shadows, alignment, hit areas, typography details, interruptible transitions | 4 on micro-interactions |
| 4 | `gsap-*` (core, react, timeline, scrolltrigger) | **Implementation of authored sequences**, after approval | — |

## Known conflicts and how they're resolved
| Topic | Conflict | Resolution |
|---|---|---|
| Fonts and colors | Impeccable pushes a distinctive visual world; it also obeys "the brief wins" | `PRODUCT.md`/`DESIGN.md` pin Coninsa's brand (see below), so Impeccable works inside it. Never invent a palette or a second typeface |
| Styling system | feel-better shows Tailwind examples | It says "use the project's system": translate everything to CSS Modules + tokens |
| Micro-interactions (hover, press, focus, toggles) | GSAP skills recommend GSAP for animation; feel-better says CSS transitions | **CSS transitions** (interruptible, zero dependencies). GSAP never animates hover/press/focus |
| Motion library in React | feel-better mentions `motion`/`framer-motion` | Not in the standard. Don't add them |
| Amount of motion | Impeccable `delight`/`bolder`/`overdrive` vs Operate restraint | On Operate surfaces (dashboards, tools) don't run those commands unless Mauricio asks. One focal moment max per surface |
| Durations | Impeccable's timing table vs feel-better's exact values | feel-better's values for micro-interactions (e.g. press `scale(0.96)`), Impeccable's table for view/overlay transitions |
| Reduced motion | — | Always: CSS `@media (prefers-reduced-motion: reduce)` and `gsap.matchMedia()` |
| Engine and hooks | Impeccable's launcher downloads an engine; offers a detector hook and `live` browser mode | If the launcher fails in the sandbox, follow its fallback (read PRODUCT.md/DESIGN.md directly). Don't enable hooks or `live` without Mauricio |
| Dependencies | GSAP skills say "recommend GSAP" | GSAP (`gsap`, `@gsap/react`) is **outside the standard**: ADR + TPI validation first. Until approved, use CSS transitions / keyframes |

## Seeding Impeccable with Coninsa (once per project)
Impeccable reads `PRODUCT.md` and `DESIGN.md` at the repo root. Run `impeccable init`
and make sure they say:
- **PRODUCT.md**: users (Coninsa employees or customers), purpose, tone "cercana,
  humana, honesta y siempre optimista", language es-CO, default mode **Operate**.
- **DESIGN.md**: palette and roles from `styles/tokens.css` (source of truth: DESIGN.md
  documents tokens.css, never the other way round), Montserrat 300/400/700/800, error
  red `#dd2b43`, text only navy/teal on white, logos from `public/` never recreated,
  CSS Modules only.

## When GSAP is approved
- Only in Client Components, with `useGSAP()` from `@gsap/react` (automatic cleanup).
- Animate transforms and opacity; wrap in `gsap.matchMedia()` with a reduced-motion branch.
- Typical earned uses: a landing/hero entrance, a chart reveal that explains the data,
  a step-by-step onboarding. Not: every section on scroll.
- Register only the plugins you use (`gsap.registerPlugin(ScrollTrigger)`).
