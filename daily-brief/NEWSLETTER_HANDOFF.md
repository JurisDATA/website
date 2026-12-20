# Handoff — Daily brief 3-day window + weekly newsletter (2026-12-20)

Status: **code complete and tested locally; committed and pushed on branch
`feat/daily-brief-newsletter`; NOT deployed to production yet.**

- Branch: `feat/daily-brief-newsletter`
- Latest commit: `eabaca4` — `feat(newsletter): export Acumbamail-ready HTML to Nextcloud newsletter folder`
- Remote: `origin/feat/daily-brief-newsletter` is up to date.
- Production (`https://jurisdata.me`) still runs the previous image:
  `/daily-brief/newsletter` returns `404 Not Found` and `/about` still shows
  the old title. No server env vars or Nextcloud/LLM credentials were added.

## Production facts / deploy access

- Host: `hetz1` / `89.167.37.177` (Hetzner Cloud).
- SSH from this Mac currently fails: `hetz1` does not resolve locally and
  `89.167.37.177:22` times out (`nc` timed out). A Hetzner firewall and/or
  server firewall likely restricts port 22, or SSH uses another port.
- Production paths: source `/opt/jurisdata/emdash/` (keep `uploads/` and
  `data/`), env `/opt/jurisdata/.env`, compose `/opt/jurisdata/docker-compose.yml`
  (service `emdash`), store inside container `/app/data/newsletter/`.
- Local SSH public key offered to the user:
  `ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIEi3ckraMz5JWzDyC53kceC+L2BKPJJscyQOF7llisO+ rococo@Alicias-MacBook-Air.local`
- This Mac's outbound IP at handoff time: `104.28.225.96` (may change).
- Browser relay/Arc/Firefox: no attachable tabs; cannot use the user's Hetzner
  login directly. User must add the key or run deploy commands themselves.
- Deploy commands on the server:

```bash
cd /opt/jurisdata
docker tag jurisdata-emdash:latest jurisdata-emdash:pre-newsletter-$(date -u +%Y%m%d-%H%M%S)
# sync /opt/jurisdata/emdash from branch feat/daily-brief-newsletter; keep uploads/ and data/
docker compose build emdash && docker compose up -d emdash
```

## What is implemented

### 1. Daily brief 3-day window (`/daily-brief`)

- Serves today's brief or the newest artifact inside the rolling 3-day window
  (today, yesterday, day before; `Europe/Berlin`).
- `/daily-brief/YYYY-MM-DD` returns plain 404 outside the window or if the
  artifact is missing.
- Navigation: `Hoy` / `Ayer` / `Anteayer` + short dates, disabled `Sin resumen`
  slots for missing days, prev/next arrows, link to `/daily-brief/newsletter`.
- `daily-brief/build.py` prunes generated `.html`/`.md` older than 2 days from
  `daily-brief/archive/` (keeps `daily-brief/data-YYYY-MM-DD.json` for
  newsletter materials).
- Unauthorized users get plain `404 Not Found` on private pages; allowed users
  are the 3 in `src/lib/daily-brief-access.ts` (`mainibet@gmail.com`,
  `carodrg@gmail.com`, `faramirezs@gmail.com`).

### 2. Highlight capture (inside `/daily-brief`)

- Select text inside a news card → floating `Resaltar para boletín` button →
  `POST /api/newsletter/highlights`.
- Server validates the text and URL against the bundled brief JSON, enriches
  with title, date, source, section, URL and paragraph context; duplicates are
  deduplicated.
- Saved highlights are marked in the text; pending ones appear in a panel and
  can be deleted. Highlights already attached to a newsletter cannot be deleted
  (`409`).

### 3. Newsletter workflow (`/daily-brief/newsletter`)

- Reviewers only (default `mainibet@gmail.com`, `carodrg@gmail.com`) can
  generate, edit, regenerate, approve, export. Other allowed daily-brief users
  see read-only mode. Unauthorized users get 404 on pages; APIs return 401/403
  JSON in Spanish.
