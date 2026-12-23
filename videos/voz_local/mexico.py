"""Serie "México desde el cielo": escribe los guiones (6 partes y 12 cortos) y sus escenas en src/guiones/mexico_episodios.json.
Uso: python3 voz_local/mexico.py   (desde videos/)"""
import json
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
RELIEVE = "Relief: AWS Terrain Tiles. Photo: Copernicus Sentinel-2"
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = CIERRE + "[warm] La temporada de venta empieza en abril. Teléfonos y correo, aquí en pantalla."
NUM = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis"]

# lugar, fuentes, 7 líneas del lugar, línea del rambután, pregunta, gancho de mañana, rótulos, rótulo de mañana
PARTES = [
 ("silla", "en.wikipedia.org/wiki/Cerro_de_la_Silla: 1,820 m, four peaks, cable car opened and closed 2 June 1961 after an accident, natural monument 1991", [
  "[curious] Este cerro tiene forma de silla de montar. [pause] ¿Ya sabes cuál es?",
  "[excited] Es el Cerro de la Silla, el guardián de la ciudad de Monterrey.",
  "[amazed] Su punto más alto está a mil ochocientos veinte metros sobre el mar.",
  "[serious] Tiene cuatro picos: Norte, Sur, Antena y La Virgen.",
  "[mysterious] En mil novecientos sesenta y uno estrenó un teleférico… que funcionó un solo día.",
  "[serious] Hubo un accidente, y nunca volvió a abrir. Arriba todavía queda la estación.",
  "[warm] Desde mil novecientos noventa y uno, es monumento natural de México."],
  "[warm] Si vives en Monterrey, te cuento algo: al otro extremo del país, en Chiapas, crece nuestro rambután.",
  "[curious] ¿Ya lo subiste? Cuéntame en los comentarios.", "el volcán que echa humo.",
  [B(0, "silla", "🐎 UNA SILLA GIGANTE"), B(1, "silla", "CERRO DE LA SILLA"), S(1, "monterrey", "MONTERREY, NUEVO LEÓN"), B(2, "mil", "1,820 METROS"),
   B(3, "cuatro", "4 PICOS"), S(3, "norte", "NORTE · SUR · ANTENA · LA VIRGEN"), B(4, "teleférico", "🚡 UN TELEFÉRICO"), S(4, "solo", "FUNCIONÓ UN SOLO DÍA", ROJO),
   S(5, "estación", "LA ESTACIÓN SIGUE ARRIBA"), B(6, "monumento", "MONUMENTO NATURAL")], "EL VOLCÁN QUE ECHA HUMO", ["silla", ("silla", 1), ("mil", 2), ("cuatro", 3), ("teleférico", 4), ("accidente", 5), ("monumento", 6)], "CHIAPAS, AL SUR DE MÉXICO"),
 ("popo", "eos.org Popocatepetl: ~5,400 m, active again since late 1994, traffic light alert since 1998, Don Goyo; nmas.com.mx: monte que humea, crater up to 900 m", [
  "[mysterious] Este volcán lleva más de treinta años echando humo. [pause] Y millones de personas viven cerca.",
  "[excited] Es el Popocatépetl. En náhuatl, su nombre quiere decir: monte que humea.",
  "[amazed] Mide unos cinco mil cuatrocientos metros. Es el segundo más alto de México.",
  "[curious] Su cráter llega a medir novecientos metros de ancho.",
  "[serious] Durmió durante décadas, y despertó a fines de mil novecientos noventa y cuatro.",
  "[serious] Por eso lo vigilan día y noche, y un semáforo de colores avisa del peligro.",
  "[warm] La gente de los pueblos le dice, con cariño, Don Goyo."],
  "[warm] Nosotros también vivimos junto a un volcán, el Tacaná. En esa tierra crece nuestro rambután.",
  "[curious] ¿Lo has visto echar humo? Cuéntame en los comentarios.", "la montaña más alta de México.",
  [B(0, "treinta", "🌋 +30 AÑOS ECHANDO HUMO"), B(1, "popocatépetl", "POPOCATÉPETL"), S(1, "monte", "MONTE QUE HUMEA"), B(2, "cinco", "UNOS 5,400 METROS"), S(2, "segundo", "EL 2.º MÁS ALTO DE MÉXICO", VERDE),
   B(3, "novecientos", "CRÁTER: 900 METROS"), B(4, "despertó", "DESPERTÓ EN 1994", color="#ffb070"), B(5, "semáforo", "🚦 SEMÁFORO VOLCÁNICO"), B(6, "goyo", "DON GOYO")], "LA MONTAÑA MÁS ALTA",
  ["volcán", ("popocatépetl", 1), ("cinco", 2), ("novecientos", 3), ("despertó", 4), ("semáforo", 5), ("goyo", 6)], "TIERRA DEL TACANÁ"),
 ("orizaba", "en.wikipedia.org/wiki/Pico_de_Orizaba: 5,636 m, highest volcano in North America, third peak, last eruption 1846, Star Mountain, glaciers, seen from ships near Veracruz", [
  "[amazed] Esta es la montaña más alta de todo México. [pause] Y también es un volcán.",
  "[excited] Es el Pico de Orizaba, entre Puebla y Veracruz.",
  "[amazed] Mide cinco mil seiscientos treinta y seis metros. Es el volcán más alto de Norteamérica.",
  "[mysterious] En náhuatl le dicen el cerro de la estrella.",
  "[curious] Desde hace siglos, los barcos que llegan a Veracruz lo alcanzan a ver desde el mar.",
  "[serious] Su última erupción fue en mil ochocientos cuarenta y seis. Desde entonces, duerme.",
  "[serious] En su cima todavía queda hielo todo el año."],
  "[warm] Del hielo pasamos al calor: en el Soconusco, nuestro rambután crece con sol y mucha lluvia.",
  "[curious] ¿Te animarías a subir? Cuéntame en los comentarios.", "el volcán que tiene nombre de bebida.",
  [B(0, "alta", "🏔️ LA MÁS ALTA DE MÉXICO"), B(1, "orizaba", "PICO DE ORIZABA"), S(1, "puebla", "ENTRE PUEBLA Y VERACRUZ"), B(2, "cinco", "5,636 METROS"), S(2, "norteamérica", "EL VOLCÁN MÁS ALTO DE NORTEAMÉRICA", VERDE),
   B(3, "estrella", "⭐ CERRO DE LA ESTRELLA"), B(4, "barcos", "⛵ SE VE DESDE EL MAR"), B(5, "erupción", "ÚLTIMA ERUPCIÓN: 1846"), B(6, "hielo", "❄️ HIELO TODO EL AÑO")], "UN VOLCÁN CON NOMBRE DE BEBIDA",
  ["montaña", ("orizaba", 1), ("cinco", 2), ("estrella", 3), ("barcos", 4), ("erupción", 5), ("hielo", 6)], "SOL Y LLUVIA ☀️🌧️"),
 ("tequila", "mexicodesconocido.com.mx volcan de tequila: 2,920 m, volcanic neck, blue agave, agave landscape UNESCO 2006; en.wikipedia.org Tequila_Volcano: ~200,000 years dormant", [
  "[curious] En México hay un volcán que se llama igual que una bebida muy famosa. [pause] ¿Cuál es?",
  "[excited] ¡El volcán de Tequila! Está en Jalisco.",
  "[amazed] Mide dos mil novecientos veinte metros sobre el mar.",
  "[mysterious] En su cima sobresale una torre de roca: es lava que se endureció adentro del volcán.",
  "[serious] Lleva unos doscientos mil años dormido.",
  "[warm] Sus erupciones dejaron una tierra muy fértil, y ahí crece el agave azul.",
  "[amazed] Desde el año dos mil seis, ese paisaje de agaves es Patrimonio Mundial."],
  "[warm] Cada tierra tiene su tesoro. El de la nuestra, en Tuxtla Chico, Chiapas, es el rambután.",
  "[curious] ¿Ya conoces Tequila? Cuéntame en los comentarios.", "los cañones gigantes del norte.",
  [B(0, "bebida", "¿VOLCÁN O BEBIDA? 🤔"), B(1, "tequila", "VOLCÁN DE TEQUILA"), S(1, "jalisco", "JALISCO, MÉXICO"), B(2, "dos", "2,920 METROS"), B(3, "torre", "UNA TORRE DE LAVA"),
   B(4, "doscientos", "200,000 AÑOS DORMIDO"), B(5, "agave", "TIERRA DE AGAVE AZUL"), B(6, "patrimonio", "PATRIMONIO MUNDIAL"), S(6, "dos", "DESDE 2006", VERDE)], "CAÑONES GIGANTES",
  ["volcán", ("tequila", 1), ("dos", 2), ("torre", 3), ("doscientos", 4), ("agave", 5), ("patrimonio", 6)], "TUXTLA CHICO, CHIAPAS"),
 ("barrancas", "mexicodesconocido.com.mx barrancas del cobre: Urique 1,879 m, deeper than the Grand Canyon, copper mines, Chepe train Chihuahua-Pacific, Divisadero", [
  "[mysterious] En el norte de México hay un cañón todavía más hondo que el Gran Cañón del Colorado.",
  "[excited] Son las Barrancas del Cobre, en la sierra de Chihuahua.",
  "[amazed] La más honda es la de Urique: mil ochocientos setenta y nueve metros.",
  "[curious] No es una sola: son muchas barrancas unidas, como un laberinto de piedra.",
  "[serious] Su nombre viene de las minas de cobre que hubo ahí.",
  "[excited] Un tren cruza la sierra: es el famoso Chepe, que baja hasta el Pacífico.",
  "[amazed] En la estación Divisadero, los viajeros se asoman al abismo."],
  "[warm] Allá la sierra es fría. En cambio, nuestro rambután quiere calor, y por eso crece en Chiapas.",
  "[curious] ¿Te subirías a ese tren? Cuéntame en los comentarios.", "dos lagunas adentro de un volcán.",
  [B(0, "hondo", "MÁS HONDO QUE EL GRAN CAÑÓN"), B(1, "barrancas", "BARRANCAS DEL COBRE"), S(1, "chihuahua", "CHIHUAHUA, MÉXICO"), B(2, "urique", "BARRANCA DE URIQUE"), S(2, "mil", "1,879 METROS DE HONDO"),
   B(3, "laberinto", "UN LABERINTO DE PIEDRA"), B(4, "minas", "⛏️ MINAS DE COBRE"), B(5, "chepe", "🚂 EL CHEPE"), B(6, "divisadero", "ESTACIÓN DIVISADERO")], "DOS LAGUNAS EN UN VOLCÁN",
  ["cañón", ("barrancas", 1), ("urique", 2), ("laberinto", 3), ("minas", 4), ("chepe", 5), ("abismo", 6)], "CRECE CON CALOR ☀️"),
 ("nevado", "inah.gob.mx boletin 231 (2023): Sun and Moon lakes, copal cones, maguey spines, 13 Tlaloc sceptres, granicero rituals today", [
  "[mysterious] Adentro de este volcán hay dos lagunas. [pause] Una es del Sol, y la otra, de la Luna.",
  "[excited] Es el Nevado de Toluca, en el Estado de México.",
  "[amazed] Mide más de cuatro mil seiscientos metros.",
  "[mysterious] Hace muchos siglos, la gente subía hasta aquí para dejar ofrendas en el agua.",
  "[excited] Los buzos encontraron copal, púas de maguey y trece cetros de madera.",
  "[curious] Eran para Tláloc, el dios de la lluvia.",
  "[warm] Todavía hoy, hay pueblos que suben a pedir buenas lluvias."],
  "[warm] La lluvia también es nuestra amiga: gracias a ella crece el rambután en el Soconusco.",
  "[curious] ¿Qué lugar de México quieres ver desde el cielo? Cuéntame en los comentarios.", None,
  [B(0, "lagunas", "DOS LAGUNAS EN UN VOLCÁN"), S(0, "sol", "☀️ DEL SOL Y DE LA LUNA 🌙", AZUL), B(1, "nevado", "NEVADO DE TOLUCA"), S(1, "estado", "ESTADO DE MÉXICO"), B(2, "cuatro", "MÁS DE 4,600 METROS"), B(3, "ofrendas", "OFRENDAS EN EL AGUA"),
   B(4, "trece", "13 CETROS DE MADERA"), B(5, "tláloc", "🌧️ TLÁLOC"), S(5, "lluvia", "DIOS DE LA LLUVIA", AZUL), S(6, "pedir", "AÚN SUBEN A PEDIR LLUVIA")], None,
  ["volcán", ("nevado", 1), ("cuatro", 2), ("ofrendas", 3), ("trece", 4), ("tláloc", 5), ("pueblos", 6)], "GRACIAS A LA LLUVIA 🌧️"),
]
RAMB = ["[warm] Y en el sur de México, en Chiapas, crece nuestro rambután.", "[warm] Y al otro extremo del país, crece nuestro rambután."]
# lugar, pregunta, (palabra, rótulo), respuesta, (palabra, rótulo), dato, (palabra, rótulo)
CORTOS = [
 ("silla", "Este cerro tiene forma de silla de montar. [pause] ¿Qué ciudad de México vive a sus pies?", ("ciudad", "🏙️ ¿QUÉ CIUDAD ES?"), "¡Monterrey! [amazed] Es el Cerro de la Silla.", ("monterrey", "¡MONTERREY!"), "Su pico más alto llega a mil ochocientos veinte metros.", ("mil", "1,820 METROS")),
 ("silla", "El Cerro de la Silla estrenó un teleférico. [pause] ¿Cuánto tiempo funcionó?", ("cuánto", "🚡 ¿CUÁNTO DURÓ?"), "¡Un solo día! [serious] Hubo un accidente, y no volvió a abrir.", ("solo", "¡UN SOLO DÍA!"), "Fue en Monterrey, en mil novecientos sesenta y uno.", ("monterrey", "MONTERREY, 1961")),
 ("popo", "En náhuatl, el nombre de este volcán dice lo que hace. [pause] ¿Qué quiere decir Popocatépetl?", ("qué", "🌋 ¿QUÉ QUIERE DECIR?"), "¡Monte que humea! [amazed] Y sigue echando humo.", ("monte", "¡MONTE QUE HUMEA!"), "Mide unos cinco mil cuatrocientos metros.", ("cinco", "UNOS 5,400 METROS")),
 ("popo", "Al volcán Popocatépetl la gente le tiene un apodo. [pause] ¿Cómo le dicen de cariño?", ("cómo", "¿CÓMO LE DICEN?"), "¡Don Goyo! [amazed] Así lo llaman en los pueblos cercanos.", ("goyo", "¡DON GOYO!"), "Despertó en mil novecientos noventa y cuatro.", ("despertó", "DESPERTÓ EN 1994")),
 ("orizaba", "Esta es la montaña más alta de todo México. [pause] ¿Cómo se llama?", ("cómo", "🏔️ ¿CÓMO SE LLAMA?"), "¡Pico de Orizaba! [amazed] Y también es un volcán.", ("orizaba", "¡PICO DE ORIZABA!"), "Mide cinco mil seiscientos treinta y seis metros.", ("cinco", "5,636 METROS")),
 ("orizaba", "En náhuatl, el Pico de Orizaba tiene un nombre muy bonito. [pause] ¿Es el cerro del sol, o el de la estrella?", ("sol", "☀️ ¿SOL O ESTRELLA? ⭐"), "¡El cerro de la estrella! [amazed] Se ve hasta desde el mar.", ("estrella", "¡DE LA ESTRELLA!"), "Es el volcán más alto de Norteamérica.", ("norteamérica", "EL MÁS ALTO DE NORTEAMÉRICA")),
 ("tequila", "Este volcán de Jalisco se llama igual que una bebida. [pause] ¿Cómo se llama?", ("cómo", "¿CÓMO SE LLAMA?"), "¡Tequila! [amazed] A sus pies crece el agave azul.", ("tequila", "¡TEQUILA!"), "Mide dos mil novecientos veinte metros.", ("dos", "2,920 METROS")),
 ("tequila", "El volcán de Tequila tiene una torre de roca en la cima. [pause] ¿De qué está hecha?", ("qué", "¿DE QUÉ ESTÁ HECHA?"), "¡De lava! [amazed] Se endureció adentro del volcán.", ("lava", "¡DE LAVA!"), "Lleva unos doscientos mil años dormido.", ("doscientos", "200,000 AÑOS DORMIDO")),
 ("barrancas", "En México hay un cañón más hondo que el Gran Cañón del Colorado. [pause] ¿En qué estado está?", ("estado", "🤔 ¿EN QUÉ ESTADO?"), "¡En Chihuahua! [amazed] Son las Barrancas del Cobre.", ("chihuahua", "¡EN CHIHUAHUA!"), "La más honda mide mil ochocientos setenta y nueve metros.", ("mil", "1,879 METROS DE HONDO")),
 ("barrancas", "Un tren famoso cruza las Barrancas del Cobre. [pause] ¿Cómo se llama?", ("cómo", "🚂 ¿CÓMO SE LLAMA?"), "¡El Chepe! [amazed] Va de Chihuahua hasta el Pacífico.", ("chepe", "¡EL CHEPE!"), "En la estación Divisadero te asomas al abismo.", ("divisadero", "ESTACIÓN DIVISADERO")),
 ("nevado", "Adentro de este volcán hay dos lagunas con nombres del cielo. [pause] ¿Cómo se llaman?", ("cómo", "¿CÓMO SE LLAMAN?"), "¡Del Sol y de la Luna! [amazed] Están en el Nevado de Toluca.", ("sol", "¡DEL SOL Y DE LA LUNA!"), "Mide más de cuatro mil seiscientos metros.", ("cuatro", "MÁS DE 4,600 METROS")),
 ("nevado", "En las lagunas de este volcán había trece cetros de madera. [pause] ¿Para qué dios eran?", ("dios", "¿PARA QUÉ DIOS ERAN?"), "¡Para Tláloc! [amazed] El dios de la lluvia.", ("tláloc", "¡PARA TLÁLOC!"), "Los encontraron buzos en el Nevado de Toluca.", ("buzos", "LOS HALLARON BUZOS 🤿")),
]
# segunda serie: "Volcanes de México" (6 partes y cortos 71-82)
VOLCANES = [
 ("paricutin", "gaceta.unam.mx paricutin: born 20 Feb 1943, Dionisio Pulido, 424 m, two towns buried, no deaths; volcanoes.sdsu.edu/Paricutin: ended 1952, 50 m in 24 h, only the church towers stood above the lava", [
  "[mysterious] Este volcán nació de un día para otro… en medio de una milpa.",
  "[excited] Es el Parícutin, en Michoacán.",
  "[curious] Era el veinte de febrero de mil novecientos cuarenta y tres. El campesino Dionisio Pulido vio salir humo de su propia tierra.",
  "[amazed] En un solo día, ya medía más de treinta metros de alto.",
  "[serious] La lava cubrió dos pueblos. Todos alcanzaron a salir a tiempo.",
  "[mysterious] De San Juan quedó la torre de su iglesia, de pie, en medio de la piedra negra.",
  "[warm] Se apagó en mil novecientos cincuenta y dos. Hoy mide cuatrocientos veinticuatro metros."],
  "[warm] La tierra de volcán es muy fértil. En la nuestra, cerca del Tacaná, crece el rambután.",
  "[curious] ¿Qué harías si un volcán naciera en tu terreno? Cuéntame en los comentarios.", "la mujer que duerme en la montaña.",
  [B(0, "volcán", "🌋 NACIÓ EN UNA MILPA"), B(1, "parícutin", "PARÍCUTIN"), S(1, "michoacán", "MICHOACÁN"), B(2, "febrero", "20 DE FEBRERO DE 1943"), S(2, "dionisio", "DIONISIO PULIDO LO VIO NACER"), B(3, "treinta", "+30 METROS EN UN DÍA"),
   B(4, "dos", "CUBRIÓ 2 PUEBLOS", ), S(4, "todos", "TODOS SALIERON A TIEMPO", VERDE), B(5, "torre", "LA TORRE SIGUE EN PIE"), S(6, "apagó", "SE APAGÓ EN 1952"), B(6, "cuatrocientos", "424 METROS")], "LA MUJER DORMIDA",
  ["volcán", ("parícutin", 1), ("humo", 2), ("treinta", 3), ("lava", 4), ("torre", 5), ("apagó", 6)], "EN TIERRA DE VOLCÁN 🌋"),
 ("izta", "en.wikipedia.org/wiki/Iztaccihuatl: 5,230 m, third highest, white woman, sleeping woman, legend; eluniversal.com.mx: mujer dormida, cabeza, pecho y pies", [
  "[mysterious] Mira bien esta montaña. [pause] ¿Ves a una mujer dormida?",
  "[excited] Es el Iztaccíhuatl. En náhuatl quiere decir: mujer blanca.",
  "[curious] Sus picos tienen nombre de cuerpo: la Cabeza, el Pecho y los Pies.",
  "[amazed] Mide unos cinco mil doscientos metros. Es la tercera montaña más alta de México.",
  "[dramatic] Cuenta la leyenda que era una princesa. Le dijeron que su guerrero había muerto… y murió de tristeza.",
  "[warm] Pero él regresó, se arrodilló a su lado, y los dioses los volvieron montañas.",
  "[amazed] Él es el Popocatépetl, su vecino, que todavía echa humo."],
  "[warm] En Chiapas también vivimos junto a un volcán, el Tacaná. Ahí crece nuestro rambután.",
  "[curious] ¿Ya conocías la leyenda? Cuéntame en los comentarios.", "el volcán de fuego.",
  [B(0, "mujer", "¿VES A UNA MUJER?"), B(1, "iztaccíhuatl", "IZTACCÍHUATL"), S(1, "blanca", "“MUJER BLANCA”"), B(2, "cabeza", "CABEZA · PECHO · PIES"), B(3, "cinco", "UNOS 5,200 METROS"), S(3, "tercera", "LA 3.ª MÁS ALTA DE MÉXICO", VERDE),
   S(4, "leyenda", "LA LEYENDA"), B(4, "tristeza", "MURIÓ DE TRISTEZA"), B(5, "montañas", "LOS VOLVIERON MONTAÑAS"), B(6, "popocatépetl", "ÉL ES EL POPOCATÉPETL")], "EL VOLCÁN DE FUEGO",
  ["mujer", ("iztaccíhuatl", 1), ("cabeza", 2), ("cinco", 3), ("tristeza", 4), ("montañas", 5), ("humo", 6)], "JUNTO AL TACANÁ 🌋"),
 ("colima", "volcanodiscovery.com colima: active cone ~3,850 m, Nevado is the high point, 1913 eruption VEI 4; en.wikipedia.org Volcán de Colima: more than 40 eruptions since 1576, most of it lies in Jalisco", [
  "[mysterious] Este volcán ha hecho erupción más de cuarenta veces. [pause] Y le dicen el Volcán de Fuego.",
  "[excited] Es el volcán de Colima, uno de los más activos de México.",
  "[curious] Y aquí viene lo curioso: casi todo el volcán está en Jalisco.",
  "[amazed] Mide más de tres mil ochocientos metros.",
  "[warm] A su lado tiene un hermano mayor, ya dormido: el Nevado de Colima.",
  "[serious] En mil novecientos trece, una gran erupción le voló la cima.",
  "[mysterious] Con los años, la lava volvió a llenar el cráter, poco a poco."],
  "[warm] Los volcanes también regalan vida: en su tierra se da muy bien la fruta, como nuestro rambután.",
  "[curious] ¿Has visto un volcán de cerca? Cuéntame en los comentarios.", "el volcán de la falda azul.",
  [B(0, "cuarenta", "🌋 +40 ERUPCIONES"), S(0, "fuego", "EL VOLCÁN DE FUEGO", ROJO), B(1, "colima", "VOLCÁN DE COLIMA"), B(2, "jalisco", "¡ESTÁ EN JALISCO!"), B(3, "tres", "+3,800 METROS"), B(4, "hermano", "SU HERMANO MAYOR"), S(4, "nevado", "NEVADO DE COLIMA"),
   B(5, "mil", "ERUPCIÓN DE 1913"), S(5, "cima", "LE VOLÓ LA CIMA", ROJO), S(6, "lava", "LA LAVA LLENÓ EL CRÁTER")], "EL DE LA FALDA AZUL",
  ["erupción", ("colima", 1), ("jalisco", 2), ("tres", 3), ("hermano", 4), ("erupción", 5), ("lava", 6)], "FRUTA DE TIERRA FÉRTIL"),
 ("malinche", "en.wikipedia.org/wiki/Malinche_(volcano): 4,461 m, Matlalcueitl lady of the blue skirt, rain goddess, dormant ~3,100 years, name Malinche after the interpreter of Cortés", [
  "[curious] Este volcán tiene nombre de mujer. [pause] Y no uno: tiene dos.",
  "[excited] Hoy le decimos La Malinche. Está entre Tlaxcala y Puebla.",
  "[mysterious] Pero los tlaxcaltecas la llamaban Matlalcueye: la señora de la falda azul.",
  "[amazed] Era la diosa de la lluvia, y la montaña era su casa.",
  "[serious] Años después le pusieron Malinche, como a la mujer que fue intérprete de Hernán Cortés.",
  "[amazed] Mide más de cuatro mil cuatrocientos metros.",
  "[serious] Lleva unos tres mil cien años dormida."],
  "[warm] Aquí en el Soconusco también le debemos todo a la lluvia: con ella crece nuestro rambután.",
  "[curious] ¿Cuál de los dos nombres te gusta más? Cuéntame en los comentarios.", "el cráter donde practicaron para ir a la Luna.",
  [B(0, "dos", "UN VOLCÁN, 2 NOMBRES"), B(1, "malinche", "LA MALINCHE"), S(1, "tlaxcala", "TLAXCALA Y PUEBLA"), B(2, "matlalcueye", "MATLALCUEYE"), S(2, "falda", "LA DE LA FALDA AZUL", AZUL), B(3, "lluvia", "🌧️ DIOSA DE LA LLUVIA"), S(4, "intérprete", "LA INTÉRPRETE DE CORTÉS"),
   B(5, "cuatro", "+4,400 METROS"), S(6, "tres", "3,100 AÑOS DORMIDA")], "EL CRÁTER DE LOS ASTRONAUTAS",
  ["mujer", ("malinche", 1), ("matlalcueye", 2), ("lluvia", 3), ("cortés", 4), ("cuatro", 5), ("dormida", 6)], "GRACIAS A LA LLUVIA 🌧️"),
 ("pinacate", "en.wikipedia.org/wiki/El_Elegante_Crater: 1.5 km wide, ~250 m deep, 32,000 years, groundwater met magma; eol.jsc.nasa.gov Pinacates: early training site for Apollo astronauts in the 1960s", [
  "[mysterious] Este lugar se parece tanto a la Luna… que aquí practicaron los astronautas.",
  "[excited] Es El Pinacate, en el desierto de Sonora.",
  "[amazed] En los años sesenta, los astronautas del programa Apolo entrenaron en esta tierra.",
  "[curious] Este cráter se llama El Elegante, y mide un kilómetro y medio de ancho.",
  "[amazed] Tiene unos doscientos cincuenta metros de hondo.",
  "[serious] Se formó cuando el agua del subsuelo tocó el magma… y todo estalló en vapor.",
  "[warm] Eso pasó hace unos treinta y dos mil años."],
  "[warm] Allá casi no llueve. En cambio, en Tuxtla Chico, Chiapas, llueve muchísimo, y por eso se da el rambután.",
  "[curious] ¿Te imaginas caminar por ahí? Cuéntame en los comentarios.", "siete cráteres en un solo valle.",
  [B(0, "luna", "🌙 PARECE LA LUNA"), S(0, "astronautas", "👨‍🚀 AQUÍ PRACTICARON"), B(1, "pinacate", "EL PINACATE"), S(1, "sonora", "DESIERTO DE SONORA"), B(2, "apolo", "PROGRAMA APOLO"), B(3, "elegante", "CRÁTER EL ELEGANTE"), S(3, "kilómetro", "1.5 KM DE ANCHO"),
   B(4, "doscientos", "250 METROS DE HONDO"), B(5, "estalló", "💥 AGUA + MAGMA"), S(6, "treinta", "HACE 32,000 AÑOS")], "SIETE CRÁTERES JUNTOS",
  ["luna", ("pinacate", 1), ("apolo", 2), ("elegante", 3), ("hondo", 4), ("estalló", 5), ("treinta", 6)], "DONDE SÍ LLUEVE 🌧️"),
 ("luminarias", "en.wikipedia.org/wiki/Siete_Luminarias: seven maars near Valle de Santiago, Guanajuato, natural monument 1997, four held lakes dried by over-extraction; mexicodesconocido.com.mx: Rincón de Parangueo, tunnel", [
  "[mysterious] En este valle hay siete cráteres… muy cerca uno del otro.",
  "[excited] Son las Siete Luminarias, en Valle de Santiago, Guanajuato.",
  "[curious] Nacieron de explosiones: el magma tocó el agua del subsuelo.",
  "[amazed] Al cráter Rincón de Parangueo se entra a pie… por un túnel que cruza la montaña.",
  "[serious] Adentro había un lago. Se secó, porque se sacó demasiada agua del subsuelo.",
  "[mysterious] Hoy su fondo es blanco, casi como otro planeta.",
  "[warm] Desde mil novecientos noventa y siete, el lugar es monumento natural."],
  "[warm] Cuidar el agua es cuidar la tierra. En el Soconusco, la lluvia hace crecer nuestro rambután.",
  "[curious] ¿Qué volcán te gustó más? Cuéntame en los comentarios.", None,
  [B(0, "siete", "7 CRÁTERES EN UN VALLE"), B(1, "luminarias", "SIETE LUMINARIAS"), S(1, "guanajuato", "GUANAJUATO"), B(2, "explosiones", "💥 NACIERON DE EXPLOSIONES"), B(3, "túnel", "SE ENTRA POR UN TÚNEL"), S(3, "parangueo", "RINCÓN DE PARANGUEO"), B(4, "lago", "TENÍA UN LAGO"), S(4, "secó", "SE SECÓ", ROJO),
   B(5, "blanco", "SU FONDO ES BLANCO"), S(6, "monumento", "MONUMENTO NATURAL DESDE 1997", VERDE)], None,
  ["cráteres", ("luminarias", 1), ("explosiones", 2), ("túnel", 3), ("lago", 4), ("blanco", 5), ("monumento", 6)], "GRACIAS A LA LLUVIA 🌧️"),
]
CORTOS_V = [
 ("paricutin", "Un volcán de México nació en medio de una milpa. [pause] ¿Cómo se llama?", ("cómo", "🌋 ¿CÓMO SE LLAMA?"), "¡Parícutin! [amazed] Nació en Michoacán.", ("parícutin", "¡PARÍCUTIN!"), "Fue en mil novecientos cuarenta y tres.", ("mil", "NACIÓ EN 1943")),
 ("paricutin", "La lava de este volcán cubrió un pueblo entero. [pause] ¿Qué quedó de pie?", ("qué", "¿QUÉ QUEDÓ DE PIE?"), "¡La torre de la iglesia! [amazed] Sigue ahí, entre la lava.", ("torre", "¡LA TORRE!"), "Es el Parícutin, en Michoacán.", ("parícutin", "PARÍCUTIN, MICHOACÁN")),
 ("izta", "A esta montaña de México le dicen la Mujer Dormida. [pause] ¿Cómo se llama?", ("cómo", "¿CÓMO SE LLAMA?"), "¡Iztaccíhuatl! [amazed] Quiere decir mujer blanca.", ("iztaccíhuatl", "¡IZTACCÍHUATL!"), "Mide unos cinco mil doscientos metros.", ("cinco", "UNOS 5,200 METROS")),
 ("izta", "Según la leyenda, la princesa Iztaccíhuatl amaba a un guerrero. [pause] ¿En qué volcán se convirtió él?", ("qué", "¿EN QUÉ VOLCÁN?"), "¡En el Popocatépetl! [amazed] Es su vecino, y todavía echa humo.", ("popocatépetl", "¡POPOCATÉPETL!"), "Los dos están muy cerca de la Ciudad de México.", ("cerca", "CERCA DE LA CDMX")),
 ("colima", "El volcán de Colima tiene un secreto. [pause] ¿En qué estado está casi todo?", ("estado", "🤔 ¿EN QUÉ ESTADO?"), "¡En Jalisco! [amazed] Aunque se llame Colima.", ("jalisco", "¡EN JALISCO!"), "Es uno de los volcanes más activos de México.", ("activos", "DE LOS MÁS ACTIVOS")),
 ("colima", "Este volcán ha hecho erupción más de cuarenta veces. [pause] ¿Cómo le dicen?", ("cómo", "🌋 ¿CÓMO LE DICEN?"), "¡Volcán de Fuego! [amazed] Es el volcán de Colima.", ("fuego", "¡VOLCÁN DE FUEGO!"), "Mide más de tres mil ochocientos metros.", ("tres", "+3,800 METROS")),
 ("malinche", "Los tlaxcaltecas llamaban a este volcán la señora de la falda azul. [pause] ¿Cómo le decimos hoy?", ("cómo", "¿CÓMO SE LLAMA HOY?"), "¡La Malinche! [amazed] Está entre Tlaxcala y Puebla.", ("malinche", "¡LA MALINCHE!"), "Mide más de cuatro mil cuatrocientos metros.", ("cuatro", "+4,400 METROS")),
 ("malinche", "Este volcán era la casa de una diosa. [pause] ¿Era la diosa del maíz, o la de la lluvia?", ("maíz", "🌽 ¿MAÍZ O LLUVIA? 🌧️"), "¡De la lluvia! [amazed] Se llamaba Matlalcueye.", ("lluvia", "¡DE LA LLUVIA!"), "Hoy el volcán se llama La Malinche.", ("malinche", "LA MALINCHE")),
 ("pinacate", "Los astronautas del Apolo practicaron en un desierto de México. [pause] ¿En qué estado?", ("estado", "👨‍🚀 ¿EN QUÉ ESTADO?"), "¡En Sonora! [amazed] En El Pinacate.", ("sonora", "¡EN SONORA!"), "Este cráter mide un kilómetro y medio de ancho.", ("kilómetro", "1.5 KM DE ANCHO")),
 ("pinacate", "Este cráter gigante de Sonora tiene un nombre muy fino. [pause] ¿Cómo se llama?", ("cómo", "🎩 ¿CÓMO SE LLAMA?"), "¡El Elegante! [amazed] Está en El Pinacate.", ("elegante", "¡EL ELEGANTE!"), "Tiene unos doscientos cincuenta metros de hondo.", ("doscientos", "250 METROS DE HONDO")),
 ("luminarias", "En un valle de Guanajuato hay varios cráteres juntos. [pause] ¿Son tres, cinco o siete?", ("tres", "🤔 ¿3, 5 O 7?"), "¡Siete! [amazed] Les dicen las Siete Luminarias.", ("siete", "¡SIETE!"), "Están en Valle de Santiago.", ("valle", "VALLE DE SANTIAGO")),
 ("luminarias", "Para entrar a este cráter de Guanajuato no se sube. [pause] ¿Por dónde se entra?", ("dónde", "¿POR DÓNDE SE ENTRA?"), "¡Por un túnel! [amazed] Cruza la montaña de lado a lado.", ("túnel", "¡POR UN TÚNEL!"), "Se llama Rincón de Parangueo.", ("parangueo", "RINCÓN DE PARANGUEO")),
]
CAM = [(0, 1), (1, 1), (0, -1), (2, 1), (1, -1), (2, -1), (0, 1), None, (1, 1), (0, -1)]
eps, sfx = [], {}
def guarda(id_, fuentes, lineas): json.dump({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuentes, RELIEVE], "lineas": lineas}, open(f"src/guiones/{id_}.json", "w"), ensure_ascii=False, indent=2)
# lo que nombra la voz, línea por línea: teleférico (silla), agaves (tequila) y el Chepe (barrancas)
DET = {("silla", 4): (3, 1), ("silla", 5): (4, 1), ("tequila", 5): (3, 1), ("tequila", 6): (3, -1), ("barrancas", 5): (0, 1), ("barrancas", 8): (0, 1), ("orizaba", 4): (0, 1), ("popo", 5): (3, 1), ("nevado", 3): (3, 1), ("nevado", 4): (3, -1), ("nevado", 5): (3, 1), ("paricutin", 5): (3, 1), ("izta", 3): (0, 1), ("izta", 6): (2, 1), ("izta", 8): (2, -1), ("colima", 4): (2, 1), ("colima", 3): (1, -1)}
DETC = {60: {0: (3, 1), 2: (4, 1), 3: (3, -1)}, 65: {2: (3, 1)}, 68: {0: (0, 1), 2: (0, 1)}, 64: {2: (0, 1)}, 70: {0: (3, 1), 2: (3, -1)}, 72: {0: (3, 1), 2: (3, -1)}, 74: {0: (0, 1), 2: (2, 1), 3: (2, -1)}}
def con(k, c, det): return {**parada(k, det), "detalle": True} if det else parada(k, c)
def parada(k, c): return None if c is None else {"k": k, "toma": c[0], **({"giro": -1} if c[1] < 0 else {})}
def serie(pref, titulo, partes, cortos, ini):
    for n, (k, f, li, ram, preg, man, rot, rman, cues, rram) in enumerate(partes, 1):
        nueve = f"[warm] Esta es la parte {NUM[n]} de seis. Y mañana: {man}" if man else f"[warm] Esta es la parte seis, la última de {titulo}."
        guarda(f"{pref}{n}", f, [*li, ram, preg, nueve, LARGO])
        r = [*rot, B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), S(7, "crece" if n not in (4,) else "tuxtla", rram, VERDE), B(8, "comentarios", "CUÉNTAME 👇", fila=2), B(9, "parte", f"PARTE {n} DE 6")]
        if rman: r.append(S(9, "mañana", "MAÑANA: " + rman))
        eps.append({"orden": [19] * 7 + [18, 19, 19, 11], "tomas": [0, 1, 2, 3, 4, 5, 6, 9, 8, 9], "lugares": [con(k, c, DET.get((k, i))) for i, c in enumerate(CAM)], "rotulos": r})
        sfx[f"{pref}{n}"] = cues
    for n, (k, q, rq, a, ra, d, rd) in enumerate(cortos, ini):
        id_ = f"cortoTacana{n}"
        guarda(id_, next(p[1] for p in partes if p[0] == k), [f"[curious] {q} Tienes tres segundos.", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste? Cuéntame en los comentarios.", RAMB[n % 2], BREVE])
        cam = [(0, 1), (1, 1), (2, 1), (0, -1)] if n % 2 else [(1, 1), (2, 1), (0, 1), (1, -1)]
        eps.append({"orden": [19, 19, 19, 19, 18, 11], "tomas": [0, 1, 2, 3, 9], "lugares": [con(k, c, DETC.get(n, {}).get(i)) for i, c in enumerate(cam)], "rotulos": [
            B(0, *rq), {"l": 0, "w": "segundos", "texto": "⏱️ TIENES 3 SEGUNDOS", "fondo": ROJO, "fila": 3, "giro": 2},
            *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
            B(2, *ra), S(3, *rd, VERDE, 0), B(3, "comentarios", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
        sfx[id_] = ra[0]
serie("mexico", "México desde el cielo", PARTES, CORTOS, 59)
serie("volcan", "Volcanes de México", VOLCANES, CORTOS_V, 71)
json.dump(eps, open("src/guiones/mexico_episodios.json", "w"), ensure_ascii=False, indent=1)
json.dump(sfx, open("voz_local/mexico_sfx.json", "w"), ensure_ascii=False, indent=1)
print(len(eps), "episodios")
