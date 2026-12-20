# Daily brief (JurisDATA) — internal

Private daily news brief for the development team: **7 carousels** (ciberseguridad, regulación Colombia/Latinoamérica, IA, modelos nuevos, trucos de uso, Latinoamérica, Colombia) with items from the last 24 hours, in Spanish or English.

- **Page:** `https://jurisdata.me/daily-brief` serves the newest available brief inside the rolling 3-day window (today, yesterday and the day before, `Europe/Berlin`). `https://jurisdata.me/daily-brief/YYYY-MM-DD` serves a specific day only when it is inside that same window and has an artifact; otherwise both routes return the same plain 404. Only the 3 allowlisted developer users see it; everyone else gets a 404.
- **Navigation:** the served page replaces the artifact's archive nav with a live 3-day nav (`Hoy` / `Ayer` / `Anteayer` plus short date): links when the day has an artifact, a disabled `Sin resumen` slot when missing, `aria-current="page"` on the current day, previous/next arrows when a neighboring day in the window exists, and a `Boletín semanal` link to `/daily-brief/newsletter`.
- **Highlights:** allowlisted users can select text inside a news card and click the floating `Resaltar para boletín` button; the page posts `{ briefDate, url, highlightedText }` to `/api/newsletter/highlights` and shows an `aria-live` toast. On load it renders the `Resaltados de este resumen` panel from `GET /api/newsletter/highlights?briefDate=...` (source link, `En boletín` tag when already used, and `Eliminar` for pending ones) and marks matching text in cards with `<mark class="jd-hl">`.
- **Access allowlist:** `src/lib/daily-brief-access.ts` (EmDash user IDs for `mainibet@gmail.com`, `carodrg@gmail.com`, `faramirezs@gmail.com`). To view it, log in at `https://jurisdata.me/_emdash/admin/` first in the same browser. The same allowlist guards both the page and the highlight endpoints.
- **Skill:** [`Skills/resumen-diario-noticias/SKILL.md`](../Skills/resumen-diario-noticias/SKILL.md) — full instructions and rules for generating each daily brief.
- **Weekly newsletter workflow:** [`daily-brief/NEWSLETTER.md`](NEWSLETTER.md) — highlights → AI/manual píldoras → human review and approval → Excel/JSON in Nextcloud → sending-system API.

## Folders (skill config)

| Config | Path | Contents |
|---|---|---|
| `SISTEMA` | `daily-brief/` | `template.html` (never rewritten by the build), `build.py`, `data-YYYY-MM-DD.json` |
| `ARCHIVO` | `daily-brief/archive/` | `YYYY-MM-DD Resumen Diario.html` + `.md` (or `YYYY-MM-DD Daily Briefing.*` for `--idioma en`); generated files older than the 3-day window are pruned by the build |
| `ARTEFACTO` | `https://jurisdata.me/daily-brief` | Private Astro route serving the newest artifact in the 3-day window and dated pages for that window only |
| `HOY` | `Europe/Berlin` | Current date for the brief |

## Build today's brief

```bash
python3 daily-brief/build.py daily-brief/data-2026-12-19.json 2026-12-19 daily-brief/archive --idioma es
```

- Validates `idioma`, section sizes (max 5), titles (≤70 chars), body paragraphs (1–2, ≤400 chars), 3–5 tags, dates only for `HOY` or the previous day, unique URLs and the `where` field for `models`. Fails with a list of problems if any rule is broken.
- Writes the self-contained HTML (brand styles + carousel JS, no external JS) and Markdown into `daily-brief/archive/`.
- The generated HTML carries `data-brief-date="YYYY-MM-DD"` on `<body>` and a static 3-day nav (`Hoy` / `Ayer` / `Anteayer`, short dates, disabled `Sin resumen` slots, previous/next arrows when available, `Boletín semanal` link to `/daily-brief/newsletter`). At request time `src/lib/daily-brief-render.ts` rewrites the nav with the live rolling window and injects the highlight-capture CSS/JS (the carousel script is left untouched).
- After validation and rendering, deletes generated `.html`/`.md` files in the archive directory whose filename date is older than `HOY - 2 days` (prints each removed file). All `daily-brief/data-YYYY-MM-DD.json` files are kept because the weekly newsletter uses them.

## Publish

1. Commit the new `daily-brief/data-YYYY-MM-DD.json` and the generated files in `daily-brief/archive/`.
2. Rebuild and redeploy the site (Docker image or the chosen deploy path). `src/lib/daily-brief-artifacts.ts` bundles `daily-brief/archive/*.html` at build time; the runtime has no filesystem access to the repo. Only artifacts inside the rolling 3-day window are served; older archive files are pruned by `build.py`.
3. Check anonymous access returns `404` and the allowlisted admin session returns `200` (inside the 3-day window). Check that a date outside the window returns the same `404`, and that the nav shows `Hoy` / `Ayer` / `Anteayer` with `Sin resumen` for missing days plus the `Boletín semanal` link.
4. Highlight capture and the weekly newsletter UI live under the same private login; keep `daily-brief/data-YYYY-MM-DD.json` files even after their archive HTML is pruned.

## Adding a new day

1. Collect the 7 sections (see skill) into `daily-brief/data-YYYY-MM-DD.json` with `"idioma": "es"` (or `"en"`).
2. Run `build.py` with that date and language.
3. Publish as above.

## Security notes

- Routes return the same plain `404 Not Found` for anonymous visitors, unknown dates and authenticated users outside the allowlist.
- Responses use `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow` and a strict CSP (`connect-src 'self'` allows the highlight capture `fetch` calls; `form-action 'none'` stays); the page is not linked from navigation, menus, sitemap or search.
- Do not put tokens, cookies or session data in this folder.
