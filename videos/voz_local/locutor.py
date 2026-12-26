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
    s = re.sub(r"(?<=\d)[.,](?=\d{3}\b)", "", s)  # Whisper escribe 1.820 o 1,820
    s = re.sub(r"\d+", lambda m: " " + num2words(int(m.group()), lang="es") + " ", s)
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return " ".join(re.sub(r"[^a-z ]", " ", s).split())


def fon(s: str) -> str:
    """Como suena en México: savia y sabia, maya y malla, cocían y cosían son lo mismo; así no se repite una frase bien dicha."""
    s = norm(s).replace("chico zapote", "chicozapote")
    s = re.sub(r"(?<!c)h", "", s).replace("v", "b").replace("ll", "y").replace("z", "s")
    return re.sub(r"c(?=[ei])", "s", s)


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


NUMERO = r"(cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieci|veint|treint|cuarent|cincuent|sesent|setent|ochent|novent|cien|\w*cient|quinient|mil)"


def recorta(x: np.ndarray, umbral=0.012) -> np.ndarray:
    a = np.abs(x)
    idx = np.where(a > umbral)[0]
    if not len(idx):
        return x
    y = x[max(0, idx[0] - int(0.04 * SR)): idx[-1] + int(0.25 * SR)].astype(np.float32)
    fl = int(0.04 * SR)  # sin corte seco al final de la frase
    y[-fl:] *= np.linspace(1, 0, fl)
    return y


