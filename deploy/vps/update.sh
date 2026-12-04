#!/usr/bin/env bash
# Cap nhat ban moi nhat tu GitHub va build lai container tren VPS.
# Chay duoc ca khi thu muc la git clone (tu dong pull) va khi la ban sach upload tay (chi build lai).
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$APP_DIR"

LOG_FILE="$APP_DIR/deploy/vps/auto-deploy.log"
QUIET=0
BRANCH="${DEPLOY_BRANCH:-main}"
REMOTE="${DEPLOY_REMOTE:-origin}"

for arg in "$@"; do
  case "$arg" in
    --quiet) QUIET=1 ;;
    --branch=*) BRANCH="${arg#*=}" ;;
    *) echo "Tham so khong hop le: $arg" >&2; exit 2 ;;
  esac
done

log() {
  local line
  line="[$(date '+%Y-%m-%d %H:%M:%S')] $*"
  echo "$line"
  mkdir -p "$(dirname "$LOG_FILE")"
  echo "$line" >> "$LOG_FILE"
}

if ! command -v docker >/dev/null 2>&1; then
  log "LOI: chua cai Docker tren may nay."
  exit 1
fi

if docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  log "LOI: khong tim thay docker compose / docker-compose."
  exit 1
fi

if [ ! -f .env ]; then
  log "LOI: thieu file .env. Copy .env.example thanh .env roi dien thong tin truoc khi deploy."
  exit 1
fi

UPDATED=0
if [ -d .git ]; then
  log "Kiem tra commit moi tren $REMOTE/$BRANCH ..."
  git fetch "$REMOTE" "$BRANCH" --prune
  LOCAL_REV="$(git rev-parse HEAD)"
  REMOTE_REV="$(git rev-parse "$REMOTE/$BRANCH")"

  if [ "$LOCAL_REV" = "$REMOTE_REV" ]; then
    if [ "$QUIET" = "1" ]; then
      # Khong co gi moi: thoat im lang de timer khong spam log
      exit 0
    fi
    log "Da la ban moi nhat ($LOCAL_REV). Van build lai theo yeu cau."
  else
    log "Co commit moi: $LOCAL_REV -> $REMOTE_REV"
    if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
      log "CANH BAO: local dang co thay doi chua commit, tam cat di va lay dung ban tren GitHub."
      git stash push -u -m "auto-deploy-$(date +%s)" >/dev/null || true
    fi
    git checkout -q "$BRANCH"
    git reset --hard "$REMOTE_REV"
    UPDATED=1
  fi
else
  log "Khong phai git clone (ban sach upload tay) - chi build lai tu code hien co."
fi

log "Build image moi ..."
$COMPOSE build --pull

log "Khoi dong lai container ..."
$COMPOSE up -d --remove-orphans

log "Don image cu ..."
docker image prune -f >/dev/null 2>&1 || true

# Cho healthcheck toi da 120s
for i in $(seq 1 24); do
  STATUS="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' tute-fund-web 2>/dev/null || echo "unknown")"
  if [ "$STATUS" = "healthy" ] || [ "$STATUS" = "running" ]; then
    log "OK: container tute-fund-web dang $STATUS (commit $(git rev-parse --short HEAD 2>/dev/null || echo 'n/a'), cap nhat=$UPDATED)."
    exit 0
  fi
  sleep 5
done

log "CANH BAO: container chua healthy sau 120s. Xem log: docker compose logs --tail=100 web"
exit 1
