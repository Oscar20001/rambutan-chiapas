# Aclara el agua de una foto de satélite (sale casi negra): solo pixeles oscuros a la altura del río.  uso: agua.py lugar metros
import json, sys, base64
import numpy as np
from PIL import Image, ImageFilter
k, metros = sys.argv[1], float(sys.argv[2])
d = json.load(open('public/relieves/lugares.json'))[k]
n = d['n']
alt = np.frombuffer(base64.b64decode(d['alt']), '<u2').reshape(n, n).astype('f4')
f = f'public/relieves/{k}.jpg'
im = Image.open(f).convert('RGB')
a = np.asarray(Image.fromarray(alt).resize(im.size, Image.BILINEAR))
px = np.asarray(im).astype('f4')
m = (a < d['min'] + metros) & (px.mean(2) < 48)
masc = np.asarray(Image.fromarray((m * 255).astype('u1')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(1.5))).astype('f4')[..., None] / 255
print(k, im.size, 'agua', round(float(m.mean()) * 100, 2), '%', 'color medio', px[m].mean(0).round() if m.any() else None)
sal = px * (1 - masc) + (np.array([44, 104, 88]) + (px - 30) * 0.4) * masc
Image.fromarray(sal.clip(0, 255).astype('u1')).save(f, quality=90)
