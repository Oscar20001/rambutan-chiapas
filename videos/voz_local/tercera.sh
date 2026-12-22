#!/bin/bash
# tercera.sh: serie "Chiapas desde el cielo". Voces en serie en cuanto quede un solo render viejo; renders al terminar la cola anterior.
cd /home/user/rambutan-chiapas/videos
PY=/home/user/.venvs/voz/bin/python; PC=/home/user/.venvs/chatter2/bin/python; S=/home/user/sc; H=$S/hechos3
COLA="cielo1:60 cortoTacana45:63 cortoTacana46:64 cielo2:61 cortoTacana47:65 cortoTacana48:66 cielo3:62 cortoTacana49:67 cortoTacana50:68 cielo4:69 cortoTacana51:73 cortoTacana52:74 cielo5:70 cortoTacana53:75 cortoTacana54:76 cielo6:71 cortoTacana55:77 cortoTacana56:78 cielo7:72 cortoTacana57:79 cortoTacana58:80"
mkdir -p $H
viejos() { pgrep -fc "bash (doble2|segunda).sh"; }
obrero() { # $1: cuántos obreros viejos se toleran al empezar
  while [ $(viejos) -gt $1 ]; do sleep 10; done
  while :; do
    tomado=""
    for par in $COLA; do
      id=${par%:*}
      [ -f $S/vc_$id/listo ] || continue
      mkdir $H/$id 2>/dev/null || continue
      tomado=1; bash $S/render4.sh $id CortoTacana${par#*:}V; break
    done
    if [ -z "$tomado" ]; then [ -f $H/VOCES ] && return; sleep 10; fi
  done
}
obrero 0 &
for par in $COLA; do
  id=${par%:*}; D=$S/vc_$id
  while [ $(viejos) -gt 1 ]; do sleep 5; done   # la voz ocupa 6 GB: nunca junto a dos renders
  [ -f $D/toma.wav ] || $PC -I voz_local/locutor.py src/guiones/$id.json $D --ref $S/refvoz3.wav --seed 5 --motor chatter --umbral 0.97 --intentos 6 --hilos 2 --banco $S/banco_frases > $S/vc_$id.log 2>&1 || { echo "VOZ4_$id FAIL"; continue; }
  if [ ! -f $D/listo ]; then
    mkdir -p public/voz/$id; ffmpeg -y -v error -i $D/toma.wav -af loudnorm=I=-18:TP=-1.5:LRA=11 -ar 44100 -b:a 192k public/voz/$id/toma.mp3 && $PY -I $S/tiempos8.py src/guiones/$id.json $D public/voz/$id/tiempos.json > $S/t4_$id.log 2>&1 && python3 $S/sfxgen.py $id public/voz/$id/tiempos.json sfx/$id.json && touch $D/porrevisar || { echo "T_$id FAIL"; continue; }
  fi
  echo "VOZ4_$id HECHA"
done
echo VOCES_LISTAS
touch $H/VOCES_GRABADAS
while [ ! -f $H/VOCES ]; do sleep 10; done; obrero 0 &
wait; echo TERCERA_FIN
