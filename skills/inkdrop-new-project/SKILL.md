---
name: inkdrop-new-project
description: Creates a new project's records in Inkdrop following Coninsa/_Equipo/00 Convención — the Coninsa/<project> notebook, its folders and its 00 notes with their headers. Use once, when Mauricio starts a new project (after "Sandbox or Azure?"), or when a project's Inkdrop structure is missing a folder or a 00 note.
---

# New project in Inkdrop

The structure and its rules are in [`Coninsa/_Equipo/00 Convención`](inkdrop://note/AUxEtVVQ);
read it first, it wins over this skill. Day-to-day writing is `inkdrop-journal`.
`Coninsa/perfilador` is the reference project.

## Before you start
- Ask Mauricio for the project name (lowercase, as the repo: `Coninsa/<project>`).
- `list-notebooks`: if `Coninsa/<project>` or any folder already exists, reuse it. Never create
  a duplicate, and never move, rename or delete existing notes.
- Never secrets or real personal data in any note.

## Checklist
1. Notebook `Coninsa/<project>` (`create-book` with `parentBookId` = the `Coninsa` book).
2. Its folders, in this order: `ADR`, `Boards`, `QA`, `Reuniones`, `Referencia`, `Archivo`.
3. The fixed notes, each with the header below and nothing else yet:

| Where | Title | Header (Spanish) |
|---|---|---|
| `<project>/` | `00 Índice` | What the project is in one line · link to the convention · "Empieza aquí" (01, Reuniones/00, ADR/00, 02, QA/00) · folders table (Carpeta, Qué hay, Quién la usa) · living vs immutable notes |
| `<project>/` | `01 Estado actual` | `**Actualizado:** <date> · Esta nota se reescribe, no se acumula.` · En una frase · Hecho · Bloquea · Sigue |
| `<project>/` | `02 Reglas de negocio` | `**Actualizado:** <date> · Nota viva.` · legend · Principios |
| `ADR/` | `00 Registro de decisiones` | `**Actualizado:** <date> · Nota viva. Una fila por decisión; la fila manda sobre el texto de la nota.` · Estado and Tipo legends · table `# · Decisión (una línea) · Tipo · Estado · Fecha · Relación · Nota` |
| `Boards/` | `00 Plan maestro` | Requirements, phases, overall status |
| `Boards/` | `01 Mapa de fases y tareas` | Phases → boards → tasks |
| `QA/` | `00 Entrega QA` | `**Actualizado:** <date> · Nota viva. Documento de entrega: resumen + enlaces. Para entregar se compila con el contenido de cada tema en orden (01 → 0N).` · counting rule · table `# · Tema · Casos · ✅ Pasan · ⏳ Pendientes · ⛔ Bloqueados · Bloqueado por · Nota` · Casos críticos · Lo que falta para entregar |
| `QA/` | `0N <tema>` | One per topic of the master plan, created when its first board is planned: `# QA evidence — <N> <topic>` · one line on scope · table `ID · Feature · Case (incl. edge cases) · Role · Steps / test · Expected · Result · Evidence` (`qa-docs` §3) |
| `Reuniones/` | `00 Preguntas abiertas y bloqueos` | `**Actualizado:** <date> · Nota viva.` · rule "cuando se responde: ✅ con fecha y la respuesta va a Reglas o a una ADR" · status legend `⏳ abierta · 📨 enviada · ✅ respondida (fecha)` · table `Código · Pregunta · A quién · Bloquea · Estado · Fuente` |

4. Legends, copied as they are used in `Coninsa/perfilador`:
   - Rules: `✅ vigente e implementada · 📐 decidida, sin implementar · ⏳ pendiente de validar (se dice quién) · 🧪 valor de prueba · 📚 referencia`.
   - Register status: `✅ vigente · 🟡 propuesta / pendiente de alguien (se dice quién) · ⛔ reemplazada · ❌ rechazada`.
   - Register type: `Arq · Negocio · Tooling · Datos`.
5. Return to Mauricio the `inkdrop://note/<id>` link of `00 Índice` and the list of folders
   created.
