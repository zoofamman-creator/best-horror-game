#!/bin/sh
# Takes one screenshot of a ?shot=<name> scene with headless Chromium (software WebGL) at the contest size 1280x480.
# usage: tools/shoot.sh <name> [port]   -> writes /tmp-like scratch png, then converts to screenshots/<out>.jpg when asked
NAME="$1"; PORT="${2:-8123}"
CHROME=$(ls -d "$HOME"/.hermes/tools/chromium-*/chrome-linux64/chrome | head -1)
OUT="${SHOT_DIR:-$HOME/.hermes/cache/scratch}/shot-$NAME.png"
"$CHROME" --headless=new --no-sandbox --disable-gpu-sandbox --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader \
  --ignore-gpu-blocklist --hide-scrollbars --window-size=1280,480 --force-device-scale-factor=1 \
  --virtual-time-budget=6000 --enable-logging=stderr --v=0 \
  --screenshot="$OUT" "http://localhost:$PORT/index.html?shot=$NAME" 2>&1 | grep -i -E "console|error|uncaught" | head -12
echo "$OUT"
