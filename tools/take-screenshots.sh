#!/bin/sh
# Takes the screenshots listed in shots.json from the real game with headless Chromium, 1280x800 each, and saves
# them as JPEGs in screenshots/. Needs `node serve.ts` (or any static server on game/) running on the port given.
# usage: tools/take-screenshots.sh [port]
PORT="${1:-8123}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
CHROME=$(ls -d "$HOME"/.hermes/tools/chromium-*/chrome-linux64/chrome | head -1)
TMP="${TMPDIR:-/tmp}"
for NAME in seen lure death escape title; do
  "$CHROME" --headless=new --no-sandbox --hide-scrollbars --window-size=1280,800 --force-device-scale-factor=1 \
    --virtual-time-budget=4000 --enable-logging=stderr --v=0 \
    --screenshot="$TMP/lampblack-$NAME.png" "http://localhost:$PORT/index.html?shot=$NAME&bolt=1" 2>&1 | grep -i -E "console|uncaught|error" | grep -v -i -E "dbus|gpu|vaapi|gcm|registration" | head -8
done
python3 - "$TMP" "$HERE/screenshots" <<'PY'
import sys
from PIL import Image
tmp, out = sys.argv[1], sys.argv[2]
for index, name in enumerate(["seen", "lure", "death", "escape"], start=1):
    Image.open(f"{tmp}/lampblack-{name}.png").convert("RGB").save(f"{out}/{index}-{name}.jpg", quality=88, optimize=True)
    print(f"{out}/{index}-{name}.jpg")
PY
