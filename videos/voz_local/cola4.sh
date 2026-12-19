#!/bin/bash
# cola de voz v4 en orden de publicación. Uso: cola4.sh id:modo ...  (modo v=video existente con cues viejos, n=guion nuevo)
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python
while ! grep -q "VOZ4_cortoTacana4" /home/user/sc/voz4.log; do sleep 20; done
pkill -f "bash voz4.sh"; sleep 1; pkill -f "locutor.py src/guiones/cortoTacana5"
for par in "$@"; do
  id=${par%%:*}; modo=${par##*:}; D=/home/user/sc/vn4_$id
  if [ "$modo" = v ] && [ ! -f /home/user/sc/tiempos_v3/$id.json ]; then cp public/voz/$id/tiempos.json /home/user/sc/tiempos_v3/$id.json; cp sfx/$id.json /home/user/sc/tiempos_v3/cues_$id.json; fi
  $PY -I voz_local/locutor.py src/guiones/$id.json $D --ref /home/user/sc/refvoz3.wav --seed 5 --steps 32 --ritmo 0.08 --umbral 0.93 --intentos 4 --hilos 4 > /home/user/sc/vn4_$id.log 2>&1 || { echo "VOZ4_$id FAIL"; continue; }
  echo "VOZ4_$id HECHA"
done
