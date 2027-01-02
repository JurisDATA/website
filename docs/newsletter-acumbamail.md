# Newsletter signup → Acumbamail

The public Legal Wire newsletter forms post to the site's own server endpoint, which calls Acumbamail's `addSubscriber` API server-side with **double opt-in** enabled. No local subscriber database, EmDash collection/schema/seed change, or browser request to Acumbamail is involved.

## List configuration (JurisDATA Newsletter)

| Setting | Value |
| --- | --- |
| List name / public name | `JurisDATA Newsletter` |
| List ID | `1724702` |
| Merge field / merge tag | `email` (`*\|EMAIL\|*`) |
| Default sender | `hablemos@jurisdata.me` (must remain verified in Acumbamail) |
| List language | Spanish |
| Confirmation email | Enabled; default subject `Confirma tu alta en JurisDATA Newsletter` |
| Confirmation page | Acumbamail-hosted confirmation page enabled |

Open items for Acumbamail account/list settings (outside the website code): complete the list's legal footer (company, address, phone) if required before sending campaigns, review the confirmation page footer/privacy/branding, and confirm `hablemos@jurisdata.me` remains the intended sender. No campaigns are created or sent by the website integration.

## Environment variables

Server-read only. Never prefix secrets with `PUBLIC_` and never commit a token.

| Variable | Required | Secret | Default / notes |
| --- | --- | --- | --- |
| `ACUMBAMAIL_AUTH_TOKEN` | Yes | **Yes** | Acumbamail account API token from **My profile → API**. Place only in the server env (production: `/opt/jurisdata/.env`); never commit, log, or expose in HTML/client bundles. |
| `ACUMBAMAIL_LIST_ID` | No | No | Defaults to `1724702` (`JurisDATA Newsletter`). Must be digits; override only for tests/other lists. |
| `ACUMBAMAIL_API_BASE_URL` | No | No | Defaults to `https://acumbamail.com/api/1/`; override only for a test stub/mock. Must be a credential-free `http(s)` URL with no query/fragment (endpoint path is appended). |
| `LEGAL_WIRE_NEWSLETTER_URL` | No | No | Optional public signup page URL (alias `NEWSLETTER_SIGNUP_URL`). When set, the inline Legal Wire CTA also shows a link to that page. The on-site form works without it. |

Missing or invalid `ACUMBAMAIL_AUTH_TOKEN` / `ACUMBAMAIL_LIST_ID` / `ACUMBAMAIL_API_BASE_URL` fails closed: the endpoint returns a generic `503 service_unavailable` and never calls Acumbamail.

### Obtain / rotate the API token

1. In Acumbamail, open **My profile → API** and copy the account API token.
2. Add/update `ACUMBAMAIL_AUTH_TOKEN` in `/opt/jurisdata/.env` (permissions `600`), never in chat, git, or `PUBLIC_*`. `ACUMBAMAIL_LIST_ID=1724702` can also be set explicitly.
3. Check that the `emdash` service in `/opt/jurisdata/docker-compose.yml` lists both variables under `environment:`. Compose uses `.env` only to fill in that file, so a variable missing there never reaches the container:
   ```yaml
   - ACUMBAMAIL_AUTH_TOKEN=${ACUMBAMAIL_AUTH_TOKEN}
   - ACUMBAMAIL_LIST_ID=${ACUMBAMAIL_LIST_ID:-1724702}
   ```
   Validate with `docker compose config --quiet`; without `--quiet` it prints the secrets.
4. Recreate only the emdash container so it reads the new values: `cd /opt/jurisdata && docker compose up -d --no-build --force-recreate emdash`.
5. To rotate, repeat steps 1, 2 and 4; the old token can be regenerated from the Acumbamail API page. The site reads env vars at request time from the container environment.

## Endpoint contract

`POST /api/newsletter` (`src/pages/api/newsletter.ts` → `src/lib/newsletter/api.ts`). Accepts `POST` only (other methods return `405` with `Allow: POST`).

Request modes (body ≤ 4096 bytes):

1. **JSON (client JS):** `Content-Type: application/json`

```json
{
  "email": "reader@example.org",
  "consent": true,
  "company_website": ""
}
```

2. **Native form fallback (JavaScript disabled/script failure):** the form has `method="post" action="/api/newsletter"`, so it sends `Content-Type: application/x-www-form-urlencoded` with `email`, `consent=yes` only when checked, and `company_website`. This mode returns a small static HTML success/error page (same messages, `no-store`, strict CSP, back link to `/legal-wire`) instead of JSON. The form never uses GET, so subscriber email never appears in URLs/history.

- `email`: trimmed, structurally validated server-side (max 254 chars; local part max 64; dot-separated atoms only — no leading/trailing/consecutive dots).
- `consent`: must be explicit: JSON boolean `true`, or native form checkbox `consent=yes`; missing/false/truthy strings are rejected even if the client checks it.
- `company_website`: hidden honeypot field (visually hidden, `tabindex="-1"`, `aria-hidden`). If filled, the endpoint returns a generic accepted response without calling Acumbamail.

Guards:

- same-origin check when `Origin` is present;
- only `application/json` or `application/x-www-form-urlencoded` content types accepted;
- request size limit (declared `Content-Length` + streamed read limit of 4096 bytes);
- in-memory sliding-window rate limit: 5 requests / 10 minutes per client IP (`X-Real-IP` set by nginx first, then first `X-Forwarded-For` hop) and 200 requests / 10 minutes globally; returns `429` with `Retry-After`. State resets on process restart; no external store/dependency is added. The per-key bucket cache is bounded (`maxKeys`, validated positive safe integer, default 5000) and evicts least-recently-used keys while preserving active keys' remaining quota.

