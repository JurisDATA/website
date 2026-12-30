# Hetz1 CI deployment

`.github/workflows/ci-hetz1.yml` automates the safe production deploy runbook in
`Skills/jurisdata-web/references/production.md` for every push to `main`.

## Triggers and jobs

- `pull_request`: runs only the `verify` job (`npm ci`, website standards, tests, build, type errors) on a
  GitHub-hosted runner. The deploy job is skipped, and **no self-hosted runner is used
  anywhere in this repository**.
- `push` to `main`: runs `verify`, then the `deploy` job on a GitHub-hosted
  `ubuntu-latest` runner under the `production` environment.
- `workflow_dispatch`: manually runs `verify` and then `deploy` from `main`.

A workflow-level concurrency group serialises runs per ref without cancelling an
in-progress deployment; pull-request verification cancels superseded runs. All
third-party actions are pinned to full commit SHAs with version comments.

## Security model

Pull-request workflow code never runs on Hetz1: every job uses a GitHub-hosted runner.
The deploy job joins the tailnet for the duration of the job with an OAuth client, then
uses a dedicated SSH key as the non-root `jurisdata-deploy` account. Deploy credentials
must be stored as `production` environment secrets (not repository secrets), and the
`production` environment must restrict deployments to the `main` branch so pull-request
workflows cannot read them.

On Hetz1, the SSH account has no Docker group membership and no broad sudo access. Its
only sudo permission is the root-owned fixed wrapper `/usr/local/sbin/jurisdata-deploy`.
The wrapper validates a single 40-hex commit argument, fetches public `origin/main` over
HTTPS, refuses unless the requested SHA is the current `origin/main` tip, and runs that
commit's `scripts/deploy-hetz1.sh`. A compromised deploy key can therefore only trigger a
deployment of the current public `main` commit; it cannot run arbitrary root commands or
deploy an unmerged branch. Hetz1 also runs unrelated workloads, so avoid installing a
repository-level self-hosted runner or giving this account broader privileges.

## One-time setup

### Hetz1

1. Create a non-root system account for deployment (no docker group, no general sudo):

   ```bash
   useradd --create-home --shell /bin/bash jurisdata-deploy
   passwd -l jurisdata-deploy
   ```

2. Install the fixed wrapper as root-owned and executable:

   ```bash
   install -m 0755 -o root -g root scripts/hetz1-deploy-remote.sh /usr/local/sbin/jurisdata-deploy
   ```

3. Allow that account to run only the wrapper:

   ```bash
   printf '%s\n' 'jurisdata-deploy ALL=(root) NOPASSWD: /usr/local/sbin/jurisdata-deploy' \
     > /etc/sudoers.d/jurisdata-deploy
   chmod 0440 /etc/sudoers.d/jurisdata-deploy
   visudo -cf /etc/sudoers.d/jurisdata-deploy
   ```

4. Authorize the dedicated CI SSH public key for `jurisdata-deploy`
   (`~jurisdata-deploy/.ssh/authorized_keys`, mode `600`, owned by the account). Keep
   password authentication disabled. The private key is stored only as the GitHub
   `production` environment secret `HETZ1_SSH_PRIVATE_KEY`.

5. In Tailscale, allow `tag:github-actions` to reach Hetz1 on SSH port `22` only (no
   other ports or hosts), and make sure `hetz1` (or the configured
   `HETZ1_TAILSCALE_HOST`) resolves on the tailnet.

All hosts' SSH host keys should be pinned in `HETZ1_SSH_KNOWN_HOSTS` (for example
`ssh-keyscan -t ed25519 hetz1` from a trusted tailnet host). Do not use
`StrictHostKeyChecking=no`.

### Tailscale and GitHub

1. In the Tailscale admin console, create an OAuth client with the `auth_keys` scope,
   attach tag `tag:github-actions`, and define the matching `tagOwners`/ACL in the
   tailnet.
2. In GitHub, create the `production` environment with **Deployment branches and tags**
   restricted to `main` (custom branch policy `main`, no other branches/tags; required
   reviewers are optional). Store these environment secrets:
   - `TAILSCALE_OAUTH_CLIENT_ID`
   - `TAILSCALE_OAUTH_CLIENT_SECRET`
   - `HETZ1_SSH_PRIVATE_KEY`
   - `HETZ1_SSH_KNOWN_HOSTS`
3. Optionally set a repository or `production` environment variable
   `HETZ1_TAILSCALE_HOST` (defaults to `hetz1`). Keep repository-level Actions secrets
   empty; deploy credentials belong only in the `production` environment.

The deploy job also checks `github.ref == 'refs/heads/main'` and skips pull-request
events, but the security boundary is that no self-hosted runner exists, the production
environment is restricted to `main`, and the remote wrapper only deploys current
`origin/main`.

