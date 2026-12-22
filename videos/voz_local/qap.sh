#!/bin/bash
# uso: qap.sh id log N -> QA de una parte larga, voz, tira, copia celular
cd /home/user/sc; id=$1
grep "RENDER4_$id\|$id FAIL" $2 || { echo PENDIENTE; exit 0; }
bash /home/user/rambutan-chiapas/videos/qa.sh v4_$id.mp4 2>&1 | tail -3
python3 -c "
import json;d=json.load(open('vn4_$id/lineas.json'))
for x in d:
  for f in x['frases']: print(round(f.get('sim',0),2), f.get('oido','')[:100])"
ffmpeg -loglevel error -y -i v4_$id.mp4 -vf "fps=1/4,scale=150:-1,tile=10x2" -frames:v 1 g_$id.png
ffmpeg -loglevel error -y -i v4_$id.mp4 -vf scale=720:-2 -c:v libx264 -crf 26 -preset veryfast -c:a aac -b:a 96k -movflags +faststart /mnt/project-files/redes/v2-2026-12-18/rambutan-parte$3-celular.mp4
echo LISTO
