#!/usr/bin/env bash
# Pulls main and redeploys the backend on the VPS.
#
# Triggered by the GitHub Actions deploy job through a restricted SSH key
# (forced command), but can also be run manually:
#   bash deploy/deploy.sh
#
# On a failed build, reload or health check the previous commit is restored
# automatically.
set -Eeuo pipefail

export HOME="/home/tom"
# Node comes from nvm only: /usr/bin/node is an outdated v12 on the server.
export PATH="/home/tom/.nvm/versions/node/v22.19.0/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$REPO/backend"
ECOSYSTEM="$REPO/deploy/ecosystem.config.cjs"
BRANCH="main"
APP="css-strategy-api"
PORT="3004"
HEALTH_URL="http://127.0.0.1:${PORT}/"
LOG_DIR="$HOME/logs"
LOG="$LOG_DIR/css-strategy-deploy.log"
LOCK="/tmp/css-strategy-deploy.lock"

mkdir -p "$LOG_DIR"

# Serialize concurrent pushes instead of failing.
exec 9>"$LOCK"
flock -w 900 9

# Mirror all output to the deploy log; the SSH client streams the same lines.
exec > >(tee -a "$LOG") 2>&1

PREVIOUS=""
ROLLBACK_DONE=0

build_release() {
    npm --prefix "$BACKEND" ci --no-audit --no-fund
    npm --prefix "$BACKEND" run build
}

reload_app() {
    pm2 startOrReload "$ECOSYSTEM" --only "$APP" --update-env
    pm2 save
}

wait_for_app() {
    local attempt code

    for attempt in $(seq 1 30); do
        code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$HEALTH_URL" || true)"

        # The app answers unknown routes with 404, so a response proves it is up.
        if [ "$code" = "404" ]; then
            echo "health check ok (attempt $attempt)"
            return 0
        fi

        sleep 1
    done

    echo "health check failed: expected HTTP 404 on $HEALTH_URL"
    return 1
}

rollback() {
    if [ -z "$PREVIOUS" ] || [ "$ROLLBACK_DONE" = "1" ]; then
        return
    fi

    ROLLBACK_DONE=1
    echo "rolling back to $PREVIOUS"

    if git -C "$REPO" reset --hard "$PREVIOUS" \
        && build_release \
        && reload_app \
        && wait_for_app; then
        echo "rollback finished, $PREVIOUS is running again"
    else
        echo "rollback FAILED, manual action required"
    fi
}

on_exit() {
    local status=$?

    if [ "$status" -ne 0 ]; then
        echo "deploy failed (exit $status)"
        rollback
    fi
}

trap on_exit EXIT

echo "=== $(date -Is) deploy start ==="

cd "$REPO"

if [ -n "$(git status --porcelain)" ]; then
    echo "working tree is dirty, refusing to deploy"
    exit 1
fi

git fetch --prune origin "$BRANCH"

LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse "origin/$BRANCH")"

echo "local  $LOCAL"
echo "remote $REMOTE"

# Also set when nothing changed: a failed health check should rebuild and
# reload the same commit once before giving up.
PREVIOUS="$LOCAL"

if [ "$LOCAL" = "$REMOTE" ]; then
    echo "already up to date"

    if [ ! -f "$BACKEND/dist/main.js" ]; then
        echo "build output missing, building"
        build_release
    fi

    reload_app
    wait_for_app
else
    git merge --ff-only "origin/$BRANCH"
    build_release
    reload_app
    wait_for_app
fi

echo "deployed $(git rev-parse --short HEAD) ($(date -Is))"
