#!/bin/bash
# Uploads the site's pictures (clips/p, clips/t, clips/a) to the Cloudflare R2 bucket saved by set-r2-key.sh.
# Uploading to a public bucket PUBLISHES these pictures. Run it only after Chocho said yes.
#   bash tools/media/upload.sh            shows what would be uploaded, uploads nothing
#   bash tools/media/upload.sh --go       really uploads (only new or changed files; removes from the bucket what the site no longer uses)
set -u
HERE="$(cd "$(dirname "$0")/../.." && pwd)"; CONF="$HOME/.config/chocho/r2.env"
[ -f "$CONF" ] || { echo "אין עדיין פרטי R2 שמורים. קודם: bash tools/media/set-r2-key.sh"; exit 1; }
command -v rclone >/dev/null 2>&1 || { echo "חסר rclone. מתקינים עם: brew install rclone"; exit 1; }
# shellcheck disable=SC1090
. "$CONF"
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET" \
       RCLONE_CONFIG_R2_ENDPOINT="https://$R2_ACCOUNT.r2.cloudflarestorage.com" RCLONE_CONFIG_R2_REGION=auto RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
DRY="--dry-run"; [ "${1:-}" = "--go" ] && DRY=""
[ -n "$DRY" ] && echo "בדיקה בלבד, שום דבר לא עולה. להעלאה אמיתית: bash tools/media/upload.sh --go"
for d in p t a; do
  rclone sync "$HERE/clips/$d" "r2:$R2_BUCKET/clips/$d" $DRY --include "*.jpg" --include "*.webp" --transfers 16 --checkers 32 \
    --header-upload "Cache-Control: public, max-age=31536000, immutable" --stats-one-line --stats 5s 2>&1 | tail -3
done
[ -z "$DRY" ] && echo "הועלה. עכשיו כותבים את כתובת ה-bucket ב-content/site.json תחת media_base ובונים מחדש (node build.js)."
