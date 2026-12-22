#!/bin/bash
# uso: qac.sh N  -> espera render del cortoTacanaN, QA, voz, tira, copia celular
cd /home/user/sc; id=cortoTacana$1
for i in $(seq 1 57); do grep -q "RENDER4_$id\|$id FAIL" ${2:-cadena7.log} && break; sleep 10; done
grep "RENDER4_$id\|$id FAIL" ${2:-cadena7.log} || { echo PENDIENTE; exit 0; }
bash /home/user/rambutan-chiapas/videos/qa.sh v4_$id.mp4 2>&1 | tail -3
python3 -c "
import json;d=json.load(open('vn4_$id/lineas.json'))
for x in d:
  for f in x['frases']: print(round(f.get('sim',0),2), f.get('oido','')[:90])"
ffmpeg -loglevel error -y -i v4_$id.mp4 -vf "fps=1/2,scale=150:-1,tile=9x1" -frames:v 1 g$1.png
ffmpeg -loglevel error -y -ss 4 -t 6 -i v4_$id.mp4 -vf "fps=2,scale=120:-1,tile=12x1" -frames:v 1 c$1.png
ffmpeg -loglevel error -y -i v4_$id.mp4 -vf scale=720:-2 -c:v libx264 -crf 26 -preset veryfast -c:a aac -b:a 96k -movflags +faststart /mnt/project-files/redes/v2-2026-12-18/corto$1-celular.mp4
echo LISTO
