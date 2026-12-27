#!/bin/bash
# listo.sh id: solo marca lista una voz si sus tiempos son de la última toma (si no, los subtítulos saldrían viejos)
cd /home/user/sc; for id; do T=/home/user/rambutan-chiapas/videos/public/voz/$id/tiempos.json
if (cd /home/user/rambutan-chiapas/videos; python3 /home/user/sc/subs.py | grep "^$id "); then echo "TODAVIA NO $id: subtítulos apretados antes de una pausa, corrige tiempos.json"; elif [ -f vc_$id/porrevisar ] && [ $T -nt vc_$id/toma.wav ]; then touch vc_$id/listo; echo "listo $id"; else echo "TODAVIA NO $id"; fi; done
