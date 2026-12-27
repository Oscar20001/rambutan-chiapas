#!/usr/bin/env python3
"""Graba muchas voces cargando los modelos una sola vez (antes se cargaban de nuevo en cada video).

Uso: python voces_lote.py id...   (lee src/guiones/<id>.json; deja public/voz/<id>/toma.mp3 y tiempos.json)
Usa locutor.py (con actuación) y tiempos8.py tal cual. Si Whisper no oye una frase exacta, la repite con otra semilla.
"""
import json, os, runpy, shutil, subprocess, sys, time, traceback
S = "/home/user/sc"; V = "/home/user/rambutan-chiapas/videos"; AQUI = os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault("HF_HUB_OFFLINE", "1"); os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")
os.chdir(V)
import torch, transformers
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as C

guardado = {}
def una_vez(clave, f):
    if clave not in guardado: guardado[clave] = f()
    return guardado[clave]
carga, tubo = C.from_pretrained, transformers.pipeline
C.from_pretrained = lambda *a, **k: una_vez("voz", lambda: carga(*a, **k))
transformers.pipeline = lambda *a, **k: una_vez("oido", lambda: tubo(*a, **k))

def corre(archivo, *args):
    sys.argv = [archivo, *map(str, args)]
    try: runpy.run_path(archivo, run_name="__main__")
    except SystemExit as e:
        if e.code: raise RuntimeError(f"{archivo} salió con {e.code}")

def dudosas(d):
    r = []
    for x in json.load(open(f"{d}/lineas.json")):
        for g in x["frases"]:
            if g.get("sim", 1) < 0.97: r.append((x["sim"] if "sim" in x else g["sim"], g.get("oido", "")))
    return r

for id in sys.argv[1:]:
    d = f"{S}/vc_{id}"; pub = f"public/voz/{id}"; t0 = time.time()
    if os.path.exists(f"{d}/listo_lote"): continue
    os.makedirs(d, exist_ok=True); os.makedirs(pub, exist_ok=True)
    try:
        for semilla in (5, 9, 17):
            corre(f"{AQUI}/locutor.py", f"src/guiones/{id}.json", d, "--ref", f"{S}/refvoz3.wav", "--seed", semilla, "--motor", "chatter",
                  "--umbral", 0.97, "--intentos", 4, "--hilos", 2, "--banco", f"{S}/banco_frases", "--actuada")
            mal = dudosas(d)
            if not mal: break
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{d}/toma.wav", "-af", "loudnorm=I=-18:TP=-1.5:LRA=11", "-ar", "44100", "-b:a", "192k", f"{pub}/toma.mp3"], check=True)
        corre(f"{S}/tiempos8.py", f"src/guiones/{id}.json", d, f"{pub}/tiempos.json")
        open(f"{d}/listo_lote", "w").close()
        print(f"VOZ {id} {time.time() - t0:.0f}s {'bien' if not mal else 'REVISAR ' + str(mal)}", flush=True)
    except Exception:
        traceback.print_exc(); print(f"FALLO {id}", flush=True)