Acumbamail request (server-side only, `application/x-www-form-urlencoded`):

```text
POST https://acumbamail.com/api/1/addSubscriber/
auth_token=<ACUMBAMAIL_AUTH_TOKEN>
list_id=<ACUMBAMAIL_LIST_ID>
merge_fields[email]=<subscriber-email>
double_optin=1
update_subscriber=1
response_type=json
```

`update_subscriber=1` is chosen so re-submitting an existing address updates that subscriber record rather than failing; `double_optin=1` ensures Acumbamail sends the confirmation email and the subscriber is only active after confirmation. The website response is generic and non-enumerating in both cases (new or existing address).

### Responses

JSON-mode responses are `application/json; charset=utf-8`; no-JS form posts receive `text/html; charset=utf-8` with the same status semantics. All responses include `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`. Responses and logs never include the token, subscriber email, or upstream response body. Upstream response bodies are canceled on every status branch so Node's connection pool is released promptly.

| Website status | Body `error` | Meaning |
| --- | --- | --- |
| `200` | — (`{ ok: true, status: "accepted" }`) | Accepted for processing (Acumbamail `200`/`201` or honeypot). Double opt-in confirmation is required before the subscriber becomes active. |
| `400` | `invalid_email`, `consent_required`, `invalid_json`, `invalid_input`, `invalid_body` | Input validation failure; generic validation message only. |
| `403` | `forbidden` | Cross-origin request rejected. |
| `405` | `method_not_allowed` | Non-POST method. |
| `413` | `payload_too_large` | Body exceeds 4096 bytes. |
| `415` | `unsupported_media_type` | Missing/non-JSON content type. |
| `429` | `rate_limited` | Local rate limit or Acumbamail `429`; includes `Retry-After`. No blind retries. |
| `503` | `service_unavailable` | Missing/invalid config, Acumbamail `401`/`5xx`, timeout (8s server timeout), or network failure. Safe log event + upstream status/reason only. |

## Public UX and consent

Both `/legal-wire` newsletter surfaces use `src/components/newsletter/NewsletterSignupForm.astro`:

- the inline CTA after the feed preview keeps the exact heading **“Get Legal Engineer in your inbox”** and placement;
- the scroll-triggered newsletter wall (native `<dialog>`, dimmed/blurred backdrop) uses the same form.

Form requirements:

- form posts with `method="post" action="/api/newsletter"`; `novalidate` is enabled only by JS (so native browser validation runs without JS and a safe HTML response page is shown), plus a `<noscript>` notice;
- visible `Correo electrónico` label and email input (`type="email"`, `autocomplete="email"`, `maxlength="254"`);
- unchecked-by-default required consent checkbox naming **JurisDATA Newsletter** and linking `/privacy` and `/terms` (new tabs), associated with the status/error region via `aria-describedby` and `aria-errormessage` when invalid;
- helper note explaining confirmation email/double opt-in;
- loading state (`aria-busy`, disabled controls, “Enviando…”), persistent `role="status"` success/error message (not color-only), generic retry message for errors; validation focus moves to invalid fields after controls are re-enabled;
- success copy: **“Revisa tu correo y confirma tu suscripción.”**;
- hidden honeypot field; browser sends only to same-origin `/api/newsletter`, never to Acumbamail.

Consent copy used (Spanish, matching the site default `lang="es"`; CTA heading remains the required English string):

> Acepto recibir **JurisDATA Newsletter** y he leído la Política de privacidad y los Términos.

The form remains reachable by keyboard with visible focus states, announced errors/success via `role="status"`/`aria-live="polite"`, and no subscriber counts, avatars, or social proof are shown. The wall is a client-side engagement prompt only; Legal Wire content and `/api/legal-wire` remain public.

## Testing and verification

- `npm test` includes `tests/newsletter-acumbamail.test.mjs`: config defaults/validation/missing env, email (including dot-placement) and explicit consent validation, rate limiter per-IP/global/window/partial-window/maxKeys validation/LRU active-key retention, mocked Acumbamail `200`/`201`/`400`/`401`/`429`/`500`/timeout/network failure with upstream body-cancel assertions, invalid input, honeypot, request guards (method/origin/content-type/size/JSON), JSON and no-JS urlencoded form fallback HTML responses, client-IP header precedence/missing-header fallback, rate-limited `429` with `Retry-After`, and assertions that responses/logs never leak token, email, or upstream body.
- Browser/local verification: form labels, unchecked consent, privacy/terms links, loading/success/error states, keyboard operation, 320px + desktop, light/dark contrast, no browser request to Acumbamail; build/diff/typecheck against the 60-error legacy baseline.
- **Real-signup verification** requires an owner-approved test address after `ACUMBAMAIL_AUTH_TOKEN` is set in the production/test env. After confirming the double opt-in email, remove/unsubscribe the test subscriber in the Acumbamail dashboard (**Lists → JurisDATA Newsletter → Subscribers**) and confirm list state returns to expected count. No test subscriber was added by this code change.
- Production deployment is separate and requires owner approval; follow `Skills/jurisdata-web/references/production.md` and never commit secrets to `main`.
