#!/usr/bin/env python3
"""Locutor gratis con OmniVoice: genera la voz de un guion frase por frase.

Uso: python locutor.py guion.json salida_dir [--instruct "male, elderly, low pitch"] [--seed 5]

- Diseña la voz con la primera frase (instruct) y clona esa misma voz para el
  resto, así todo el guion suena como una sola persona.
- Cada frase se revisa con Whisper; si no dice lo que debe, se reintenta con
  otra semilla (hasta 4 veces).
- Escribe salida_dir/toma.wav (24 kHz) y salida_dir/lineas.json con el inicio
  de cada línea y el resultado de la revisión.
"""
import argparse, difflib, json, re, sys, unicodedata
import numpy as np, soundfile as sf, torch
from num2words import num2words

SR = 24000
TAGS = re.compile(r"\[[a-z-]+\]")


def norm(s: str) -> str:
    s = TAGS.sub(" ", s.lower())
    s = re.sub(r"\d+", lambda m: " " + num2words(int(m.group()), lang="es") + " ", s)
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return " ".join(re.sub(r"[^a-z ]", " ", s).split())


def frases(linea: str) -> list[str]:
    # corta en . ? ! (deja los "…" dentro de la frase: dan la pausa dramática)
    partes = re.findall(r"[^.?!¡¿]*?(?:[¡¿][^?!]*[?!]|[^.?!]+[.?!]+|[^.?!]+$)", linea)
    out, buf = [], ""
    for p in (x.strip() for x in partes if x.strip()):
        buf = (buf + " " + p).strip()
        if len(norm(buf)) >= 18:  # frases muy cortas se juntan con la siguiente
            out.append(buf)
            buf = ""
    if buf:
        if out:
            out[-1] += " " + buf
        else:
            out.append(buf)
    return out


