"""Foto real de satélite (Sentinel-2, 10 m por pixel, datos abiertos de Copernicus en AWS) para cada lugar de relieves.py.
Uso: satelite.py carpeta_salida [lugar ...]   Crédito obligatorio: "Contiene datos modificados de Copernicus Sentinel"."""
import io, math, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import mgrs, numpy as np, rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.vrt import WarpedVRT
from rasterio.transform import from_bounds

B = "https://sentinel-cogs.s3.us-west-2.amazonaws.com"
LUGARES = {k: (float(a), float(b), float(c)) for k, a, b, c in re.findall(r'"(\w+)": \(([\d.]+), (-[\d.]+), (\d+)\)', open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "relieves.py")).read())}
os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif", GDAL_HTTP_MAX_RETRY="4", GDAL_HTTP_RETRY_DELAY="1")
if os.path.exists("/root/.ccr/ca-bundle.crt"): os.environ.setdefault("CURL_CA_BUNDLE", "/root/.ccr/ca-bundle.crt")

def lee(url, caja, n):
    try:
        with rasterio.open("/vsicurl/" + url) as s, WarpedVRT(s, crs="EPSG:3857", transform=from_bounds(*caja, n, n), width=n, height=n, resampling=Resampling.cubic if n > 300 else Resampling.nearest) as v:
            return np.moveaxis(v.read([1, 2, 3]), 0, -1)
    except Exception as e:
        print("  no se pudo", url[-60:], str(e)[:80], file=sys.stderr); return None

def lee1(url, caja, n):
    try:
        with rasterio.open("/vsicurl/" + url) as s, WarpedVRT(s, crs="EPSG:3857", transform=from_bounds(*caja, n, n), width=n, height=n, resampling=Resampling.cubic) as v: return v.read(1)
    except Exception as e: print("  sin banda", url[-50:], str(e)[:60], file=sys.stderr)

CLAROS = {"chichon"}

def nubes(a):
    if a is None: return 9
    f = a.astype(int); vacio = (f.sum(-1) == 0).mean(); claro = ((f.min(-1) > 150)).mean(); bruma = f[..., 2].mean() / 255
    return vacio * 5 + claro * 3 + bruma

def cuadros(lat, lon, km):
    """teselas MGRS que tocan la ventana (centro y esquinas); cerca de los 16° N también con la banda vecina"""
    d = km / 2 / 111.0; vistos = []
    for a, b in ((0, 0), (d, d), (d, -d), (-d, d), (-d, -d)):
        g = mgrs.MGRS().toMGRS(lat + a, lon + b, MGRSPrecision=0)
        for banda in (g[-3], "P" if abs(lat - 16) < 0.6 else g[-3]):
            q = (int(g[:-3]), banda, g[-2:])
            if q not in vistos: vistos.append(q)
    return vistos

salida = sys.argv[1]; os.makedirs(salida, exist_ok=True)
for k in sys.argv[2:] or LUGARES:
    lat, lon, km = LUGARES[k]
    R = 6378137.0; x = math.radians(lon) * R; y = math.asinh(math.tan(math.radians(lat))) * R
    m = km * 500 / math.cos(math.radians(lat)); caja = (x - m, y - m, x + m, y + m)
    N = 1536; suma = np.zeros((N, N, 3), np.uint8)
    for zona, banda, cuadro in cuadros(lat, lon, km):
        hueco = suma.sum(-1) == 0
        if hueco.mean() < 0.002: break
        pref = [f"{B}/?list-type=2&delimiter=/&prefix=sentinel-s2-l2a-cogs/{zona}/{banda}/{cuadro}/{a}/{mes}/" for a in (2023, 2024, 2025, 2026) for mes in (1, 2, 3, 4, 11, 12)]
        with ThreadPoolExecutor(12) as ex:
            urls = [f"{B}/{q}TCI.tif" for t in ex.map(lambda p: urllib.request.urlopen(p, timeout=30).read().decode(), pref) for q in re.findall(r"<Prefix>([^<]*_L2A/)</Prefix>", t)]
            notas = list(ex.map(lambda u: nubes(lee(u, caja, 64)), urls))
        mejor = sorted(zip(notas, urls))[:3]
        print(k, zona, banda, cuadro, len(urls), "fechas; mejores:", [(round(float(n), 2), u.split("/")[-2][10:18]) for n, u in mejor], flush=True)
        if not mejor or mejor[0][0] > 4.5: continue
        f = [q for q in (lee(u, caja, N) for _, u in mejor) if q is not None]  # la mediana quita las nubecitas
        a = np.median(np.stack(f), 0)
        a = (255 * np.clip(a / 215, 0, 1) ** 0.62).astype(np.uint8)  # la foto cruda es muy oscura para video
        if k in CLAROS:  # el visual TCI quema lo blanco: ahí se usan las bandas crudas
            bandas = []
            for _, u in mejor:
                b = [lee1(u.replace("TCI.tif", f"B0{i}.tif"), caja, N) for i in (4, 3, 2)]
                if all(q is not None for q in b): bandas.append(np.stack(b, -1))
            if bandas:
                r = np.median(np.stack(bandas), 0).astype(float); print("  bandas crudas p50/p99.9", np.percentile(r, 50), np.percentile(r, 99.9))
                r = np.clip((r - r.min()) / np.percentile(r, 99.97), 0, 1); quema = np.clip((np.median(np.stack(f), 0).min(-1, keepdims=True) - 190) / 50, 0, 1)
                a = (a * (1 - quema) + 235 * r ** 0.9 * quema).astype(np.uint8)
        a[np.median(np.stack(f), 0).sum(-1) == 0] = 0
        suma[hueco] = a[hueco]
    Image.fromarray(suma).save(f"{salida}/{k}.jpg", quality=90)
