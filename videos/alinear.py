#!/usr/bin/env python3
# Alinea el texto del guion con la voz SIN transcribir (para cuando no hay créditos de
# speech-to-text): detecta las pausas, reparte las frases entre los tramos con voz según
# su largo y cada palabra dentro de su frase. Opcional: pega las palabras de otra toma
# (p. ej. el anuncio final ya transcrito) desde un segundo dado.
# Uso: python3 alinear.py <id> <voz.mp3> <lineas_hasta_N> [--cola tiempos.json desde_seg_en_cola inicio_en_esta]
import sys, json, re, subprocess

gid, mp3, hasta = sys.argv[1], sys.argv[2], int(sys.argv[3])
guion = json.load(open(f'src/guiones/{gid}.json'))
lineas = guion['lineas'][:hasta]

def limpio(x):
    return re.sub(r'\[[^\]]*\]', ' ', x)

def norma(w):
    return re.sub(r'[^\wáéíóúüñ]', '', w.lower())

dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], capture_output=True, text=True).stdout)
log = subprocess.run(['ffmpeg', '-i', mp3, '-af', 'silencedetect=noise=-32dB:d=0.16', '-f', 'null', '-'], capture_output=True, text=True).stderr
ini = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
fin = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
silencios = list(zip(ini, fin + [dur] * (len(ini) - len(fin))))
# tramos con voz
voz, t = [], 0.0
for a, b in silencios:
    if a > t + 0.05: voz.append((t, a))
    t = b
if t < dur - 0.05: voz.append((t, dur))
total = sum(b - a for a, b in voz)

def en_tiempo(f):
    # fracción del habla total -> segundo real, saltando los silencios
    r = f * total
    for a, b in voz:
        if r <= b - a: return a + r
        r -= b - a
    return voz[-1][1]

# frases (separadas por puntuación) con sus palabras
frases = []
for li, l in enumerate(lineas):
    for trozo in re.split(r'(?<=[.,…?!:;])\s+', limpio(l).strip()):
        ws = [w for w in trozo.split() if norma(w)]
        if ws: frases.append((li, ws))
chars = [sum(len(norma(w)) + 1 for w in ws) for _, ws in frases]
tot = sum(chars)
cum = [0]
for c in chars: cum.append(cum[-1] + c)
bordes = [en_tiempo(c / tot) for c in cum]
# cada borde interno se pega al silencio más cercano (si hay uno a menos de 0.7 s)
for i in range(1, len(bordes) - 1):
    cerca = min(silencios, key=lambda s: abs((s[0] + s[1]) / 2 - bordes[i]), default=None)
    if cerca and abs((cerca[0] + cerca[1]) / 2 - bordes[i]) < 0.7:
        bordes[i] = cerca[1]
        bordes[i - 1] = min(bordes[i - 1], cerca[0])
palabras, inicios = [], [None] * hasta
for k, (li, ws) in enumerate(frases):
    a = bordes[k]
    b = bordes[k + 1]
    # quita el silencio del final del tramo
    for s0, s1 in silencios:
        if a < s0 < b and s1 >= b - 0.05: b = s0
    pesos = [len(norma(w)) + 1 for w in ws]
    acc = 0
    for w, p in zip(ws, pesos):
        palabras.append({'t': round(a + (b - a) * acc / sum(pesos), 2), 'w': norma(w)})
        acc += p
    if inicios[li] is None: inicios[li] = palabras[-len(ws)]['t']
salida = {'inicios': inicios, 'fin': round(dur, 2), 'palabras': palabras}
if '--cola' in sys.argv:
    i = sys.argv.index('--cola')
    cola = json.load(open(sys.argv[i + 1]))
    desde, aqui = float(sys.argv[i + 2]), float(sys.argv[i + 3])
    extra = [{'t': round(p['t'] - desde + aqui, 2), 'w': p['w']} for p in cola['palabras'] if p['t'] >= desde - 0.01]
    salida['palabras'] += extra
    salida['inicios'].append(extra[0]['t'])
    salida['fin'] = round(cola['fin'] - desde + aqui, 2)
json.dump(salida, open(f'public/voz/{gid}/tiempos.json', 'w'), ensure_ascii=False, indent=1)
print('✓', gid, salida['inicios'], salida['fin'], file=sys.stderr)
