---
name: coninsa-stack
description: Coninsa's mandatory Web Application Development standard (v1.5) for apps hosted on Azure — approved libraries and versions, forbidden ones, repository structure, environment variables, AI rules and the verification commands. Use before choosing any package, folder, pattern or command in a Coninsa Next.js project.
---

# Coninsa Web Application Standard (v1.5)

This is the **law** for every Coninsa application. TPI validates the code against it
before deploy. When any other skill (design, animation, a library's docs) suggests
something that contradicts this file, this file wins. Say so in the PR.

## Core stack
| Layer | Technology | Version |
|---|---|---|
| Language | TypeScript, `strict: true` | ^5.6 |
| Framework | Next.js App Router | ^15.5.4 |
| UI | React + React DOM | ^19.1 |
| Styles | CSS Modules + CSS variables (Coninsa tokens) | — |
| ORM | Prisma (`@prisma/client` + CLI) | ^6.16.2 |
| Database | PostgreSQL + pgvector + PostGIS | — |
| Validation | Zod | ^3.25 |
| Server isolation | `server-only` | ^0.0.1 |
| Runtime | Node.js 22 LTS, npm | — |

PostGIS and pgvector types are declared as `Unsupported("geography(Point,4326)")` /
`Unsupported("vector(...)")` in Prisma. Spatial and vector queries use parametrized
`$queryRaw`, **all in one server module with its own tests**.

## Approved integrations
| Need | Use |
|---|---|
| Identity / SSO | Microsoft Entra ID via `openid-client` (OIDC, SSO + MFA) + HMAC-signed cookie session |
| AI | Google Gemini via `@google/genai` ^2.22.0 or REST |
| Email | Azure Communication Services Email (`@azure/communication-email` ^1.1.0) with the outbox pattern |
| Google Workspace | `googleapis` ^183.0.0 + `google-auth-library` ^11.1.0 (service account) |
| Attachments | Azure Blob Storage (`@azure/storage-blob` + `@azure/identity`); local disk allowed in development |
| Read / write Excel | `read-excel-file` ^9.3.10 / `write-excel-file` ^4.1.1 |
| PDF generation | `pdfkit` |
| Logs | `lib/logger.ts` (internal, no dependencies, JSON lines, masks personal data) |
| Health | `/api/health/live` and `/api/health/ready` |

## Quality tools
Vitest ^4.1 (route × role authorization matrix), `tsx` (seed and scripts), ESLint
`next/core-web-vitals` with `no-console`, `@types/node`, `@types/react`,
`@types/react-dom`, `@types/pdfkit`. `package.json` has `"postinstall": "prisma generate"`.

## Forbidden → use instead
| Forbidden | Use instead | Why |
|---|---|---|
| Tailwind or unapproved UI libraries | CSS Modules + tokens | Colors, type and spacing must come from Coninsa tokens |
| `xlsx` (SheetJS) | `read-excel-file` / `write-excel-file` | Unfixed vulnerabilities (prototype pollution, ReDoS) |
| `nodemailer`, Google SMTP | Azure Communication Services Email | Volume limits |
| `@google/generative-ai` | `@google/genai` or REST | Discontinued, no security fixes |
| Other AIs inside the app for corporate data | Gemini | Corporate policy |
| `pino`, `winston`, other loggers; `console.log` | `lib/logger.ts` | Same logger everywhere, masks personal data |
| Own logins (user + password) | Entra ID | Authentication is Entra ID only, SSO + MFA |
| Raw SQL without parameters | Prisma or parametrized `$queryRaw` | SQL injection |
| Credentials in code or repo | Environment variables | Secret safety |

> Building the app with Claude Code is fine: Coninsa provides Claude accounts as the app
> builder. The "Gemini only" rule is about AI **inside** the application processing
> corporate data.

## Dependency rule
Any package outside these tables is validated with TPI **before** it is added. A package
with high or critical advisories and no fix is never added. When an advisory appears in a
package the standard itself requires (for example Next or Zod) and the only fix leaves the
standard, it is an **accepted risk**: Mauro logs an ADR (advisory, real exposure, mitigation,
TPI notified), and Mauricio adds it to `coninsa.checks.json`:
`{"id": "GHSA-…", "package": "zod", "adr": "ADR-NNN", "review": "YYYY-MM-DD"}`. After the review
date the audit fails again, so the risk is looked at, not forgotten. Agents: stop and ask Mauro;
Mauro logs an ADR and Mauricio asks TPI. This includes dev dependencies (for example
`@testing-library/react`, `jsdom`) and animation libraries (GSAP).

## Repository structure (one repository per application)
```
<app>/
├── middleware.ts          # request id + route protection
├── instrumentation.ts     # startup and global errors
├── app/
│   ├── (auth)/            # Entra ID sign-in
│   └── api/               # route handlers, incl. health/live and health/ready
├── components/            # each component with its .module.css
├── lib/                   # SERVER ONLY: import "server-only"
│   ├── logger.ts
│   └── auth/ authz/ db/ outbox/ mail/ blob/ validation/
├── styles/tokens.css      # brand palette (layer 1) + roles (layer 2)
├── prisma/                # schema.prisma, migrations, seed.ts
├── tests/                 # route × role matrix (Vitest)
├── public/                # logo, isotype, Montserrat font files
├── docs/                  # documentation and change log
├── .env.example           # variable names, no values
├── README.md
└── package.json
```
Cross-cutting rule: nothing in `lib/` reaches the browser — no secrets, no data access,
no authorization logic in client code.

## Environment variables
`.env.local` holds real values locally and is git-ignored. `.env.example` lists every
name with empty or sample values and **is** committed. In Azure, values come from Key
Vault (with Managed Identity). Typical names:
```
DATABASE_URL=
SESSION_SECRET=
ENTRA_TENANT_ID=
ENTRA_CLIENT_ID=
ENTRA_CLIENT_SECRET=
ENTRA_REDIRECT_URI=http://localhost:3000/auth/callback
GEMINI_API_KEY=
APP_NAME=
LOG_LEVEL=info
LOG_HASH_SECRET=
```

## Identity and authorization
- Entra ID only. One app registration per solution (requested through TPI); the
  redirect URI must match the code exactly, including port and path.
- Session: cookie signed with HMAC (`SESSION_SECRET`), `HttpOnly`, `Secure`, `SameSite`.
- RBAC with base roles `admin` (required), `gestor` (recommended), `consulta` (required,
  read-only). **Deny by default**, least privilege, checked on the server in every route
  and action.

## The three AI conditions (Gemini)
1. The model writes **about figures the code already calculated**; it never produces the
   figures. This keeps results auditable.
2. The model's answer is **validated with Zod** before it is stored or shown; treat it as
   untrusted external input.
3. **No personal data in prompts**, only aggregates.
Also handle `429` (quota exceeded) gracefully.

## Verification before every PR (and before delivery)
```bash
bash scripts/checks/verify.sh
```
It runs, in order: `tsc --noEmit`, `eslint . --max-warnings=0` (Next.js + team rules),
`node scripts/checks/run-all.mjs` (team checks, below), `vitest run`, `npm run build` and
`scripts/checks/check-audit.mjs` (no high/critical advisory in production dependencies,
except the ones accepted by ADR). Paste its last line in the PR: it is QA evidence.

It is enforced three times, all on our machines (no GitHub Actions):
- **After every edit** (Claude Code hook): ESLint and the per-file checks on that file.
- **Before an agent on its own branch says "done"** (Stop hook) **and before it runs
  `git push` or `gh pr create`** (push hook): `tsc`, ESLint and every check. The push hook
  is the one that always fires, however the turn started.
- **Before the merge**: Mauricio's `review-pr` checks that CodeRabbit reviewed the latest
  commit, runs `verify.sh` and refuses a branch that changes the rules. Only Mauricio
  merges: `gh pr merge` is blocked in agent sessions.
- `verify.sh` exports the project's `buildEnv` from `coninsa.checks.json` (for example
  `{"AUTH_ADAPTER": ""}`), so a developer's `.env.local` can't change the result.
