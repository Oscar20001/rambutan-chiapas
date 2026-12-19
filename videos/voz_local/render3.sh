#!/bin/bash
# carril 2b: parte 15 y corto 10 cuando esté su rev_
cd /home/user/rambutan-chiapas/videos
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
SX=/home/user/.venvs/earshot/bin/python
while pgrep -f "bash render2.sh" >/dev/null; do sleep 20; done
for p in "secreto15 Secreto15V" "cortoTacana10 CortoTacana10V"; do
  set -- $p
  while [ ! -f /home/user/sc/rev_$1 ]; do sleep 20; done
  [ -f /home/user/sc/v2_$1.mp4 ] && continue
  npx remotion render src/index.ts $2 /home/user/sc/v2_$1-base.mp4 --gl=swangle --browser-executable=$B --concurrency=4 --crf=16 --timeout=240000 --log=error && \
  $SX -I sfx.py sfx/$1.json /home/user/sc/v2_$1-base.mp4 /home/user/sc/v2_$1.mp4 public/voz/$1/tiempos.json && echo "RENDER3_$1 OK" || echo "RENDER3_$1 FAIL"
done
