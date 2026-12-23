"""Relieve real de los lugares de Chiapas (AWS Terrain Tiles, terrarium). Uso: relieves.py salida.json [preview.png]
Cada lugar: malla n x n de alturas en metros (uint16 base64), ventana cuadrada de km centrada en lat/lon."""
import base64, io, json, math, sys, urllib.request
import numpy as np
from PIL import Image

LUGARES = {  # lat, lon, km de lado
    "chichon": (17.360, -93.228, 11), "sumidero": (16.835, -93.085, 16), "palenque": (17.484, -92.046, 9),
    "aguaazul": (17.258, -92.115, 9), "montebello": (16.115, -91.700, 11), "yaxchilan": (16.899, -90.967, 11),
    "tacana": (15.128, -92.108, 12), "almolonga": (14.495, -90.748, 13),
    "silla": (25.632, -100.235, 14), "popo": (19.023, -98.628, 16), "orizaba": (19.030, -97.268, 14),
    "tequila": (20.787, -103.846, 14), "barrancas": (27.500, -107.800, 16), "nevado": (19.108, -99.758, 14),
    "paricutin": (19.500, -102.245, 11), "izta": (19.110, -98.635, 28), "colima": (19.540, -103.615, 17),
    "atitlan": (14.650, -91.200, 22),
    "malinche": (19.231, -98.032, 15), "pinacate": (31.849, -113.391, 10), "luminarias": (20.405, -101.215, 13),
}
Z, N = 13, 240
cache = {}

def tesela(x, y):
    if (x, y) not in cache:
        u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png"
        d = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=30).read())).convert("RGB")).astype(np.float64)
        cache[x, y] = d[..., 0] * 256 + d[..., 1] + d[..., 2] / 256 - 32768
    return cache[x, y]

def alt(px, py):
    return tesela(int(px // 256), int(py // 256))[int(py % 256), int(px % 256)]

def rio(a, ini, fin):
    """camino más bajo del relieve entre dos orillas: por ahí corre el río. Devuelve [u, v, metros]"""
    import heapq
    n = len(a); costo = 1 + ((a - a.min()) / 6.0) ** 2
    dist = np.full((n, n), np.inf); prev = {}; dist[ini] = 0; q = [(0.0, ini)]
    while q:
        d, (r, c) = heapq.heappop(q)
        if (r, c) == fin: break
        if d > dist[r, c]: continue
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                s, t = r + dr, c + dc
                if (dr or dc) and 0 <= s < n and 0 <= t < n:
                    e = d + costo[s, t] * math.hypot(dr, dc)
                    if e < dist[s, t]: dist[s, t] = e; prev[s, t] = (r, c); heapq.heappush(q, (e, (s, t)))
    cam = [fin]
    while cam[-1] != ini: cam.append(prev[cam[-1]])
    m = np.array(cam, float)
    k = np.ones(9) / 9
    suave = np.stack([np.convolve(np.pad(m[:, i], 4, mode="edge"), k, "valid") for i in (0, 1)], 1)
    return suave[::-1]


def orilla_baja(a, lado):
    n = len(a)
    if lado == "n": return 0, int(a[0].argmin())
    if lado == "s": return n - 1, int(a[-1].argmin())
    if lado == "o": return int(a[:, 0].argmin()), 0
    return int(a[:, -1].argmin()), n - 1


def labra(a, cam, km, ancho):
    """el radar no ve el fondo de los tramos angostos: el cauce se baja al nivel del agua y las paredes suben desde ahí"""
    n = len(a); celda = km * 1000 / n
    agua = np.linspace(a[tuple(cam[0].astype(int))], a[tuple(cam[-1].astype(int))], len(cam))
    rr, cc = np.mgrid[0:n, 0:n]
    d2 = np.full((n, n), np.inf); niv = np.zeros((n, n))
    for (r, c), h in zip(cam, agua):
        e = (rr - r) ** 2 + (cc - c) ** 2
        k = e < d2; d2[k] = e[k]; niv[k] = h
    d = np.sqrt(d2) * celda
    t = np.clip((d - ancho / 2) / (ancho * 1.2), 0, 1)
    b = np.where(a > niv - 6, (niv - 6) * (1 - t) + np.maximum(a, niv - 6) * t, a)
    return b, [[round(c / (n - 1), 4), round(r / (n - 1), 4), round(h, 1)] for (r, c), h in list(zip(cam, agua))[::3]]


# orillas por donde entra y sale, puntos obligados (v, u) y ancho del agua en metros
RIOS = {"sumidero": ("n", "s", [], 190), "yaxchilan": ("o", "s", [(0.455, 0.47)], 210)}
out, vistas = {}, []
for k, (lat, lon, km) in LUGARES.items():
    w = 256 * 2 ** Z
    cx = (lon + 180) / 360 * w
    cy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * w
    mpp = 156543.03392 * math.cos(math.radians(lat)) / 2 ** Z
    lado = km * 1000 / mpp
    a = np.zeros((N, N))
    for r in range(N):
        for c in range(N):
            fx, fy = cx + (c / (N - 1) - 0.5) * lado - 0.5, cy + (r / (N - 1) - 0.5) * lado - 0.5
            x0, y0 = math.floor(fx), math.floor(fy)
            u, v = fx - x0, fy - y0
            a[r, c] = (alt(x0, y0) * (1 - u) + alt(x0 + 1, y0) * u) * (1 - v) + (alt(x0, y0 + 1) * (1 - u) + alt(x0 + 1, y0 + 1) * u) * v
    cauce = None
    if k in RIOS:
        e, sal, via, ancho = RIOS[k]
        puntos = [orilla_baja(a, e), *[(int(v * N), int(u * N)) for v, u in via], orilla_baja(a, sal)]
        cam = np.vstack([rio(a, p, q) for p, q in zip(puntos, puntos[1:])])
        a, cauce = labra(a, cam, km, ancho)
    a = np.clip(np.round(a), 0, 65535).astype("<u2")
    out[k] = {"n": N, "km": km, "min": int(a.min()), "max": int(a.max()), "alt": base64.b64encode(a.tobytes()).decode()}
    if cauce: out[k]["rio"] = cauce
    print(k, len(out[k].get("rio", [])), a.min(), a.max(), "centro", a[N // 2, N // 2], flush=True)
    f = a.astype(float)
    gy, gx = np.gradient(f)
    s = np.clip(0.6 - (gx + gy) / (km * 1000 / N) * 0.9, 0, 1)
    img = (np.dstack([s] * 3) * 255 * (0.5 + 0.5 * ((f - f.min()) / (np.ptp(f) or 1))[..., None])).astype(np.uint8)
    for u, v, _ in out[k].get("rio", []): img[int(v * (N - 1)), int(u * (N - 1))] = (40, 140, 255)
    vistas.append(img)
json.dump(out, open(sys.argv[1], "w"))
if len(sys.argv) > 2:
    Image.fromarray(np.vstack([np.hstack(vistas[:3]), np.hstack(vistas[3:])])).resize((1080, 720)).save(sys.argv[2])
