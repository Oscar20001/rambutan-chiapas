#!/bin/bash
# ayuda.sh id Comp: cuando sobra máquina, adelanta los tramos del final del mismo video que arma render4.sh
cd /home/user/rambutan-chiapas/videos
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
S=/home/user/sc; id=$1; TR=$S/tramos_$id
N=$(python3 -c "import json,math;print(math.ceil(round((json.load(open('public/voz/$id/tiempos.json'))['fin']+2.5)*30,3)))")
for ((a=((N-1)/250)*250; a>=250; a-=250)); do
  o=$TR/$(printf %05d $a).mp4; b=$((a+249)); [ $b -ge $N ] && b=$((N-1))
  [ -f $o ] && continue
  # render4 ya va en este tramo o en el anterior: no repetir trabajo
  act=$(pgrep -fa "remotion render $TR/paquete" | grep -o "parcial_[0-9]*" | grep -o "[0-9]*" | sort -n | tail -1)
  [ -z "$act" ] && break; [ $((a-250)) -le $act ] && break
  while [ $(free -m | awk 'NR==2{print $7}') -lt 5000 ] || [ $(pgrep -fc "chrome-headless-shell.*type=gpu") -gt 2 ]; do sleep 15; [ -d $TR ] || exit; done
  npx remotion render $TR/paquete $2 $TR/ayuda_$a.mp4 --frames=$a-$b --muted --gl=swangle --browser-executable=$B --concurrency=1 --crf=16 --timeout=240000 --log=error && [ ! -f $o ] && mv $TR/ayuda_$a.mp4 $o && echo "ayuda $id $a $(date +%T)"
done
echo "AYUDA_FIN $id"
