#!/usr/bin/env bash
# Deploy a committed main checkout of the JurisDATA site to hetz1.
#
# Intended to run on hetz1 as root through the fixed /usr/local/sbin/jurisdata-deploy
# wrapper, invoked over Tailscale SSH by the GitHub-hosted deploy job. Keeps the
# production runbook safety rules:
#   - exports the exact commit with git archive (no working-tree files)
#   - checks free disk before mutations and before stopping production
#   - backs up image, source+uploads, and a consistent SQLite snapshot
#   - skips image rebuild/restart when runtime files are unchanged
#   - never applies EmDash schema/content migrations or seed data
#   - preserves /opt/jurisdata/emdash/uploads, the data volume, and .env files
#   - rebuilds the image, recreates only the emdash service, verifies internal,
#     public, and DB integrity checks, and rolls back image/source automatically
#     if any post-cutover check fails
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
MIN_FREE_MB_FULL=4608
MIN_FREE_MB_SOURCE_ONLY=256
MIN_FREE_MB_CUTOVER=512

SOURCE_DIR=""
EXPECTED_COMMIT=""
DRY_RUN=0
STAGE_DIR=""
BK=""
ROLLBACK_TAG=""
SNAPSHOT_SCRIPT=""
NEED_CUTOVER=1
MODE="full"
DEPLOY_TOUCHED=0
SOURCE_CHANGED=0
CUTOVER_STARTED=0
DEPLOY_OK=0
ROLLBACK_ATTEMPTED=0

usage() {
	cat <<'EOF'
Usage: scripts/deploy-hetz1.sh --source <checkout-dir> [--commit <sha>] [--dry-run]

  --source <dir>   Clean git checkout of JurisDATA/website (main)
  --commit <sha>   Require checkout HEAD to equal this commit
  --dry-run        Validate source and print the full rsync itemized diff without
                   changing production
EOF
}

log() {
	printf '[deploy-hetz1] %s\n' "$*"
}

die() {
	printf '[deploy-hetz1] ERROR: %s\n' "$*" >&2
	exit 1
}

chown_source() {
	find "$APP_DIR" \
		\( -path "$APP_DIR/uploads" -o -name '.env' -o -name '.env.*' \) -prune -o \
		-exec chown 501:50 -- {} +
}

