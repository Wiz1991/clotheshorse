#!/bin/sh
# Builds the image and runs every scenario against it on a laptop, iPhone and iPad screen. Leaves nothing behind but the report.
#   scripts/e2e.sh                         everything
#   scripts/e2e.sh --project=iphone plan   what Playwright accepts after it
#   scripts/e2e.sh --project=server        only the container, its data and its API; half a minute after the build
#   E2E_NO_BUILD=1 scripts/e2e.sh          use the image as it is      E2E_WORKERS=4   fewer containers at once
set -eu
cd "$(dirname "$0")/.."
export DRESSER_IMAGE="${DRESSER_IMAGE:-dresser:dev}"
sweep() {
  ids=$(docker ps -aq --filter label=app.dresser.e2e); [ -z "$ids" ] || docker rm -f $ids >/dev/null
  vols=$(docker volume ls -q --filter name=dresser-e2e-); [ -z "$vols" ] || docker volume rm -f $vols >/dev/null
}
trap sweep EXIT; trap 'exit 130' INT TERM
[ -d node_modules/@playwright/test ] || npm ci --no-audit --no-fund
[ -n "${E2E_NO_BUILD:-}" ] || docker build -t "$DRESSER_IMAGE" .
npx playwright install chromium webkit
npx playwright test "$@"
