# Security in Coninsa's Next.js standard

## 1. Sign-in with Entra ID (OIDC, Authorization Code + PKCE)
Words first:
- **OIDC** (OpenID Connect): the standard sign-in protocol on top of OAuth 2.0. Entra ID
  tells the app who the user is with a signed **ID token**.
- **PKCE**: a one-time secret pair that proves the browser that started the login is the
  one finishing it. Stops stolen authorization codes from being used.

Flow:
1. `/auth/login` → build the Entra URL with `state`, `nonce` and a PKCE challenge; keep
   the verifier/state in a short-lived signed cookie.
2. Entra authenticates (SSO + MFA) and redirects to `ENTRA_REDIRECT_URI`
   (must match the registration exactly).
3. `/auth/callback` → exchange the code (`openid-client`), validate the ID token, map the
   user's Entra groups/app roles to `admin | gestor | consulta`, create the session.

```ts filename="lib/auth/entra.ts" title="openid-client configuration"
import "server-only";
import * as client from "openid-client";

/**
 * Discovers Entra ID's OIDC configuration for this tenant.
 *
 * @returns The openid-client configuration used by login and callback.
 */
export async function getEntraConfig(): Promise<client.Configuration> {
  return client.discovery(
    new URL(`https://login.microsoftonline.com/${process.env.ENTRA_TENANT_ID}/v2.0`),
    process.env.ENTRA_CLIENT_ID!,
    process.env.ENTRA_CLIENT_SECRET!,
  );
}
```

## 2. Session: HMAC-signed cookie
- **HMAC**: a signature made with a secret key. If anyone changes the cookie, the
  signature no longer matches and the session is rejected.
- Cookie payload: user id, roles, expiry. Nothing sensitive (the browser can read it
  even if it can't change it).
- Attributes: `HttpOnly` (JS can't read it → XSS can't steal it), `Secure` (HTTPS only),
  `SameSite=Lax` (not sent on cross-site POSTs → CSRF protection), short `Max-Age`.
- Compare signatures with `crypto.timingSafeEqual`, never `===` (timing attacks).

## 3. Authorization (RBAC)
- Permissions are explicit: `customers:read`, `customers:export`, `admin:users`.
- Role → permissions map in `lib/authz/roles.ts`. `consulta` is read-only.
- **Deny by default**: no permission listed → 403.
- `middleware.ts` assigns a `requestId` and blocks unauthenticated access to protected
  routes, but **is not enough**: every route handler and Server Action checks again.
- The route × role matrix test covers every route with every role (allowed and denied).

## 4. Browser-side risks
- **XSS** (injected script): React escapes output by default. Never use
  `dangerouslySetInnerHTML` with user or AI content. Validate inputs with Zod.
- **CSP** (`Content-Security-Policy` header): restricts where scripts, styles and fonts
  can load from. Self-host Montserrat so no third-party font domain is needed.
- **CSRF**: Server Actions check the request origin; `SameSite` cookies help. Route
  handlers that change data accept only `POST/PUT/DELETE` with a session check.

## 5. Secrets
- From `process.env` only, read in `lib/` (server). `NEXT_PUBLIC_*` is embedded in the
  browser bundle: never a secret there.
- Locally `.env.local` (git-ignored). In Azure: Key Vault + Managed Identity.
- A secret that reached git is exposed: report it, rotate it. Deleting the commit is
  not enough.

## 6. Logs
`lib/logger.ts` writes JSON lines with `requestId` and masks sensitive fields
(email, ID number, phone, address, tokens) as `[REDACTED]`. Log events and ids, not
payloads.
