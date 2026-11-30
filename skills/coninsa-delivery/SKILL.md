---
name: coninsa-delivery
description: How a Coninsa Azure application goes from local code to production — QA evidence, technical documentation, TPI and Cybersecurity review, the RFC for the Change Committee, data sources and service-desk requests, and Ley 1581 rules. Use when planning a project, closing a board, preparing a delivery, or when a task needs data, credentials or infrastructure.
---

# Coninsa delivery process

## Question zero: Sandbox or Azure Container Apps?
Mauro asks this **before anything else** in a new project (Apps Script is out of scope:
Mauricio handles it himself). The answer changes the stack, the repo and the deploy.

| | **Sandbox** (`<app>.sandboxconinsa.co`) | **Azure Container Apps** |
|---|---|---|
| Purpose | Experiments and internal improvements | Robust internal or customer-facing apps |
| Data | Invented only, self-contained in the app | Real data under Ley 1581 controls |
| Secrets / connections | None: no DB, no APIs, no Entra, no Gemini key | Entra ID, PostgreSQL, CBR/warehouse, Gemini, Key Vault |
| Access | Anyone with the link (public) | Corporate sign-in (Entra ID, SSO + MFA) |
| Repo | Org `SandboxConinsa`, name `sandbox-<area>-<app>` | Repo per app (per TPI instructions) |
| Deploy | Automatic on push to `main` (~5 min) after a one-time service-desk request | Operations via Azure DevOps after QA evidence, TPI + Cybersecurity review and RFC |
| Commit identity | `infraestructura@coninsa.co` (otherwise the deploy is blocked) | Your normal identity |
| Stack | Next.js + TS + CSS Modules + tokens, **static parts only** (no `lib/db`, no auth, no secrets) | Full standard (`coninsa-stack`) |

Sandbox projects keep the standard's code style so they can be promoted later: a Sandbox
app becomes official only through the Change Committee, and TI redeploys it on Azure.
If the idea needs real data, real users or any connection, it is **Azure**, not Sandbox.

Record the answer in the project's CLAUDE.md (`Target: sandbox | azure`).

## The road to production (Azure target)
```mermaid
graph LR
    A[Local dev + TDD] --> B[QA evidence + docs]
    B --> C[TPI technical review]
    C --> D[Cybersecurity review]
    D --> E[RFC to Change Committee]
    E --> F[Operations deploys via Azure DevOps]
```
1. **Local development.** Everything runs on Mauricio's machine (Docker, WSL 2). No
   secrets are needed to review the code; real values live only in `.env.local`.
2. **QA evidence** (Mauricio delivers it). Functional test cases, edge cases and their
   results — built continuously from the TDD tests (see below).
3. **TPI review** of the code against `coninsa-stack`.
4. **Cybersecurity review.**
5. **RFC** to the Change Committee (sent the **last business Friday of each month**).
6. **Operations** deploys to Azure with Azure DevOps. A staging environment is planned.

## QA evidence — built as we go, never at the end
For each feature, Mauro keeps a **QA evidence** note in Inkdrop
(`Coninsa/04_Binnacle/<project>`, see `inkdrop-journal`) and fills it after every merged PR:

| ID | Feature | Case (incl. edge cases) | Role | Steps / test | Expected | Result | Evidence |
|---|---|---|---|---|---|---|---|
| QA-001 | Login | User without role tries `/admin` | consulta | `tests/authz.test.ts` | 403 | ✅ Pass | PR #4, vitest output |

- Every automated test maps to a row (the `tdd-edge-cases` table is the source).
- Manual functional checks (UI flows) get their own rows with a screenshot or short video.
- Add the verification summary (tsc, lint, vitest, build, audit) of the delivered version.
- At delivery, the notes are exported and attached to the QA document.

## Technical documentation (part of every delivery)
`README.md` + `docs/` in the repo, in English, no secrets, no Inkdrop links:
1. Purpose and users (non-technical paragraph)
2. Architecture (Mermaid diagram) and stack (link to the standard)
3. Installation and local run (the standard's step-by-step)
4. Usage per role (admin, gestor, consulta)
5. Data sources and how each is reached (no credentials)
6. Technical decisions (table linking ADRs in `docs/decisions/`)
7. The business processes the solution supports
8. Security and personal data (what is protected and how)
9. Change log (`docs/CHANGELOG.md`, from tags)

## RFC for the Change Committee
Mauro drafts it as an Inkdrop note at the end of the project, Mauricio sends it.
- Change classification
- Quantitative benefits (hours saved, cost, productivity) and qualitative ones (risk
  mitigation, customer experience)
- Risks and mitigations
- Affected processes and areas
- Unavailability window agreed with Operations
- Rollback plan
- Links: QA evidence, technical documentation, TPI/Cybersecurity approvals

## Data sources and requests
Available sources (documented by TPI): **CBR Datamart**, **CBR API** (Swagger docs),
**Alianza** and **Cogi** APIs, and the data warehouse in **Azure SQL** (owned by the data
area: Data Factory, Databricks, Storage). This team **consumes** data; it does not build
pipelines.
- Need a new table, API, database, Entra app registration or Gemini key? It is a
  **service-desk request** (mesa de servicios / GIA). Mauro writes the request text;
  Mauricio sends it. Never ask for or paste credentials in chat.
- Azure SQL from Node uses Entra ID authentication (locally `az login`; in Azure,
  Managed Identity). The `mssql` driver is outside the standard tables → ADR + TPI.

## Personal data (Ley 1581 de 2012)
Purpose, minimization, authorization, security:
- Read only the fields the feature needs. Prefer aggregates.
- Never in logs (the logger masks email, ID number, phone, address, tokens), tests,
  fixtures, Inkdrop notes, PR text or Gemini prompts.
- Test and demo data are invented.
