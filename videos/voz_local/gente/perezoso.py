"""Perezoso gigante a partir del oso de animaJS (MIT): cola gruesa, cabeza angosta, orejas chicas, garras largas y pelo ocre.
Uso: python3 -I voz_local/gente/perezoso.py   (desde videos/). Escribe public/modelos/perezoso/animals-predators.glb"""
import json, os, shutil, struct
A, S = "public/modelos/animales/", "public/modelos/perezoso/"
os.makedirs(S, exist_ok=True)
b = bytearray(open(A + "animals-predators.glb", "rb").read())
n = struct.unpack("<I", b[12:16])[0]
j = json.loads(b[20:20 + n]); o0 = 28 + n
p = j["meshes"][next(x for x in j["nodes"] if x.get("name") == "brown-bear-body")["mesh"]]["primitives"][0]["attributes"]
def sitio(a):
    a = j["accessors"][p[a]]; v = j["bufferViews"][a["bufferView"]]; c = {"VEC3": 3, "VEC4": 4}[a["type"]]; t = {5126: "f", 5121: "B", 5123: "H"}[a["componentType"]]
    return o0 + v.get("byteOffset", 0) + a.get("byteOffset", 0), v.get("byteStride") or c * struct.calcsize(t), "<%d%s" % (c, t), a["count"]
P, C, H, W = (sitio(k) for k in ("POSITION", "COLOR_0", "_BONES", "_BLEND"))
lee = lambda q, i: list(struct.unpack_from(q[2], b, q[0] + i * q[1]))
suave = lambda x: (lambda k: k * k * (3 - 2 * k))(min(1, max(0, x)))
for i in range(P[3]):
    x, y, z = lee(P, i); h, w = lee(H, i), lee(W, i); m = h[max(range(4), key=lambda k: w[k])]
    if 10 <= m <= 17:
        k = min(1, max(0, (-0.79 - x) / 0.15)); g = 2.9 * (1 - k) + 0.75 * k
        x, y, z = -0.74 - k * 0.72, 0.05 - 0.5 * k ** 1.3 + (y - 0.075) * g, z * g
    if m in (5, 6): c = (0.80, 0.24, 0.19 if z > 0 else -0.19); x, y, z = (q + (v - q) * 0.42 for v, q in zip((x, y, z), c))
    if 4 <= m <= 9:
        k = suave((x - 0.80) / 0.3); z *= 1 - 0.26 * k; y = 0.08 + (y - 0.08) * (1 - 0.16 * k) - 0.03 * k; x += 0.16 * suave((x - 0.85) / 0.55)
    if m in (0, 26, 30, 36, 37) and y > -0.4: k = 0.10 * suave((-0.1 - x) / 0.4); y *= 1 + k; z *= 1 + k
    if m in (21, 25, 29, 33):
        u = -0.32 if m in (29, 33) else 0.74
        if x > u: d = x - u; x += d * 1.7; y = max(-0.85, y - d * 0.15)
    struct.pack_into(P[2], b, P[0] + i * P[1], x, y, z)
    r, g, q = lee(C, i)[:3]
    l = (r + g + q) / 3
    if m not in (7, 8) and l > 1500: r, g, q = r * 1.75 + 900, g * 1.62 + 500, q * 1.25
    struct.pack_into(C[2], b, C[0] + i * C[1], *(int(min(65535, v)) for v in (r, g, q)))
open(S + "animals-predators.glb", "wb").write(b)
shutil.copy(A + "animals-predators-far.glb", S)
open(S + "CREDITOS.md", "w").write("Perezoso gigante: modificado a partir del oso pardo de animaJS (maxliebscher, licencia MIT).\n")
