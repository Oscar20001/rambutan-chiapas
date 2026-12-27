#!/bin/bash
# rehaz0.sh id Comp a b: vuelve a armar un tramo ya hecho con el paquete corregido
cd /home/user/rambutan-chiapas/videos; TR=/home/user/sc/tramos_$1; a=$3
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npx remotion render $TR/paquete $2 $TR/rehecho_$a.mp4 --frames=$3-$4 --muted --gl=swangle --browser-executable=$B --concurrency=1 --crf=16 --timeout=240000 --log=error && mv $TR/rehecho_$a.mp4 $TR/$(printf %05d $a).mp4 && echo "REHECHO $1 $a"
