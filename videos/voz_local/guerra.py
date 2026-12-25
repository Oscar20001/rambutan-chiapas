"""Serie "Los guerreros de México" (6 partes y cortos 97-108): guiones, escenas (src/guiones/guerra_episodios.json) y palabras clave del sonido.
Uso: python3 voz_local/guerra.py   (desde videos/). Escenas 3D: src/Guerreros.tsx."""
import json
AM, CAFE, VERDE, ROJO, AZUL = "#ffd84d", "#3a2a20", "#133621", "#9b1c23", "#12405a"
B = lambda l, w, texto, **k: {"l": l, "w": w, "texto": texto, "big": True, "color": AM, **k}
S = lambda l, w, texto, fondo=CAFE, fila=2: {"l": l, "w": w, "texto": texto, "fondo": fondo, "fila": fila}
CIERRE = "[excited] ¡Ixchel, Frutas del Soconusco! Vendemos rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! "
LARGO = CIERRE + "[warm] Llámanos o mándanos WhatsApp al nueve, seis, dos… uno, siete, cero… siete, cinco, cinco, tres. Preséntate con tu nombre, tu negocio y tu ciudad. [warm] La temporada de venta empieza en abril: ¡contáctanos desde ya!"
BREVE = "[excited] ¡Ixchel, Frutas del Soconusco! Rambután por tonelada, desde cinco toneladas: ¡trae tu tráiler! [warm] Venta desde abril. Teléfonos aquí en pantalla."
AGUILA = "en.wikipedia.org/wiki/Eagle_warrior (four captives, helmet with open beak, training at 17, Malinalco carved in bedrock, 13 steps); worldhistory.org/Aztec_Warfare"
JAGUAR = "worldhistory.org/Aztec_Warfare (jaguar skins and fanged helmets; shouting, drums, conch trumpets, bone flutes); en.wikipedia.org/wiki/Eagle_warrior (palace, quetzal feathers)"
TLAHUI = "en.wikipedia.org/wiki/Tlahuicole (Durán and later chronicles: heavy club, refused freedom, eight rivals, fell to the ninth)"
PURE = "worldhistory.org/Tarascan_Civilization (1470s, never conquered, metal weapons, fortresses, five yacatas on a 440 m platform); en.wikipedia.org/wiki/Tarascan_State"
VENADO = "en.wikipedia.org/wiki/8_Deer (birth day name, 1063-1115, 94 cities in Codex Zouche-Nuttall, turquoise nose ornament, John Pohl on Four Wind)"
BONAM = "en.wikipedia.org/wiki/Bonampak (Room 2: 139 figures, greatest battle scene in Maya art, winners in jaguar costumes, losers with bird elements; 1946 Lacandon guides)"
CHIAPA = "en.wikipedia.org/wiki/Spanish_conquest_of_Chiapas (Chiapanecas resisted incorporation into the Aztec Empire)"
PARTES = [
 (AGUILA, [
  "[curious] ¿Cómo se ganaba este traje de águila? [pause] [breath] ¡Con cuatro prisioneros!",
  "[serious] Eran los guerreros águila, de los mejores del ejército mexica.",
  "[amazed] Su casco era una cabeza de águila con el pico abierto. ¡La cara salía por ahí!",
  "[excited] Llevaban un traje de plumas y un escudo redondo de muchos colores.",
  "[serious] A los diecisiete años empezaba el entrenamiento de verdad.",
  "[mysterious] En la batalla había una regla: era mejor atrapar al enemigo vivo.",
  "[amazed] Uno de sus templos todavía existe, en Malinalco. ¡Está tallado en la montaña!",
  "[warm] El águila manda en el cielo. Y en nuestra huerta, el que manda es el rambután.",
  "[curious] ¿Te pondrías ese casco? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte uno de seis. Y mañana: los guerreros jaguar."],
  [200, 207, 202, 208, 203, 201, 205, 35, 202, 210],
  [B(0, "traje", "¿CÓMO SE GANABA?"), S(0, "cuatro", "4 PRISIONEROS", ROJO), B(1, "guerreros", "GUERREROS ÁGUILA"), B(2, "casco", "CASCO DE ÁGUILA"), S(2, "pico", "CON EL PICO ABIERTO"), B(3, "plumas", "TRAJE DE PLUMAS"), B(4, "diecisiete", "DESDE LOS 17 AÑOS"),
   B(5, "vivo", "¡LO QUERÍAN VIVO!"), B(6, "malinalco", "TEMPLO DE MALINALCO"), S(6, "tallado", "TALLADO EN LA MONTAÑA"), B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "casco", "¿TE LO PONDRÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: LOS GUERREROS JAGUAR")],
  ["traje", ("guerreros", 1), ("casco", 2), ("plumas", 3), ("diecisiete", 4), ("vivo", 5), ("malinalco", 6)]),
 (JAGUAR, [
  "[mysterious] Un jaguar que camina en dos patas… [pause] [breath] ¡y viene armado!",
  "[serious] Es un guerrero jaguar, uno de los más temidos de los mexicas.",
  "[amazed] Vestía piel con manchas, y un casco con colmillos.",
  "[curious] Antes de pelear, el ejército gritaba, y tocaba tambores y caracoles.",
  "[excited] Su macana tenía filos de obsidiana, un vidrio de volcán.",
  "[warm] Los mejores podían comer en el palacio y usar plumas de quetzal.",
  "[mysterious] ¿Y por qué el jaguar? Porque es el felino más grande de América.",
  "[warm] Todavía vive en las selvas de Chiapas, la misma tierra de nuestro rambután.",
  "[curious] ¿Tú qué serías: águila o jaguar? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte dos de seis. Y mañana: el guerrero que rechazó su libertad."],
  [210, 214, 211, 212, 213, 215, 216, 52, 217, 220],
  [B(0, "jaguar", "UN JAGUAR EN DOS PATAS"), S(0, "armado", "¡Y ARMADO!", ROJO), B(1, "guerrero", "GUERRERO JAGUAR"), B(2, "manchas", "PIEL CON MANCHAS"), S(2, "colmillos", "CASCO CON COLMILLOS"), B(3, "tambores", "TAMBORES Y CARACOLES"), B(4, "obsidiana", "FILOS DE OBSIDIANA"),
   B(5, "palacio", "COMÍAN EN EL PALACIO"), S(5, "quetzal", "PLUMAS DE QUETZAL", VERDE), B(6, "felino", "EL FELINO MÁS GRANDE"), S(6, "américa", "DE TODA AMÉRICA"), B(7, "chiapas", "📍 CHIAPAS"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "águila", "¿ÁGUILA O JAGUAR? 👇", fila=2), S(9, "mañana", "MAÑANA: EL QUE DIJO QUE NO")],
  ["armado", ("guerrero", 1), ("manchas", 2), ("tambores", 3), ("obsidiana", 4), ("palacio", 5), ("felino", 6)]),
 (TLAHUI, [
  "[mysterious] A este guerrero le ofrecieron la libertad… [pause] [breath] ¡y dijo que no!",
  "[serious] Se llamaba Tlahuicole, y era el más famoso de Tlaxcala.",
  "[amazed] Cuentan que su arma pesaba tanto, que otros apenas podían levantarla.",
  "[mysterious] Los mexicas lo atraparon con una trampa, y lo llevaron con Moctezuma.",
  "[curious] Moctezuma lo admiraba. Le ofreció volver a su casa, o mandar su ejército.",
  "[serious] Él no quiso. Pidió una última pelea, amarrado a una piedra redonda.",
  "[excited] Venció a ocho guerreros famosos, uno por uno. [pause] El noveno lo derrotó.",
  "[warm] Hay gente que nunca se rinde, como la que cuida nuestra huerta de rambután.",
  "[curious] ¿Tú habrías aceptado la libertad? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte tres de seis. Y mañana: el pueblo que venció a los mexicas."],
  [220, 221, 222, 223, 223, 224, 225, 31, 226, 230],
  [B(0, "libertad", "LE OFRECIERON LA LIBERTAD"), S(0, "no", "¡Y DIJO QUE NO!", ROJO), B(1, "tlahuicole", "TLAHUICOLE"), S(1, "tlaxcala", "DE TLAXCALA"), B(2, "arma", "UN ARMA PESADÍSIMA"), B(3, "moctezuma", "ANTE MOCTEZUMA"), B(4, "ejército", "¿CASA O EJÉRCITO?"), B(5, "piedra", "ATADO A LA PIEDRA"), S(5, "última", "SU ÚLTIMA PELEA"),
   B(6, "ocho", "¡VENCIÓ A 8!"), S(6, "noveno", "EL 9.º LO DERROTÓ", ROJO), B(7, "rambután", "🔴 NUESTRO RAMBUTÁN"), B(8, "libertad", "¿TÚ QUÉ HARÍAS? 👇", fila=2), S(9, "mañana", "MAÑANA: LOS QUE NO PERDIERON")],
  ["libertad", ("tlahuicole", 1), ("arma", 2), ("moctezuma", 3), ("ejército", 4), ("piedra", 5), ("ocho", 6)]),
 (PURE, [
  "[mysterious] El imperio mexica quiso conquistarlos… [pause] [breath] ¡y no pudo!",
  "[excited] Eran los purépechas, de lo que hoy es Michoacán.",
  "[curious] Casi todos peleaban con piedra. Ellos también tenían armas de metal.",
  "[serious] Y cuidaban su frontera con fortalezas.",
  "[amazed] Hace más de quinientos años, los mexicas entraron a sus tierras. ¡Y salieron derrotados!",
  "[warm] Su capital estaba junto al lago de Pátzcuaro.",
  "[amazed] Ahí siguen sus pirámides, las yácatas: mitad rectas y mitad redondas.",
  "[warm] Michoacán tiene sus yácatas, y Chiapas tiene su tesoro rojo: el rambután.",
  "[curious] ¿Eres de Michoacán? ¡Salúdanos en los comentarios!",
  "[mysterious] Esta es la parte cuatro de seis. Y mañana: el rey que se llamaba Ocho Venado."],
  [233, 235, 232, 234, 233, 230, 231, 23, 230, 240],
  [B(0, "conquistarlos", "¡NO PUDIERON!"), B(1, "purépechas", "LOS PURÉPECHAS"), S(1, "michoacán", "📍 MICHOACÁN"), B(2, "metal", "ARMAS DE METAL"), B(3, "fortalezas", "FORTALEZAS"), B(4, "derrotados", "¡DERROTADOS!"), S(4, "quinientos", "HACE +500 AÑOS"), B(5, "lago", "LAGO DE PÁTZCUARO"), S(5, "capital", "TZINTZUNTZAN"),
   B(6, "yácatas", "LAS YÁCATAS"), S(6, "redondas", "RECTAS Y REDONDAS"), B(7, "chiapas", "📍 CHIAPAS"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "michoacán", "¿DE MICHOACÁN? 👇", fila=2), S(9, "mañana", "MAÑANA: OCHO VENADO")],
  ["conquistarlos", ("purépechas", 1), ("metal", 2), ("fortalezas", 3), ("derrotados", 4), ("lago", 5), ("yácatas", 6)]),
 (VENADO, [
  "[curious] Este rey se llamaba… [pause] [breath] ¡Ocho Venado!",
  "[amazed] Era el día de su nacimiento en el calendario. ¡Así ponían los nombres!",
  "[serious] Era mixteco, de lo que hoy es Oaxaca, y vivió hace más de novecientos años.",
  "[mysterious] También le decían Garra de Jaguar.",
  "[curious] Su historia está pintada en un libro de piel de venado.",
  "[amazed] Ese libro le cuenta noventa y cuatro ciudades conquistadas. ¡Noventa y cuatro!",
  "[excited] Y de premio le pusieron una joya de turquesa en la nariz.",
  "[warm] Él juntaba ciudades. Nosotros juntamos toneladas de rambután.",
  "[curious] ¿Qué animal te gustaría en tu nombre? Cuéntame en los comentarios.",
  "[mysterious] Esta es la parte cinco de seis. Y mañana: una batalla pintada en la selva de Chiapas."],
  [240, 241, 245, 240, 241, 242, 243, 37, 245, 250],
  [B(0, "ocho", "OCHO VENADO"), B(1, "nacimiento", "SU DÍA DE NACIMIENTO"), B(2, "mixteco", "REY MIXTECO"), S(2, "oaxaca", "📍 OAXACA"), B(3, "garra", "GARRA DE JAGUAR"), B(4, "libro", "UN LIBRO DE PIEL"), S(4, "venado", "DE VENADO"), B(5, "noventa", "94 CIUDADES"), B(6, "turquesa", "JOYA DE TURQUESA"), S(6, "nariz", "EN LA NARIZ"),
   B(7, "toneladas", "POR TONELADA"), S(7, "rambután", "🔴 NUESTRO RAMBUTÁN", VERDE), B(8, "animal", "¿QUÉ ANIMAL? 👇", fila=2), S(9, "mañana", "MAÑANA: LA BATALLA PINTADA")],
  ["ocho", ("nacimiento", 1), ("mixteco", 2), ("garra", 3), ("libro", 4), ("noventa", 5), ("turquesa", 6)]),
 (BONAM, [
  "[mysterious] En la selva de Chiapas hay un cuarto… [pause] [breath] con una batalla en las paredes.",
  "[amazed] Es Bonampak, y es la batalla más impresionante de todo el arte maya.",
  "[excited] En ese cuarto hay ciento treinta y nueve personas pintadas.",
  "[serious] Los que ganan llevan trajes de jaguar. Los que pierden, adornos de pájaro.",
  "[amazed] Y los colores tienen más de mil doscientos años.",
  "[curious] En otro cuarto pintaron una fiesta, con baile y con música.",
  "[warm] En mil novecientos cuarenta y seis, los mayas lacandones guiaron hasta ahí a los primeros visitantes.",
  "[warm] Chiapas guarda colores increíbles. Y el más rojo es el de nuestro rambután.",
  "[curious] ¿Ya conoces Bonampak? Cuéntame en los comentarios.",
  "[warm] Esta es la parte seis, la última de Los guerreros de México. ¿Qué historia quieres ver ahora?"],
  [250, 251, 251, 252, 254, 253, 255, 30, 250, 217],
  [B(0, "batalla", "UNA BATALLA PINTADA"), S(0, "chiapas", "📍 CHIAPAS", VERDE), B(1, "bonampak", "BONAMPAK"), B(2, "ciento", "139 PERSONAS"), B(3, "ganan", "GANAN: JAGUAR"), S(3, "pierden", "PIERDEN: PÁJARO", ROJO), B(4, "colores", "+1,200 AÑOS"), B(5, "fiesta", "UNA FIESTA"), S(5, "música", "CON BAILE Y MÚSICA"), B(6, "lacandones", "LOS GUIARON LACANDONES"), S(6, "mil", "AÑO 1946"),
   B(7, "colores", "🔴 NUESTRO RAMBUTÁN"), B(8, "conoces", "¿YA LO CONOCES? 👇", fila=2), B(9, "historia", "¿QUÉ SIGUE? 👇", fila=2)],
  ["batalla", ("bonampak", 1), ("ciento", 2), ("ganan", 3), ("colores", 4), ("fiesta", 5), ("lacandones", 6)]),
]
# fuente, pregunta, rótulo, respuesta, rótulo, dato, rótulo, línea del rambután, tomas
CORTOS = [
 (AGUILA, "Para ganarte este traje tenías que atrapar enemigos. [pause] ¿Cuántos?", ("enemigos", "🦅 ¿CUÁNTOS?"), "¡Cuatro! [amazed] Y los querían vivos.", ("cuatro", "¡CUATRO!"), "Era el traje de los guerreros águila, los mexicas.", ("águila", "GUERRERO ÁGUILA"), "Para comprar rambután no hay que pelear: solo mándanos mensaje.", [200, 202, 201, 207, 41]),
 (AGUILA, "Este templo de guerreros no tiene bloques. [pause] ¿Cómo lo hicieron?", ("templo", "🤔 ¿CÓMO LO HICIERON?"), "¡Lo tallaron en la montaña! [amazed] Es pura roca.", ("tallaron", "¡TALLADO EN LA MONTAÑA!"), "Está en Malinalco, en el Estado de México.", ("malinalco", "📍 MALINALCO"), "Y de la tierra de Chiapas sale nuestro rambután.", [205, 206, 206, 205, 35]),
 (JAGUAR, "Los guerreros mexicas se vestían como el felino más grande de América. [pause] ¿Cuál es?", ("felino", "🐾 ¿CUÁL ES?"), "¡El jaguar! [amazed] Su casco tenía colmillos.", ("jaguar", "¡EL JAGUAR!"), "Todavía vive en las selvas de Chiapas.", ("chiapas", "VIVE EN CHIAPAS"), "Aquí también crece otro tesoro: el rambután.", [214, 214, 211, 210, 28]),
 (JAGUAR, "Antes de una batalla, los mexicas hacían muchísimo ruido. [pause] ¿Con qué?", ("ruido", "🔊 ¿CON QUÉ?"), "¡Con tambores y caracoles! [amazed] Y también gritaban.", ("tambores", "¡TAMBORES Y CARACOLES!"), "Querían asustar al enemigo antes de pelear.", ("asustar", "PARA ASUSTAR"), "Nosotros hacemos ruido por algo mejor: ¡el rambután!", [217, 217, 212, 218, 22]),
 (TLAHUI, "Amarrado a una piedra, este guerrero peleó contra varios rivales. [pause] ¿A cuántos venció?", ("rivales", "⚔️ ¿A CUÁNTOS VENCIÓ?"), "¡A ocho! [amazed] Uno por uno.", ("ocho", "¡A OCHO!"), "Se llamaba Tlahuicole, y era de Tlaxcala.", ("tlahuicole", "TLAHUICOLE"), "Nuestra huerta también es de campeones: ¡puro rambután!", [224, 224, 225, 221, 24]),
 (TLAHUI, "Moctezuma le ofreció la libertad a este guerrero. [pause] ¿Qué le contestó?", ("libertad", "¿QUÉ CONTESTÓ?"), "¡Que no! [amazed] Prefirió una última pelea.", ("no", "¡QUE NO!"), "Era Tlahuicole, el guerrero más famoso de Tlaxcala.", ("tlahuicole", "TLAHUICOLE"), "Pero a un rambután bien fresco, nadie le dice que no.", [223, 223, 220, 221, 21]),
 (PURE, "Los mexicas nunca pudieron conquistar a este pueblo. [pause] ¿Cuál era?", ("conquistar", "🛡️ ¿QUÉ PUEBLO ERA?"), "¡Los purépechas! [amazed] De Michoacán.", ("purépechas", "¡LOS PURÉPECHAS!"), "Tenían fortalezas y armas de metal.", ("metal", "ARMAS DE METAL"), "Y Chiapas también conquista, pero con rambután.", [233, 233, 235, 232, 39]),
 (PURE, "Estas pirámides son mitad rectas y mitad redondas. [pause] ¿Cómo se llaman?", ("pirámides", "¿CÓMO SE LLAMAN?"), "¡Yácatas! [amazed] Las hicieron los purépechas.", ("yácatas", "¡YÁCATAS!"), "Están junto al lago de Pátzcuaro, en Michoacán.", ("lago", "📍 LAGO DE PÁTZCUARO"), "¿Y redondo por todos lados? ¡Nuestro rambután!", [230, 231, 231, 230, 30]),
 (VENADO, "Un rey de México se llamaba Ocho Venado. [pause] ¿Por qué?", ("venado", "🦌 ¿POR QUÉ?"), "¡Por el día en que nació! [amazed] Así era su calendario.", ("día", "¡POR SU DÍA!"), "Era mixteco, de lo que hoy es Oaxaca.", ("mixteco", "REY MIXTECO"), "Nuestro rambután también tiene fecha: la venta empieza en abril.", [240, 245, 241, 240, 37]),
 (VENADO, "Este rey mixteco conquistó muchísimas ciudades. [pause] ¿Fueron cuarenta y nueve, o noventa y cuatro?", ("ciudades", "¿49 O 94?"), "¡Noventa y cuatro! [amazed] Así lo cuenta un libro antiguo.", ("noventa", "¡94 CIUDADES!"), "Se llamaba Ocho Venado, Garra de Jaguar.", ("venado", "OCHO VENADO"), "Nosotros queremos llegar a todas las ciudades de México con rambután.", [240, 240, 242, 245, 41]),
 (BONAM, "En esta batalla pintada, los que ganan van vestidos de animal. [pause] ¿De cuál?", ("batalla", "🎨 ¿DE QUÉ ANIMAL?"), "¡De jaguar! [amazed] Los que pierden llevan adornos de pájaro.", ("jaguar", "¡DE JAGUAR!"), "Está en Bonampak, en la selva de Chiapas.", ("bonampak", "📍 BONAMPAK"), "Chiapas pinta de rojo, y nuestro rambután también.", [250, 255, 252, 250, 23]),
 (CHIAPA, "Este pueblo de Chiapas nunca aceptó al imperio mexica. [pause] ¿Cuál era?", ("pueblo", "🛡️ ¿QUÉ PUEBLO ERA?"), "¡Los chiapanecas! [amazed] Vivían junto al río Grijalva.", ("chiapanecas", "¡LOS CHIAPANECAS!"), "Tenían fama de ser muy buenos guerreros.", ("fama", "MUY BUENOS GUERREROS"), "Y hoy, de Chiapas sale nuestro rambután.", [260, 260, 261, 260, 28]),
]
eps, sfx = [], {}
def guarda(id_, fuente, lineas): json.dump({"id": id_, "voz": "", "modelo": "chatterbox", "fuentes": [fuente], "lineas": lineas}, open(f"src/guiones/{id_}.json", "w"), ensure_ascii=False, indent=2)
for n, (f, li, tomas, rot, cues) in enumerate(PARTES, 1):
    guarda(f"guerra{n}", f, [*li, LARGO])
    eps.append({"orden": [18] * 10 + [11], "tomas": tomas, "rotulos": [*rot, B(9, "parte", f"PARTE {n} DE 6")]})
    sfx[f"guerra{n}"] = cues
