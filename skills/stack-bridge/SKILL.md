---
name: stack-bridge
description: Mauricio's bridge from Django, DRF and Vue to Coninsa's stack (Next.js, React, Prisma, Zod, Entra ID, Azure) and to Azure data engineering — the concept map and the "Bridge / Different" teaching format. Use every time a new concept, command, file or tool of the stack appears in a plan, task, PR, review or explanation.
---

# Stack bridge: teach the new stack through the old one

Mauricio knows **Django, DRF, PostgreSQL, pytest, Docker and some Vue**. He is new to
Next.js, React, TypeScript strict, Prisma, Entra ID and Azure, and he will work at Coninsa
for the long term: he wants to become an expert in this stack and in Azure data
engineering. Every explanation is a small lesson.

## The format (use it every time a concept appears for the first time)
```markdown
> [!NOTE]
> **Bridge:** `npx prisma migrate dev` ≈ `python manage.py makemigrations` + `migrate`, in one step.
> **Different:** in development it can offer to reset your local database if the migration
> history diverged. Read the prompt before you say yes.
```
- **Bridge**: the closest thing he already knows, in one line.
- **Different**: where the analogy breaks. Always include it: a wrong analogy is worse
  than none.
- If there is no equivalent, say so ("No Django equivalent: …") and explain from zero.
- Show the two side by side when it helps (a Django snippet next to the new one).
- One concept per block. Prefer a tiny real example from the current diff.

## Where it goes
- In PRs: the "Learning notes" section uses this format.
- In chat (Mauro): when a plan or decision introduces a concept.
- In Inkdrop (Mauro): add a row to the living note **Stack bridge** (`inkdrop-journal`)
  whenever a concept appears for the first time; write a full lesson when it's big.

## Quick map (the details are in the references)
| You know (Django/DRF/Vue) | Coninsa stack |
|---|---|
| `django-admin startproject` | `npx create-next-app` (done once, in Phase 0) |
| `manage.py` commands | `package.json` scripts (`npm run dev/build/lint/test`) + CLIs (`npx prisma …`, `npx tsx scripts/…`) |
| `startapp` | No apps. A feature = a route folder in `app/` + `lib/<feature>/` + `components/` |
| `settings.py` | Split: `next.config.ts` (framework), `tsconfig.json` (language), `.env.local` (values), `lib/env.ts` (validated settings) |
| `pip` + `Pipfile.lock` + virtualenv | `npm` + `package-lock.json` + `node_modules/` |
| `runserver` | `npm run dev` |
| `models.py` | `prisma/schema.prisma` |
| `makemigrations` + `migrate` | `npx prisma migrate dev` (local) / `migrate deploy` (pipeline) |
| `DATABASES = {...}` | `DATABASE_URL` + `datasource db` in `schema.prisma` |
| QuerySet / ORM | Prisma Client (`prisma.customer.findMany(...)`) |
| `transaction.atomic` | `prisma.$transaction` |
| Django admin | No equivalent (Prisma Studio is a local data browser only) |
| `loaddata` / data command | `prisma/seed.ts` + `npx prisma db seed` |
| `urls.py` | Folders: `app/clientes/[id]/page.tsx` → `/clientes/123` |
| View + template | Server Component (`page.tsx`) |
| `base.html` + `{% block %}` | `layout.tsx` + `children` |
| DRF `APIView` | Route handler `app/api/.../route.ts` |
| DRF serializer | Zod schema |
| Django form POST + view | Server Action |
| DRF permission classes | `lib/authz` + route × role matrix |
| Django middleware | `middleware.ts` (one file) |
| Django auth + sessions | Entra ID (OIDC) + signed session cookie |
| `LOGGING` | `lib/logger.ts` |
| Celery task | Outbox row + Container Apps Job |
| pytest / parametrize / mock.patch | Vitest / `it.each` / `vi.mock` |
| gunicorn + nginx + collectstatic | `next build` → `node server.js` in a container |
| Vue SFC + scoped style | `.tsx` component + `.module.css` |
| `ref()` / `computed` / `onMounted` | `useState` / derived const / `useEffect` |
| `v-if` / `v-for` / `v-model` | `{cond && …}` / `.map()` with `key` / `value` + `onChange` |
| Props / emits / slots | Props / callback props (`onSaved`) / `children` |
| Pinia | Usually not needed: data comes from Server Components |
| vue-router | Folders in `app/` + `next/link` |
| axios service | Server-side `fetch` in `lib/`, Server Actions for mutations |

## References
- `references/django-to-next.md` — project anatomy, commands, settings, connecting to
  PostgreSQL step by step, ORM, views, auth, tests, deploy.
- `references/vue-to-react.md` — components, state, lists, forms, routing, styling.
- `references/azure-data.md` — Azure data engineering explained from what he knows
  (Data Factory, Databricks, Data Lake, Parquet, Azure SQL, Key Vault), and a roadmap.
