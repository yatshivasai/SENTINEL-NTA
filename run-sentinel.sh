#!/usr/bin/env bash

set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
URL="http://127.0.0.1:5055"

mkdir -p "$ROOT/data"

if ! curl -fsS "$URL/api/status" >/dev/null 2>&1; then

    "$ROOT/.venv/bin/python" "$ROOT/web/app.py" \
        >> "$ROOT/data/sentinel.log" 2>&1 &

    echo $! > "$ROOT/data/sentinel.pid"

    for attempt in $(seq 1 40); do

        if curl -fsS "$URL/api/status" >/dev/null 2>&1; then
            break
        fi

        sleep 0.5
    done

fi

if ! curl -fsS "$URL/api/status" >/dev/null 2>&1; then
    echo "SENTINEL NTA failed to start."
    exit 1
fi

for browser in chromium chromium-browser google-chrome; do

    if command -v "$browser" >/dev/null 2>&1; then
        "$browser" --app="$URL" >/dev/null 2>&1 &
        exit 0
    fi

done

xdg-open "$URL"
