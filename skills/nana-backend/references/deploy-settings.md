# Making settings.py production-ready

Agents never deploy. But they write settings that **can** be deployed safely, and explain
them, because deploy is Mauricio's weakest area.

## Start with Django's own check
`python manage.py check --deploy` lists what is unsafe. Run it with production-like env
vars and fix every warning (or explain why it does not apply).

## Lessons from Mauricio's grit settings
| Current line | Problem in production | Fix |
|---|---|---|
| `SECRET_KEY = os.getenv("DJANGO_SECRET_KEY", default=get_random_secret_key())` | If the env var is missing, each process/restart gets a different key: sessions, password-reset links and signed values break silently, and gunicorn workers disagree. | No default in production: fail at startup if missing. |
| `CSRF_TRUSTED_ORIGINS = ["http://localhost:5173"]` | Production frontend origin missing. | Read from env var list. |
| `"JWT_AUTH_HTTPONLY": False  # False for development` | Tokens readable by JS. | `True` in production. |
| `baseURL: "http://localhost:8000/api/v1"` (frontend) | Hardcoded. | `import.meta.env.VITE_API_URL`. |

## Pattern: one settings file driven by env vars
```python
def env_bool(name, default=False):
    """Reads a boolean environment variable ("true"/"false")."""
    return os.getenv(name, str(default)).lower() == "true"


def env_list(name, default=""):
    """Reads a comma-separated environment variable into a list."""
    return [v.strip() for v in os.getenv(name, default).split(",") if v.strip()]


DEBUG = env_bool("DJANGO_DEBUG")
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]  # KeyError at startup = good
ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS")
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS")
CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS")
```
(For a split `settings/base.py`, `local.py`, `production.py`, propose it as an ADR first.)

## Production-only security settings
```python
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")  # behind nginx/LB
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = 3600  # raise to 31536000 once HTTPS is confirmed stable
    SECURE_CONTENT_TYPE_NOSNIFF = True
```

## Static files and the server
- `STATIC_ROOT` + `collectstatic` in the Docker build; serve with WhiteNoise or nginx.
- Run with `gunicorn config.wsgi --workers 3` (rule of thumb: 2 × CPU + 1), never
  `runserver`.
- Migrations run as a separate step in the deploy (entrypoint or job), not by agents.

## Database and cache
- `DATABASES` from env; `CONN_MAX_AGE = 60` to reuse connections.
- Redis/Celery URLs from env; Celery worker and beat run as separate containers.

## Logging
Log to stdout (Docker collects it). Never log tokens, passwords or personal data.

## Frontend deploy, in short
- `pnpm build` produces static files in `dist/`. Serve them with nginx.
- SPA routing: nginx needs `try_files $uri $uri/ /index.html;` or deep links 404.
- `VITE_*` variables are baked in **at build time** and are public. API URL yes,
  secrets never.
- If frontend and API share a domain (`/` and `/api/`), CORS disappears entirely.

## Pre-deploy checklist (for Mauricio)
- [ ] `check --deploy` clean
- [ ] DEBUG false, SECRET_KEY from env, ALLOWED_HOSTS/CSRF/CORS set
- [ ] HTTPS, secure cookies, httpOnly refresh token
- [ ] Migrations planned, backup taken
- [ ] `.env.example` up to date
- [ ] `pipenv check` / `pnpm audit` reviewed
