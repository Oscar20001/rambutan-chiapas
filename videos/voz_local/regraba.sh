#!/bin/bash
# regraba.sh id...: vuelve a grabar las frases borradas de esas voces (borrar antes f_<línea>_<n>.*, toma.wav y porrevisar). Nunca junto a dos renders (6 GB).
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python; PC=/home/user/.venvs/chatter2/bin/python; S=/home/user/sc
for id; do D=$S/vc_$id
  $PC -I voz_local/locutor.py src/guiones/$id.json $D --ref $S/refvoz3.wav --seed ${SEM:-5} --motor chatter --umbral ${UMB:-0.97} --intentos 6 --hilos 2 --banco $S/banco_frases > $S/vc_$id.log 2>&1 &&
  ffmpeg -y -v error -i $D/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3 &&
  $PY -I $S/tiempos8.py src/guiones/$id.json $D public/voz/$id/tiempos.json > $S/t4_$id.log 2>&1 &&
  python3 $S/sfxgen.py $id public/voz/$id/tiempos.json sfx/$id.json && touch $D/porrevisar && echo "REGRABADA $id" || echo "FALLO $id"
done
