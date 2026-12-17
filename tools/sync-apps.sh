#!/bin/bash
# The game lives in its own folder; chocho.lol/tlv-mon/ is a copy of it. Run this after the game changed, then publish the site.
#   bash tools/sync-apps.sh
set -eu
HERE="$(cd "$(dirname "$0")/.." && pwd)"; GAME="${GAME:-$HERE/../02-sketches/tlv-mon}"; TO="$HERE/site/apps/tlv-mon"
[ -f "$GAME/index.html" ] || { echo "לא מצאתי את המשחק ב-$GAME"; exit 1; }
mkdir -p "$TO"
for f in index.html manifest.json js assets; do rsync -a --exclude '.DS_Store' --exclude '._*' "$GAME/$f" "$TO/"; done
echo "המשחק הועתק לאתר: $(find "$TO" -type f | wc -l | tr -d ' ') קבצים"
