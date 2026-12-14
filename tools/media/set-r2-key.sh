#!/bin/bash
# Saves the Cloudflare R2 details for the site's pictures, without ever showing a key on screen or in chat.
# Usage:  bash tools/media/set-r2-key.sh
# It asks for four things (the two keys are typed hidden), checks that they really open the bucket,
# and saves them OUTSIDE the project, in ~/.config/chocho/r2.env, readable only by you.
set -u
CONF="$HOME/.config/chocho/r2.env"
command -v rclone >/dev/null 2>&1 || { echo "חסר הכלי rclone (הוא זה שמעלה קבצים). מתקינים פעם אחת עם:  brew install rclone   ואז מריצים אותי שוב."; exit 1; }

echo ""
echo "1/4  Account ID של Cloudflare (מופיע בעמוד R2, מחרוזת של 32 תווים). מדביקים ו-Enter:"
read -r ACCOUNT; ACCOUNT="$(printf '%s' "$ACCOUNT" | tr -d '[:space:]')"
echo "2/4  שם ה-bucket (התיקייה בענן שיצרת, למשל chocho-media). מדביקים ו-Enter:"
read -r BUCKET; BUCKET="$(printf '%s' "$BUCKET" | tr -d '[:space:]')"
echo "3/4  Access Key ID. מדביקים ו-Enter (לא יופיע כלום על המסך, זה בכוונה):"
read -r -s KEYID; echo ""; KEYID="$(printf '%s' "$KEYID" | tr -d '[:space:]')"
echo "4/4  Secret Access Key. מדביקים ו-Enter (גם כאן לא יופיע כלום):"
read -r -s SECRET; echo ""; SECRET="$(printf '%s' "$SECRET" | tr -d '[:space:]')"
if [ ${#ACCOUNT} -lt 20 ] || [ -z "$BUCKET" ] || [ ${#KEYID} -lt 16 ] || [ ${#SECRET} -lt 30 ]; then echo "אחד מהפרטים קצר מדי. לא שמרתי כלום. נסה שוב."; exit 1; fi

export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_CONFIG_R2_ACCESS_KEY_ID="$KEYID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$SECRET" \
       RCLONE_CONFIG_R2_ENDPOINT="https://$ACCOUNT.r2.cloudflarestorage.com" RCLONE_CONFIG_R2_REGION=auto RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
if ! rclone lsf "r2:$BUCKET" --max-depth 1 >/dev/null 2>/tmp/r2-check.$$; then
  echo "Cloudflare לא פתח את ה-bucket עם הפרטים האלה. לא שמרתי כלום."; head -3 /tmp/r2-check.$$; rm -f /tmp/r2-check.$$; exit 1
fi
rm -f /tmp/r2-check.$$
mkdir -p "$(dirname "$CONF")"; umask 077
printf 'R2_ACCOUNT="%s"\nR2_BUCKET="%s"\nR2_KEY_ID="%s"\nR2_SECRET="%s"\n' "$ACCOUNT" "$BUCKET" "$KEYID" "$SECRET" > "$CONF"; chmod 600 "$CONF"
echo "הפרטים עובדים ונשמרו ב: $CONF  (מחוץ לפרויקט, רק אתה יכול לקרוא)."
echo "שום דבר עוד לא עלה. ההעלאה היא צעד נפרד: bash tools/media/upload.sh"
