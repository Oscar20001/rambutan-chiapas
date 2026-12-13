#!/usr/bin/env python3
# Voz gratis con OmniVoice (el motor de VoiceStudio), en CPU, sin créditos.
# Uso: python omni.py salida.wav "texto" [--instruct "male, middle-aged, low pitch"] [--ref ref.wav --ref-text "..."] [--speed 1.0]
# Etiquetas que entiende dentro del texto: [sigh], [laughter], [surprise-ah], [question-ah]...
import argparse, soundfile as sf, torch
from omnivoice.models.omnivoice import OmniVoice

ap = argparse.ArgumentParser()
ap.add_argument('salida'); ap.add_argument('texto')
ap.add_argument('--instruct', default=None); ap.add_argument('--ref', default=None); ap.add_argument('--ref-text', default=None)
ap.add_argument('--speed', type=float, default=None); ap.add_argument('--steps', type=int, default=32); ap.add_argument('--seed', type=int, default=7)
a = ap.parse_args()
torch.manual_seed(a.seed)
torch.set_num_threads(4)
m = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32)
kw = dict(language='es', num_step=a.steps)
if a.ref: kw.update(ref_audio=a.ref, ref_text=a.ref_text)
elif a.instruct: kw.update(instruct=a.instruct)
if a.speed: kw['speed'] = a.speed
audio = m.generate(text=a.texto, **kw)
sf.write(a.salida, audio[0], m.sampling_rate)
print('ok', a.salida, len(audio[0]) / m.sampling_rate)
