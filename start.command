#!/bin/bash
# SlideCraft 一键启动：API + 前端，已在运行则直接打开。
cd "$(dirname "$0")" || exit 1
mkdir -p .runtime

need_install=0
[ -d node_modules ] || need_install=1
[ -f node_modules/.bin/vite ] || need_install=1
[ -f node_modules/.bin/tsx ] || need_install=1
if [ "$need_install" = "1" ]; then
  echo "首次运行，正在安装依赖…"
  npm install || exit 1
fi

port_open() {
  curl -s -m 1 "http://127.0.0.1:$1$2" >/dev/null 2>&1
}

start_api() {
  if port_open 8787 /api/health; then
    echo "✓ API 已在运行 (8787)"
    return
  fi
  echo "→ 启动 API (8787)…"
  nohup node_modules/.bin/tsx server/index.ts > .runtime/api.log 2>&1 &
  echo $! > .runtime/api.pid
  for i in $(seq 1 40); do
    if port_open 8787 /api/health; then
      echo "✓ API 已就绪"
      return
    fi
    sleep 0.5
  done
  echo "✗ API 启动失败，日志：.runtime/api.log"
  tail -20 .runtime/api.log
  exit 1
}

start_web() {
  if port_open 5178 /; then
    echo "✓ 前端已在运行 (5178)"
    return
  fi
  echo "→ 启动前端 (5178)…"
  nohup node_modules/.bin/vite --host 127.0.0.1 --port 5178 > .runtime/web.log 2>&1 &
  echo $! > .runtime/web.pid
  for i in $(seq 1 40); do
    if port_open 5178 /; then
      echo "✓ 前端已就绪"
      return
    fi
    sleep 0.5
  done
  echo "✗ 前端启动失败，日志：.runtime/web.log"
  tail -20 .runtime/web.log
  exit 1
}

start_api
start_web

URL="http://127.0.0.1:5178"
echo ""
echo "SlideCraft 已启动：$URL"
if [ "${NO_OPEN:-0}" != "1" ]; then
  open "$URL"
fi
echo "关闭本窗口不会停止服务；需要停止请双击 stop.command。"
if [ -t 0 ] && [ "${NO_WAIT:-0}" != "1" ]; then
  echo ""
  read -r -p "按回车关闭此窗口…" _
fi
