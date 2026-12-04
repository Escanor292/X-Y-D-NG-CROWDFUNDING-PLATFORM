#!/usr/bin/env bash
# Cai dat lan dau tren VPS moi: Docker + clone repo + file .env + timer tu dong cap nhat.
# Chay bang: sudo bash deploy/vps/bootstrap.sh
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/Escanor292/X-Y-D-NG-CROWDFUNDING-PLATFORM.git}"
APP_DIR="${APP_DIR:-/opt/tute-fund}"
BRANCH="${DEPLOY_BRANCH:-main}"
CHECK_INTERVAL="${CHECK_INTERVAL:-120}"

if [ "$(id -u)" != "0" ]; then
  echo "Hay chay bang sudo: sudo bash deploy/vps/bootstrap.sh" >&2
  exit 1
fi

echo "==> 1/5 Kiem tra Docker"
if ! command -v docker >/dev/null 2>&1; then
  echo "    Chua co Docker, dang cai dat ..."
  curl -fsSL https://get.docker.com | sh
else
  echo "    Docker da co san: $(docker --version)"
fi
systemctl enable --now docker >/dev/null 2>&1 || true

echo "==> 2/5 Lay ma nguon tu GitHub"
if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" checkout -q "$BRANCH"
  git -C "$APP_DIR" reset --hard "origin/$BRANCH"
else
  mkdir -p "$(dirname "$APP_DIR")"
  if [ -d "$APP_DIR" ] && [ -n "$(ls -A "$APP_DIR" 2>/dev/null)" ]; then
    echo "    $APP_DIR dang co du lieu khong phai git. Di chuyen sang ${APP_DIR}.backup-$(date +%s)"
    mv "$APP_DIR" "${APP_DIR}.backup-$(date +%s)"
  fi
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

echo "==> 3/5 Chuan bi file .env"
if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
  chmod 600 "$APP_DIR/.env"
  echo "    Da tao $APP_DIR/.env tu .env.example."
  echo "    ==> HAY DIEN DAY DU THONG TIN THAT (DATABASE_URL, NEXTAUTH_SECRET, CLOUDINARY_*, SEPAY_*, GHN_*, GEMINI_API_KEY) truoc khi chay tiep."
fi

echo "==> 4/5 Build va chay ban dau"
bash "$APP_DIR/deploy/vps/update.sh" || {
  echo "    Build/chay that bai. Sua .env hoac xem log roi chay lai: bash $APP_DIR/deploy/vps/update.sh" >&2
  exit 1
}

echo "==> 5/5 Cai timer tu dong cap nhat moi ${CHECK_INTERVAL}s"
bash "$APP_DIR/deploy/vps/install-autoupdate.sh" "$APP_DIR" "$CHECK_INTERVAL"

echo
echo "HOAN TAT. Kiem tra:"
echo "  - Ung dung:      http://$(hostname -I | awk '{print $1}'):3000"
echo "  - Trang thai:    docker compose -f $APP_DIR/docker-compose.yml ps"
echo "  - Log deploy:    tail -f $APP_DIR/deploy/vps/auto-deploy.log"
echo "  - Log ung dung:  docker logs -f tute-fund-web"
echo "  - Cap nhat ngay: bash $APP_DIR/deploy/vps/update.sh"
