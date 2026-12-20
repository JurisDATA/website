# Hetz1 CI deployment

`.github/workflows/ci-hetz1.yml` automates the safe production deploy runbook in
`Skills/jurisdata-web/SKILL.md` for every push to `main`.

## Triggers

- `pull_request`: runs the `verify` job only (`npm ci`, `npm test`, `npm run build`) on a
  GitHub-hosted runner. Pull request code never runs on the Hetz1 self-hosted runner.
- `push` to `main`: runs `verify`, then the `deploy` job on Hetz1.
- `workflow_dispatch`: manually runs `verify` and then `deploy` from `main`.

A workflow-level concurrency group serialises runs per ref without cancelling an
in-progress deployment; pull-request verification cancels superseded runs.

## Self-hosted runner prerequisite

The deploy job requires a self-hosted GitHub Actions runner installed on Hetz1 with the
labels `self-hosted`, `linux`, `x64`, and the custom label `hetz1`. Hetz1 is reachable
over Tailscale rather than public SSH, so a runner on the host is the deployment path;
the workflow needs no repository SSH secrets.

Register the runner under **GitHub → JurisDATA/website → Settings → Actions → Runners →
New self-hosted runner** with `--labels self-hosted,linux,x64,hetz1`, and install it as a
systemd service. The deploy script must run as root (it writes `/opt/jurisdata`, Docker
volumes, and runs `docker compose`), so install the service for the root account on the
dedicated Hetz1 host. Keep the workflow triggers restricted to `main` pushes and manual
dispatches; do not add a `pull_request` trigger to the self-hosted deploy job.

## What `scripts/deploy-hetz1.sh` does

1. Validates the checkout HEAD (against `--commit`), exports that exact commit with
   `git archive`, and acquires `/var/lock/jurisdata-ci-deploy.lock`.
2. Backs up the running image as `jurisdata-emdash:pre-ci-deploy-<timestamp>`, tars
   `/opt/jurisdata/emdash`, and creates a consistent SQLite `VACUUM INTO` snapshot with
   `PRAGMA integrity_check` and collection counts in
   `/opt/jurisdata/backups/pre-ci-deploy-<timestamp>/`.
3. Rsyncs the archived commit into `/opt/jurisdata/emdash` with `--delete`, preserving
   `uploads/` and `data/`, and chowns source to `501:50`.
4. Rebuilds `jurisdata-emdash:latest` with `docker compose build emdash` while the old
   container stays up.
5. Stops only `emdash`, copies the raw data volume to the backup, starts the new
   container with `docker compose up -d --no-build emdash`, and verifies:
   - internal routes (`/`, main sections, `/legal-wire`, `/api/legal-wire`,
     `/skills/compliance`) return 200;
   - anonymous `/daily-brief`, dated daily brief, and `/api/daily-brief/flags` return
     404; `/_emdash/admin` returns 302;
   - `/api/legal-wire` returns the expected public JSON shape;
   - SQLite `PRAGMA integrity_check` is `ok`;
   - public `https://jurisdata.me` versions of the key routes/daily-brief privacy checks
     behave the same.
6. If internal health, smoke checks, or DB integrity fail after cutover, automatically
   restores the previous source and image tag and restarts the old container. Data is
   not restored automatically because the deploy never writes CMS content/schema.
7. Keeps the last 3 `pre-ci-deploy-*` backups and prunes older CI-created backup dirs and
   image tags. Existing non-CI backups are never touched.

The script never runs `emdash seed`, schema migrations, content imports, or any write to
the SQLite volume; schema/content changes still require the owner-approved manual
procedure in the skill. It also never modifies nginx, DNS, WordPress, MariaDB, or `.env`.

## Manual test / dry run

From a clean checkout on Hetz1 as root:

```bash
bash scripts/deploy-hetz1.sh --source /path/to/checkout --commit "$(git rev-parse HEAD)" --dry-run
```

The dry run validates the source archive and prints the rsync diff without touching
production. To roll back manually after a successful deploy, use the backup directory's
`rollback.txt` / `pre-ci-deploy-<timestamp>` image tag and follow the rollback steps in
the skill.
