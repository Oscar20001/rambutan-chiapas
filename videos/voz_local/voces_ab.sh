#!/bin/bash
# voces_ab.sh id...: voces de las aperturas, una por una (la memoria no da para dos junto a una animación)
cd /home/user/sc; V=/home/user/rambutan-chiapas/videos
for v in 1 2 3; do for id; do
  [ -s vc_ab_$id/toma.wav ] && [ $V/public/voz/ab_$id/tiempos.json -nt vc_ab_$id/toma.wav ] && continue
  while pgrep -f 'locutor[.]py' > /dev/null; do sleep 3; done
  sed 's/^  while .*sleep 15; done$/  while [ $(free -m | awk "NR==2{print \\$7}") -lt 5200 ]; do sleep 5; done/' regraba.sh > regraba_ab.sh
  UMB=0.9 bash regraba_ab.sh ab_$id 2>/dev/null | tail -n 1
done; done
