#!/bin/bash
# rebob.sh id: 45 cuadros del maestro, del final al principio, para el rebobinado
S=/home/user/sc; id=$1; V=/home/user/rambutan-chiapas/videos; D=$V/public/apertura/$id; mkdir -p $D
fin=$(python3 -c "import json;print(json.load(open('$V/public/voz/$id/tiempos.json'))['inicios'][-1]-0.6)")
for n in $(seq 0 44); do t=$(python3 -c "print(round($fin*(1-$n/44)+0.05,2))"); echo "$(printf %02d $n) $t"; done | xargs -P4 -n2 sh -c "ffmpeg -y -v error -ss \$1 -i $S/maestros/$id.mp4 -frames:v 1 -q:v 3 $D/\$0.jpg"
ls $D | wc -l
