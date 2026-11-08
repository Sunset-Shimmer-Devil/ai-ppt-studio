#!/bin/bash
# 停止 SlideCraft 的 API 与前端（按端口找进程，避免误杀其他服务）。
cd "$(dirname "$0")" || exit 1

stop_port() {
  local port="$1" name="$2"
  local pids
  pids=$(lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null)
  if [ -z "$pids" ]; then
    echo "· $name ($port) 未运行"
  else
    echo "→ 停止 $name ($port)：$pids"
    kill $pids 2>/dev/null
  fi
}

stop_port 5178 "前端"
stop_port 8787 "API"
rm -f .runtime/api.pid .runtime/web.pid
echo "已停止。"
if [ -t 0 ] && [ "${NO_WAIT:-0}" != "1" ]; then
  read -r -p "按回车关闭此窗口…" _
fi
