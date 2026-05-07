#!/bin/bash

# Cogito Ergo Loot - 启动脚本
# 用法: ./start.sh [dev|prod|build|install]

DENO_BIN="/root/.deno/bin/deno"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# 设置必要的环境变量（supervisor 可能不会设置这些）
export HOME="${HOME:-/root}"
export DENO_DIR="${DENO_DIR:-$HOME/.cache/deno}"

cd "$SCRIPT_DIR"

case "${1:-prod}" in
  dev)
    echo "🔧 开发模式启动..."
    $DENO_BIN run --allow-net --allow-read --allow-write --allow-env --allow-ffi --watch server/main.ts
    ;;
  install)
    echo "📥 安装前端依赖..."
    cd client && npm install && cd ..
    echo "✅ 依赖安装完成"
    ;;
  build)
    echo "📦 构建前端..."
    cd client
    if [ ! -d "node_modules" ]; then
      echo "📥 检测到未安装依赖，正在安装..."
      npm install
    fi
    npm run build
    cd ..
    if [ -d "client/dist" ]; then
      echo "✅ 构建完成"
    else
      echo "❌ 构建失败"
      exit 1
    fi
    ;;
  prod|*)
    echo "🚀 生产模式启动..."
    export DENO_ENV=production
    export SERVE_STATIC=true
    export STATIC_PATH="$SCRIPT_DIR/client/dist"
    $DENO_BIN run --allow-net --allow-read --allow-write --allow-env --allow-ffi server/main.ts
    ;;
esac
