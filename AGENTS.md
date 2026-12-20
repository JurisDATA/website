# JurisDATA repository agent guide

For any work on this website, read `Skills/jurisdata-web/SKILL.md` first. It contains the architecture, design-system rules, page/component/schema workflows, live-data landmines, safe production deployment procedure, verification baseline, and current production state.

Also read the relevant design contract files before UI changes:
- `design/IMPLEMENTATION.md`
- `design/agent/ROUTE-MATRIX.md`
- `design/SITE-STRUCTURE.md`
- `design/brand/DESIGN.md` + `design/brand/tokens.json`
- `design/agent/CONTENT-MODEL.md`
- `design/agent/VERIFICATION.md`
- the page's `design/pages/<slug>/DESIGN.md` and its PNG in `design/miro/images/`

Hard rules:
- All production schema/content writes require explicit owner approval, a backup, and a disposable-copy rehearsal. Use additive schema changes only unless told otherwise; never touch nginx, DNS, WordPress, MariaDB, or secrets.
- Production source `/opt/jurisdata/emdash` is a composite that also contains `daily-brief/` and `Skills/` from `main`; do not lose those when deploying.
- Live content is authoritative; demo posts/products were not seeded. Preserve `/opt/jurisdata/emdash/uploads` and the SQLite volume.
- `seed/seed.json` is authoritative for fresh DBs; production configured locale is `en` even though the seed says `es`. Do not run the raw seed against production. Never hand-edit `emdash-env.d.ts`.
- Verify with `npm run build` + current typecheck baseline (60 errors in unrelated legacy files; not green), `git diff --check`, route/404/empty-state checks, images, accessibility/responsive checks, and live verification when deploying.
- Daily brief (`/daily-brief`) is private: do not expose it in nav/search; its rules live in `Skills/resumen-diario-noticias/SKILL.md` and `daily-brief/README.md` when present on `main`/production.
