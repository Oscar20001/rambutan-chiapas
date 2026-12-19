#!/bin/bash
# voz v4: 32 pasos, sin cambio de ritmo, elige la toma que no se cae ni se corta; luego tiempos + cues remapeados
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python
for id in "$@"; do
  D=/home/user/sc/vn4_$id
  cp public/voz/$id/tiempos.json /home/user/sc/tiempos_v3/$id.json; cp sfx/$id.json /home/user/sc/tiempos_v3/cues_$id.json
  $PY -I voz_local/locutor.py src/guiones/$id.json $D --ref /home/user/sc/refvoz3.wav --seed 5 --steps 32 --ritmo 0.08 --umbral 0.93 --intentos 4 --hilos 4 > /home/user/sc/vn4_$id.log 2>&1 || { echo "VOZ4_$id FAIL"; continue; }
  echo "VOZ4_$id HECHA"
done
