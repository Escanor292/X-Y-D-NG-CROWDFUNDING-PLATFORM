#!/usr/bin/env bash
# Build lai va khoi dong lai container tu code dang co trong thu muc nay (dung cho ban sach upload tay).
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_DIR"

if [ ! -f .env ]; then
  echo "Chua co file .env! Copy .env.example thanh .env va dien thong tin truoc khi chay."
  exit 1
fi

echo "==> Building & starting TuTe Fund with Docker Compose..."
if docker compose version >/dev/null 2>&1; then
  docker compose up -d --build --remove-orphans
else
  docker-compose up -d --build --remove-orphans
fi
echo "==> Done! App dang chay tai cong 3000."
