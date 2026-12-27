#!/bin/bash
# voces_ab.sh id...: voces de las aperturas, una por una; si Whisper no oye la frase exacta, prueba otra semilla (hasta 3)
cd /home/user/sc; V=/home/user/rambutan-chiapas/videos
sed 's/^  while .*sleep 15; done$/  while [ $(free -m | awk "NR==2{print \\$7}") -lt 6500 ]; do sleep 5; done/' regraba.sh > regraba_ab.sh
for id; do for sem in 5 9 17; do
  if [ ! -s vc_ab_$id/toma.wav ] || [ ! $V/public/voz/ab_$id/tiempos.json -nt vc_ab_$id/toma.wav ]; then
    rm -f vc_ab_$id/lineas.json; SEM=$sem UMB=0.95 bash regraba_ab.sh ab_$id >/dev/null 2>&1; fi
  m=$(bash oidoab.sh | grep "^$id " | grep -v "Tuxla\|tux la"); [ -z "$m" ] && { echo "bien $id"; break; }
  echo "otra vez $id ($sem): $m"
  [ -s vc_ab_$id/toma.wav ] || continue
  [ $sem = 17 ] && break
  D=desc_ab_${id}_$sem; mkdir -p $D; for l in $(echo "$m" | cut -d' ' -f2); do mv vc_ab_$id/f_${l}_* $D/; done; mv vc_ab_$id/toma.wav $D/
done; done
