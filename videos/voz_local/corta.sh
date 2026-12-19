#!/bin/bash
# corta la pausa final de un render v2 (voz ya limpia) y saca copia para celular
set -e
cd /home/user/rambutan-chiapas/videos
id=$1; S=/home/user/sc
fin=$(python3 -c "import json;d=json.load(open('public/voz/$id/tiempos.json'));print(round(d['palabras'][-1]['t']+d['palabras'][-1].get('d',0.5)+1.3,2))")
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $S/v2_$id.mp4)
corte=$(python3 -c "print(min($fin, $dur))")
ffmpeg -y -v error -i $S/v2_$id.mp4 -t $corte -af "afade=t=out:st=$(python3 -c "print($corte-0.6)"):d=0.6" -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 192k -movflags +faststart $S/v3_$id.mp4
ffmpeg -y -v error -i $S/v3_$id.mp4 -vf scale=720:-2 -c:v libx264 -preset veryfast -crf 26 -maxrate 2M -bufsize 4M -c:a aac -b:a 128k -movflags +faststart $S/v3_$id-cel.mp4
echo "CORTA_$id OK $corte de $dur"
