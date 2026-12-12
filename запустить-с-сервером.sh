#!/usr/bin/env bash
# Открыть сайт через локальный сервер — по адресу http://localhost:8000
#
# Зачем это нужно:
#   - можно посмотреть сайт с телефона (адрес покажет скрипт)
#   - работает так же, как настоящий сайт в интернете
#
# Для обычного просмотра на этом компьютере сервер не нужен —
# проще запустить «открыть-сайт.sh».

cd "$(dirname "$0")" || exit 1

PORT=8000
while ss -ltn 2>/dev/null | grep -q ":$PORT "; do
  PORT=$((PORT + 1))
done

python3 -m http.server "$PORT" --bind 0.0.0.0 >/dev/null 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null' EXIT

sleep 1
xdg-open "http://localhost:$PORT" >/dev/null 2>&1

IP=$(hostname -I 2>/dev/null | awk '{print $1}')

echo ""
echo "  Сайт открыт в браузере."
echo ""
echo "  На этом компьютере:  http://localhost:$PORT"
if [ -n "$IP" ]; then
  echo "  С телефона (в той же сети):  http://$IP:$PORT"
fi
echo ""
echo "  Чтобы остановить — закройте это окно терминала или нажмите Ctrl+C."
echo ""

wait $SERVER_PID
