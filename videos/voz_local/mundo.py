"""Serie "El mundo de los mayas" (6 partes y cortos 83-96): escribe guiones, escenas (src/guiones/mundo_episodios.json) y palabras clave del sonido.
Uso: python3 voz_local/mundo.py   (desde videos/). Escenas 3D: src/MundoMaya.tsx."""
import json
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = CIERRE + "[warm] La temporada de venta empieza en abril. Teléfonos y correo, aquí en pantalla."
NUM = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis"]
PELOTA = "lugares.inah.gob.mx juego de pelota: solid rubber ball up to 3 kg, hips; worldhistory.org Chichen Itza ball court 168 x 70 m; en.wikipedia.org/wiki/Paso_de_la_Amada: oldest known ballcourt, Mazatan, Soconusco, ~1400 BCE"
AVISPAS = "Popol Vuh (litcharts.com, supersummary.com): Hacavitz, wooden manikins with weapons on the palisade, four gourds full of wasps, attackers flee"
JADE = "nationalgeographic.com: Maya jade inlays 250-900 AD, plant and mineral cement still holds, may have protected the tooth"
AZULM = "livescience.com 2025 Maya blue: indigo + palygorskite clay heated; Chaac offerings at Chichen Itza"
CERO = "Maya numerals: dot 1, bar 5, shell 0, base 20; oldest Long Count date 36 BC, Chiapa de Corzo stela 2"
CIELO = "discovermagazine.com 2025: Dresden Codex eclipse table, 405 lunations, 11,960 days; Venus cycle 584 days"
KUK = "annex.exploratorium.edu/ancientobs/chichen: 4 stairways of 91 steps plus one = 365; equinox serpent of light triangles"
MACANA = "en.wikipedia.org/wiki/Macuahuitl: obsidian edge sharper than steel razor blades; warrior with one carved at Chichen Itza"
CHOCO = "artmuseum.princeton.edu/art/collections/objects/32221: vase 670-750 AD, woman frothing chocolate by pouring it from vessel to vessel"

