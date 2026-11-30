# Consuming Coninsa APIs and the data warehouse

Sources: **CBR API** (Swagger), **Alianza** and **Cogi** APIs, **CBR Datamart**, and the
data area's **Azure SQL** warehouse. Access is requested through the service desk;
credentials arrive as environment variables. The browser never calls these directly:
keys stay on the server and CORS never becomes a problem.

## 1. One client module per source
```
lib/integrations/cbr/client.ts     # HTTP: base URL, headers, timeouts, retries
lib/integrations/cbr/schemas.ts    # Zod schemas of the responses (from Swagger)
lib/<feature>/service.ts           # business logic uses the client
```
Why: one place knows URLs and headers, tests mock one module, and a change in the
API touches one file.

```ts filename="lib/integrations/cbr/client.ts" title="typed client with timeout and response validation"
import "server-only";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { customerListSchema } from "./schemas";

export class CbrApiError extends Error {}

/**
 * Searches customers in the CBR API.
 *
 * @param documentIds - Identification numbers, as strings to keep leading zeros.
 * @returns Customers validated against the CBR schema.
 * @throws {CbrApiError} On a non-2xx answer or an unexpected response shape.
 */
export async function searchCustomers(documentIds: string[]) {
  const response = await fetch(`${process.env.CBR_API_URL}/customers/search`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.CBR_API_TOKEN}`, // or X-API-Key: ask the owner
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ documentIds }),
    signal: AbortSignal.timeout(10_000), // a hung API must not hang our request
    cache: "no-store",
  });
  if (!response.ok) {
    logger.warn("cbr.search.failed", { status: response.status }); // no payload: personal data
    throw new CbrApiError(`CBR ${response.status}`);
  }
  const parsed = customerListSchema.safeParse(await response.json());
  if (!parsed.success) throw new CbrApiError("Unexpected CBR response shape");
  return parsed.data;
}
```

## 2. Headers, and why
| Header | Purpose |
|---|---|
| `Authorization: Bearer <token>` or `X-API-Key` | Auth — ask the API owner which one |
| `Content-Type: application/json` | The body you send is JSON |
| `Accept: application/json` | You want JSON back |
| `Idempotency-Key: <uuid>` | Safe retries for POSTs that create things (if supported) |

Questions for the API owner before coding: auth type and expiry, base URL per
environment, rate limits and the 429 behavior, pagination style, date/number formats,
and the Swagger/OpenAPI file.

## 3. Failures
- Timeout / network error / 5xx → retry with backoff (1s, 2s, 4s), max 3.
- 429 → wait (`Retry-After` if present), then retry.
- 401/403 → don't retry: credentials wrong or expired; log and surface a clear error.
- Other 4xx → don't retry: our request is wrong.
- Always validate the response with Zod: an API that changes shape must fail loudly.

## 4. Azure SQL warehouse (read-only)
- Entra ID authentication, no SQL passwords: locally `az login`; in Azure, Managed
  Identity (`DefaultAzureCredential`).
- Driver `mssql` is outside the standard tables → ADR + TPI validation first.
- Parametrized queries only (`request.input("id", sql.VarChar, id)`), in one module
  `lib/integrations/warehouse/`. Select only the columns needed; aggregate in SQL when
  possible (the data area asked for efficient queries).

## 5. Tests — never call real services
```ts filename="tests/integrations/cbr.test.ts" title="mocking fetch"
import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { searchCustomers, CbrApiError } from "@/lib/integrations/cbr/client";

afterEach(() => vi.unstubAllGlobals());

it("should throw CbrApiError on a 500", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("boom", { status: 500 })));
  await expect(searchCustomers(["007"])).rejects.toBeInstanceOf(CbrApiError);
});
```
Also test: timeout, 429, empty list, missing fields, leading-zero ids.
