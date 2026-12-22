#!/bin/bash
# doble2.sh: voces en serie con un render a la vez; al acabar las voces, dos renders a la vez
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python; PC=/home/user/.venvs/chatter2/bin/python; S=/home/user/sc
COLA="cortoTacana34:43 rambutan10:44 cortoTacana35:45 cortoTacana36:46 rambutan11:47 cortoTacana37:48 cortoTacana38:49 rambutan12:50 cortoTacana39:52 cortoTacana40:53 rambutan13:51 cortoTacana41:54 cortoTacana42:55 rambutan14:56 cortoTacana43:58 cortoTacana44:59 rambutan15:57"
mkdir -p $S/hechos
obrero() { # toma el siguiente video con voz lista y sin render
  while :; do
    tomado=""
    for par in $COLA; do
      id=${par%:*}
      [ -f $S/vc_$id/listo ] || continue
      mkdir $S/hechos/$id 2>/dev/null || continue
      tomado=1; bash $S/render4.sh $id CortoTacana${par#*:}V; break
    done
    if [ -z "$tomado" ]; then [ -f $S/hechos/VOCES ] && return; sleep 10; fi
  done
}
obrero & 
for par in $COLA; do
  id=${par%:*}; D=$S/vc_$id
  [ -f $D/toma.wav ] || $PC -I voz_local/locutor.py src/guiones/$id.json $D --ref $S/refvoz3.wav --seed 5 --motor chatter --umbral 0.97 --intentos 6 --hilos $(pgrep -f bin/remotion >/dev/null && echo 2 || echo 4) --banco $S/banco_frases > $S/vc_$id.log 2>&1 || { echo "VOZ4_$id FAIL"; continue; }
  if [ ! -f $D/listo ]; then
    mkdir -p public/voz/$id; ffmpeg -y -v error -i $D/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3 && $PY -I $S/tiempos8.py src/guiones/$id.json $D public/voz/$id/tiempos.json > $S/t4_$id.log 2>&1 && python3 $S/sfxgen.py $id public/voz/$id/tiempos.json sfx/$id.json && touch $D/listo || { echo "T_$id FAIL"; continue; }
  fi
  echo "VOZ4_$id HECHA"
done
echo VOCES_LISTAS
touch $S/hechos/VOCES
obrero &
wait
echo DOBLE_FIN
