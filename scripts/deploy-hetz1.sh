#!/usr/bin/env bash
# Deploy a committed main checkout of the JurisDATA site to hetz1.
#
# Intended to run from .github/workflows/ci-hetz1.yml on the self-hosted
# hetz1 runner. Keeps the production runbook safety rules:
#   - exports the exact commit with git archive (no working-tree files)
#   - backs up image, source, uploads and a consistent SQLite snapshot
#   - never applies EmDash schema/content migrations or seed data
#   - preserves /opt/jurisdata/emdash/uploads and the data volume
#   - rebuilds the image, recreates only the emdash service, verifies live
#     routes + DB integrity, and rolls back code/image automatically if
#     internal post-deploy verification fails
#   - never touches nginx, DNS, WordPress, MariaDB or secrets

set -Eeuo pipefail

ROOT_DIR="/opt/jurisdata"
APP_DIR="$ROOT_DIR/emdash"
DATA_VOLUME="/var/lib/docker/volumes/jurisdata_emdash_data/_data"
BACKUP_ROOT="$ROOT_DIR/backups"
CONTAINER="jurisdata-emdash-1"
APP_IMAGE="jurisdata-emdash:latest"
LOCK_FILE="/var/lock/jurisdata-ci-deploy.lock"
PUBLIC_URL="https://jurisdata.me"
INTERNAL_URL="http://127.0.0.1:4321"
KEEP_BACKUPS=3

SOURCE_DIR=""
EXPECTED_COMMIT=""
DRY_RUN=0
STAGE_DIR=""
BK=""
ROLLBACK_TAG=""
SNAPSHOT_SCRIPT=""
SOURCE_CHANGED=0
CUTOVER_STARTED=0
DEPLOY_OK=0
ROLLBACK_ATTEMPTED=0

usage() {
	cat <<'EOF'
Usage: scripts/deploy-hetz1.sh --source <checkout-dir> [--commit <sha>] [--dry-run]

  --source <dir>   Clean git checkout of JurisDATA/website (main)
  --commit <sha>   Require checkout HEAD to equal this commit
  --dry-run        Validate source and show the rsync plan without changing hetz1
EOF
}

log() {
	printf '[deploy-hetz1] %s\n' "$*"
}

die() {
	printf '[deploy-hetz1] ERROR: %s\n' "$*" >&2
	exit 1
}

restore_source() {
	[[ -f "$BK/emdash-source.tgz" ]] || return 1
	find "$APP_DIR" -mindepth 1 -maxdepth 1 ! -name uploads -exec rm -rf -- {} + || return 1
	tar -xzf "$BK/emdash-source.tgz" -C "$ROOT_DIR" || return 1
	find "$APP_DIR" -path "$APP_DIR/uploads" -prune -o -exec chown 501:50 -- {} + || return 1
}

rollback() {
	[[ "$ROLLBACK_ATTEMPTED" == 1 ]] && return 0
	ROLLBACK_ATTEMPTED=1

	if [[ "$CUTOVER_STARTED" == 1 && -n "$ROLLBACK_TAG" ]]; then
		log "Deploy failed after cutover; rolling back image and source from $BK"
		(cd "$ROOT_DIR" && docker compose stop emdash) || true
		restore_source || log "WARNING: source restore failed"
		docker tag "$ROLLBACK_TAG" "$APP_IMAGE" || true
		(cd "$ROOT_DIR" && docker compose up -d --no-build emdash) || true

		local i code
		for i in $(seq 1 30); do
			code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 "$INTERNAL_URL/" 2>/dev/null || true)"
			if [[ "$code" == "200" ]]; then
				log "Rollback restored $INTERNAL_URL/ (HTTP 200)"
				return 0
			fi
			sleep 1
		done
		log "WARNING: rollback container did not return HTTP 200; inspect $CONTAINER and backup $BK"
		return 1
	elif [[ "$SOURCE_CHANGED" == 1 ]]; then
		log "Deploy failed before cutover; restoring production source from $BK"
		restore_source || log "WARNING: source restore failed"
	fi
	return 0
}

cleanup() {
	local rc=$?
	trap - EXIT
	set +e

	if [[ -n "$SNAPSHOT_SCRIPT" && -f "$SNAPSHOT_SCRIPT" ]]; then
		rm -f "$SNAPSHOT_SCRIPT"
	fi
	if [[ -n "$STAGE_DIR" && -d "$STAGE_DIR" ]]; then
		rm -rf "$STAGE_DIR"
	fi
	if [[ "$rc" -ne 0 && "$DEPLOY_OK" != 1 ]]; then
		rollback
	fi
	exit "$rc"
}

