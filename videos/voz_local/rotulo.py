# rotulo.py apertura.json tiempos.json: si un rótulo sale con la última palabra casi no se alcanza a leer; lo adelanta para que dure 1.1 s o más
import json, sys
j, t = (json.load(open(a)) for a in sys.argv[1:3]); fin = t['inicios'][1]; P = [p for p in t['palabras'] if p['t'] < fin]
for r in j['rotulos']:
    i = next((k for k, p in enumerate(P) if p['w'] == r['w'].lower()), None)
    if r['l'] != 0 or i is None or P[i]['t'] <= fin - 1.1: continue
    usadas = {q['w'].lower() for q in j['rotulos'] if q is not r}
    c = [k for k in range(1, i) if P[k]['t'] <= fin - 1.1 and P[k]['w'] not in usadas and all(P[m]['w'] != P[k]['w'] for m in range(k))]
    if c: print('rótulo', r['texto'], r['w'], '->', P[c[-1]]['w']); r['w'] = P[c[-1]]['w']
json.dump(j, open(sys.argv[1], 'w'), ensure_ascii=False)
