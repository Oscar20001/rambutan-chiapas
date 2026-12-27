import React from 'react';
import { CalculateMetadataFunction, Composition, staticFile } from 'remotion';
import { Tiempos } from './comun';
import { Apertura, metaApertura } from './Apertura';
import { ComoSeCome } from './ComoSeCome';
import { Compradores } from './Compradores';
import { Huerta } from './Huerta';
import { DURACION as DURACION_VIAJE, Viaje } from './Viaje';
import { AnuncioCamion, AnuncioProducto } from './Anuncio3D';
import { DURACION_ABRE, RambutanAbre } from './RambutanAbre';
import { Alto, DURACION_ALTO } from './Alto';
import { VueloPrueba } from './VueloPrueba';
import { FichaVista, LOTERIA, MAYAS, IXCHEL, ADIVINA } from './Fichas';
import { Carrusel, DOMINGO, DURA, SABADO, COMPRAR, PREGUNTAS, SOCONUSCO } from './Carrusel';
import comoSeCome from './guiones/como-se-come.json';
import compradores from './guiones/compradores.json';
import cacao from './guiones/cacao.json';
import { Cacao } from './Cacao';
import { Monterrey } from './Monterrey';
import monterrey from './guiones/monterrey.json';
import { Acertijo } from './Acertijo';
import acertijo from './guiones/acertijo-arbol7.json';
import { Tacana, EPISODIOS } from './Tacana';
import secreto1 from './guiones/secreto1.json';
import secreto2 from './guiones/secreto2.json';
import secreto3 from './guiones/secreto3.json';
import secreto4 from './guiones/secreto4.json';
import secreto5 from './guiones/secreto5.json';
import secreto6 from './guiones/secreto6.json';
import secreto7 from './guiones/secreto7.json';
import secreto8 from './guiones/secreto8.json';
import secreto9 from './guiones/secreto9.json';
import secreto10 from './guiones/secreto10.json';
import secreto11 from './guiones/secreto11.json';
import secreto12 from './guiones/secreto12.json';
import secreto13 from './guiones/secreto13.json';
import secreto14 from './guiones/secreto14.json';
import secreto15 from './guiones/secreto15.json';
import cortoTacana1 from './guiones/cortoTacana1.json';
import cortoTacana2 from './guiones/cortoTacana2.json';
import cortoTacana3 from './guiones/cortoTacana3.json';
import cortoTacana4 from './guiones/cortoTacana4.json';
import cortoTacana5 from './guiones/cortoTacana5.json';
import cortoTacana6 from './guiones/cortoTacana6.json';
import cortoTacana7 from './guiones/cortoTacana7.json';
import cortoTacana8 from './guiones/cortoTacana8.json';
import cortoTacana9 from './guiones/cortoTacana9.json';
import cortoTacana10 from './guiones/cortoTacana10.json';
import cortoTacana11 from './guiones/cortoTacana11.json';
import cortoTacana12 from './guiones/cortoTacana12.json';
import cortoTacana13 from './guiones/cortoTacana13.json';
import cortoTacana14 from './guiones/cortoTacana14.json';
import cortoTacana15 from './guiones/cortoTacana15.json';
import rambutan1 from './guiones/rambutan1.json';
import cortoTacana16 from './guiones/cortoTacana16.json';
import rambutan2 from './guiones/rambutan2.json';
import rambutan3 from './guiones/rambutan3.json';
import rambutan4 from './guiones/rambutan4.json';
import rambutan5 from './guiones/rambutan5.json';
import rambutan6 from './guiones/rambutan6.json';
import rambutan7 from './guiones/rambutan7.json';
import rambutan8 from './guiones/rambutan8.json';
import rambutan9 from './guiones/rambutan9.json';
import cortoTacana29 from './guiones/cortoTacana29.json';
import cortoTacana30 from './guiones/cortoTacana30.json';
import cortoTacana31 from './guiones/cortoTacana31.json';
import cortoTacana32 from './guiones/cortoTacana32.json';
import cortoTacana33 from './guiones/cortoTacana33.json';
import cortoTacana34 from './guiones/cortoTacana34.json';
import rambutan10 from './guiones/rambutan10.json';
import cortoTacana35 from './guiones/cortoTacana35.json';
import cortoTacana36 from './guiones/cortoTacana36.json';
import rambutan11 from './guiones/rambutan11.json';
import cortoTacana37 from './guiones/cortoTacana37.json';
import cortoTacana38 from './guiones/cortoTacana38.json';
import rambutan12 from './guiones/rambutan12.json';
import rambutan13 from './guiones/rambutan13.json';
import cortoTacana39 from './guiones/cortoTacana39.json';
import cortoTacana40 from './guiones/cortoTacana40.json';
import cortoTacana41 from './guiones/cortoTacana41.json';
import cortoTacana42 from './guiones/cortoTacana42.json';
import rambutan14 from './guiones/rambutan14.json';
import rambutan15 from './guiones/rambutan15.json';
import cortoTacana43 from './guiones/cortoTacana43.json';
import cortoTacana44 from './guiones/cortoTacana44.json';
import cielo1 from './guiones/cielo1.json';
import cielo2 from './guiones/cielo2.json';
import cielo3 from './guiones/cielo3.json';
import cortoTacana45 from './guiones/cortoTacana45.json';
import cortoTacana46 from './guiones/cortoTacana46.json';
import cortoTacana47 from './guiones/cortoTacana47.json';
import cortoTacana48 from './guiones/cortoTacana48.json';
import cortoTacana49 from './guiones/cortoTacana49.json';
import cortoTacana50 from './guiones/cortoTacana50.json';
import cielo4 from './guiones/cielo4.json';
import cielo5 from './guiones/cielo5.json';
import cielo6 from './guiones/cielo6.json';
import cielo7 from './guiones/cielo7.json';
import cortoTacana51 from './guiones/cortoTacana51.json';
import cortoTacana52 from './guiones/cortoTacana52.json';
import cortoTacana53 from './guiones/cortoTacana53.json';
import cortoTacana54 from './guiones/cortoTacana54.json';
import cortoTacana55 from './guiones/cortoTacana55.json';
import cortoTacana56 from './guiones/cortoTacana56.json';
import cortoTacana57 from './guiones/cortoTacana57.json';
import cortoTacana58 from './guiones/cortoTacana58.json';
import mexico1 from './guiones/mexico1.json';
import mexico2 from './guiones/mexico2.json';
import mexico3 from './guiones/mexico3.json';
import mexico4 from './guiones/mexico4.json';
import mexico5 from './guiones/mexico5.json';
import mexico6 from './guiones/mexico6.json';
import volcan1 from './guiones/volcan1.json';
import volcan2 from './guiones/volcan2.json';
import volcan3 from './guiones/volcan3.json';
import volcan4 from './guiones/volcan4.json';
import volcan5 from './guiones/volcan5.json';
import volcan6 from './guiones/volcan6.json';
import cortoTacana71 from './guiones/cortoTacana71.json';
import cortoTacana72 from './guiones/cortoTacana72.json';
import cortoTacana73 from './guiones/cortoTacana73.json';
import cortoTacana74 from './guiones/cortoTacana74.json';
import cortoTacana75 from './guiones/cortoTacana75.json';
import cortoTacana76 from './guiones/cortoTacana76.json';
import cortoTacana77 from './guiones/cortoTacana77.json';
import cortoTacana78 from './guiones/cortoTacana78.json';
import cortoTacana79 from './guiones/cortoTacana79.json';
import cortoTacana80 from './guiones/cortoTacana80.json';
import cortoTacana81 from './guiones/cortoTacana81.json';
import cortoTacana82 from './guiones/cortoTacana82.json';
import maya1 from './guiones/maya1.json';
import maya2 from './guiones/maya2.json';
import maya3 from './guiones/maya3.json';
import maya4 from './guiones/maya4.json';
import maya5 from './guiones/maya5.json';
import maya6 from './guiones/maya6.json';
import cortoTacana83 from './guiones/cortoTacana83.json';
import cortoTacana84 from './guiones/cortoTacana84.json';
import cortoTacana85 from './guiones/cortoTacana85.json';
import cortoTacana86 from './guiones/cortoTacana86.json';
import cortoTacana87 from './guiones/cortoTacana87.json';
import cortoTacana88 from './guiones/cortoTacana88.json';
import cortoTacana89 from './guiones/cortoTacana89.json';
import cortoTacana90 from './guiones/cortoTacana90.json';
import cortoTacana91 from './guiones/cortoTacana91.json';
import cortoTacana92 from './guiones/cortoTacana92.json';
import cortoTacana93 from './guiones/cortoTacana93.json';
import cortoTacana94 from './guiones/cortoTacana94.json';
import cortoTacana95 from './guiones/cortoTacana95.json';
import cortoTacana96 from './guiones/cortoTacana96.json';
import guerra1 from './guiones/guerra1.json';
import guerra2 from './guiones/guerra2.json';
import guerra3 from './guiones/guerra3.json';
import guerra4 from './guiones/guerra4.json';
import guerra5 from './guiones/guerra5.json';
import guerra6 from './guiones/guerra6.json';
import cortoTacana97 from './guiones/cortoTacana97.json';
import cortoTacana98 from './guiones/cortoTacana98.json';
import cortoTacana99 from './guiones/cortoTacana99.json';
import cortoTacana100 from './guiones/cortoTacana100.json';
import cortoTacana101 from './guiones/cortoTacana101.json';
import cortoTacana102 from './guiones/cortoTacana102.json';
import cortoTacana103 from './guiones/cortoTacana103.json';
import cortoTacana104 from './guiones/cortoTacana104.json';
import cortoTacana105 from './guiones/cortoTacana105.json';
import cortoTacana106 from './guiones/cortoTacana106.json';
import cortoTacana107 from './guiones/cortoTacana107.json';
import cortoTacana108 from './guiones/cortoTacana108.json';
import leyenda1 from './guiones/leyenda1.json';
import leyenda2 from './guiones/leyenda2.json';
import leyenda3 from './guiones/leyenda3.json';
import leyenda4 from './guiones/leyenda4.json';
import leyenda5 from './guiones/leyenda5.json';
import leyenda6 from './guiones/leyenda6.json';
import cortoTacana109 from './guiones/cortoTacana109.json';
import cortoTacana110 from './guiones/cortoTacana110.json';
import cortoTacana111 from './guiones/cortoTacana111.json';
import cortoTacana112 from './guiones/cortoTacana112.json';
import cortoTacana113 from './guiones/cortoTacana113.json';
import cortoTacana114 from './guiones/cortoTacana114.json';
import cortoTacana115 from './guiones/cortoTacana115.json';
import cortoTacana116 from './guiones/cortoTacana116.json';
import cortoTacana117 from './guiones/cortoTacana117.json';
import cortoTacana118 from './guiones/cortoTacana118.json';
import cortoTacana119 from './guiones/cortoTacana119.json';
import cortoTacana120 from './guiones/cortoTacana120.json';
import fruta1 from './guiones/fruta1.json';
import fruta2 from './guiones/fruta2.json';
import fruta3 from './guiones/fruta3.json';
import fruta4 from './guiones/fruta4.json';
import fruta5 from './guiones/fruta5.json';
import fruta6 from './guiones/fruta6.json';
import cortoTacana133 from './guiones/cortoTacana133.json';
import cortoTacana134 from './guiones/cortoTacana134.json';
import cortoTacana135 from './guiones/cortoTacana135.json';
import cortoTacana136 from './guiones/cortoTacana136.json';
import cortoTacana137 from './guiones/cortoTacana137.json';
import cortoTacana138 from './guiones/cortoTacana138.json';
import cortoTacana139 from './guiones/cortoTacana139.json';
import cortoTacana140 from './guiones/cortoTacana140.json';
import cortoTacana141 from './guiones/cortoTacana141.json';
import cortoTacana142 from './guiones/cortoTacana142.json';
import cortoTacana143 from './guiones/cortoTacana143.json';
import cortoTacana144 from './guiones/cortoTacana144.json';
import chiapas1 from './guiones/chiapas1.json';
import chiapas2 from './guiones/chiapas2.json';
import chiapas3 from './guiones/chiapas3.json';
import chiapas4 from './guiones/chiapas4.json';
import chiapas5 from './guiones/chiapas5.json';
import chiapas6 from './guiones/chiapas6.json';
import cortoTacana145 from './guiones/cortoTacana145.json';
import cortoTacana146 from './guiones/cortoTacana146.json';
import cortoTacana147 from './guiones/cortoTacana147.json';
import cortoTacana148 from './guiones/cortoTacana148.json';
import cortoTacana149 from './guiones/cortoTacana149.json';
import cortoTacana150 from './guiones/cortoTacana150.json';
import cortoTacana151 from './guiones/cortoTacana151.json';
import cortoTacana152 from './guiones/cortoTacana152.json';
import cortoTacana153 from './guiones/cortoTacana153.json';
import cortoTacana154 from './guiones/cortoTacana154.json';
import cortoTacana155 from './guiones/cortoTacana155.json';
import cortoTacana156 from './guiones/cortoTacana156.json';
import ciudad1 from './guiones/ciudad1.json';
import ciudad2 from './guiones/ciudad2.json';
import ciudad3 from './guiones/ciudad3.json';
import ciudad4 from './guiones/ciudad4.json';
import ciudad5 from './guiones/ciudad5.json';
import ciudad6 from './guiones/ciudad6.json';
import cortoTacana157 from './guiones/cortoTacana157.json';
import cortoTacana158 from './guiones/cortoTacana158.json';
import cortoTacana159 from './guiones/cortoTacana159.json';
import cortoTacana160 from './guiones/cortoTacana160.json';
import cortoTacana161 from './guiones/cortoTacana161.json';
import cortoTacana162 from './guiones/cortoTacana162.json';
import cortoTacana163 from './guiones/cortoTacana163.json';
import cortoTacana164 from './guiones/cortoTacana164.json';
import cortoTacana165 from './guiones/cortoTacana165.json';
import cortoTacana166 from './guiones/cortoTacana166.json';
import cortoTacana167 from './guiones/cortoTacana167.json';
import cortoTacana168 from './guiones/cortoTacana168.json';
import pirata1 from './guiones/pirata1.json';
import pirata2 from './guiones/pirata2.json';
import pirata3 from './guiones/pirata3.json';
import pirata4 from './guiones/pirata4.json';
import pirata5 from './guiones/pirata5.json';
import pirata6 from './guiones/pirata6.json';
import cortoTacana121 from './guiones/cortoTacana121.json';
import cortoTacana122 from './guiones/cortoTacana122.json';
import cortoTacana123 from './guiones/cortoTacana123.json';
import cortoTacana124 from './guiones/cortoTacana124.json';
import cortoTacana125 from './guiones/cortoTacana125.json';
import cortoTacana126 from './guiones/cortoTacana126.json';
import cortoTacana127 from './guiones/cortoTacana127.json';
import cortoTacana128 from './guiones/cortoTacana128.json';
import cortoTacana129 from './guiones/cortoTacana129.json';
import cortoTacana130 from './guiones/cortoTacana130.json';
import cortoTacana131 from './guiones/cortoTacana131.json';
import cortoTacana132 from './guiones/cortoTacana132.json';
import cortoTacana59 from './guiones/cortoTacana59.json';
import cortoTacana60 from './guiones/cortoTacana60.json';
import cortoTacana61 from './guiones/cortoTacana61.json';
import cortoTacana62 from './guiones/cortoTacana62.json';
import cortoTacana63 from './guiones/cortoTacana63.json';
import cortoTacana64 from './guiones/cortoTacana64.json';
import cortoTacana65 from './guiones/cortoTacana65.json';
import cortoTacana66 from './guiones/cortoTacana66.json';
import cortoTacana67 from './guiones/cortoTacana67.json';
import cortoTacana68 from './guiones/cortoTacana68.json';
import cortoTacana69 from './guiones/cortoTacana69.json';
import cortoTacana70 from './guiones/cortoTacana70.json';
import cortoTacana23 from './guiones/cortoTacana23.json';
import cortoTacana24 from './guiones/cortoTacana24.json';
import cortoTacana25 from './guiones/cortoTacana25.json';
import cortoTacana26 from './guiones/cortoTacana26.json';
import cortoTacana27 from './guiones/cortoTacana27.json';
import cortoTacana28 from './guiones/cortoTacana28.json';
import cortoTacana17 from './guiones/cortoTacana17.json';
import cortoTacana18 from './guiones/cortoTacana18.json';
import cortoTacana19 from './guiones/cortoTacana19.json';
import cortoTacana20 from './guiones/cortoTacana20.json';
import cortoTacana21 from './guiones/cortoTacana21.json';
import cortoTacana22 from './guiones/cortoTacana22.json';
const SECRETOS = [secreto1, secreto2, secreto3, secreto4, secreto5, secreto6, secreto7, secreto8, secreto9, secreto10, secreto11, secreto12, secreto13, secreto14, secreto15];
const Secreto = (i: number): React.FC<Tiempos> => (p) => <Tacana {...p} ep={EPISODIOS[i]} />;
// los cortos ocupan los lugares 7 y 8 de EPISODIOS; la parte 8 va después
const SECRETO_COMP = SECRETOS.map((_, i) => Secreto([0, 1, 2, 3, 4, 5, 6, 9, 10, 11, 13, 16, 17, 18, 23][i]));
// cortos de 15-25 s con el mismo mundo 3D: [guion, índice del episodio]
const CORTOS_TACANA: [typeof cortoTacana1, number][] = [[cortoTacana1, 7], [cortoTacana2, 8], [cortoTacana3, 12], [cortoTacana4, 14], [cortoTacana5, 15], [cortoTacana6, 19], [cortoTacana7, 20], [cortoTacana8, 21], [cortoTacana9, 22], [cortoTacana10, 24], [cortoTacana11, 25], [cortoTacana12, 26], [cortoTacana13, 27], [cortoTacana14, 28], [cortoTacana15, 29], [rambutan1, 30], [cortoTacana16, 31], [rambutan2, 32], [cortoTacana17, 33], [cortoTacana18, 34], [cortoTacana19, 35], [cortoTacana20, 36], [cortoTacana21, 37], [cortoTacana22, 38], [rambutan3, 39], [rambutan4, 40], [rambutan5, 41], [cortoTacana23, 42], [cortoTacana24, 43], [cortoTacana25, 44], [cortoTacana26, 45], [cortoTacana27, 46], [cortoTacana28, 47], [rambutan6, 48], [rambutan7, 49], [rambutan8, 50], [rambutan9, 51], [cortoTacana29, 52], [cortoTacana30, 53], [cortoTacana31, 54], [cortoTacana32, 55], [cortoTacana33, 56], [cortoTacana34, 57], [rambutan10, 58], [cortoTacana35, 59], [cortoTacana36, 60], [rambutan11, 61], [cortoTacana37, 62], [cortoTacana38, 63], [rambutan12, 64], [rambutan13, 65], [cortoTacana39, 66], [cortoTacana40, 67], [cortoTacana41, 68], [cortoTacana42, 69], [rambutan14, 70], [rambutan15, 71], [cortoTacana43, 72], [cortoTacana44, 73], [cielo1, 74], [cielo2, 75], [cielo3, 76], [cortoTacana45, 77], [cortoTacana46, 78], [cortoTacana47, 79], [cortoTacana48, 80], [cortoTacana49, 81], [cortoTacana50, 82], [cielo4, 83], [cielo5, 84], [cielo6, 85], [cielo7, 86], [cortoTacana51, 87], [cortoTacana52, 88], [cortoTacana53, 89], [cortoTacana54, 90], [cortoTacana55, 91], [cortoTacana56, 92], [cortoTacana57, 93], [cortoTacana58, 94], [mexico1, 95], [mexico2, 96], [mexico3, 97], [mexico4, 98], [mexico5, 99], [mexico6, 100], [cortoTacana59, 101], [cortoTacana60, 102], [cortoTacana61, 103], [cortoTacana62, 104], [cortoTacana63, 105], [cortoTacana64, 106], [cortoTacana65, 107], [cortoTacana66, 108], [cortoTacana67, 109], [cortoTacana68, 110], [cortoTacana69, 111], [cortoTacana70, 112], [volcan1, 113], [volcan2, 114], [volcan3, 115], [volcan4, 116], [volcan5, 117], [volcan6, 118], [cortoTacana71, 119], [cortoTacana72, 120], [cortoTacana73, 121], [cortoTacana74, 122], [cortoTacana75, 123], [cortoTacana76, 124], [cortoTacana77, 125], [cortoTacana78, 126], [cortoTacana79, 127], [cortoTacana80, 128], [cortoTacana81, 129], [cortoTacana82, 130], [maya1, 131], [maya2, 132], [maya3, 133], [maya4, 134], [maya5, 135], [maya6, 136], [cortoTacana83, 137], [cortoTacana84, 138], [cortoTacana85, 139], [cortoTacana86, 140], [cortoTacana87, 141], [cortoTacana88, 142], [cortoTacana89, 143], [cortoTacana90, 144], [cortoTacana91, 145], [cortoTacana92, 146], [cortoTacana93, 147], [cortoTacana94, 148], [cortoTacana95, 149], [cortoTacana96, 150], [guerra1, 151], [guerra2, 152], [guerra3, 153], [guerra4, 154], [guerra5, 155], [guerra6, 156], [cortoTacana97, 157], [cortoTacana98, 158], [cortoTacana99, 159], [cortoTacana100, 160], [cortoTacana101, 161], [cortoTacana102, 162], [cortoTacana103, 163], [cortoTacana104, 164], [cortoTacana105, 165], [cortoTacana106, 166], [cortoTacana107, 167], [cortoTacana108, 168], [leyenda1, 169], [leyenda2, 170], [leyenda3, 171], [leyenda4, 172], [leyenda5, 173], [leyenda6, 174], [cortoTacana109, 175], [cortoTacana110, 176], [cortoTacana111, 177], [cortoTacana112, 178], [cortoTacana113, 179], [cortoTacana114, 180], [cortoTacana115, 181], [cortoTacana116, 182], [cortoTacana117, 183], [cortoTacana118, 184], [cortoTacana119, 185], [cortoTacana120, 186], [pirata1, 187], [pirata2, 188], [pirata3, 189], [pirata4, 190], [pirata5, 191], [pirata6, 192], [cortoTacana121, 193], [cortoTacana122, 194], [cortoTacana123, 195], [cortoTacana124, 196], [cortoTacana125, 197], [cortoTacana126, 198], [cortoTacana127, 199], [cortoTacana128, 200], [cortoTacana129, 201], [cortoTacana130, 202], [cortoTacana131, 203], [cortoTacana132, 204], [fruta1, 205], [fruta2, 206], [fruta3, 207], [fruta4, 208], [fruta5, 209], [fruta6, 210], [cortoTacana133, 211], [cortoTacana134, 212], [cortoTacana135, 213], [cortoTacana136, 214], [cortoTacana137, 215], [cortoTacana138, 216], [cortoTacana139, 217], [cortoTacana140, 218], [cortoTacana141, 219], [cortoTacana142, 220], [cortoTacana143, 221], [cortoTacana144, 222], [chiapas1, 223], [chiapas2, 224], [chiapas3, 225], [chiapas4, 226], [chiapas5, 227], [chiapas6, 228], [cortoTacana145, 229], [cortoTacana146, 230], [cortoTacana147, 231], [cortoTacana148, 232], [cortoTacana149, 233], [cortoTacana150, 234], [cortoTacana151, 235], [cortoTacana152, 236], [cortoTacana153, 237], [cortoTacana154, 238], [cortoTacana155, 239], [cortoTacana156, 240], [ciudad1, 241], [ciudad2, 242], [ciudad3, 243], [ciudad4, 244], [ciudad5, 245], [ciudad6, 246], [cortoTacana157, 247], [cortoTacana158, 248], [cortoTacana159, 249], [cortoTacana160, 250], [cortoTacana161, 251], [cortoTacana162, 252], [cortoTacana163, 253], [cortoTacana164, 254], [cortoTacana165, 255], [cortoTacana166, 256], [cortoTacana167, 257], [cortoTacana168, 258]];
const CORTO_COMP = CORTOS_TACANA.map(([, i]) => Secreto(i));
import { Vitrina, DURA_VITRINA } from './Modelos';
import { IzapaVida, DURA_IZAPA } from './Antiguos';
import { MercadoMaya, DURA_MERCADO, PruebaGente } from './Mercado';
import tacana from './guiones/tacana.json';
import { CierreAlfa } from './CierreAlfa';