wait_for_internal() {
	local i code
	for i in $(seq 1 60); do
		code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 5 "$INTERNAL_URL/" 2>/dev/null || true)"
		if [[ "$code" == "200" ]]; then
			log "Container ready after ${i}s"
			return 0
		fi
		sleep 1
	done
	return 1
}

smoke_internal() {
	local path code

	for path in / /posts /marketplace /monitoring /skills /cine /guides /faq /about /transparency /terms /privacy /legaton /fun /api-docs /legal-wire /api/legal-wire /skills/compliance; do
		code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$INTERNAL_URL$path" 2>/dev/null || true)"
		if [[ "$code" != "200" ]]; then
			log "Smoke failed: $INTERNAL_URL$path -> ${code:-no response}"
			return 1
		fi
	done

	for path in /daily-brief "/daily-brief/$(date -u +%F)" /api/daily-brief/flags; do
		code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$INTERNAL_URL$path" 2>/dev/null || true)"
		if [[ "$code" != "404" ]]; then
			log "Private route smoke failed: $INTERNAL_URL$path -> ${code:-no response} (expected 404)"
			return 1
		fi
	done

	code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 "$INTERNAL_URL/_emdash/admin" 2>/dev/null || true)"
	if [[ "$code" != "302" ]]; then
		log "Admin route smoke failed: $INTERNAL_URL/_emdash/admin -> ${code:-no response} (expected 302)"
		return 1
	fi

	if ! curl -fsS --max-time 15 "$INTERNAL_URL/api/legal-wire" |
		python3 -c 'import json, sys; data = json.load(sys.stdin); assert {"items", "lastSuccessfulAt", "lastAttemptFailed"} <= set(data)'; then
		log "Legal Wire API smoke failed"
		return 1
	fi

	local integrity
	integrity="$(docker exec "$CONTAINER" node -e 'import("@libsql/client").then(async ({createClient}) => { const c = createClient({ url: "file:/app/data/data.db" }); const r = await c.execute("PRAGMA integrity_check"); console.log(r.rows[0].integrity_check); })' 2>/dev/null || true)"
	if [[ "$integrity" != "ok" ]]; then
		log "Database integrity after deploy failed: ${integrity:-no output}"
		return 1
	fi
	return 0
}

smoke_public() {
	local path code
	for path in / /legal-wire /api/legal-wire /posts /marketplace; do
		code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$PUBLIC_URL$path" 2>/dev/null || true)"
		if [[ "$code" != "200" ]]; then
			log "Public smoke failed: $PUBLIC_URL$path -> ${code:-no response}"
			return 1
		fi
	done
	for path in /daily-brief "/daily-brief/$(date -u +%F)"; do
		code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$PUBLIC_URL$path" 2>/dev/null || true)"
		if [[ "$code" != "404" ]]; then
			log "Public private-route smoke failed: $PUBLIC_URL$path -> ${code:-no response} (expected 404)"
			return 1
		fi
	done
	return 0
}

prune_old_ci_backups() {
	local idx=0 dir label
	while IFS= read -r dir; do
		[[ -n "$dir" && -d "$dir" ]] || continue
		idx=$((idx + 1))
		if ((idx > KEEP_BACKUPS)); then
			label="${dir##*/pre-ci-deploy-}"
			log "Pruning old CI backup $dir"
			rm -rf -- "$dir"
			docker rmi "jurisdata-emdash:pre-ci-deploy-$label" >/dev/null 2>&1 || true
		fi
	done < <(ls -1dt "$BACKUP_ROOT"/pre-ci-deploy-* 2>/dev/null || true)
}

