# Consuming external APIs (ERP, payments, OAuth providers)

Mauricio already knows how to POST JSON to a URL and read the response with DRF.
What this adds: **headers, authentication, failure handling, and testing**.

## 1. Put every external API behind one client class
```
<app>/clients/erp_client.py   # talks HTTP, knows URLs and headers
<app>/services/erp_sync.py    # business logic, uses the client
```
Why: the rest of the code never builds URLs or headers, tests mock one class, and when
the ERP changes you edit one file.

```python
import requests
from django.conf import settings


class ERPClientError(Exception):
    """Raised when the ERP answers with an error after all retries."""


class ERPClient:
    """
    Thin HTTP client for the company ERP.

    Notes:
        - One requests.Session is reused so TCP connections are pooled.
        - Every call has a timeout; without one, a hung ERP blocks the worker forever.
    """

    def __init__(self, base_url=None, api_key=None, timeout=(3.05, 30)):
        self.base_url = (base_url or settings.ERP_BASE_URL).rstrip("/")
        self.timeout = timeout  # (connect seconds, read seconds)
        self.session = requests.Session()
        self.session.headers.update(
            {
                "Authorization": f"Bearer {api_key or settings.ERP_API_KEY}",
                "Accept": "application/json",
                "Content-Type": "application/json",
                "User-Agent": "coninsa-profiler/0.1",
            }
        )

    def get_customers(self, document_ids):
        """
        Fetches customers by identification number.

        Args:
            document_ids (list[str]): Identification numbers, as strings to keep
                leading zeros.

        Returns:
            list[dict]: Raw customer records from the ERP.

        Raises:
            ERPClientError: On 4xx (except 429) or after retries on 5xx.
        """
        response = self.session.post(
            f"{self.base_url}/customers/search",
            json={"document_ids": document_ids},
            timeout=self.timeout,
        )
        if response.status_code >= 400:
            raise ERPClientError(f"ERP {response.status_code}: {response.text[:200]}")
        return response.json()["results"]
```

## 2. Which headers, and why
| Header | What it does |
|---|---|
| `Authorization: Bearer <token>` | Most common auth. The ERP gives you a token (or you get one via OAuth client-credentials). |
| `X-API-Key: <key>` | Alternative some APIs use instead of Bearer. **Ask the ERP team which one they expect.** |
| `Content-Type: application/json` | Tells the server the body you send is JSON. |
| `Accept: application/json` | Tells the server you want JSON back. |
| `Idempotency-Key: <uuid>` | For POSTs that create things (payments, orders): if you retry, the server does not create it twice. Only if the API supports it. |
| `User-Agent` | Identifies your app in their logs; helps when you ask them for support. |

Questions to ask the ERP team before writing code:
1. Auth type: API key, Bearer token, OAuth2 client credentials, or Basic? How does it expire?
2. Base URL for test (sandbox) and for production. IP allowlist needed?
3. Rate limits (requests per minute) and what they return when exceeded (429?).
4. Pagination style (page/size, offset/limit, cursor/next URL).
5. Date and number formats, timezone, encoding.
6. An example request and response (ideally an OpenAPI/Swagger file).

## 3. Failures you must handle
- **Timeout / connection error** → retry with exponential backoff (1s, 2s, 4s…).
- **429 Too Many Requests** → wait (`Retry-After` header if present) and retry.
- **5xx** → retry a few times, then fail loudly.
- **401/403** → do not retry; credentials are wrong or expired. Log and alert.
- **4xx other** → do not retry; your request is wrong.
In Celery: `@shared_task(autoretry_for=(requests.Timeout, requests.ConnectionError), retry_backoff=True, max_retries=5)`.

## 4. Pagination
Loop until there is no next page; never assume one page has everything.

## 5. Testing (never call the real API in tests)
```python
from unittest.mock import patch

@patch("erp.clients.erp_client.requests.Session.post")
def test_get_customers_raises_on_500(mock_post):
    mock_post.return_value.status_code = 500
    mock_post.return_value.text = "boom"
    with pytest.raises(ERPClientError):
        ERPClient(base_url="https://erp.test", api_key="x").get_customers(["123"])
```
Also test: empty results, missing fields, 429, timeout, leading-zero IDs.

## 6. Security
- Keys live in env vars (`ERP_API_KEY`), never in code, never in logs. Log only the
  status code and a short, safe part of the body.
- Always HTTPS. Never disable certificate verification (`verify=False`).
- Customer data (ID numbers, names) is personal data under Colombian law
  (Ley 1581 de 2012): store only what you need, do not log it, do not paste it into notes.

## 7. CORS does not apply here
CORS is a **browser** rule. When Django calls the ERP server-to-server, CORS does not
matter. It only matters when the Vue app (in the browser) calls an API on a different
origin. That's why the ERP should be called from the backend, not from Vue: the key stays
secret and CORS is not a problem.
