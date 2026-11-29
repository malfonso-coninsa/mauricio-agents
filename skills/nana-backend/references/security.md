# Security basics for Django + DRF + Vue

## CORS (Cross-Origin Resource Sharing)
- What: a browser rule. A page on `https://app.coninsa.co` can only read responses from
  `https://api.coninsa.co` if the API answers with headers allowing that origin.
- Configure with `django-cors-headers`:
  ```python
  CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS")  # exact origins, with scheme
  CORS_ALLOW_CREDENTIALS = True  # only if you send cookies
  ```
- Never `CORS_ALLOW_ALL_ORIGINS = True` in production.
- "Preflight": for JSON POSTs or custom headers, the browser first sends `OPTIONS`.
  If it fails, you see a CORS error even though your view is fine.

## CSRF (Cross-Site Request Forgery)
- What: another site tricks the browser into sending a request **with the user's
  cookies** to your API.
- Matters when auth is in cookies (sessions, or JWT in httpOnly cookies).
  With `Authorization: Bearer` headers, the browser does not attach them automatically,
  so CSRF risk is low — but then XSS risk on the token is higher (see below).
- `CSRF_TRUSTED_ORIGINS = ["https://app.coninsa.co"]` must list the frontend origin(s).

## Where to keep JWTs in the browser
| Option | Risk |
|---|---|
| `localStorage` | Any XSS (injected script) can read and steal the token. |
| httpOnly cookie | JS cannot read it, so XSS cannot steal it; you must handle CSRF. |
Recommended for production: refresh token in an httpOnly, `Secure`, `SameSite=Lax`
cookie; short-lived access token (5 minutes is good). In Mauricio's grit settings,
`JWT_AUTH_HTTPONLY = False  # False for development` — that line must be `True` in
production.

## Secrets
- From environment variables only. `.env` files are gitignored; provide `.env.example`
  with names and fake values.
- If a secret is committed, rotating it is mandatory; deleting the commit is not enough.

## DRF checklist
- `DEFAULT_PERMISSION_CLASSES = ["rest_framework.permissions.IsAuthenticated"]` as the
  safe default; open endpoints explicitly with `AllowAny`.
- Filter querysets by `request.user` for personal data (prevents IDOR).
- Throttling for login, signup, password reset and expensive endpoints.
- Serializers: list `fields` explicitly; never `fields = "__all__"` on models with
  sensitive columns.
- Webhooks (Paddle, ERP callbacks): verify the signature before trusting the body.

## OWASP Top 10, the parts that matter most here
Broken access control (IDOR), injection (raw SQL), auth failures (weak token handling),
security misconfiguration (DEBUG=True, open CORS), vulnerable dependencies
(`pipenv check`, `pnpm audit`).
