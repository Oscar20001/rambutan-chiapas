#!/bin/bash
# oidoab.sh: frases de aperturas ya elegidas que Whisper no oyó exactas
python3 - <<'P'
import json,glob
for f in sorted(glob.glob('/home/user/sc/vc_ab_*/lineas.json')):
    for i,x in enumerate(json.load(open(f))):
        for g in x['frases']:
            if g.get('sim',1)<.97: print(f.split('vc_ab_')[1].split('/')[0],i,round(g['sim'],2),g.get('oido','')[:120])
P
