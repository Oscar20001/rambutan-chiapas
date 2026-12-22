# lagos.py original.jpg salida.jpg: da a cada lago de Montebello su propio tono (turquesa, esmeralda o azul), más claro en la orilla.
# La foto Sentinel-2 los deja casi negros; los tonos son una recreación, las formas son las reales.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype('float32') / 255
s = nd.gaussian_filter(a, (1.2, 1.2, 0)); r, g, b = s[..., 0], s[..., 1], s[..., 2]
m = ((b > r * 1.12) & (r < .24) & (b > g * .82))
m = nd.binary_opening(m, iterations=2); m = nd.binary_closing(m, iterations=5); m = nd.binary_fill_holes(nd.binary_opening(m, iterations=2))
e, n = nd.label(m); t = nd.sum(m, e, range(1, n + 1)); print('lagos', n, sorted(map(int, t))[::-1][:20], a.shape)
T = np.array([[.05, .40, .47], [.06, .22, .42], [.07, .40, .30], [.10, .47, .50], [.05, .30, .44], [.10, .42, .36]], 'float32')
C = np.array([[.35, .72, .70], [.22, .55, .62], [.38, .68, .50], [.45, .78, .74], [.25, .62, .68], [.42, .70, .56]], 'float32') * .82
orden = np.argsort(-t); sal = a.copy(); k = 0
for i in orden:
    if t[i] < 120: continue
    q = e == i + 1; d = nd.distance_transform_edt(q); f = 1 - np.exp(-d / (6 + .12 * d.max()))
    c = C[k % 6] * (1 - f[..., None]) + T[k % 6] * f[..., None]
    luz = (s.mean(-1) / max(.02, float(np.median(s.mean(-1)[q])))).clip(.75, 1.6)[..., None]
    w = nd.gaussian_filter(q.astype('float32'), 1.0)[..., None] * .92
    c = np.where(q[..., None], c, C[k % 6]); sal = sal * (1 - w) + c * (luz ** .5) * w; k += 1
Image.fromarray((sal.clip(0, 1) * 255).astype('uint8')).save(sys.argv[2], quality=92)
