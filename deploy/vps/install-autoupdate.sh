#!/usr/bin/env bash
# Cai systemd timer: cu moi CHECK_INTERVAL giay kiem tra GitHub, co commit moi thi tu build lai.
# Chay bang: sudo bash deploy/vps/install-autoupdate.sh [APP_DIR] [CHECK_INTERVAL]
set -euo pipefail

APP_DIR="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
CHECK_INTERVAL="${2:-120}"

if [ "$(id -u)" != "0" ]; then
  echo "Hay chay bang sudo: sudo bash deploy/vps/install-autoupdate.sh" >&2
  exit 1
fi

if [ ! -x "$APP_DIR/deploy/vps/update.sh" ]; then
  chmod +x "$APP_DIR/deploy/vps/update.sh" 2>/dev/null || true
fi

cat > /etc/systemd/system/tute-fund-autodeploy.service <<EOF
[Unit]
Description=TuTe Fund - cap nhat tu GitHub va build lai Docker
After=network-online.target docker.service
Wants=network-online.target docker.service

[Service]
Type=oneshot
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/env bash $APP_DIR/deploy/vps/update.sh --quiet
TimeoutStartSec=1800
Nice=10
EOF

cat > /etc/systemd/system/tute-fund-autodeploy.timer <<EOF
[Unit]
Description=Kiem tra commit moi tren GitHub moi ${CHECK_INTERVAL} giay

[Timer]
OnBootSec=3min
OnUnitActiveSec=${CHECK_INTERVAL}s
AccuracySec=30s
Persistent=true

[Install]
WantedBy=timers.target
EOF

systemctl daemon-reload
systemctl enable --now tute-fund-autodeploy.timer

echo "Da cai timer. Kiem tra bang:"
echo "  systemctl list-timers tute-fund-autodeploy.timer"
echo "  journalctl -u tute-fund-autodeploy.service -n 50 --no-pager"
echo "  tail -f $APP_DIR/deploy/vps/auto-deploy.log"
