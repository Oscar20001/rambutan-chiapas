"""Serie "Frutas con historia" (6 partes y cortos 133-144): guiones, escenas (src/guiones/fruta_episodios.json) y palabras clave del sonido.
Uso: python3 voz_local/frutas.py   (desde videos/). Escenas 3D: src/Frutas.tsx (tomas 500-558)."""
import json, re
from pathlib import Path
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = "[excited] ¡Ixchel, Frutas del Soconusco! Rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! [warm] Venta desde abril. Teléfonos aquí en pantalla."
S_ = "smithsonianmag.com/"
AGUA = S_ + "why-the-avocado-should-have-gone-the-way-of-the-dodo; new-study-reveals-how-humans-cultivated-avocados (El Gigante, Honduras, 11,000 years; megafauna gone ~12,000)"
MANG = "nmas.com.mx/cultura/mango-ataulfo-y-su-origen-de-el-soconusco-chiapas (8 árboles, 1963, Héctor Cano, 13 municipios); en.wikipedia.org/wiki/Ataulfo_(mango) (galeón de Manila, honey mango, 2003)"
VAIN = "linnean.org Edmond Albius (12 años, 1841); en.wikipedia.org/wiki/Vanilla (totonacas 1185, flor de un día, abejas Eulaema, segunda especia más cara)"
PLAT = "daily.jstor.org/the-beloved-bedeviled-banana (Gros Michel, mal de Panamá, 1960, Cavendish); newsweek.com (clones)"
CHIC = S_ + "a-brief-history-of-chewing-gum (chicozapote, mayas, Sahagún, Santa Anna, Adams)"
PINA = "mentalfloss.com/article/65506 (renta, 8,000 dólares, Colón 1493, Carlos II, Hawái hacia 1900)"
PARTES = [
 (AGUA, [
  "[mysterious] Este animal pesaba más que una camioneta… [pause] [breath] y quizá por él existe el guacamole.",
  "[curious] Es el perezoso gigante. Vivió en América hace más de doce mil años.",
  "[amazed] Muchos científicos creen que se comía el aguacate entero… ¡con todo y hueso!",
  "[laughs] Luego caminaba, y dejaba la semilla muy lejos del árbol.",
  "[serious] Pero los gigantes desaparecieron. [pause] ¿Quién iba a mover un hueso tan grande?",
  "[warm] Nosotros. En Centroamérica, la gente ya comía aguacate hace once mil años.",
  "[amazed] Guardaban las mejores semillas, y con los siglos… ¡el fruto creció!",
  "[laughs] El rambután no necesita un gigante que lo cargue: con tu tráiler basta.",
  "[curious] ¿En qué comes tú el aguacate? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte uno de seis. Y mañana: el mango que nació en Tapachula."],
  [500, 501, 502, 503, 504, 505, 506, 31, 507, 510],
  [B(0, "animal", "¿QUÉ ANIMAL ES?"), S(0, "guacamole", "Y EL GUACAMOLE…", VERDE), B(1, "perezoso", "PEREZOSO GIGANTE"), S(1, "doce", "HACE MÁS DE 12,000 AÑOS"), B(2, "hueso", "¡CON TODO Y HUESO!"), B(3, "semilla", "SEMBRABA AL CAMINAR"), B(4, "desaparecieron", "DESAPARECIERON"), B(5, "nosotros", "NOSOTROS"), S(5, "once", "HACE 11,000 AÑOS"), B(6, "creció", "¡EL FRUTO CRECIÓ!"),
   B(7, "tráiler", "🚛 TRAE TU TRÁILER"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "aguacate", "🥑 ¿EN QUÉ LO COMES? 👇", fila=2), S(9, "mañana", "MAÑANA: EL MANGO DE TAPACHULA")],
  ["animal", ("perezoso", 1), ("entero", 2), ("caminaba", 3), ("desaparecieron", 4), ("aguacate", 5), ("semillas", 6)]),
 (MANG, [
  "[mysterious] En un terreno de Tapachula había ocho árboles de mango… [pause] [breath] y cambiaron la historia.",
  "[serious] El mango venía de muy lejos: cruzó el mar desde Filipinas, en el galeón de Manila.",
  "[curious] El terreno era de un joyero. ¿Su nombre? [amazed] ¡Ataulfo Morales!",
  "[serious] En mil novecientos sesenta y tres, el ingeniero Héctor Cano eligió esos árboles como madres.",
  "[warm] De ahí salieron los primeros injertos: una ramita del mejor árbol, unida a otra planta.",
  "[amazed] Hoy lo comen en Estados Unidos, ¡y allá le dicen mango miel!",
  "[serious] Tiene denominación de origen: solo trece municipios de Chiapas. [warm] Uno es Tuxtla Chico.",
  "[warm] Y en esa misma tierra, Tuxtla Chico, crece nuestro rambután.",
  "[curious] ¿Cuál te gusta más: el Ataulfo o el petacón? Dime en los comentarios.",
  "[mysterious] Esta es la parte dos de seis. Y mañana: el niño que descubrió el secreto de la vainilla."],
  [510, 511, 512, 513, 514, 515, 516, 41, 517, 520],
  [B(0, "ocho", "8 ÁRBOLES"), S(0, "tapachula", "📍 TAPACHULA, CHIAPAS", VERDE), B(1, "filipinas", "VINO DE FILIPINAS"), B(2, "ataulfo", "¡DON ATAULFO!"), S(2, "joyero", "ERA JOYERO"), B(3, "madres", "LOS ÁRBOLES MADRE"), S(3, "mil", "AÑO 1963"), B(4, "injertos", "EL INJERTO"), B(5, "miel", "“MANGO MIEL”"), B(6, "trece", "SOLO 13 MUNICIPIOS"), S(6, "tuxtla", "📍 TUXTLA CHICO", VERDE),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), S(7, "tuxtla", "📍 TUXTLA CHICO, CHIAPAS", VERDE), B(8, "petacón", "🥭 ¿ATAULFO O PETACÓN? 👇", fila=2), S(9, "mañana", "MAÑANA: EL SECRETO DE LA VAINILLA")],
  ["ocho", ("mar", 1), ("ataulfo", 2), ("árboles", 3), ("ramita", 4), ("miel", 5), ("trece", 6)]),
 (VAIN, [
  "[mysterious] Esta flor se abre una sola vez… [pause] [breath] y dura menos de un día.",
  "[warm] Es la vainilla, una orquídea. Los totonacas, en Veracruz, la cultivan desde hace más de ochocientos años.",
  "[curious] Los mexicas la mezclaban con cacao, para su chocolate.",
  "[serious] Se llevaron la planta a otros países… pero casi no daba fruto. ¡Y nadie sabía por qué!",
  "[whispers] El secreto: en México, una abeja entra a la flor y la poliniza.",
  "[amazed] En mil ochocientos cuarenta y uno, un niño esclavizado de doce años lo logró… ¡con sus manos! Se llamaba Edmond Albius.",
  "[warm] Hoy se hace igual, flor por flor. Por eso es la segunda especia más cara del mundo.",
  "[warm] El rambután también se cosecha a mano, y sale por tonelada.",
  "[curious] ¿Sabías que la vainilla es mexicana? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte tres de seis. Y mañana: el plátano que casi desapareció."],
  [520, 521, 522, 523, 524, 525, 526, 37, 526, 530],
  [B(0, "flor", "DURA MENOS DE UN DÍA"), B(1, "vainilla", "LA VAINILLA"), S(1, "totonacas", "📍 VERACRUZ", VERDE), B(2, "chocolate", "CON CHOCOLATE"), B(3, "fruto", "NO DABA FRUTO"), B(4, "abeja", "EL SECRETO: UNA ABEJA"), B(5, "manos", "¡CON SUS MANOS!"), S(5, "edmond", "EDMOND ALBIUS, 12 AÑOS"), B(6, "cara", "2.ª ESPECIA MÁS CARA"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), S(7, "tonelada", "POR TONELADA", VERDE), B(8, "mexicana", "🇲🇽 ¿LO SABÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: EL PLÁTANO PERDIDO")],
  ["abre", ("vainilla", 1), ("chocolate", 2), ("fruto", 3), ("abeja", 4), ("manos", 5), ("flor", 6)]),
 (PLAT, [
  "[mysterious] Tus abuelos comían un plátano que tú quizá nunca has probado… [pause] [breath] porque casi desapareció.",
  "[curious] Se llamaba Gros Michel. Dicen que tenía mejor sabor y más aroma.",
  "[serious] Pero un hongo atacó sus raíces: el mal de Panamá.",
  "[mysterious] Viajaba en el agua, en los trenes… [amazed] ¡y hasta en la gente!",
  "[serious] Para mil novecientos sesenta, casi todas las plantaciones se habían perdido.",
  "[curious] Entonces lo cambiaron por otro: el Cavendish. Es el que comes hoy.",
  "[amazed] Y todos son clones: ¡plantas iguales, que nacen una de otra, sin semilla!",
  "[warm] En nuestra tierra hay plátano, cacao, mango… y también mucho rambután.",
  "[curious] ¿Tú cómo comes el plátano: verde o bien maduro?",
  "[mysterious] Esta es la parte cuatro de seis. Y mañana: el general que llevó el chicle a Nueva York."],
  [530, 531, 532, 533, 534, 535, 536, 30, 535, 540],
  [B(0, "plátano", "EL PLÁTANO PERDIDO"), B(1, "michel", "GROS MICHEL"), B(2, "hongo", "UN HONGO"), S(2, "panamá", "MAL DE PANAMÁ", ROJO), B(3, "trenes", "VIAJABA EN TREN"), B(4, "perdido", "TODO PERDIDO"), S(4, "mil", "AÑO 1960"), B(5, "cavendish", "CAVENDISH"), B(6, "clones", "¡SON CLONES!"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "maduro", "🍌 ¿VERDE O MADURO? 👇", fila=2), S(9, "mañana", "MAÑANA: EL GENERAL Y EL CHICLE")],
  ["plátano", ("aroma", 1), ("hongo", 2), ("trenes", 3), ("perdido", 4), ("cavendish", 5), ("clones", 6)]),
 (CHIC, [
  "[mysterious] A este árbol le hacen cortes… [pause] [breath] y le sale chicle.",
  "[warm] Es el chicozapote, un árbol de la selva maya. Da un fruto dulce, y una savia blanca.",
  "[curious] Los mayas cocían esa savia y la masticaban, para aguantar la sed y el hambre.",
  "[laughs] Los mexicas también mascaban, pero con reglas: ¡las señoras casadas, solo en privado!",
  "[serious] Siglos después, cuentan que el general Santa Anna, en el exilio, llevó chicle a Nueva York.",
  "[amazed] Thomas Adams quiso hacer hule con él. ¡No funcionó! Entonces hizo bolitas para mascar.",
  "[amazed] La primera tanda se vendió en unas horas. ¡Así nació el chicle moderno!",
  "[laughs] El rambután no se masca por horas: ¡se acaba en un segundo!",
  "[curious] ¿De qué sabor era tu chicle favorito? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cinco de seis. Y mañana: la fruta que se rentaba para presumir."],
  [540, 541, 542, 543, 544, 545, 546, 28, 546, 550],
  [B(0, "chicle", "UN ÁRBOL DE CHICLE"), B(1, "chicozapote", "EL CHICOZAPOTE"), S(1, "selva", "SELVA MAYA", VERDE), B(2, "mayas", "LO MASCABAN LOS MAYAS"), B(3, "privado", "¡SOLO EN PRIVADO!"), B(4, "santa", "SANTA ANNA"), S(4, "york", "📍 NUEVA YORK", AZUL), B(5, "hule", "QUERÍA HACER HULE"), B(6, "horas", "¡SE VENDIÓ EN HORAS!"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "sabor", "¿TU SABOR FAVORITO? 👇", fila=2), S(9, "mañana", "MAÑANA: LA FRUTA RENTADA")],
  ["cortes", ("savia", 1), ("cocían", 2), ("reglas", 3), ("general", 4), ("hule", 5), ("horas", 6)]),
 (PINA, [
  "[amazed] Hubo un tiempo en que la gente rentaba una piña… [pause] [breath] ¡para llevarla a una fiesta!",
  "[serious] La piña es de Sudamérica. Colón la vio en mil cuatrocientos noventa y tres, en una isla del Caribe.",
  "[curious] La llevó a España, pero allá no crecía. Y en el barco, muchas se pudrían.",
  "[amazed] Una sola piña llegó a costar lo que hoy serían ¡ocho mil dólares!",
  "[laughs] Casi nadie se la comía: la ponían en la mesa para presumir… hasta que se echaba a perder.",
  "[mysterious] Hasta un rey de Inglaterra, Carlos Segundo, mandó pintar un cuadro con su piña.",
  "[warm] Hoy hay piñas en cualquier mercado de México.",
  "[laughs] El rambután no se renta: se vende, ¡y por tonelada!",
  "[curious] ¿Tú qué fruta presumirías en tu mesa? Dime en los comentarios.",
  "[warm] Esta es la parte seis, la última de Frutas con historia. ¿Qué fruta quieres ver ahora?"],
  [550, 551, 552, 553, 554, 555, 556, 39, 554, 556],
  [B(0, "rentaba", "¡RENTABAN PIÑAS!"), B(1, "colón", "COLÓN LA VIO"), S(1, "mil", "AÑO 1493"), B(2, "pudrían", "SE PUDRÍAN"), B(3, "ocho", "¡8,000 DÓLARES!"), B(4, "presumir", "PARA PRESUMIR"), B(5, "rey", "EL REY Y SU PIÑA"), S(5, "carlos", "CARLOS II"), B(6, "mercado", "HOY, EN CUALQUIER MERCADO"),
   B(7, "tonelada", "POR TONELADA"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "fruta", "¿QUÉ FRUTA? 👇", fila=2), B(9, "última", "¿QUÉ FRUTA SIGUE? 👇", fila=2)],
  ["fiesta", ("isla", 1), ("barco", 2), ("costar", 3), ("mesa", 4), ("rey", 5), ("mercado", 6)]),
]
# fuente, pregunta, rótulo, respuesta, rótulo, dato, rótulo, línea del rambután, tomas
CORTOS = [
 (AGUA, "Muchos científicos creen que un animal gigante se tragaba el aguacate con todo y hueso. [pause] ¿Cuál?", ("aguacate", "🥑 ¿QUÉ ANIMAL?"), "¡El perezoso gigante! [amazed] Pesaba más que una camioneta.", ("perezoso", "¡PEREZOSO GIGANTE!"), "Desapareció hace unos doce mil años.", ("doce", "HACE 12,000 AÑOS"), "Para el rambután no hace falta un gigante: trae tu tráiler.", [507, 507, 502, 501, 35]),
 (AGUA, "En una cueva de Honduras encontraron huesos de aguacate muy antiguos. [pause] ¿De hace cuántos años?", ("cueva", "🥑 ¿CUÁNTOS AÑOS?"), "¡Once mil años! [amazed] La gente ya comía aguacate.", ("once", "¡11,000 AÑOS!"), "La cueva se llama El Gigante.", ("gigante", "CUEVA EL GIGANTE"), "Y del Soconusco, hoy, sale nuestro rambután.", [508, 508, 505, 508, 28]),
 (MANG, "Un mango de Chiapas lleva el nombre de un joyero. [pause] ¿Cómo se llama?", ("mango", "🥭 ¿CÓMO SE LLAMA?"), "¡Ataulfo! [amazed] Por don Ataulfo Morales, el dueño del terreno.", ("ataulfo", "¡ATAULFO!"), "Nació en Tapachula, en mil novecientos sesenta y tres.", ("tapachula", "📍 TAPACHULA"), "Muy cerca, en Tuxtla Chico, crece nuestro rambután.", [517, 517, 512, 513, 41]),
 (MANG, "El mango cruzó el océano para llegar a México. [pause] ¿De dónde venía?", ("mango", "🥭 ¿DE DÓNDE VENÍA?"), "¡De Filipinas! [amazed] Llegó en el galeón de Manila.", ("filipinas", "¡DE FILIPINAS!"), "Fue antes de mil setecientos ochenta.", ("mil", "ANTES DE 1780"), "Nuestro rambután también tiene raíces en Asia.", [516, 516, 511, 510, 24]),
 (VAIN, "Esta flor es una orquídea, y le da sabor a tu helado. [pause] ¿Qué es?", ("flor", "🌼 ¿QUÉ ES?"), "¡La vainilla! [amazed] Y nació en México.", ("vainilla", "¡LA VAINILLA!"), "Los totonacas la cultivan desde hace ochocientos años.", ("totonacas", "TOTONACAS, VERACRUZ"), "De postre también va muy bien el rambután.", [520, 520, 526, 521, 22]),
 (VAIN, "Un niño descubrió cómo hacer que la vainilla diera fruto. [pause] ¿Cuántos años tenía?", ("vainilla", "🌼 ¿CUÁNTOS AÑOS?"), "¡Doce años! [amazed] Se llamaba Edmond Albius.", ("doce", "¡12 AÑOS!"), "Lo hizo con sus manos, flor por flor.", ("manos", "FLOR POR FLOR"), "El rambután también se cosecha a mano.", [523, 523, 525, 520, 37]),
 (PLAT, "¿Por qué el plátano que comes no tiene semillas? [pause] ¿Sabes?", ("plátano", "🍌 ¿POR QUÉ?"), "¡Porque es un clon! [amazed] Cada planta nace de otra.", ("clon", "¡ES UN CLON!"), "Casi todos los de exportación son del tipo Cavendish.", ("cavendish", "CAVENDISH"), "El rambután sí tiene semilla: una sola, en el centro.", [537, 537, 536, 535, 21]),
 (PLAT, "El plátano de tus abuelos casi desapareció por algo muy pequeño. [pause] ¿Qué fue?", ("plátano", "🍌 ¿QUÉ FUE?"), "¡Un hongo! [amazed] Le dicen el mal de Panamá.", ("hongo", "¡UN HONGO!"), "Se llamaba Gros Michel, y casi se acabó en mil novecientos sesenta.", ("michel", "GROS MICHEL"), "Y el rambután de esta temporada, apártalo desde ahora.", [531, 531, 532, 534, 30]),
 (CHIC, "El chicle natural no se fabrica: sale de un árbol. [pause] ¿De cuál?", ("chicle", "🌳 ¿DE QUÉ ÁRBOL?"), "¡Del chicozapote! [amazed] De su savia blanca.", ("chicozapote", "¡CHICOZAPOTE!"), "Los mayas ya la masticaban hace siglos.", ("mayas", "LO MASCABAN LOS MAYAS"), "De nuestros árboles sale algo más jugoso: rambután.", [547, 547, 540, 542, 39]),
 (CHIC, "Entre los mexicas, alguien no debía mascar chicle en público. [pause] ¿Quién?", ("chicle", "🤫 ¿QUIÉN?"), "¡Las señoras casadas! [amazed] Solo podían en privado.", ("casadas", "¡LAS CASADAS!"), "Lo escribió fray Bernardino de Sahagún.", ("sahagún", "LO CONTÓ SAHAGÚN"), "El rambután sí lo puedes comer donde quieras.", [548, 548, 543, 547, 31]),
 (PINA, "Hace trescientos años, la gente rentaba una fruta para presumirla en las fiestas. [pause] ¿Cuál?", ("fruta", "🎩 ¿QUÉ FRUTA?"), "¡La piña! [amazed] Era un lujo carísimo.", ("piña", "¡LA PIÑA!"), "Una sola costaba como ocho mil dólares de hoy.", ("ocho", "8,000 DÓLARES"), "Nuestro rambután no se renta: se vende por tonelada.", [557, 557, 550, 553, 23]),
 (PINA, "¿De dónde viene la piña: de Hawái, de África o de Sudamérica? [pause] Piénsalo.", ("piña", "🍍 ¿DE DÓNDE?"), "¡De Sudamérica! [amazed] A Hawái llegó mucho después.", ("sudamérica", "¡SUDAMÉRICA!"), "Colón la vio en mil cuatrocientos noventa y tres.", ("colón", "COLÓN, 1493"), "¿Y el rambután? De Asia… y ahora también de Chiapas.", [558, 558, 556, 551, 35]),
]
eps, sfx = [], {}
def guarda(id_, fuente, lineas): Path(f"src/guiones/{id_}.json").write_text(json.dumps({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuente], "lineas": lineas}, ensure_ascii=False, indent=2))
for n, (f, li, tomas, rot, cues) in enumerate(PARTES, 1):
    guarda(f"fruta{n}", f, [*li, LARGO])
    eps.append({"orden": [18] * 10 + [11], "tomas": tomas, "rotulos": [*rot, B(9, "parte", f"PARTE {n} DE 6")]})
    sfx[f"fruta{n}"] = cues
for n, (f, q, rq, a, ra, d, rd, ram, tomas) in enumerate(CORTOS, 133):
    id_ = f"cortoTacana{n}"
    guarda(id_, f, [f"[curious] {q}", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste?", f"[warm] {ram}", BREVE])
    eps.append({"orden": [18] * 5 + [11], "tomas": tomas, "rotulos": [
        B(0, *rq),
        *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
        B(2, *ra), S(3, *rd, VERDE, 0), B(3, "atinaste", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
    sfx[id_] = ra[0]
Path("src/guiones/fruta_episodios.json").write_text(json.dumps(eps, ensure_ascii=False, indent=1))
Path("voz_local/frutas_sfx.json").write_text(json.dumps(sfx, ensure_ascii=False, indent=1))
# cada palabra de un rótulo tiene que estar en su línea
for i, e in enumerate(eps):
    id_ = f"fruta{i+1}" if i < 6 else f"cortoTacana{127+i}"
    L = json.loads(Path(f"src/guiones/{id_}.json").read_text())["lineas"]
    for r in e["rotulos"]:
        if r["w"] not in re.findall(r"\w+", L[r["l"]].lower()): print("FALTA", id_, r["l"], r["w"])
print(len(eps), "episodios")
