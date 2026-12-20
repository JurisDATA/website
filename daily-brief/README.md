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

## Security notes

- Routes return the same plain `404 Not Found` for anonymous visitors, unknown dates and authenticated users outside the allowlist.
- Responses use `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow` and a strict CSP; the page is not linked from navigation, menus, sitemap or search.
- Do not put tokens, cookies or session data in this folder.
