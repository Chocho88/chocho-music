#!/bin/zsh
# Cut anime clips to every beat listed in moods.json, with BeatLife's own sequencer.
# Usage: tools/beatlife/sequence_all.sh [path to beatlife]   (skips beats that already have a sequence unless FORCE=1)
HERE="${0:A:h}"
BL="${1:-$HERE/../../../beatlife}"
cd "$BL" || exit 1
python3 - "$HERE/moods.json" <<'PY' > /tmp/claude-bl-jobs.$$ 
import json,sys,zlib
m=json.load(open(sys.argv[1]))
for k,v in m.items():
    if k.startswith('_'): continue
    seed=zlib.crc32(k.encode())%7+1
    print(f"{k}\t{v}\t{seed}")
PY
one() {
  local beat="$1" mood="$2" seed="$3"
  if [[ -z "$FORCE" && -f "data/anime/sequences/$beat.json" ]]; then echo "skip $beat"; return; fi
  if [[ "$mood" == world:* ]]; then
    .venv/bin/beatlife anime sequence "$beat" --mood off --theme "${mood#world:}" --seed "$seed" > "data/anime/logs/seq-$beat.log" 2>&1
  else
    .venv/bin/beatlife anime sequence "$beat" --mood "$mood" --seed "$seed" > "data/anime/logs/seq-$beat.log" 2>&1
  fi
  echo "$beat $mood $? $(tail -4 data/anime/logs/seq-$beat.log | head -1)"
}
mkdir -p data/anime/logs
while IFS=$'\t' read -r beat mood seed; do
  one "$beat" "$mood" "$seed" &
  while (( $(jobs -r | wc -l) >= 3 )); do sleep 1; done
done < /tmp/claude-bl-jobs.$$
wait
rm -f /tmp/claude-bl-jobs.$$
echo ALL-DONE
