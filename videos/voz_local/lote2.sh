#!/bin/bash
# lote.sh id...: por cada video espera su voz, baja el maestro, saca los cuadros del rebobinado, arma la apertura y la mide
S=/home/user/sc; V=/home/user/rambutan-chiapas/videos; cd $S
for id; do
  [ -s ap_$id.ok ] && continue; mkdir candado_ap_$id 2>/dev/null || continue
  until [ -s vc_ab_$id/toma.wav ] && [ $V/public/voz/ab_$id/tiempos.json -nt vc_ab_$id/toma.wav ]; do sleep 5; done
  while [ $(df --output=avail -m $S | tail -1) -lt 900 ]; do sleep 20; done
  if [ ! -s maestros/$id.mp4 ]; then u=$(awk -v i=$id '$1==i{print $2}' urls.txt); curl -sS -f -m 300 -o maestros/$id.tmp https://media.zernio.com/media/$u && mv maestros/$id.tmp maestros/$id.mp4 || { echo "FALLO $id bajada"; continue; }; fi
  [ -s $V/public/apertura/$id/44.jpg ] || bash rebob.sh $id > /dev/null
  bash apertura.sh $id 2>&1 | grep "OK\|FALLO"
  [ -s ap_$id.mp4 ] && bash qaap.sh $id > ap_$id.ok 2>&1; tail -n 5 ap_$id.ok
done
