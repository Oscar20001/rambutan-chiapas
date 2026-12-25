"""Cue sheets (partes 11-14, cortos 4-5) a partir de tiempos.json. Uso: sfxgen.py id tiempos.json salida.json"""
import json, sys

ID = sys.argv[1]
T = json.load(open(sys.argv[2]))
ini = T["inicios"]
pal = T["palabras"]


def w(word, linea, extra=0.0):
    a = ini[linea]
    b = ini[linea + 1] if linea + 1 < len(ini) else 1e9
    for p in pal:
        if a - 0.05 <= p["t"] < b and p["w"] == word:
            return round(p["t"] + extra, 2)
    if word == "segundos" and linea + 1 < len(ini):  # guiones cortos: el reloj entra justo antes de la cuenta
        return round(b - 1.0 + extra, 2)
    print(f"AVISO: no encuentro '{word}' en la línea {linea}; uso el inicio de la línea", file=sys.stderr)
    return round(a + 1.0 + extra, 2)


L = lambda i: round(ini[i], 2)
N = len(ini) - 1  # línea del cierre
S = {}
S["rambutan1"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:aves", 0, -20, L(2)], ["shimmer-medium-soft", w("peluda", 0, -0.1), -14],
    ["cinematic-drum-big", w("asia", 1, -0.05), -12], ["amb:suspenso", L(1), -23, L(2)],
    ["amb:olas", L(2), -20, L(5)], ["boom-hit-soft", w("zanzíbar", 2, -0.05), -14],
    ["impact-medium-firm", w("surinam", 3, -0.05), -16], ["boom-drop-soft", w("filipinas", 4, -0.05), -14],
    ["riser-4s-soft", w("méxico", 5, -4.0), -17], ["cinematic-slam-big", w("soconusco", 5, -0.05), -12], ["amb:viento", L(5), -22, L(6)],
    ["amb:aves", L(6), -18, L(9)], ["shimmer-medium-soft", w("semilla", 5, -0.1), -14],
    ["shimmer-medium-soft", w("siempre", 7, -0.1), -14],
    ["amb:suspenso", L(9), -20, L(N)], ["cinematic-drum-massive", w("parte", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["rambutan2"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w("jamás", 0, -0.05), -14],
    ["amb:aves", L(1), -20, L(7)], ["impact-medium-firm", w("hembra", 1, -0.05), -16],
    ["shimmer-medium-soft", w("milímetros", 2, -0.1), -14], ["shimmer-medium-soft", w("hermafroditas", 3, -0.1), -14],
    ["boom-drop-soft", w("seis", 4, -0.05), -14], ["cinematic-drum-big", w("injerta", 5, -0.05), -12],
    ["shimmer-medium-soft", w("racimos", 6, -0.1), -14], ["amb:viento", L(7), -22, L(8)],
    ["amb:suspenso", L(9), -20, L(N)], ["cinematic-drum-massive", w("parte", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["cortoTacana17"] = lambda: corto("amb:aves", None, "una", 2, [*CUENTA()])
S["cortoTacana18"] = lambda: corto("amb:aves", None, "pican", 2, [*CUENTA()])
S["cortoTacana19"] = lambda: corto("amb:aves", None, "amarillas", 2, [*CUENTA()])
S["cortoTacana20"] = lambda: corto("amb:aves", None, "seis", 2, [*CUENTA()])
S["cortoTacana21"] = lambda: corto("amb:aves", None, "blanca", 2, [*CUENTA()])
S["cortoTacana22"] = lambda: corto("amb:aves", None, "tailandia", 2, [*CUENTA()])
S["rambutan3"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:aves", 0, -20, L(7)], ["shimmer-medium-soft", w("árbol", 0, -0.1), -14],
    ["cinematic-drum-big", w("cuatrocientos", 1, -0.05), -12], ["impact-medium-firm", w("gramos", 2, -0.05), -16],
    ["boom-hit-soft", w("miles", 3, -0.05), -14], ["boom-drop-soft", w("seis", 4, -0.05), -14],
    ["shimmer-medium-soft", w("ramas", 6, -0.1), -14], ["amb:viento", L(7), -22, L(8)], ["cinematic-slam-big", w("tonelada", 7, -0.05), -13],
    ["amb:suspenso", L(9), -20, L(N)], ["cinematic-drum-massive", w("parte", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["rambutan4"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w("rojo", 0, -0.05), -14],
    ["amb:aves", L(1), -20, L(6)], ["cinematic-drum-big", w("veinte", 1, -0.05), -12], ["impact-medium-firm", w("diez", 2, -0.05), -16],
    ["shimmer-medium-soft", w("cacao", 3, -0.1), -14], ["shimmer-medium-soft", w("racimos", 5, -0.1), -14],
    ["amb:viento", L(6), -22, L(7)], ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["rambutan5"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w("tuxtla", 0, -0.05), -14],
    ["amb:viento", L(1), -22, L(2)], ["cinematic-drum-big", w("rosario", 1, -0.05), -12],
    ["amb:aves", L(2), -20, L(8)], ["impact-medium-firm", w("distinto", 3, -0.05), -16],
    ["cinematic-slam-big", w("clones", 4, -0.05), -13], ["shimmer-medium-soft", w("parejos", 5, -0.1), -14],
    ["boom-drop-soft", w("estados", 6, -0.05), -14],
    ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["cortoTacana23"] = lambda: corto("amb:aves", None, "madura", 2, [*CUENTA()])
S["cortoTacana24"] = lambda: corto("amb:aves", None, "espinternos", 2, [*CUENTA()])
S["cortoTacana25"] = lambda: corto("amb:aves", None, "nephelium", 2, [*CUENTA()])
S["cortoTacana26"] = lambda: corto("amb:aves", None, "dos", 2, [*CUENTA()])
S["cortoTacana27"] = lambda: corto("amb:aves", None, "siete", 2, [*CUENTA()])
S["cortoTacana28"] = lambda: corto("amb:aves", None, "mejor", 2, [*CUENTA()])
S["rambutan6"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w("conoces", 0, -0.05), -14],
    ["amb:aves", L(1), -20, L(4)], ["shimmer-medium-soft", w("vainillina", 1, -0.1), -13],
    ["impact-medium-firm", w("agua", 3, -0.05), -16], ["amb:viento", L(4), -22, L(5)], ["amb:aves", L(5), -20, L(8)],
    ["shimmer-medium-soft", w("mermelada", 6, -0.1), -14],
    ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["rambutan8"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(2)], ["boom-hit-soft", w("primos", 0, -0.05), -14],
    ["shimmer-medium-soft", w("espuma", 2, -0.1), -14], ["amb:aves", L(2), -20, L(7)],
    ["impact-medium-firm", w("lichi", 3, -0.05), -16], ["impact-medium-firm", w("longan", 4, -0.05), -16],
    ["impact-medium-firm", w("guaya", 5, -0.05), -16], ["cinematic-drum-big", w("maple", 6, -0.05), -12],
    ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["rambutan9"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w("logrado", 0, -0.05), -14],
    ["amb:aves", L(1), -20, L(6)], ["whoosh-fast-soft", w("avión", 1, -0.1), -14],
    ["cinematic-drum-big", w("único", 2, -0.05), -12], ["impact-medium-firm", w("siete", 3, -0.05), -15],
    ["shimmer-medium-soft", w("exportación", 4, -0.1), -14], ["impact-medium-firm", w("millón", 5, -0.05), -15],
    ["amb:viento", L(6), -22, L(7)],
    ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["cortoTacana29"] = lambda: corto("amb:aves", None, "diez", 2, [*CUENTA()])
S["cortoTacana30"] = lambda: corto("amb:aves", None, "mil", 2, [*CUENTA()])
S["cortoTacana31"] = lambda: corto("amb:aves", None, "treinta", 2, [*CUENTA()])
S["cortoTacana32"] = lambda: corto("amb:aves", None, "veinte", 2, [*CUENTA()])
S["cortoTacana33"] = lambda: corto("amb:aves", None, "jabón", 2, [*CUENTA()])
S["cortoTacana34"] = lambda: corto("amb:aves", None, "manganeso", 2, [*CUENTA()])
S["rambutan10"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w("exigente", 0, -0.05), -14],
    ["amb:aves", L(1), -20, L(7)], ["shimmer-medium-soft", w("ecuador", 1, -0.1), -14],
    ["impact-medium-firm", w("franja", 2, -0.05), -15], ["impact-medium-firm", w("quinientos", 3, -0.05), -16],
    ["shimmer-medium-soft", w("medida", 4, -0.1), -14], ["cinematic-drum-big", w("soconusco", 6, -0.05), -12],
    ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["cortoTacana35"] = lambda: corto("amb:aves", None, "agosto", 2, [*CUENTA()])
S["cortoTacana36"] = lambda: corto("amb:aves", None, "raíz", 2, [*CUENTA()])
S["rambutan11"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w("compras", 0, -0.05), -14],
    ["amb:aves", L(1), -20, L(7)], ["impact-medium-firm", w("primero", 1, -0.05), -16],
    ["impact-medium-firm", w("segundo", 2, -0.05), -16], ["impact-medium-firm", w("tercero", 3, -0.05), -16],
    ["impact-medium-firm", w("cuarto", 4, -0.05), -16], ["shimmer-medium-soft", w("probar", 5, -0.1), -14],
    ["cinematic-drum-big", w("mercado", 6, -0.05), -12],
    ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["cortoTacana37"] = lambda: corto("amb:aves", None, "cinco", 2, [*CUENTA()])
S["cortoTacana38"] = lambda: corto("amb:aves", None, "malayo", 2, [*CUENTA()])
S["rambutan7"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(2)], ["boom-hit-soft", w("delicada", 0, -0.05), -14],
    ["impact-medium-firm", w("golpea", 1, -0.05), -16], ["amb:aves", L(2), -20, L(6)],
    ["shimmer-medium-soft", w("rojo", 2, -0.1), -14], ["cinematic-drum-big", w("siete", 3, -0.05), -12],
    ["amb:viento", L(6), -22, L(7)], ["cinematic-slam-big", w("tonelada", 6, -0.05), -13],
    ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["secreto11"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:fuego", 0, -19, L(1)], ["amb:suspenso", 0, -22, L(1)],
    ["boom-hit-soft", w("reyes", 0, -0.05), -14],
    ["cinematic-drum-big", w("capital", 1, -0.05), -11], ["amb:viento", L(1), -22, L(4)],
    ["amb:tambores", L(2), -26, L(4)], ["impact-medium-firm", w("barrancos", 3, -0.05), -16],
    ["boom-drop-soft", w("entrada", 3, -0.05), -14],
    ["amb:suspenso", L(4), -20, L(6)], ["riser-4s-soft", w("trampa", 5, -4.0), -17], ["cinematic-slam-big", w("trampa", 5, -0.05), -12],
    ["amb:fuego", L(6), -20, L(7)], ["impact-heavy-soft", w("vivos", 6, -0.05), -14], ["boom-hit-soft", w("ciudad", 6, -0.05), -13],
    ["shimmer-medium-soft", w("mentira", 7, -0.1), -14],
    ["amb:aves", L(8), -17, L(9)], ["shimmer-medium-soft", w("rambután", 8, -0.1), -14],
    ["amb:suspenso", L(9), -19, L(N)], ["cinematic-drum-massive", w("continuará", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["secreto12"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["shimmer-medium-soft", w("oro", 0, -0.1), -14],
    ["boom-hit-soft", w("aliados", 0, -0.05), -14],
    ["cinematic-drum-big", w("iximché", 1, -0.05), -11], ["amb:viento", L(1), -22, L(4)], ["amb:aves", L(2), -21, L(4)],
    ["impact-medium-firm", w("foso", 3, -0.05), -16],
    ["amb:tambores", L(4), -26, L(6)], ["cinematic-slam-big", w("capital", 5, -0.05), -12],
    ["amb:suspenso", L(6), -20, L(8)], ["boom-drop-soft", w("abandonaron", 6, -0.05), -13],
    ["amb:fuego", w("quemaron", 7, -0.5), -19, L(8)], ["impact-heavy-soft", w("quemaron", 7, -0.05), -13],
    ["amb:aves", L(8), -17, L(9)], ["shimmer-medium-soft", w("rambután", 8, -0.1), -14],
    ["amb:suspenso", L(9), -19, L(N)], ["cinematic-drum-massive", w("continuará", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["secreto13"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:agua", 0, -19, L(N)], ["amb:suspenso", 0, -23, L(1)],
    ["boom-hit-soft", w("tarde", 0, -0.05), -14],
    ["cinematic-drum-big", w("atitlán", 1, -0.05), -11], ["amb:aves", L(1), -22, L(3)],
    ["amb:tambores", L(2), -26, L(4)], ["impact-medium-firm", w("calzada", 3, -0.05), -16],
    ["boom-drop-soft", w("caballos", 4, -0.05), -14],
    ["cinematic-slam-big", w("dieciocho", 5, -0.05), -12], ["amb:suspenso", L(5), -21, L(7)],
    ["riser-4s-soft", w("canoas", 6, -4.0), -17], ["boom-hit-soft", w("canoas", 6, -0.05), -13],
    ["impact-heavy-soft", w("vacía", 7, -0.05), -14],
    ["amb:aves", L(8), -18, L(9)], ["shimmer-medium-soft", w("rambután", 8, -0.1), -14],
    ["amb:suspenso", L(9), -19, L(N)], ["cinematic-drum-massive", w("continuará", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["secreto10"] = lambda: [
    ["whoosh-slow-soft", w("pájaro", 0, -0.4), -14], ["amb:viento", 0, -22, L(1)], ["amb:suspenso", 0, -23, L(2)],
    ["shimmer-medium-soft", w("quetzal", 0, -0.1), -13],
    ["cinematic-drum-big", w("tecún", 1, -0.05), -11], ["amb:tambores", L(1), -24, L(4)],
    ["impact-medium-firm", w("alvarado", 2, -0.05), -16], ["amb:galope", L(2) + 1.5, -21, L(3)],
    ["fx:relincho", w("caballo", 3, 0.1), -14], ["riser-4s-soft", w("solo", 3, -4.0), -17], ["boom-hit-soft", w("solo", 3, -0.05), -14],
    ["amb:galope", L(4) + 0.1, -18, w("cayó", 4)], ["cinematic-slam-big", w("cayó", 4, -0.05), -12],
    ["whoosh-slow-soft", w("lanza", 5, -0.3), -13], ["impact-heavy-soft", w("alcanzó", 5, -0.05), -13], ["amb:suspenso", L(5), -21, L(7)],
    ["whoosh-slow-soft", w("quetzal", 6, -0.4), -15], ["shimmer-medium-soft", w("rojo", 6, -0.1), -12], ["amb:viento", L(6), -22, L(7)],
    ["amb:selva", L(7), -21, L(8)], ["cinematic-drum-big", w("héroe", 7, -0.05), -13],
    ["amb:aves", L(8), -18, L(9)], ["shimmer-medium-soft", w("rambután", 8, -0.1), -14],
    ["amb:suspenso", L(9), -20, L(N)], ["cinematic-drum-massive", w("leyenda", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["secreto14"] = lambda: [
    ["whoosh-slow-soft", w("flecha", 0, -0.3), -15], ["amb:olas", 0, -21, L(N)], ["amb:suspenso", 0, -23, L(1)],
    ["boom-hit-soft", w("conquistador", 0, -0.05), -14],
    ["cinematic-drum-big", w("junio", 1, -0.05), -11], ["amb:aves", L(1), -22, L(3)],
    ["shimmer-medium-soft", w("cacao", 2, -0.1), -14],
    ["impact-medium-firm", w("algodón", 3, -0.05), -16], ["amb:tambores", L(3), -26, L(6)],
    ["amb:galope", L(4) + 0.1, -17, L(5)], ["fx:relincho", w("vuelta", 4, -0.6), -15], ["riser-4s-soft", w("vuelta", 4, -4.0), -17], ["cinematic-slam-big", w("vuelta", 4, -0.05), -12],
    ["impact-heavy-soft", w("levantarse", 5, -0.05), -14],
    ["whoosh-slow-soft", L(6) + 0.2, -14], ["boom-drop-soft", w("muslo", 6, -0.05), -12], ["amb:suspenso", L(6), -20, L(8)],
    ["shimmer-medium-soft", w("atonal", 7, -0.1), -14],
    ["amb:aves", L(8), -18, L(9)], ["shimmer-medium-soft", w("rambután", 8, -0.1), -14],
    ["amb:suspenso", L(9), -19, L(N)], ["cinematic-drum-massive", w("continuará", 9, -0.05), -14],
    ["sting-warm-long", L(N), -9],
]
S["secreto15"] = lambda: [
    ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -23, L(1)], ["amb:grillos", 0, -24, L(1)],
    ["shimmer-medium-soft", w("soconusco", 0, -0.1), -15],
    ["cinematic-drum-big", w("iximché", 1, -0.05), -11], ["amb:viento", L(1), -22, L(3)], ["shimmer-medium-soft", w("capital", 1, -0.1), -14],
    ["impact-medium-firm", w("almolonga", 2, -0.05), -16],
    ["amb:aves", L(3), -21, L(4)], ["boom-hit-soft", w("provincia", 3, -0.05), -14],
    ["amb:viento", L(4), -20, L(5)], ["boom-drop-soft", w("enfermedades", 4, -0.05), -13],
    ["amb:suspenso", L(5), -21, L(8)], ["amb:galope", L(5) + 0.1, -17, w("espantado", 6, 0.6)],
    ["fx:relincho", w("espantado", 6, -0.4), -12], ["cinematic-slam-big", w("encima", 6, -0.05), -12],
    ["impact-heavy-soft", w("murió", 6, -0.05), -14],
    ["boom-drop-soft", w("caballo", 7, -0.05), -12],
    ["amb:grillos", L(8), -22, L(10)], ["shimmer-medium-soft", w("cervantes", 8, -0.1), -14],
    ["impact-medium-firm", w("no", 9, -0.05), -16], ["shimmer-medium-soft", w("quijote", 9, -0.1), -14],
    ["amb:aves", L(10), -18, L(11)], ["shimmer-medium-soft", w("rambután", 10, -0.1), -14],
    ["amb:tambores", L(11), -24, L(N)], ["cinematic-drum-massive", w("termina", 11, -0.05), -13],
    ["sting-warm-long", L(N), -9],
]
def corto(intro_amb, revela, palabra_rev, linea_rev, extra):
    return [
        ["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -21, L(N)], [intro_amb, 0, -21, L(N)],
        *extra,
        ["cinematic-drum-big", w(palabra_rev, linea_rev, -0.05), -9], ["bass-sub-drop-medium", w(palabra_rev, linea_rev, -0.05), -15],
        ["shimmer-medium-soft", w("rambután", N - 1, -0.1), -14],
        ["sting-warm-short", L(N), -9],
    ]
S["cortoTacana4"] = lambda: corto("amb:aves", None, "leyenda", 2, [
    ["time-clock", w("segundos", 0, -0.2), -18], ["tone-step-1", w("tres", 1, 0), -12], ["tone-step-2", w("dos", 1, 0), -12], ["tone-step-3", w("uno", 1, 0), -12],
    ["sting-warm-short", w("rojo", 2, -0.1), -13]])
S["cortoTacana5"] = lambda: corto("amb:viento", None, "trampa", 1, [
    ["impact-medium-firm", w("entrada", 0, -0.05), -15],
    ["amb:fuego", L(2), -19, L(3)], ["boom-hit-soft", w("primero", 2, -0.05), -12], ["shimmer-medium-soft", w("mentira", 2, -0.1), -14],
    ["boom-drop-soft", w("pretexto", 3, -0.05), -14]])
CUENTA = lambda: [["time-clock", w("segundos", 0, -0.2), -18], ["tone-step-1", w("tres", 1, 0), -12], ["tone-step-2", w("dos", 1, 0), -12], ["tone-step-3", w("uno", 1, 0), -12]]
S["cortoTacana6"] = lambda: corto("amb:viento", None, "oro", 2, [*CUENTA(),
    ["shimmer-medium-soft", w("hojas", 2, -0.1), -13], ["boom-drop-soft", w("abandonaron", 2, -0.05), -14]])
S["cortoTacana7"] = lambda: corto("amb:agua", None, "nadando", 2, [*CUENTA(),
    ["impact-medium-firm", w("canoas", 0, -0.05), -16], ["boom-hit-soft", w("tarde", 2, -0.05), -13]])
S["cortoTacana8"] = lambda: corto("amb:olas", None, "algodón", 2, [*CUENTA(),
    ["impact-medium-firm", w("levantar", 0, -0.05), -16], ["impact-heavy-soft", w("flechas", 2, -0.05), -14]])
def corto9():
    c = corto("amb:aves", None, "abril", 2, [*CUENTA(),
        ["shimmer-medium-soft", w("tonelada", 2, -0.1), -14], ["boom-hit-soft", w("tráiler", 2, -0.05), -13],
        ["shimmer-medium-soft", w("apartar", 3, -0.1), -14]])
    return [x for x in c if not (x[0] == "shimmer-medium-soft" and x[1] == w("rambután", N - 1, -0.1))]
S["cortoTacana9"] = corto9
S["cortoTacana10"] = lambda: corto("amb:grillos", None, "cervantes", 2, [*CUENTA(),
    ["shimmer-medium-soft", w("quijote", 2, -0.1), -14], ["impact-medium-firm", w("no", 2, -0.05), -15]])
S["cortoTacana3"] = lambda: corto("amb:aves", None, "cacao", 2, [*CUENTA(),
    ["impact-medium-firm", w("cargas", 2, -0.05), -14], ["amb:tambores", L(2), -25, L(N)]])
S["cortoTacana11"] = lambda: corto("amb:aves", None, "pelo", 2, [*CUENTA(), ["shimmer-medium-soft", w("malayo", 2, -0.1), -14]])
S["cortoTacana12"] = lambda: corto("amb:aves", None, "cuatrocientos", 2, [*CUENTA(), ["shimmer-medium-soft", w("racimos", 2, -0.1), -14]])
S["cortoTacana13"] = lambda: corto("amb:aves", None, "lichi", 2, [*CUENTA(), ["shimmer-medium-soft", w("familia", 2, -0.1), -14]])
S["cortoTacana14"] = lambda: corto("amb:olas", None, "asia", 2, [*CUENTA(), ["shimmer-medium-soft", w("malayo", 2, -0.1), -14]])
S["cortoTacana15"] = lambda: corto("amb:viento", None, "veinte", 2, [*CUENTA(), ["boom-hit-soft", w("pisos", 2, -0.05), -14]])
S["cortoTacana16"] = lambda: corto("amb:aves", None, "seis", 2, [*CUENTA(), ["shimmer-medium-soft", w("racimo", 2, -0.1), -14]])
# partes 12-15 y cortos 39-44
def parte(clave0, medios, fin_amb=7):
    return [["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w(clave0, 0, -0.05), -14],
        ["amb:aves", L(1), -20, L(fin_amb)], *medios,
        ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14], ["sting-warm-long", L(N), -9]]
IMP = lambda p, l: ["impact-medium-firm", w(p, l, -0.05), -16]
BRI = lambda p, l: ["shimmer-medium-soft", w(p, l, -0.1), -14]
TAM = lambda p, l: ["cinematic-drum-big", w(p, l, -0.05), -12]
S["rambutan12"] = lambda: parte("aguijón", [BRI("abeja", 1), IMP("polen", 2), IMP("taparon", 3), TAM("nueve", 4), BRI("colmenas", 5), ["cinematic-slam-big", w("siete", 6, -0.05), -13]])
S["rambutan13"] = lambda: parte("velas", [IMP("semilla", 1), BRI("manteca", 2), BRI("velas", 3), TAM("negro", 4), BRI("verde", 5), IMP("fruta", 6)])
S["rambutan14"] = lambda: parte("fruta", [IMP("seca", 1), BRI("fresca", 2), TAM("machos", 3), IMP("cuatro", 4), BRI("injerto", 5), BRI("roja", 6)])
S["rambutan15"] = lambda: parte("quince", [IMP("asia", 1), BRI("suaves", 2), BRI("abeja", 3), IMP("velas", 4), TAM("cuatrocientos", 5), BRI("lluvia", 6)])
S["cortoTacana39"] = lambda: corto("amb:aves", None, "doscientas", 2, [*CUENTA()])
S["cortoTacana40"] = lambda: corto("amb:aves", None, "nueve", 2, [*CUENTA()])
S["cortoTacana41"] = lambda: corto("amb:aves", None, "negra", 2, [*CUENTA()])
S["cortoTacana42"] = lambda: corto("amb:selva", None, "tres", 2, [*CUENTA()])
S["cortoTacana43"] = lambda: corto("amb:aves", None, "dos", 2, [*CUENTA()])
S["cortoTacana44"] = lambda: corto("amb:aves", None, "ciento", 2, [*CUENTA()])
# Chiapas desde el cielo
def cielo(clave0, medios, amb="amb:viento"):
    return [["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w(clave0, 0, -0.05), -14],
        [amb, L(1), -20, L(9)], *medios, BRI("rambután", 7),
        ["amb:suspenso", L(9), -20, L(N)], ["cinematic-drum-massive", w("parte", 9, -0.05), -14], ["sting-warm-long", L(N), -9]]
def cielo7(clave0, medios, amb="amb:viento"):
    return [["whoosh-slow-soft", 0.3, -18], ["amb:suspenso", 0, -22, L(1)], ["boom-hit-soft", w(clave0, 0, -0.05), -14],
        [amb, L(1), -20, L(8)], *medios,
        ["amb:suspenso", L(8), -20, L(N)], ["cinematic-drum-massive", w("parte", 8, -0.05), -14], ["sting-warm-long", L(N), -9]]
S["cielo1"] = lambda: cielo("volcán", [IMP("chichón", 1), TAM("marzo", 2), ["cinematic-slam-big", w("explosiones", 3, -0.05), -12], ["amb:fuego", L(3), -18, L(4)], TAM("tierra", 5), IMP("cráter", 6), BRI("selva", 7)])
S["cielo2"] = lambda: cielo("montaña", [IMP("sumidero", 1), BRI("grijalva", 2), TAM("millones", 3), BRI("fósiles", 4), IMP("cocodrilos", 5), BRI("serpiente", 6)], "amb:agua")
S["cielo3"] = lambda: cielo("turquesa", [BRI("azul", 1), IMP("roca", 2), BRI("minerales", 3), IMP("escalones", 4), TAM("noviembre", 5), BRI("volvió", 6)], "amb:agua")
S["cortoTacana45"] = lambda: corto("amb:viento", None, "chichón", 2, [*CUENTA()])
S["cortoTacana46"] = lambda: corto("amb:viento", None, "tres", 2, [*CUENTA()])
S["cortoTacana47"] = lambda: corto("amb:agua", None, "mil", 2, [*CUENTA()])
S["cortoTacana48"] = lambda: corto("amb:agua", None, "cocodrilo", 2, [*CUENTA()])
S["cortoTacana49"] = lambda: corto("amb:agua", None, "minerales", 2, [*CUENTA()])
S["cortoTacana50"] = lambda: corto("amb:agua", None, "azul", 2, [*CUENTA()])
S["cielo4"] = lambda: cielo("colores", [IMP("montebello", 1), TAM("cincuenta", 2), BRI("minerales", 3), IMP("mil", 4), TAM("mil", 5), IMP("sucia", 6)], "amb:agua")
S["cielo5"] = lambda: cielo("río", [IMP("yaxchilán", 1), BRI("usumacinta", 2), IMP("lancha", 3), BRI("cien", 4), TAM("jaguar", 5), IMP("abandonada", 6)], "amb:selva")
S["cielo6"] = lambda: cielo("rey", [IMP("palenque", 1), IMP("escalera", 2), BRI("tres", 3), TAM("tumba", 4), BRI("jade", 5), IMP("doce", 6)], "amb:selva")
S["cielo7"] = lambda: cielo7("gigante", [IMP("tacaná", 1), BRI("tajumulco", 2), TAM("erupción", 3), IMP("doscientas", 4), BRI("ríos", 5), BRI("rambután", 6)])
S["cortoTacana51"] = lambda: corto("amb:agua", None, "cincuenta", 2, [*CUENTA()])
S["cortoTacana52"] = lambda: corto("amb:agua", None, "montebello", 2, [*CUENTA()])
S["cortoTacana53"] = lambda: corto("amb:selva", None, "lancha", 2, [*CUENTA()])
S["cortoTacana54"] = lambda: corto("amb:selva", None, "sesenta", 2, [*CUENTA()])
S["cortoTacana55"] = lambda: corto("amb:selva", None, "jade", 2, [*CUENTA()])
S["cortoTacana56"] = lambda: corto("amb:selva", None, "doce", 2, [*CUENTA()])
S["cortoTacana57"] = lambda: corto("amb:viento", None, "cuatro", 2, [*CUENTA()])
S["cortoTacana58"] = lambda: corto("amb:viento", None, "ochenta", 2, [*CUENTA()])
# México desde el cielo: las palabras clave salen de voz_local/mexico.py
MEX = json.load(open("/home/user/rambutan-chiapas/videos/voz_local/mexico_sfx.json"))
MEX.update(json.load(open("/home/user/rambutan-chiapas/videos/voz_local/mundo_sfx.json")))
MEX.update(json.load(open("/home/user/rambutan-chiapas/videos/voz_local/guerra_sfx.json")))
MEX.update(json.load(open("/home/user/rambutan-chiapas/videos/voz_local/leyendas_sfx.json")))
MEX.update(json.load(open("/home/user/rambutan-chiapas/videos/voz_local/piratas_sfx.json")))
MEX.update(json.load(open("/home/user/rambutan-chiapas/videos/voz_local/frutas_sfx.json")))
MEX.update(json.load(open("/home/user/rambutan-chiapas/videos/voz_local/nunca_sfx.json")))
MEX.update(json.load(open("/home/user/rambutan-chiapas/videos/voz_local/ciudades_sfx.json")))
def mexico(cues):
    golpes = [IMP, TAM, BRI, TAM, IMP, BRI]
    return cielo(cues[0], [golpes[i](*c) for i, c in enumerate(cues[1:])])
for id_, c_ in MEX.items():
    S[id_] = (lambda c_=c_: mexico(c_)) if id_.startswith(("mexico", "volcan", "maya", "guerra", "leyenda", "pirata")) else (lambda c_=c_: corto("amb:viento", None, c_, 2, [*CUENTA()]))
c = S[ID]()
json.dump(c, open(sys.argv[3], "w"))
print(len(c), "cues")
