#!/usr/bin/env bash
# Root-owned Hetz1 entry point installed at /usr/local/sbin/jurisdata-deploy.
# Invoked through a narrowly scoped sudoers rule by the non-root
# jurisdata-deploy SSH account used by the GitHub-hosted deploy job.
#
# Fetches public origin/main over HTTPS, accepts only the exact current main
# commit SHA, and runs that commit's scripts/deploy-hetz1.sh. The SSH account
# cannot run arbitrary root commands through this wrapper.

set -Eeuo pipefail
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

REPO_URL="https://github.com/JurisDATA/website.git"

if [[ "$#" -ne 1 || ! "$1" =~ ^[0-9a-f]{40}$ ]]; then
	echo "usage: jurisdata-deploy <40-hex-main-commit-sha>" >&2
	exit 2
fi
if [[ "$(id -u)" != "0" ]]; then
	echo "jurisdata-deploy must run as root (via sudo)" >&2
	exit 1
fi

REQUESTED_COMMIT="$1"
WORK_DIR="$(mktemp -d /tmp/jurisdata-deploy-fetch.XXXXXX)"

cleanup() {
	local rc=$?
	trap - EXIT
	rm -rf "$WORK_DIR"
	exit "$rc"
}
trap cleanup EXIT

git -C "$WORK_DIR" init -q
git -C "$WORK_DIR" remote add origin "$REPO_URL"
git -C "$WORK_DIR" fetch -q --depth=1 origin main
MAIN_SHA="$(git -C "$WORK_DIR" rev-parse FETCH_HEAD)"
if [[ "$MAIN_SHA" != "$REQUESTED_COMMIT" ]]; then
	echo "refusing deploy: requested commit $REQUESTED_COMMIT is not current origin/main ($MAIN_SHA)" >&2
	exit 1
fi

git -C "$WORK_DIR" -c advice.detachedHead=false checkout -q --detach "$REQUESTED_COMMIT"
DEPLOY_SCRIPT="$WORK_DIR/scripts/deploy-hetz1.sh"
if [[ ! -f "$DEPLOY_SCRIPT" ]]; then
	echo "refusing deploy: scripts/deploy-hetz1.sh missing in $REQUESTED_COMMIT" >&2
	exit 1
fi

bash "$DEPLOY_SCRIPT" --source "$WORK_DIR" --commit "$REQUESTED_COMMIT"