- One open draft at a time (`409 draft_exists`).
- Modes:
  - `create`: all pending highlights + full source news JSON → OpenAI-compatible
    LLM with the complete Spanish master prompt (`PROMPT_MAESTRO_PILDORAS` in
    `src/lib/newsletter/prompt.ts`).
  - `manual`: draft with `pildoras: []` for manual writing (works without LLM).
  - `regenerate`: regenerates píldoras for the open draft with AI.
- Reviewers can edit píldora title/body and the newsletter date before approval.
- Approval is a human action by a reviewer; drafts are never exposed via the
  approved API or Nextcloud HTML/TXT files.
- `POST /api/newsletter/cron` (Bearer `NEWSLETTER_CRON_SECRET`) creates a draft
  from pending highlights when there is no open draft; skips with
  `draft_exists` or `no_highlights`; never approves or sends. Crontab example
  is in `daily-brief/NEWSLETTER.md`.

### 4. Excel, JSON, Nextcloud and Acumbamail format

- Default Nextcloud folder is now **`newsletter`**
  (`DEFAULT_NEXTCLOUD_FOLDER = "newsletter"`; `NEXTCLOUD_FOLDER` can override).
  The folder is created automatically with WebDAV MKCOL.
- On every change (highlight, draft edit, approval, sent) exports are synced to
  local `<NEWSLETTER_STORE_DIR>/exports/` and to Nextcloud `newsletter/`:
  - `JurisDATA_boletines.xlsx`
  - `JurisDATA_boletines_aprobados.json`
  - `boletin_YYYY-MM-DD.html` — only approved/sent newsletters
  - `boletin_YYYY-MM-DD.txt` — plain text version, only approved/sent
- Excel sheets:
  - `Resaltados`: `Fecha resumen diario`, `Titular de la noticia`,
    `Fecha de la noticia`, `Texto resaltado`, `Fecha del boletín`, `Fuente`,
    `URL`, `Sección`, `Estado` (includes the 5 columns requested by the team).
  - `Boletines`: id, date, ISO week, status, counts, generatedBy, approvedBy,
    approvedAt, sentAt.
  - `Píldoras`: newsletter date, number, title, body, newsletter status.
- Acumbamail-ready HTML (`src/lib/newsletter/email.ts`):
  - Self-contained email, inline CSS, table layout, 600px, no JS/external
    assets, escaped text, Spanish date label.
  - Subject: `JurisDATA · Boletín semanal · <long date>`.
  - Campaign name: `JurisDATA · Boletín semanal · <YYYY-MM-DD>`.
  - Mapping for Acumbamail `createCampaign`: `name` → `name`,
    `subject` → `subject`, `content` → `content` (HTML); `text` is the plain
    version. `auth_token`, `from_name`, `from_email` and `lists` belong to the
    teammate's sending system.
- The approved JSON, `GET /api/newsletter/approved` and the approval webhook
  include `acumbamail: { name, subject, content, text }` on each newsletter.

### 5. API for the teammate's sending system

All under `/api/newsletter/`, JSON private responses, Spanish errors. Bearer
tokens in `Authorization` header, never in URLs.

- `GET /api/newsletter/approved` — latest approved/sent newsletter (Bearer
  `NEWSLETTER_API_TOKEN` or reviewer session).
- `GET /api/newsletter/approved?id=<id>` — specific approved/sent newsletter;
  404 for drafts.
- `POST /api/newsletter/sent` — `{ "id": "..." }`, marks approved newsletter as
  sent (Bearer token or reviewer session).
- `POST /api/newsletter/approve` — reviewer session; sends optional webhook
  (`NEWSLETTER_SEND_WEBHOOK_URL`, Bearer `NEWSLETTER_WEBHOOK_SECRET`).
- `POST /api/newsletter/generate`, `PATCH /api/newsletter/draft`,
  `POST /api/newsletter/cron`, `POST /api/newsletter/export` — internal/reviewer.
