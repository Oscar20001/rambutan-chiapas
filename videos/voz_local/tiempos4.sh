#!/bin/bash
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python; id=$1; D=/home/user/sc/vn4_$id
ffmpeg -y -v error -i $D/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3 && \
$PY -I /home/user/sc/tiempos8.py src/guiones/$id.json $D public/voz/$id/tiempos.json > /home/user/sc/t4_$id.log 2>&1 && \
python3 /home/user/sc/remap.py /home/user/sc/tiempos_v3/$id.json public/voz/$id/tiempos.json /home/user/sc/tiempos_v3/cues_$id.json sfx/$id.json && echo "T4_$id OK"
