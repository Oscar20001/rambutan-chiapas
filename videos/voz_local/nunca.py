"""Serie "Chiapas nunca contado" (6 partes y cortos 145-156): guiones, escenas (src/guiones/nunca_episodios.json) y palabras clave del sonido.
Uso: python3 voz_local/nunca.py   (desde videos/). Escenas 3D: src/Nunca.tsx (tomas 600-658)."""
import json, re
from pathlib import Path
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = "[excited] ¡Ixchel, Frutas del Soconusco! Rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! [warm] Venta desde abril. Teléfonos aquí en pantalla."
JAP = "jica.go.jp/spanish/about/publications/mundi/2010/2010_02_sp.html; mexicodesconocido.com.mx (Colonia Enomoto: 36 jóvenes, marzo-mayo 1897, malaria, cooperativa, farmacia, diccionario)"
ALE = "elfinanciero.com.mx (15 haciendas, 1888, quinta generación); en.wikipedia.org/wiki/Soconusco (nombres alemanes, principal exportador 1890-1910, 11.5 millones de kg 1895-1900)"
PAIS = "scielo.org.mx rpfd v19 e101 (acuerdo 31 ago 1825, sin tropas ni contribuciones, solo ayuntamientos hasta 1842); en.wikipedia.org/wiki/Soconusco (1842, 1882)"
MARI = "en.wikipedia.org/wiki/Marimba (1545 Jiquipilas, 1892 Corazón de Jesús Borras, 1897, origen africano en discusión)"
AMBA = "gaceta.unam.mx; unamglobal.unam.mx (Hymenaea, 23 a 15 millones de años); abc.com.py lagartija completa 2013; en.wikipedia.org/wiki/Mexican_Amber (Simojovel)"
TREN = "dialnet.unirioja.es 7404328 (Panamerican Railroad, 1902-1908, 4,067 t de café en 1910); liminar.cesmeca.mx 949 (Tapachula 1908, Stan 2005)"
PARTES = [
 (JAP, [
  "[mysterious] En mil ochocientos noventa y siete, treinta y seis jóvenes japoneses llegaron a Chiapas… [pause] [breath] y casi nadie lo cuenta.",
  "[serious] Salieron de Yokohama en barco, y cruzaron el océano más grande del mundo.",
  "[curious] Su sueño era sembrar café, en las tierras de Acacoyagua.",
  "[serious] Pero llegaron con las lluvias, y sus tierras… [amazed] ¡eran pura selva!",
  "[sad] Les dio malaria, y se acabó el dinero. Unos diez se fueron a los dos meses.",
  "[warm] Los que se quedaron no se rindieron: abrieron una farmacia, y a los pobres les daban la medicina gratis.",
  "[amazed] ¡Hasta hicieron un diccionario de español y japonés!",
  "[warm] En esta misma tierra, el Soconusco, crece hoy nuestro rambután, otro que vino de Asia.",
  "[curious] En Acacoyagua todavía hay apellidos japoneses. ¿Conoces a alguien? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte uno de seis. Y mañana: los pueblos de Chiapas con nombre alemán."],
  [600, 601, 602, 603, 604, 605, 606, 31, 607, 610],
  [B(0, "japoneses", "36 JÓVENES JAPONESES"), S(0, "mil", "AÑO 1897"), B(1, "yokohama", "DESDE YOKOHAMA"), B(2, "café", "QUERÍAN SEMBRAR CAFÉ"), S(2, "acacoyagua", "📍 ACACOYAGUA, CHIAPAS", VERDE), B(3, "selva", "¡ERA PURA SELVA!"), B(4, "malaria", "LES DIO MALARIA"), B(5, "farmacia", "MEDICINA GRATIS"), B(6, "diccionario", "ESPAÑOL – JAPONÉS"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "apellidos", "¿CONOCES A ALGUIEN? 👇", fila=2), S(9, "mañana", "MAÑANA: LOS ALEMANES DEL CAFÉ")],
  ["japoneses", ("yokohama", 1), ("café", 2), ("selva", 3), ("malaria", 4), ("farmacia", 5), ("diccionario", 6)]),
 (ALE, [
  "[mysterious] Hamburgo, Prusia y Bremen… [pause] [breath] no están en Alemania. ¡Están en las montañas de Chiapas!",
  "[serious] Eran fincas de café. Desde mil ochocientos ochenta y ocho, familias alemanas llegaron a Tapachula.",
  "[curious] ¿Y por qué tan lejos? Por la sierra: aire fresco, mucha lluvia, y tierra de volcán.",
  "[warm] Miles de manos cortaban el café, granito por granito, solo los rojos.",
  "[serious] Luego lo secaban al sol, en patios enormes, y lo movían todo el día.",
  "[amazed] En cinco años salieron más de once millones de kilos. ¡El Soconusco era el que más café vendía en México!",
  "[warm] Más de un siglo después, algunas fincas siguen ahí. La Hamburgo ya va en la quinta generación.",
  "[laughs] El café es de montaña; el rambután, de tierra caliente. ¡Y aquí tenemos las dos!",
  "[curious] ¿Tú cómo tomas tu café? Dime en los comentarios.",
  "[mysterious] Esta es la parte dos de seis. Y mañana: la tierra que no era de ningún país."],
  [610, 611, 612, 613, 614, 615, 616, 24, 617, 620],
  [B(0, "alemania", "¿ALEMANIA?"), S(0, "chiapas", "📍 SIERRA DE CHIAPAS", VERDE), B(1, "café", "FINCAS DE CAFÉ"), S(1, "mil", "DESDE 1888"), B(2, "volcán", "TIERRA DE VOLCÁN"), B(3, "rojos", "SOLO LOS ROJOS"), B(4, "sol", "SECADO AL SOL"), B(5, "once", "11 MILLONES DE KILOS"), B(6, "quinta", "QUINTA GENERACIÓN"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "café", "☕ ¿CÓMO LO TOMAS? 👇", fila=2), S(9, "mañana", "MAÑANA: LA TIERRA SIN PAÍS")],
  ["hamburgo", ("café", 1), ("sierra", 2), ("rojos", 3), ("patios", 4), ("once", 5), ("siguen", 6)]),
 (PAIS, [
  "[mysterious] Hubo una tierra en México que durante diecisiete años… [pause] [breath] no fue de ningún país.",
  "[curious] Era el Soconusco. Lo querían México y Centroamérica, los dos al mismo tiempo.",
  "[serious] En mil ochocientos veinticinco hicieron un trato: nadie mete soldados, y nadie cobra impuestos.",
  "[amazed] ¿Y quién mandaba? ¡Cada pueblo! Los alcaldes cobraban, cuidaban y juzgaban.",
  "[whispers] Y como nadie podía entrar por ellos, ahí se escondían los perseguidos, sobre todo sacerdotes.",
  "[serious] Hasta que en mil ochocientos cuarenta y dos, el presidente Santa Anna mandó sus tropas.",
  "[warm] Cuarenta años después, los dos países pusieron la frontera: en el río Suchiate.",
  "[laughs] Hoy el Soconusco es de México… ¡y su rambután puede ser tuyo!",
  "[curious] ¿Tú de qué estado me ves? Escríbelo en los comentarios.",
  "[mysterious] Esta es la parte tres de seis. Y mañana: el instrumento que canta con madera."],
  [620, 621, 622, 623, 624, 625, 626, 35, 627, 630],
  [B(0, "ningún", "¿DE NINGÚN PAÍS?"), S(0, "diecisiete", "17 AÑOS"), B(1, "soconusco", "EL SOCONUSCO"), B(2, "trato", "EL TRATO"), S(2, "mil", "AÑO 1825"), B(3, "pueblo", "¡MANDABA CADA PUEBLO!"), B(4, "escondían", "TIERRA DE REFUGIO"), B(5, "tropas", "LLEGAN LAS TROPAS"), S(5, "mil", "AÑO 1842"), B(6, "suchiate", "EL RÍO SUCHIATE"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "estado", "¿DE QUÉ ESTADO ERES? 👇", fila=2), S(9, "mañana", "MAÑANA: LA MADERA QUE CANTA")],
  ["ningún", ("soconusco", 1), ("trato", 2), ("pueblo", 3), ("escondían", 4), ("tropas", 5), ("río", 6)]),
 (MARI, [
  "[mysterious] Esto es madera… [pause] [breath] pero cuando la golpean, canta.",
  "[warm] Es la marimba, el corazón de Chiapas. Y es más vieja de lo que crees.",
  "[amazed] Un papel de mil quinientos cuarenta y cinco ya habla de una, ¡en Jiquipilas, Chiapas!",
  "[curious] ¿De dónde vino? Muchos piensan que la idea llegó con los africanos, y aquí se hizo nuestra.",
  "[serious] Pero le faltaban notas. Solo tenía una fila de teclas, como un piano sin las negras.",
  "[amazed] Hasta que un músico de Chiapas, llamado Corazón de Jesús Borras, ¡le puso otra fila! Fue en mil ochocientos noventa y dos.",
  "[warm] Con el teclado doble, la marimba ya podía tocar de todo: ¡hasta un vals!",
  "[laughs] Y si la marimba pone la fiesta, el rambután pone el postre.",
  "[curious] ¿Has bailado con marimba? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cuatro de seis. Y mañana: la piedra que guarda animales."],
  [630, 631, 632, 633, 634, 635, 636, 22, 637, 640],
  [B(0, "madera", "¿MADERA QUE CANTA?"), B(1, "marimba", "LA MARIMBA"), B(2, "jiquipilas", "¡YA EXISTÍA!"), B(3, "africanos", "UNA IDEA DE ÁFRICA"), B(4, "fila", "LE FALTABAN NOTAS"), B(5, "corazón", "CORAZÓN DE JESÚS BORRAS"), S(5, "mil", "AÑO 1892"), B(6, "doble", "TECLADO DOBLE"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "marimba", "¿LA HAS BAILADO? 👇", fila=2), S(9, "mañana", "MAÑANA: LA PIEDRA CON ANIMALES")],
  ["madera", ("marimba", 1), ("papel", 2), ("africanos", 3), ("notas", 4), ("fila", 5), ("doble", 6)]),
 (AMBA, [
  "[mysterious] Dentro de esta piedra hay un insecto… [pause] [breath] que murió hace veintitrés millones de años.",
  "[curious] Es ámbar de Chiapas. Y no es una piedra: ¡es resina de árbol!",
  "[serious] La resina bajaba por el tronco, espesa y pegajosa. Y el que la tocaba… [whispers] ya no salía.",
  "[warm] Luego quedó bajo la tierra, y con millones de años se hizo dura como piedra.",
  "[amazed] Han encontrado hormigas, arañas, alacranes… ¡y hasta una lagartija completa!",
  "[serious] En Simojovel, los mineros lo buscan a mano, en túneles oscuros y angostos.",
  "[warm] Afuera lo pulen, y aparece ese color de miel. Muchos lo usan como protección.",
  "[laughs] El ámbar tarda millones de años; el rambután, solo una temporada. ¡Y empieza en abril!",
  "[curious] ¿Qué animal te gustaría encontrar adentro? Dime en los comentarios.",
  "[mysterious] Esta es la parte cinco de seis. Y mañana: el tren que despertó a la costa."],
  [640, 641, 642, 643, 644, 645, 646, 37, 647, 650],
  [B(0, "insecto", "¿QUÉ HAY ADENTRO?"), S(0, "veintitrés", "23 MILLONES DE AÑOS"), B(1, "ámbar", "ÁMBAR DE CHIAPAS"), B(2, "resina", "LA TRAMPA PERFECTA"), B(3, "tierra", "MILLONES DE AÑOS"), B(4, "lagartija", "¡UNA LAGARTIJA!"), B(5, "mineros", "LOS MINEROS"), S(5, "simojovel", "📍 SIMOJOVEL, CHIAPAS", VERDE), B(6, "miel", "COLOR DE MIEL"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "animal", "¿QUÉ ANIMAL? 👇", fila=2), S(9, "mañana", "MAÑANA: EL TREN DE LA COSTA")],
  ["insecto", ("ámbar", 1), ("resina", 2), ("tierra", 3), ("lagartija", 4), ("mineros", 5), ("pulen", 6)]),
 (TREN, [
  "[mysterious] Antes de mil novecientos ocho, salir de Tapachula era una aventura… [pause] [breath] hasta que se oyó esto.",
  "[amazed] ¡El tren! Lo construyó una compañía de Estados Unidos, el Ferrocarril Panamericano.",
  "[serious] Tardaron seis años. Había que cruzar selva, calor, y un montón de ríos.",
  "[warm] Cada estación despertó a un pueblo: llegaban viajeros, comida, noticias y negocios.",
  "[amazed] Y sacaba el café: en un solo año, ¡más de cuatro mil toneladas!",
  "[sad] En dos mil cinco, el huracán Stan se llevó puentes y vías… y el tren se apagó.",
  "[warm] Hoy todavía se ven los rieles, y hay abuelos que cuentan cómo sonaba.",
  "[excited] Hoy la fruta del Soconusco viaja por carretera: ¡trae tu tráiler, y llévate el rambután!",
  "[curious] ¿Te tocó viajar en tren? Cuéntame en los comentarios.",
  "[warm] Esta es la parte seis, la última de Chiapas nunca contado. ¿Qué historia quieres que cuente ahora?"],
  [650, 651, 652, 653, 654, 655, 656, 31, 657, 653],
  [B(0, "aventura", "¿CÓMO SALÍAN?"), S(0, "mil", "ANTES DE 1908"), B(1, "tren", "¡EL TREN!"), S(1, "panamericano", "FERROCARRIL PANAMERICANO"), B(2, "seis", "6 AÑOS DE OBRA"), B(3, "estación", "LA ESTACIÓN"), B(4, "cuatro", "4,000 TONELADAS DE CAFÉ"), B(5, "huracán", "EL HURACÁN STAN"), S(5, "dos", "AÑO 2005"), B(6, "rieles", "QUEDAN LOS RIELES"),
   B(7, "tráiler", "🚛 TRAE TU TRÁILER"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "tren", "🚂 ¿TE TOCÓ? 👇", fila=2), S(9, "última", "¿QUÉ HISTORIA SIGUE?")],
  ["aventura", ("tren", 1), ("selva", 2), ("estación", 3), ("café", 4), ("huracán", 5), ("rieles", 6)]),
]
CORTOS = [
 (JAP, "En Acacoyagua, Chiapas, hay familias con apellidos de un país muy lejano. [pause] ¿De cuál?", ("apellidos", "🌏 ¿DE QUÉ PAÍS?"), "¡De Japón! [amazed] Llegaron en mil ochocientos noventa y siete.", ("japón", "¡DE JAPÓN!"), "Eran treinta y seis jóvenes, y querían sembrar café.", ("treinta", "36 JÓVENES"), "El rambután también llegó de Asia, y aquí se quedó.", [607, 607, 600, 602, 31]),
 (JAP, "Unos japoneses escribieron un libro muy raro en la costa de Chiapas. [pause] ¿Qué libro era?", ("libro", "📖 ¿QUÉ LIBRO?"), "¡Un diccionario! [amazed] De español y japonés.", ("diccionario", "¡UN DICCIONARIO!"), "También daban medicina gratis a los pobres.", ("medicina", "MEDICINA GRATIS"), "La buena gente del Soconusco también da buena fruta: rambután.", [608, 608, 606, 605, 28]),
 (ALE, "En las montañas de Chiapas hay un lugar que se llama Hamburgo. [pause] ¿Qué es?", ("hamburgo", "⛰️ ¿QUÉ ES?"), "¡Una finca de café! [amazed] La fundaron alemanes.", ("café", "¡UNA FINCA DE CAFÉ!"), "Hace más de cien años, y todavía trabaja.", ("cien", "MÁS DE 100 AÑOS"), "Café en la sierra, y rambután en tierra caliente.", [618, 618, 612, 611, 41]),
 (ALE, "En cinco años, el Soconusco cosechó una montaña de café. [pause] ¿Cuántos kilos?", ("café", "☕ ¿CUÁNTOS KILOS?"), "¡Más de once millones! [amazed] Era el que más vendía en México.", ("once", "¡11 MILLONES!"), "Fue entre mil ochocientos noventa y cinco y mil novecientos.", ("mil", "1895 – 1900"), "Nosotros vendemos rambután, también por tonelada.", [614, 614, 615, 613, 24]),
 (PAIS, "Una parte de Chiapas pasó diecisiete años sin ser de ningún país. [pause] ¿Cuál?", ("diecisiete", "🗺️ ¿CUÁL ES?"), "¡El Soconusco! [amazed] Lo querían México y Centroamérica.", ("soconusco", "¡EL SOCONUSCO!"), "Hasta que México mandó tropas en mil ochocientos cuarenta y dos.", ("mil", "AÑO 1842"), "De esa tierra sale nuestro rambután.", [620, 620, 621, 625, 22]),
 (PAIS, "El río que separa a México de Guatemala pasa cerca de Tapachula. [pause] ¿Cómo se llama?", ("río", "🌊 ¿QUÉ RÍO?"), "¡El río Suchiate! [amazed] Es la frontera desde mil ochocientos ochenta y dos.", ("suchiate", "¡EL SUCHIATE!"), "Antes, los dos países pelearon años por esa tierra.", ("países", "DOS PAÍSES"), "Muy cerca de ahí crece nuestro rambután.", [628, 628, 626, 621, 37]),
 (MARI, "Este instrumento es de madera, y es el orgullo de Chiapas. [pause] ¿Cuál es?", ("instrumento", "🎶 ¿CUÁL ES?"), "¡La marimba! [amazed] Ya la nombra un papel de mil quinientos cuarenta y cinco.", ("marimba", "¡LA MARIMBA!"), "Ese papel es de Jiquipilas, Chiapas.", ("jiquipilas", "JIQUIPILAS"), "Y para la fiesta, nada como el rambután.", [638, 638, 631, 632, 39]),
 (MARI, "A la marimba, un músico de Chiapas le puso algo nuevo. [pause] ¿Qué fue?", ("marimba", "🎶 ¿QUÉ LE PUSO?"), "¡Otra fila de teclas! [amazed] Como las negras del piano.", ("fila", "¡OTRA FILA!"), "Lo hizo Corazón de Jesús Borras, en mil ochocientos noventa y dos.", ("corazón", "CORAZÓN DE JESÚS BORRAS"), "En Chiapas hay talento, y también rambután.", [634, 634, 635, 636, 23]),
 (AMBA, "Parece una piedra, pero salió de un árbol hace millones de años. [pause] ¿Qué es?", ("piedra", "🟠 ¿QUÉ ES?"), "¡Es ámbar! [amazed] Es la resina de un árbol, y se hizo dura.", ("ámbar", "¡ES ÁMBAR!"), "El de Chiapas tiene como veintitrés millones de años.", ("veintitrés", "23 MILLONES DE AÑOS"), "De nuestros árboles sale otra joya: el rambután.", [647, 647, 640, 642, 30]),
 (AMBA, "Dentro del ámbar de Chiapas encontraron un animal completo. [pause] ¿Cuál?", ("animal", "🟠 ¿CUÁL ANIMAL?"), "¡Una lagartija! [amazed] De hace veintitrés millones de años.", ("lagartija", "¡UNA LAGARTIJA!"), "También hay hormigas, arañas y alacranes.", ("hormigas", "HORMIGAS Y ALACRANES"), "Es raro por fuera, y una joya por dentro: así es el rambután.", [643, 643, 648, 649, 21]),
 (TREN, "El tren tardó seis años en llegar a Tapachula. [pause] ¿En qué año llegó?", ("tren", "🚂 ¿EN QUÉ AÑO?"), "¡En mil novecientos ocho! [amazed] Desde Oaxaca hasta Guatemala.", ("mil", "¡EN 1908!"), "Lo construyó una compañía de Estados Unidos.", ("compañía", "EL PANAMERICANO"), "Hoy el rambután viaja en tráiler. ¡Trae el tuyo!", [650, 650, 651, 652, 35]),
 (TREN, "El tren de la costa de Chiapas se apagó por un desastre. [pause] ¿Cuál fue?", ("tren", "🚂 ¿QUÉ PASÓ?"), "¡El huracán Stan! [amazed] Fue en dos mil cinco.", ("huracán", "¡EL HURACÁN STAN!"), "Se llevó puentes y vías completas.", ("puentes", "SE LLEVÓ LOS PUENTES"), "Pero el Soconusco siguió dando fruta: aquí está el rambután.", [656, 656, 655, 657, 31]),
]
eps, sfx = [], {}
def guarda(id_, fuente, lineas): Path(f"src/guiones/{id_}.json").write_text(json.dumps({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuente], "lineas": lineas}, ensure_ascii=False, indent=2))
for n, (f, li, tomas, rot, cues) in enumerate(PARTES, 1):
    guarda(f"chiapas{n}", f, [*li, LARGO])
    eps.append({"orden": [18] * 10 + [11], "tomas": tomas, "rotulos": [*rot, B(9, "parte", f"PARTE {n} DE 6")]})
    sfx[f"chiapas{n}"] = cues
for n, (f, q, rq, a, ra, d, rd, ram, tomas) in enumerate(CORTOS, 145):
    id_ = f"cortoTacana{n}"
    guarda(id_, f, [f"[curious] {q}", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste?", f"[warm] {ram}", BREVE])
    eps.append({"orden": [18] * 5 + [11], "tomas": tomas, "rotulos": [
        B(0, *rq),
        *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
        B(2, *ra), S(3, *rd, VERDE, 0), B(3, "atinaste", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
    sfx[id_] = ra[0]
Path("src/guiones/nunca_episodios.json").write_text(json.dumps(eps, ensure_ascii=False, indent=1))
Path("voz_local/nunca_sfx.json").write_text(json.dumps(sfx, ensure_ascii=False, indent=1))
# cada palabra de un rótulo tiene que estar en su línea
for i, e in enumerate(eps):
    id_ = f"chiapas{i+1}" if i < 6 else f"cortoTacana{139+i}"
    L = json.loads(Path(f"src/guiones/{id_}.json").read_text())["lineas"]
    for r in e["rotulos"]:
        if r["w"] not in re.findall(r"\w+", L[r["l"]].lower()): print("FALTA", id_, r["l"], r["w"])
print(len(eps), "episodios")
