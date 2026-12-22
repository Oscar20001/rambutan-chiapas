"""tiempos.json a partir de la toma de OmniVoice: inicios de lineas.json + tiempos por palabra.

Las palabras salen del GUION (para que los rótulos encuentren 'ochenta', 'millones', etc.);
sus tiempos salen de Whisper (marcas por palabra), alineando con difflib e interpolando
lo que no coincide.
Uso: python tiempos8.py guion.json dir_voz salida_tiempos.json
"""
import os
for k in ('OMP_NUM_THREADS','MKL_NUM_THREADS'): os.environ.setdefault(k,'2')
import difflib, json, re, sys, unicodedata
import numpy as np, soundfile as sf
from num2words import num2words
from transformers import pipeline

TAGS = re.compile(r"\[[a-z-]+\]")


def base(w):
    w = unicodedata.normalize("NFD", w.lower())
    return "".join(c for c in w if unicodedata.category(c) != "Mn")


def expande(w):
    """palabra -> lista de fichas normalizadas (los números se vuelven palabras)"""
    w = w.lower().strip()
    out = []
    for parte in re.findall(r"\d+|[^\W\d_]+", w):
        if parte.isdigit():
            out += base(num2words(int(parte), lang="es")).replace("-", " ").split()
        else:
            out.append(base(parte))
    return out


guion = json.load(open(sys.argv[1]))
d = sys.argv[2]
lin = json.load(open(f"{d}/lineas.json"))
x, sr = sf.read(f"{d}/toma.wav")
if x.ndim > 1:
    x = x.mean(1)
dur = len(x) / sr
inicios = [l["inicio"] for l in lin["lineas"]] if isinstance(lin, dict) else [l["inicio"] for l in lin]
asr = pipeline("automatic-speech-recognition", model="openai/whisper-small")
palabras = []
for i, texto in enumerate(guion["lineas"]):
    a = inicios[i]
    b = inicios[i + 1] if i + 1 < len(inicios) else dur
    seg = x[int(a * sr): int(b * sr)].astype(np.float32)
    r = asr({"raw": seg, "sampling_rate": sr}, return_timestamps="word", generate_kwargs={"language": "es", "task": "transcribe"})
    wh = []  # (ficha, t)
    for c in r["chunks"]:
        t0, t1 = c["timestamp"]
        t1 = t1 if t1 is not None else t0 + 0.3
        f = expande(c["text"])
        for j, fi in enumerate(f):
            wh.append((fi, a + t0 + (t1 - t0) * j / max(1, len(f))))
    # palabras del guion (con acentos) y sus fichas
    gw = [w for w in re.findall(r"[^\W_]+", TAGS.sub(" ", texto).lower())]
    fichas, dueño = [], []
    for k, w in enumerate(gw):
        for fi in expande(w):
            fichas.append(fi)
            dueño.append(k)
    sm = difflib.SequenceMatcher(None, fichas, [w for w, _ in wh], autojunk=False)
    tf = [None] * len(fichas)
    for blk in sm.get_matching_blocks():
        for j in range(blk.size):
            tf[blk.a + j] = wh[blk.b + j][1]
    # extremos y relleno lineal
    ini = wh[0][1] if wh else a
    finl = (wh[-1][1] + 0.35) if wh else b
    if tf and tf[0] is None:
        tf[0] = ini
    anclas = [j for j, v in enumerate(tf) if v is not None]
    for j in range(len(tf)):
        if tf[j] is None:
            prev = max([q for q in anclas if q < j], default=None)
            nxt = min([q for q in anclas if q > j], default=None)
            ta = tf[prev] if prev is not None else ini
            tb = tf[nxt] if nxt is not None else finl
            pa = prev if prev is not None else -1
            pb = nxt if nxt is not None else len(tf)
            tf[j] = ta + (tb - ta) * (j - pa) / (pb - pa)
    vistos = set()
    for j, k in enumerate(dueño):
        if k in vistos:
            continue
        vistos.add(k)
        palabras.append({"t": round(max(a, tf[j]), 2), "w": gw[k]})
    print(f"L{i}: {sum(v is not None for v in [tf[q] for q in anclas])}/{len(fichas)} anclas | {r['text'][:90]}", file=sys.stderr)
# orden creciente
for j in range(1, len(palabras)):
    palabras[j]["t"] = max(palabras[j]["t"], palabras[j - 1]["t"])
fin = round(palabras[-1]["t"] + 0.8, 2)
json.dump({"inicios": [round(v, 2) for v in inicios], "fin": fin, "palabras": palabras}, open(sys.argv[3], "w"), ensure_ascii=False, indent=1)
print(json.dumps({"palabras": len(palabras), "fin": fin, "dur": round(dur, 2)}))