restore_source() {
	[[ -f "$BK/emdash-source-uploads.tgz" ]] || return 1
	local restore_dir
	restore_dir="$(mktemp -d /tmp/jurisdata-restore.XXXXXX)" || return 1
	tar --exclude='emdash/uploads' --exclude='emdash/uploads/*' \
		--exclude='emdash/.env' --exclude='emdash/.env.*' \
		-xzf "$BK/emdash-source-uploads.tgz" -C "$restore_dir" || {
		rm -rf "$restore_dir"
		return 1
	}
	rsync -rltzc --delete \
		--exclude '.git/' --exclude 'uploads/' --exclude 'data/' \
		--exclude 'node_modules/' --exclude 'dist/' --exclude '.astro/' \
		--exclude '.emdash/' --exclude '.env' --exclude '.env.*' \
		--exclude '*.db' --exclude '*.db-shm' --exclude '*.db-wal' \
		"$restore_dir/emdash/" "$APP_DIR/" || {
		rm -rf "$restore_dir"
		return 1
	}
	rm -rf "$restore_dir"
	chown_source || return 1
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

disk_free_mb() {
	df -Pk "$ROOT_DIR" | awk 'NR == 2 { printf "%d\n", int($4 / 1024) }'
}

require_free_mb() {
	local needed_mb="$1" stage="$2" avail_mb
	avail_mb="$(disk_free_mb)"
	log "Free space at $ROOT_DIR: ${avail_mb}MB (need ${needed_mb}MB ${stage})"
	if ((avail_mb < needed_mb)); then
		die "insufficient disk space: ${avail_mb}MB available, need ${needed_mb}MB ${stage}"
	fi
}

prune_build_cache() {
	if docker builder prune -f >/dev/null 2>&1; then
		log "Pruned unused Docker build cache"
	else
		log "WARNING: could not prune Docker build cache"
	fi
}

prune_old_ci_backups() {
	local keep="${1:-$KEEP_BACKUPS}"
	local current_present=0 max_others idx=0 dir label
	if [[ -n "$BK" && -d "$BK" ]]; then
		current_present=1
	fi
	max_others=$((keep - current_present))
	((max_others < 0)) && max_others=0

	while IFS= read -r dir; do
		[[ -n "$dir" && -d "$dir" ]] || continue
		if ((current_present == 1)) && [[ "$dir" == "$BK" ]]; then
			continue
		fi
		idx=$((idx + 1))
		if ((idx > max_others)); then
			label="${dir##*/pre-ci-deploy-}"
			log "Pruning old CI backup $dir"
			rm -rf -- "$dir"
			docker rmi "jurisdata-emdash:pre-ci-deploy-$label" >/dev/null 2>&1 || true
		fi
	done < <(ls -1dt "$BACKUP_ROOT"/pre-ci-deploy-* 2>/dev/null || true)
}

runtime_digest() {
	local dir="$1" path
	local paths=()
	for path in Dockerfile package.json package-lock.json astro.config.mjs tsconfig.json emdash-env.d.ts seed src daily-brief; do
		if [[ -e "$dir/$path" ]]; then
			paths+=("$path")
		fi
	done
	((${#paths[@]} > 0)) || return 0
	(
		cd "$dir"
		tar --sort=name --mtime='@0' --owner=0 --group=0 --numeric-owner -cf - "${paths[@]}" | sha256sum | awk '{print $1}'
	)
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
	if [[ "$DRY_RUN" != 1 ]]; then
		if [[ "$rc" -ne 0 && "$DEPLOY_OK" != 1 ]]; then
			rollback
		fi
		if [[ "$DEPLOY_TOUCHED" == 1 ]] && command -v docker >/dev/null 2>&1 && [[ -d "$BACKUP_ROOT" ]]; then
			prune_old_ci_backups "$KEEP_BACKUPS"
			if [[ "$NEED_CUTOVER" == 1 ]]; then
				prune_build_cache
			fi
		fi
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

http_code() {
	curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$1" 2>/dev/null || true
}

expect_http() {
	local url="$1" expected="$2" attempts="${3:-1}" i code
	for ((i = 1; i <= attempts; i++)); do
		code="$(http_code "$url")"
		if [[ "$code" == "$expected" ]]; then
			return 0
		fi
		if ((i < attempts)); then
			sleep 2
		fi
	done
	log "HTTP check failed: $url -> ${code:-no response} (expected $expected)"
	return 1
}

smoke_internal() {
	local path

	for path in / /posts /marketplace /monitoring /skills /cine /guides /faq /about /transparency /terms /privacy /legaton /fun /api-docs /legal-wire /api/legal-wire /skills/compliance; do
		expect_http "$INTERNAL_URL$path" 200 2 || return 1
	done

	for path in /daily-brief "/daily-brief/$(date -u +%F)" /api/daily-brief/flags; do
		expect_http "$INTERNAL_URL$path" 404 2 || return 1
	done

	expect_http "$INTERNAL_URL/_emdash/admin" 302 2 || return 1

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
	local path
	for path in / /legal-wire /api/legal-wire /posts /marketplace; do
		expect_http "$PUBLIC_URL$path" 200 3 || return 1
	done
	for path in /daily-brief "/daily-brief/$(date -u +%F)"; do
		expect_http "$PUBLIC_URL$path" 404 3 || return 1
	done
	return 0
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
		"$STAGE_DIR/" "$APP_DIR/"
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
CONTAINER_RUNNING="$(docker inspect "$CONTAINER" --format '{{.State.Running}}' 2>/dev/null || true)"
[[ -n "$OLD_CONTAINER_ID" && -n "$OLD_IMAGE_ID" ]] || die "existing container $CONTAINER not found; refusing to deploy without a rollback target"

CURRENT_DIGEST="$(runtime_digest "$APP_DIR" 2>/dev/null || true)"
NEW_DIGEST="$(runtime_digest "$STAGE_DIR")"
if [[ -n "$CURRENT_DIGEST" && "$CURRENT_DIGEST" == "$NEW_DIGEST" && "$CONTAINER_RUNNING" == "true" ]]; then
	NEED_CUTOVER=0
	MODE="source-only"
else
	NEED_CUTOVER=1
	MODE="full"
fi

if [[ "$NEED_CUTOVER" == 1 ]]; then
	log "Runtime files changed (or container not running); full image deploy required"
	prune_build_cache
	require_free_mb "$MIN_FREE_MB_FULL" "before backup and image build"
else
	log "Runtime files unchanged; source-only sync (no image rebuild/restart)"
	require_free_mb "$MIN_FREE_MB_SOURCE_ONLY" "before source backup and sync"
fi

TS="$(date -u +%Y%m%d-%H%M%S)"
BK="$BACKUP_ROOT/pre-ci-deploy-$TS"
ROLLBACK_TAG="jurisdata-emdash:pre-ci-deploy-$TS"
UPLOADS_COUNT="$(find "$APP_DIR/uploads" -type f 2>/dev/null | wc -l | tr -d '[:space:]')"

# Keep only the previous two CI backups before adding the current backup,
# preventing repeated failure runs from filling the host.
DEPLOY_TOUCHED=1
prune_old_ci_backups "$((KEEP_BACKUPS - 1))"
mkdir -p "$BK"
log "Backing up source and uploads to $BK (excluding .env files)"
tar --exclude='.env' --exclude='.env.*' --exclude='*/.env' --exclude='*/.env.*' \
	-czf "$BK/emdash-source-uploads.tgz" -C "$ROOT_DIR" emdash

ROLLBACK_IMAGE_VALUE="$ROLLBACK_TAG"
if [[ "$NEED_CUTOVER" == 1 ]]; then
	log "Backing up running image $OLD_IMAGE_ID as $ROLLBACK_TAG"
	docker tag "$OLD_IMAGE_ID" "$ROLLBACK_TAG"

	log "Taking consistent SQLite snapshot"
	SNAPSHOT_SCRIPT="$(mktemp /tmp/jurisdata-snapshot.XXXXXX.mjs)"
	cat >"$SNAPSHOT_SCRIPT" <<'JS'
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
	docker run --rm --user 0:0 --memory=1024m --memory-swap=1536m -w /app \
		-v "$DATA_VOLUME:/app/data" \
		-v "$BK:/out" \
		-v "$SNAPSHOT_SCRIPT:/app/snapshot.mjs:ro" \
		--entrypoint node "$ROLLBACK_TAG" /app/snapshot.mjs
	rm -f "$SNAPSHOT_SCRIPT"
	SNAPSHOT_SCRIPT=""
	grep -Eq '"integrity_check": *"ok"' "$BK/integrity-check.json" || die "SQLite snapshot integrity check failed"

	cat >"$BK/backup-info.json" <<JSON
{
  "timestamp": "$TS",
  "commit": "$HEAD_SHA",
  "mode": "full",
  "backup_dir": "$BK",
  "rollback_image": "$ROLLBACK_TAG",
  "old_container_id": "$OLD_CONTAINER_ID",
  "old_image_id": "$OLD_IMAGE_ID",
  "uploads_count": $UPLOADS_COUNT
}
JSON
else
	ROLLBACK_IMAGE_VALUE="none"
	cat >"$BK/backup-info.json" <<JSON
{
  "timestamp": "$TS",
  "commit": "$HEAD_SHA",
  "mode": "source-only",
  "backup_dir": "$BK",
  "uploads_count": $UPLOADS_COUNT
}
JSON
fi

cat >"$BK/rollback.txt" <<TXT
timestamp=$TS
commit=$HEAD_SHA
mode=$MODE
backup_dir=$BK
rollback_image=$ROLLBACK_IMAGE_VALUE
old_container_id=$OLD_CONTAINER_ID
old_image_id=$OLD_IMAGE_ID
uploads_count=$UPLOADS_COUNT
TXT

log "Syncing commit $HEAD_SHA into $APP_DIR (preserving uploads/, data/, and .env files)"
SOURCE_CHANGED=1
rsync -rltzc --delete \
	--exclude '.git/' --exclude 'uploads/' --exclude 'data/' \
	--exclude 'node_modules/' --exclude 'dist/' --exclude '.astro/' \
	--exclude '.emdash/' --exclude '.env' --exclude '.env.*' \
	--exclude '*.db' --exclude '*.db-shm' --exclude '*.db-wal' \
	"$STAGE_DIR/" "$APP_DIR/"
chown_source

if [[ "$NEED_CUTOVER" == 1 ]]; then
	log "Building $APP_IMAGE"
	(cd "$ROOT_DIR" && docker compose build emdash)

	require_free_mb "$MIN_FREE_MB_CUTOVER" "before stopping $CONTAINER"
	CUTOVER_STARTED=1
	log "Stopping $CONTAINER for cutover"
	(cd "$ROOT_DIR" && docker compose stop emdash)

	mkdir -p "$BK/data-volume"
	cp -a "$DATA_VOLUME/." "$BK/data-volume/" || die "could not copy data volume backup"

	log "Starting updated $CONTAINER"
	(cd "$ROOT_DIR" && docker compose up -d --no-build emdash)
fi

wait_for_internal || die "container did not return HTTP 200 on $INTERNAL_URL/"
smoke_internal || die "internal post-deploy smoke checks failed"
smoke_public || die "public post-deploy smoke checks failed"
DEPLOY_OK=1

CONTAINER_CURRENT_ID="$(docker inspect "$CONTAINER" --format '{{.Id}}' 2>/dev/null || true)"
CONTAINER_CURRENT_IMAGE="$(docker inspect "$CONTAINER" --format '{{.Image}}' 2>/dev/null || true)"
cat >"$BK/deploy-info.json" <<JSON
{
  "status": "deployed",
  "mode": "$MODE",
  "commit": "$HEAD_SHA",
  "deployed_at": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "container_id": "$CONTAINER_CURRENT_ID",
  "image_id": "$CONTAINER_CURRENT_IMAGE",
  "uploads_count": $UPLOADS_COUNT
}
JSON
log "Deployed commit $HEAD_SHA successfully (mode: $MODE, backup: $BK)"
