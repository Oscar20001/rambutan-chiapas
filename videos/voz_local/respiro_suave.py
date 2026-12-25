#!/usr/bin/env python3
# respiro_suave.py respiro_original.flac toma.wav...: baja la inhalación ya grabada dentro de cada toma (el usuario la quiere apenas audible)
import sys
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
r, SR = sf.read(sys.argv[1], dtype='float32')
G = 10 ** (-10 / 20)
for f in sys.argv[2:]:
    x, s = sf.read(f, dtype='float32')
    assert s == SR
    c = fftconvolve(x, r[::-1], mode='valid')
    e = np.sqrt(np.maximum(fftconvolve(x * x, np.ones(len(r), np.float32), mode='valid'), 1e-9) * (r * r).sum())
    p = c / e
    hechos = []
    while p.max() > 0.98:  # solo donde está el respiro exacto
        i = int(p.argmax())
        if c[i] / (r * r).sum() > 0.6:  # los que ya están bajos se dejan igual
            x[i:i + len(r)] -= r * (1 - G)
            hechos.append(round(i / SR, 2))
        p[max(0, i - len(r)):i + len(r)] = 0
    sf.write(f, x, SR)
    print(f, 'respiros bajados en', hechos)