while [[ $# -gt 0 ]]; do
	case "$1" in
		--source)
			[[ $# -ge 2 ]] || die "--source requires a directory"
			SOURCE_DIR="$2"
			shift 2
			;;
		--commit)
			[[ $# -ge 2 ]] || die "--commit requires a commit sha"
			EXPECTED_COMMIT="$2"
			shift 2
			;;
		--dry-run)
			DRY_RUN=1
			shift
			;;
		-h | --help)
			usage
			exit 0
			;;
		*)
			usage >&2
			die "unknown argument: $1"
			;;
	esac
done

[[ -n "$SOURCE_DIR" ]] || {
	usage >&2
	die "--source is required"
}
SOURCE_DIR="$(cd "$SOURCE_DIR" && pwd)" || die "source directory not found"
[[ -f "$SOURCE_DIR/Dockerfile" && -f "$SOURCE_DIR/package.json" ]] || die "source does not look like a JurisDATA checkout: $SOURCE_DIR"
HEAD_SHA="$(git -C "$SOURCE_DIR" rev-parse HEAD)" || die "source is not a git checkout: $SOURCE_DIR"
if [[ -n "$EXPECTED_COMMIT" && "$HEAD_SHA" != "$EXPECTED_COMMIT" ]]; then
	die "checkout HEAD $HEAD_SHA does not match expected commit $EXPECTED_COMMIT"
fi
[[ "$(id -u)" == "0" ]] || die "must run as root on hetz1"

STAGE_DIR="$(mktemp -d /tmp/jurisdata-deploy-source.XXXXXX)"
trap cleanup EXIT
git -C "$SOURCE_DIR" archive "$HEAD_SHA" | tar -x -C "$STAGE_DIR"
[[ -f "$STAGE_DIR/Dockerfile" && -f "$STAGE_DIR/package.json" ]] || die "git archive did not produce a deployable tree"

if [[ "$DRY_RUN" == 1 ]]; then
	log "DRY RUN commit $HEAD_SHA -> $APP_DIR"
	rsync -rltzc --dry-run --itemize-changes --delete \
		--exclude '.git/' --exclude 'uploads/' --exclude 'data/' \
		--exclude 'node_modules/' --exclude 'dist/' --exclude '.astro/' \
		--exclude '.emdash/' --exclude '.env' --exclude '.env.*' \
		--exclude '*.db' --exclude '*.db-shm' --exclude '*.db-wal' \
		"$STAGE_DIR/" "$APP_DIR/" | sed -n '1,80p'
	exit 0
fi

[[ -d "$APP_DIR" && -f "$ROOT_DIR/docker-compose.yml" && -d "$BACKUP_ROOT" ]] || die "production layout missing under $ROOT_DIR"
[[ -d "$DATA_VOLUME" ]] || die "data volume missing: $DATA_VOLUME"
command -v docker >/dev/null 2>&1 || die "docker not found"
command -v rsync >/dev/null 2>&1 || die "rsync not found"
command -v curl >/dev/null 2>&1 || die "curl not found"
command -v flock >/dev/null 2>&1 || die "flock not found"
command -v python3 >/dev/null 2>&1 || die "python3 not found"
docker image inspect "$APP_IMAGE" >/dev/null 2>&1 || die "image $APP_IMAGE not found"

exec 9>"$LOCK_FILE"
flock -n 9 || die "another deploy is already running ($LOCK_FILE)"

OLD_CONTAINER_ID="$(docker inspect "$CONTAINER" --format '{{.Id}}' 2>/dev/null || true)"
OLD_IMAGE_ID="$(docker inspect "$CONTAINER" --format '{{.Image}}' 2>/dev/null || true)"
[[ -n "$OLD_CONTAINER_ID" && -n "$OLD_IMAGE_ID" ]] || die "existing container $CONTAINER not found; refusing to deploy without a rollback target"

TS="$(date -u +%Y%m%d-%H%M%S)"
BK="$BACKUP_ROOT/pre-ci-deploy-$TS"
ROLLBACK_TAG="jurisdata-emdash:pre-ci-deploy-$TS"
UPLOADS_COUNT="$(find "$APP_DIR/uploads" -type f 2>/dev/null | wc -l | tr -d '[:space:]')"

mkdir -p "$BK"
log "Backing up running image $OLD_IMAGE_ID as $ROLLBACK_TAG"
docker tag "$OLD_IMAGE_ID" "$ROLLBACK_TAG"

log "Backing up source and uploads to $BK"
tar -czf "$BK/emdash-source-uploads.tgz" -C "$ROOT_DIR" emdash
tar -czf "$BK/emdash-source.tgz" --exclude='emdash/uploads' --exclude='emdash/uploads/*' -C "$ROOT_DIR" emdash

log "Taking consistent SQLite snapshot"
SNAPSHOT_SCRIPT="$(mktemp /tmp/jurisdata-snapshot.XXXXXX.mjs)"
cat > "$SNAPSHOT_SCRIPT" <<'JS'
import { createClient } from "@libsql/client";
import { writeFileSync } from "node:fs";
const source = createClient({ url: "file:/app/data/data.db" });
await source.execute("VACUUM INTO '/out/data.db'");
const snapshot = createClient({ url: "file:/out/data.db" });
const integrity = await snapshot.execute("PRAGMA integrity_check");
const tables = ["ec_posts", "ec_pages", "ec_products", "ec_skills", "ec_news", "ec_cinema_reviews", "ec_faqs"];
const counts = {};
for (const table of tables) {
	const result = await snapshot.execute("select count(*) as n from " + table);
	counts[table] = Number(result.rows[0].n);
}
const payload = { integrity: integrity.rows[0], counts };
writeFileSync("/out/integrity-check.json", JSON.stringify(payload, null, 2) + "\n");
console.log(JSON.stringify(payload));
JS
docker run --rm --memory=1024m --memory-swap=1536m -w /app \
	-v "$DATA_VOLUME:/app/data" \
	-v "$BK:/out" \
	-v "$SNAPSHOT_SCRIPT:/app/snapshot.mjs:ro" \
	--entrypoint node "$ROLLBACK_TAG" /app/snapshot.mjs
rm -f "$SNAPSHOT_SCRIPT"
SNAPSHOT_SCRIPT=""
grep -Eq '"integrity_check": *"ok"' "$BK/integrity-check.json" || die "SQLite snapshot integrity check failed"

cat > "$BK/backup-info.json" <<JSON
{
  "timestamp": "$TS",
  "commit": "$HEAD_SHA",
  "backup_dir": "$BK",
  "rollback_image": "$ROLLBACK_TAG",
  "old_container_id": "$OLD_CONTAINER_ID",
  "old_image_id": "$OLD_IMAGE_ID",
  "uploads_count": $UPLOADS_COUNT
}
JSON
cat > "$BK/rollback.txt" <<TXT
timestamp=$TS
commit=$HEAD_SHA
backup_dir=$BK
rollback_image=$ROLLBACK_TAG
old_container_id=$OLD_CONTAINER_ID
old_image_id=$OLD_IMAGE_ID
uploads_count=$UPLOADS_COUNT
TXT

log "Syncing commit $HEAD_SHA into $APP_DIR (preserving uploads/ and data/)"
SOURCE_CHANGED=1
rsync -rltzc --delete \
	--exclude '.git/' --exclude 'uploads/' --exclude 'data/' \
	--exclude 'node_modules/' --exclude 'dist/' --exclude '.astro/' \
	--exclude '.emdash/' --exclude '.env' --exclude '.env.*' \
	--exclude '*.db' --exclude '*.db-shm' --exclude '*.db-wal' \
	"$STAGE_DIR/" "$APP_DIR/"
find "$APP_DIR" -path "$APP_DIR/uploads" -prune -o -exec chown 501:50 -- {} +

log "Building $APP_IMAGE"
(cd "$ROOT_DIR" && docker compose build emdash)

CUTOVER_STARTED=1
log "Stopping $CONTAINER for cutover"
(cd "$ROOT_DIR" && docker compose stop emdash)

mkdir -p "$BK/data-volume"
cp -a "$DATA_VOLUME/." "$BK/data-volume/"

log "Starting updated $CONTAINER"
(cd "$ROOT_DIR" && docker compose up -d --no-build emdash)
wait_for_internal || die "updated container did not return HTTP 200 on $INTERNAL_URL/"
smoke_internal || die "internal post-deploy smoke checks failed"

# Internal health, routes and DB integrity passed; future failures no longer
# auto-roll back so transient public networking issues cannot discard a good deploy.
DEPLOY_OK=1

smoke_public || die "public post-deploy smoke checks failed"

cat > "$BK/deploy-info.json" <<JSON
{
  "status": "deployed",
  "commit": "$HEAD_SHA",
  "deployed_at": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "container_id": "$(docker inspect "$CONTAINER" --format '{{.Id}}')",
  "image_id": "$(docker inspect "$CONTAINER" --format '{{.Image}}')",
  "uploads_count": $UPLOADS_COUNT
}
JSON
prune_old_ci_backups
log "Deployed commit $HEAD_SHA successfully (backup: $BK)"
