"""Serie "Ciudades perdidas de México" (6 partes y cortos 157-168): guiones, escenas (src/guiones/ciudades_episodios.json) y palabras clave del sonido.
Uso: python3 voz_local/ciudades.py   (desde videos/). Escenas 3D: src/Ciudades.tsx (tomas 700-758)."""
import json, re
from pathlib import Path
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = "[excited] ¡Ixchel, Frutas del Soconusco! Rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! [warm] Venta desde abril. Teléfonos aquí en pantalla."
OLM = "worldhistory.org/article/672 (17 cabezas, 8 t en promedio, casi 3 m, más de 100 km, balsas y troncos, casco, 1871); livescience.com no-two-are-alike (pintadas de colores, gobernantes)"
TEO = "livescience.com/22545 (100,000 personas, nombre mexica, Sol 63 m, nadie sabe quién la hizo); en.wikipedia.org/wiki/Pyramid_of_Quetzalcoatl (2003, lluvia, túnel de 100 m, mercurio, pirita, robot Tlaloc II-TC)"
ALB = "en.wikipedia.org/wiki/Monte_Alban (500 a. C., cumbre nivelada, plaza 300x150 m, 400 m sobre el valle, más de 300 danzantes); nationalgeographic.com (Tumba 7, 1932, más de 500 objetos, más de 120 de oro)"
TUL = "en.wikipedia.org/wiki/Tula_(Mesoamerican_site) (4 atlantes, techo del templo, mariposa, átlatl, 60,000 personas, fuego hacia 1150, muro de serpientes)"
TAJ = "en.wikipedia.org/wiki/El_Tajín (365 nichos, Diego Ruiz 1785, tabaco, 20 canchas, voladores, más de 500 años bajo la selva)"
PAQ = "sciencenews.org macaws-bred-far-tropics (322 guacamayas, 56 jaulas, más de 500 km); en.wikipedia.org/wiki/Casas_Grandes (agua, drenaje, puertas en T, incendio 1340, UNESCO 1998)"
PARTES = [
 (OLM, [
  "[mysterious] Esta cabeza pesa como ocho toneladas… [pause] [breath] y la movieron sin ruedas y sin caballos.",
  "[amazed] La hicieron los olmecas, hace como tres mil años. ¡Y hay diecisiete!",
  "[curious] La piedra es de volcán, y algunas viajaron más de cien kilómetros. ¿Cómo le hicieron?",
  "[serious] Creen que usaron balsas enormes en los ríos, y troncos rodando por la tierra.",
  "[whispers] Mira bien las caras. Todas traen casco… y ninguna se parece a otra.",
  "[amazed] Quizá eran sus reyes. ¡Y estaban pintadas de colores!",
  "[serious] Después, quedaron enterradas durante siglos. La primera apareció en mil ochocientos setenta y uno.",
  "[laughs] Ocho toneladas de piedra, ¡uf! Nosotros te cargamos cinco, pero de puro rambután.",
  "[curious] ¿Tú cómo crees que las movieron? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte uno de seis. Y mañana: la ciudad que nadie sabe quién construyó."],
  [700, 701, 702, 703, 704, 705, 706, 31, 707, 710],
  [B(0, "toneladas", "¡8 TONELADAS!"), S(0, "ruedas", "SIN RUEDAS, SIN CABALLOS"), B(1, "olmecas", "LOS OLMECAS"), S(1, "diecisiete", "17 CABEZAS GIGANTES"), B(2, "cien", "MÁS DE 100 KILÓMETROS"), B(3, "troncos", "BALSAS Y TRONCOS"), B(4, "casco", "TODAS CON CASCO"), B(5, "colores", "¡ERAN DE COLORES!"), B(6, "enterradas", "ENTERRADAS"), S(6, "mil", "AÑO 1871"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "crees", "¿CÓMO LO HICIERON? 👇", fila=2), S(9, "mañana", "MAÑANA: ¿QUIÉN LA CONSTRUYÓ?")],
  ["cabeza", ("diecisiete", 1), ("piedra", 2), ("balsas", 3), ("casco", 4), ("pintadas", 5), ("apareció", 6)]),
 (TEO, [
  "[mysterious] Aquí vivieron cien mil personas… [pause] [breath] y nadie sabe quién construyó esta ciudad.",
  "[amazed] Es Teotihuacan. Su Pirámide del Sol mide más de sesenta metros, ¡como un edificio de veinte pisos!",
  "[curious] Cuando los mexicas la encontraron, ya estaba vacía. Pensaron que ahí nacieron los dioses.",
  "[serious] Y en dos mil tres, después de una lluvia muy fuerte, la tierra se abrió.",
  "[whispers] Abajo había un túnel. Metieron un robot… y las paredes brillaban como estrellas.",
  "[amazed] Al final encontraron charcos de mercurio. ¡Un metal que parece agua!",
  "[mysterious] Creen que eran los lagos del otro mundo, justo debajo de la pirámide de las serpientes.",
  "[laughs] Bajo la tierra también guardamos un secreto: las raíces de nuestro rambután.",
  "[curious] ¿Tú quién crees que la construyó? Dime en los comentarios.",
  "[mysterious] Esta es la parte dos de seis. Y mañana: la ciudad que le cortó la punta a un cerro."],
  [710, 711, 712, 713, 714, 715, 716, 24, 717, 720],
  [B(0, "nadie", "¿QUIÉN LA HIZO?"), S(0, "cien", "100,000 PERSONAS"), B(1, "sol", "PIRÁMIDE DEL SOL"), S(1, "teotihuacan", "📍 TEOTIHUACAN", VERDE), B(2, "vacía", "¡YA ESTABA VACÍA!"), B(3, "abrió", "LA TIERRA SE ABRIÓ"), S(3, "dos", "AÑO 2003"), B(4, "túnel", "UN TÚNEL SECRETO"), B(5, "mercurio", "¡MERCURIO!"), B(6, "lagos", "LAGOS DEL OTRO MUNDO"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "crees", "¿QUIÉN CREES? 👇", fila=2), S(9, "mañana", "MAÑANA: EL CERRO SIN PUNTA")],
  ["ciudad", ("pirámide", 1), ("vacía", 2), ("abrió", 3), ("robot", 4), ("mercurio", 5), ("serpientes", 6)]),
 (ALB, [
  "[mysterious] A este cerro le falta la punta… [pause] [breath] porque se la quitaron a mano.",
  "[amazed] Fueron los zapotecas, en Oaxaca, hace dos mil quinientos años. ¡Aplanaron la cumbre, piedra por piedra!",
  "[warm] Arriba hicieron Monte Albán: una plaza enorme, blanca, a cuatrocientos metros sobre el valle.",
  "[curious] Hay más de trescientas piedras con figuras raras. Les dicen los danzantes.",
  "[whispers] Pero no están bailando… [serious] Muchos creen que son prisioneros de guerra.",
  "[mysterious] En mil novecientos treinta y dos, el arqueólogo Alfonso Caso abrió una tumba. La número siete.",
  "[amazed] ¡Había más de quinientos tesoros! Oro, jade, turquesa… Uno de los más impresionantes de América.",
  "[laughs] Nuestro tesoro no es de oro, es rojo, y crece en los árboles: ¡el rambután!",
  "[curious] ¿Tú habrías entrado a esa tumba? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte tres de seis. Y mañana: los gigantes que cargaban un techo."],
  [720, 721, 722, 723, 724, 725, 726, 35, 727, 730],
  [B(0, "punta", "¿Y LA PUNTA?"), B(1, "zapotecas", "LOS ZAPOTECAS"), S(1, "dos", "HACE 2,500 AÑOS"), B(2, "monte", "MONTE ALBÁN"), S(2, "cuatrocientos", "400 METROS SOBRE EL VALLE"), B(3, "danzantes", "LOS DANZANTES"), B(4, "bailando", "¡NO BAILAN!"), B(5, "tumba", "LA TUMBA 7"), S(5, "mil", "AÑO 1932"), B(6, "quinientos", "¡500 TESOROS!"),
   B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "entrado", "¿TÚ ENTRABAS? 👇", fila=2), S(9, "mañana", "MAÑANA: LOS GIGANTES DE PIEDRA")],
  ["cerro", ("zapotecas", 1), ("plaza", 2), ("piedras", 3), ("prisioneros", 4), ("tumba", 5), ("tesoros", 6)]),
 (TUL, [
  "[mysterious] Estos gigantes tienen casi mil años… [pause] [breath] y su trabajo era cargar un techo.",
  "[curious] Son los atlantes de Tula, en Hidalgo. Miden más de cuatro metros.",
  "[amazed] Son guerreros toltecas. Mira su pecho: ¡traen una mariposa!",
  "[serious] En la mano llevan un átlatl, un lanzador de dardos más fuerte que el brazo.",
  "[warm] Allá arriba sostenían el templo. Abajo vivían unas sesenta mil personas.",
  "[whispers] Alrededor había un muro lleno de serpientes, para cuidar lo sagrado.",
  "[serious] Pero la ciudad ardió. Y los gigantes terminaron enterrados… [whispers] dentro de su propia pirámide.",
  "[laughs] Ellos cargaban un templo; tu tráiler se puede llevar nuestro rambután, ¡y por toneladas!",
  "[curious] ¿Ya los viste en persona? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cuatro de seis. Y mañana: la pirámide que cuenta los días."],
  [730, 731, 732, 733, 734, 735, 736, 26, 737, 740],
  [B(0, "gigantes", "GIGANTES DE PIEDRA"), B(1, "atlantes", "LOS ATLANTES DE TULA"), S(1, "cuatro", "MÁS DE 4 METROS"), B(2, "mariposa", "¡UNA MARIPOSA!"), B(3, "átlatl", "EL ÁTLATL"), B(4, "templo", "CARGABAN EL TEMPLO"), S(4, "sesenta", "60,000 PERSONAS"), B(5, "serpientes", "MURO DE SERPIENTES"), B(6, "ardió", "LA CIUDAD ARDIÓ"),
   B(7, "tráiler", "🚛 TRAE TU TRÁILER"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "viste", "¿YA LOS VISTE? 👇", fila=2), S(9, "mañana", "MAÑANA: LA PIRÁMIDE DE LOS DÍAS")],
  ["gigantes", ("atlantes", 1), ("mariposa", 2), ("dardos", 3), ("templo", 4), ("serpientes", 5), ("ardió", 6)]),
 (TAJ, [
  "[mysterious] Esta pirámide tiene ventanitas por todos lados. [pause] [breath] ¿Cuántas crees que son?",
  "[amazed] ¡Trescientas sesenta y cinco! Una por cada día del año.",
  "[curious] Es El Tajín, en Veracruz. Y la selva la escondió más de quinientos años.",
  "[laughs] En mil setecientos ochenta y cinco, Diego Ruiz andaba buscando tabaco escondido… ¡y encontró una pirámide!",
  "[amazed] Ahí les encantaba el juego de pelota: ¡han encontrado veinte canchas!",
  "[whispers] Desde un palo altísimo, los voladores todavía bajan girando, amarrados de los pies.",
  "[mysterious] Su nombre viene del trueno. Y cuando llueve fuerte… se entiende por qué.",
  "[warm] Una ventanita para cada día. Nosotros contamos los días para abril: ¡empieza la venta de rambután!",
  "[curious] ¿Tú te subirías a ese palo? Dime en los comentarios.",
  "[mysterious] Esta es la parte cinco de seis. Y mañana: guacamayas en medio del desierto."],
  [740, 741, 742, 743, 744, 745, 746, 37, 747, 750],
  [B(0, "ventanitas", "¿CUÁNTAS SON?"), B(1, "trescientas", "¡365!"), S(1, "día", "UNA POR CADA DÍA"), B(2, "tajín", "EL TAJÍN"), S(2, "veracruz", "📍 VERACRUZ", VERDE), B(3, "encontró", "¡LA ENCONTRÓ SIN QUERER!"), S(3, "mil", "AÑO 1785"), B(4, "veinte", "¡20 CANCHAS!"), B(5, "voladores", "LOS VOLADORES"), B(6, "trueno", "LA CIUDAD DEL TRUENO"),
   B(7, "rambután", "🔴 VENTA DESDE ABRIL"), B(8, "subirías", "¿TE SUBIRÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: GUACAMAYAS EN EL DESIERTO")],
  ["ventanitas", ("trescientas", 1), ("selva", 2), ("pirámide", 3), ("pelota", 4), ("girando", 5), ("trueno", 6)]),
 (PAQ, [
  "[mysterious] En medio del desierto de Chihuahua encontraron huesos de guacamaya… [pause] [breath] ¡de trescientas veintidós!",
  "[curious] ¿Qué hacían ahí? La selva más cercana está a más de quinientos kilómetros.",
  "[amazed] Vivían en Paquimé, una ciudad hecha de puro barro, ¡con casas de varios pisos!",
  "[warm] La gente les hizo jaulitas de adobe, y les daba de comer maíz. Querían sus plumas rojas.",
  "[amazed] Y eso no es todo: tenían canales que llevaban el agua, ¡y hasta drenaje!",
  "[curious] Sus puertas tenían forma de T. Nadie sabe bien por qué.",
  "[serious] Por ahí de mil cuatrocientos cincuenta, la dejaron sola. Y el viento se quedó con ella.",
  "[excited] Hoy algo rojo del sur puede llegar otra vez al norte: ¡trae tu tráiler, y llévate el rambután!",
  "[curious] ¿Hay alguien de Chihuahua por aquí? Saluda en los comentarios.",
  "[warm] Esta es la parte seis, la última de Ciudades perdidas. ¿Cuál te gustó más?"],
  [750, 751, 752, 753, 754, 755, 756, 35, 757, 717],
  [B(0, "guacamaya", "¿EN EL DESIERTO?"), S(0, "trescientas", "322 GUACAMAYAS"), B(1, "quinientos", "A MÁS DE 500 KM"), B(2, "paquimé", "PAQUIMÉ"), S(2, "barro", "UNA CIUDAD DE BARRO"), B(3, "plumas", "POR SUS PLUMAS ROJAS"), B(4, "agua", "¡AGUA Y DRENAJE!"), B(5, "puertas", "¿PUERTAS EN T?"), B(6, "sola", "LA CIUDAD SOLA"), S(6, "mil", "HACIA 1450"),
   B(7, "tráiler", "🚛 TRAE TU TRÁILER"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "chihuahua", "¿DE CHIHUAHUA? 👇", fila=2), S(9, "última", "¿CUÁL TE GUSTÓ MÁS?")],
  ["guacamaya", ("selva", 1), ("ciudad", 2), ("plumas", 3), ("agua", 4), ("puertas", 5), ("viento", 6)]),
]
CORTOS = [
 (OLM, "Los olmecas hicieron cabezas gigantes de piedra. [pause] ¿Cuántas han encontrado?", ("cabezas", "🤔 ¿CUÁNTAS HAY?"), "¡Diecisiete! [amazed] Y ninguna se parece a otra.", ("diecisiete", "¡17 CABEZAS!"), "Cada una pesa como ocho toneladas.", ("toneladas", "8 TONELADAS"), "Nosotros también vendemos por tonelada: rambután.", [708, 708, 701, 700, 31]),
 (OLM, "Hoy las cabezas olmecas son grises. [pause] ¿Cómo eran hace tres mil años?", ("grises", "🤔 ¿CÓMO ERAN?"), "¡Pintadas de colores! [amazed] Muy brillantes.", ("colores", "¡DE COLORES!"), "Quizá eran los retratos de sus reyes.", ("reyes", "¿SUS REYES?"), "Y si hablamos de color, mira este rojo: rambután.", [704, 704, 705, 707, 24]),
 (TEO, "¿Quién le puso el nombre a Teotihuacan? [pause] ¿Los que la construyeron, o los mexicas?", ("nombre", "🤔 ¿QUIÉN LO PUSO?"), "¡Los mexicas! [amazed] Cuando llegaron, ya estaba vacía.", ("mexicas", "¡LOS MEXICAS!"), "Su nombre de antes, nadie lo sabe.", ("nadie", "NADIE LO SABE"), "Pero este nombre sí apréndetelo: rambután.", [718, 718, 712, 710, 41]),
 (TEO, "Debajo de una pirámide de Teotihuacan había un metal que parece agua. [pause] ¿Cuál es?", ("metal", "🌑 ¿QUÉ METAL?"), "¡Mercurio! [amazed] Creen que eran lagos del otro mundo.", ("mercurio", "¡MERCURIO!"), "Lo encontraron en un túnel de cien metros.", ("túnel", "TÚNEL DE 100 METROS"), "Arriba de la tierra tenemos otra joya: el rambután.", [719, 719, 715, 714, 35]),
 (ALB, "Los zapotecas le quitaron algo a un cerro para hacer su ciudad. [pause] ¿Qué le quitaron?", ("cerro", "⛰️ ¿QUÉ LE QUITARON?"), "¡La punta! [amazed] La aplanaron a mano.", ("punta", "¡LA PUNTA!"), "Así nació Monte Albán, en Oaxaca.", ("monte", "MONTE ALBÁN"), "En Chiapas no quitamos cerros: ahí crece el rambután.", [728, 728, 721, 722, 37]),
 (ALB, "A estas figuras de piedra les dicen los danzantes. [pause] ¿De verdad están bailando?", ("danzantes", "🪨 ¿ESTÁN BAILANDO?"), "¡No! [amazed] Muchos creen que son prisioneros.", ("prisioneros", "¡SON PRISIONEROS!"), "Hay más de trescientos en Monte Albán.", ("trescientos", "MÁS DE 300"), "El que sí baila es el que prueba nuestro rambután.", [723, 723, 724, 729, 39]),
 (TUL, "Los gigantes de Tula traen un animal en el pecho. [pause] ¿Cuál es?", ("animal", "🤔 ¿QUÉ ANIMAL?"), "¡Una mariposa! [amazed] Era de los guerreros.", ("mariposa", "¡UNA MARIPOSA!"), "Los gigantes miden más de cuatro metros.", ("cuatro", "MÁS DE 4 METROS"), "Gigante también es la cosecha de nuestro rambután.", [739, 739, 732, 731, 23]),
 (TUL, "¿Para qué servían estos gigantes de piedra? [pause] ¿Para asustar, o para cargar algo?", ("gigantes", "🤔 ¿PARA QUÉ ERAN?"), "¡Cargaban el techo de un templo! [amazed] Los cuatro juntos.", ("techo", "¡CARGABAN UN TECHO!"), "Aparecieron enterrados, dentro de su propia pirámide.", ("enterrados", "ESTABAN ENTERRADOS"), "Tu tráiler también puede cargar mucho: rambután.", [737, 737, 734, 738, 26]),
 (TAJ, "Esta pirámide de Veracruz tiene un hueco por cada día del año. [pause] ¿Cómo se llama el lugar?", ("pirámide", "🤔 ¿CÓMO SE LLAMA?"), "¡El Tajín! [amazed] Tiene trescientos sesenta y cinco nichos.", ("tajín", "¡EL TAJÍN!"), "La selva la tapó más de quinientos años.", ("selva", "500 AÑOS ESCONDIDA"), "De la selva también sale el rambután.", [741, 741, 740, 743, 30]),
 (TAJ, "Un hombre encontró El Tajín sin querer. [pause] ¿Qué andaba buscando?", ("encontró", "🌿 ¿QUÉ BUSCABA?"), "¡Tabaco escondido! [amazed] Y se topó con una pirámide.", ("tabaco", "¡TABACO!"), "Fue Diego Ruiz, en mil setecientos ochenta y cinco.", ("diego", "DIEGO RUIZ, 1785"), "Si tú buscas buena fruta, ya la encontraste: rambután.", [748, 748, 743, 749, 21]),
 (PAQ, "En el desierto de Chihuahua criaban un ave de la selva. [pause] ¿Cuál era?", ("ave", "🏜️ ¿QUÉ AVE?"), "¡La guacamaya roja! [amazed] Encontraron más de trescientas.", ("guacamaya", "¡LA GUACAMAYA!"), "Querían sus plumas para los rituales.", ("plumas", "POR SUS PLUMAS"), "Otra cosa roja del sur que gusta en el norte: el rambután.", [756, 756, 750, 753, 31]),
 (PAQ, "En esta ciudad de barro, las puertas tenían forma de una letra. [pause] ¿Cuál?", ("puertas", "🚪 ¿QUÉ LETRA?"), "¡La letra T! [amazed] Es Paquimé, en Chihuahua.", ("letra", "¡LA T!"), "También tenían canales de agua y drenaje.", ("agua", "AGUA Y DRENAJE"), "T de tráiler: tráelo, y llévate el rambután.", [758, 758, 755, 754, 26]),
]
eps, sfx = [], {}
def guarda(id_, fuente, lineas): Path(f"src/guiones/{id_}.json").write_text(json.dumps({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuente], "lineas": lineas}, ensure_ascii=False, indent=2))
for n, (f, li, tomas, rot, cues) in enumerate(PARTES, 1):
    guarda(f"ciudad{n}", f, [*li, LARGO])
    eps.append({"orden": [18] * 10 + [11], "tomas": tomas, "rotulos": [*rot, B(9, "parte", f"PARTE {n} DE 6")]})
    sfx[f"ciudad{n}"] = cues
for n, (f, q, rq, a, ra, d, rd, ram, tomas) in enumerate(CORTOS, 157):
    id_ = f"cortoTacana{n}"
    guarda(id_, f, [f"[curious] {q}", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste?", f"[warm] {ram}", BREVE])
    eps.append({"orden": [18] * 5 + [11], "tomas": tomas, "rotulos": [
        B(0, *rq),
        *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
        B(2, *ra), S(3, *rd, VERDE, 0), B(3, "atinaste", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
    sfx[id_] = ra[0]
Path("src/guiones/ciudades_episodios.json").write_text(json.dumps(eps, ensure_ascii=False, indent=1))
Path("voz_local/ciudades_sfx.json").write_text(json.dumps(sfx, ensure_ascii=False, indent=1))
# cada palabra de un rótulo tiene que estar en su línea
for i, e in enumerate(eps):
    id_ = f"ciudad{i+1}" if i < 6 else f"cortoTacana{151+i}"
    L = json.loads(Path(f"src/guiones/{id_}.json").read_text())["lineas"]
    for r in e["rotulos"]:
        if r["w"] not in re.findall(r"\w+", L[r["l"]].lower()): print("FALTA", id_, r["l"], r["w"])
print(len(eps), "episodios")
