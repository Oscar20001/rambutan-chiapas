"""Serie "Piratas en México" (6 partes y cortos 121-132): guiones, escenas (src/guiones/pirata_episodios.json) y palabras clave del sonido.
Uso: python3 voz_local/piratas.py   (desde videos/). Escenas 3D: src/Piratas.tsx (tomas 400-457)."""
import json, re
from pathlib import Path
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = "[excited] ¡Ixchel, Frutas del Soconusco! Rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! [warm] Venta desde abril. Teléfonos aquí en pantalla."
W = "en.wikipedia.org/wiki/"
DRAK = W + "Francis_Drake%27s_circumnavigation (Guatulco 1579, six days unloading silver); Thomas_Cavendish%27s_circumnavigation (burned Huatulco, Aug 1587); theeyehuatulco.com (legend of the cross)"
GALE = W + "Thomas_Cavendish%27s_circumnavigation (Santa Ana, 600 tons, no cannons, Nov 4 1587 near Cabo San Lucas, burned Nov 17, survivors to Acapulco Dec 7)"
CAMP = W + "Sack_of_Campeche_(1663) (more than 20 ships, 1,000 men landed at night, 150 militia on flat roofs, two hours, 14 ships taken, Henry Morgan)"
LORE = W + "Attack_on_Veracruz and Laurens_de_Graaf (two captured Spanish warships in front, militia asleep, Isla de Sacrificios, duel; tall, blond, moustache)"
MURA = "poresto.com (2,560 m, 8 bastions, 4 gates, 1686-1704); ebsco Historic Fortified Town of Campeche (1685 attack, UNESCO 1999); kiddle Murallas de Campeche (8.4 m)"
TINT = W + "Haematoxylum_campechianum (logwood, dye, camps, pirates, histology); cicy.repositorioinstitucional.mx Trejo Dampier (Laguna de Términos 1676)"
PARTES = [
 (DRAK, [
  "[mysterious] Un barco sale de la niebla, frente a la costa de Oaxaca… [pause] [breath] y no es español.",
  "[serious] Es mil quinientos setenta y nueve. Su capitán se llama Francis Drake.",
  "[amazed] Ya viene cargado: a otro barco le quitó tanta plata… ¡que tardaron seis días en pasarla!",
  "[mysterious] Sus hombres desembarcan en Huatulco, y casi nadie puede detenerlos.",
  "[curious] Se llevan una cadena de oro, plata, seda… [laughs] ¡y hasta la vajilla!",
  "[serious] Ocho años después llega otro pirata, Cavendish. Y quema todo el pueblo.",
  "[whispers] Cuentan que solo quedó de pie una cruz de madera. Ni con un hacha pudieron tirarla.",
  "[warm] En nuestra costa también hay un tesoro, pero es rojo y crece en los árboles: el rambután.",
  "[curious] ¿Tú qué habrías escondido primero? Dime en los comentarios.",
  "[mysterious] Esta es la parte uno de seis. Y mañana: el galeón que cruzó el mar sin un solo cañón."],
  [400, 401, 402, 403, 404, 405, 406, 35, 404, 410],
  [B(0, "niebla", "ALGO SALE DE LA NIEBLA"), S(0, "español", "NO ES ESPAÑOL", ROJO), B(1, "drake", "FRANCIS DRAKE"), S(1, "mil", "AÑO 1579"), B(2, "seis", "6 DÍAS PASANDO PLATA"), B(3, "huatulco", "📍 HUATULCO"), S(3, "desembarcan", "OAXACA", VERDE), B(4, "vajilla", "¡HASTA LA VAJILLA!"), B(5, "quema", "QUEMA EL PUEBLO"), S(5, "cavendish", "CAVENDISH, 1587"), B(6, "cruz", "SOLO QUEDÓ LA CRUZ"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "escondido", "¿QUÉ ESCONDERÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: EL GALEÓN SIN CAÑONES")],
  ["niebla", ("drake", 1), ("plata", 2), ("huatulco", 3), ("vajilla", 4), ("quema", 5), ("cruz", 6)]),
 (GALE, [
  "[mysterious] Un galeón enorme regresa de Asia… [pause] [breath] y dos barcos lo están esperando.",
  "[amazed] Se llama Santa Ana. ¡Trae seda, especias y oro!",
  "[serious] Cruzó todo el Pacífico: desde Filipinas hasta Baja California.",
  "[curious] Pero tiene un problema. [pause] ¡No lleva ni un solo cañón!",
  "[laughs] Los quitaron para cargar más mercancía. Mala idea.",
  "[amazed] El pirata Cavendish lo persigue por horas… ¡y abre fuego!",
  "[serious] El galeón se rinde. Le quitan el tesoro, y después lo queman.",
  "[warm] El rambután también viene de Asia. Pero hoy crece aquí, en Chiapas.",
  "[curious] ¿Tú qué te habrías llevado: la seda, las especias o el oro?",
  "[mysterious] Esta es la parte dos de seis. Y mañana: la noche que mil piratas llegaron a Campeche."],
  [410, 411, 412, 413, 414, 415, 416, 41, 411, 420],
  [B(0, "galeón", "UN GALEÓN DE ASIA"), S(0, "esperando", "LO ESTÁN ESPERANDO", ROJO), B(1, "santa", "EL SANTA ANA"), S(1, "seda", "SEDA, ESPECIAS Y ORO"), B(2, "pacífico", "CRUZÓ EL PACÍFICO"), S(2, "california", "📍 BAJA CALIFORNIA", VERDE), B(3, "cañón", "¡SIN CAÑONES!"), B(4, "mercancía", "MÁS CARGA…"), B(5, "fuego", "¡ABRE FUEGO!"), S(5, "cavendish", "CAVENDISH, 1587"), B(6, "queman", "LO QUEMAN"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), S(7, "chiapas", "📍 CHIAPAS", VERDE), B(8, "oro", "¿SEDA, ESPECIAS U ORO? 👇", fila=2), S(9, "mañana", "MAÑANA: MIL PIRATAS")],
  ["galeón", ("seda", 1), ("pacífico", 2), ("cañón", 3), ("mercancía", 4), ("fuego", 5), ("queman", 6)]),
 (CAMP, [
  "[whispers] Campeche, de noche. Todos duermen… [pause] [breath] menos ellos.",
  "[serious] Son mil piratas. Bajan a la playa sin hacer ruido.",
  "[mysterious] Afuera esperan más de veinte barcos. Es el año mil seiscientos sesenta y tres.",
  "[amazed] Amanece, ¡y los ven! En la ciudad solo hay ciento cincuenta defensores.",
  "[serious] Se suben a las azoteas de piedra y pelean desde arriba. Aguantan dos horas.",
  "[mysterious] Entre los piratas viene un joven que será muy famoso: Henry Morgan.",
  "[serious] Al final se llevan la plata… y también catorce barcos del puerto.",
  "[laughs] A nuestra huerta también llegan de madrugada, pero en tráiler y por rambután.",
  "[curious] ¿Tú te subías a la azotea o corrías? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte tres de seis. Y mañana: el pirata que engañó a todo Veracruz."],
  [420, 421, 422, 423, 424, 425, 426, 37, 424, 430],
  [B(0, "duermen", "TODOS DUERMEN…"), S(0, "campeche", "📍 CAMPECHE", VERDE), B(1, "piratas", "MIL PIRATAS"), B(2, "veinte", "MÁS DE 20 BARCOS"), S(2, "mil", "AÑO 1663"), B(3, "defensores", "SOLO 150 DEFENSORES"), B(4, "azoteas", "PELEAN EN LAS AZOTEAS"), B(5, "morgan", "HENRY MORGAN"), B(6, "catorce", "SE LLEVAN 14 BARCOS"),
   B(7, "tráiler", "🚛 TRAE TU TRÁILER"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "azotea", "¿PELEAS O CORRES? 👇", fila=2), S(9, "mañana", "MAÑANA: EL ENGAÑO DE VERACRUZ")],
  ["duermen", ("piratas", 1), ("veinte", 2), ("defensores", 3), ("azoteas", 4), ("morgan", 5), ("catorce", 6)]),
 (LORE, [
  "[curious] Llegan dos barcos españoles a Veracruz, y nadie se preocupa… [pause] [breath] Ese fue el error.",
  "[whispers] Los barcos eran robados. Adentro venían piratas.",
  "[serious] Los manda un holandés alto, rubio y con bigote. Le dicen Lorencillo.",
  "[mysterious] Antes de que salga el sol, sus hombres entran al fuerte. ¡Los guardias están dormidos!",
  "[amazed] En unas horas, ¡más de mil piratas toman la ciudad!",
  "[serious] Se llevan a mucha gente a una isla, y piden dinero para soltarla.",
  "[amazed] Hasta los piratas se pelearon entre ellos: ¡dos capitanes en duelo, con espada!",
  "[laughs] Con nosotros no hay engaño: ven, prueba el rambután, y te lo llevas por tonelada.",
  "[curious] ¿Conocías a Lorencillo? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cuatro de seis. Y mañana: la ciudad que se encerró por miedo a los piratas."],
  [430, 431, 432, 433, 434, 435, 436, 31, 432, 440],
  [B(0, "veracruz", "📍 VERACRUZ"), S(0, "error", "ESE FUE EL ERROR", ROJO), B(1, "robados", "¡BARCOS ROBADOS!"), B(2, "lorencillo", "LORENCILLO"), B(3, "dormidos", "GUARDIAS DORMIDOS"), B(4, "mil", "MÁS DE MIL PIRATAS"), S(4, "ciudad", "AÑO 1683"), B(5, "isla", "ISLA DE SACRIFICIOS"), B(6, "duelo", "¡DUELO DE CAPITANES!"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), S(7, "tonelada", "POR TONELADA", VERDE), B(8, "lorencillo", "¿LO CONOCÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: LA CIUDAD ENCERRADA")],
  ["veracruz", ("robados", 1), ("lorencillo", 2), ("dormidos", 3), ("mil", 4), ("isla", 5), ("duelo", 6)]),
 (MURA, [
  "[mysterious] Esta ciudad se cansó de los piratas… [pause] [breath] y se encerró en una muralla.",
  "[serious] Es Campeche. En mil seiscientos ochenta y cinco, Lorencillo la tomó dos meses y la quemó.",
  "[amazed] Entonces la gente dijo: ¡ya basta! Y empezaron a levantar piedra sobre piedra.",
  "[serious] Tardaron dieciocho años en terminarla.",
  "[amazed] Más de dos kilómetros de muro, ¡tan alto como una casa de tres pisos!",
  "[curious] Tenía ocho baluartes con cañones, y solo cuatro puertas para entrar.",
  "[warm] Hoy todavía hay siete, y puedes caminar por arriba. Es Patrimonio de la Humanidad.",
  "[warm] Nosotros no tenemos murallas: la puerta de la huerta se abre en abril, con rambután para todos.",
  "[curious] ¿Ya caminaste por la muralla de Campeche? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cinco de seis. Y mañana: el árbol que volvió leñadores a los piratas."],
  [440, 441, 442, 443, 444, 445, 446, 30, 446, 450],
  [B(0, "muralla", "UNA CIUDAD ENCERRADA"), B(1, "campeche", "📍 CAMPECHE"), S(1, "lorencillo", "LORENCILLO, 1685", ROJO), B(2, "basta", "¡YA BASTA!"), B(3, "dieciocho", "18 AÑOS DE OBRA"), B(4, "kilómetros", "MÁS DE 2 KM DE MURO"), B(5, "ocho", "8 BALUARTES"), S(5, "puertas", "4 PUERTAS"), B(6, "siete", "QUEDAN 7 BALUARTES"),
   B(7, "abril", "ABRIMOS EN ABRIL"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "caminaste", "¿YA FUISTE? 👇", fila=2), S(9, "mañana", "MAÑANA: EL ÁRBOL DE LOS PIRATAS")],
  ["muralla", ("campeche", 1), ("piedra", 2), ("dieciocho", 3), ("muro", 4), ("cañones", 5), ("siete", 6)]),
 (TINT, [
  "[curious] Los piratas buscaban oro… [pause] [breath] pero en Campeche encontraron un árbol.",
  "[mysterious] Lo cortas, lo pones en agua, y el agua se pinta de rojo… o hasta de morado.",
  "[amazed] Es el palo de tinte. ¡En Europa todos lo querían para pintar su ropa!",
  "[serious] Y muchos piratas dejaron el barco, y se hicieron leñadores.",
  "[mysterious] Vivían entre pantanos y mosquitos, en la Laguna de Términos.",
  "[curious] ¿Y sabes qué? Su color todavía se usa hoy: en los laboratorios, para ver células en el microscopio.",
  "[warm] Un árbol mexicano que cambió la ropa del mundo… y también la medicina.",
  "[warm] Nosotros también creemos que el mejor tesoro sale de un árbol: ¡prueba el rambután!",
  "[curious] ¿Cuál historia de piratas te gustó más? Cuéntame en los comentarios.",
  "[warm] Esta es la parte seis, la última de Piratas en México. ¿Qué historia quieres ver ahora?"],
  [450, 451, 452, 453, 454, 455, 456, 39, 432, 400],
  [B(0, "árbol", "EL ÁRBOL DEL TESORO"), B(1, "rojo", "¡EL AGUA SE PINTA!"), B(2, "tinte", "PALO DE TINTE"), B(3, "leñadores", "PIRATAS LEÑADORES"), B(4, "términos", "LAGUNA DE TÉRMINOS"), S(4, "pantanos", "📍 CAMPECHE", VERDE), B(5, "células", "TODAVÍA SE USA"), B(6, "mexicano", "UN ÁRBOL MEXICANO"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "cuál", "¿CUÁL TE GUSTÓ? 👇", fila=2), B(9, "historia", "¿QUÉ SIGUE? 👇", fila=2)],
  ["árbol", ("rojo", 1), ("tinte", 2), ("leñadores", 3), ("pantanos", 4), ("células", 5), ("mexicano", 6)]),
]
# fuente, pregunta, rótulo, respuesta, rótulo, dato, rótulo, línea del rambután, tomas
CORTOS = [
 (DRAK, "Drake robó tanta plata de un barco, que tardaron varios días en pasarla al suyo. [pause] ¿Cuántos días?", ("plata", "🪙 ¿CUÁNTOS DÍAS?"), "¡Seis días! [amazed] La usaron como peso, en el fondo del barco.", ("seis", "¡6 DÍAS!"), "Después atacó Huatulco, en Oaxaca.", ("huatulco", "📍 HUATULCO"), "Nosotros cargamos un tráiler de rambután mucho más rápido.", [402, 402, 407, 403, 35]),
 (DRAK, "Los piratas quemaron Huatulco. Cuentan que solo una cosa quedó de pie. [pause] ¿Qué fue?", ("huatulco", "🔥 ¿QUÉ QUEDÓ?"), "¡Una cruz de madera! [amazed] Ni con un hacha pudieron tirarla.", ("cruz", "¡UNA CRUZ!"), "Por eso la bahía se llama Santa Cruz.", ("santa", "SANTA CRUZ HUATULCO"), "En nuestra costa lo que no falla es el rambután.", [405, 405, 406, 406, 28]),
 (GALE, "Este galeón cruzó el Pacífico cargado de oro y seda. Pero le faltaba algo. [pause] ¿Qué era?", ("galeón", "🤔 ¿QUÉ LE FALTABA?"), "¡Los cañones! [amazed] Así cabía más carga.", ("cañones", "¡LOS CAÑONES!"), "Y por eso lo atraparon los piratas, en Baja California.", ("california", "📍 BAJA CALIFORNIA"), "Tú carga tu tráiler sin miedo: hay rambután de sobra.", [412, 412, 413, 415, 41]),
 (GALE, "El galeón Santa Ana venía de Asia, rumbo al puerto de Acapulco. [pause] ¿De qué país venía?", ("asia", "🌏 ¿DE QUÉ PAÍS?"), "¡De Filipinas! [amazed] El viaje por mar duraba varios meses.", ("filipinas", "¡FILIPINAS!"), "Traía seda, especias y oro.", ("seda", "SEDA, ESPECIAS Y ORO"), "De Asia también viene el rambután que hoy crece en Chiapas.", [410, 410, 412, 411, 24]),
 (CAMP, "Mil piratas atacan Campeche, y hay ciento cincuenta defensores. [pause] ¿Desde dónde pelean?", ("campeche", "⚔️ ¿DESDE DÓNDE?"), "¡Desde las azoteas! [amazed] Las casas eran de piedra.", ("azoteas", "¡LAS AZOTEAS!"), "Aguantaron dos horas, en mil seiscientos sesenta y tres.", ("dos", "AGUANTARON 2 HORAS"), "Desde arriba también se ve bonita nuestra huerta de rambután.", [421, 421, 424, 426, 37]),
 (CAMP, "Cuando los piratas dejaron Campeche, se llevaron algo del puerto. [pause] ¿Qué se llevaron?", ("puerto", "⚓ ¿QUÉ SE LLEVARON?"), "¡Catorce barcos! [amazed] Además de la plata.", ("catorce", "¡14 BARCOS!"), "Con ellos venía un joven Henry Morgan.", ("morgan", "HENRY MORGAN"), "Tú llévate algo mejor: toneladas de rambután.", [427, 427, 426, 425, 23]),
 (LORE, "Los piratas llegaron a Veracruz y nadie sospechó. [pause] ¿Cuál fue el truco?", ("veracruz", "🎭 ¿CUÁL FUE EL TRUCO?"), "¡Barcos españoles robados! [amazed] Los pusieron hasta adelante.", ("robados", "¡BARCOS ROBADOS!"), "El jefe era Lorencillo, en mil seiscientos ochenta y tres.", ("lorencillo", "LORENCILLO"), "Aquí no hay truco: puro rambután fresco.", [430, 430, 431, 432, 22]),
 (LORE, "Después de atacar Veracruz, dos capitanes piratas se enojaron. [pause] ¿Cómo lo arreglaron?", ("capitanes", "😠 ¿CÓMO LO ARREGLARON?"), "¡Con un duelo de espadas! [amazed] Lo ganó Lorencillo.", ("duelo", "¡UN DUELO!"), "Pelearon por la gente que tenían prisionera.", ("prisionera", "POR LOS PRISIONEROS"), "Mejor arreglamos todo comiendo rambután.", [437, 437, 436, 435, 21]),
 (MURA, "Campeche se cansó de los piratas y construyó algo enorme. [pause] ¿Qué fue?", ("campeche", "🏴‍☠️ ¿QUÉ CONSTRUYÓ?"), "¡Una muralla! [amazed] Con más de dos kilómetros de piedra.", ("muralla", "¡UNA MURALLA!"), "Tardaron dieciocho años, y todavía puedes caminar por arriba.", ("dieciocho", "18 AÑOS DE OBRA"), "Nuestra puerta sí está abierta: ven por rambután.", [441, 441, 444, 446, 30]),
 (MURA, "La muralla de Campeche tenía ocho fuertes en las esquinas. [pause] ¿Cómo se llaman?", ("ocho", "🏰 ¿CÓMO SE LLAMAN?"), "¡Son los baluartes! [amazed] Desde ahí disparaban los cañones.", ("baluartes", "¡BALUARTES!"), "Hoy quedan siete, y los puedes visitar.", ("siete", "HOY QUEDAN 7"), "Y a nosotros nos puedes visitar en la temporada del rambután.", [445, 445, 447, 446, 39]),
 (TINT, "Los piratas encontraron en Campeche algo que valía mucho, y no era oro. [pause] ¿Qué era?", ("oro", "💰 ¿QUÉ ERA?"), "¡Un árbol! [amazed] Es el palo de tinte. ¡Y pinta de rojo!", ("árbol", "¡UN ÁRBOL!"), "En Europa lo usaban para pintar la ropa.", ("ropa", "PARA PINTAR ROPA"), "Nuestro árbol del tesoro es el rambután.", [454, 454, 450, 452, 22]),
 (TINT, "Si pones esta madera en agua, el agua cambia de color. [pause] ¿De qué color?", ("madera", "🪵 ¿QUÉ COLOR?"), "¡Rojo! [amazed] Es el palo de tinte de Campeche.", ("rojo", "¡ROJO!"), "Hoy se usa para ver células en el microscopio.", ("células", "SE USA EN LABORATORIOS"), "Rojo también es nuestro rambután, pero ese se come.", [457, 457, 451, 455, 28]),
]
eps, sfx = [], {}
# prueba de duración: estos seis salen de unos 20 s (sin dato ni frase extra), tres a la 1 p. m. y tres a las 6 p. m.; los otros seis quedan de 30 s
RAPIDOS = {121, 124, 125, 128, 129, 132}
def guarda(id_, fuente, lineas): Path(f"src/guiones/{id_}.json").write_text(json.dumps({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuente], "lineas": lineas}, ensure_ascii=False, indent=2))
for n, (f, li, tomas, rot, cues) in enumerate(PARTES, 1):
    guarda(f"pirata{n}", f, [*li, LARGO])
    eps.append({"orden": [18] * 10 + [11], "tomas": tomas, "rotulos": [*rot, B(9, "parte", f"PARTE {n} DE 6")]})
    sfx[f"pirata{n}"] = cues
