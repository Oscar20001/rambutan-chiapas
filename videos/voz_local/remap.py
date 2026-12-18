"""Pasa un cue sheet de la voz vieja a la nueva por palabra. Uso: remap.py viejos.json nuevos.json cues_viejos.json salida.json"""
import json, sys
O, N = json.load(open(sys.argv[1])), json.load(open(sys.argv[2]))
op, np_ = O["palabras"], N["palabras"]
assert len(op) == len(np_), (len(op), len(np_))
def m(T):
    for i, a in enumerate(O["inicios"]):
        if abs(T - a) < 0.03:
            return round(N["inicios"][i], 2)
    j = min(range(len(op)), key=lambda i: abs(op[i]["t"] - T))
    return round(max(0, np_[j]["t"] + (T - op[j]["t"])), 2)
out = []
for c in json.load(open(sys.argv[3])):
    c = list(c)
    if c[1] > 0.5: c[1] = m(c[1])
    if c[0].startswith("amb:") and len(c) > 3: c[3] = m(c[3])
    out.append(c)
json.dump(out, open(sys.argv[4], "w"))
print(len(out), "cues")
