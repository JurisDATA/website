# JurisDATA repository agent guide

For any work on this website, read `Skills/jurisdata-web/SKILL.md` first. It contains the architecture, design-system rules, page/component/schema workflows, live-data landmines, safe production deployment procedure, verification baseline, and current production state.

For any task that adds, replaces, optimizes, or audits cover images in JurisDATA editorial content (any topic, collections with `featured_image`), read `Skills/imagenes-editoriales-jurisdata/SKILL.md` first. It contains the license requirement, image specs, selection method, EmDash MCP upload/publish flow, and verification checklist.

Also read the relevant design contract files before UI changes:
- `design/IMPLEMENTATION.md`
- `design/agent/ROUTE-MATRIX.md`
- `design/SITE-STRUCTURE.md`
- `design/brand/DESIGN.md` + `design/brand/tokens.json`
- `design/agent/CONTENT-MODEL.md`
- `design/agent/VERIFICATION.md`
- the page's `design/pages/<slug>/DESIGN.md` and its PNG in `design/miro/images/`

Hard rules:
- `main` is the single deploy branch and production source `/opt/jurisdata/emdash` mirrors `main`. Work on short-lived branches and merge into `main` before deploying; don't maintain separate production overlays.
- All production schema/content writes require explicit owner approval, a backup, and a disposable-copy rehearsal. Use additive schema changes only unless told otherwise; never touch nginx, DNS, WordPress, MariaDB, or secrets.
- Always sync production source from a clean `git archive main`, excluding `uploads/`, `data/`, and `.git/`; preserve `/opt/jurisdata/emdash/uploads` and the SQLite volume.
- Live content is authoritative; demo posts/products were not seeded. Preserve `/opt/jurisdata/emdash/uploads` and the SQLite volume.
- `seed/seed.json` is authoritative for fresh DBs; production configured locale is `en` even though the seed says `es`. Do not run the raw seed against production. Never hand-edit `emdash-env.d.ts`.
- Verify with `npm run build` + current typecheck baseline (60 errors in unrelated legacy files; not green), `git diff --check`, route/404/empty-state checks, images, accessibility/responsive checks, and live verification when deploying.
- Daily brief (`/daily-brief`) is private: do not expose it in nav/search; its rules live in `Skills/resumen-diario-noticias/SKILL.md` and `daily-brief/README.md` (both in `main`).
- Issue workflow: if the owner has not created an issue, create a proposed one with `.github/ISSUE_TEMPLATE/implementation-task.md`. New issues stay in the Website project Backlog until work starts; project automation moves an issue to In progress when a PR links it (update manually when work starts earlier), unless the owner directs otherwise.
- PR gate: implementation may start once the issue exists, but open a PR only after the owner reviews and approves the issue. Every PR must link the approved issue with `Closes #N`; CI and the PR template enforce it.
- PR review: read `Skills/judge/SKILL.md` for evidence-first review of a PR, branch or diff, and `Skills/revision-pr-jurisdata/SKILL.md` for repository PR gates before reviewing a pull request or responding to review feedback. Process gates also live in `AGENTS.md` and `.github/PULL_REQUEST_TEMPLATE.md`.
