# Production

Read before any deploy, production write, or incident. Merging to `main` deploys automatically; this file covers what the pipeline does not do. Pipeline details: [`docs/ci-deploy.md`](../../../docs/ci-deploy.md).

**Scope:** production is `root@hetz1` → `/opt/jurisdata`; frontend container `jurisdata-emdash-1` (compose service `emdash`) behind nginx. Do not touch nginx/mariadb/wordpress/DNS/secrets unless the user explicitly asks. Disk `/` is small (38 GB; 6.3 GB free after the deploy of 2 January 2027) and a full deploy needs 4608 MB free. If a deploy stops for lack of space, two cleanups are safe: `journalctl --vacuum-size=500M`, and removing `/root/.vscode-server/cli/servers` when nobody is connected with VS Code. System logs are capped at 500 MB in `/etc/systemd/journald.conf.d/size.conf`. Do not run `docker system prune` or `docker image prune -a`: they can delete rollback images. Avoid repeated full image builds; clean staging artifacts and untag unused test images when done. Do not delete other projects' images/volumes.

**CI code deploy:** `.github/workflows/ci-hetz1.yml` runs a GitHub-hosted deploy job on every push to `main` (setup and security model: `docs/ci-deploy.md`). The job joins Tailscale and SSHes as non-root `jurisdata-deploy` to the root-owned `/usr/local/sbin/jurisdata-deploy` wrapper, which accepts only a SHA equal to current public `origin/main` and runs `scripts/deploy-hetz1.sh`. No self-hosted runner is used. The script performs the code-only backup/sync/build/cutover/verification sequence below, skips rebuild/restart when runtime files are unchanged, preserves `uploads/`, data volume, and `.env*`, auto-rolls back post-cutover failures, and never applies seed/schema/content/migration writes—those remain on this manual runbook with explicit owner approval.

