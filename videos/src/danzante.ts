import { rnd } from './Naturaleza';

type C2 = CanvasRenderingContext2D;
type Q = [number, number, number]; // x, y, radio
/** Danzante de Monte Albán en bajorrelieve: torso de frente, cara de perfil, ojos cerrados y miembros flojos.
 *  Lienzo de 1024 x 1536. `alto` pinta el mapa de altura en vez del color. */
export const danzante = (g: C2, s: number, alto: boolean) => {
  const W = 1024; const H = 1536;
  const j = (i: number, k: number) => (rnd(s * 7.3 + i) - 0.5) * k * 2.2;
  const [fondo, surco] = alto ? ['#5c5c5c', '#141414'] : ['#a99a7e', '#4b3c2c'];
  g.fillStyle = fondo; g.fillRect(0, 0, W, H);
  g.save();
  if (s % 2) { g.translate(W, 0); g.scale(-1, 1); }
  g.lineJoin = g.lineCap = 'round';
  // miembro carnoso: bolas de radio variable a lo largo de una curva
  const curva = (q: Q[], extra: number) => {
    g.beginPath();
    for (let i = 0; i < q.length - 1; i++) {
      const [a, b, c, d] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]];
      for (let k = 0; k <= 26; k++) {
        const t = k / 26;
        const v = [0, 1, 2].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3));
        g.moveTo(v[0] + v[2] + extra, v[1]); g.arc(v[0], v[1], Math.max(2, v[2] + extra), 0, Math.PI * 2);
      }
    }
    g.fill();
  };
  const cy = 60;
  const brazoA: Q[] = [[650, 640 + cy, 54], [752 + j(1, 30), 560 + cy + j(2, 40), 47], [800 + j(1, 40), 440 + cy, 38], [770 + j(3, 60), 330 + cy, 27]];
  const manoA: Q[][] = [0, 1, 2, 3].map((i) => [[768 + j(3, 60), 322 + cy, 24], [796 + i * 17 + j(3, 50), 292 + cy + i * 7, 13], [812 + i * 24 + j(3, 40), 340 + cy + i * 7, 10]]);
  const brazoB: Q[] = [[385, 650 + cy, 54], [262 + j(4, 30), 742 + cy, 46], [250 + j(5, 40), 872 + cy, 37], [330 + j(5, 40), 958 + cy, 27]];
  const manoB: Q[][] = [0, 1, 2, 3].map((i) => [[332 + j(5, 40), 960 + cy, 23], [368 + j(5, 30) + i * 6, 984 + cy + i * 13, 13], [392 + j(5, 30) + i * 2, 1022 + cy + i * 13, 10]]);
  const piernaA: Q[] = [[590, 985 + cy, 84], [742 + j(6, 40), 1030 + cy + j(7, 40), 70], [742 + j(8, 40), 1180 + cy, 52], [668 + j(8, 40), 1310 + cy, 33]];
  const pieA: Q[] = [[664 + j(8, 40), 1322 + cy, 34], [722 + j(8, 30), 1356 + cy, 27], [796 + j(8, 30), 1362 + cy, 20]];
  const piernaB: Q[] = [[440, 985 + cy, 84], [292 + j(9, 40), 1070 + cy, 70], [330 + j(10, 40), 1215 + cy, 52], [420 + j(10, 40), 1318 + cy, 33]];
  const pieB: Q[] = [[420 + j(10, 40), 1328 + cy, 34], [362 + j(10, 30), 1362 + cy, 27], [290 + j(10, 30), 1366 + cy, 20]];
  const torso: Q[] = [[515, 660 + cy, 118], [520, 740 + cy, 138], [516, 840 + cy, 124], [514, 950 + cy, 130], [516, 1000 + cy, 118]];
  const hombros: Q[] = [[390, 648 + cy, 58], [515, 626 + cy, 66], [645, 640 + cy, 58]];
  const cabeza = () => {
    // cráneo alargado y perfil con nariz ancha, labios gruesos hacia abajo y papada
    const y = cy + 6;
    g.beginPath();
    g.moveTo(420, 560 + y); g.bezierCurveTo(330, 500 + y, 318, 330 + y, 382, 238 + y); g.bezierCurveTo(440, 160 + y, 570, 160 + y, 612, 236 + y);
    g.bezierCurveTo(628, 272 + y, 626, 300 + y, 630, 318 + y); // frente
    g.bezierCurveTo(652, 342 + y, 694, 372 + y, 688, 398 + y); g.bezierCurveTo(682, 418 + y, 660, 414 + y, 648, 418 + y); // nariz
    g.bezierCurveTo(680, 420 + y, 706, 440 + y, 696, 462 + y); g.bezierCurveTo(686, 478 + y, 654, 466 + y, 634, 474 + y); // labio de arriba
    g.bezierCurveTo(664, 476 + y, 690, 494 + y, 676, 514 + y); g.bezierCurveTo(664, 528 + y, 640, 520 + y, 630, 526 + y); // labio de abajo
    g.bezierCurveTo(640, 560 + y, 610, 594 + y, 560, 594 + y); g.bezierCurveTo(500, 600 + y, 450, 590 + y, 420, 560 + y); g.closePath();
  };
  const todo = (extra: number) => { [piernaA, piernaB, pieA, pieB, torso, hombros, brazoA, brazoB, ...manoA, ...manoB].forEach((q) => curva(q, extra)); };
  // surco alrededor de toda la silueta, borde suave como cincelado
  g.filter = 'blur(5px)'; g.fillStyle = surco; todo(15); cabeza(); g.fill(); g.strokeStyle = surco; g.lineWidth = 30; g.stroke();
  // relieve: capas cada vez más adentro y más claras para que se vea abombado
  const capas = 7;
  for (let k = 0; k < capas; k++) {
    const v = k / (capas - 1);
    const c = alto ? Math.round(110 + 135 * Math.sqrt(v)) : 0;
    g.fillStyle = alto ? `rgb(${c},${c},${c})` : `rgb(${Math.round(150 + 56 * v)},${Math.round(134 + 54 * v)},${Math.round(106 + 50 * v)})`;
    todo(-k * 4.2);
    g.save(); cabeza(); g.clip(); cabeza(); g.fill(); g.restore();
  }
  // miembros delante del torso: un surco fino los separa
  g.filter = 'blur(2px)'; g.strokeStyle = surco; g.fillStyle = surco;
  const raya = (w: number, ...q: number[][]) => { g.lineWidth = w; g.beginPath(); g.moveTo(q[0][0], q[0][1] + cy); for (let i = 1; i + 1 < q.length; i += 2) g.quadraticCurveTo(q[i][0], q[i][1] + cy, q[i + 1][0], q[i + 1][1] + cy); g.stroke(); };
  raya(9, [618, 690], [612, 750], [640, 800]); raya(9, [412, 694], [420, 760], [392, 806]); // axilas
  raya(9, [428, 744], [470, 790], [508, 752]); raya(9, [530, 752], [574, 792], [612, 742]); // pecho
  raya(9, [470, 880], [516, 904], [566, 878]); g.beginPath(); g.arc(517, 925 + cy, 15, 0, Math.PI * 2); g.lineWidth = 9; g.stroke();
  // braguero ancho con cinto
  g.save(); g.fillStyle = alto ? '#e6e6e6' : '#c3b08e';
  g.beginPath(); g.moveTo(396, 960 + cy); g.quadraticCurveTo(516, 1010 + cy, 636, 956 + cy); g.lineTo(640, 1012 + cy); g.quadraticCurveTo(516, 1066 + cy, 394, 1014 + cy); g.closePath(); g.fill(); g.lineWidth = 9; g.stroke();
  g.beginPath(); g.moveTo(436, 1034 + cy); g.lineTo(426, 1190 + cy); g.quadraticCurveTo(516, 1214 + cy, 604, 1190 + cy); g.lineTo(596, 1032 + cy); g.quadraticCurveTo(516, 1058 + cy, 436, 1034 + cy); g.closePath(); g.fill(); g.stroke(); g.restore();
  raya(7, [432, 1156], [516, 1180], [600, 1156]); for (const q of [468, 516, 564]) raya(6, [q, 1072], [q, 1110], [q, 1146]);
  // cara
  raya(11, [556, 334], [588, 356], [622, 338]); raya(8, [560, 306], [592, 288], [624, 306]); // párpado cerrado y ceja
  raya(9, [612, 402], [600, 424], [626, 430]); raya(9, [606, 470], [586, 500], [600, 536]); // aleta y comisura
  raya(9, [560, 440], [536, 500], [566, 560]); // mejilla
  // orejera
  for (const [r, w] of [[40, 11], [15, 9]]) { g.beginPath(); g.arc(456, 440 + cy, r, 0, Math.PI * 2); g.lineWidth = w; g.stroke(); }
  raya(9, [456, 392], [420, 350], [440, 322], [486, 310], [496, 352]);
  // peinado o casco: banda y mechones; cambia en cada losa
  raya(12, [346, 370], [470, 262], [630, 296]); raya(12, [350, 330], [470, 224], [618, 256]);
  if (s % 3 === 0) for (let i = 0; i < 6; i++) raya(8, [380 + i * 42, 306 - Math.sin(i / 5 * 3) * 40], [376 + i * 42, 270 - i], [392 + i * 42, 252 - Math.sin(i / 5 * 3) * 34]);
  else if (s % 3 === 1) for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(406 + i * 44, 252 + cy - Math.sin(i / 4 * 3) * 44, 15, 0, Math.PI * 2); g.lineWidth = 8; g.stroke(); }
  else for (let i = 0; i < 8; i++) raya(7, [376 + i * 30, 268 - Math.sin(i / 7 * 3) * 50], [390 + i * 27, 236 - Math.sin(i / 7 * 3) * 34], [410 + i * 23, 224 - Math.sin(i / 7 * 3) * 30]);
  // collar, dedos y uñas de los pies
  raya(10, [430, 622], [516, 700], [612, 620]);
  for (const [p, d] of [[pieA, 1], [pieB, -1]] as [Q[], number][]) for (let i = 0; i < 3; i++) { const [x, y] = [p[2][0] + d * (8 - i * 15), p[2][1]]; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y - 14 + i * 2); g.lineTo(x - d * 4, y + 12); g.stroke(); }
  g.restore();
  // piedra gastada: manchas, poros y golpes
  g.filter = 'none';
  for (let i = 0; i < 9000; i++) { const v = rnd(i + s) > 0.5 ? 255 : 20; g.fillStyle = `rgba(${v},${v},${v},${rnd(i * 3) * 0.1})`; g.beginPath(); g.arc(rnd(i * 7 + s) * W, rnd(i * 11) * H, 1 + rnd(i * 5) ** 8 * 26, 0, Math.PI * 2); g.fill(); }
};

