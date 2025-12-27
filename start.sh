#!/bin/bash

# Cogito Ergo Loot - 启动脚本
# 用法: ./start.sh [dev|prod|build]

DENO_BIN="/root/.deno/bin/deno"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

cd "$SCRIPT_DIR"

case "${1:-prod}" in
  dev)
    echo "🔧 开发模式启动..."
    $DENO_BIN run --allow-net --allow-read --allow-write --allow-env --allow-ffi --watch server/main.ts
    ;;
  build)
    echo "📦 构建前端..."
    cd client && npm run build && cd ..
    echo "✅ 构建完成"
    ;;
  prod|*)
    echo "🚀 生产模式启动..."
    export DENO_ENV=production
    export SERVE_STATIC=true
    $DENO_BIN run --allow-net --allow-read --allow-write --allow-env --allow-ffi server/main.ts
    ;;
esac
