#!/bin/bash
# uso: render4.sh id Comp   -> v4_<id>.mp4 (pausa final recortada) y v4_<id>-cel.mp4
# El video se hace por tramos de 750 cuadros: la memoria de Chrome crece con el tiempo y así se libera en cada tramo.
cd /home/user/rambutan-chiapas/videos
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
SX=/home/user/.venvs/earshot/bin/python; S=/home/user/sc; id=$1; TR=$S/tramos_$id
mkdir -p $TR
N=$(python3 -c "import json,math;print(math.ceil(round((json.load(open('public/voz/$id/tiempos.json'))['fin']+2.5)*30,3)))")
[ -d $TR/paquete ] || npx remotion bundle src/index.ts --out-dir=$TR/paquete --log=error > /dev/null || { echo "RENDER4_$id FAIL paquete"; exit 1; }
: > $TR/lista.txt
for ((a=0; a<N; a+=250)); do
  b=$((a+249)); [ $b -ge $N ] && b=$((N-1))
  o=$TR/$(printf %05d $a).mp4
  if [ ! -f $o ]; then
    for intento in 1 2 3; do
      npx remotion render $TR/paquete $2 $TR/parcial_$a.mp4 --frames=$a-$b --muted --gl=swangle --browser-executable=$B --concurrency=2 --crf=16 --timeout=240000 --log=error && mv $TR/parcial_$a.mp4 $o && break
      echo "tramo $id $a intento $intento con error"; sleep 20
    done
  fi
  [ -f $o ] || { echo "RENDER4_$id FAIL tramo $a"; exit 1; }
  echo "file '$o'" >> $TR/lista.txt; echo "tramo $id $b/$N $(date +%T)"
done
while read -r _ f; do f=${f//\'/}; [ -s "$f" ] || { echo "RENDER4_$id FAIL falta $f"; exit 1; }; done < $TR/lista.txt
ffmpeg -y -v error -f concat -safe 0 -i $TR/lista.txt -i public/voz/$id/toma.mp3 -map 0:v -map 1:a -c:v copy -af apad -c:a aac -b:a 320k -shortest $S/v4_$id-base.mp4 || { echo "RENDER4_$id FAIL union"; exit 1; }
$SX -I sfx.py sfx/$id.json $S/v4_$id-base.mp4 $S/v4_$id-sfx.mp4 public/voz/$id/tiempos.json || { echo "SFX4_$id FAIL"; exit 1; }
fin=$(python3 -c "import json;d=json.load(open('public/voz/$id/tiempos.json'));print(round(d['palabras'][-1]['t']+d['palabras'][-1].get('d',0.5)+1.3,2))")
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $S/v4_$id-sfx.mp4)
corte=$(python3 -c "print(min($fin, $dur))")
ffmpeg -y -v error -i $S/v4_$id-sfx.mp4 -t $corte -af "afade=t=out:st=$(python3 -c "print($corte-0.6)"):d=0.6" -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 192k -movflags +faststart $S/v4_$id.mp4
ffmpeg -y -v error -i $S/v4_$id.mp4 -vf scale=720:-2 -c:v libx264 -preset veryfast -crf 26 -maxrate 2M -bufsize 4M -c:a aac -b:a 128k -movflags +faststart $S/v4_$id-cel.mp4
echo "RENDER4_$id OK $corte de $dur"
python3 -c "import sys; sys.exit(abs($dur - $N/30) > 0.5)" || { echo "RENDER4_$id FAIL dura $dur y debia durar $N cuadros; tramos conservados"; exit 1; }
# los tramos ya no hacen falta (unos 600 MB por video); si algo falló antes, el script salió y se conservan para reanudar
[ -s "$S/v4_$id.mp4" ] && [ -n "$id" ] && rm -r "$S/tramos_$id" && rm -f "$S/v4_$id-base.mp4" "$S/v4_$id-sfx.mp4"
