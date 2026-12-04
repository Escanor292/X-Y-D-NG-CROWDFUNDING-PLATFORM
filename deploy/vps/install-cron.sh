#!/usr/bin/env bash
# Cai cron goi cac endpoint /api/cron/* (thay cho Vercel Cron khi chay tren VPS).
#
# Chay tren VPS (sau khi container da chay duoc):
#   sudo bash /opt/tute-fund/deploy/vps/install-cron.sh
#
# Bo bien: APP_DIR (mac dinh /opt/tute-fund), BASE_URL (mac dinh http://127.0.0.1:3000)
# Chay lai nhieu lan khong sinh trung: moi dong do script nay tao deu co nhan "# tute-cron".
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/tute-fund}"
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"
ENV_FILE="$APP_DIR/.env"
LOG_FILE="${LOG_FILE:-/var/log/tute-cron.log}"
MARK="# tute-cron"

if ! command -v curl >/dev/null 2>&1; then
  echo "Thieu curl. Cai truoc: apt-get update && apt-get install -y curl" >&2
  exit 1
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "Khong thay $ENV_FILE. Chay bootstrap.sh hoac tao file .env truoc." >&2
  exit 1
fi

CRON_SECRET_VALUE="$(grep -E '^CRON_SECRET=' "$ENV_FILE" | tail -n1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"

if [ -z "$CRON_SECRET_VALUE" ]; then
  echo "CANH BAO: CRON_SECRET trong .env dang trong." >&2
  echo "         Endpoint /api/cron/* se chay KHONG duoc bao ve. Nen dat mot chuoi ngau nhien." >&2
  AUTH_ARGS=""
else
  AUTH_ARGS="-H 'Authorization: Bearer $CRON_SECRET_VALUE'"
fi

touch "$LOG_FILE" 2>/dev/null || {
  echo "Khong ghi duoc $LOG_FILE (can quyen root)." >&2
}

job_line() {
  local schedule="$1" path="$2"
  echo "$schedule curl -fsS $AUTH_ARGS $BASE_URL$path >> $LOG_FILE 2>&1 $MARK"
}

NEW_BLOCK="$(cat <<EOF
$(job_line "0 1 * * *"   "/api/cron/update-campaign-status")
$(job_line "0 2 * * *"   "/api/cron/ship-sla")
$(job_line "30 2 * * *"  "/api/cron/cleanup-payments")
$(job_line "0 3 * * *"   "/api/cron/memberships")
$(job_line "0 4 * * *"   "/api/cron/sepay-reconcile")
EOF
)"

{
  crontab -l 2>/dev/null | grep -v -- "$MARK" || true
  echo "$NEW_BLOCK"
} | crontab -

echo "==> Da cai cron (gio he thong cua VPS):"
crontab -l | grep -- "$MARK"

echo
echo "Kiem tra:"
echo "  - Chay tay mot job:  curl -i -H 'Authorization: Bearer <CRON_SECRET>' $BASE_URL/api/cron/update-campaign-status"
echo "  - Xem log:           tail -f $LOG_FILE"
echo "  - Go bo:             crontab -l | grep -v '$MARK' | crontab -"