for n, (f, q, rq, a, ra, d, rd, ram, tomas) in enumerate(CORTOS, 121):
    id_ = f"cortoTacana{n}"
    if n in RAPIDOS:
        guarda(id_, f, [f"[curious] {q}", "[whispers] Tres… dos… uno…", f"[excited] {a} [warm] ¿Le atinaste?", BREVE])
        eps.append({"orden": [18] * 3 + [11], "tomas": tomas[:3], "rotulos": [
            B(0, *rq),
            *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
            B(2, *ra), B(2, "atinaste", "¿LE ATINASTE? 👇", fila=2)]})
        sfx[id_] = ra[0]
        continue
    guarda(id_, f, [f"[curious] {q}", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste?", f"[warm] {ram}", BREVE])
    eps.append({"orden": [18] * 5 + [11], "tomas": tomas, "rotulos": [
        B(0, *rq),
        *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
        B(2, *ra), S(3, *rd, VERDE, 0), B(3, "atinaste", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
    sfx[id_] = ra[0]
Path("src/guiones/pirata_episodios.json").write_text(json.dumps(eps, ensure_ascii=False, indent=1))
Path("voz_local/piratas_sfx.json").write_text(json.dumps(sfx, ensure_ascii=False, indent=1))
# cada palabra de un rótulo tiene que estar en su línea
for i, e in enumerate(eps):
    id_ = f"pirata{i+1}" if i < 6 else f"cortoTacana{115+i}"
    L = json.loads(Path(f"src/guiones/{id_}.json").read_text())["lineas"]
    for r in e["rotulos"]:
        if r["w"] not in re.findall(r"\w+", L[r["l"]].lower()): print("FALTA", id_, r["l"], r["w"])
print(len(eps), "episodios")
