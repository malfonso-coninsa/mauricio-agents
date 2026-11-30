---
name: coninsa-brand
description: Coninsa brand rules for every Coninsa application — palette, the two-layer CSS token model (styles/tokens.css), Montserrat self-hosted, logos and isotype, tone of voice in Spanish, WCAG contrast rules and chart colors. Use for any Coninsa screen, component, chart, document or presentation.
---

# Coninsa brand

Sources: "Manual de Marca uso IA" and the Web Application Standard v1.5. Applies to
every Coninsa project.

## Palette
| Name | Hex | Layer-1 token |
|---|---|---|
| Verde (primary) | `#80c342` | `--coninsa-verde` |
| Azul (primary) | `#233782` | `--coninsa-azul` |
| Teal (primary) | `#006e69` | `--coninsa-teal` |
| Teal claro (secondary) | `#33bea6` | `--coninsa-teal-claro` |
| Amarillo (secondary) | `#ffc30f` | `--coninsa-amarillo` |
| Rojo (errors only) | `#dd2b43` | `--coninsa-rojo` |
| Blanco | `#ffffff` | `--coninsa-blanco` |
| Gris | `#d1d3d4` | `--coninsa-gris` |
| Gris claro | `#eaeaea` | `--coninsa-gris-claro` |

## Token model (hybrid, two layers) — `styles/tokens.css`
- **Layer 1**: the literal brand palette (`--coninsa-azul`).
- **Layer 2**: roles that reference layer 1 (`--color-primary: var(--coninsa-azul)`).
- Components use **only layer-2 roles**, never raw hex and never layer 1 directly.
  Starter file: `assets/tokens.css` (copy to `styles/tokens.css`).

## Contrast (WCAG AA: 4.5:1 for normal text)
- Text on white: **azul `#233782` (10.8:1)**, **teal `#006e69` (6.1:1)**, rojo `#dd2b43`
  (4.7:1, errors only).
- Verde (2.1), teal claro (2.3) and amarillo (1.6) are **never text on white**: use them
  for fills, bars, icons, borders, or as backgrounds behind azul text.
- White text only on azul, teal or rojo.

## Typography
- Montserrat only, **self-hosted** in `public/fonts/` with `next/font/local` (no Google
  Fonts request: simpler CSP, no third-party call).
- Titles 700/800; body 400/300.
- Forbidden: serif, script/handwritten and condensed fonts.

## Logos (`assets/`, copy to `public/`)
- `coninsa-logo.png` — main logo. `coninsa-cerradura.png` — isotype (keyhole).
  `coninsa-slogan.png` — closing "Juntos Construimos bienestar".
- Use the official files; never recolor, stretch, rotate or redraw them. The PNGs here
  were extracted from a PDF at low resolution: request official SVGs for production.

## Tone (UI copy, in Spanish of Colombia)
Close, human, honest and always optimistic; clear and direct. Errors say what happened
and what to do: "No pudimos cargar los clientes. Intenta de nuevo en un momento."
Closing line where it fits: «Juntos Construimos bienestar».

## Charts
- Series order: azul, verde, teal, amarillo, teal claro, then gris.
- One highlighted series: azul; the rest gris. Sequential: gris claro → teal claro → teal.
- Labels and axes azul, gridlines gris claro, Montserrat.
- No chart library is in the standard: simple charts in SVG/CSS; a library needs ADR + TPI.

## Presentations
Slides use the corporate PowerPoint template (ask Mauricio for the file).