for n, (f, q, rq, a, ra, d, rd, ram, tomas) in enumerate(CORTOS, 97):
    id_ = f"cortoTacana{n}"
    guarda(id_, f, [f"[curious] {q}", "[whispers] Tres… dos… uno…", f"[excited] {a}", f"[warm] {d} ¿Le atinaste?", f"[warm] {ram}", BREVE])
    eps.append({"orden": [18] * 5 + [11], "tomas": tomas, "rotulos": [
        B(0, *rq),
        *[{"l": 1, "w": w, "texto": x, "big": True, "color": c, "fila": 2, "gigante": True} for w, x, c in (("tres", "3", "#fff"), ("dos", "2", "#fff"), ("uno", "1", "#ffb070"))],
        B(2, *ra), S(3, *rd, VERDE, 0), B(3, "atinaste", "¿LE ATINASTE? 👇", fila=2), B(4, "rambután", "🔴 NUESTRO RAMBUTÁN")]})
    sfx[id_] = ra[0]
json.dump(eps, open("src/guiones/guerra_episodios.json", "w"), ensure_ascii=False, indent=1)
json.dump(sfx, open("voz_local/guerra_sfx.json", "w"), ensure_ascii=False, indent=1)
# cada palabra de un rótulo tiene que estar en su línea
import re
for i, e in enumerate(eps):
    id_ = f"guerra{i+1}" if i < 6 else f"cortoTacana{91+i}"
    L = json.load(open(f"src/guiones/{id_}.json"))["lineas"]
    for r in e["rotulos"]:
        if r["w"] not in re.findall(r"\w+", L[r["l"]].lower()): print("FALTA", id_, r["l"], r["w"])
print(len(eps), "episodios")
