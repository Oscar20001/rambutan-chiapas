#!/usr/bin/env python3
# foley.py [id...]: pone el sonido real de lo que se ve (morder, cortar, sembrar, pelar…) justo en la palabra que lo dice.
# Se puede repetir: primero quita lo que puso antes. Los sonidos son de earshot (tomas nuevas de grabaciones de dominio público).
import json, sys, os, unicodedata
V = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
# id: [(palabra, número de aparición, sonido, ganancia)]; un sonido "amb:x" dura los segundos del quinto dato
MAPA = {
    'rambutan14': [('comes', 1, 'mordida', -13), ('siembra', 1, 'tierra', -12), ('injerto', 1, 'corte', -11), ('madre', 1, 'hojas', -15)],
    'rambutan15': [('dentro', 1, 'rebana', -13), ('abeja', 1, 'amb:abejas', -18, 4.0), ('velas', 1, 'cerillo', -13), ('kilos', 1, 'caen', -21), ('lluvia', 1, 'amb:lluvia', -20, 4.0)],
    'cortoTacana41': [('telas', 1, 'manta', -13), ('negra', 1, 'tela', -13)],
    'cortoTacana43': [('siembras', 1, 'tierra', -11), ('injertados', 1, 'corte', -11)],
    'cortoTacana44': [('flor', 1, 'amb:abejas', -19, 4.0), ('meses', 1, 'pagina', -13)],
    'cortoTacana17': [('semilla', 1, 'rebana', -13), ('pulpa', 2, 'mordida', -14)],
    'cortoTacana18': [('dedos', 1, 'dedo', -11), ('pela', 1, 'cascara', -13)],
    'cortoTacana19': [('amarillos', 1, 'hojas', -15)],
    'cortoTacana20': [('huevo', 1, 'mesa', -11), ('racimos', 1, 'hojas', -15)],
    'cortoTacana21': [('quitas', 1, 'cascara', -12), ('jugosa', 1, 'mordida', -13)],
    'cortoTacana22': [('cultivamos', 1, 'hojas', -15)],
    'cortoTacana23': [('cortas', 1, 'corte', -11), ('cosecha', 1, 'hojas', -15)],
    'cortoTacana24': [('agua', 1, 'gota', -10)],
    'cortoTacana25': [('cientifico', 1, 'pagina', -13), ('nephelium', 1, 'pagina', -14)],
    'cortoTacana26': [('arbol', 1, 'hojas', -23)],
    'cortoTacana27': [('corta', 1, 'corte', -12), ('roja', 1, 'hojas', -15)],
    'cortoTacana28': [('comes', 1, 'mordida', -13), ('pulpa', 1, 'rebana', -14)],
    'cortoTacana29': [('corta', 1, 'corte', -11)],
    'cortoTacana30': [('mil', 1, 'caen', -21)],
    'cortoTacana56': [('trono', 1, 'tambor', -14), ('crece', 1, 'hojas', -15)],
    'mexico1': [('monterrey', 1, 'amb:viento', -21, 3.5), ('mexico', 1, 'pagina', -15), ('crece', 1, 'hojas', -15)],
    'mexico2': [('humo', 1, 'volcan', -17), ('desperto', 1, 'volcan', -13), ('pueblos', 1, 'campana', -19), ('crece', 1, 'hojas', -16)],
    'mexico3': [('estrella', 1, 'amb:grillos', -19, 3.5), ('barcos', 1, 'amb:olas', -17, 4.5), ('erupcion', 1, 'volcan', -15), ('hielo', 1, 'amb:viento', -17, 3.5), ('crece', 1, 'hojas', -16)],
    'mexico4': [('lava', 1, 'amb:lava', -15, 4), ('agave', 1, 'pasto', -14)],
    'mexico5': [('minas', 1, 'tierra', -13), ('tren', 1, 'tren', -15), ('abismo', 1, 'amb:viento', -15, 3), ('crece', 1, 'hojas', -16)],
    'mexico6': [('gente', 1, 'marcha', -18), ('copal', 1, 'chispa', -16), ('tlaloc', 1, 'trueno', -14), ('lluvias', 1, 'amb:lluvia', -18, 5), ('crece', 1, 'hojas', -16)],
    'cortoTacana61': [('humo', 1, 'volcan', -15)],
    'cortoTacana62': [('goyo', 1, 'campana', -18), ('desperto', 1, 'volcan', -15)],
    'cortoTacana63': [('volcan', 1, 'amb:viento', -17, 3.5)],
    'cortoTacana64': [('estrella', 2, 'amb:grillos', -18, 3), ('mar', 1, 'amb:olas', -17, 4)],
    'cortoTacana65': [('agave', 1, 'pasto', -14)],
    'cortoTacana66': [('lava', 1, 'amb:lava', -15, 3.5)],
    'cortoTacana67': [('cobre', 1, 'amb:viento', -17, 3.5)],
    'cortoTacana68': [('tren', 1, 'tren', -16), ('chepe', 1, 'tren', -17), ('abismo', 1, 'amb:viento', -16, 3)],
    'cortoTacana69': [('volcan', 1, 'gota', -13)],
    'cortoTacana70': [('tlaloc', 1, 'trueno', -14), ('lluvia', 1, 'amb:lluvia', -18, 3.5)],
    'cortoTacana58': [('erupcion', 1, 'tierra', -15), ('crece', 1, 'hojas', -15)],
}
PICO = {'mordida': .22, 'corte': .06, 'cerillo': .03, 'tierra': .05, 'cascara': .11, 'rebana': .30, 'tela': .32, 'manta': .24}
norm = lambda s: ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if c.isalpha())
for id in sys.argv[1:] or MAPA:
    if id not in MAPA: continue
    pal = json.load(open(f'{V}/public/voz/{id}/tiempos.json'))['palabras']
    f = f'{V}/sfx/{id}.json'
    cues = [c for c in json.load(open(f)) if not (len(c) > 4 and c[4] == 'foley')]
    for p, n, s, g, *d in MAPA[id]:
        t = [x for x in pal if norm(x['w'] if isinstance(x, dict) else x[0]) == norm(p)]
        if len(t) < n: sys.exit(f'{id}: no encuentro "{p}" #{n}')
        t = t[n - 1]; t = float(next(t[k] for k in ('t', 's') if k in t) if isinstance(t, dict) else t[1])
        cues.append([s, round(max(0, t - .3), 2), g, round(t + d[0], 2), 'foley'] if s.startswith('amb:') else ['fx:' + s, round(max(0, t - PICO.get(s, 0)), 2), g - 3, 0, 'foley'])
    # suspenso: latido mientras piensan y una subida que termina justo en la respuesta
    reloj = next((c[1] for c in cues if c[0] == 'time-clock'), None)
    golpe = next((c[1] for c in cues if c[0] == 'cinematic-drum-big'), None)
    if reloj is not None and golpe:
        cues += [['fx:latido', round(reloj, 2), -15, 0, 'foley'], ['fx:subida', round(golpe - 2.44, 2), -16, 0, 'foley']]
    json.dump(cues, open(f, 'w'), ensure_ascii=False)
    print(id, [c[:2] for c in cues if len(c) > 4])
