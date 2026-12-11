#!/usr/bin/env bash

ROOT="$(cd "$(dirname "$0")" && pwd)"
PIDFILE="$ROOT/data/sentinel.pid"

if [ ! -f "$PIDFILE" ]; then
    echo "No SENTINEL launcher PID recorded."
    exit 0
fi

PID="$(cat "$PIDFILE")"

if [[ "$PID" =~ ^[0-9]+$ ]] && kill -0 "$PID" 2>/dev/null; then

    CMD="$(ps -p "$PID" -o args=)"

    if [[ "$CMD" == *"$ROOT/web/app.py"* ]]; then
        kill -TERM "$PID"
        echo "SENTINEL NTA stopped."
    else
        echo "PID does not belong to SENTINEL. Not stopping it."
    fi

else
    echo "SENTINEL is not running."
fi

rm -f "$PIDFILE"
