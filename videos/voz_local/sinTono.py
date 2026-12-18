"""Rehace la voz de un id SIN cambio de tono (el pitch_shift sonaba "a alien"), con la misma
duración exacta de cada frase: regenera cada frase con la semilla que la produjo (busca la
que da el mismo largo) y solo aplica la ganancia de la emoción. Uso: sinTono.py guion.json vn_dir salida_dir"""
import sys, os, json, numpy as np, soundfile as sf, torch
sys.path.insert(0, '/home/user/rambutan-chiapas/videos/voz_local')
import locutor as L
g, viejo, nuevo = sys.argv[1:4]
torch.set_num_threads(3)
from omnivoice.models.omnivoice import OmniVoice
m = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32)
clon = m.create_voice_clone_prompt(ref_audio=f"{viejo}/ref.wav", ref_text=json.load(open(f"{viejo}/ref.json"))["texto"])
os.makedirs(nuevo, exist_ok=True)
ESTILO = {"excited": (1.16, 1.6, 2.5), "amazed": (1.08, 1.4, 2.0), "curious": (1.04, 0.8, 0.5),
    "dramatic": (0.95, -0.5, 1.5), "mysterious": (0.9, -1.1, -1.5), "whispers": (0.88, -0.9, -3.0),
    "sad": (0.88, -1.4, -1.5), "warm": (1.02, 0.5, 0.5), "serious": (0.96, -0.6, 0.0)}
lineas = json.load(open(g))["lineas"]
TRIM = {"2_0": 13.373083333333334} if "cortoTacana4" in viejo else {}
tag = "warm"; pista = []; malos = []
for li, linea in enumerate(lineas):
    for fi, fr in enumerate(L.frases(linea)):
        limpio = L.TAGS.sub("", fr).strip()
        for tg in L.TAGS.findall(fr):
            if tg[1:-1] in ESTILO: tag = tg[1:-1]
        rit, semi, gdb = ESTILO[tag]
        dur = max(1.4, len(L.norm(fr)) * 0.078 + fr.count("…") * 0.35) / rit
        old, _ = sf.read(f"{viejo}/f_{li}_{fi}.wav", dtype="float32")
        largo = int(TRIM[f"{li}_{fi}"] * L.SR) if f"{li}_{fi}" in TRIM else len(old)  # frases que recorté a mano
        hecho = None
        if semi == 0:
            hecho = old
        for seed in [5, 11, 23, 37, 51]:
            if hecho is not None: break
            for it in range(4):
                torch.manual_seed(seed + 97 * it + li * 7 + fi)
                x = L.recorta(m.generate(text=limpio, language="es", num_step=16, duration=dur * (1 + 0.08 * it), voice_clone_prompt=clon)[0])
                if abs(len(x) - largo) <= 1:
                    hecho = x[:len(old)].astype(np.float32)
                    if len(x) > len(old):
                        fl = int(0.04 * L.SR); hecho[-fl:] *= np.linspace(1, 0, fl)
                    break
                if seed != 5 and it == 0: break  # las correcciones usaron intento 0
        if hecho is None:
            malos.append(f"{li}_{fi}"); hecho = old
            print(f"NO ENCONTRÉ la semilla de {li}_{fi}", file=sys.stderr, flush=True)
        else:
            print(f"ok {li}_{fi}", file=sys.stderr, flush=True)
        sf.write(f"{nuevo}/f_{li}_{fi}.wav", hecho, L.SR)
        pista.append(hecho)
        pista.append(np.zeros(int((0.42 if fr.rstrip().endswith("…") else 0.26) * L.SR), dtype=np.float32))
    pista.append(np.zeros(int(0.18 * L.SR), dtype=np.float32))
sf.write(f"{nuevo}/toma.wav", np.concatenate(pista), L.SR)
print(json.dumps({"malos": malos}))
