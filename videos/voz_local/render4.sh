#!/bin/bash
# uso: render4.sh id Comp   -> v4_<id>.mp4 (pausa final recortada) y v4_<id>-cel.mp4
cd /home/user/rambutan-chiapas/videos
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
SX=/home/user/.venvs/earshot/bin/python; S=/home/user/sc; id=$1
npx remotion render src/index.ts $2 $S/v4_$id-base.mp4 --gl=swangle --browser-executable=$B --concurrency=4 --crf=16 --timeout=240000 --log=error || { echo "RENDER4_$id FAIL"; exit 1; }
$SX -I sfx.py sfx/$id.json $S/v4_$id-base.mp4 $S/v4_$id-sfx.mp4 public/voz/$id/tiempos.json || { echo "SFX4_$id FAIL"; exit 1; }
fin=$(python3 -c "import json;d=json.load(open('public/voz/$id/tiempos.json'));print(round(d['palabras'][-1]['t']+d['palabras'][-1].get('d',0.5)+1.3,2))")
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $S/v4_$id-sfx.mp4)
corte=$(python3 -c "print(min($fin, $dur))")
ffmpeg -y -v error -i $S/v4_$id-sfx.mp4 -t $corte -af "afade=t=out:st=$(python3 -c "print($corte-0.6)"):d=0.6" -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 192k -movflags +faststart $S/v4_$id.mp4
ffmpeg -y -v error -i $S/v4_$id.mp4 -vf scale=720:-2 -c:v libx264 -preset veryfast -crf 26 -maxrate 2M -bufsize 4M -c:a aac -b:a 128k -movflags +faststart $S/v4_$id-cel.mp4
echo "RENDER4_$id OK $corte de $dur"