def nivela(x: np.ndarray, meta_db=-20.0) -> np.ndarray:
    """Solo volumen: todas las frases al mismo nivel de voz (sin efectos), para que ninguna suene apagada."""
    w = int(SR * 0.02)
    e = np.array([np.sqrt(np.mean(x[i * w:(i + 1) * w] ** 2)) + 1e-9 for i in range(len(x) // w)])
    db = 20 * np.log10(e)
    hab = db[db > np.percentile(db, 95) - 20]
    if not len(hab):
        return x
    g = 10 ** ((meta_db - float(np.median(hab))) / 20)
    g = min(g, 0.97 / (np.max(np.abs(x)) + 1e-9))
    return (x * g).astype(np.float32)


def estabilidad(x: np.ndarray) -> tuple[float, int]:
    """(caída de volumen al final en dB, huecos raros >=0.36 s dentro de la frase): la voz 'que se va' o 'que se corta'."""
    w = int(SR * 0.02)
    e = np.array([np.sqrt(np.mean(x[i * w:(i + 1) * w] ** 2)) + 1e-9 for i in range(len(x) // w)])
    db = 20 * np.log10(e)
    pk = np.percentile(db, 95)
    v = np.where(db > pk - 30)[0]
    if len(v) < 10:
        return -99.0, 9
    seg = db[v[0]:v[-1] + 1]
    med = np.median(seg[seg > pk - 30])
    fin = seg[-25:]
    caida = float(np.median(fin[fin > pk - 40]) - med) if len(fin[fin > pk - 40]) else -99.0
    huecos, run = 0, 0
    for s in seg < pk - 35:
        run = run + 1 if s else 0
        if run == 18:
            huecos += 1
    return caida, huecos


def sostiene(x: np.ndarray, meta=-5.0, tope=6.0) -> np.ndarray:
    """Solo volumen: si la frase se apaga al final, lo sube poco a poco en el último segundo (máximo 6 dB)."""
    falta = meta - estabilidad(x)[0]
    if not 0 < falta < 40:
        return x
    w = int(SR * 0.02)
    e = np.array([np.sqrt(np.mean(x[i * w:(i + 1) * w] ** 2)) + 1e-9 for i in range(len(x) // w)])
    v = np.where(20 * np.log10(e) > 20 * np.log10(np.percentile(e, 95)) - 30)[0]
    fin, ini = (v[-1] + 1) * w, max(0, (v[-1] + 1) * w - SR)
    rampa = np.zeros(len(x))
    alto = max(1, fin - SR // 2 - ini)
    rampa[ini:] = np.clip(np.arange(len(x) - ini) / alto, 0, 1) * min(falta, tope)
    baja = np.arange(len(x) - fin)
    rampa[fin:] = np.maximum(0, rampa[fin:] - baja / (SR * 0.02))  # el aire después de la palabra no sube
    y = x * 10 ** (rampa / 20)
    return (y * min(1.0, 0.97 / (np.max(np.abs(y)) + 1e-9))).astype(np.float32)


class Perezoso:
    """Modelo que solo se carga (6 GB) si de verdad hay una frase nueva por grabar."""

    def __init__(self, carga):
        self._carga, self._m = carga, None

    def _real(self):
        if self._m is None:
            self._m = self._carga()
        return self._m

    def __getattr__(self, k):
        return getattr(self._real(), k)

    def __call__(self, *a, **k):
        return self._real()(*a, **k)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("guion")
    ap.add_argument("salida")
    ap.add_argument("--instruct", default="male, elderly, low pitch")
    ap.add_argument("--seed", type=int, default=5)
    ap.add_argument("--ritmo", type=float, default=0.078, help="segundos por letra")
    ap.add_argument("--steps", type=int, default=16)
    ap.add_argument("--hilos", type=int, default=4)
    ap.add_argument("--umbral", type=float, default=0.86, help="parecido mínimo con el texto (Whisper)")
    ap.add_argument("--intentos", type=int, default=4)
    ap.add_argument("--emocion", action="store_true", help="cambia ritmo, tono y fuerza según la etiqueta [excited], [sad]… de cada frase")
    ap.add_argument("--actuada", action="store_true", help="chatter: cada etiqueta cambia la expresión de la voz (sin efectos); [breath] pone un respiro antes de la frase")
    ap.add_argument("--motor", choices=["omni", "chatter"], default="omni", help="chatter = Chatterbox Multilingual v3 (requiere --ref)")
    ap.add_argument("--banco", default=None, help="carpeta de frases ya aprobadas (se reutilizan si el texto se repite)")
    ap.add_argument("--ref", default=None, help="voz de referencia (wav) a clonar; su texto en el .json del mismo nombre")
    a = ap.parse_args()
    torch.set_num_threads(a.hilos)
    if a.motor == 'omni':
        from omnivoice.models.omnivoice import OmniVoice
    else:
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    from transformers import pipeline

    lineas = json.load(open(a.guion))["lineas"]
    if a.motor == 'chatter':
        m = Perezoso(lambda: ChatterboxMultilingualTTS.from_pretrained(device="cpu", t3_model="v3"))
    else:
        m = Perezoso(lambda: OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32))
    stt = Perezoso(lambda: pipeline("automatic-speech-recognition", model="openai/whisper-small", device="cpu"))
    import os
    os.makedirs(a.salida, exist_ok=True)

    clon = None
    if a.ref and not os.path.exists(f"{a.salida}/ref.wav"):
        import shutil
        shutil.copy(a.ref, f"{a.salida}/ref.wav")
        shutil.copy(a.ref[:-4] + ".json", f"{a.salida}/ref.json")
    if os.path.exists(f"{a.salida}/ref.wav"):  # reanudar: la voz ya quedó definida
        clon = "chatter" if a.motor == "chatter" else m.create_voice_clone_prompt(ref_audio=f"{a.salida}/ref.wav", ref_text=json.load(open(f"{a.salida}/ref.json"))["texto"])
    pista, info = [], []
    t = 0.0
    # cada emoción del guion cambia el ritmo, el tono y la fuerza de la misma voz
    ESTILO = {  # (ritmo: >1 más rápido, semitonos, dB)
        "excited": (1.16, 1.6, 2.5), "amazed": (1.08, 1.4, 2.0), "curious": (1.04, 0.8, 0.5),
        "dramatic": (0.95, -0.5, 1.5), "mysterious": (0.9, -1.1, -1.5), "whispers": (0.88, -0.9, -3.0),
        "sad": (0.88, -1.4, -1.5), "warm": (1.02, 0.5, 0.5), "serious": (0.96, -0.6, 0.0),
    }
    ACTUA = {  # (exaggeration, cfg_weight, temperature, dB)
        "excited": (0.85, 0.35, 0.8, 1.0), "amazed": (0.95, 0.35, 0.9, 1.0), "curious": (0.6, 0.35, 0.8, 0.0),
        "dramatic": (0.75, 0.3, 0.8, 0.5), "mysterious": (0.65, 0.25, 0.8, -1.5), "whispers": (0.6, 0.25, 0.8, -3.0),
        "sad": (0.6, 0.3, 0.8, -1.0), "warm": (0.6, 0.4, 0.8, 0.0), "serious": (0.5, 0.45, 0.8, 0.0), "laughs": (0.9, 0.35, 0.9, 0.0),
    }
    tag = "warm"
    for li, linea in enumerate(lineas):
        inicio = t
        revis = []
        # un respiro a media línea parte la frase ahí, para que no suene antes de la línea completa
        trozos = linea.split(" [pause] [breath] ") if a.actuada else [linea]
        for fi, fr in enumerate(f for k, tr in enumerate(trozos) for f in frases(("[breath] " if k else "") + tr)):
            limpio = TAGS.sub("", fr).strip()
            for tg in TAGS.findall(fr):
                if tg[1:-1] in ESTILO or tg[1:-1] in ACTUA:
                    tag = tg[1:-1]
            ex, cfg, temp, fuerza = ACTUA.get(tag, ACTUA["warm"]) if a.actuada else (0.5, 0.5, 0.8, 0.0)
            rit, semi, gdb = ESTILO[tag] if a.emocion else (1.0, 0.0, 0.0)
            dur = max(1.4, len(norm(fr)) * a.ritmo + fr.count("…") * 0.35) / rit
            mejor = None
            cache = f"{a.salida}/f_{li}_{fi}"
            glob = None
            # correos y teléfonos: Whisper nunca los escribe igual, así que piden menos parecido
            umbral = 0.88 if re.search(r"\d|gmail|arroba|@", limpio.lower()) else a.umbral
            if a.banco and clon is not None:  # misma frase (p. ej. el cierre) ya grabada bien con esta voz: se reutiliza
                import hashlib
                os.makedirs(a.banco, exist_ok=True)
                glob = f"{a.banco}/" + hashlib.md5((("" if a.motor == "omni" else a.motor) + open(f"{a.salida}/ref.json").read() + (tag if a.actuada else "") + limpio).encode()).hexdigest()[:16]
                if not os.path.exists(cache + ".wav") and os.path.exists(glob + ".wav"):
                    import shutil
                    shutil.copy(glob + ".wav", cache + ".wav"); shutil.copy(glob + ".json", cache + ".json")
            if os.path.exists(cache + ".wav"):  # frase ya hecha en una corrida anterior
                c = json.load(open(cache + ".json"))
                if fon(c["oido"]).replace(" ", "") == fon(limpio).replace(" ", ""):
                    c["sim"] = 1.0
                if c["sim"] >= umbral or a.intentos == 0:  # una frase dudosa se vuelve a grabar
                    mejor = (c["sim"], sf.read(cache + ".wav", dtype="float32")[0], c["oido"], 9.0)
            for intento in range(0 if mejor else a.intentos):
                torch.manual_seed(a.seed + 97 * intento + li * 7 + fi)
                kw = dict(text=limpio, language="es", num_step=a.steps, duration=dur * (1 + 0.08 * intento))
                if clon is None:
                    kw["instruct"] = a.instruct
                else:
                    kw["voice_clone_prompt"] = clon
                if a.motor == "chatter":
                    import librosa
                    baja = min(1.0, max(0, intento - 1) / 3)  # si una palabra sale mal, menos emoción en cada intento hasta la voz normal
                    marca = "Ixchel" in limpio  # Chatterbox lee "Michel"; escrito "Ishchel" lo dice bien
                    if marca:
                        torch.manual_seed(21 + 97 * intento)
                    w = m.generate(limpio.replace("Ixchel", "Ishchel").replace("Yaxchilán", "Yashchilán").replace("Iztaccíhuatl", "Istaxíhuatl"), language_id="es", audio_prompt_path=f"{a.salida}/ref.wav", exaggeration=ex + (0.5 - ex) * baja, cfg_weight=cfg + (0.5 - cfg) * baja, temperature=temp)
                    x = recorta(librosa.resample(w.squeeze().numpy(), orig_sr=m.sr, target_sr=SR))
                else:
                    x = recorta(m.generate(**kw)[0])
                oido = stt({"raw": x, "sampling_rate": SR}, generate_kwargs={"language": "es", "task": "transcribe"})["text"]
                sim = difflib.SequenceMatcher(None, fon(limpio), fon(oido)).ratio()
                if a.motor == "chatter" and re.search(r"\bis+h?chel\b", norm(oido)):
                    sim = difflib.SequenceMatcher(None, fon(limpio), fon(re.sub(r"\bis+h?chel\b", "ixchel", norm(oido)))).ratio()
                # el producto y el pueblo se tienen que oír perfectos ("Cambután" pasaba con 0.98)
                for clave in ("rambut", "tuxtla", "soconusc"):
                    if len(re.findall(r"\b" + clave, norm(limpio))) > len(re.findall(r"\b" + clave, norm(oido).replace("soconuzc", "soconusc"))):
                        sim -= 0.15
                # la rr floja cambia la palabra ("cerro" sonaba "cero" con 0.98)
                if any(p not in norm(oido).split() for p in norm(limpio).split() if "rr" in p):
                    sim -= 0.15
                # una palabra común mal dicha ("mipa" por "milpa", "curió" por "cubrió") pasaba con 0.99: se repite.
                # Los nombres propios y los números no cuentan, porque Whisper los escribe de otra forma
                comunes = [fon(p) for p in re.findall(r"\w+", limpio)[1:] if p.islower() and len(p) >= 5 and not re.match(NUMERO, norm(p))]
                if any(p not in fon(oido).split() for p in comunes):
                    sim -= 0.06
                if fon(oido).replace(" ", "") == fon(limpio).replace(" ", ""):  # "mascarchicle" y "mascar chicle"
                    sim = 1.0
                caida, huecos = estabilidad(x)
                huecos = max(0, huecos - len(re.findall(r"[.?!…:;,]", limpio.rstrip(".?!… "))))  # pausas de puntuación sí van
                # nota: lo que se oye bien y no se cae ni se corta (la voz "que se va" sonaba mal al usuario)
                nota = 3 * sim - 0.01 * max(0.0, -caida - 4) - 0.03 * huecos
                print(f"L{li}.{fi} intento {intento} sim {sim:.2f} caida {caida:+.1f} huecos {huecos} | {oido.strip()}", file=sys.stderr, flush=True)
                if mejor is None or nota > mejor[3]:
                    mejor = (sim, x, oido, nota)
                if sim >= umbral and caida > -8.5 and huecos == 0:
                    break
            sim, x, oido, _ = mejor
            x = sostiene(nivela(x)) * (1.0 if mejor[3] == 9.0 else 10 ** (fuerza / 20))
            x = np.clip(x, -0.97, 0.97).astype(np.float32)
            # la voz va limpia: sin cambio de tono ni ganancia (el pitch_shift sonaba "a alien"; el usuario pidió efectos solo en el video)
            sf.write(cache + ".wav", x, SR)
            json.dump({"sim": sim, "oido": oido}, open(cache + ".json", "w"), ensure_ascii=False)
            if glob and sim >= 0.97 and mejor[3] != 9.0 and not os.path.exists(glob + ".wav"):
                sf.write(glob + ".wav", x, SR)
                json.dump({"sim": sim, "oido": oido}, open(glob + ".json", "w"), ensure_ascii=False)
            if clon is None:  # la primera frase buena define la voz de todo el guion
                sf.write(f"{a.salida}/ref.wav", x, SR)
                json.dump({"texto": limpio}, open(f"{a.salida}/ref.json", "w"), ensure_ascii=False)
                clon = m.create_voice_clone_prompt(ref_audio=f"{a.salida}/ref.wav", ref_text=limpio)
            if a.actuada and "[breath]" in fr:  # respiro humano grabado (Freesound 151919, CC0), muy bajito
                r = sf.read(os.path.join(os.path.dirname(os.path.abspath(__file__)), "respiro.flac"), dtype="float32")[0]
                pista.append(r); t += len(r) / SR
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
