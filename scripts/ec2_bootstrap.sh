#!/usr/bin/env bash
# Script Instalasi & Menjalankan Laundry Express Hub pada AWS EC2 (Ubuntu Linux)
# Tugas 11 IaaS - Kelompok Awan (IF-48-09)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo "[1/4] Memperbarui paket Linux & memasang Node.js / curl..."
if ! command -v node >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y curl nodejs npm
fi

echo "Node.js version: $(node -v)"
echo "npm version    : $(npm -v)"

echo "[2/4] Memasang dependensi backend Express.js..."
cd "$PROJECT_ROOT/backend"
npm install --omit=dev

echo "[3/4] Menjalankan Backend HTTP (:3001) & Frontend HTTP (:3000)..."
nohup node "$PROJECT_ROOT/backend/src/server.js" > /tmp/laundry-backend.log 2>&1 &
nohup node "$PROJECT_ROOT/frontend/server.js" > /tmp/laundry-frontend.log 2>&1 &

sleep 2
echo "[4/4] Menjalankan verifikasi kesehatan server..."
bash "$SCRIPT_DIR/server_check.sh"
