#!/bin/bash
# graba todos los guiones pendientes con Chatterbox (carpetas vc_<id>)
cd /home/user/rambutan-chiapas/videos
for id in cortoTacana31 cortoTacana32 cortoTacana33 cortoTacana34 rambutan10 cortoTacana35 cortoTacana36 rambutan11 cortoTacana37 cortoTacana38; do D=/home/user/sc/vc_$id
[ -f $D/toma.wav ] || /home/user/.venvs/chatter2/bin/python -I voz_local/locutor.py src/guiones/$id.json $D --ref /home/user/sc/refvoz3.wav --motor chatter --umbral 0.97 --intentos 4 --hilos 2 --banco /home/user/sc/banco_frases > /home/user/sc/vc_$id.log 2>&1; [ -f $D/toma.wav ] && echo "VC_$id OK" || echo "VC_$id FALLA"; done; echo VOCES_FIN