# título, fuente, 10 líneas, tomas, rótulos, palabras del sonido (ambiente, golpes)
PARTES = [
 (PELOTA, [
  "[curious] En este juego no podías usar las manos. [pause] [breath] ¡Ni los pies!",
  "[excited] Es el juego de pelota de los mayas, y tiene más de tres mil años.",
  "[amazed] La pelota era de puro hule, y llegaba a pesar hasta tres kilos.",
  "[serious] ¿Con qué le pegaban? [pause] ¡Con la cadera!",
  "[curious] El hule salía de un árbol: mezclaban su leche blanca con el jugo de una enredadera.",
  "[excited] Y si la pelota cruzaba el aro de piedra… [pause] ¡podías ganar el juego!",
  "[amazed] La cancha más grande está en Chichén Itzá. Mide ciento sesenta y ocho metros de largo.",
  "[warm] [breath] Y la cancha más antigua que se conoce está en el Soconusco, la tierra de nuestro rambután.",
  "[curious] ¿Te animarías a jugar solo con la cadera? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte uno de seis. Y mañana: la fortaleza que se defendió con avispas."],
  [100, 101, 101, 102, 103, 104, 105, 35, 100, 110],
  [B(0, "manos", "🚫 SIN MANOS"), S(0, "pies", "¡NI PIES!", ROJO), B(1, "pelota", "JUEGO DE PELOTA MAYA"), S(1, "tres", "MÁS DE 3,000 AÑOS"), B(2, "hule", "PELOTA DE PURO HULE"), S(2, "tres", "HASTA 3 KILOS", ROJO),
   B(3, "cadera", "¡CON LA CADERA!"), B(4, "árbol", "🌳 EL ÁRBOL DEL HULE"), S(4, "enredadera", "+ JUGO DE ENREDADERA", VERDE), B(5, "aro", "EL ARO DE PIEDRA"), B(6, "chichén", "CHICHÉN ITZÁ"), S(6, "ciento", "168 METROS DE LARGO"),
   B(7, "antigua", "LA CANCHA MÁS ANTIGUA"), S(7, "soconusco", "📍 SOCONUSCO, CHIAPAS", VERDE), B(8, "cadera", "¿TE ANIMARÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: LA FORTALEZA DE LAS AVISPAS")],
  ["manos", ("pelota", 1), ("hule", 2), ("cadera", 3), ("árbol", 4), ("aro", 5), ("chichén", 6)]),
 (AVISPAS, [
  "[mysterious] Una fortaleza maya se defendió con un arma muy rara. [pause] [breath] ¡Con avispas!",
  "[serious] Lo cuenta el Popol Vuh, el libro sagrado de los mayas quichés.",
  "[mysterious] Un ejército enorme subía por la montaña para atacarlos.",
  "[curious] Los quichés pusieron muñecos de madera en la muralla, con escudos y lanzas, para que parecieran guerreros.",
  "[whispers] Y escondieron cuatro calabazas… [pause] llenas de avispas.",
  "[excited] Cuando el enemigo llegó a la muralla… ¡las destaparon!",
  "[amazed] Salió una nube de avispas, y los guerreros huyeron cuesta abajo.",
  "[warm] En nuestra huerta también hay insectos, pero de los buenos: las abejas visitan la flor del rambután.",
  "[curious] ¿Conocías esta historia? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte dos de seis. Y mañana: ¿por qué los mayas se ponían jade en los dientes?"],
  [111, 156, 112, 113, 110, 114, 115, 59, 113, 120],
  [B(0, "arma", "UN ARMA MUY RARA"), S(0, "avispas", "🐝 ¡AVISPAS!", ROJO), B(1, "popol", "EL POPOL VUH"), S(1, "sagrado", "LIBRO SAGRADO DE LOS QUICHÉS"), B(2, "ejército", "UN EJÉRCITO ENORME"), B(3, "muñecos", "MUÑECOS DE MADERA"), S(3, "guerreros", "PARECÍAN GUERREROS"),
   B(4, "cuatro", "4 CALABAZAS"), S(4, "avispas", "LLENAS DE AVISPAS", ROJO), B(5, "destaparon", "¡LAS DESTAPARON!"), B(6, "huyeron", "¡HUYERON!"), B(7, "abejas", "🐝 ABEJAS BUENAS"), S(7, "rambután", "EN LA FLOR DEL RAMBUTÁN", VERDE), B(8, "historia", "¿LA CONOCÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: JADE EN LOS DIENTES")],
  ["arma", ("popol", 1), ("ejército", 2), ("muñecos", 3), ("cuatro", 4), ("destaparon", 5), ("huyeron", 6)]),
 (JADE, [
  "[curious] Hace más de mil años, los mayas se ponían piedras verdes… [pause] ¡en los dientes!",
  "[amazed] Era jade, una de sus piedras más valiosas.",
  "[serious] Primero hacían un hueco en el diente, con un taladro de mano que giraba y giraba.",
  "[whispers] Con muchísimo cuidado… [pause] porque adentro del diente hay un nervio.",
  "[curious] Luego pegaban la piedra con un cemento hecho de plantas y minerales.",
  "[amazed] ¡Y era buenísimo! Muchas piedras siguen pegadas, más de mil años después.",
  "[serious] Algunos científicos creen que ese cemento también ayudaba a proteger el diente.",
  "[warm] Hoy, para sonreír así de bonito, no hace falta jade: basta morder un rambután.",
  "[curious] ¿Tú te pondrías una piedra en el diente? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte tres de seis. Y mañana: el color azul que no se borra."],
  [120, 122, 121, 121, 122, 120, 120, 37, 122, 130],
  [B(0, "piedras", "PIEDRAS VERDES 😬"), S(0, "dientes", "¡EN LOS DIENTES!", ROJO), B(1, "jade", "ERA JADE"), B(2, "taladro", "TALADRO DE MANO"), B(3, "cuidado", "CON MUCHO CUIDADO"), S(3, "nervio", "⚠️ ADENTRO HAY UN NERVIO", ROJO), B(4, "cemento", "CEMENTO MAYA"), S(4, "plantas", "PLANTAS + MINERALES", VERDE),
   B(5, "pegadas", "SIGUEN PEGADAS"), S(5, "mil", "+1,000 AÑOS DESPUÉS"), B(6, "proteger", "¿PROTEGÍA EL DIENTE?"), B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "diente", "¿TE LA PONDRÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: EL AZUL QUE NO SE BORRA")],
  ["piedras", ("jade", 1), ("taladro", 2), ("nervio", 3), ("cemento", 4), ("pegadas", 5), ("proteger", 6)]),
 (AZULM, [
  "[mysterious] Este color tiene más de mil años… [pause] y todavía no se borra.",
  "[excited] Se llama azul maya, y está en muros, vasijas y esculturas.",
  "[amazed] Aguanta el sol, la lluvia y el paso de los siglos.",
  "[curious] ¿Su secreto? [pause] Una planta llamada añil, y una arcilla blanca.",
  "[serious] Las juntaban y las calentaban al fuego. Así, el color quedaba atrapado en la arcilla.",
  "[amazed] Los científicos tardaron muchos años en entender cómo lo hacían.",
  "[mysterious] En Chichén Itzá pintaban de azul las ofrendas para Chaac, el dios de la lluvia.",
  "[warm] [breath] Nuestra tierra también tiene su color: el rojo del rambután.",
  "[curious] ¿Cuál te gusta más, el azul o el rojo? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cuatro de seis. Y mañana: los mayas y el número cero."],
  [130, 130, 131, 132, 133, 132, 134, 30, 130, 140],
  [B(0, "mil", "+1,000 AÑOS"), S(0, "borra", "Y NO SE BORRA"), B(1, "azul", "AZUL MAYA", color="#7fd4ec"), B(2, "aguanta", "☀️ AGUANTA TODO 🌧️"), B(3, "añil", "🌿 AÑIL"), S(3, "arcilla", "+ ARCILLA BLANCA"), B(4, "fuego", "🔥 AL FUEGO"), S(4, "atrapado", "EL COLOR QUEDA ATRAPADO", AZUL),
   B(5, "científicos", "UN MISTERIO DE AÑOS"), B(6, "chaac", "CHAAC"), S(6, "dios", "DIOS DE LA LLUVIA", AZUL), B(7, "rojo", "🔴 ROJO RAMBUTÁN", color="#ff6b74"), B(8, "azul", "¿AZUL O ROJO? 👇", fila=2), S(9, "mañana", "MAÑANA: EL NÚMERO CERO")],
  ["mil", ("azul", 1), ("aguanta", 2), ("añil", 3), ("fuego", 4), ("científicos", 5), ("chaac", 6)]),
 (CERO, [
  "[curious] Con un punto, una raya y una concha… [pause] los mayas escribían cualquier número.",
  "[excited] El punto vale uno.",
  "[excited] La raya vale cinco.",
  "[mysterious] Y la concha… [pause] [amazed] ¡vale cero! Muy pocos pueblos antiguos usaron el cero.",
  "[curious] Nosotros contamos de diez en diez. Ellos, de veinte en veinte.",
  "[serious] Con esos números escribían fechas en la piedra.",
  "[amazed] Una de las más antiguas está en Chiapas, y tiene más de dos mil años.",
  "[warm] Ahora, un ejemplo. Vendemos desde cinco toneladas de rambután. ¿En maya? [pause] [excited] ¡Una sola raya!",
  "[curious] ¿Cómo escribirías tu edad en maya? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cinco de seis. Y mañana: ¿cómo sabían los mayas cuándo venía un eclipse?"],
  [140, 145, 146, 147, 141, 142, 142, 143, 141, 150],
  [B(0, "punto", "PUNTO · RAYA · CONCHA"), B(1, "uno", "• = 1"), B(2, "cinco", "▬ = 5"), B(3, "cero", "🐚 = 0"), B(4, "veinte", "DE 20 EN 20"), B(5, "fechas", "FECHAS EN PIEDRA"), B(6, "chiapas", "📍 CHIAPAS"), S(6, "dos", "MÁS DE 2,000 AÑOS"), B(7, "cinco", "5 TONELADAS = ▬"), S(7, "raya", "🔴 NUESTRO RAMBUTÁN", VERDE),
   B(8, "edad", "¿TU EDAD EN MAYA? 👇", fila=2), S(9, "mañana", "MAÑANA: LOS ECLIPSES")],
  ["punto", ("uno", 1), ("cinco", 2), ("cero", 3), ("veinte", 4), ("fechas", 5), ("chiapas", 6)]),
 (CIELO + "; " + KUK, [
  "[mysterious] De pronto, el sol se apaga. [pause] [breath] Y los mayas ya sabían que podía pasar.",
  "[serious] Lo escribieron en un libro: el Códice de Dresde, de hace unos ochocientos años.",
  "[amazed] Ahí anotaron cuatrocientas cinco lunas seguidas. ¡Son casi treinta y tres años!",
  "[curious] Con esas cuentas sabían en qué días podía haber un eclipse.",
  "[excited] También seguían a Venus. Su ciclo dura quinientos ochenta y cuatro días.",
  "[whispers] Y todo eso, sin telescopio: [pause] [amazed] solo con los ojos y mucha paciencia.",
  "[mysterious] En Chichén Itzá, en cada equinoccio, una serpiente de luz baja por la pirámide.",
  "[warm] Nosotros también miramos el calendario: la venta de nuestro rambután empieza en abril.",
  "[curious] ¿Ya viste un eclipse? Cuéntame en los comentarios.",
  "[warm] Esta es la parte seis, la última de El mundo de los mayas. ¿Qué historia quieres ver ahora?"],
  [150, 151, 152, 155, 153, 154, 160, 39, 150, 162],
  [B(0, "sol", "EL SOL SE APAGA 🌑"), B(1, "códice", "CÓDICE DE DRESDE"), S(1, "ochocientos", "HACE UNOS 800 AÑOS"), B(2, "cuatrocientas", "405 LUNAS"), S(2, "treinta", "CASI 33 AÑOS"), B(3, "eclipse", "DÍAS DE ECLIPSE"), B(4, "venus", "✨ VENUS"), S(4, "quinientos", "CICLO DE 584 DÍAS"), B(5, "telescopio", "SIN TELESCOPIO"),
   B(6, "serpiente", "LA SERPIENTE DE LUZ"), S(6, "equinoccio", "EN CADA EQUINOCCIO"), B(7, "abril", "📅 VENTA DESDE ABRIL"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "eclipse", "¿YA VISTE UNO? 👇", fila=2), B(9, "historia", "¿QUÉ SIGUE? 👇", fila=2)],
  ["sol", ("códice", 1), ("cuatrocientas", 2), ("eclipse", 3), ("venus", 4), ("telescopio", 5), ("serpiente", 6)]),
]
# fuente, pregunta, rótulo, respuesta, rótulo, dato, rótulo, línea del rambután, tomas
CORTOS = [
 (AVISPAS, "Una fortaleza maya se defendió con cuatro calabazas. [pause] ¿Qué llevaban adentro?", ("calabazas", "¿QUÉ HABÍA ADENTRO?"), "¡Avispas! [amazed] Las destaparon, y el enemigo huyó.", ("avispas", "🐝 ¡AVISPAS!"), "Lo cuenta el Popol Vuh, el libro sagrado de los quichés.", ("popol", "EL POPOL VUH"), "En nuestra huerta vuelan abejas, y visitan la flor del rambután.", [110, 110, 114, 156, 59]),
 (AVISPAS, "Los guerreros de esta muralla nunca se movían. [pause] ¿De qué estaban hechos?", ("guerreros", "¿DE QUÉ ERAN?"), "¡De madera! [amazed] Eran muñecos con escudos y lanzas.", ("madera", "¡DE MADERA!"), "Los pusieron para engañar a un ejército enorme.", ("engañar", "PARA ENGAÑAR AL ENEMIGO"), "Aquí no hay truco: nuestro rambután es de verdad.", [113, 111, 113, 112, 31]),
 (PELOTA, "En el juego de pelota maya no usaban las manos. [pause] ¿Con qué le pegaban?", ("manos", "🚫 SIN MANOS"), "¡Con la cadera! [amazed] Y la pelota era durísima.", ("cadera", "¡CON LA CADERA!"), "Llegaba a pesar hasta tres kilos.", ("tres", "HASTA 3 KILOS"), "Por suerte, nuestro rambután se disfruta con las manos.", [100, 105, 102, 101, 37]),
 (PELOTA, "Los mayas ya jugaban con pelotas que botaban. [pause] ¿De qué eran?", ("botaban", "¿DE QUÉ ERAN?"), "¡De hule! [amazed] Lo sacaban de un árbol.", ("hule", "¡DE HULE!"), "Mezclaban su leche blanca con el jugo de una enredadera.", ("enredadera", "+ JUGO DE ENREDADERA"), "Nuestros árboles no dan hule… ¡dan rambután!", [101, 100, 103, 103, 32]),
 (MACANA, "Esta arma maya no llevaba metal. [pause] ¿De qué eran sus filos?", ("metal", "🚫 SIN METAL"), "¡De obsidiana! [amazed] Es vidrio de volcán.", ("obsidiana", "¡OBSIDIANA!"), "Puede cortar mejor que una navaja de acero.", ("navaja", "MÁS FILO QUE EL ACERO"), "De nuestra tierra de volcán sale algo más dulce: el rambután.", [171, 173, 171, 173, 21]),
 (CHOCO, "A los mayas les gustaba el chocolate con espuma. [pause] ¿Cómo la hacían?", ("espuma", "🍫 ¿CÓMO LA HACÍAN?"), "¡Dejándolo caer de una vasija a otra! [amazed] Desde bien arriba.", ("vasija", "¡DE VASIJA A VASIJA!"), "Así aparece en un vaso pintado hace más de mil doscientos años.", ("mil", "HACE +1,200 AÑOS"), "El Soconusco fue tierra de cacao, y hoy también es tierra de rambután.", [174, 174, 170, 172, 56]),
 (JADE, "Los mayas se ponían piedras preciosas en los dientes. [pause] ¿De qué color eran?", ("piedras", "😬 ¿DE QUÉ COLOR?"), "¡Verdes! [amazed] Eran de jade.", ("verdes", "¡VERDES! JADE"), "Muchas siguen pegadas, más de mil años después.", ("pegadas", "SIGUEN PEGADAS"), "Para sonreír, hoy basta con un rambután bien fresco.", [121, 121, 122, 120, 22]),
 (KUK, "En esta pirámide baja una serpiente de luz. [pause] ¿En qué fechas aparece?", ("serpiente", "¿EN QUÉ FECHAS?"), "¡En los equinoccios! [amazed] En marzo y en septiembre.", ("equinoccios", "¡EN LOS EQUINOCCIOS!"), "El sol dibuja triángulos de luz en la escalera de Kukulcán.", ("triángulos", "TRIÁNGULOS DE LUZ"), "Y con el sol de Chiapas, madura nuestro rambután.", [163, 161, 160, 162, 39]),
 (AZULM, "El azul maya lleva siglos sin borrarse. [pause] ¿De qué planta salía?", ("azul", "🌿 ¿DE QUÉ PLANTA?"), "¡Del añil! [amazed] Lo mezclaban con una arcilla blanca.", ("añil", "¡DEL AÑIL!"), "Y calentaban todo al fuego para que el color no se fuera.", ("fuego", "🔥 AL FUEGO"), "¿Y el rojo más bonito? ¡El del rambután!", [130, 131, 132, 133, 30]),
 (KUK, "Esta pirámide tiene un escalón por cada día del año. [pause] ¿Cuántos son?", ("escalón", "🤔 ¿CUÁNTOS SON?"), "¡Trescientos sesenta y cinco! [amazed] Es la pirámide de Kukulcán.", ("trescientos", "¡365!"), "Son noventa y uno en cada lado, y uno más hasta arriba.", ("noventa", "91 × 4 + 1"), "Y de esos días, desde abril hay venta de rambután.", [161, 163, 161, 163, 24]),
 (CERO, "En números mayas, un punto vale uno. [pause] ¿Cuánto vale una raya?", ("raya", "• = 1    ▬ = ?"), "¡Cinco! [amazed] Con puntos y rayas escribían cualquier cantidad.", ("cinco", "▬ = 5"), "Dos rayas son diez, y tres rayas son quince.", ("diez", "2 RAYAS = 10"), "Cinco toneladas de rambután, nuestra venta mínima, es… ¡una sola raya!", [145, 145, 146, 141, 143]),
 (CERO, "Los mayas ya usaban el cero. [pause] ¿Con qué dibujo lo escribían?", ("cero", "0️⃣ ¿CÓMO LO ESCRIBÍAN?"), "¡Con una concha! [amazed] Muy pocos pueblos antiguos usaron el cero.", ("concha", "🐚 ¡UNA CONCHA!"), "Ellos contaban de veinte en veinte.", ("veinte", "DE 20 EN 20"), "¿Cuántas razones hay para no probar el rambután? ¡Cero!", [142, 142, 147, 141, 23]),
 (CIELO, "Los mayas calculaban los eclipses en un libro. [pause] ¿Cómo se llama?", ("libro", "📖 ¿CÓMO SE LLAMA?"), "¡El Códice de Dresde! [amazed] Tiene unos ochocientos años.", ("códice", "CÓDICE DE DRESDE"), "Hoy está guardado en Alemania.", ("alemania", "HOY ESTÁ EN ALEMANIA"), "Y aquí, bajo el sol del Soconusco, crece nuestro rambután.", [150, 150, 151, 155, 35]),
 (CIELO, "Los mayas vigilaban una luz muy brillante del cielo. [pause] ¿Qué planeta era?", ("luz", "✨ ¿QUÉ PLANETA ERA?"), "¡Venus! [amazed] Contaron sus días sin telescopio.", ("venus", "¡VENUS!"), "Su ciclo dura quinientos ochenta y cuatro días.", ("quinientos", "584 DÍAS"), "Nuestro ciclo es más corto: cada año hay cosecha de rambután.", [153, 154, 153, 154, 28]),
]
eps, sfx = [], {}
def guarda(id_, fuente, lineas): json.dump({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuente], "lineas": lineas}, open(f"src/guiones/{id_}.json", "w"), ensure_ascii=False, indent=2)
for n, (f, li, tomas, rot, cues) in enumerate(PARTES, 1):
    guarda(f"maya{n}", f, [*li, LARGO])
    eps.append({"orden": [18] * 10 + [11], "tomas": tomas, "rotulos": [*rot, B(9, "parte", f"PARTE {n} DE 6")]})
    sfx[f"maya{n}"] = cues
for n, (f, q, rq, a, ra, d, rd, ram, tomas) in enumerate(CORTOS, 83):
    id_ = f"cortoTacana{n}"
    guarda(id_, f, [f"[curious] {q} Tienes tres segundos.", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste? Cuéntame en los comentarios.", f"[warm] {ram}", BREVE])
    eps.append({"orden": [18] * 5 + [11], "tomas": tomas, "rotulos": [
        B(0, *rq), {"l": 0, "w": "segundos", "texto": "⏱️ TIENES 3 SEGUNDOS", "fondo": ROJO, "fila": 3, "giro": 2},
        *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
        B(2, *ra), S(3, *rd, VERDE, 0), B(3, "comentarios", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
    sfx[id_] = ra[0]
json.dump(eps, open("src/guiones/mundo_episodios.json", "w"), ensure_ascii=False, indent=1)
json.dump(sfx, open("voz_local/mundo_sfx.json", "w"), ensure_ascii=False, indent=1)
print(len(eps), "episodios")
