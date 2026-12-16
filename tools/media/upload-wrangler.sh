#!/bin/bash
# Uploads the site's pictures (clips/p, clips/t, clips/m, clips/a, clips/h) to the Cloudflare R2 bucket with Cloudflare's own tool, wrangler.
# No key or token is ever typed or stored by this script: wrangler signs in through the browser once (npx wrangler login).
# Uploading to the public bucket PUBLISHES these pictures. Run it only after Chocho said yes.
#   bash tools/media/upload-wrangler.sh            shows how many files are new or changed, uploads nothing
#   bash tools/media/upload-wrangler.sh --go       really uploads them (8 at a time)
# It remembers what went up in ~/.config/chocho/r2-uploaded.txt (path, size, date), so a second run sends only new or changed files.
# It does not delete anything from the bucket.
# ONLY_IDS=/path/to/ids.txt limits a run to the pictures whose names are listed there (one id per line).
set -u
HERE="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$HERE" || exit 1
BUCKET="${R2_BUCKET:-chocho-media}"
W="${WRANGLER:-npx --yes wrangler@4}"
STATE="$HOME/.config/chocho/r2-uploaded.txt"; mkdir -p "$(dirname "$STATE")"; touch "$STATE"
TODO="$(mktemp)"; trap 'rm -f "$TODO"' EXIT
for d in p t m a h; do
  for f in clips/$d/*.jpg clips/$d/*.webp; do
    [ -f "$f" ] || continue
    if [ -n "${ONLY_IDS:-}" ]; then n="$(basename "$f")"; grep -qxF "${n%.*}" "$ONLY_IDS" || continue; fi   # ONLY_IDS=<file with one picture id per line>: send only those
    line="$f $(stat -f '%z %m' "$f")"
    grep -qxF "$line" "$STATE" || echo "$f" >> "$TODO"
  done
done
# PAGE=<name>: send the media of one of his own pages (clips/x/<name>/) instead of the pictures
if [ -n "${PAGE:-}" ]; then : > "$TODO"; find "clips/x/$PAGE" -type f ! -name '.*' | while IFS= read -r f; do grep -qxF "$f $(stat -f '%z %m' "$f")" "$STATE" || echo "$f" >> "$TODO"; done; fi
N=$(wc -l < "$TODO" | tr -d ' ')
echo "$N קבצים חדשים או ששונו (מתוך clips/p, clips/t, clips/a)."
[ "${1:-}" = "--go" ] || { echo "בדיקה בלבד, שום דבר לא עלה. להעלאה אמיתית: bash tools/media/upload-wrangler.sh --go"; exit 0; }
[ "$N" -gt 0 ] || { echo "אין מה להעלות."; exit 0; }

put() {
  f="$1"
  case "$f" in *.webp) ct=image/webp ;; *.mp4) ct=video/mp4 ;; *.mp3) ct=audio/mpeg ;; *.woff2) ct=font/woff2 ;; *) ct=image/jpeg ;; esac
  for try in 1 2 3; do
    if $W r2 object put "$BUCKET/$f" --file "$f" --remote --content-type "$ct" \
         --cache-control "public, max-age=31536000, immutable" >/dev/null 2>&1; then
      echo "$f $(stat -f '%z %m' "$f")" >> "$STATE"; echo "ok $f"; return 0
    fi
    sleep $((try * 3))
  done
  echo "FAILED $f"
}
export -f put; export W BUCKET STATE
xargs -P 8 -I{} bash -c 'put "$@"' _ {} < "$TODO"
echo "סיום. $(grep -c . "$STATE") קבצים רשומים כמועלים."
