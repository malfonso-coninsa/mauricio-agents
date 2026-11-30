# From Django/DRF to Next.js + Prisma

## 1. Project anatomy
| Django project | Next.js project (Coninsa standard) |
|---|---|
| `manage.py` | `package.json` (`scripts`) |
| `config/settings.py` | `next.config.ts` + `tsconfig.json` + `.env.local` + `lib/env.ts` |
| `config/urls.py` | the folder tree under `app/` |
| `<app>/models.py` | `prisma/schema.prisma` (one file for the whole project) |
| `<app>/migrations/` | `prisma/migrations/` |
| `<app>/views.py` + templates | `app/<route>/page.tsx` (Server Components) |
| `<app>/api/views.py` (DRF) | `app/api/<route>/route.ts` |
| `<app>/serializers.py` | `lib/validation/<feature>.ts` (Zod) |
| `<app>/services/` | `lib/<feature>/` |
| `<app>/permissions.py` | `lib/authz/` |
| `static/` | `public/` |
| `requirements.txt` / `Pipfile` | `package.json` + `package-lock.json` |
| `tests/` | `tests/` + `*.test.ts` |

> **Different:** Django splits by *apps*; Next.js splits by *routes* (UI) and by
> *feature folders in `lib/`* (logic). There is no `startapp`: you create folders.

## 2. "Where is manage.py?"
`package.json` has a `scripts` section; `npm run <name>` runs them:
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "test": "vitest run",
    "postinstall": "prisma generate"
  },
  "prisma": { "seed": "tsx prisma/seed.ts" }
}
```
| Django | Here |
|---|---|
| `python manage.py runserver` | `npm run dev` |
| `python manage.py makemigrations` + `migrate` | `npx prisma migrate dev --name add_customer` |
| `python manage.py migrate` (production) | `npx prisma migrate deploy` (run by the pipeline) |
| `python manage.py loaddata` | `npx prisma db seed` |
| `python manage.py flush` + `migrate` | `npx prisma migrate reset` (local only!) |
| `python manage.py shell` | `npx tsx scripts/try.ts` or `npx prisma studio` to browse data |
| custom management command | `scripts/<name>.ts` run with `npx tsx scripts/<name>.ts` |
| `pip install x` | `npm install x` (only if approved by the standard / TPI) |
| `pytest` | `npm test` / `npx vitest run` |
| `python manage.py check --deploy` | `npx tsc --noEmit && npm run lint && npm run build && npm audit --omit=dev` |

> **Different:** `npx` runs a command-line tool from `node_modules` (like running a
> binary from your virtualenv's `bin/`).

## 3. "Where is settings.py?"
It is split by purpose:
| settings.py had | Now |
|---|---|
| `INSTALLED_APPS`, middleware list | Nothing to register: importing a module is enough; `middleware.ts` is one file |
| `DEBUG` | `process.env.NODE_ENV` (`development` with `npm run dev`, `production` after `next build`) |
| `SECRET_KEY` | `SESSION_SECRET` in `.env.local` / Key Vault |
| `DATABASES` | `DATABASE_URL` + `schema.prisma` |
| `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS` | Platform (Azure) + Next.js Server Action origin checks |
| `LOGGING` | `lib/logger.ts` |
| `os.getenv(...)` scattered | One `lib/env.ts` that validates all variables with Zod at startup |

```ts filename="lib/env.ts" title="the settings.py of the project"
import "server-only";
import { z } from "zod";

/** All server settings, validated once. Fails fast at startup if one is missing. */
export const env = z
  .object({
    DATABASE_URL: z.string().url(),
    SESSION_SECRET: z.string().min(32),
    ENTRA_TENANT_ID: z.string().uuid(),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  })
  .parse(process.env);
