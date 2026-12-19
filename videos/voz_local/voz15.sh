#!/bin/bash
# parte 15: espera a que termine voces2, luego voz + tiempos + cues
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python
while pgrep -f "bash voces2.sh" >/dev/null; do sleep 30; done
id=secreto15; D=/home/user/sc/vn_$id
$PY -I voz_local/locutor.py src/guiones/$id.json $D --ref /home/user/sc/refvoz3.wav --emocion --seed 5 --hilos 3 > /home/user/sc/vn_$id.log 2>&1 || { echo "VOZ_$id FAIL"; exit 1; }
ffmpeg -y -v error -i $D/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3 || exit 1
$PY -I /home/user/sc/tiempos8.py src/guiones/$id.json $D public/voz/$id/tiempos.json > /home/user/sc/t2_$id.log 2>&1 || { echo "T2_$id FAIL"; exit 1; }
python3 /home/user/sc/sfxgen.py $id public/voz/$id/tiempos.json sfx/$id.json && echo "LISTO15 OK"