**Current state as of Dec 2026 deployment (verify with commands before relying on counts):**
- **One source of truth:** `main` contains the design implementation (`design/handoff`, PR #8), live-data compatibility (`84ee081a6f`), the private daily brief (`d7eaa59`, `8256baa`), and the repo skills/docs (`13affc9` plus follow-up docs). Merge commit `3d8a7e6` unified these on `main`; production source `/opt/jurisdata/emdash` is synchronized to `main` (preserving `uploads/`). Work on short-lived branches, merge into `main`, then deploy from `main`; do not recreate a separate production overlay.
- Image `jurisdata-emdash:latest` was tested against a production snapshot before rollout; runtime files in `main` were identical to that tested production source at unification (only docs/design files were added), so no image rebuild was needed then. Rebuild only when runtime source changes. Container `jurisdata-emdash-1` runs the image, data volume mounted at `/app/data`, uploads at `/app/uploads`.
- Live DB after schema + selective demo import: `ec_posts=243`, `ec_pages=42` (37 existing + 5 demo pages), `ec_products=35`, `ec_skills=8`, `ec_news=5`, `ec_cinema_reviews=4`, `ec_faqs=6`; uploads 355 files (one owner upload on Dec 20 14:00 predated the source sync; verify counts). Configured locale `en`; taxonomy defs present `en`: `category`, `tag`, `product_cat`, `product_tag`, `sector`, `skill_category`; `skill_category` 9 terms, `sector` 6 terms, live products use legacy `product_cat` (9 terms); `product_category` has 0 terms (so marketplace/detail fallback to `product_cat` is active). No design media uploaded (seed had no media refs). Settings updated to approved title/tagline/date/timezone (`America/Bogota`), menus primary/footer `en`, 6 widgets across sidebar/footer.
- Editors change the live menus in the admin, so read them before relying on any list. On 2026-12-29 the primary menu was Home, Intelligence, Noticias en vivo (`/legal-wire`), Marketplace, Guías, and the sitemap listed 33 product URLs.
- Latest pre-design backup: `/opt/jurisdata/backups/pre-design-20261219-190813` (DB snapshot, source+uploads tar, schema seed; old image tag `jurisdata-emdash:pre-design-20261219-190813`). Pre-demo-content backup: `/opt/jurisdata/backups/pre-demo-content-20261219-212434` (DB snapshot, stopped raw data volume, seed). Pre-main-sync source backup: `/opt/jurisdata/backups/pre-main-sync-20261220-174852` (source excluding uploads). Back up again before new changes.

### Safe deploy / migration runbook

1. **Backup first** (while running is fine for consistent DB snapshot; source/upload tar; after stopping copy raw volume):
   - `TS=$(date -u +%Y%m%d-%H%M%S); BK=/opt/jurisdata/backups/pre-<change>-$TS; mkdir -p "$BK"`
   - `docker tag jurisdata-emdash:latest "jurisdata-emdash:pre-<change>-$TS"`
   - `tar -czf "$BK/emdash-source-uploads.tgz" -C /opt/jurisdata emdash`
   - Consistent DB snapshot via `@libsql/client` (`VACUUM INTO '/out/data.db'`) using the app image's node_modules or a Node helper container; verify `PRAGMA integrity_check` and content counts.
   - After `cd /opt/jurisdata && docker compose stop emdash`, copy raw `/var/lib/docker/volumes/jurisdata_emdash_data/_data/.` into `$BK/data-volume/`.
2. **Prepare targeted seed** locally from `seed/seed.json`; validate first with `node /app/node_modules/emdash/dist/cli/index.mjs seed /seed.json --validate`. For schema-only additive migration:
   ```bash
   jq 'del(.content,.bylines,.menus,.settings,.widgetAreas,.redirects,.sections)
       | .defaultLocale = "en"
       | .taxonomies |= map(.terms = [])' seed/seed.json > /tmp/schema-update.json
   ```
   For selective content/config import, filter `.content`/`.taxonomies`/etc. to intended entries and set `.defaultLocale = "en"` + menu `.locale = "en"`; keep `collections`/`blockTypes` out if schema is already current. Applying a seed that contains `.menus` or `.widgetAreas` deletes and recreates those items whatever `--on-conflict` says, so leave them out unless replacing the live ones is the goal. Never run raw `seed/seed.json` over production: it contains demo posts/products and Spanish locale settings and can overwrite/duplicate.
3. **Stop only emdash**, apply seed with the tested image while mounted `/app/data` + uploads, then restart:
   ```bash
   cd /opt/jurisdata && docker compose stop emdash
   docker run --rm --memory=1024m --memory-swap=1536m \
     --env-file /opt/jurisdata/.env -e EMDASH_SITE_URL=https://jurisdata.me \
     -v /var/lib/docker/volumes/jurisdata_emdash_data/_data:/app/data \
     -v /opt/jurisdata/emdash/uploads:/app/uploads \
     -v "$BK/schema-update.json:/seed.json:ro" \
     jurisdata-emdash:latest \
     node /app/node_modules/emdash/dist/cli/index.mjs seed /seed.json \
     --database /app/data/data.db --no-content --on-conflict=update --skip-media
   ```
   (For content import omit `--no-content`; only omit `--skip-media` if verified media refs/uploads are intentional.) Rehearse on a copy first. inspect seed output counts and DB/upload counts.
4. **Source sync when code changes:** always export the merged `main` tree (never an unmerged feature branch or ad-hoc composite), and preserve `uploads/`:
   ```bash
   rm -rf /tmp/jurisdata-main && mkdir -p /tmp/jurisdata-main
   git archive main | tar -x -C /tmp/jurisdata-main
   rsync -rltzc --delete --exclude 'uploads/' --exclude 'data/' --exclude '.git/' \
     /tmp/jurisdata-main/ root@hetz1:/opt/jurisdata/emdash/
   ssh root@hetz1 'find /opt/jurisdata/emdash -path /opt/jurisdata/emdash/uploads -prune -o -exec chown 501:50 {} +'
   ```
   Build/test image (`docker compose build emdash` or reuse previously tested image by tagging it `jurisdata-emdash:latest`), then `docker compose up -d --no-build emdash`; wait for internal `http://127.0.0.1:4321/` 200. The public site is `https://jurisdata.me`.
5. **Verify live:** status 200 for the routes in `smoke_internal` (`scripts/deploy-hetz1.sh`); valid product detail 200 and blank-title product 404; valid post/hero image URL via optimizer 200 (`/_image?...`, webp) and direct media 200; `/daily-brief` and `/daily-brief/YYYY-MM-DD` anonymous 404; `/_emdash/admin` 302; container logs free of new errors/locale warnings; DB integrity `ok` and content/upload counts unchanged (unless intentional import).
6. **Rollback:** stop emdash; restore source tar (preserve current/newer uploads unless restoring them deliberately), restore `$BK/data-volume` or `$BK/data.db` (remove `-wal`/`-shm` when restoring a vacumed snapshot), tag `jurisdata-emdash:pre-<change>-$TS` as `latest`, `docker compose up -d --no-build emdash`.

### Live-data landmines (learned from production)

- **Blank product titles:** production has published products with blank title/content (22 of 35 at last check). Home/marketplace filter `product.title?.trim()`; `/products/[slug]` returns 404 for missing/blank-title records. Do not seed around this or delete rows casually.
- **Legacy product categories:** live products are classified with `product_cat` (legacy, 9 terms); design taxonomy `product_category` has zero terms. `/marketplace` and `/products/[slug]` fall back to `product_cat` when `product_category` terms/assignments are empty. **Do not seed `product_category` terms on live without also migrating product assignments**, or fallback will disable and categories/filters go empty. (If you later implement better fallback logic, preserve legacy category chips and filters.)
- **Locale mismatch:** configured locale is `en`; raw seed is `defaultLocale: "es"`. New content/taxonomies/menus must use locale `en` (or intentionally reconfigure i18n). Watch EmDash warning `Taxonomy rows use locales outside the configured locales (en)`.
- **Existing content is authoritative:** initial deploy was additive schema only; later demo content was selectively imported after explicit owner request. Do not overwrite 243 real posts or 35 live products with demo seed entries; don't delete current content. `pages` count includes 5 demo pages (`home` + 4 `guia-*`); 37 original pages preserved.
- **Daily brief privacy:** `/daily-brief` routes are part of `main`; anonymous/unauthorized returns plain 9-byte `Not Found` (404) with `private, no-store`, noindex and strict CSP; allowlist is in `src/lib/daily-brief-access.ts` (3 developer accounts). Never expose it in nav/search/sitemap; test anonymous 404 and logged-in allowlisted 200 where possible. New daily brief artifacts require rebuild/redeploy because `daily-brief/archive/*.html` are bundled by `import.meta.glob` at build time.
- **Typecheck baseline:** `npm run build` passes; `npm run typecheck` is **not green** — expected baseline at last patch: **60 errors, 0 warnings, 5 hints** (`scripts/wp-to-emdash.js` 41, `src/utils/html-to-portable-text.ts` 19). Do not claim green typecheck; compare errors in touched files and don't rewrite unrelated migration tooling. Design docs quote an older 64-error baseline; use the current measured baseline.
- **Verification environment:** public curl + DOM checks are reliable. Headless Chromium page screenshots sometimes stall with `renderer stopped drawing`; if that happens, verify rendered HTML with curl, EmDash queries, and browser DOM (`scrollWidth === innerWidth` at 320px, image `naturalWidth`, accordion/filter interactions) rather than claiming visual screenshots you did not get. Lazy-loaded images below the fold may show `naturalWidth=0` until scrolled; verify the actual image URL HTTP 200/webp instead.
- **Operations traps:** never run `docker compose down` (would touch other services); only `stop emdash`/`up -d emdash`. Preserve `/opt/jurisdata/emdash/uploads` when rsyncing source. `docker compose config --images` lists other service images; default app image is `jurisdata-emdash:latest`. Clean `/srv/...` staging directories and temp browser/tunnel artifacts after rehearsal; existing backups under `/opt/jurisdata/backups/` are intentional.
