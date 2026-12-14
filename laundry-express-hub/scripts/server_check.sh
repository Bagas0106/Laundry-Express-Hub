#!/usr/bin/env bash
# Script Bash Sederhana - Monitoring OS Linux & Layanan Laundry Express Hub (EC2)
# Tugas 11 IaaS - Kelompok Awan (IF-48-09)

set -u

BACKEND_URL="${BACKEND_URL:-http://127.0.0.1:3001/api/health}"
FRONTEND_URL="${FRONTEND_URL:-http://127.0.0.1:3000/login.html}"
LOG_FILE="${LOG_FILE:-/tmp/laundry_server_check.log}"

NOW="$(date '+%Y-%m-%d %H:%M:%S %Z')"
HOST_NAME="$(hostname 2>/dev/null || uname -n 2>/dev/null || echo 'linux-host')"
KERNEL="$(uname -sr)"

if [ -f /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  OS_NAME="${PRETTY_NAME:-Linux}"
else
  OS_NAME="$(uname -s)"
fi

CPU_CORES="$(nproc 2>/dev/null || echo 'N/A')"
MEM_SUMMARY="$(free -h | awk '/^Mem:/ {print $3 " / " $2 " (used/total)"}')"
DISK_SUMMARY="$(df -h / | awk 'NR==2 {print $3 " / " $2 " used (" $5 "), avail: " $4}')"

check_http() {
  local label="$1"
  local url="$2"
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 "$url" || echo '000')"
  if [ "$code" = "200" ]; then
    echo "  [UP]   $label -> $url (HTTP $code)"
    return 0
  else
    echo "  [DOWN] $label -> $url (HTTP $code)"
    return 1
  fi
}

echo "============================================================"
echo " LAUNDRY EXPRESS HUB - LINUX SERVER HEALTH CHECK"
echo "============================================================"
echo "Waktu      : $NOW"
echo "Hostname   : $HOST_NAME"
echo "OS Linux   : $OS_NAME"
echo "Kernel     : $KERNEL"
echo "CPU Cores  : $CPU_CORES vCPU"
echo "Memory     : $MEM_SUMMARY"
echo "Disk (/)   : $DISK_SUMMARY"
echo "------------------------------------------------------------"
echo "Status Layanan HTTP:"

check_http "Backend REST API" "$BACKEND_URL"
BACKEND_OK=$?
check_http "Frontend Web App" "$FRONTEND_URL"
FRONTEND_OK=$?

echo "============================================================"
echo "[$NOW] host=$HOST_NAME disk=\"$DISK_SUMMARY\" backend_ok=$BACKEND_OK frontend_ok=$FRONTEND_OK" >> "$LOG_FILE"
echo "Log tersimpan di: $LOG_FILE"
