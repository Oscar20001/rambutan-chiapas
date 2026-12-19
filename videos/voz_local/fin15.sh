#!/bin/bash
# parte 15 tras corregir frases: mp3 + tiempos + cues; luego espera render2 y renderiza parte 15 y corto 10
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python; id=secreto15; D=/home/user/sc/vn_$id
ffmpeg -y -v error -i $D/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3 && \
$PY -I /home/user/sc/tiempos8.py src/guiones/$id.json $D public/voz/$id/tiempos.json > /home/user/sc/t2_$id.log 2>&1 && \
python3 /home/user/sc/sfxgen.py $id public/voz/$id/tiempos.json sfx/$id.json && touch /home/user/sc/rev_secreto15 && echo "FIX15 OK"