const FPS = 30;
const COLA = 1.6; // segundos que se queda la tarjeta final después de la última línea

// La duración del video y el momento de cada escena salen de la voz
// (tiempos.json, que escribe `npm run voz`): si cambias el guion, todo se acomoda solo.
const tiemposDe =
  (guion: { id: string }, cola = COLA): CalculateMetadataFunction<Tiempos> =>
  async () => {
    const { inicios, fin, palabras = [] } = await fetch(staticFile(`voz/${guion.id}/tiempos.json`)).then((r) => r.json());
    return { durationInFrames: Math.ceil((fin + cola) * FPS), props: { voz: guion.id, inicios, palabras } };
  };

const vertical = { fps: FPS, width: 1080, height: 1920, durationInFrames: 600, defaultProps: { voz: '', inicios: [], palabras: [] } };

import { FlorAFruto, DURACION_FLOR } from './FlorAFruto';

import { TierraVolcan, DURACION_VOLCAN } from './TierraVolcan';

import { TresCosechas, DURACION_COSECHAS } from './TresCosechas';

import { PrimerRambutan, DURACION_PRIMER } from './PrimerRambutan';
import { QueTiene, DURACION_QUE } from './QueTiene';
import { DiaMuertos, DURACION_MUERTOS } from './DiaMuertos';
import { CORTOS, CortoAgua, CortoCosecha, CortoPela, CortoQuiz } from './Cortos';