- Telemetry is off in `verify.sh` and the hooks (`NEXT_TELEMETRY_DISABLED`,
  `CHECKPOINT_DISABLE`); telemetry endpoints are never allowed in the sandboxes.

## Enforced automatically (you don't need to remember these, the checks tell you)
| Rule | Enforced by |
|---|---|
| Packages only from this standard or approved by ADR | `check-deps` (`coninsa.checks.json` → `approvedDependencies`) |
| Forbidden imports (xlsx, nodemailer, pino…), `console`, `any`, `@ts-ignore` | ESLint |
| No `useEffect`/`useLayoutEffect`, no `setInterval` in UI | ESLint (exceptions only by ADR in `eslint.config.mjs`) |
| `components/` imports only types from `lib/validation/` | ESLint |
| No `$queryRawUnsafe` / `$executeRawUnsafe` (tests: only in `tests/helpers/db*.ts` or `tests/**/db-helper.ts`); no `.only` / `.skip` in tests | ESLint |
| `@ts-ignore` never; `@ts-expect-error` only in tests, with a description | ESLint + `check-comments` |
| `import "server-only"` first in `lib/`; TSDoc on `lib/` exports; no comments | `check-comments` |
| CSS Modules: no raw colors, no `transition: all`, reduced motion | `check-css` |
| Every page and route in the route × role matrix | `check-authz-matrix` |
| Existing migrations never edited | `check-migrations` |
| File ownership between Nana and Camilin; checks and rules are Mauricio's | `check-ownership` |
Lint and TypeScript directives in comments are ignored (`noInlineConfig`), so there is no
way to silence a rule from the code. An exception is a reviewed change to `eslint.config.mjs`
with its ADR, and it allows only what the ADR says (for effects: `allowEffects([...])`), never
a whole rule off. Ownership and migration checks see a change as soon as it is on disk, not
only after the commit.

## Local environment
Docker Desktop with WSL 2. PostgreSQL with pgvector + PostGIS in Docker (image built
from `postgis/postgis` + `postgresql-16-pgvector`), with a named volume so data persists.
`docker compose up -d` → `.env.local` from `.env.example` → `npm ci` →
`npx prisma migrate dev` → `npx prisma db seed` → `npm run dev` (http://localhost:3000).
