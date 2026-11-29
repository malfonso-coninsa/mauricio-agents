---
name: coninsa-brand
description: Coninsa brand rules for anything visual or written for Coninsa — colors, Montserrat typography, logos, tone of voice, chart palette, CSS tokens and matplotlib style. Use for every Coninsa project UI, dashboard, chart, report or presentation.
---

# Coninsa brand (from "Manual de Marca uso IA")

Applies to **every Coninsa project**. Personal projects do not use it.

## Colors
| Role | Hex | Token |
|---|---|---|
| Primary green | `#80c342` | `--coninsa-green` |
| Primary navy | `#233782` | `--coninsa-navy` |
| Primary teal | `#006e69` | `--coninsa-teal` |
| Secondary aqua | `#33bea6` | `--coninsa-aqua` |
| Secondary yellow | `#ffc30f` | `--coninsa-yellow` |
| Background white | `#ffffff` | `--coninsa-bg` |
| Background gray | `#d1d3d4` | `--coninsa-gray` |
| Background light gray | `#eaeaea` | `--coninsa-light` |

### Accessibility (contrast against white, WCAG AA needs 4.5 for normal text)
- Text: **navy `#233782` (10.8:1)** or **teal `#006e69` (6.1:1)** only.
- Green (2.1), aqua (2.3) and yellow (1.6) are **not** for text on white. Use them for
  fills, bars, icons, borders, and backgrounds behind **navy** text
  (navy on green 5.1, on yellow 6.7, on aqua 4.7).
- White text only on navy or teal.

## Typography
- Montserrat only (geometric sans-serif). Load from Google Fonts or self-host.
- Titles: Bold/Black (700–800). Body: Regular (400) or Light (300).
- Forbidden: serif, script/handwritten, fantasy and condensed fonts.

## Logos (`assets/`)
- `coninsa-logo.png` — main logo with "Construimos bienestar". Use on white/light
  backgrounds; keep clear space around it; never recolor, stretch or rotate.
- `coninsa-cerradura.png` — the keyhole mark ("cerradura"), for favicons, avatars and
  small spaces. (Extracted from the PDF at low resolution: ask marketing for SVG
  versions before production.)
- `coninsa-slogan.png` — "Juntos Construimos bienestar", for footers and closings.

## Tone (UI copy, reports, emails — in Spanish)
Close, human, honest and always optimistic ("cercana, humana, honesta y siempre
optimista"). Use "tú" or a warm neutral voice, positive phrasing in errors:
"No pudimos cargar los clientes. Intenta de nuevo en un momento." rather than
"Error 500".

## Presentations
Anything structured as slides goes on the **corporate PowerPoint template**. Ask
Mauricio for the `.potx`/`.pptx` template file; do not invent a layout.

## Charts and dashboards
- Categorical order: navy, green, teal, yellow, aqua, then gray `#d1d3d4`.
- Single-series emphasis: navy for the highlight, gray for the rest.
- Sequential (low → high): `#eaeaea → #33bea6 → #006e69`.
- Axis/labels navy, gridlines `#eaeaea`, background white, Montserrat.
- Vue/CSS: import `assets/tokens.css`. Python: `plt.style.use("<path>/coninsa.mplstyle")`.
