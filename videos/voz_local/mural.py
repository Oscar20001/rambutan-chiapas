"""Pinta el mural de la batalla (public/relieves/mural.jpg) con figuras sacadas de las escenas (toma 299 de Guerreros.tsx).
Uso: python3 mural.py salida.jpg cuadro1.png cuadro2.png ..."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
rng = np.random.default_rng(7)
fig = []
for r in sys.argv[2:]:
    im = Image.open(r).convert("RGB"); a = np.asarray(im).astype(np.int16); H, W, _ = a.shape
    # fondo liso: mediana de la imagen muy reducida, que ignora las figuras
    ch = np.asarray(im.resize((W // 12, H // 12), Image.BOX)).astype(np.float32)
    teal = (ch[..., 2] > ch[..., 0] * 1.35) & (ch[..., 2] > ch[..., 1] * .98)
    w = nd.gaussian_filter(teal.astype(np.float32), 9) + 1e-4
    f = np.stack([nd.gaussian_filter(ch[..., c] * teal, 9) / w for c in range(3)], -1)
    f = np.asarray(Image.fromarray(f.clip(0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(np.int16)
    d = np.abs(a - f).max(-1)
    m = nd.binary_opening(d > 26, iterations=1); m = nd.binary_closing(m, iterations=3); m = nd.binary_fill_holes(m)
    lab, n = nd.label(m)
    for i, s in enumerate(nd.find_objects(lab), 1):
        y0, y1, x0, x1 = s[0].start, s[0].stop, s[1].start, s[1].stop
        if y1 - y0 < 330 or x0 < 14 or x1 > W - 14 or y0 < 60 or y1 > H - 14 or x1 - x0 < 150 or (lab[1375:1460] == i).any(): continue
        al = nd.binary_erosion((lab[s] == i) & (d[s] > 20), iterations=1)
        fig.append(Image.fromarray(np.dstack([a[s].astype(np.uint8), (al * 255).astype(np.uint8)]), "RGBA"))
print(len(fig), "figuras")
W, H = 3200, 2080
S = Image.new("RGB", (W, H)); D = ImageDraw.Draw(S)
for y in range(H):  # azul arriba, verde de monte abajo y piso ocre
    c = np.interp(y, [0, 900, 1500, 1700, H], [58, 74, 96, 150, 176]), np.interp(y, [0, 900, 1500, 1700, H], [128, 146, 132, 112, 120]), np.interp(y, [0, 900, 1500, 1700, H], [150, 150, 92, 62, 66])
    D.line([(0, y), (W, y)], fill=tuple(int(v) for v in c))
def franja(y, alto):
    D.rectangle([0, y, W, y + alto], fill=(150, 44, 32)); D.rectangle([0, y + 8, W, y + 16], fill=(232, 190, 96)); D.rectangle([0, y + alto - 16, W, y + alto - 8], fill=(232, 190, 96))
    for i in range(W // 100 + 1):
        x = i * 100 + 18; c = [(236, 220, 180), (62, 140, 150), (226, 164, 60)][i % 3]
        D.rounded_rectangle([x, y + 30, x + 66, y + alto - 30], 18, fill=c, outline=(40, 22, 16), width=5)
        for k in range(3):
            a, b = x + 12 + (k * 23) % 40, y + 42 + (k * 31 + i * 17) % max(8, alto - 90); D.ellipse([a, b, a + 16, b + 16], outline=(40, 22, 16), width=5)
franja(0, 130)
def pon(f, x, pie, alto, espejo):
    f = f.resize((int(f.width * alto / f.height), alto), Image.LANCZOS)
    if espejo: f = f.transpose(Image.FLIP_LEFT_RIGHT)
    al = f.getchannel("A"); borde = al.filter(ImageFilter.MaxFilter(9))
    S.paste((44, 24, 18), (x, pie - alto), borde); S.paste(f.convert("RGB"), (x, pie - alto), al)
k = 0; orden = rng.permutation(np.repeat(np.arange(len(fig)), 12))
for pie, alto, paso in ((780, 540, 178), (1230, 610, 200), (1670, 680, 222), (2050, 720, 245)):
    x = -160
    while x < W:
        pon(fig[orden[k % len(orden)]], int(x + rng.integers(-25, 25)), int(pie + rng.integers(-30, 20)), int(alto * rng.uniform(.93, 1.07)), bool(rng.integers(0, 2))); k += 1; x += paso
print(k, "grupos")
# pintura vieja: colores planos, grano, manchas y grietas
S = S.filter(ImageFilter.MedianFilter(5)); a = np.asarray(S).astype(np.float32)
a = (np.round(a / 22) * 22) * .75 + a * .25
g = a.mean(-1, keepdims=True); a = g + (a - g) * .88; a = a * .9 + np.array([222, 196, 150]) * .1
man = nd.zoom(nd.gaussian_filter(rng.standard_normal((H // 16, W // 16)), 5), 16, order=1)[:H, :W]; man /= man.std()
a *= (1 + .055 * man)[..., None]
des = nd.zoom(nd.gaussian_filter(rng.standard_normal((H // 4, W // 4)), 2.2), 4, order=1)[:H, :W]; des /= des.std()
q = np.clip((des + .5 * man - 2.35) * 3, 0, 1)[..., None]; a = a * (1 - q) + np.array([214, 196, 160]) * q
a += rng.normal(0, 5, (H, W, 1))
S = Image.fromarray(a.clip(0, 255).astype(np.uint8)); D = ImageDraw.Draw(S)
for i in range(26):
    x, y, an = rng.uniform(0, W), rng.uniform(0, H), rng.uniform(0, 6.28)
    for _ in range(int(rng.integers(20, 70))):
        an += rng.normal(0, .38); x2, y2 = x + np.cos(an) * 14, y + np.sin(an) * 14; D.line([(x, y), (x2, y2)], fill=(96, 74, 52), width=int(rng.integers(1, 4))); x, y = x2, y2
S.save(sys.argv[1], quality=88)
