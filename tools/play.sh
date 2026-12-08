#!/usr/bin/env bash
# Serve web/ (restarting any old server on the port), open the game in the browser,
# and show each file the browser fetches. Ctrl+C stops the server.
# usage: tools/play.sh [port]
set -euo pipefail
cd "$(dirname "$0")/../web"
PORT="${1:-8000}"
fuser -k "$PORT/tcp" >/dev/null 2>&1 || true
python3 -m http.server "$PORT" &
SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
for _ in $(seq 25); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.2; done
echo
echo "Caffeine Commando is up: http://localhost:$PORT"
IP=$(hostname -I 2>/dev/null | awk '{print $1}')
[ -n "$IP" ] && echo "On your phone (same Wi-Fi): http://$IP:$PORT"
echo "Each line below is the browser fetching a file. Ctrl+C to stop."
echo
xdg-open "http://localhost:$PORT" >/dev/null 2>&1 || true
wait $SRV
