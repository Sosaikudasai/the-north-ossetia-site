#!/usr/bin/env bash
# Открыть сайт The North Ossetia в браузере.
# Никакого сервера не нужно — просто открывается файл index.html.

cd "$(dirname "$0")" || exit 1
xdg-open "index.html" >/dev/null 2>&1
