#!/usr/bin/env python3
# Arma la pista de efectos (sfx-kit, CC0) y la mezcla bajita debajo de la voz del video.
# Uso: python sfx.py cues.json base.mp4 salida.mp4 [tiempos.json]
# Cada golpe queda en (g - 8) LUFS (la voz va a -18); los ambientes en (nivel del loop + g + 12).
# Con tiempos.json agrega un whoosh en cada cambio de escena (las transiciones del video).
# cues.json: [["whoosh-slow-soft", 10.5, -12], ...]  (nombre, segundo del golpe, ganancia dB)
import sys, json, glob, subprocess, tempfile, os
import numpy as np, soundfile as sf, soxr
KIT = os.environ.get('SFX_KIT', '/home/user/wyzowl/sfx-kit')
cues, base, out = sys.argv[1:4]
tiempos = sys.argv[4] if len(sys.argv) > 4 else None
meta = {x['id']: x for x in json.load(open(f'{KIT}/sounds.json'))['sounds']}
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', base], capture_output=True, text=True).stdout)
SR = 48000
bed = np.zeros((int((dur + 1) * SR), 2))
HERE = os.path.dirname(os.path.abspath(__file__))
# grabaciones de Mixkit: uso libre en videos, pero no se pueden repartir sueltas; por eso no están en el repo. Si faltan se usa la nuestra.
REAL = os.environ.get('SFX_REAL', '/home/user/sc/mixkit')
def propio(ruta):
    return next((f for f in (f'{REAL}/{ruta}', f'{HERE}/sfx/{ruta}') if os.path.exists(f)), None)
lista = json.load(open(cues))
if tiempos:
    ini = json.load(open(tiempos))['inicios']
    for i, c in enumerate([x for x in ini[1:] if x > 0.5]):
        lista.append(['reverse-whoosh-short-strong', c, -13] if i % 2 == 0 else ['whoosh-slow-medium', c, -14])
        if i % 2 == 0: lista.append(['impact-medium-firm', c + 0.02, -16])
for cue in lista:
    name, t, g = cue[:3]
    if ':' in name and not propio(name.replace(':', '/') + '.flac'): continue
    if name.startswith('amb:'):
        # ambiente en loop (earshot) de t a cue[3], con entrada y salida suaves de 1.5 s
        x, sr = sf.read(propio(f'amb/{name[4:]}.flac'), always_2d=True)
        if sr != SR: x = soxr.resample(x, sr, SR)
        if x.shape[1] == 1: x = np.repeat(x, 2, 1)
        st, en = int(t * SR), min(len(bed), int(cue[3] * SR))
        n = max(0, en - st)
        y = np.tile(x, (n // len(x) + 1, 1))[:n]
        f = min(int(1.5 * SR), n // 2)
        env = np.ones(n); env[:f] = np.linspace(0, 1, f); env[n - f:] = np.linspace(1, 0, f)
        bed[st:en] += y * env[:, None] * 10 ** ((g + 12) / 20)
        continue
    if name.startswith('fx:'):
        # efecto suelto propio (sfx/fx, normalizado a -20 LUFS) que empieza en t
        x, sr = sf.read(propio(f'fx/{name[3:]}.flac'), always_2d=True)
        if sr != SR: x = soxr.resample(x, sr, SR)
        if x.shape[1] == 1: x = np.repeat(x, 2, 1)
        st = int(t * SR); n = max(0, min(len(x), len(bed) - st))
        bed[st:st + n] += x[:n] * 10 ** ((g + 12) / 20)
        continue
    x, sr = sf.read(glob.glob(f'{KIT}/sounds/*/{name}.wav')[0], always_2d=True)
    if sr != SR: x = soxr.resample(x, sr, SR)
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    st = int((t - meta[name]['sync']['at']) * SR)
    if st < 0: x = x[-st:]; st = 0
    g = g - 8 - meta[name]['level']['lufs']  # queda en (g - 8) LUFS; la voz va a -18
    e = min(len(bed), st + len(x)); bed[st:e] += x[:e - st] * 10 ** (g / 20)
tmp = tempfile.NamedTemporaryFile(suffix='.wav', delete=False).name
sf.write(tmp, bed, SR)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', base, '-i', tmp, '-filter_complex',
                '[0:a]aresample=48000[v];[1:a]volume=1.0[s];[v][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]',
                '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], check=True)
os.unlink(tmp)
print('ok', out)
