#!/bin/bash
# remezcla.sh id: rehace solo los efectos de un video ya armado (misma imagen y misma voz)
cd /home/user/rambutan-chiapas/videos; S=/home/user/sc; id=$1; T=$S/mz_$id; mkdir -p $T
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $S/v4_$id.mp4)
ffmpeg -y -v error -i $S/v4_$id.mp4 -i public/voz/$id/toma.mp3 -map 0:v -map 1:a -c:v copy -af apad -c:a aac -b:a 320k -t $D $T/base.mp4 &&
/home/user/.venvs/earshot/bin/python -I sfx.py sfx/$id.json $T/base.mp4 $T/sfx.mp4 public/voz/$id/tiempos.json &&
ffmpeg -y -v error -i $T/sfx.mp4 -t $D -af "afade=t=out:st=$(python3 -c "print($D-0.6)"):d=0.6" -c:v copy -c:a aac -b:a 192k -movflags +faststart $T/final.mp4 &&
mv $T/final.mp4 $S/v4_$id.mp4 && rm $T/base.mp4 $T/sfx.mp4 &&
ffmpeg -y -v error -i $S/v4_$id.mp4 -vf scale=720:-2 -c:v libx264 -preset veryfast -crf 26 -maxrate 2M -bufsize 4M -c:a aac -b:a 128k -movflags +faststart $S/v4_$id-cel.mp4 && echo "REMEZCLA $id OK"