- `GET/POST/DELETE /api/newsletter/highlights` — daily-brief highlight CRUD.
- Full payloads, examples and webhook shape: `daily-brief/NEWSLETTER.md`.

### 6. Production compatibility merge

- `origin/fix/live-data-compat` (commits `84ee081`, `13affc9`) was merged into
  this branch as `61ace53`:
  - filters live products with empty title before rendering Home/Marketplace,
  - falls back to legacy `product_cat` taxonomy,
  - 404 for product details with empty titles,
  - adds `AGENTS.md` and `Skills/jurisdata-web/SKILL.md`.
- Conflict in `src/pages/index.astro` was resolved with `--ours` (branch
  version), so the production live-data filtering from that patch is not in
  `index.astro` on this branch — check before merging to main if it matters.
- User commits `be8367a` and `7136aa0` (brand surface/color fixes) are also on
  the branch.

## Key files

New/changed for this feature:

- `daily-brief/build.py`, `daily-brief/template.html`,
  `daily-brief/archive/2026-12-19 Resumen Diario.html` (3-day nav, pruning,
  highlight UI injection, mobile overflow fix)
- `src/lib/daily-brief-render.ts` (live 3-day nav + highlight UI injection)
- `src/lib/daily-brief-artifacts.ts`, `src/lib/daily-brief-access.ts`
- `src/pages/daily-brief/index.ts`, `src/pages/daily-brief/[date].ts`
- `src/pages/daily-brief/newsletter.astro` (review UI)
- `src/lib/newsletter/`:
  `access.ts`, `brief-data.ts`, `config.ts`, `dates.ts`, `email.ts`,
  `excel.ts`, `export.ts`, `generate.ts`, `llm.ts`, `materials.ts`,
  `nextcloud.ts`, `pildoras.ts`, `prompt.ts`, `store.ts`, `types.ts`,
  `webhook.ts`
- `src/pages/api/newsletter/`:
  `approve.ts`, `approved.ts`, `cron.ts`, `draft.ts`, `export.ts`,
  `generate.ts`, `highlights.ts`, `sent.ts`
- `daily-brief/NEWSLETTER.md` (full Spanish operator + API docs)
- `.env.example` (env template)
- `daily-brief/README.md`, `Skills/resumen-diario-noticias/SKILL.md` (brief docs)
- `package.json` / `package-lock.json` (`exceljs` dependency added)
- `data/` store is runtime-only (gitignored); in Docker it lives under
  `/app/data/newsletter/`.

## Environment variables (add to `/opt/jurisdata/.env`)

Required for full functionality:

| Variable | How to get / notes |
|---|---|
| `NEWSLETTER_LLM_API_KEY` | OpenAI → platform.openai.com → API keys → Create new secret key; or OpenRouter → Keys. If not OpenAI, also set `NEWSLETTER_LLM_API_URL` and `NEWSLETTER_LLM_MODEL`. Empty = AI disabled, manual drafts still work. |
| `NEXTCLOUD_URL` | The Nextcloud base URL used in Firefox, no trailing slash (e.g. `https://cloud.example.com`). |
| `NEXTCLOUD_USER` | Nextcloud username (avatar → Personal settings). |
| `NEXTCLOUD_APP_PASSWORD` | Nextcloud avatar → Settings → Security → Devices & sessions → Create new app password; copy immediately (not login password). |
| `EMDASH_SITE_URL` | Should already be `https://jurisdata.me`; confirm it exists (needed for the CSRF same-origin check behind nginx). |

Optional / recommended:

| Variable | Default / notes |
|---|---|
| `NEWSLETTER_STORE_DIR` | Recommended in Docker: `/app/data/newsletter` (volume). Local default `<cwd>/data/newsletter`. |
| `NEWSLETTER_REVIEWER_EMAILS` | Default `mainibet@gmail.com,carodrg@gmail.com`. |
| `NEWSLETTER_REVIEWER_IDS` | Optional explicit EmDash user IDs if reviewer emails are not in the daily-brief allowlist. |
| `NEXTCLOUD_FOLDER` | Default `newsletter`; leave empty or set `newsletter`. |
| `NEXTCLOUD_XLSX_FILENAME` | Default `JurisDATA_boletines.xlsx`. |
| `NEXTCLOUD_APPROVED_FILENAME` | Default `JurisDATA_boletines_aprobados.json`. |
| `NEWSLETTER_LLM_API_URL` | Default `https://api.openai.com/v1`. |
| `NEWSLETTER_LLM_MODEL` | Default `gpt-4o-mini`. |
| `NEWSLETTER_API_TOKEN` | Generate with `openssl rand -hex 32`; share with the sending-system teammate. Empty = only reviewer sessions can use approved/sent endpoints. |
| `NEWSLETTER_CRON_SECRET` | Generate with `openssl rand -hex 32`; required for `POST /api/newsletter/cron`. Empty = cron disabled (503). |
| `NEWSLETTER_SEND_WEBHOOK_URL` | Optional webhook called on approval; teammate provides. |
| `NEWSLETTER_WEBHOOK_SECRET` | Optional Bearer secret for the webhook. |

No secrets are stored in the repo. `.env.example` documents all variables.

## Verification already done

- `npm run build` — passed after the last edit (bundles brief data, archive,
  newsletter routes, `email.ts`).
- `npm run typecheck` — 60 errors, all pre-existing in the 2 baseline files
  `scripts/wp-to-emdash.js` and `src/utils/html-to-portable-text.ts`; no new
  errors in feature files (123 files checked).
- Throwaway integration tests (not committed; scripts deleted):
  - 73 assertions: highlight CRUD/validation/auth, roles, LLM generation with
    fake OpenAI server + full master prompt check, draft edit/approval,
    webhook, `/approved`, `/sent`, cron, Excel sheets/rows, Nextcloud WebDAV
    uploads, partial-config errors, local XLSX.
  - 37 assertions: Acumbamail/Nextcloud export — default folder `newsletter`,
    HTML/TXT only for approved/sent, HTML escaping/newlines/inline styles,
    `acumbamail` payload in JSON/API/webhook, 4 files uploaded
    (`xlsx`, `json`, `boletin_YYYY-MM-DD.html`, `.txt`), MKCOL folder creation,
    local copies, `NEXTCLOUD_FOLDER` override.
  - 33 assertions: 3-day window, 404 privacy, nav injection, idempotent render,
    script syntax check.
- Chromium browser checks with real EmDash sessions: highlight select/save/
  delete, manual draft create, edit/save, approve with confirm, viewer
  read-only, 320px overflow fix. No console errors. **Firefox not visually
  tested yet.**
- Production bundle smoke test (`node dist/server/entry.mjs`) passed for
  anonymous 404, authenticated pages, manual highlight → draft → approve →
  `/approved` flow.
- Same-origin check tested with `EMDASH_SITE_URL` public origin; cross-origin
  rejected.
- Live production check at handoff: `https://jurisdata.me/daily-brief/newsletter`
  → `404 Not Found`; `/about` still old title (`Acerca de JurisDATA`), so the
  new image is not deployed.

## Next steps tomorrow (ordered)

1. **Deploy** — get SSH access (user adds pubkey via Hetzner Console / existing
   SSH, allows TCP 22 from `104.28.225.96` or `0.0.0.0/0`, or runs the deploy
   commands). Sync branch `feat/daily-brief-newsletter` into
   `/opt/jurisdata/emdash/` preserving `uploads/` and `data/`; backup image;
   `docker compose build emdash && docker compose up -d emdash`.
2. **Add env vars** to `/opt/jurisdata/.env` (LLM key, Nextcloud URL/user/app
   password, API token, cron secret; confirm `EMDASH_SITE_URL`), then
   `docker compose up -d emdash`.