```
> **Bridge:** like `django-environ` reading `.env` into settings.
> **Different:** variables that start with `NEXT_PUBLIC_` are copied into the browser
> bundle. Everything else stays on the server.

## 4. Connecting to PostgreSQL, step by step
| Step | Django | Next.js + Prisma |
|---|---|---|
| 1. Run Postgres | `docker compose up -d db` | same (image with PostGIS + pgvector) |
| 2. Credentials | `.env` → `DATABASES` | `.env.local` → `DATABASE_URL="postgresql://app:app_local@localhost:5432/app?schema=public"` |
| 3. Driver | `psycopg` | included in Prisma (`provider = "postgresql"`) |
| 4. Models | `models.py` | `schema.prisma` |
| 5. Migrations | `makemigrations` + `migrate` | `npx prisma migrate dev --name init` |
| 6. Use it | `Customer.objects…` | `import { prisma } from "@/lib/db/client"` |

```prisma filename="prisma/schema.prisma" title="models.py equivalent"
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["postgresqlExtensions"]
}

datasource db {
  provider   = "postgresql"
  url        = env("DATABASE_URL")
  extensions = [vector, postgis]
}

model SavedSearch {
  id         String   @id @default(cuid())
  ownerId    String
  query      String
  createdAt  DateTime @default(now())

  @@index([ownerId])
}
```
```ts filename="lib/db/client.ts" title="one PrismaClient for the whole app"
import "server-only";
import { PrismaClient } from "@prisma/client";

// In dev, Next.js reloads modules on every change; keeping the client on globalThis
// avoids opening a new pool of connections each time.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```
> **Bridge:** `prisma migrate dev` creates a SQL file in `prisma/migrations/` and applies
> it; the table `_prisma_migrations` plays the role of `django_migrations`.
> **Different:** the migration is **plain SQL** you can read (Django's are Python).
> Review it in the PR like code.

## 5. ORM side by side
| Django ORM | Prisma Client |
|---|---|
| `Customer.objects.filter(segment="A").order_by("-created")[:10]` | `prisma.customer.findMany({ where: { segment: "A" }, orderBy: { created: "desc" }, take: 10 })` |
| `.get(pk=id)` | `findUnique({ where: { id } })` (returns `null`, doesn't raise) |
| `.create(**data)` | `create({ data })` |
| `.update()` | `update({ where, data })` / `updateMany` |
| `select_related` / `prefetch_related` | `include: { contracts: true }` |
| `.values("id", "name")` | `select: { id: true, name: true }` |
| `.count()` / `aggregate(Avg(...))` | `count()` / `aggregate({ _avg: { months: true } })` |
| `transaction.atomic()` | `prisma.$transaction(async (tx) => { ... })` |
| `cursor.execute(sql, params)` | ``prisma.$queryRaw`SELECT … WHERE id = ${id}` `` (tagged template = parametrized) |

## 6. Views, URLs and APIs
- URL `path("clientes/<str:id>/", views.detail)` → folder `app/clientes/[id]/page.tsx`.
  In Next.js 15, `params` is a Promise: `const { id } = await params;`.
- A Django view that renders a template → a **Server Component** that awaits data and
  returns JSX.
- A DRF `APIView` → a **route handler** exporting `GET`, `POST`… from `route.ts`.
- A Django form posted to a view → a **Server Action** (`"use server"`), validated with
  Zod (`safeParse` ≈ `serializer.is_valid()`; `error.flatten()` ≈ `serializer.errors`).

## 7. Auth and permissions
| Django/DRF | Here |
|---|---|
| `django.contrib.auth` users + passwords | No passwords: Entra ID (company accounts, SSO + MFA) |
| `allauth` Google OAuth (you did this in grit) | Same idea: OIDC with Entra ID via `openid-client` |
| Session middleware | Signed cookie (HMAC) read by `lib/auth/session.ts` |
| Groups | Entra groups/app roles → `admin`, `gestor`, `consulta` |
| `permission_classes = [IsAuthenticated, IsProSubscription]` | `authorize(session, "customers:export")` at the top of every handler/action |
| `@pytest.mark.parametrize` permission tests | route × role matrix with `it.each` |

## 8. Deploy
| Django | Here |
|---|---|
| `collectstatic` | `next build` (compiles and bundles everything) |
| gunicorn + nginx | `node server.js` from Next's `standalone` output, in a container |
| `.env` on the server | Key Vault → environment variables (Managed Identity) |
| `migrate` on deploy | `prisma migrate deploy` as a pipeline step |
| Celery worker / beat | Container Apps Jobs (outbox dispatcher, scheduled jobs) |