## What `scripts/deploy-hetz1.sh` does

1. Validates the checkout HEAD against `--commit`, exports that exact commit with
   `git archive`, and acquires `/var/lock/jurisdata-ci-deploy.lock`.
2. Computes a deterministic digest of runtime inputs (`Dockerfile`, manifests/config,
   `seed/`, `src/`, `daily-brief/`). If the running container is healthy and runtime
   inputs are unchanged, runs in **source-only mode** (syncs docs/scripts source without
   rebuilding or restarting). Otherwise a full deploy is required.
3. Full deploy preflight: prunes unused Docker build cache, requires at least 4608 MB
   free at `/opt/jurisdata`, and keeps only the previous two CI backups before creating
   the new one. Source-only requires 256 MB free; full cutover requires another 512 MB
   free immediately before stopping `emdash`.
4. Creates `/opt/jurisdata/backups/pre-ci-deploy-<timestamp>/` containing one
   `emdash-source-uploads.tgz` backup (source and uploads; excludes `.env*`), a consistent
   SQLite `VACUUM INTO` snapshot with `PRAGMA integrity_check` and collection counts
   (full deploy only), and the rollback image tag
   `jurisdata-emdash:pre-ci-deploy-<timestamp>` (full deploy only). The snapshot helper
   runs with `--user 0:0` so it can write to `/out` regardless of image runtime user.
5. Rsyncs the archived commit into `/opt/jurisdata/emdash` with `--delete`, preserving
   `uploads/`, `data/`, and `.env`/`.env.*`; chowns source to `501:50` excluding uploads
   and `.env*`.
6. Full deploy builds `jurisdata-emdash:latest` while the old container serves, stops
   only `emdash`, copies the raw data volume into the backup, then starts the new
   container with `docker compose up -d --no-build emdash`.
7. Verifies:
   - internal routes (`/`, main sections, `/legal-wire`, `/api/legal-wire`,
     `/skills/compliance`) return 200;
   - anonymous `/daily-brief`, dated daily brief, and `/api/daily-brief/flags` return
     404; `/_emdash/admin` returns 302;
   - `/api/legal-wire` returns the expected public JSON shape;
   - SQLite `PRAGMA integrity_check` is `ok`;
   - public `https://jurisdata.me` versions of key routes/daily-brief privacy checks
     behave the same (up to 3 attempts per route before failing on transient errors).
8. If any internal, public, or DB check fails after cutover, automatically restores the
   previous source from `emdash-source-uploads.tgz` (excluding uploads and `.env*`),
   retags the rollback image, restarts the old container, and checks internal HTTP 200.
   A source-only failure restores source only. The SQLite data volume is not
   automatically restored because a code deploy never writes CMS content/schema; the
   snapshot remains in the backup directory for manual recovery.
9. In its exit trap (success or failure after rollback), keeps the newest 3
   `pre-ci-deploy-*` backups and matching image tags, prunes older CI-created backups,
   and prunes unused Docker build cache after full-deploy attempts. Existing non-CI
   backups and other projects' images/volumes are never touched.

The script never runs `emdash seed`, schema migrations, content imports, or any write to
the SQLite volume, `.env`, nginx, DNS, WordPress, or MariaDB. Schema/content changes
still require the owner-approved manual procedure in the skill.

## Manual test / dry run

From a clean checkout on Hetz1 as root:

```bash
bash scripts/deploy-hetz1.sh --source /path/to/checkout \
  --commit "$(git -C /path/to/checkout rev-parse HEAD)" --dry-run
```

The dry run validates the source archive and prints the full rsync itemized diff without
touching production. To run a real deploy manually on Hetz1:

```bash
sudo /usr/local/sbin/jurisdata-deploy "$(git -C /path/to/main-checkout rev-parse HEAD)"
```

To roll back manually after a successful deploy, use the backup directory's
`rollback.txt` / `pre-ci-deploy-<timestamp>` image tag and follow the rollback steps in
the skill.

## Branch rules for `main`

`.github/rulesets/main.json` is the intended ruleset. GitHub does not read this file: an
admin applies it, and again after each edit.

```bash
gh api -X PUT repos/JurisDATA/website/rulesets/29993340 --input .github/rulesets/main.json
```

It requires `Test & build` and `Require linked issue`, one approval, resolved
conversations, and the owner's approval for files in `.github/CODEOWNERS`. Admins can
bypass it only from a pull request, where GitHub records it. GitHub does not let authors
approve their own PR, so the owner's PRs to owned files need that bypass until a second
code owner is added. It leaves out "Restrict
updates": with that rule on, every merge is an admin bypass and no other rule applies.
Without it, anyone with write access can merge a PR that meets the rules, which deploys it.
