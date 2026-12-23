# Daily brief (JurisDATA) — internal

Private daily news brief for the development team: **7 carousels** (ciberseguridad, regulación Colombia/Latinoamérica, IA, modelos nuevos, trucos de uso, Latinoamérica, Colombia) with items from the last 24 hours, in Spanish or English.

- **Page:** `https://jurisdata.me/daily-brief` (latest) and `https://jurisdata.me/daily-brief/YYYY-MM-DD` (archive). Only the 3 allowlisted developer users see it; everyone else gets a 404.
- **Access allowlist:** `src/lib/daily-brief-access.ts` (EmDash user IDs for `mainibet@gmail.com`, `carodrg@gmail.com`, `faramirezs@gmail.com`). To view it, log in at `https://jurisdata.me/_emdash/admin/` first in the same browser.
- **Skill:** [`Skills/resumen-diario-noticias/SKILL.md`](../Skills/resumen-diario-noticias/SKILL.md) — full instructions and rules for generating each daily brief.

## Folders (skill config)

| Config | Path | Contents |
|---|---|---|
| `SISTEMA` | `daily-brief/` | `template.html` (never rewritten by the build), `build.py`, `data-YYYY-MM-DD.json` |
| `ARCHIVO` | `daily-brief/archive/` | `YYYY-MM-DD Resumen Diario.html` + `.md` (or `YYYY-MM-DD Daily Briefing.*` for `--idioma en`) |
| `ARTEFACTO` | `https://jurisdata.me/daily-brief` | Private Astro route serving the latest artifact + dated archive |
| `HOY` | `Europe/Berlin` | Current date for the brief |

## Build today's brief

```bash
python3 daily-brief/build.py daily-brief/data-2026-12-19.json 2026-12-19 daily-brief/archive --idioma es
```

- Validates `idioma`, section sizes (max 5), titles (≤70 chars), body paragraphs (1–2, ≤400 chars), 3–5 tags, dates only for `HOY` or the previous day, unique URLs and the `where` field for `models`. Fails with a list of problems if any rule is broken.
- Writes the self-contained HTML (brand styles + carousel JS, no external JS) and Markdown into `daily-brief/archive/`.

## Publish

1. Commit the new `daily-brief/data-YYYY-MM-DD.json` and the generated files in `daily-brief/archive/`.
2. Rebuild and redeploy the site (Docker image or the chosen deploy path). `src/lib/daily-brief-artifacts.ts` bundles `daily-brief/archive/*.html` at build time; the runtime has no filesystem access to the repo.
3. Check anonymous access returns `404` and the allowlisted admin session returns `200`.

## Adding a new day

1. Collect the 7 sections (see skill) into `daily-brief/data-YYYY-MM-DD.json` with `"idioma": "es"` (or `"en"`).
2. Run `build.py` with that date and language.
3. Publish as above.

## Ticker and live feed source API

`src/lib/daily-brief-source.server.ts` exposes a typed, server-only interface for Astro frontmatter and server routes. It follows the site's SSR rule: no browser-side page-data fetching, and this interface does not add a public JSON endpoint.

- `getTicker(query)` returns headline metadata for the bar.
- `getFeed(query)` returns feed items plus `briefDate`, `language`, `generatedAt`, and `totalItems`.
- `listDates(query)` lists eligible archive dates.
- Every method returns `{ status: "ok", data }`, `{ status: "denied" }`, or `{ status: "not_found" }`. Consumers must handle all three states.
- `date`, `section`, and `limit` are optional query filters. Limits are positive integers capped at 100.

Import `dailyBriefSource` from `src/lib/daily-brief-source.server.ts` in Astro frontmatter or a server route, then handle the result before rendering:

```ts
const ticker = dailyBriefSource.getTicker({ audience: "public", limit: 10 });
const privateFeed = dailyBriefSource.getFeed({
	audience: "private",
	user: Astro.locals.user,
	limit: 50,
});
```

### Public approval

Public projections are default-include for Legal Wire: every item is available
using its approved headline metadata (title, dates, section, source name,
source URL, and language). Optional fields in the JSON let an author opt out or
add a public summary:

```json
{
  "visibility": "private",
  "publicSummary": "Optional summary explicitly approved for public display."
}
```

- Omit `visibility` (or set `visibility: "public"`) to include the item's headline metadata.
- Set `visibility: "private"` to exclude that item from public projections.
- `publicSummary` is opt-in; the source `body` is never reused as a public summary.
- Full `body`, `tags`, and `where` values are never included in public feed items.
- Public date lookups return `not_found` when all items on a date are explicitly private.
- `build.py` validates these optional metadata fields and renders the Legal Wire checkbox; the source API consumes them.

### Legal Wire selection checkboxes

The generated private `/daily-brief` page renders one checkbox per item
(“Usar en la barra Legal Wire” / “Use in the Legal Wire bar”):

- All items are checked by default. Unchecking saves an override and removes
  the item from the Legal Wire ticker/feed on its next refresh; re-checking
  restores it.
- Explicit `visibility: "private"` items render unchecked and disabled as a
  hard opt-out.
- The checkbox UI is rendered by `build.py` from `template.html`; rebuild the
  archive artifact with:
  `python3 daily-brief/build.py daily-brief/data-YYYY-MM-DD.json YYYY-MM-DD daily-brief/archive --idioma es`
- Toggles use the private allowlisted endpoint `/api/daily-brief/flags`
  (`GET ?date=YYYY-MM-DD`, `POST { date, itemId, enabled }`). Anonymous and
  non-allowlisted requests get the same plain 404 as `/daily-brief`.
- Overrides are stored in `<cwd>/data/legal-wire-flags.json` (production:
  `/app/data/legal-wire-flags.json` on the persistent data volume); no
  database or CMS schema change is required. Missing/corrupt files fall back to
  default-all.
- The Daily Brief HTML CSP includes `connect-src 'self'` for this private
  checkbox flow.

### Private projection

Use `audience: "private"` and pass `user: Astro.locals.user`. The server adapter applies the existing `canViewDailyBrief` allowlist and returns `denied` for everyone else. Private feed items include the full `body`, `tags`, and optional `where` values.

### Runtime, freshness, and tests

- The server adapter bundles `daily-brief/data-*.json` with `import.meta.glob`, matching the existing artifact pattern. Rebuild and redeploy after JSON changes; the production runtime does not read the repo filesystem.
- Never import `daily-brief-source.server.ts` from browser code because the bundle contains private source documents.
- Use `briefDate` and `generatedAt` to assess freshness. A Daily Brief is not real-time and must not be labeled `Live` merely because data exists.
- Run `npm run test:daily-brief`. The tests cover public and private projections, access denial, date selection, sorting, limits, unsafe URLs, and every real `daily-brief/data-*.json` document.

## Security notes

- Routes return the same plain `404 Not Found` for anonymous visitors, unknown dates and authenticated users outside the allowlist.
- Responses use `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow` and a strict CSP; the page is not linked from navigation, menus, sitemap or search.
- Do not put tokens, cookies or session data in this folder.
