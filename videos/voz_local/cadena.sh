#!/bin/bash
# cadena.sh id:modo:Comp ...  voz v4 -> tiempos -> render, en serie
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python; PC=/home/user/.venvs/chatter2/bin/python; S=/home/user/sc
for par in "$@"; do
  IFS=: read id modo comp <<< "$par"; D=$S/vc_$id
  if [ "$modo" = v ] && [ ! -f $S/tiempos_v3/$id.json ]; then cp public/voz/$id/tiempos.json $S/tiempos_v3/$id.json; cp sfx/$id.json $S/tiempos_v3/cues_$id.json; fi
  [ -f $D/toma.wav ] || $PC -I voz_local/locutor.py src/guiones/$id.json $D --ref $S/refvoz3.wav --seed 5 --motor chatter --umbral 0.97 --intentos 6 --hilos 4 --banco /home/user/sc/banco_frases > $S/vc_$id.log 2>&1 || { echo "VOZ4_$id FAIL"; continue; }
  echo "VOZ4_$id HECHA"
  if [ "$modo" = v ]; then bash $S/tiempos4.sh $id || { echo "T_$id FAIL"; continue; }
  else mkdir -p public/voz/$id; ffmpeg -y -v error -i $D/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3 && $PY -I $S/tiempos8.py src/guiones/$id.json $D public/voz/$id/tiempos.json > $S/t4_$id.log 2>&1 && python3 $S/sfxgen.py $id public/voz/$id/tiempos.json sfx/$id.json || { echo "T_$id FAIL"; continue; }; fi
  bash $S/render4.sh $id $comp
done
echo CADENA_FIN
