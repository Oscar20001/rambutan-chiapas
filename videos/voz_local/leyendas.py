"""Serie "Leyendas de Chiapas" (6 partes y cortos 109-120): guiones, escenas (src/guiones/leyenda_episodios.json) y palabras clave del sonido.
Uso: python3 voz_local/leyendas.py   (desde videos/). Escenas 3D: src/Leyendas.tsx (tomas 300-361)."""
import json, re
from pathlib import Path
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = "[excited] ¡Ixchel, Frutas del Soconusco! Rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! [warm] Venta desde abril. Teléfonos aquí en pantalla."
SOMB = "lifeder.com/leyendas-mitos-chiapas (San Fernando: tall man, black hat hiding his face, offers riches, strands people, black horse); en.wikipedia.org/wiki/El_Sombrer%C3%B3n (loud boots, braids horses' manes and tails)"
TISI = "uv.mx/personal/dcuellar art_14 Encuentros fatales con la Tisigua (Sabinal river in Tuxtla, Ocozocoautla, Tapachula; lone night walkers; hat with muddy water); lifeder.com (whistle at rivers and wells)"
CARR = "lifeder.com/leyendas-mitos-chiapas (Tuxtla Gutiérrez, church of San Pascualito, cart led by a skeleton, deep cold, do not look)"
CUEV = "lifeder.com/leyendas-mitos-chiapas (Mactumatzá: enchanted cave, one day a year, Holy Thursday, food for all, nothing may be taken out, leave before midnight)"
CADE = "en.wikipedia.org/wiki/Cadejo (white protects travellers, black is bad, ember eyes, chains; Central America and several states of Mexico)"
XTAB = "en.wikipedia.org/wiki/Xtabay (white dress, long hair, ceiba; Xkeban became the xtabentún flower, Utz-Colel the tzacam cactus)"
PARTES = [
 (SOMB, [
  "[mysterious] Si de noche oyes unas botas y no ves a nadie… [pause] [breath] no contestes.",
  "[whispers] Cuentan que es el Sombrerón.",
  "[mysterious] Es un hombre alto, vestido de negro, con un sombrero enorme que le tapa la cara.",
  "[serious] En San Fernando, Chiapas, dicen que aparece en las calles solas.",
  "[curious] Se te acerca y te ofrece riquezas. [pause] ¿Y si dices que sí?",
  "[amazed] ¡Despiertas perdido, muy lejos de tu casa!",
  "[mysterious] Luego se va en su caballo negro. Y al otro día, los caballos amanecen con trenzas.",
  "[laughs] Aquí la única riqueza que te ofrecemos es roja y tiene pelos: el rambután.",
  "[curious] ¿A ti te contaron del Sombrerón? Dime en los comentarios.",
  "[mysterious] Esta es la parte uno de seis. Y mañana: la mujer que silba en el río."],
  [300, 301, 302, 303, 304, 305, 306, 35, 302, 310],
  [B(0, "botas", "¿OYES ESAS BOTAS?"), S(0, "contestes", "NO CONTESTES", ROJO), B(1, "sombrerón", "EL SOMBRERÓN"), B(2, "sombrero", "LE TAPA LA CARA"), B(3, "fernando", "📍 SAN FERNANDO"), S(3, "chiapas", "CHIAPAS", VERDE), B(4, "riquezas", "TE OFRECE RIQUEZAS"), S(4, "sí", "¿Y SI DICES QUE SÍ?"),
   B(5, "perdido", "¡AMANECES PERDIDO!"), B(6, "trenzas", "CABALLOS CON TRENZAS"), B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "sombrerón", "¿TE LO CONTARON? 👇", fila=2), S(9, "mañana", "MAÑANA: LA QUE SILBA EN EL RÍO")],
  ["botas", ("sombrerón", 1), ("sombrero", 2), ("fernando", 3), ("riquezas", 4), ("perdido", 5), ("trenzas", 6)]),
 (TISI, [
  "[mysterious] Escuchas un silbido en el río… [pause] [breath] pero no hay nadie.",
  "[whispers] Los abuelos de Chiapas le dicen la Tisigua.",
  "[serious] Cuentan que aparece en los ríos y en los pozos, cuando ya es de noche.",
  "[mysterious] Tiene el cabello muy largo, y siempre está de espaldas.",
  "[curious] Llama a los que andan solos a deshoras. Y ellos la siguen… y la siguen…",
  "[amazed] ¡Hasta que se pierden entre el monte! Al otro día no saben ni cómo llegaron.",
  "[serious] En Tuxtla dicen que la vieron en el río Sabinal, junto a los árboles viejos.",
  "[warm] Nosotros también te llamamos, pero de día y con algo rico: rambután.",
  "[curious] ¿En tu pueblo hay una leyenda así? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte dos de seis. Y mañana: la carreta que nadie debe mirar."],
  [310, 311, 312, 313, 314, 315, 316, 24, 311, 320],
  [B(0, "silbido", "UN SILBIDO…"), S(0, "nadie", "Y NO HAY NADIE", ROJO), B(1, "tisigua", "LA TISIGUA"), S(1, "chiapas", "📍 CHIAPAS", VERDE), B(2, "ríos", "EN RÍOS Y POZOS"), B(3, "espaldas", "SIEMPRE DE ESPALDAS"), B(4, "siguen", "Y ELLOS LA SIGUEN…"), B(5, "pierden", "¡SE PIERDEN!"), B(6, "sabinal", "RÍO SABINAL"), S(6, "tuxtla", "TUXTLA GUTIÉRREZ"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "leyenda", "¿Y EN TU PUEBLO? 👇", fila=2), S(9, "mañana", "MAÑANA: LA CARRETA")],
  ["silbido", ("tisigua", 1), ("ríos", 2), ("espaldas", 3), ("siguen", 4), ("pierden", 5), ("sabinal", 6)]),
 (CARR, [
  "[whispers] Si de noche oyes una carreta en Tuxtla… [pause] [breath] no te asomes.",
  "[mysterious] Cuentan que es la carreta de San Pascual.",
  "[serious] Sale de una iglesia que sí existe: la de San Pascualito.",
  "[mysterious] La lleva un esqueleto, muy despacio, por las calles vacías.",
  "[curious] ¿Y cómo saben que viene? Por el frío. Un frío que se mete por la puerta.",
  "[serious] Dicen que se detiene en una sola casa, y recoge un alma para llevarla a descansar.",
  "[amazed] Por eso nadie abre la ventana. ¡Ni para ver qué suena!",
  "[laughs] Si oyes que llega un tráiler a nuestra huerta, asómate sin miedo: viene por rambután.",
  "[curious] ¿Tú te asomarías? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte tres de seis. Y mañana: la cueva que abre un solo día al año."],
  [320, 321, 322, 323, 324, 325, 326, 41, 323, 330],
  [B(0, "carreta", "¿OYES LA CARRETA?"), S(0, "asomes", "NO TE ASOMES", ROJO), B(1, "pascual", "CARRETA DE SAN PASCUAL"), B(2, "iglesia", "ESTA IGLESIA EXISTE"), S(2, "pascualito", "📍 TUXTLA GUTIÉRREZ"), B(3, "esqueleto", "LA LLEVA UN ESQUELETO"), B(4, "frío", "PRIMERO LLEGA EL FRÍO"), B(5, "casa", "SE DETIENE EN UNA CASA"), B(6, "ventana", "NADIE ABRE LA VENTANA"),
   B(7, "tráiler", "🚛 TRAE TU TRÁILER"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "asomarías", "¿TE ASOMARÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: LA CUEVA ENCANTADA")],
  ["carreta", ("pascual", 1), ("iglesia", 2), ("esqueleto", 3), ("frío", 4), ("casa", 5), ("ventana", 6)]),
 (CUEV, [
  "[mysterious] Hay una cueva que solo se abre un día al año. [pause] [breath] Y adentro… hay una fiesta.",
  "[curious] Está en el cerro Mactumatzá, junto a Tuxtla. O eso cuentan.",
  "[serious] Todo el año está escondida, y nadie la encuentra.",
  "[amazed] Pero el Jueves Santo… ¡se abre! Hay luz, comida y bebida para todos.",
  "[warm] La gente de adentro es amable. Puedes comer todo lo que quieras.",
  "[mysterious] Solo hay dos reglas. La primera: no te lleves nada.",
  "[whispers] La segunda: sal antes de la medianoche… [pause] o te quedas hasta el otro año.",
  "[laughs] De nuestra huerta sí te puedes llevar todo: rambután, desde cinco toneladas.",
  "[curious] ¿Tú entrarías a la cueva? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cuatro de seis. Y mañana: el perro de los ojos de fuego."],
  [330, 331, 332, 333, 334, 335, 336, 37, 333, 340],
  [B(0, "cueva", "SE ABRE 1 DÍA AL AÑO"), S(0, "fiesta", "¡HAY FIESTA ADENTRO!"), B(1, "mactumatzá", "CERRO MACTUMATZÁ"), S(1, "tuxtla", "📍 TUXTLA, CHIAPAS", VERDE), B(2, "escondida", "NADIE LA ENCUENTRA"), B(3, "jueves", "JUEVES SANTO"), S(3, "abre", "¡SE ABRE!"), B(4, "comer", "COMIDA PARA TODOS"), B(5, "nada", "1. NO TE LLEVES NADA"), B(6, "medianoche", "2. SAL ANTES DE LAS 12"),
   B(7, "toneladas", "DESDE 5 TONELADAS"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "entrarías", "¿ENTRARÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: EL PERRO DE FUEGO")],
  ["cueva", ("mactumatzá", 1), ("escondida", 2), ("abre", 3), ("comer", 4), ("nada", 5), ("medianoche", 6)]),
 (CADE, [
  "[mysterious] Vas solo por el camino, de noche… [pause] [breath] y un perro enorme te sigue.",
  "[whispers] Mírale los ojos. Parecen brasas.",
  "[serious] Es el Cadejo. Lo cuentan en Centroamérica y también en México.",
  "[curious] Pero ojo: no hay uno, sino dos. Uno negro y uno blanco.",
  "[mysterious] El negro arrastra cadenas, y anda buscando a quién espantar.",
  "[warm] El blanco es bueno. Camina a tu lado y te cuida hasta la puerta de tu casa.",
  "[amazed] Por eso dicen que nunca hay que hablarle ni darle la espalda. ¡A ninguno!",
  "[laughs] Nuestra huerta también tiene quien la cuide, y cuida puro rambután.",
  "[curious] ¿A cuál te gustaría encontrarte? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cinco de seis. Y mañana: la mujer de la ceiba."],
  [340, 341, 342, 343, 344, 345, 346, 31, 343, 350],
  [B(0, "perro", "ALGO TE SIGUE…"), B(1, "brasas", "OJOS DE BRASA"), B(2, "cadejo", "EL CADEJO"), B(3, "dos", "¡SON DOS!"), S(3, "blanco", "UNO NEGRO Y UNO BLANCO"), B(4, "cadenas", "ARRASTRA CADENAS"), B(5, "cuida", "EL BLANCO TE CUIDA"), B(6, "espalda", "NO LE DES LA ESPALDA"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "cuál", "¿NEGRO O BLANCO? 👇", fila=2), S(9, "mañana", "MAÑANA: LA MUJER DE LA CEIBA")],
  ["perro", ("brasas", 1), ("cadejo", 2), ("dos", 3), ("cadenas", 4), ("cuida", 5), ("espalda", 6)]),
 (XTAB, [
  "[mysterious] Detrás de esta ceiba hay una mujer peinándose. [pause] [breath] No te acerques.",
  "[whispers] Los mayas de Yucatán la llaman la Xtabay.",
  "[serious] Todo empezó con dos mujeres, en un mismo pueblo.",
  "[warm] De una hablaban muy mal, pero ayudaba a los pobres y curaba a los enfermos.",
  "[mysterious] La otra presumía de ser perfecta, y no ayudaba a nadie.",
  "[amazed] Cuando murió la buena, ¡en su tumba nacieron flores que olían riquísimo!",
  "[mysterious] Y de la otra nació un cactus con espinas. Con ellas se peina la Xtabay.",
  "[warm] Lo bueno se conoce por el fruto. Y el de nuestra tierra es el rambután.",
  "[curious] ¿Cuál leyenda te dio más miedo? Cuéntame en los comentarios.",
  "[warm] Esta es la parte seis, la última de Leyendas de Chiapas y México. ¿Cuál quieres que cuente ahora?"],
  [350, 351, 352, 353, 354, 355, 356, 30, 351, 302],
  [B(0, "ceiba", "DETRÁS DE LA CEIBA"), S(0, "acerques", "NO TE ACERQUES", ROJO), B(1, "xtabay", "LA XTABAY"), S(1, "yucatán", "📍 YUCATÁN"), B(2, "dos", "DOS MUJERES"), B(3, "ayudaba", "UNA AYUDABA A TODOS"), B(4, "perfecta", "LA OTRA PRESUMÍA"), B(5, "flores", "NACIERON FLORES"), B(6, "cactus", "NACIÓ UN CACTUS"), S(6, "espinas", "CON ESAS ESPINAS SE PEINA"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "miedo", "¿CUÁL TE DIO MIEDO? 👇", fila=2), B(9, "cuál", "¿CUÁL SIGUE? 👇", fila=2)],
  ["ceiba", ("xtabay", 1), ("dos", 2), ("ayudaba", 3), ("perfecta", 4), ("flores", 5), ("cactus", 6)]),
]
# fuente, pregunta, rótulo, respuesta, rótulo, dato, rótulo, línea del rambután, tomas
CORTOS = [
 (SOMB, "Cuentan que un hombre de negro visita a los caballos de noche. [pause] ¿Qué les hace?", ("caballos", "🐴 ¿QUÉ LES HACE?"), "¡Trenzas! [amazed] En la crin y en la cola.", ("trenzas", "¡TRENZAS!"), "Es el Sombrerón, una leyenda de Chiapas y Guatemala.", ("sombrerón", "EL SOMBRERÓN"), "Lo que sí es de verdad es nuestro rambután.", [307, 307, 308, 302, 41]),
 (SOMB, "En San Fernando, Chiapas, un hombre sin cara te ofrece algo. [pause] ¿Qué es?", ("cara", "🎩 ¿QUÉ TE OFRECE?"), "¡Riquezas! [amazed] Pero si aceptas, amaneces perdido.", ("riquezas", "¡RIQUEZAS!"), "Dicen que el Sombrerón siempre hace trampa.", ("trampa", "ES UNA TRAMPA"), "Nosotros no: te vendemos rambután por tonelada.", [302, 302, 304, 305, 35]),
 (TISI, "En los ríos de Chiapas, algo llama a los que andan solos de noche. [pause] ¿Con qué los llama?", ("ríos", "🌊 ¿CON QUÉ LLAMA?"), "¡Con un silbido! [amazed] Y no se ve a nadie.", ("silbido", "¡CON UN SILBIDO!"), "Es la Tisigua. Los abuelos dicen que no la sigas.", ("tisigua", "LA TISIGUA"), "Mejor síguenos a nosotros: tenemos rambután.", [312, 312, 310, 313, 28]),
 (TISI, "Esta mujer aparece en el río Sabinal, y siempre está de espaldas. [pause] ¿Cómo se llama?", ("espaldas", "🤔 ¿CÓMO SE LLAMA?"), "¡La Tisigua! [amazed] Una leyenda de Chiapas.", ("tisigua", "¡LA TISIGUA!"), "Quien la sigue se pierde en el monte.", ("monte", "SE PIERDE EN EL MONTE"), "Para llegar a nuestro rambután no te pierdes: mándanos mensaje.", [313, 313, 311, 315, 22]),
 (CARR, "En Tuxtla cuentan que una carreta pasa de noche. [pause] ¿Quién la lleva?", ("carreta", "🌙 ¿QUIÉN LA LLEVA?"), "¡Un esqueleto! [amazed] Es la carreta de San Pascual.", ("esqueleto", "¡UN ESQUELETO!"), "Dicen que nadie debe asomarse a verla.", ("asomarse", "NO TE ASOMES"), "Pero a nuestra huerta sí puedes venir: ¡hay rambután!", [326, 326, 323, 325, 24]),
 (CARR, "Antes de que pase la carreta de San Pascual, algo se siente en la casa. [pause] ¿Qué es?", ("carreta", "🚪 ¿QUÉ SE SIENTE?"), "¡Mucho frío! [amazed] Entra por debajo de la puerta.", ("frío", "¡MUCHO FRÍO!"), "Es una leyenda de Tuxtla Gutiérrez.", ("tuxtla", "📍 TUXTLA GUTIÉRREZ"), "En el Soconusco no hay frío: hay sol y rambután.", [320, 320, 324, 322, 30]),
 (CUEV, "Esta cueva de Chiapas solo se abre un día al año. [pause] ¿Qué día es?", ("cueva", "📅 ¿QUÉ DÍA ES?"), "¡El Jueves Santo! [amazed] Y adentro hay fiesta.", ("jueves", "¡JUEVES SANTO!"), "Cuentan que está en el cerro Mactumatzá.", ("mactumatzá", "📍 CERRO MACTUMATZÁ"), "Nuestra venta de rambután abre desde abril.", [332, 332, 333, 331, 37]),
 (CUEV, "En una cueva encantada puedes comer de todo, pero hay algo prohibido. [pause] ¿Qué es?", ("cueva", "🚫 ¿QUÉ NO PUEDES?"), "¡Llevarte algo! [amazed] Todo se queda adentro.", ("llevarte", "¡LLEVARTE ALGO!"), "Y hay que salir antes de la medianoche.", ("medianoche", "ANTES DE LAS 12"), "Con nosotros es al revés: ven y llévate el rambután por toneladas.", [334, 334, 335, 336, 23]),
 (CADE, "Un perro blanco te sigue de noche por el camino. [pause] ¿Es bueno o es malo?", ("perro", "🐕 ¿BUENO O MALO?"), "¡Es bueno! [amazed] Te cuida hasta llegar a tu casa.", ("bueno", "¡ES BUENO!"), "Es el Cadejo blanco. El malo es el negro.", ("cadejo", "EL CADEJO"), "Y lo que cuidamos nosotros es el rambután.", [347, 347, 345, 344, 39]),
 (CADE, "De noche se oye que algo arrastra unas cadenas. [pause] ¿Qué animal es?", ("cadenas", "⛓️ ¿QUÉ ANIMAL ES?"), "¡Un perro! [amazed] Es el Cadejo negro, con ojos de brasa.", ("perro", "¡UN PERRO!"), "Lo cuentan en México y en Centroamérica.", ("centroamérica", "MÉXICO Y CENTROAMÉRICA"), "Tranquilo: en nuestra huerta solo asusta lo rico del rambután.", [348, 348, 341, 342, 28]),
 (XTAB, "La Xtabay siempre espera junto al mismo árbol. [pause] ¿Cuál es?", ("árbol", "🌳 ¿CUÁL ÁRBOL ES?"), "¡La ceiba! [amazed] El árbol sagrado de los mayas.", ("ceiba", "¡LA CEIBA!"), "Es una leyenda de Yucatán.", ("yucatán", "📍 YUCATÁN"), "Nuestro árbol favorito es otro: ¡el de rambután!", [351, 351, 350, 357, 22]),
 (XTAB, "Cuentan que la Xtabay se peina de noche. [pause] ¿Con qué?", ("peina", "🌵 ¿CON QUÉ SE PEINA?"), "¡Con espinas de cactus! [amazed] De uno que se llama tzacam.", ("espinas", "¡CON ESPINAS!"), "Por eso dicen que nunca te le acerques.", ("acerques", "NO TE ACERQUES"), "El rambután parece que pica… ¡pero sus pelitos son suaves!", [351, 351, 356, 350, 21]),
]
eps, sfx = [], {}
def guarda(id_, fuente, lineas): Path(f"src/guiones/{id_}.json").write_text(json.dumps({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuente], "lineas": lineas}, ensure_ascii=False, indent=2))
for n, (f, li, tomas, rot, cues) in enumerate(PARTES, 1):
    guarda(f"leyenda{n}", f, [*li, LARGO])
    eps.append({"orden": [18] * 10 + [11], "tomas": tomas, "rotulos": [*rot, B(9, "parte", f"PARTE {n} DE 6")]})
    sfx[f"leyenda{n}"] = cues
for n, (f, q, rq, a, ra, d, rd, ram, tomas) in enumerate(CORTOS, 109):
    id_ = f"cortoTacana{n}"
    guarda(id_, f, [f"[curious] {q}", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste?", f"[warm] {ram}", BREVE])
    eps.append({"orden": [18] * 5 + [11], "tomas": tomas, "rotulos": [
        B(0, *rq),
        *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
        B(2, *ra), S(3, *rd, VERDE, 0), B(3, "atinaste", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
    sfx[id_] = ra[0]
Path("src/guiones/leyenda_episodios.json").write_text(json.dumps(eps, ensure_ascii=False, indent=1))
Path("voz_local/leyendas_sfx.json").write_text(json.dumps(sfx, ensure_ascii=False, indent=1))
# cada palabra de un rótulo tiene que estar en su línea
for i, e in enumerate(eps):
    id_ = f"leyenda{i+1}" if i < 6 else f"cortoTacana{103+i}"
    L = json.loads(Path(f"src/guiones/{id_}.json").read_text())["lineas"]
    for r in e["rotulos"]:
        if r["w"] not in re.findall(r"\w+", L[r["l"]].lower()): print("FALTA", id_, r["l"], r["w"])
print(len(eps), "episodios")
