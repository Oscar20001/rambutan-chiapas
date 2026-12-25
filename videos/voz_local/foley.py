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
    'mexico6': [('gente', 1, 'marcha', -18), ('buzos', 1, 'amb:burbujas', -15, 5.5), ('tlaloc', 1, 'trueno', -14), ('lluvias', 1, 'amb:lluvia', -18, 5), ('crece', 1, 'hojas', -16)],
    'cortoTacana61': [('humo', 1, 'volcan', -15)],
    'cortoTacana62': [('goyo', 1, 'campana', -18), ('desperto', 1, 'volcan', -15)],
    'cortoTacana63': [('volcan', 1, 'amb:viento', -17, 3.5)],
    'cortoTacana64': [('estrella', 2, 'amb:grillos', -18, 3), ('mar', 1, 'amb:olas', -17, 4)],
    'cortoTacana65': [('agave', 1, 'pasto', -14)],
    'cortoTacana66': [('lava', 1, 'amb:lava', -15, 3.5)],
    'cortoTacana67': [('cobre', 1, 'amb:viento', -17, 3.5)],
    'cortoTacana68': [('tren', 1, 'tren', -16), ('chepe', 1, 'tren', -17), ('abismo', 1, 'amb:viento', -16, 3)],
    'cortoTacana69': [('volcan', 1, 'gota', -13)],
    'cortoTacana70': [('tlaloc', 1, 'trueno', -14), ('lluvia', 1, 'amb:lluvia', -20, 1.2), ('encontraron', 1, 'amb:burbujas', -15, 3.4)],
    'volcan1': [('milpa', 1, 'pasto', -14), ('humo', 1, 'volcan', -17), ('treinta', 1, 'volcan', -12), ('lava', 1, 'amb:lava', -14, 4.5), ('iglesia', 1, 'campana', -18), ('crece', 1, 'hojas', -16)],
    'volcan2': [('princesa', 1, 'amb:fuego', -22, 5), ('arrodillo', 1, 'amb:fuego', -20, 3.5), ('montana', 1, 'amb:viento', -18, 4), ('humo', 1, 'volcan', -16), ('crece', 1, 'hojas', -16)],
    'volcan3': [('erupcion', 1, 'volcan', -13), ('cima', 1, 'volcan', -11), ('lava', 1, 'amb:lava', -14, 4), ('fruta', 1, 'hojas', -16)],
    'volcan4': [('mujer', 1, 'relincho', -21), ('falda', 1, 'manta', -12), ('lluvia', 1, 'amb:lluvia', -17, 4), ('lluvia', 2, 'amb:lluvia', -19, 4), ('crece', 1, 'hojas', -16)],
    'volcan5': [('magma', 1, 'amb:lava', -19, 3), ('desierto', 1, 'amb:viento', -17, 4), ('astronautas', 2, 'marcha', -19), ('estallo', 1, 'volcan', -11), ('llueve', 2, 'amb:lluvia', -19, 4)],
    'volcan6': [('magma', 1, 'amb:lava', -19, 2.5), ('agua', 1, 'volcan', -12), ('tunel', 1, 'gota', -12), ('lago', 1, 'amb:olas', -20, 3), ('blanco', 1, 'amb:viento', -17, 3.5), ('crecer', 1, 'hojas', -16)],
    'cortoTacana71': [('milpa', 1, 'pasto', -13)],
    'cortoTacana72': [('lava', 1, 'amb:lava', -14, 4), ('torre', 1, 'campana', -17)],
    'cortoTacana73': [('montana', 1, 'amb:viento', -17, 4)],
    'cortoTacana74': [('princesa', 1, 'amb:fuego', -22, 4.5), ('humo', 1, 'volcan', -15)],
    'cortoTacana75': [('volcan', 1, 'amb:viento', -17, 3.5)],
    'cortoTacana76': [('erupcion', 1, 'volcan', -12)],
    'cortoTacana77': [('falda', 1, 'manta', -12)],
    'cortoTacana78': [('lluvia', 2, 'amb:lluvia', -17, 4)],
    'cortoTacana79': [('desierto', 1, 'amb:viento', -17, 4)],
    'cortoTacana80': [('crater', 1, 'amb:viento', -17, 4)],
    'cortoTacana81': [('valle', 1, 'amb:viento', -18, 3.5)],
    'cortoTacana82': [('tunel', 1, 'gota', -12)],
    'maya1': [('manos', 1, 'bote', -10), ('pelota', 2, 'bote', -9), ('cadera', 1, 'cadera', -9), ('arbol', 1, 'corte', -13), ('ganar', 1, 'vitores', -16), ('chichen', 1, 'amb:viento', -19, 4), ('rambutan', 1, 'hojas', -16), ('avispas', 1, 'amb:avispas', -20, 2.5)],
    'maya2': [('avispas', 1, 'amb:avispas', -18, 2.5), ('libro', 1, 'pluma', -14), ('ejercito', 1, 'marcha', -14), ('escudos', 1, 'mesa', -13), ('calabazas', 1, 'amb:avispas', -20, 3), ('destaparon', 1, 'tapa', -10), ('nube', 1, 'amb:avispas', -14, 5), ('huyeron', 1, 'marcha', -14), ('abejas', 1, 'amb:abejas', -19, 3.5)],
    'maya3': [('taladro', 1, 'taladro', -13), ('giraba', 1, 'taladro', -14), ('cuidado', 1, 'latido', -14), ('pegaban', 1, 'dedo', -12), ('morder', 1, 'mordida', -13)],
    'maya4': [('lluvia', 1, 'amb:lluvia', -17, 3.5), ('anil', 1, 'hojas', -15), ('fuego', 1, 'amb:fuego', -16, 5), ('ofrendas', 1, 'gota', -13), ('chaac', 1, 'trueno', -15), ('tierra', 1, 'hojas', -16)],
    'maya5': [('punto', 2, 'dedo', -11), ('raya', 2, 'dedo', -11), ('concha', 2, 'mesa', -12), ('piedra', 1, 'corte', -14), ('toneladas', 1, 'caen', -19)],
    'maya6': [('apaga', 1, 'amb:grillos', -18, 5), ('escribieron', 1, 'pluma', -14), ('lunas', 1, 'amb:grillos', -19, 4), ('cuentas', 1, 'pagina', -14), ('venus', 1, 'amb:grillos', -19, 4), ('serpiente', 1, 'amb:viento', -17, 4), ('rambutan', 1, 'hojas', -16)],
    'cortoTacana83': [('avispas', 1, 'amb:avispas', -15, 4), ('abejas', 1, 'amb:abejas', -19, 3)],
    'cortoTacana84': [('madera', 1, 'mesa', -12), ('ejercito', 1, 'marcha', -15)],
    'cortoTacana85': [('pelota', 1, 'bote', -10), ('cadera', 1, 'cadera', -9)],
    'cortoTacana86': [('botaban', 1, 'bote', -9), ('arbol', 1, 'corte', -13)],
    'cortoTacana87': [('cortar', 1, 'corte', -11)],
    'cortoTacana88': [('caer', 1, 'vierte', -12), ('vaso', 1, 'vierte', -15)],
    'cortoTacana89': [('dientes', 1, 'taladro', -14)],
    'cortoTacana90': [('piramide', 1, 'amb:viento', -18, 4)],
    'cortoTacana91': [('anil', 1, 'hojas', -14), ('fuego', 1, 'amb:fuego', -15, 4)],
    'cortoTacana92': [('piramide', 1, 'amb:viento', -18, 4)],
    'cortoTacana93': [('raya', 1, 'dedo', -11)],
    'cortoTacana94': [('concha', 1, 'mesa', -12)],
    'cortoTacana95': [('libro', 1, 'pagina', -13), ('codice', 1, 'pluma', -15)],
    'cortoTacana96': [('cielo', 1, 'amb:grillos', -17, 5), ('venus', 1, 'amb:grillos', -18, 4)],
    # Los guerreros de México: caracol, jaguar, águila y grito son grabaciones CC0 de Freesound (78974, 571287, 583615, 764158)
    'guerra1': [('aguila', 1, 'aguila', -13), ('ejercito', 1, 'marcha', -14), ('pico', 1, 'aguila', -17), ('entrenamiento', 1, 'macana', -13), ('batalla', 1, 'grito', -17), ('malinalco', 1, 'amb:fuego', -20, 4), ('cielo', 1, 'aguila', -17), ('rambutan', 1, 'hojas', -16), ('jaguar', 1, 'jaguar', -16)],
    'guerra2': [('jaguar', 1, 'jaguar', -14), ('temidos', 1, 'marcha', -15), ('gritaba', 1, 'grito', -16), ('tambores', 1, 'amb:tambores', -17, 3), ('caracoles', 1, 'caracol', -15), ('macana', 1, 'macana', -12), ('palacio', 1, 'amb:fuego', -20, 4), ('felino', 1, 'jaguar', -15), ('rambutan', 1, 'hojas', -16)],
    'guerra3': [('guerrero', 1, 'amb:tambores', -20, 4), ('arma', 1, 'macana', -13), ('moctezuma', 1, 'amb:fuego', -20, 4), ('pelea', 1, 'caracol', -16), ('vencio', 1, 'macana', -11), ('famosos', 1, 'macana', -13), ('noveno', 1, 'vitores', -16), ('rambutan', 1, 'hojas', -16)],
    'guerra4': [('imperio', 1, 'marcha', -15), ('michoacan', 1, 'amb:viento', -19, 3), ('metal', 1, 'metal', -14), ('mexicas', 1, 'grito', -17), ('lago', 1, 'amb:olas', -18, 4), ('rambutan', 1, 'hojas', -16)],
    'guerra5': [('venado', 1, 'caracol', -16), ('mixteco', 1, 'marcha', -15), ('garra', 1, 'jaguar', -15), ('libro', 1, 'pagina', -13), ('ciudades', 1, 'amb:viento', -19, 4), ('turquesa', 1, 'dedo', -14), ('rambutan', 1, 'caen', -20), ('batalla', 1, 'grito', -19)],
    'guerra6': [('selva', 1, 'amb:grillos', -22, 3), ('batalla', 2, 'grito', -18), ('jaguar', 1, 'jaguar', -15), ('pajaro', 1, 'aguila', -17), ('fiesta', 1, 'amb:tambores', -17, 5), ('baile', 1, 'caracol', -17), ('guiaron', 1, 'hojas', -16), ('rojo', 1, 'hojas', -16)],
    'cortoTacana97': [('traje', 1, 'aguila', -14), ('aguila', 1, 'aguila', -17)],
    'cortoTacana98': [('templo', 1, 'amb:viento', -18, 4), ('tallaron', 1, 'corte', -13)],
    'cortoTacana99': [('felino', 1, 'jaguar', -15), ('selvas', 1, 'jaguar', -18)],
    'cortoTacana100': [('ruido', 1, 'grito', -17), ('tambores', 1, 'amb:tambores', -16, 4), ('caracoles', 1, 'caracol', -15)],
    'cortoTacana101': [('peleo', 1, 'macana', -12), ('ocho', 1, 'macana', -13)],
    'cortoTacana102': [('moctezuma', 1, 'amb:fuego', -19, 4), ('pelea', 1, 'macana', -13)],
    'cortoTacana103': [('conquistar', 1, 'marcha', -15), ('metal', 1, 'metal', -14)],
    'cortoTacana104': [('piramides', 1, 'amb:viento', -18, 4), ('lago', 1, 'amb:olas', -18, 3)],
    'cortoTacana105': [('rey', 1, 'caracol', -17), ('mixteco', 1, 'pagina', -14)],
    'cortoTacana106': [('ciudades', 1, 'marcha', -15), ('libro', 1, 'pagina', -13)],
    'cortoTacana107': [('batalla', 1, 'grito', -17), ('jaguar', 1, 'jaguar', -15), ('pajaro', 1, 'aguila', -18)],
    'cortoTacana108': [('pueblo', 1, 'caracol', -17), ('rio', 1, 'amb:olas', -18, 4)],
    # Leyendas de Chiapas: botas, carreta, piedra y gruñido son CC0 de Freesound (480613, 437085, 844329, 401820) y cadenas 707860
    'leyenda1': [('botas', 1, 'botas', -9), ('contestes', 1, 'aullido', -19), ('calles', 1, 'botas', -13), ('riquezas', 1, 'monedas', -14), ('perdido', 1, 'buho', -15), ('caballo', 1, 'amb:galope', -17, 3), ('trenzas', 1, 'relincho', -17), ('silba', 1, 'silbido', -15)],
    'leyenda2': [('silbido', 1, 'silbido', -11), ('rio', 1, 'amb:agua', -19, 4), ('pozos', 1, 'gota', -11), ('siguen', 1, 'silbido', -15), ('monte', 1, 'hojas', -14), ('arboles', 1, 'buho', -16), ('rambutan', 1, 'hojas', -16), ('carreta', 1, 'amb:carreta', -16, 2.5)],
    'leyenda3': [('carreta', 1, 'amb:carreta', -12, 3.5), ('iglesia', 1, 'iglesia', -15), ('esqueleto', 1, 'amb:carreta', -13, 4), ('frio', 1, 'amb:viento', -14, 5), ('puerta', 1, 'rechina', -15), ('alma', 1, 'iglesia', -17), ('ventana', 1, 'rechina', -15), ('trailer', 1, 'trailer', -16)],
    'leyenda4': [('cueva', 1, 'amb:viento', -17, 4), ('fiesta', 1, 'brindis', -14), ('encuentra', 1, 'buho', -17), ('abre', 2, 'piedra', -11), ('comida', 1, 'amb:fuego', -18, 7), ('comer', 1, 'brindis', -14), ('nada', 1, 'monedas', -16), ('medianoche', 1, 'iglesia', -14), ('toneladas', 1, 'caen', -20)],
    'leyenda5': [('perro', 1, 'grunido', -12), ('brasas', 1, 'grunido', -15), ('mexico', 1, 'aullido', -16), ('cadenas', 1, 'cadenas', -10), ('espantar', 1, 'grunido', -15), ('puerta', 1, 'rechina', -17), ('ninguno', 1, 'aullido', -17), ('rambutan', 1, 'hojas', -16)],
    'leyenda6': [('ceiba', 1, 'hojas', -14), ('acerques', 1, 'buho', -15), ('xtabay', 1, 'amb:viento', -17, 4), ('curaba', 1, 'gota', -14), ('tumba', 1, 'iglesia', -18), ('espinas', 1, 'hojas', -15), ('rambutan', 1, 'hojas', -16)],
    'cortoTacana109': [('caballos', 1, 'relincho', -16), ('trenzas', 1, 'relincho', -18)],
    'cortoTacana110': [('hombre', 1, 'botas', -12), ('riquezas', 1, 'monedas', -13)],
    'cortoTacana111': [('rios', 1, 'amb:agua', -18, 4), ('silbido', 1, 'silbido', -11)],
    'cortoTacana112': [('rio', 1, 'amb:agua', -18, 4), ('monte', 1, 'hojas', -14)],
    'cortoTacana113': [('carreta', 1, 'amb:carreta', -13, 3), ('esqueleto', 1, 'amb:carreta', -14, 4)],
    'cortoTacana114': [('carreta', 1, 'amb:carreta', -14, 3), ('frio', 1, 'amb:viento', -14, 4), ('puerta', 1, 'rechina', -15)],
    'cortoTacana115': [('cueva', 1, 'amb:viento', -17, 3), ('jueves', 1, 'piedra', -12), ('fiesta', 1, 'brindis', -14)],
    'cortoTacana116': [('comer', 1, 'brindis', -14), ('llevarte', 1, 'monedas', -15), ('medianoche', 1, 'iglesia', -15)],
    'cortoTacana117': [('perro', 1, 'amb:grillos', -17, 4), ('negro', 1, 'grunido', -15)],
    'cortoTacana118': [('cadenas', 1, 'cadenas', -9), ('brasa', 1, 'grunido', -13)],
    'cortoTacana119': [('arbol', 1, 'hojas', -14), ('yucatan', 1, 'buho', -16)],
    'cortoTacana120': [('noche', 1, 'buho', -15), ('espinas', 1, 'hojas', -14)],
    'cortoTacana58': [('erupcion', 1, 'tierra', -15), ('crece', 1, 'hojas', -15)],
}
PICO = {'mordida': .22, 'corte': .06, 'cerillo': .03, 'tierra': .05, 'cascara': .11, 'rebana': .30, 'tela': .32, 'manta': .24, 'macana': .17, 'tapa': .39}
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
