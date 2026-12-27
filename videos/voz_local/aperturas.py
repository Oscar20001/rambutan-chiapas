#!/usr/bin/env python3
"""Aperturas: cada video largo empieza contando su final y luego vuelve al principio.

Por cada video escribe public/apertura/<id>.json (escena y rótulos) y src/guiones/ab_<id>.json (voz).
(id, índice en EPISODIOS, línea del video cuya escena se muestra, frase del final, frase de regreso, rótulo grande, palabra, rótulo chico, palabra)
"""
import json, os

A = "[curious] Pero volvamos al principio."
B = "[mysterious] Volvamos al principio."
C = "[curious] ¿Cómo pasó? Volvamos al principio."
D = "[warm] Pero antes, volvamos al principio."
LISTA = [
    ("cielo2", 75, 4, "[amazed] Esta historia termina con fósiles del mar… [pause] ¡metidos dentro de una montaña!", A, "🐚 FÓSILES DEL MAR", "fósiles", "DENTRO DE UNA MONTAÑA", "montaña"),
    ("rambutan4", 40, 5, "[excited] Al final, este gigante verde… [pause] ¡se llena de racimos rojos!", B, "🔴 RACIMOS ROJOS", "racimos", None, None),
    ("cielo3", 76, 6, "[amazed] Al final, este río vuelve a la vida… [pause] ¡después de quedarse casi sin agua!", C, "💧 ¡EL AGUA VOLVIÓ!", "vida", "CASI SE QUEDA SECO", "casi"),
    ("rambutan5", 41, 6, "[excited] Esta fruta termina viajando hasta Estados Unidos… [pause] ¡y todo empezó en el Soconusco!", A, "HASTA ESTADOS UNIDOS", "estados", "EMPEZÓ EN EL SOCONUSCO", "soconusco"),
    ("cielo4", 83, 6, "[sad] Al final, estos lagos de colores… [pause] [amazed] ¡están perdiendo su color!", D, "PIERDEN SU COLOR", "perdiendo", None, None),
    ("rambutan6", 48, 6, "[excited] Esta fruta puede terminar convertida… [pause] ¡en mermelada con clavo!", B, "🍯 ¡MERMELADA!", "mermelada", "DE RAMBUTÁN, CON CLAVO", "clavo"),
    ("cielo5", 84, 6, "[mysterious] Esta ciudad terminó abandonada… [pause] [amazed] ¡y se la tragó la selva!", C, "ABANDONADA", "abandonada", "LA CUBRIÓ LA SELVA", "selva"),
    ("rambutan7", 49, 6, "[excited] Todo termina con un tráiler… [pause] ¡cargado de rambután por toneladas!", A, "🚛 POR TONELADAS", "toneladas", None, None),
    ("cielo6", 85, 5, "[amazed] Al final aparece el rostro de un rey… [pause] ¡cubierto de jade!", C, "EL ROSTRO DE UN REY", "rostro", "CUBIERTO DE JADE", "jade"),
    ("rambutan8", 50, 6, "[surprised] Al final, el rambután resulta ser pariente… [pause] ¡del árbol de la miel de maple!", B, "🍁 ¿PARIENTE DEL MAPLE?", "maple", None, None),
    ("cielo7", 86, 3, "[mysterious] Este gigante parecía dormido… [pause] [amazed] ¡y terminó despertando!", C, "🌋 ¡DESPERTÓ!", "despertando", None, None),
    ("rambutan9", 51, 5, "[excited] Al final, Chiapas podría sembrar rambután… [pause] ¡en casi un millón de hectáreas!", D, "CASI 1 MILLÓN", "millón", "DE HECTÁREAS APTAS", "hectáreas"),
    ("rambutan10", 58, 6, "[warm] Al final, esta fruta tan exigente… [pause] [excited] ¡encontró su lugar perfecto!", A, "SU LUGAR PERFECTO", "lugar", None, None),
    ("rambutan11", 61, 5, "[excited] Así termina todo: tú, en la huerta… [pause] ¡probando la fruta antes de cargar!", B, "TÚ, EN LA HUERTA", "huerta", "PRUEBAS ANTES DE CARGAR", "probando"),
    ("rambutan12", 64, 6, "[amazed] Al final, la cosecha creció… [pause] ¡al doble!", C, "🐝 ¡AL DOBLE!", "doble", None, None),
    ("rambutan13", 65, 4, "[amazed] La cáscara de esta fruta terminó pintando seda… [pause] ¡de color negro!", D, "¡TELAS DE SEDA!", "seda", "TEÑIDAS DE NEGRO", "negro"),
    ("rambutan14", 70, 5, "[mysterious] Al final, el mejor árbol no nace de una semilla… [pause] [excited] ¡nace de un injerto!", A, "🌱 ¡UN INJERTO!", "injerto", None, None),
    ("rambutan15", 71, 5, "[amazed] Al final, un solo árbol puede darte… [pause] ¡cuatrocientos kilos de fruta!", D, "400 KILOS", "cuatrocientos", "UN SOLO ÁRBOL", "fruta"),
    ("mexico1", 95, 5, "[serious] Todo terminó en un accidente… [pause] [mysterious] y la estación se quedó sola, allá arriba.", C, "LA ESTACIÓN ABANDONADA", "estación", "TODO TERMINÓ EN ACCIDENTE", "accidente"),
    ("mexico2", 96, 5, "[serious] Hoy lo vigilan de día y de noche… [pause] [amazed] ¡porque el gigante despertó!", C, "🌋 ¡DESPERTÓ!", "despertó", "VIGILADO DÍA Y NOCHE", "vigilan"),
    ("mexico3", 97, 5, "[mysterious] Lleva dormido desde mil ochocientos cuarenta y seis… [pause] [amazed] ¡pero es un volcán!", A, "DORMIDO DESDE 1846", "dormido", None, None),
    ("mexico4", 98, 6, "[amazed] Al final, un volcán dormido… [pause] ¡nos regaló un Patrimonio Mundial!", C, "PATRIMONIO MUNDIAL", "patrimonio", None, None),
    ("mexico5", 99, 6, "[amazed] Este viaje termina aquí… [pause] ¡asomados al abismo!", B, "¡AL ABISMO!", "abismo", None, None),
    ("mexico6", 100, 4, "[amazed] Los buzos bajaron… [pause] ¡y encontraron trece cetros de madera!", D, "13 CETROS DE MADERA", "cetros", "LOS HALLARON LOS BUZOS", "buzos"),
    ("volcan1", 113, 5, "[mysterious] De todo un pueblo… [pause] [amazed] ¡quedó en pie la torre de su iglesia!", C, "SOLO QUEDÓ LA TORRE", "torre", "TODO UN PUEBLO", "pueblo"),
    ("volcan2", 114, 5, "[warm] Al final, los dioses los convirtieron… [pause] [amazed] ¡en montañas!", C, "¡EN MONTAÑAS!", "montañas", "LOS DIOSES LOS CONVIRTIERON", "dioses"),
    ("volcan3", 115, 5, "[amazed] Una explosión tan fuerte… [pause] ¡que le voló la cima!", C, "¡LE VOLÓ LA CIMA!", "cima", None, None),
    ("volcan4", 116, 3, "[amazed] Al final, esta montaña era la casa… [pause] ¡de una diosa!", A, "LA CASA DE UNA DIOSA", "diosa", None, None),
    ("volcan5", 117, 5, "[excited] El agua tocó el magma… [pause] [amazed] ¡y todo estalló!", C, "💥 ¡TODO ESTALLÓ!", "estalló", "EL AGUA TOCÓ EL MAGMA", "magma"),
    ("volcan6", 118, 5, "[mysterious] Aquí había un lago entero… [pause] [amazed] ¡y hoy parece otro planeta!", C, "PARECE OTRO PLANETA", "planeta", "AQUÍ HABÍA UN LAGO", "lago"),
    ("maya1", 131, 5, "[excited] La pelota cruza el aro de piedra… [pause] ¡y se acaba el juego!", A, "¡CRUZÓ EL ARO!", "aro", None, None),
    ("maya2", 132, 6, "[excited] Al final, todo un ejército salió huyendo… [pause] ¡cuesta abajo!", C, "¡TODOS HUYERON!", "huyendo", None, None),
    ("maya3", 133, 5, "[amazed] Más de mil años después… [pause] ¡las piedras siguen pegadas a sus dientes!", D, "¡SIGUEN PEGADAS!", "pegadas", "MÁS DE MIL AÑOS DESPUÉS", "mil"),
    ("maya4", 134, 6, "[mysterious] Al final, las ofrendas quedaban pintadas de azul… [pause] para el dios de la lluvia.", A, "OFRENDAS DE AZUL", "azul", "PARA EL DIOS DE LA LLUVIA", "lluvia"),
    ("maya5", 135, 6, "[amazed] Al final, con tres dibujos escribieron una fecha… [pause] ¡que sigue en la piedra dos mil años después!", A, "UNA FECHA EN PIEDRA", "fecha", "", ""),
    ("maya6", 136, 6, "[mysterious] Al final, una serpiente de luz… [pause] [amazed] ¡baja por la pirámide!", C, "SERPIENTE DE LUZ", "serpiente", None, None),
    ("guerra1", 151, 6, "[amazed] Al final, su templo sigue ahí… [pause] ¡tallado en la montaña!", A, "TALLADO EN LA MONTAÑA", "tallado", None, None),
    ("guerra2", 152, 5, "[warm] El guerrero más temido terminaba… [pause] [amazed] ¡comiendo en el palacio!", C, "¡EN EL PALACIO!", "palacio", None, None),
    ("guerra3", 153, 6, "[excited] Venció a ocho, uno por uno… [pause] [serious] pero el último rival lo derrotó.", C, "EL ÚLTIMO LO DERROTÓ", "último", "VENCIÓ A OCHO", "ocho"),
    ("guerra4", 154, 4, "[amazed] El ejército más temido de México… [pause] ¡salió derrotado!", C, "¡DERROTADO!", "derrotado", None, None),
    ("guerra5", 155, 6, "[excited] Al final, el premio fue una joya… [pause] [amazed] ¡en la nariz!", C, "¡EN LA NARIZ!", "nariz", "UNA JOYA DE PREMIO", "joya"),
    ("guerra6", 156, 6, "[mysterious] Alguien los guió por la selva… [pause] [amazed] ¡y apareció el secreto!", C, "APARECIÓ EL SECRETO", "secreto", None, None),
    ("leyenda1", 169, 5, "[mysterious] Despiertas perdido… [pause] [amazed] ¡muy lejos de tu casa!", C, "¡PERDIDO!", "perdido", "MUY LEJOS DE TU CASA", "lejos"),
    ("leyenda2", 170, 5, "[amazed] Todos los que la siguieron… [pause] ¡se perdieron en el monte!", C, "¡SE PERDIERON!", "perdieron", None, None),
    ("leyenda3", 171, 5, "[mysterious] La carreta se detiene… [pause] [whispers] justo en una casa.", A, "SE DETIENE EN UNA CASA", "detiene", None, None),
    ("leyenda4", 172, 6, "[mysterious] Dieron las doce… [pause] [amazed] ¡y se quedó encerrado un año!", C, "¡UN AÑO ENCERRADO!", "encerrado", None, None),
    ("leyenda5", 173, 5, "[warm] Al final, el perro te deja en la puerta de tu casa… [pause] [mysterious] si te tocó el bueno.", A, "SI TE TOCÓ EL BUENO…", "bueno", None, None),
    ("leyenda6", 174, 5, "[amazed] Murió la mujer más criticada… [pause] ¡y en su tumba nacieron flores!", C, "¡NACIERON FLORES!", "flores", "EN SU TUMBA", "tumba"),
    ("pirata1", 187, 6, "[mysterious] De todo el pueblo… [pause] solo quedó de pie una cruz.", C, "SOLO QUEDÓ UNA CRUZ", "cruz", None, None),
    ("pirata2", 188, 6, "[serious] El galeón cargado de tesoros… [pause] [amazed] ¡terminó en llamas!", C, "🔥 ¡EN LLAMAS!", "llamas", None, None),
    ("pirata3", 189, 6, "[serious] Al final se llevaron la plata… [pause] [amazed] ¡y catorce barcos!", C, "¡Y 14 BARCOS!", "catorce", None, None),
    ("pirata4", 190, 6, "[amazed] Al final, los piratas terminaron peleando… [pause] ¡entre ellos!", C, "⚔️ ¡ENTRE ELLOS!", "entre", None, None),
    ("pirata5", 191, 6, "[warm] Al final, la ciudad ganó… [pause] [amazed] ¡y su muralla sigue de pie!", A, "¡SIGUE DE PIE!", "muralla", None, None),
    ("pirata6", 192, 5, "[amazed] El tesoro de los piratas… [pause] ¡terminó en un microscopio!", C, "🔬 ¡EN UN MICROSCOPIO!", "microscopio", None, None),
    ("fruta1", 205, 6, "[amazed] Al final, los gigantes desaparecieron… [pause] ¡y el aguacate creció!", C, "🥑 ¡EL FRUTO CRECIÓ!", "creció", None, None),
    ("fruta2", 206, 5, "[amazed] Este mango de Chiapas terminó en Estados Unidos… [pause] ¡con otro nombre!", C, "¡CON OTRO NOMBRE!", "nombre", "EN ESTADOS UNIDOS", "estados"),
    ("fruta3", 207, 5, "[amazed] El misterio que nadie podía resolver… [pause] ¡lo resolvió un niño!", C, "¡LO RESOLVIÓ UN NIÑO!", "niño", None, None),
    ("fruta4", 208, 6, "[amazed] Al final, todos los plátanos que comes… [pause] ¡son clones!", C, "🍌 ¡SON CLONES!", "clones", None, None),
    ("fruta5", 209, 6, "[excited] Quiso hacer hule y le salió mal… [pause] [amazed] ¡y así nació el chicle!", A, "¡NACIÓ EL CHICLE!", "chicle", None, None),
    ("fruta6", 210, 5, "[amazed] Un rey de Inglaterra terminó posando… [pause] ¡con una piña!", C, "👑 ¡CON UNA PIÑA!", "piña", None, None),
    ("chiapas1", 223, 6, "[amazed] Al final, hasta escribieron un diccionario… [pause] ¡de español y japonés!", C, "ESPAÑOL Y JAPONÉS", "japonés", None, None),
    ("chiapas2", 224, 5, "[amazed] Terminaron sacando de Chiapas… [pause] ¡once millones de kilos de café!", C, "11 MILLONES DE KILOS", "millones", "DE CAFÉ", "café"),
    ("chiapas3", 225, 5, "[serious] Al final, llegaron las tropas… [pause] [mysterious] y se acabó la tierra de nadie.", A, "LLEGARON LAS TROPAS", "tropas", None, None),
    ("chiapas4", 226, 6, "[warm] Al final, este instrumento de madera… [pause] [amazed] ¡tocaba hasta un vals!", C, "¡HASTA UN VALS!", "vals", None, None),
    ("chiapas5", 227, 4, "[amazed] Adentro apareció… [pause] ¡una lagartija completa!", C, "¡UNA LAGARTIJA!", "lagartija", None, None),
    ("chiapas6", 228, 5, "[sad] Llegó el huracán, se llevó los puentes… [pause] [serious] y el tren se apagó.", A, "EL TREN SE APAGÓ", "tren", "EL HURACÁN STAN", "huracán"),
    ("ciudad1", 241, 6, "[mysterious] Terminaron enterradas durante siglos… [pause] [amazed] ¡y un día apareció la primera!", A, "¡APARECIÓ LA PRIMERA!", "primera", "ENTERRADAS POR SIGLOS", "enterradas"),
    ("ciudad2", 242, 5, "[amazed] Al final del túnel encontraron mercurio… [pause] ¡un metal que parece agua!", C, "¡MERCURIO!", "mercurio", None, None),
    ("ciudad3", 243, 6, "[amazed] Al final, abrieron la tumba… [pause] ¡y había más de quinientos tesoros!", A, "+500 TESOROS", "quinientos", None, None),
    ("ciudad4", 244, 6, "[serious] La ciudad ardió… [pause] [mysterious] y los gigantes terminaron bajo la tierra.", C, "LA CIUDAD ARDIÓ", "ardió", None, None),
    ("ciudad5", 245, 6, "[mysterious] Al final, cuando truena… [pause] entiendes por qué se llama así.", B, "⚡ POR ESO SE LLAMA ASÍ", "llama", None, None),
    ("ciudad6", 246, 6, "[serious] Al final, la ciudad se quedó vacía… [pause] [mysterious] solo con el viento.", C, "SE QUEDÓ VACÍA", "vacía", None, None),
]
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
for id, ep, l, final, regreso, grande, wg, chico, wc in LISTA:
    rot = [{"l": 0, "w": wg, "texto": grande, "big": True, "color": "#ffffff" if id == "ciudad3" else "#ffd84d"}]  # ciudad3: el oro de la máscara tapaba el amarillo
    if chico:
        rot.append({"l": 0, "w": wc, "texto": chico, "fondo": "#3a2a20", "fila": 2})
    json.dump({"id": id, "ep": ep, "l": l, "rotulos": rot}, open(f"{raiz}/public/apertura/{id}.json", "w"), ensure_ascii=False)
    json.dump({"id": f"ab_{id}", "voz": "", "modelo": "chatterbox", "fuentes": [f"mismos datos que {id}"], "lineas": [final, regreso]}, open(f"{raiz}/src/guiones/ab_{id}.json", "w"), ensure_ascii=False, indent=2)
    os.makedirs(f"{raiz}/public/voz/ab_{id}", exist_ok=True)