3. **Verify live in Firefox** after login as an allowlisted user:
   - `/daily-brief` shows the 3-day nav and today's/available brief;
   - `/daily-brief/newsletter` opens; highlight a news fragment → appears in
     pending; create manual draft; edit; approve;
   - Nextcloud `newsletter/` folder contains `JurisDATA_boletines.xlsx`,
     `JurisDATA_boletines_aprobados.json`, `boletin_YYYY-MM-DD.html`,
     `boletin_YYYY-MM-DD.txt`;
   - `GET /api/newsletter/approved` with `NEWSLETTER_API_TOKEN` returns
     `acumbamail`.
4. **Test real LLM + real Nextcloud** with the actual credentials (only fake
   servers were used locally). Confirm `NEWSLETTER_LLM_API_KEY` works and the
   WebDAV folder `newsletter` is created/uploaded.
5. **Confirm reviewers** (`mainibet@gmail.com`, `carodrg@gmail.com` default)
   and daily-brief allowlist; confirm `EMDASH_SITE_URL`.
6. **Handoff to sending-system teammate**: give `NEWSLETTER_API_TOKEN` and
   `daily-brief/NEWSLETTER.md`; they map `acumbamail` → Acumbamail
   `createCampaign` (`name`, `subject`, `content`) with their `auth_token`,
   `from_name`, `from_email`, `lists`, then call `POST /api/newsletter/sent`.
   Optional: configure `NEWSLETTER_SEND_WEBHOOK_URL` + secret.
7. **Optional cron**: add host crontab entry (Friday 16:00 Europe/Berlin) from
   `daily-brief/NEWSLETTER.md` with `NEWSLETTER_CRON_SECRET`.
8. **Brief data**: only `daily-brief/data-2026-12-19.json` exists now. On
   2026-12-20 the 3-day window is 20/19/18; generate new daily brief data with
   the `resumen-diario-noticias` skill so the window does not empty out
   (archive HTML older than 2 days is pruned by `build.py`; data JSON is kept).
9. **Firefox check**: verify selection, floating button, panel, delete, and
   editor in Firefox (Chromium only so far).
10. **Merge**: open PR / merge `feat/daily-brief-newsletter` to `main` when
    approved. Decide whether to keep this handoff file or remove before merge.

## Open questions / decisions

- LLM provider: OpenAI vs OpenRouter (affects `NEWSLETTER_LLM_API_URL` and
  model name).
- Real Nextcloud URL/user/app password; confirm the target folder should be
  `newsletter` (default) or a subpath like `JurisDATA/newsletter`.
- Whether to enable the Friday cron and/or the approval webhook now.
- Who is the teammate connecting the newsletter system, and their delivery
  details (Acumbamail `from_name`, `from_email`, `lists`).
- Whether the `index.astro` merge conflict resolution (`--ours`) is correct for
  production or if the `fix/live-data-compat` filtering must be re-applied
  before merging to `main`.
- Whether to keep `daily-brief/NEWSLETTER_HANDOFF.md` in the repo long term.

## Quick local commands

```bash
# Local dev (temporary store)
NEWSLETTER_STORE_DIR=/tmp/jd-nl-dev-store npm run dev -- --port 4321

# Checks
npm run build
npm run typecheck

# Production server deploy (after syncing branch tree)
cd /opt/jurisdata
docker tag jurisdata-emdash:latest jurisdata-emdash:pre-newsletter-$(date -u +%Y%m%d-%H%M%S)
docker compose build emdash && docker compose up -d emdash

# Teammate API checks
curl -fsS https://jurisdata.me/api/newsletter/approved -H "Authorization: Bearer $NEWSLETTER_API_TOKEN"
curl -fsS -X POST https://jurisdata.me/api/newsletter/sent -H "Authorization: Bearer $NEWSLETTER_API_TOKEN" -H "Content-Type: application/json" -d '{"id":"<newsletter-id>"}'
```
