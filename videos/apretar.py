#!/usr/bin/env python3
# Quita los silencios largos de una toma de voz (deja ~0.42 s en cada pausa, con la respiración).
# Uso: python3 apretar.py entrada.mp3 salida.mp3 [desde-hasta ...]  (tramos protegidos en segundos)
import subprocess, re, sys
f, out, *prot = sys.argv[1:]
prot = [tuple(map(float, p.split('-'))) for p in prot]
o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'silencedetect=n=-35dB:d=0.5', '-f', 'null', '-'], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', o)]
en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', o)]
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)
keep, cur = [], 0.0
for a, b in zip(st, en):
    if any(p0 <= a <= p1 for p0, p1 in prot):
        continue
    keep.append((cur, a + 0.2)); cur = b - 0.22
keep.append((cur, dur))
flt = ''.join(f'[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={max(0, b - a - 0.01):.3f}:d=0.01[a{i}];' for i, (a, b) in enumerate(keep))
flt += ''.join(f'[a{i}]' for i in range(len(keep))) + f'concat=n={len(keep)}:v=0:a=1[o]'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-filter_complex', flt, '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '192k', out], check=True)
print(f'{dur:.2f}s -> {sum(b - a for a, b in keep):.2f}s')
