#!/bin/bash
# cambia la voz de un video ya renderizado por la voz limpia (vs_<id>), mezcla efectos y corta la pausa final
set -e
cd /home/user/rambutan-chiapas/videos
id=$1; S=/home/user/sc
ffmpeg -y -v error -i $S/vs_$id/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3
ffmpeg -y -v error -i $S/v2_$id-base.mp4 -i public/voz/$id/toma.mp3 -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest $S/v3_$id-base.mp4
/home/user/.venvs/earshot/bin/python -I sfx.py sfx/$id.json $S/v3_$id-base.mp4 $S/v3_$id-mix.mp4 public/voz/$id/tiempos.json >/dev/null
fin=$(python3 -c "import json;d=json.load(open('public/voz/$id/tiempos.json'));print(round(d['palabras'][-1]['t']+d['palabras'][-1].get('d',0.5)+1.3,2))")
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $S/v3_$id-mix.mp4)
corte=$(python3 -c "print(min($fin, $dur))")
ffmpeg -y -v error -i $S/v3_$id-mix.mp4 -t $corte -af "afade=t=out:st=$(python3 -c "print($corte-0.6)"):d=0.6" -c:v libx264 -preset medium -crf 18 -c:a aac -b:a 192k -movflags +faststart $S/v3_$id.mp4
ffmpeg -y -v error -i $S/v3_$id.mp4 -vf scale=720:-2 -c:v libx264 -preset veryfast -crf 26 -maxrate 2M -bufsize 4M -c:a aac -b:a 128k -movflags +faststart $S/v3_$id-cel.mp4
echo "REVOZ_$id OK $corte de $dur"
