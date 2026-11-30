# Azure-ready: what makes the app deployable

Agents never deploy; Operations does, through Azure DevOps. But the code must be ready,
and Mauricio is learning deploy, so explain each item when you touch it.

## How it runs in Azure (words first)
| Piece | What it is |
|---|---|
| **Azure Container Apps** | Runs our Docker image; scales to zero when idle |
| **Container Apps Jobs** | Scheduled/deferred work with the same image (e.g. outbox dispatcher) |
| **ACR** (Container Registry) | Where the built images are stored |
| **Key Vault** | Stores secrets; the app reads them as environment variables |
| **Managed Identity** | The app's own Azure identity: reaches Key Vault, Blob, SQL without stored keys |
| **PostgreSQL Flexible Server** | Managed PostgreSQL in production |
| **Log Analytics** | Where our JSON logs are queried |
| **Bicep** / **azure-pipelines.yml** | Infrastructure as code / build and deploy pipeline with approval |
| **Environments** | development, testing (staging coming), production — strictly separated |

## Checklist the code must satisfy
- [ ] All configuration from environment variables; `.env.example` lists every name.
- [ ] No secret in code, repo, image or logs.
- [ ] `/api/health/live` (process alive, no dependencies) and `/api/health/ready`
      (database answers) route handlers, both tested.
- [ ] Logs are JSON lines on stdout via `lib/logger.ts`, with `requestId`.
- [ ] `instrumentation.ts` logs startup and unhandled errors.
- [ ] Docker image based on `node:22-alpine` with `openssl` (Prisma needs it); Next.js
      `output: "standalone"` keeps the image small.
- [ ] Migrations are applied by the pipeline as a separate step, never at app startup
      and never by agents.
- [ ] Azure SDKs use `DefaultAzureCredential` (works with `az login` locally and Managed
      Identity in Azure).
- [ ] Verification commands pass (`coninsa-stack`), incl. `npm audit --omit=dev`.

## Local ≠ Azure
| Local | Azure |
|---|---|
| `.env.local` | Key Vault |
| Docker PostgreSQL | PostgreSQL Flexible Server |
| Files on disk for attachments | Blob Storage |
| `az login` | Managed Identity |
| Logs in the terminal | Log Analytics |