export const Root: React.FC = () => (
  <>
    <Composition id="ComoSeCome" component={ComoSeCome} {...vertical} calculateMetadata={tiemposDe(comoSeCome)} />
    <Composition id="Huerta" component={Huerta} {...vertical} calculateMetadata={tiemposDe(compradores)} />
    <Composition id="Compradores" component={Compradores} {...vertical} calculateMetadata={tiemposDe(compradores)} />
    <Composition id="FichaLoteria" component={FichaVista} fps={30} width={1080} height={1920} durationInFrames={1} defaultProps={{ ...LOTERIA, i: 0 }} />
    <Composition id="FichaMayas" component={FichaVista} fps={30} width={1080} height={1920} durationInFrames={1} defaultProps={{ ...MAYAS, i: 0 }} />
    <Composition id="FichaIxchel" component={FichaVista} fps={30} width={1080} height={1920} durationInFrames={1} defaultProps={{ ...IXCHEL, i: 0 }} />
    <Composition id="FichaAdivina" component={FichaVista} fps={30} width={1080} height={1920} durationInFrames={1} defaultProps={{ ...ADIVINA, i: 0 }} />
    <Composition id="CarruselSabado" component={Carrusel} fps={FPS} width={1080} height={1920}
      durationInFrames={Math.round(SABADO.length * DURA * FPS + FPS)} defaultProps={{ laminas: SABADO }} />
    <Composition id="CarruselDomingo" component={Carrusel} fps={FPS} width={1080} height={1920}
      durationInFrames={Math.round(DOMINGO.length * DURA * FPS + FPS)} defaultProps={{ laminas: DOMINGO }} />
    <Composition id="CarruselComprar" component={Carrusel} fps={FPS} width={1080} height={1920}
      durationInFrames={Math.round(COMPRAR.length * DURA * FPS + FPS)} defaultProps={{ laminas: COMPRAR }} />
    <Composition id="CarruselPreguntas" component={Carrusel} fps={FPS} width={1080} height={1920}
      durationInFrames={Math.round(PREGUNTAS.length * DURA * FPS + FPS)} defaultProps={{ laminas: PREGUNTAS }} />
    <Composition id="CarruselSoconusco" component={Carrusel} fps={FPS} width={1080} height={1920}
      durationInFrames={Math.round(SOCONUSCO.length * DURA * FPS + FPS)} defaultProps={{ laminas: SOCONUSCO }} />
    <Composition id="FlorAFrutoV" component={FlorAFruto} fps={30} width={1080} height={1920} durationInFrames={Math.round(DURACION_FLOR * 30)} />
    <Composition id="FlorAFrutoH" component={FlorAFruto} fps={30} width={1920} height={1080} durationInFrames={Math.round(DURACION_FLOR * 30)} />
    <Composition id="FlorAFrutoC" component={FlorAFruto} fps={30} width={1080} height={1080} durationInFrames={Math.round(DURACION_FLOR * 30)} />
    <Composition id="TierraVolcanV" component={TierraVolcan} fps={30} width={1080} height={1920} durationInFrames={Math.round(DURACION_VOLCAN * 30)} />
    <Composition id="TierraVolcanH" component={TierraVolcan} fps={30} width={1920} height={1080} durationInFrames={Math.round(DURACION_VOLCAN * 30)} />
    <Composition id="TierraVolcanC" component={TierraVolcan} fps={30} width={1080} height={1080} durationInFrames={Math.round(DURACION_VOLCAN * 30)} />
    <Composition id="TresCosechasV" component={TresCosechas} fps={30} width={1080} height={1920} durationInFrames={Math.round(DURACION_COSECHAS * 30)} />
    <Composition id="TresCosechasH" component={TresCosechas} fps={30} width={1920} height={1080} durationInFrames={Math.round(DURACION_COSECHAS * 30)} />
    <Composition id="TresCosechasC" component={TresCosechas} fps={30} width={1080} height={1080} durationInFrames={Math.round(DURACION_COSECHAS * 30)} />
    <Composition id="PrimerRambutanV" component={PrimerRambutan} fps={30} width={1080} height={1920} durationInFrames={Math.round(DURACION_PRIMER * 30)} />
    <Composition id="PrimerRambutanH" component={PrimerRambutan} fps={30} width={1920} height={1080} durationInFrames={Math.round(DURACION_PRIMER * 30)} />
    <Composition id="PrimerRambutanC" component={PrimerRambutan} fps={30} width={1080} height={1080} durationInFrames={Math.round(DURACION_PRIMER * 30)} />
    <Composition id="MuertosH" component={DiaMuertos} fps={30} width={1920} height={1080} durationInFrames={DURACION_MUERTOS * 30} />
    <Composition id="MuertosV" component={DiaMuertos} fps={30} width={1080} height={1920} durationInFrames={DURACION_MUERTOS * 30} />
    <Composition id="CortoPela" component={CortoPela} fps={30} width={1080} height={1920} durationInFrames={CORTOS.pela * 30} />
    <Composition id="CortoAgua" component={CortoAgua} fps={30} width={1080} height={1920} durationInFrames={CORTOS.agua * 30} />
    <Composition id="CortoCosecha" component={CortoCosecha} fps={30} width={1080} height={1920} durationInFrames={CORTOS.cosecha * 30} />
    <Composition id="CortoQuiz" component={CortoQuiz} fps={30} width={1080} height={1920} durationInFrames={CORTOS.quiz * 30} />
    <Composition id="QueTieneV" component={QueTiene} fps={30} width={1080} height={1920} durationInFrames={Math.round(DURACION_QUE * 30)} />
    <Composition id="QueTieneH" component={QueTiene} fps={30} width={1920} height={1080} durationInFrames={Math.round(DURACION_QUE * 30)} />
    <Composition id="QueTieneC" component={QueTiene} fps={30} width={1080} height={1080} durationInFrames={Math.round(DURACION_QUE * 30)} />
    <Composition id="AnuncioProducto" component={AnuncioProducto} fps={FPS} width={1080} height={1920} durationInFrames={22 * FPS} />
    <Composition id="AnuncioCamion" component={AnuncioCamion} fps={FPS} width={1080} height={1920} durationInFrames={22 * FPS} />
    <Composition id="RambutanAbre" component={RambutanAbre} fps={FPS} width={1080} height={1920} durationInFrames={Math.round(DURACION_ABRE * FPS)} />
    <Composition id="Alto" component={Alto} fps={FPS} width={1080} height={1920} durationInFrames={Math.round(DURACION_ALTO * FPS)} />
    <Composition id="VueloPrueba" component={VueloPrueba} fps={FPS} width={1080} height={1920} durationInFrames={150} />
    <Composition id="CacaoV" component={Cacao} {...vertical} calculateMetadata={tiemposDe(cacao)} />
    <Composition id="CacaoF" component={Cacao} {...vertical} width={1080} height={1350} calculateMetadata={tiemposDe(cacao)} />
    <Composition id="CacaoH" component={Cacao} {...vertical} width={1920} height={1080} calculateMetadata={tiemposDe(cacao)} />
    <Composition id="CacaoMusicaV" component={Cacao} {...vertical} durationInFrames={31 * FPS} calculateMetadata={async () => {
      const d = await fetch(staticFile('soconusco/cacao-musica.json')).then((r) => r.json());
      return { props: { voz: '', inicios: d.inicios, palabras: d.palabras, musica: 'soconusco/cacao-musica.wav' } };
    }} />
    <Composition id="AcertijoV" component={Acertijo} {...vertical} calculateMetadata={tiemposDe(acertijo)} />
    <Composition id="AcertijoH" component={Acertijo} {...vertical} width={1920} height={1080} calculateMetadata={tiemposDe(acertijo)} />
    <Composition id="MonterreyV" component={Monterrey} {...vertical} calculateMetadata={tiemposDe(monterrey, 5)} />
    <Composition id="MonterreyC" component={Monterrey} {...vertical} width={1080} height={1080} calculateMetadata={tiemposDe(monterrey, 5)} />
    <Composition id="MonterreyH" component={Monterrey} {...vertical} width={1920} height={1080} calculateMetadata={tiemposDe(monterrey, 5)} />
    {SECRETOS.map((g, i) => (
      <React.Fragment key={g.id}>
        <Composition id={`Secreto${i + 1}V`} component={SECRETO_COMP[i]} {...vertical} calculateMetadata={tiemposDe(g, 2.5)} />
        <Composition id={`Secreto${i + 1}C`} component={SECRETO_COMP[i]} {...vertical} width={1080} height={1080} calculateMetadata={tiemposDe(g, 2.5)} />
        <Composition id={`Secreto${i + 1}H`} component={SECRETO_COMP[i]} {...vertical} width={1920} height={1080} calculateMetadata={tiemposDe(g, 2.5)} />
      </React.Fragment>
    ))}
    {CORTOS_TACANA.map(([g], i) => (
      <React.Fragment key={`ct${i}`}>
        <Composition id={`CortoTacana${i + 1}V`} component={CORTO_COMP[i]} {...vertical} calculateMetadata={tiemposDe(g, 2.5)} />
        <Composition id={`CortoTacana${i + 1}C`} component={CORTO_COMP[i]} {...vertical} width={1080} height={1080} calculateMetadata={tiemposDe(g, 2.5)} />
        <Composition id={`CortoTacana${i + 1}H`} component={CORTO_COMP[i]} {...vertical} width={1920} height={1080} calculateMetadata={tiemposDe(g, 2.5)} />
      </React.Fragment>
    ))}
    <Composition id="Apertura" component={Apertura} fps={FPS} width={1080} height={1920} durationInFrames={200} defaultProps={{ id: 'cielo2', datos: null, inicios: [], palabras: [] }} calculateMetadata={metaApertura} />
    <Composition id="TacanaV" component={Tacana} {...vertical} calculateMetadata={tiemposDe(tacana, 5)} />
    <Composition id="TacanaC" component={Tacana} {...vertical} width={1080} height={1080} calculateMetadata={tiemposDe(tacana, 5)} />
    <Composition id="TacanaH" component={Tacana} {...vertical} width={1920} height={1080} calculateMetadata={tiemposDe(tacana, 5)} />
    <Composition id="MercadoMayaV" component={MercadoMaya} fps={FPS} width={1080} height={1920} durationInFrames={DURA_MERCADO * FPS} />
    <Composition id="PruebaGente" component={PruebaGente} fps={FPS} width={1080} height={1080} durationInFrames={20 * FPS} />
    <Composition id="IzapaVidaV" component={IzapaVida} fps={FPS} width={1080} height={1920} durationInFrames={DURA_IZAPA * FPS} />
    <Composition id="IzapaVidaH" component={IzapaVida} fps={FPS} width={1920} height={1080} durationInFrames={DURA_IZAPA * FPS} />
    <Composition id="Vitrina" component={Vitrina} fps={FPS} width={1080} height={1920} durationInFrames={DURA_VITRINA * 5 * FPS} />
    <Composition id="CierreAlfaV" component={CierreAlfa} fps={24} width={1080} height={1920} durationInFrames={14 * 24} />
    <Composition id="CierreAlfaC" component={CierreAlfa} fps={24} width={1080} height={1080} durationInFrames={14 * 24} />
    <Composition id="CierreAlfaH" component={CierreAlfa} fps={24} width={1920} height={1080} durationInFrames={14 * 24} />
    <Composition id="Viaje" component={Viaje} fps={60} width={1080} height={1920} durationInFrames={DURACION_VIAJE * 60} />
  </>
);
