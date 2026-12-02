#!/bin/zsh
set -euo pipefail

cd "$(dirname "$0")"

echo "=== YÊN Paper & Card - All-in-One Event Ecosystem ==="
ruby server/seed.rb
echo ""
echo "Khởi động máy chủ tại: http://127.0.0.1:${PORT:-8080}"
echo "Nhấn Ctrl+C để dừng máy chủ."
echo ""
exec ruby server.rb