/** Serpiente del muro de Tula en relieve pintado, 1536 x 640: cola de cascabel, escamas y cabeza de perfil con las fauces abiertas */
export const vibora = (g: C2, alto: boolean) => {
  const [W, H] = [1536, 640]; const P = Math.PI * 2;
  const col = (c: string, h: number) => (alto ? `rgb(${h},${h},${h})` : c);
  g.fillStyle = col('#8e3426', 70); g.fillRect(0, 0, W, H);
  g.lineCap = g.lineJoin = 'round';
  const surco = col('#3a2418', 14);
  const N = 420;
  const eje = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return { x: 120 + t * 1010, y: 385 + 122 * Math.sin(t * P * 1.75 + 0.5) * (0.55 + 0.45 * t), r: 26 + 46 * Math.min(1, t * 2.6) }; });
  const cuerpo = (extra: number) => { g.beginPath(); for (const q of eje) { g.moveTo(q.x + q.r + extra, q.y); g.arc(q.x, q.y, Math.max(1, q.r + extra), 0, P); } g.fill(); };
  const cabeza = () => {
    const [x, y] = [eje[N].x, eje[N].y];
    g.beginPath(); g.moveTo(x - 40, y - 96); g.bezierCurveTo(x + 40, y - 150, x + 150, y - 138, x + 206, y - 96); g.bezierCurveTo(x + 262, y - 100, x + 296, y - 140, x + 276, y - 176); // hocico enroscado
    g.bezierCurveTo(x + 350, y - 150, x + 330, y - 42, x + 236, y - 34); g.lineTo(x + 92, y - 22); g.bezierCurveTo(x + 74, y - 6, x + 74, y + 18, x + 96, y + 30); g.lineTo(x + 214, y + 34); g.bezierCurveTo(x + 262, y + 40, x + 262, y + 92, x + 206, y + 98); g.bezierCurveTo(x + 110, y + 116, x + 10, y + 116, x - 40, y + 82); g.closePath();
  };
  const [cx, cy] = [eje[N].x, eje[N].y];
  // plumas detrás de la cabeza
  for (let i = 0; i < 7; i++) { const a = -2.75 + i * 0.27; const [x, y] = [cx - 6 + Math.cos(a) * 175, cy - 40 + Math.sin(a) * 175]; for (const [w, c] of [[58, surco], [42, col(i % 2 ? '#2f8f78' : '#d9a63a', 190)]] as [number, string][]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx + 10, cy - 60); g.lineTo(x, y); g.stroke(); } g.strokeStyle = surco; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + 10, cy - 60); g.lineTo(x, y); g.stroke(); }
  // cascabel
  for (let i = 0; i < 4; i++) { const x = 104 - i * 25; g.fillStyle = surco; g.beginPath(); g.ellipse(x, eje[0].y, 21, 40 - i * 6, 0, 0, P); g.fill(); g.fillStyle = col('#e6d6b0', 205); g.beginPath(); g.ellipse(x, eje[0].y, 14, 32 - i * 6, 0, 0, P); g.fill(); }
  g.filter = 'blur(3px)'; g.fillStyle = surco; cuerpo(12); g.filter = 'none';
  for (let k = 0; k < 6; k++) { const v = k / 5; const c = Math.round(115 + 120 * Math.sqrt(v)); g.fillStyle = alto ? `rgb(${c},${c},${c})` : `rgb(${Math.round(24 + 34 * v)},${Math.round(98 + 42 * v)},${Math.round(94 + 30 * v)})`; cuerpo(-k * 5); }
  // vientre claro en bandas y escamas en rombo
  for (let i = 6; i < N - 14; i += 9) {
    const q = eje[i]; const n = eje[i + 1]; const a = Math.atan2(n.y - q.y, n.x - q.x); const [nx, ny] = [-Math.sin(a), Math.cos(a)];
    g.strokeStyle = col('#e2cfa0', 235); g.lineWidth = 8; g.beginPath(); g.moveTo(q.x + nx * q.r * 0.45, q.y + ny * q.r * 0.45); g.lineTo(q.x + nx * q.r * 0.9, q.y + ny * q.r * 0.9); g.stroke();
    if (i % 2 === 0) for (const f of [-0.62, -0.1]) { const [x, y, e] = [q.x + nx * q.r * f, q.y + ny * q.r * f, q.r * 0.24]; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col(f < -0.3 ? '#d9a63a' : '#7ec4ae', 250); g.strokeStyle = surco; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-e, 0); g.lineTo(0, -e * 0.8); g.lineTo(e, 0); g.lineTo(0, e * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  g.strokeStyle = surco; g.lineWidth = 4; g.beginPath(); eje.forEach((q, i) => { const n = eje[Math.min(N, i + 1)]; const m = eje[Math.max(0, i - 1)]; const a = Math.atan2(n.y - m.y, n.x - m.x); const [x, y] = [q.x - Math.sin(a) * q.r * 0.36, q.y + Math.cos(a) * q.r * 0.36]; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
  // cabeza: fauces rojas, colmillos, lengua partida, ojo y ceja enroscada
  g.fillStyle = col('#a32a20', 60); g.beginPath(); g.moveTo(cx + 60, cy - 30); g.lineTo(cx + 236, cy - 36); g.lineTo(cx + 212, cy + 40); g.lineTo(cx + 70, cy + 34); g.fill();
  g.strokeStyle = surco; g.lineWidth = 26; cabeza(); g.stroke(); g.fillStyle = col('#2a7f74', 225); cabeza(); g.fill();
  g.save(); cabeza(); g.clip(); g.filter = 'blur(12px)'; g.strokeStyle = col('#174a46', 130); g.lineWidth = 26; cabeza(); g.stroke(); g.restore();
  for (const [x, y, l, d] of [[228, -36, 58, 1], [178, -32, 40, 1], [138, -28, 30, 1], [196, 36, 36, -1], [150, 33, 26, -1]]) { g.fillStyle = col('#f4ead0', 255); g.strokeStyle = surco; g.lineWidth = 5; g.beginPath(); g.moveTo(cx + x - 15, cy + y); g.quadraticCurveTo(cx + x - 8, cy + y + d * l * 0.7, cx + x - 14, cy + y + d * l); g.quadraticCurveTo(cx + x + 16, cy + y + d * l * 0.5, cx + x + 15, cy + y); g.closePath(); g.fill(); g.stroke(); }
  for (const [w, c] of [[24, surco], [13, col('#d9443a', 235)]] as [number, string][]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx + 96, cy + 6); g.bezierCurveTo(cx + 170, cy - 14, cx + 240, cy + 22, cx + 300, cy + 2); g.moveTo(cx + 288, cy + 4); g.quadraticCurveTo(cx + 322, cy - 4, cx + 340, cy - 34); g.moveTo(cx + 288, cy + 4); g.quadraticCurveTo(cx + 326, cy + 16, cx + 344, cy + 44); g.stroke(); }
  for (const [r, c] of [[40, surco], [31, col('#f4ead0', 250)], [16, surco]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.arc(cx + 86, cy - 78, r, 0, P); g.fill(); }
  for (const [w, c] of [[30, surco], [17, col('#d9a63a', 245)]] as [number, string][]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx + 24, cy - 72); g.bezierCurveTo(cx + 30, cy - 142, cx + 126, cy - 150, cx + 146, cy - 100); g.bezierCurveTo(cx + 152, cy - 76, cx + 126, cy - 72, cx + 126, cy - 88); g.stroke(); }
  // pintura gastada: asoma la piedra
  for (let i = 0; i < 5200; i++) { const r = 0.8 + rnd(i * 5) ** 8 * 9; g.fillStyle = alto ? `rgba(${rnd(i) > 0.5 ? 255 : 0},${0},${0},0)` : rnd(i) > 0.4 ? `rgba(214,194,158,${rnd(i * 3) * 0.55})` : `rgba(40,24,16,${rnd(i * 3) * 0.3})`; g.beginPath(); g.arc(rnd(i * 7) * W, rnd(i * 11) * H, r, 0, P); g.fill(); }
};