def recorta(x: np.ndarray, umbral=0.012) -> np.ndarray:
    a = np.abs(x)
    idx = np.where(a > umbral)[0]
    if not len(idx):
        return x
    return x[max(0, idx[0] - int(0.04 * SR)): idx[-1] + int(0.12 * SR)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("guion")
    ap.add_argument("salida")
    ap.add_argument("--instruct", default="male, elderly, low pitch")
    ap.add_argument("--seed", type=int, default=5)
    ap.add_argument("--ritmo", type=float, default=0.078, help="segundos por letra")
    ap.add_argument("--steps", type=int, default=16)
    ap.add_argument("--hilos", type=int, default=4)
    ap.add_argument("--emocion", action="store_true", help="cambia ritmo, tono y fuerza según la etiqueta [excited], [sad]… de cada frase")
    ap.add_argument("--ref", default=None, help="voz de referencia (wav) a clonar; su texto en el .json del mismo nombre")
    a = ap.parse_args()
    torch.set_num_threads(a.hilos)
    from omnivoice.models.omnivoice import OmniVoice
    from transformers import pipeline

    lineas = json.load(open(a.guion))["lineas"]
    m = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32)
    stt = pipeline("automatic-speech-recognition", model="openai/whisper-small", device="cpu")
    import os
    os.makedirs(a.salida, exist_ok=True)

    clon = None
    if a.ref and not os.path.exists(f"{a.salida}/ref.wav"):
        import shutil
        shutil.copy(a.ref, f"{a.salida}/ref.wav")
        shutil.copy(a.ref[:-4] + ".json", f"{a.salida}/ref.json")
    if os.path.exists(f"{a.salida}/ref.wav"):  # reanudar: la voz ya quedó definida
        clon = m.create_voice_clone_prompt(ref_audio=f"{a.salida}/ref.wav", ref_text=json.load(open(f"{a.salida}/ref.json"))["texto"])
    pista, info = [], []
    t = 0.0
    # cada emoción del guion cambia el ritmo, el tono y la fuerza de la misma voz
    ESTILO = {  # (ritmo: >1 más rápido, semitonos, dB)
        "excited": (1.16, 1.6, 2.5), "amazed": (1.08, 1.4, 2.0), "curious": (1.04, 0.8, 0.5),
        "dramatic": (0.95, -0.5, 1.5), "mysterious": (0.9, -1.1, -1.5), "whispers": (0.88, -0.9, -3.0),
        "sad": (0.88, -1.4, -1.5), "warm": (1.02, 0.5, 0.5), "serious": (0.96, -0.6, 0.0),
    }
    tag = "warm"
    for li, linea in enumerate(lineas):
        inicio = t
        revis = []
        for fi, fr in enumerate(frases(linea)):
            limpio = TAGS.sub("", fr).strip()
            for tg in TAGS.findall(fr):
                if tg[1:-1] in ESTILO:
                    tag = tg[1:-1]
            rit, semi, gdb = ESTILO[tag] if a.emocion else (1.0, 0.0, 0.0)
            dur = max(1.4, len(norm(fr)) * a.ritmo + fr.count("…") * 0.35) / rit
            mejor = None
            cache = f"{a.salida}/f_{li}_{fi}"
            if os.path.exists(cache + ".wav"):  # frase ya hecha en una corrida anterior
                c = json.load(open(cache + ".json"))
                mejor = (c["sim"], sf.read(cache + ".wav", dtype="float32")[0], c["oido"])
            for intento in range(0 if mejor else 4):
                torch.manual_seed(a.seed + 97 * intento + li * 7 + fi)
                kw = dict(text=limpio, language="es", num_step=a.steps, duration=dur * (1 + 0.08 * intento))
                if clon is None:
                    kw["instruct"] = a.instruct
                else:
                    kw["voice_clone_prompt"] = clon
                x = recorta(m.generate(**kw)[0])
                oido = stt({"raw": x, "sampling_rate": SR}, generate_kwargs={"language": "es", "task": "transcribe"})["text"]
                sim = difflib.SequenceMatcher(None, norm(limpio), norm(oido)).ratio()
                print(f"L{li}.{fi} intento {intento} sim {sim:.2f} | {oido.strip()}", file=sys.stderr, flush=True)
                if mejor is None or sim > mejor[0]:
                    mejor = (sim, x, oido)
                if sim >= 0.86:
                    break
            sim, x, oido = mejor
            if a.emocion and (semi or gdb) and not os.path.exists(cache + ".wav"):
                import librosa
                x = librosa.effects.pitch_shift(x, sr=SR, n_steps=semi) if semi else x
                x = (x * 10 ** (gdb / 20)).astype(np.float32)
            sf.write(cache + ".wav", x, SR)
            json.dump({"sim": sim, "oido": oido}, open(cache + ".json", "w"), ensure_ascii=False)
            if clon is None:  # la primera frase buena define la voz de todo el guion
                sf.write(f"{a.salida}/ref.wav", x, SR)
                json.dump({"texto": limpio}, open(f"{a.salida}/ref.json", "w"), ensure_ascii=False)
                clon = m.create_voice_clone_prompt(ref_audio=f"{a.salida}/ref.wav", ref_text=limpio)
            pista.append(x)
            hueco = 0.42 if fr.rstrip().endswith("…") else 0.26
            pista.append(np.zeros(int(hueco * SR), dtype=np.float32))
            t += len(x) / SR + hueco
            revis.append({"frase": limpio, "oido": oido.strip(), "sim": round(sim, 2)})
        pista.append(np.zeros(int(0.18 * SR), dtype=np.float32))
        t += 0.18
        info.append({"linea": li, "inicio": round(inicio, 2), "frases": revis})
        json.dump(info, open(f"{a.salida}/lineas.json", "w"), ensure_ascii=False, indent=1)
    sf.write(f"{a.salida}/toma.wav", np.concatenate(pista), SR)
    malas = [f for l in info for f in l["frases"] if f["sim"] < 0.8]
    print(json.dumps({"duracion": round(t, 2), "frases_dudosas": malas}, ensure_ascii=False))


if __name__ == "__main__":
    main()
