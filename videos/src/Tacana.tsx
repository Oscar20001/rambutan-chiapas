import mexico from './guiones/mexico_episodios.json';
import mundoMaya from './guiones/mundo_episodios.json';
import guerraMexico from './guiones/guerra_episodios.json';
import leyendasChiapas from './guiones/leyenda_episodios.json';
import frutasHistoria from './guiones/fruta_episodios.json';
import ciudadesPerdidas from './guiones/ciudades_episodios.json';
import nuncaContado from './guiones/nunca_episodios.json';
import piratasMexico from './guiones/pirata_episodios.json';
import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Tiempos, TITULO, TEXTO, avance, cuando } from './comun';
import { CierreSerie, useFormato } from './marca';
import { Estudio } from './RambutanAbre';
import { ALTO_TACANA } from './Croquis';
import { CamaraSerie, FondoCielo, cieloEntre, rnd, suave, AUREO } from './Naturaleza';
import { Destello, Lluvia, LuzSol, Nubes, Sombras, nublar } from './Realismo';
import { selvaTex } from './TierraVolcan';
import { TACANA_DEM } from './tacanaDem';
import { CHIAPAS } from './chiapasDatos';
import { REGION } from './regionDem';
import { Izapa3D } from './Modelos';
import { Lugar3D, Parada, camaraLugar, useSitios } from './Lugares';
import { ambienteGuerra } from './GuerraTomas';
import { ambienteLeyenda } from './LeyendasTomas';
import { ambienteFruta } from './FrutasTomas';
import { ambienteCiudad } from './CiudadesTomas';
import { ambienteNunca } from './NuncaTomas';
import { ambientePirata } from './PiratasTomas';
import { ambienteMundo } from './MundoTomas';
import { Costa3D, TOMAS_COSTA } from './Costa';
import { Tributo3D, TOMAS_TRIBUTO, TOMAS_RUTA, TOMAS_LEYENDA, TOMAS_CAPITAL, TOMAS_IXIMCHE, TOMAS_LAGO, TOMAS_PIPIL, TOMAS_FINAL } from './Tributo';

// "Tacaná, la casa de fuego". Voz de Antonio, sin música, subtítulos palabra por palabra.
// Todo lo que dice la voz se ve: Chiapas en relieve (alturas reales), la placa de Cocos hundiéndose,
// la roca que se funde, el magma que sube, el volcán que crece capa por capa (corte), los 4,060 m,
// la frontera con las banderas, la erupción fuerte (~70 d.C.), la explosión de vapor de 1986,
// las fumarolas, la lluvia y los lodos volcánicos, y los frutales del Soconusco.
// Datos: Wikipedia es/en "Volcán Tacaná"; VolcanoDiscovery (fumarolas a 3,600 m).

const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ORO = '#ffcf6b';
const CREMA = '#fff6e2';
const FUEGO = '#ff6a1a';

// ---------- texturas pintadas ----------
const lienzo = (w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pinta(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const humoTex = lienzo(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});
// etiqueta 3D: píldora oscura con letras claras
const etiqueta = (texto: string, color = CREMA, fondo = 'rgba(10,12,18,0.78)', borde = ORO) =>
  lienzo(1024, 200, (g) => {
    g.font = `120px "${TITULO}"`;
    const ancho = Math.min(1000, g.measureText(texto).width + 110);
    const x0 = (1024 - ancho) / 2;
    g.fillStyle = fondo;
    g.strokeStyle = borde;
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(x0, 30, ancho, 140, 70);
    g.fill();
    g.stroke();
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(texto, 512, 106);
  });
const bandera = (cual: 'mx' | 'gt') =>
  lienzo(420, 260, (g) => {
    if (cual === 'mx') {
      ['#006847', '#ffffff', '#ce1126'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(i * 140, 0, 140, 260);
      });
      // escudo simplificado: águila sobre nopal
      g.fillStyle = '#8a5a2a';
      g.beginPath();
      g.ellipse(210, 130, 34, 40, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3f7a2a';
      g.fillRect(196, 160, 28, 22);
    } else {
      ['#4997d0', '#ffffff', '#4997d0'].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(i * 140, 0, 140, 260);
      });
      g.strokeStyle = '#3f7a2a';
      g.lineWidth = 9;
      g.beginPath();
      g.arc(210, 130, 40, 0.3, Math.PI - 0.3);
      g.stroke();
      g.fillStyle = '#e8d8a0';
      g.fillRect(190, 108, 40, 34);
    }
  });
const capaTex = lienzo(512, 512, (g) => {
  // manto: rojo profundo abajo, naranja arriba, con corrientes de convección
  const r = g.createLinearGradient(0, 0, 0, 512);
  r.addColorStop(0, '#5a200e');
  r.addColorStop(0.5, '#9a3412');
  r.addColorStop(1, '#e0561a');
  g.fillStyle = r;
  g.fillRect(0, 0, 512, 512);
  g.globalCompositeOperation = 'overlay';
  for (let i = 0; i < 60; i++) {
    const y0 = rnd(i * 5) * 512;
    g.strokeStyle = i % 2 ? 'rgba(255,190,90,0.25)' : 'rgba(40,0,0,0.3)';
    g.lineWidth = 4 + rnd(i * 7) * 14;
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y0 + Math.sin(x * 0.012 + i) * 30 + Math.sin(x * 0.04 + i * 2) * 8);
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
});
// roca con estratos y granos (corteza y losa del corte)
const estratos = (base: string[], grano: string, semilla: number) => {
  const t = lienzo(512, 512, (g) => {
    g.fillStyle = base[0];
    g.fillRect(0, 0, 512, 512);
    let y = 0;
    let k = 0;
    while (y < 512) {
      const alto = 10 + rnd(semilla + k * 3) * 40;
      g.fillStyle = base[k % base.length];
      g.globalAlpha = 0.55 + rnd(semilla + k * 5) * 0.45;
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + k) * 4);
      for (let x = 512; x >= 0; x -= 32) g.lineTo(x, y + alto + Math.sin(x * 0.017 + k * 2) * 5);
      g.fill();
      y += alto;
      k++;
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = i % 3 ? grano : 'rgba(0,0,0,0.25)';
      const r = 0.6 + rnd(semilla + i * 13) * 2.2;
      g.fillRect(rnd(semilla + i * 7) * 512, rnd(semilla + i * 11) * 512, r, r);
    }
  });
  if (t) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.18, 0.18);
  }
  return t;
};
if (capaTex) capaTex.wrapS = capaTex.wrapT = THREE.RepeatWrapping;
// lava que corre: franjas amarillas y naranjas que se desplazan
const lavaFlujoTex = lienzo(64, 512, (g) => {
  g.fillStyle = '#ff7a12';
  g.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = i % 3 ? 'rgba(255,220,120,0.8)' : 'rgba(150,30,0,0.7)';
    const y = rnd(i * 17) * 512;
    g.beginPath();
    g.ellipse(32 + (rnd(i * 5) - 0.5) * 30, y, 6 + rnd(i * 3) * 18, 10 + rnd(i * 7) * 40, 0, 0, Math.PI * 2);
    g.fill();
  }
});
if (lavaFlujoTex) lavaFlujoTex.wrapS = lavaFlujoTex.wrapT = THREE.RepeatWrapping;
const cortezaTex = estratos(['#7a5a3e', '#8a6a48', '#6a4c34', '#94744e', '#5e4430'], 'rgba(230,210,170,0.35)', 11);
const losaTex = estratos(['#353c46', '#3e4652', '#2c323a', '#46505c'], 'rgba(170,190,210,0.3)', 23);
const lavaTex = estratos(['#3a2a26', '#4a3028', '#2e2220'], 'rgba(255,120,60,0.25)', 37);
const cenizaTex = estratos(['#a09080', '#b4a490', '#8e8070'], 'rgba(255,255,255,0.3)', 41);
const brilloTex = lienzo(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});
const Brillo: React.FC<{ p: [number, number, number]; tam: number; color: string; o: number }> = ({ p, tam, color, o }) =>
  brilloTex && o > 0.01 ? (
    <sprite position={p} scale={[tam, tam, 1]}>
      <spriteMaterial map={brilloTex} color={color} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </sprite>
  ) : null;

const Etiqueta: React.FC<{ tex: THREE.Texture | null; position: THREE.Vector3 | [number, number, number]; alto?: number; o: number }> = ({ tex, position, alto = 0.6, o }) =>
  tex && o > 0.01 ? (
    <sprite position={position} scale={[alto * 5.12 * (0.7 + 0.3 * o), alto * (0.7 + 0.3 * o), 1]} renderOrder={20}>
      <spriteMaterial map={tex} transparent opacity={o} depthTest={false} depthWrite={false} fog={false} toneMapped={false} />
    </sprite>
  ) : null;

// ---------- Chiapas en relieve (alturas reales) ----------
const MAPA_W = 12;
const MAPA_EXAG = 0.9; // 4,200 m = 0.9 unidades (exagerado como las maquetas en relieve)
const chiapas = (() => {
  if (typeof atob === 'undefined') return null;
  const { n, m } = CHIAPAS;
  const bin = atob(CHIAPAS.alt);
  const alt = new Uint16Array(n * m);
  for (let i = 0; i < n * m; i++) alt[i] = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8);
  const mb = atob(CHIAPAS.mask);
  const dentro = (i: number) => ((mb.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) === 1;
  const D = (MAPA_W * m) / n;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const tintes: [number, string][] = [
    [0, '#5f8a3c'],
    [120, '#3f7432'],
    [700, '#2f6429'],
    [1400, '#3c6a30'],
    [2200, '#4d6436'],
    [3000, '#6b6852'],
    [3800, '#d9d3c9'],
  ];
  const tinte = (a: number) => {
    let i = 0;
    while (i < tintes.length - 2 && a > tintes[i + 1][0]) i++;
    const k = Math.min(1, Math.max(0, (a - tintes[i][0]) / (tintes[i + 1][0] - tintes[i][0])));
    return new THREE.Color(tintes[i][1]).lerp(new THREE.Color(tintes[i + 1][1]), k);
  };
  for (let r = 0; r < m; r++)
    for (let c = 0; c < n; c++) {
      const a = alt[r * n + c];
      pos.push((c / (n - 1) - 0.5) * MAPA_W, (a / 4200) * MAPA_EXAG, (r / (m - 1) - 0.5) * D);
      const t = tinte(a).multiplyScalar(0.9 + rnd(r * 977 + c) * 0.12);
      col.push(t.r, t.g, t.b);
    }
  for (let r = 0; r < m - 1; r++)
    for (let c = 0; c < n - 1; c++) {
      const i = r * n + c;
      const ok = dentro(i) || dentro(i + 1) || dentro(i + n) || dentro(i + n + 1);
      if (ok) idx.push(i, i + n, i + 1, i + 1, i + n, i + n + 1);
    }
  // los vértices de afuera se pegan a la orilla real del estado: así el borde queda liso, sin escalones
  const cont = CHIAPAS.contorno.map(([u, v]) => [(u - 0.5) * MAPA_W, (v - 0.5) * D] as [number, number]);
  const usados = new Set(idx);
  usados.forEach((i) => {
    if (dentro(i)) return;
    const x = pos[i * 3];
    const z = pos[i * 3 + 2];
    let mejor = Infinity;
    let bx = x;
    let bz = z;
    for (let j = 0; j < cont.length; j++) {
      const [ax, az] = cont[j];
      const [cx, cz] = cont[(j + 1) % cont.length];
      const dx = cx - ax;
      const dz = cz - az;
      const l2 = dx * dx + dz * dz || 1;
      const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const px = ax + dx * k;
      const pz = az + dz * k;
      const d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < mejor) {
        mejor = d;
        bx = px;
        bz = pz;
      }
    }
    pos[i * 3] = bx;
    pos[i * 3 + 2] = bz;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const uvs: number[] = [];
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) uvs.push((c / (n - 1)) * 1.5, (r / (m - 1)) * 1.45);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // base de la maqueta (el grosor que se ve en los costados)
  const forma = new THREE.Shape(CHIAPAS.contorno.map(([u, v]) => new THREE.Vector2((u - 0.5) * MAPA_W, -(v - 0.5) * D)));
  const base = new THREE.ExtrudeGeometry(forma, { depth: 0.35, bevelEnabled: false });
  base.rotateX(-Math.PI / 2);
  base.translate(0, -0.352, 0);
  const altura = (u: number, v: number) => {
    const c = Math.round(u * (n - 1));
    const r = Math.round(v * (m - 1));
    return (alt[Math.min(m - 1, Math.max(0, r)) * n + Math.min(n - 1, Math.max(0, c))] / 4200) * MAPA_EXAG;
  };
  const punto = (uv: number[], sobre = 0) => P((uv[0] - 0.5) * MAPA_W, altura(uv[0], uv[1]) + sobre, (uv[1] - 0.5) * D);
  const dentroUV = (u: number, v: number) => dentro(Math.round(v * (m - 1)) * n + Math.round(u * (n - 1)));
  return { g, base, punto, D, dentroUV, alt, n, m, dentro };
})();

// ---------- ríos reales: salen del relieve (inundación por prioridad + acumulación de flujo) ----------
const ALTO_MAPA = (a: number) => (a / 4200) * MAPA_EXAG;
const chiapasVida = (() => {
  if (!chiapas) return null;
  const { alt, n, m, dentro, D } = chiapas;
  const N = n * m;
  const lleno = new Float32Array(N);
  const rec = new Int32Array(N).fill(-1);
  const visto = new Uint8Array(N);
  const orden: number[] = [];
  // montículo mínimo
  const heap: number[] = [];
  const push = (i: number) => {
    heap.push(i);
    let c = heap.length - 1;
    while (c > 0) {
      const pp = (c - 1) >> 1;
      if (lleno[heap[pp]] <= lleno[heap[c]]) break;
      [heap[pp], heap[c]] = [heap[c], heap[pp]];
      c = pp;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let c = 0;
      for (;;) {
        const l = c * 2 + 1;
        const r = l + 1;
        let mn = c;
        if (l < heap.length && lleno[heap[l]] < lleno[heap[mn]]) mn = l;
        if (r < heap.length && lleno[heap[r]] < lleno[heap[mn]]) mn = r;
        if (mn === c) break;
        [heap[mn], heap[c]] = [heap[c], heap[mn]];
        c = mn;
      }
    }
    return top;
  };
  const vec = [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1];
  const vecino = (i: number, k: number) => {
    const c = i % n;
    const r = (i / n) | 0;
    const dc = [-1, 1, 0, 0, -1, 1, -1, 1][k];
    const dr = [0, 0, -1, 1, -1, -1, 1, 1][k];
    if (c + dc < 0 || c + dc >= n || r + dr < 0 || r + dr >= m) return -1;
    return i + vec[k];
  };
  // las salidas: celdas dentro del estado que tocan el mar o la orilla
  for (let i = 0; i < N; i++) {
    if (!dentro(i)) continue;
    let orilla = false;
    for (let k = 0; k < 8; k++) {
      const j = vecino(i, k);
      if (j < 0 || !dentro(j)) orilla = true;
    }
    if (orilla) {
      lleno[i] = alt[i];
      visto[i] = 1;
      push(i);
    }
  }
  while (heap.length) {
    const i = pop();
    orden.push(i);
    for (let k = 0; k < 8; k++) {
      const j = vecino(i, k);
      if (j < 0 || visto[j] || !dentro(j)) continue;
      visto[j] = 1;
      lleno[j] = Math.max(alt[j], lleno[i] + 0.01);
      rec[j] = i;
      push(j);
    }
  }
  const acc = new Float32Array(N).fill(1);
  for (let q = orden.length - 1; q >= 0; q--) {
    const i = orden[q];
    if (rec[i] >= 0) acc[rec[i]] += acc[i];
  }
  const xz = (i: number) => [((i % n) / (n - 1) - 0.5) * MAPA_W, (((i / n) | 0) / (m - 1) - 0.5) * D];
  // cinta del río: un tramo por celda hacia la que le sigue
  const pos: number[] = [];
  const idx: number[] = [];
  const UMBRAL = 220;
  let maxAcc = 1;
  for (let i = 0; i < N; i++) if (acc[i] > maxAcc) maxAcc = acc[i];
  const rio = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (acc[i] < UMBRAL || rec[i] < 0) continue;
    rio[i] = 1;
    const j = rec[i];
    const [x0, z0] = xz(i);
    const [x1, z1] = xz(j);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const l = Math.hypot(dx, dz) || 1;
    const w = 0.006 + 0.03 * Math.sqrt(acc[i] / maxAcc);
    const px = (-dz / l) * w;
    const pz = (dx / l) * w;
    // se alarga un poquito para que los tramos se unan sin huecos
    const ex = (dx / l) * w * 0.5;
    const ez = (dz / l) * w * 0.5;
    const y0 = ALTO_MAPA(alt[i]) + 0.004;
    const y1 = ALTO_MAPA(alt[j]) + 0.004;
    const b = pos.length / 3;
    pos.push(x0 - ex + px, y0, z0 - ez + pz, x0 - ex - px, y0, z0 - ez - pz, x1 + ex + px, y1, z1 + ez + pz, x1 + ex - px, y1, z1 + ez - pz);
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  const rios = new THREE.BufferGeometry();
  rios.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rios.setIndex(idx);
  rios.computeVertexNormals();

  // bosque: selva abajo (copas redondas), pinos y bosque de niebla en la sierra y los Altos
  const libreDe = [CHIAPAS.puntos.tuxtlaChico, CHIAPAS.puntos.izapa, CHIAPAS.puntos.tapachula];
  const copa = new THREE.IcosahedronGeometry(1, 0);
  copa.scale(1, 0.8, 1);
  copa.translate(0, 0.9, 0);
  const pino = new THREE.ConeGeometry(0.55, 1.6, 6, 1);
  pino.translate(0, 0.8, 0);
  const selvas = ['#24521f', '#2c5e24', '#1f481c', '#36682a', '#2a5a26'].map((c) => new THREE.Color(c));
  const pinos = ['#1c3a1d', '#234423', '#2a4a26'].map((c) => new THREE.Color(c));
  const bp: number[] = [];
  const bn: number[] = [];
  const bc: number[] = [];
  const bi: number[] = [];
  const mancha = (u: number, v: number) => 0.5 + 0.25 * Math.sin(u * 37 + Math.sin(v * 23) * 2) + 0.25 * Math.sin(v * 41 + Math.cos(u * 29) * 2);
  let cuantos = 0;
  for (let i = 0; i < N && cuantos < 26000; i++) {
    if (!dentro(i) || rio[i]) continue;
    const c = i % n;
    const r = (i / n) | 0;
    const u = c / (n - 1);
    const v = r / (m - 1);
    if (libreDe.some(([a, b]) => Math.hypot(a - u, b - v) < 0.045)) continue;
    const a = alt[i];
    // pendiente y si toca la orilla
    let orilla = false;
    for (let k = 0; k < 4; k++) {
      const j = vecino(i, k);
      if (j < 0 || !dentro(j)) orilla = true;
    }
    if (orilla) continue;
    const prob = a < 40 ? 0.18 : a < 900 ? 0.62 : a < 3200 ? 0.7 : 0.08;
    for (let t = 0; t < 2; t++) {
      const h = rnd(i * 3.17 + t * 91.3);
      if (h > prob * (0.45 + mancha(u, v) * 0.9) * 0.62) continue;
      const jx = (rnd(i * 7.1 + t) - 0.5) * 0.04;
      const jz = (rnd(i * 5.3 + t) - 0.5) * 0.04;
      const [x, z] = xz(i);
      const y = ALTO_MAPA(a);
      const esPino = a > 1500 && rnd(i * 2.3 + t) < Math.min(0.9, (a - 1500) / 900);
      const base = esPino ? pino : copa;
      const s = (esPino ? 0.016 : 0.014) * (0.75 + rnd(i * 4.4 + t) * 0.6);
      const col = (esPino ? pinos : selvas)[Math.floor(rnd(i * 9.9 + t) * (esPino ? 3 : 5))].clone().multiplyScalar(a < 40 ? 1.15 : 1);
      const o = bp.length / 3;
      const P0 = base.attributes.position.array as Float32Array;
      const N0 = base.attributes.normal.array as Float32Array;
      for (let q = 0; q < P0.length; q += 3) {
        bp.push(x + jx + P0[q] * s, y - 0.003 + P0[q + 1] * s, z + jz + P0[q + 2] * s);
        bn.push(N0[q], N0[q + 1], N0[q + 2]);
        bc.push(col.r, col.g, col.b);
      }
      if (base.index) {
        const I0 = base.index.array;
        for (let q = 0; q < I0.length; q++) bi.push(I0[q] + o);
      } else for (let q = 0; q < P0.length / 3; q++) bi.push(o + q);
      cuantos++;
    }
  }
  const bosque = new THREE.BufferGeometry();
  bosque.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  bosque.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3));
  bosque.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
  bosque.setIndex(bi);

  // nubes de la sierra y los Altos: en el cinturón del bosque de niebla
  const nubes: [number, number, number, number][] = [];
  for (let q = 0; nubes.length < 46 && q < 40000; q++) {
    const i = Math.floor(rnd(q * 13.7 + 5) * N);
    if (!dentro(i)) continue;
    const a = alt[i];
    if (a < 1500 || a > 2900) continue;
    const [x, z] = xz(i);
    nubes.push([x, ALTO_MAPA(a) + 0.12 + rnd(q) * 0.12, z, 0.35 + rnd(q * 3.3) * 0.35]);
  }
  return { rios, bosque, nubes, cuantos };
})();

const zonaSoconusco = (() => {
  if (!chiapas) return [] as THREE.Vector3[];
  const a = CHIAPAS.puntos.tuxtlaChico;
  const b = CHIAPAS.puntos.tapachula;
  const cx = (a[0] + b[0]) / 2;
  const cy = (a[1] + b[1]) / 2;
  const l: THREE.Vector3[] = [];
  for (let i = 0; i < 900 && l.length < 140; i++) {
    const ang = i * AUREO;
    const r = Math.sqrt(i / 900) * 0.11;
    const u = cx + Math.cos(ang) * r * 1.3;
    const v = cy + Math.sin(ang) * r;
    if (!chiapas.dentroUV(u, v)) continue;
    const p = chiapas.punto([u, v]);
    if (p.y < 0.004) continue;
    l.push(p);
  }
  return l;
})();
const ChiapasRelieve: React.FC<{ t: number; brilloSoconusco?: number }> = ({ t, brilloSoconusco = 0 }) => {
  if (!chiapas) return null;
  const tac = chiapas.punto(CHIAPAS.puntos.tacana);
  const soc = chiapas.punto(CHIAPAS.puntos.tuxtlaChico);
  return (
    <group>
      <mesh geometry={chiapas.g} castShadow receiveShadow>
        <meshStandardMaterial vertexColors map={detalleTex} roughness={0.95} flatShading={false} />
      </mesh>
      {chiapasVida && (
        <>
          <mesh geometry={chiapasVida.bosque} receiveShadow>
            <meshStandardMaterial vertexColors roughness={0.9} flatShading />
          </mesh>
          <mesh geometry={chiapasVida.rios}>
            <meshStandardMaterial color="#3d8fc4" emissive="#123a5a" emissiveIntensity={0.6} roughness={0.25} metalness={0.15} side={THREE.DoubleSide} />
          </mesh>
          {humoTex &&
            chiapasVida.nubes.map(([x, y, z, s], i) => (
              <sprite key={i} position={[x + Math.sin(t * 0.05 + i) * 0.05, y, z]} scale={[s * 1.8, s * 0.6, 1]}>
                <spriteMaterial map={humoTex} color="#ffffff" transparent opacity={0.5 + rnd(i * 2.2) * 0.25} depthWrite={false} />
              </sprite>
            ))}
        </>
      )}
      <mesh geometry={chiapas.base}>
        <meshStandardMaterial color="#3a2a1e" roughness={0.95} />
      </mesh>
      {/* el Pacífico alrededor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.36, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#1d5f86" roughness={0.22} metalness={0.15} />
      </mesh>
      {/* pin del Tacaná, late como brasa */}
      <mesh position={tac.clone().add(P(0, 0.22, 0))} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.07, 0.3, 20]} />
        <meshBasicMaterial color={FUEGO} toneMapped={false} />
      </mesh>
      <mesh position={tac.clone().add(P(0, 0.05, 0))} scale={1 + Math.sin(t * 5) * 0.25}>
        <sphereGeometry args={[0.09, 20, 14]} />
        <meshBasicMaterial color="#ffb070" transparent opacity={0.5} toneMapped={false} />
      </mesh>
      {/* el Soconusco se ilumina de verde */}
      {brilloSoconusco > 0 &&
        zonaSoconusco.map((p, i) => <Brillo key={i} p={[p.x, p.y + 0.03, p.z]} tam={0.32} color="#8dff7a" o={0.16 * brilloSoconusco * (0.8 + Math.sin(t * 2 + i) * 0.2)} />)}
    </group>
  );
};

// árboles chiquitos que brotan en el Soconusco (cacao, café, mango, rambután)
const ESPECIES = [
  { nombre: 'CACAO', copa: '#2d5a26', fruto: '#b8742a', alto: 0.16 },
  { nombre: 'CAFÉ', copa: '#24502a', fruto: '#c0262e', alto: 0.1 },
  { nombre: 'MANGO', copa: '#1f4a22', fruto: '#e8b030', alto: 0.22 },
  { nombre: 'RAMBUTÁN', copa: '#2a5a2a', fruto: '#e8343f', alto: 0.19 },
];
const Arbolito: React.FC<{ p: THREE.Vector3; e: number; esp: (typeof ESPECIES)[number]; sem: number }> = ({ p, e, esp, sem }) => {
  if (e <= 0) return null;
  const s = Easing.out(Easing.back(2))(Math.min(1, e));
  return (
    <group position={p} scale={s} rotation={[0, sem * 6, 0]}>
      <mesh position={[0, esp.alto * 0.35, 0]}>
        <cylinderGeometry args={[0.008, 0.012, esp.alto * 0.7, 6]} />
        <meshStandardMaterial color="#5a3a22" roughness={0.9} />
      </mesh>
      <mesh position={[0, esp.alto * 0.8, 0]} scale={[1, 0.8, 1]}>
        <icosahedronGeometry args={[esp.alto * 0.42, 1]} />
        <meshStandardMaterial color={esp.copa} roughness={0.85} flatShading />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => {
        const a = i * AUREO + sem;
        return (
          <mesh key={i} position={[Math.cos(a) * esp.alto * 0.38, esp.alto * (0.62 + rnd(i + sem) * 0.3), Math.sin(a) * esp.alto * 0.38]}>
            <sphereGeometry args={[esp.alto * 0.07, 8, 6]} />
            <meshStandardMaterial color={esp.fruto} roughness={0.5} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- diorama: corte de la Tierra ----------
// x hacia el este, y arriba (0 = superficie), el corte está en z = 0 y la maqueta va hacia z < 0.
const FONDO_D = 6;
const extruir = (pts: [number, number][], prof = FONDO_D) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: prof, bevelEnabled: false });
  g.translate(0, 0, -prof);
  return g;
};
const LOSA_ARRIBA: [number, number][] = [
  [-11, -1.2],
  [-3, -1.2],
  [0.5, -2.4],
  [3.5, -4.0],
  [6.5, -6.4],
  [9, -9.5],
];
const losaGeo = extruir([...LOSA_ARRIBA, ...LOSA_ARRIBA.slice().reverse().map(([x, y]) => [x - 0.35, y - 1.0] as [number, number])]);
const cortezaGeo = extruir([
  [-3, 0],
  [11, 0],
  [11, -2.9],
  [1.6, -2.9],
  [0.5, -2.4],
  [-3, -1.2],
]);
const mantoGeo = (() => {
  const g = new THREE.BoxGeometry(22, 9, FONDO_D);
  g.translate(0, -1.2 - 4.5, -FONDO_D / 2 - 0.03);
  return g;
})();
const aguaGeo = (() => {
  const g = new THREE.BoxGeometry(8, 1.2, FONDO_D);
  g.translate(-7, -0.6, -FONDO_D / 2);
  return g;
})();
const pastoDiorama = (() => {
  const g = new THREE.PlaneGeometry(14, FONDO_D, 1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(4, 0.002, -FONDO_D / 2);
  return g;
})();
// punto sobre la losa (0..1 a lo largo)
const curvaLosa = new THREE.CatmullRomCurve3(LOSA_ARRIBA.map(([x, y]) => P(x, y, 0.02)));

const VX = 4.5; // dónde nace el volcán
// árboles sobre el continente del corte (ligeros, en una sola geometría)
const flechaGeo = (() => {
  const sh = new THREE.Shape();
  [[-0.9, -0.16], [0.2, -0.16], [0.2, -0.38], [0.9, 0], [0.2, 0.38], [0.2, 0.16], [-0.9, 0.16]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const g = new THREE.ShapeGeometry(sh);
  g.rotateX(-Math.PI / 2);
  return g;
})();
const R_V = 4.2;
const perfil = (h: number, r: number, n = 40) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * r;
    let y = h * Math.pow(1 - x / r, 1.5);
    if (x < r * 0.07) y -= h * 0.06 * (1 - x / (r * 0.07)); // cráter
    pts.push(new THREE.Vector2(Math.max(0.001, x), Math.max(0, y)));
  }
  return pts.reverse();
};
const conoGeo = (() => {
  const g = new THREE.LatheGeometry(perfil(1, 1, 60), 72, Math.PI / 2, Math.PI);
  const pos = g.attributes.position;
  const col: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const m = Math.sin(Math.atan2(z, x) * 25) * 0.5 + 0.5;
    const c = y < 0.45 ? new THREE.Color('#2f5a2a').lerp(new THREE.Color('#5a6a34'), y / 0.45) : new THREE.Color('#5a6a34').lerp(new THREE.Color('#6e6258'), Math.min(1, (y - 0.45) / 0.3)).lerp(new THREE.Color('#9a9088'), Math.max(0, (y - 0.8) / 0.2));
    c.multiplyScalar(0.85 + m * 0.25);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
// cara del corte: capas de lava y ceniza como cebolla
const CAPAS = 9;
const capaGeo = (k: number) => {
  const pts = perfil(1 - k * 0.085, 1 - k * 0.075, 30);
  const s = new THREE.Shape();
  s.moveTo(-pts[pts.length - 1].x, 0);
  pts.slice().reverse().forEach((p) => s.lineTo(-p.x, p.y));
  pts.forEach((p) => s.lineTo(p.x, p.y));
  s.lineTo(pts[pts.length - 1].x, 0);
  return new THREE.ShapeGeometry(s, 4);
};
const capasGeo = Array.from({ length: CAPAS }, (_, k) => capaGeo(k));

let bosqueDioramaGeo: THREE.BufferGeometry | null = null;
const Diorama: React.FC<{ t: number; fundir: number; subir: number; crece: number; erupcion: number; corte: number }> = ({ t, fundir, subir, crece, erupcion, corte }) => {
  // tamaño del volcán según cuántas capas ya se formaron
  const visibles = Math.min(CAPAS, Math.floor(crece * CAPAS + 0.0001));
  const exterior = CAPAS - visibles; // índice de la capa más grande que ya existe
  const esc = crece <= 0 ? 0 : 1 - exterior * 0.075;
  const altoV = crece <= 0 ? 0 : (1 - exterior * 0.085) * 3.6;
  const anchoV = esc * R_V;
  const camara = P(VX, -2.0, 0.015);
  // flechitas que bajan sobre la losa: la placa se hunde
  const flechas = Array.from({ length: 6 }, (_, i) => {
    const u = ((t * 0.06 + i / 6) % 1) * 0.85;
    const p = curvaLosa.getPointAt(u);
    const d = curvaLosa.getTangentAt(u);
    return { p, a: Math.atan2(d.y, d.x), o: Math.min(1, u * 8, (0.85 - u) * 8) };
  });
  // gotas de magma que nacen sobre la losa y suben por las grietas
  const gotas = Array.from({ length: 14 }, (_, i) => {
    const nace = i / 14;
    const vida = ((t * 0.18 + rnd(i) ) % 1);
    const x0 = 3.0 + rnd(i * 3) * 1.6;
    const y0 = -3.9 - rnd(i * 5) * 0.6;
    const k = subir > 0 ? vida : 0;
    const x = THREE.MathUtils.lerp(x0, VX + (rnd(i * 7) - 0.5) * 0.3, k);
    const y = THREE.MathUtils.lerp(y0, -2.1, k);
    return { x, y, r: 0.08 + rnd(i * 9) * 0.1, o: fundir > nace * 0.6 ? 1 : 0 };
  });
  const pulso = 0.8 + Math.sin(t * 4) * 0.2;
  if (!bosqueDioramaGeo) {
    const pts: { x: number; y: number; z: number; s: number; c: THREE.Color }[] = [];
    for (let i = 0; pts.length < 260 && i < 3000; i++) {
      const x = -2.6 + rnd(i * 1.3) * 13.4;
      const z = -0.25 - rnd(i * 2.7) * (FONDO_D - 0.5);
      if (Math.hypot(x - VX, z) < R_V + 0.15) continue;
      pts.push({ x, y: 0, z, s: 0.28 + rnd(i * 3.1) * 0.22, c: VERDES[i % VERDES.length].clone() });
    }
    bosqueDioramaGeo = bosqueGeo(pts);
  }
  // la placa de Cocos se desliza hacia abajo y el manto se mueve en corrientes
  if (losaTex) losaTex.offset.set(t * 0.06, -t * 0.045);
  if (capaTex) capaTex.offset.set(t * 0.02, Math.sin(t * 0.3) * 0.02);
  if (lavaFlujoTex) lavaFlujoTex.offset.set(0, -t * 0.9);
  // cada erupción baja lava por las laderas y deja una capa nueva
  const ciclo = (crece * CAPAS) % 1;
  const lavaLadera = crece > 0 && crece < 1 ? Math.min(1, ciclo * 1.6) : erupcion > 0 ? Math.min(1, ((t * 0.5) % 1) * 1.4) : 0;
  return (
    <group>
      <mesh geometry={mantoGeo}>
        <meshStandardMaterial map={capaTex} emissiveMap={capaTex} emissive="#ffffff" emissiveIntensity={0.7} roughness={0.9} />
      </mesh>
      <mesh geometry={losaGeo}>
        <meshStandardMaterial map={losaTex} roughness={0.8} />
      </mesh>
      <mesh geometry={cortezaGeo}>
        <meshStandardMaterial map={cortezaTex} roughness={0.95} />
      </mesh>
      <mesh geometry={pastoDiorama}>
        <meshStandardMaterial map={selvaTex} color="#7aa060" roughness={0.95} />
      </mesh>
      <mesh geometry={aguaGeo}>
        <meshPhysicalMaterial color="#1d6a9a" transparent opacity={0.72} roughness={0.15} transmission={0} />
      </mesh>
      {/* olas */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-7, 0.005 + Math.sin(t * 2) * 0.01, -FONDO_D / 2]}>
        <planeGeometry args={[8, FONDO_D]} />
        <meshStandardMaterial color="#4aa0d0" roughness={0.1} metalness={0.2} transparent opacity={0.6} />
      </mesh>
      <mesh geometry={bosqueDioramaGeo!} castShadow>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </mesh>
      {/* flechas grandes sobre el fondo del mar: la placa de Cocos avanza hacia el continente */}
      {[0, 1, 2].map((i) => {
        const l = (t * 0.22 + i / 3) % 1;
        return (
          <mesh key={`f${i}`} geometry={flechaGeo} position={[-10 + l * 6.5, -1.17, -1.4 - i * 1.5]} scale={[1.3, 1, 1.3]}>
            <meshBasicMaterial color="#9fe0ff" transparent opacity={Math.min(1, l * 5, (1 - l) * 5) * 0.95} toneMapped={false} />
          </mesh>
        );
      })}
      {flechas.map((f, i) => (
        <mesh key={i} position={[f.p.x, f.p.y - 0.5, 0.03]} rotation={[0, 0, f.a - Math.PI / 2]}>
          <coneGeometry args={[0.26, 0.6, 3]} />
          <meshBasicMaterial color="#9fd8ff" transparent opacity={f.o * 0.9} toneMapped={false} />
        </mesh>
      ))}
      {/* zona donde la roca se funde, sobre la losa */}
      {fundir > 0 && (
        <mesh position={[3.8, -4.2, 0.025]} scale={[1.6 * fundir, 0.55 * fundir, 1]}>
          <circleGeometry args={[1, 40]} />
          <meshBasicMaterial color="#ff8a2a" transparent opacity={0.75 * pulso} toneMapped={false} />
        </mesh>
      )}
      {fundir > 0 && <Brillo p={[3.8, -4.2, 0.3]} tam={5 * fundir} color="#ff6a1a" o={0.8 * pulso} />}
      {gotas.map((g, i) =>
        g.o ? (
          <group key={i}>
            <mesh position={[g.x, g.y, 0.04]}>
              <circleGeometry args={[g.r, 20]} />
              <meshBasicMaterial color="#ffd27a" transparent opacity={0.95} toneMapped={false} />
            </mesh>
            <Brillo p={[g.x, g.y, 0.06]} tam={g.r * 7} color="#ff8a2a" o={0.7} />
          </group>
        ) : null,
      )}
      {subir > 0 && <Brillo p={[VX, -2.0, 0.08]} tam={3.2} color="#ff7a1a" o={0.9 * pulso * subir} />}
      {/* grietas y conducto */}
      {subir > 0 && (
        <>
          <mesh position={[VX, -2.0 + (subir * (2.0 + altoV)) / 2, 0.035]}>
            <planeGeometry args={[0.2, subir * (2.0 + altoV)]} />
            <meshBasicMaterial map={lavaFlujoTex} color="#ffffff" toneMapped={false} />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => {
            const l = (t * 0.7 + i / 6) % 1;
            const y = -2.0 + l * subir * (2.0 + altoV);
            return <Brillo key={i} p={[VX, y, 0.09]} tam={0.6} color="#ffb040" o={0.6 * subir} />;
          })}
          <mesh position={camara} scale={[0.9, 0.35, 1]}>
            <circleGeometry args={[1, 40]} />
            <meshBasicMaterial color="#ff7a1a" transparent opacity={0.9 * pulso} toneMapped={false} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[VX + s * 0.5 * subir, -1.2, 0.034]} rotation={[0, 0, s * 0.5]}>
              <planeGeometry args={[0.05, 1.4 * subir]} />
              <meshBasicMaterial color="#ff9a2a" toneMapped={false} />
            </mesh>
          ))}
        </>
      )}
      {/* el volcán: mitad de atrás en 3D y el corte al frente */}
      {crece > 0 && (
        <group position={[VX, 0, 0]}>
          <mesh geometry={conoGeo} scale={[anchoV, altoV, anchoV]} castShadow receiveShadow>
            <meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
          {corte < 1 && (
            <mesh geometry={conoGeo} scale={[anchoV, altoV, anchoV]} rotation={[0, Math.PI, 0]}>
              <meshStandardMaterial vertexColors roughness={0.9} transparent opacity={1 - corte} />
            </mesh>
          )}
          {corte > 0 &&
            capasGeo.map((g, k) =>
              k >= exterior ? (
                <mesh key={k} geometry={g} position={[0, 0, 0.004 + (k - exterior) * 0.002]} scale={[R_V, 3.6, 1]}>
                  <meshStandardMaterial map={k % 2 ? cenizaTex : lavaTex} roughness={0.95} transparent opacity={corte} side={THREE.DoubleSide} />
                </mesh>
              ) : null,
            )}
        </group>
      )}
      {/* ríos de lava bajando por la mitad de atrás del cono */}
      {crece > 0 && lavaLadera > 0 &&
        [Math.PI * 0.62, Math.PI, Math.PI * 1.38].map((a, j) => {
          const pts = Array.from({ length: 20 }, (_, i) => {
            const u = (i / 19) * lavaLadera * 0.95;
            const r = 0.06 + u * anchoV;
            const y = altoV * Math.pow(1 - r / anchoV, 1.5) + 0.04;
            const aa = a + Math.sin(u * 7 + j) * 0.06;
            return P(VX + Math.cos(aa) * r, y, Math.sin(aa) * r);
          });
          const fin = pts[pts.length - 1];
          return (
            <group key={j}>
              <mesh>
                <tubeGeometry args={[new THREE.CatmullRomCurve3(pts), 40, 0.07, 6, false]} />
                <meshBasicMaterial map={lavaFlujoTex} toneMapped={false} />
              </mesh>
              <Brillo p={[fin.x, fin.y + 0.1, fin.z]} tam={1.1} color="#ff6a1a" o={0.8 * pulso} />
            </group>
          );
        })}
      {crece > 0 && (erupcion > 0 || (crece < 1 && ciclo < 0.7)) && (
        <>
          <Humo t={t} desde={P(VX, altoV + 0.1, -0.4)} n={22} color="#4a423c" sube={5} abre={1.2} vida={2.6} o={0.9} tam={1.6} viento={0.4} />
          <Brillo p={[VX, altoV + 0.2, 0]} tam={2.4} color="#ff5a12" o={0.7 * pulso} />
        </>
      )}
      {/* chorro de lava al reventar */}
      {erupcion > 0 && (
        <group position={[VX, altoV, -0.2]}>
          {Array.from({ length: 22 }, (_, i) => {
            const a = rnd(i) * Math.PI * 2;
            const v = 1 + rnd(i * 2) * 1.5;
            const l = ((t * 0.9 + rnd(i * 3)) % 1) * erupcion;
            return (
              <mesh key={i} position={[Math.cos(a) * v * l * 0.8, v * 2.2 * l - 3 * l * l, Math.sin(a) * v * l * 0.5]}>
                <sphereGeometry args={[0.07 + rnd(i * 4) * 0.06, 8, 6]} />
                <meshBasicMaterial color={i % 3 ? '#ff8a2a' : '#ffe08a'} toneMapped={false} />
              </mesh>
            );
          })}
          <pointLight color="#ff7a2a" intensity={30 * erupcion} distance={10} />
        </group>
      )}
    </group>
  );
};

// ---------- el Tacaná real (alturas del modelo de la serie) ----------
// relieve real (AWS Terrain Tiles z12): 18 km de lado = 22 unidades; 1 unidad ≈ 820 m, sin exagerar la altura
const DEM_L = 22;
const dem = (() => {
  const n = TACANA_DEM.n;
  const b = atob(TACANA_DEM.alt);
  const a = new Uint16Array(n * n);
  for (let i = 0; i < n * n; i++) a[i] = b.charCodeAt(i * 2) | (b.charCodeAt(i * 2 + 1) << 8);
  const max = a.reduce((m, v) => Math.max(m, v), 0);
  const base = 700;
  // las orillas bajan suave hasta la selva para que no se vea el corte de la maqueta
  const borde = (x: number, z: number) => {
    const r = Math.max(Math.abs(x), Math.abs(z)) / (DEM_L / 2);
    const rr = Math.hypot(x, z) / (DEM_L / 2);
    const k = Math.min(1, Math.max(0, (1 - Math.max(r, rr * 0.92)) / 0.3));
    return k * k * (3 - 2 * k);
  };
  const altura = (x: number, z: number) => {
    const fx = (x / DEM_L + 0.5) * (n - 1);
    const fz = (z / DEM_L + 0.5) * (n - 1);
    if (fx < 0 || fz < 0 || fx > n - 1 || fz > n - 1) return 0;
    const c = Math.min(n - 2, Math.floor(fx));
    const r = Math.min(n - 2, Math.floor(fz));
    const u = fx - c;
    const v = fz - r;
    const m = (rr: number, cc: number) => a[rr * n + cc];
    const hm = m(r, c) * (1 - u) * (1 - v) + m(r, c + 1) * u * (1 - v) + m(r + 1, c) * (1 - u) * v + m(r + 1, c + 1) * u * v;
    return (Math.max(0, hm - base) / (max - base)) * ALTO_TACANA * borde(x, z);
  };
  const g = new THREE.PlaneGeometry(DEM_L, DEM_L, n - 1, n - 1);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, altura(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  const col: number[] = [];
  const C = (h: string) => new THREE.Color(h);
  const selvaBaja = C('#2c4a22');
  const selvaAlta = C('#3a5a2c');
  const niebla = C('#4a6236');
  const pino = C('#46553a');
  const pasto = C('#7a7350');
  const roca = C('#5a514a');
  const cumbre = C('#7a7068');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = pos.getY(i);
    const k = y / ALTO_TACANA;
    const inc = 1 - nor.getY(i); // 0 plano, más = empinado
    const ruido = rnd(Math.floor(x * 9) * 131 + Math.floor(z * 9)) * 0.5 + (Math.sin(x * 7.3 + z * 2.1) * Math.cos(z * 6.1 - x * 1.7) * 0.5 + 0.5) * 0.5;
    let c = selvaBaja.clone().lerp(selvaAlta, Math.min(1, k / 0.35));
    if (k > 0.35) c = selvaAlta.clone().lerp(niebla, Math.min(1, (k - 0.35) / 0.2));
    if (k > 0.55) c = niebla.clone().lerp(pino, Math.min(1, (k - 0.55) / 0.15));
    if (k > 0.72) c = pino.clone().lerp(pasto, Math.min(1, (k - 0.72) / 0.1));
    if (k > 0.82) c = pasto.clone().lerp(roca, Math.min(1, (k - 0.82) / 0.08));
    if (k > 0.92) c = roca.clone().lerp(cumbre, Math.min(1, (k - 0.92) / 0.08));
    // laderas empinadas: roca y tierra expuesta
    c.lerp(roca, Math.min(0.55, Math.max(0, inc - 0.18) * 1.6) * (k > 0.25 ? 1 : 0.4));
    c.multiplyScalar(0.82 + ruido * 0.32);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return { g, altura };
})();
// textura fina de copas de árboles y piedras para que de cerca no se vea liso
const detalleTex = lienzo(512, 512, (g) => {
  g.fillStyle = '#d8d8d8';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = rnd(i) * 512;
    const y = rnd(i * 3 + 1) * 512;
    const r = 1 + rnd(i * 7 + 2) * 4;
    const l = 150 + Math.floor(rnd(i * 11 + 3) * 105);
    g.fillStyle = `rgb(${l},${l},${l})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
});
if (detalleTex) {
  detalleTex.wrapS = detalleTex.wrapT = THREE.RepeatWrapping;
  detalleTex.repeat.set(40, 40);
}
const alturaVolcan = dem.altura;
// cañadas reales: desde la cima se sigue la bajada más empinada del relieve (por ahí corre la lava y el lodo)
const rutas = Array.from({ length: 9 }, (_, j) => {
  const a = j * AUREO + 0.3;
  let x = Math.cos(a) * 0.35;
  let z = Math.sin(a) * 0.35;
  const l: THREE.Vector3[] = [P(x, alturaVolcan(x, z) + 0.03, z)];
  for (let i = 0; i < 140; i++) {
    const e = 0.05;
    const gx = alturaVolcan(x + e, z) - alturaVolcan(x - e, z);
    const gz = alturaVolcan(x, z + e) - alturaVolcan(x, z - e);
    const gl = Math.hypot(gx, gz) || 1;
    // baja por la pendiente, con un poco de empuje hacia afuera para no quedarse atorada
    const ox = x / (Math.hypot(x, z) || 1);
    const oz = z / (Math.hypot(x, z) || 1);
    x += (-gx / gl) * 0.06 + ox * 0.02;
    z += (-gz / gl) * 0.06 + oz * 0.02;
    if (Math.hypot(x, z) > 9.5) break;
    if (i % 2 === 0) l.push(P(x, alturaVolcan(x, z) + 0.04, z));
  }
  return l;
});
const RioLava: React.FC<{ pts: THREE.Vector3[]; avance: number; t: number; lodo?: boolean; grosor?: number }> = ({ pts, avance, t, lodo, grosor = 0.07 }) => {
  const n = Math.max(2, Math.floor(pts.length * Math.min(1, avance)));
  if (avance <= 0.01 || n < 2) return null;
  const tramo = pts.slice(0, n);
  const fin = tramo[tramo.length - 1];
  return (
    <group>
      <mesh>
        <tubeGeometry args={[new THREE.CatmullRomCurve3(tramo), Math.max(8, n * 2), grosor, 6, false]} />
        {lodo ? <meshStandardMaterial color="#5a4632" roughness={0.35} /> : <meshBasicMaterial map={lavaFlujoTex} toneMapped={false} />}
      </mesh>
      {!lodo && <Brillo p={[fin.x, fin.y + 0.15, fin.z]} tam={1.2} color="#ff5a12" o={0.75 + Math.sin(t * 6) * 0.15} />}
      {!lodo && <Humo t={t} desde={fin} n={5} color="#6a5a50" sube={1.2} abre={0.3} vida={2} o={0.6} tam={0.6} />}
    </group>
  );
};

const Humo: React.FC<{ t: number; desde: THREE.Vector3; n: number; color: string; sube: number; abre: number; vida: number; o: number; tam: number; viento?: number }> = ({ t, desde, n, color, sube, abre, vida, o, tam, viento = 0.3 }) => {
  if (!humoTex || o <= 0) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const l = ((t / vida + i / n + rnd(i) * 0.1) % 1);
        const a = rnd(i * 3) * Math.PI * 2;
        return (
          <sprite key={i} position={[desde.x + Math.cos(a) * abre * l + viento * l * sube, desde.y + sube * l, desde.z + Math.sin(a) * abre * l]} scale={[tam * (0.4 + l * 1.6), tam * (0.4 + l * 1.6), 1]}>
            <spriteMaterial map={humoTex} color={color} transparent opacity={o * Math.min(1, l * 6) * (1 - l)} depthWrite={false} rotation={rnd(i * 13) * 6 + l * (rnd(i) > 0.5 ? 1.2 : -1.2)} />
          </sprite>
        );
      })}
    </group>
  );
};

const Bandera: React.FC<{ tex: THREE.Texture | null; p: THREE.Vector3; t: number; fase: number; grande?: boolean }> = ({ tex, p, t, fase, grande }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(0.9, 0.56, 16, 4), []);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 0.45;
    pos.setZ(i, Math.sin(x * 6 - t * 6 + fase) * 0.06 * x);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group position={p} scale={grande ? 2 : 1}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.2, 8]} />
        <meshStandardMaterial color="#d8d8d8" metalness={0.8} roughness={0.3} />
      </mesh>
      {tex && (
        <mesh geometry={geo} position={[0.45, 0.95, 0]}>
          <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
      )}
    </group>
  );
};

// ---------- bosque ligero: muchos arbolitos en una sola geometría (no pesa) ----------
const bosqueGeo = (pts: { x: number; y: number; z: number; s: number; c: THREE.Color }[]) => {
  const geos: THREE.BufferGeometry[] = [];
  const cono = new THREE.ConeGeometry(0.34, 1, 6, 1);
  cono.translate(0, 0.62, 0);
  const tronco = new THREE.CylinderGeometry(0.06, 0.08, 0.2, 4, 1);
  tronco.translate(0, 0.1, 0);
  pts.forEach((p) => {
    [cono, tronco].forEach((base, j) => {
      const g = base.clone();
      g.scale(p.s, p.s, p.s);
      g.translate(p.x, p.y, p.z);
      const c = j === 0 ? p.c : new THREE.Color('#4a3a2a');
      const col = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < g.attributes.position.count; i++) col.set([c.r, c.g, c.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.deleteAttribute('uv');
      geos.push(g);
    });
  });
  const total = geos.reduce((n, g) => n + g.attributes.position.count, 0);
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let o = 0;
  const idx: number[] = [];
  geos.forEach((g) => {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    col.set(g.attributes.color.array as Float32Array, o * 3);
    const ii = g.index!.array;
    for (let i = 0; i < ii.length; i++) idx.push(ii[i] + o);
    o += g.attributes.position.count;
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
};
const VERDES = ['#2f5a26', '#3a6a2c', '#27481f', '#466e30', '#33552a'].map((c) => new THREE.Color(c));

// ---------- frontera en el Tacaná: la brecha (franja sin árboles) en línea recta por la cima ----------
// Tratado de 1882: recta que pasa por la cima, rumbo aprox. NNO–SSE (Natural Earth 10m).
const RUMBO_FR = (330 * Math.PI) / 180;
const DIR_FR = { x: Math.sin(RUMBO_FR), z: -Math.cos(RUMBO_FR) }; // hacia el NNO (z negativo = norte)
const PERP_FR = { x: -DIR_FR.z, z: DIR_FR.x }; // hacia el ENE (Guatemala); el lado contrario es México
const distFrontera = (x: number, z: number) => x * PERP_FR.x + z * PERP_FR.z;
const brechaGeo = (largo: number) => {
  const n = 220;
  const pos: number[] = [];
  const idx: number[] = [];
  const ancho = 0.045;
  for (let i = 0; i <= n; i++) {
    const s = -largo + (2 * largo * i) / n;
    [-1, 1].forEach((lado) => {
      const x = DIR_FR.x * s + PERP_FR.x * lado * ancho;
      const z = DIR_FR.z * s + PERP_FR.z * lado * ancho;
      pos.push(x, alturaVolcan(x, z) + 0.012, z);
    });
    if (i < n) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const BRECHA_L = 9.5;
const brechaCompleta = brechaGeo(BRECHA_L);
const mojoneras = Array.from({ length: 15 }, (_, i) => {
  const s = (i - 7) * 1.25;
  const x = DIR_FR.x * s;
  const z = DIR_FR.z * s;
  return { s, p: P(x, alturaVolcan(x, z), z) };
});
// árboles en las laderas del Tacaná (bosque de niebla y pinos), sin tocar la brecha
const bosqueTacana = (() => {
  const pts: { x: number; y: number; z: number; s: number; c: THREE.Color }[] = [];
  for (let i = 0; pts.length < 3800 && i < 30000; i++) {
    const x = (rnd(i * 2.1 + 0.3) - 0.5) * 17;
    const z = (rnd(i * 3.7 + 0.9) - 0.5) * 17;
    const y = alturaVolcan(x, z);
    const k = y / ALTO_TACANA;
    if (k < 0.04 || k > 0.8) continue;
    if (Math.abs(distFrontera(x, z)) < 0.09) continue;
    if (Math.hypot(x, z) > 8.6) continue;
    // menos árboles muy arriba (pastizal) y en las laderas más empinadas
    const e = 0.04;
    const pend = Math.hypot(alturaVolcan(x + e, z) - alturaVolcan(x - e, z), alturaVolcan(x, z + e) - alturaVolcan(x, z - e)) / (2 * e);
    if (pend > 1.6 || rnd(i * 5.3) < k * 0.9) continue;
    const c = VERDES[Math.floor(rnd(i * 7.7) * VERDES.length)].clone();
    if (k > 0.55) c.lerp(new THREE.Color('#3c4a30'), 0.6); // pinos más oscuros arriba
    pts.push({ x, y: y - 0.01, z, s: 0.1 + rnd(i * 9.1) * 0.08, c });
  }
  return bosqueGeo(pts);
})();

// mar de nubes: algodón bajo la cima (las fotos desde el Tacaná)
const MarNubes: React.FC<{ t: number; centro: THREE.Vector3; rMin: number; rMax: number; y: number; n: number; o: number; tam: number; color?: string; plano?: boolean }> = ({ t, centro, rMin, rMax, y, n, o, tam, color = '#ffffff', plano }) => {
  if (!humoTex || o <= 0) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const a = i * AUREO + t * 0.008;
        const r = rMin + Math.sqrt(rnd(i * 4.1)) * (rMax - rMin);
        const yy = y + (rnd(i * 6.3) - 0.5) * tam * (plano ? 0.06 : 0.18);
        const s = tam * (0.7 + rnd(i * 2.9) * 0.7);
        return (
          <sprite key={i} position={[centro.x + Math.cos(a) * r, yy, centro.z + Math.sin(a) * r]} scale={[s * 1.6, s * (plano ? 0.32 : 0.75), 1]}>
            <spriteMaterial map={humoTex} color={i % 4 ? color : '#e6ecf4'} transparent opacity={o * (0.55 + rnd(i * 8.8) * 0.35)} depthWrite={false} rotation={rnd(i) * 0.4 - 0.2} />
          </sprite>
        );
      })}
    </group>
  );
};

// ---------- región Tacaná–Tajumulco: pueblos, frontera, bosques y nubes (relieve real) ----------
const REG_W = 32;
const REG_H = (REG_W * REGION.kmh) / REGION.kmw;
const REG_KM = REGION.kmw / REG_W; // km por unidad
const REG_EXAG = 1.7;
const region = (() => {
  const { nx, ny } = REGION;
  const b = atob(REGION.alt);
  const a = new Uint16Array(nx * ny);
  for (let i = 0; i < nx * ny; i++) a[i] = b.charCodeAt(i * 2) | (b.charCodeAt(i * 2 + 1) << 8);
  const metros = (x: number, z: number) => {
    const fx = Math.min(nx - 1.001, Math.max(0, (x / REG_W + 0.5) * (nx - 1)));
    const fz = Math.min(ny - 1.001, Math.max(0, (z / REG_H + 0.5) * (ny - 1)));
    const c = Math.floor(fx);
    const r = Math.floor(fz);
    const u = fx - c;
    const v = fz - r;
    const m = (rr: number, cc: number) => a[rr * nx + cc];
    return m(r, c) * (1 - u) * (1 - v) + m(r, c + 1) * u * (1 - v) + m(r + 1, c) * (1 - u) * v + m(r + 1, c + 1) * u * v;
  };
  const alto = (m: number) => (m / 1000 / REG_KM) * REG_EXAG;
  // las orillas bajan suave a la planicie para que no se vea el corte de la maqueta
  const orilla = (x: number, z: number) => {
    const d = Math.min(REG_W / 2 - Math.abs(x), REG_H / 2 - Math.abs(z));
    const k = Math.min(1, Math.max(0, d / 1.6));
    return k * k * (3 - 2 * k);
  };
  const altura = (x: number, z: number) => 0.1 + (alto(metros(x, z)) - 0.1) * orilla(x, z);
  const uv = (u: number, v: number) => {
    const x = (u - 0.5) * REG_W;
    const z = (v - 0.5) * REG_H;
    return P(x, altura(x, z), z);
  };
  const pueblos = Object.entries(REGION.pueblos).map(([nombre, [u, v, pais]]) => ({ nombre, pais: pais as string, p: uv(u as number, v as number) }));
  const radio: Record<string, number> = { Tapachula: 0.85, 'San Marcos': 0.55, Cacahoatán: 0.28, 'Tuxtla Chico': 0.26 };
  const g = new THREE.PlaneGeometry(REG_W, REG_H, nx - 1, ny - 1);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, altura(pos.getX(i), pos.getZ(i)));
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  const C = (h: string) => new THREE.Color(h);
  const campos = ['#6f8a3c', '#7d9446', '#5e7e34', '#8a9a52', '#668a3a', '#4f7a30'].map(C);
  const col: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const m = metros(x, z);
    const inc = 1 - nor.getY(i);
    const ruido = rnd(Math.floor(x * 14) * 977 + Math.floor(z * 14)) * 0.5 + 0.5;
    let c: THREE.Color;
    if (m < 700) c = campos[Math.floor(rnd(Math.floor(x * 2.2) * 313 + Math.floor(z * 2.6) * 7) * campos.length)].clone();
    else if (m < 1900) c = C('#3c6630').lerp(C('#2f5426'), (m - 700) / 1200);
    else if (m < 2900) c = C('#2f5426').lerp(C('#3e5a30'), (m - 1900) / 1000);
    else if (m < 3600) c = C('#3e5a30').lerp(C('#6e6a48'), (m - 2900) / 700);
    else c = C('#6e6a48').lerp(C('#7a7068'), Math.min(1, (m - 3600) / 500));
    // altiplano de San Marcos: milpas y potreros
    if (m > 2200 && m < 2700 && x > 4) c.lerp(campos[Math.floor(rnd(Math.floor(x * 3) * 11 + Math.floor(z * 3)) * campos.length)], 0.45);
    c.lerp(C('#5a514a'), Math.min(0.5, Math.max(0, inc - 0.25) * 1.3));
    pueblos.forEach((pb) => {
      const r = radio[pb.nombre] ?? 0.16;
      const d = Math.hypot(x - pb.p.x, z - pb.p.z) / r;
      if (d < 1) c.lerp(C(rnd(Math.floor(x * 40) * 31 + Math.floor(z * 40)) > 0.5 ? '#b8ab98' : '#9a8e80'), (1 - d * d) * 0.85);
    });
    c.multiplyScalar(0.85 + ruido * 0.25);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const tacana = uv(REGION.cimas.tacana[0], REGION.cimas.tacana[1]);
  const tajumulco = uv(REGION.cimas.tajumulco[0], REGION.cimas.tajumulco[1]);
  const frontera = REGION.frontera.map(([u, v]) => uv(u, v).add(P(0, 0.05, 0)));
  // árboles: cafetales y bosques en las laderas, nada en pueblos ni en la brecha
  const pts: { x: number; y: number; z: number; s: number; c: THREE.Color }[] = [];
  for (let i = 0; pts.length < 2600 && i < 30000; i++) {
    const x = (rnd(i * 1.7 + 0.11) - 0.5) * REG_W * 0.98;
    const z = (rnd(i * 2.3 + 0.57) - 0.5) * REG_H * 0.98;
    const m = metros(x, z);
    if (m < 650 || m > 3500) continue;
    if (pueblos.some((pb) => Math.hypot(x - pb.p.x, z - pb.p.z) < (radio[pb.nombre] ?? 0.16) * 1.3)) continue;
    if (rnd(i * 3.3) < (m > 2900 ? 0.6 : 0.15)) continue;
    const c = VERDES[Math.floor(rnd(i * 5.9) * VERDES.length)].clone();
    pts.push({ x, y: altura(x, z) - 0.01, z, s: 0.14 + rnd(i * 4.4) * 0.1, c });
  }
  return { g, altura, uv, pueblos, tacana, tajumulco, frontera, bosque: bosqueGeo(pts) };
})();

const RegionTacana: React.FC<{ t: number; trazo: number; pueblosO: number; paisesO: { mx: number; gt: number }; nubes: number; cimasO: number; soloTajumulco?: boolean; tex: Record<string, THREE.Texture | null> }> = ({ t, trazo, pueblosO, paisesO, nubes, cimasO, soloTajumulco, tex }) => {
  const banderas = useMemo(() => ({ mx: bandera('mx'), gt: bandera('gt') }), []);
  // la línea se dibuja desde la cima hacia los dos lados
  const iCima = region.frontera.reduce((b, p, i) => (p.distanceTo(region.tacana) < region.frontera[b].distanceTo(region.tacana) ? i : b), 0);
  const n = region.frontera.length;
  const a0 = Math.max(0, Math.round(iCima - trazo * iCima));
  const a1 = Math.min(n - 1, Math.round(iCima + trazo * (n - 1 - iCima)));
  const tramo = region.frontera.slice(a0, a1 + 1);
  return (
    <group>
      <mesh geometry={region.g} receiveShadow castShadow>
        <meshStandardMaterial vertexColors map={detalleTex} roughness={0.95} envMapIntensity={0.2} />
      </mesh>
      <mesh geometry={region.bosque} castShadow>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </mesh>
      {/* fuera de la maqueta: el horizonte */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.09, 0]}>
        <ringGeometry args={[REG_H / 2 - 0.3, 160, 64]} />
        <meshStandardMaterial color={new THREE.Color("#5e7a40").lerp(new THREE.Color("#e2e9ef"), nubes)} roughness={1} />
      </mesh>
      {tramo.length > 1 && (
        <>
          <mesh>
            <tubeGeometry args={[new THREE.CatmullRomCurve3(tramo), tramo.length * 3, 0.05, 6, false]} />
            <meshBasicMaterial color="#ffe14d" toneMapped={false} />
          </mesh>
          <mesh>
            <tubeGeometry args={[new THREE.CatmullRomCurve3(tramo), tramo.length * 3, 0.14, 6, false]} />
            <meshBasicMaterial color="#ffd23a" transparent opacity={0.28} toneMapped={false} depthWrite={false} />
          </mesh>
        </>
      )}
      {/* la línea también se ve "invisible": un brillo que corre por ella */}
      {trazo >= 1 && (
        <Brillo p={region.frontera[Math.floor(((t * 0.25) % 1) * (n - 1))].toArray() as [number, number, number]} tam={1.2} color="#fff2a0" o={0.8} />
      )}
      {paisesO.mx > 0 && (
        <>
          <Bandera grande tex={banderas.mx} p={region.tacana.clone().add(P(-4.2, -2.2, 1.5)).setY(region.altura(region.tacana.x - 4.2, region.tacana.z + 1.5))} t={t} fase={0} />
          <Etiqueta tex={tex.mx} position={region.uv(0.22, 0.42).add(P(0, 2.2, 0))} alto={1.0} o={paisesO.mx} />
        </>
      )}
      {paisesO.gt > 0 && (
        <>
          <Bandera grande tex={banderas.gt} p={region.tacana.clone().add(P(3.6, 0, -1.6)).setY(region.altura(region.tacana.x + 3.6, region.tacana.z - 1.6))} t={t} fase={1.3} />
          <Etiqueta tex={tex.gt} position={region.uv(0.7, 0.38).add(P(0, 2.4, 0))} alto={1.0} o={paisesO.gt} />
        </>
      )}
      {region.pueblos.map((pb, i) => {
        const o = Math.min(1, Math.max(0, pueblosO * 1.6 - i * 0.09));
        if (o <= 0) return null;
        const alto = pb.nombre === 'Tapachula' || pb.nombre === 'San Marcos' ? 0.62 : 0.5;
        return (
          <group key={pb.nombre}>
            <mesh position={[pb.p.x, pb.p.y + 0.35 * o, pb.p.z]}>
              <cylinderGeometry args={[0.02, 0.02, 0.7 * o, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh position={[pb.p.x, pb.p.y + 0.75 * o, pb.p.z]}>
              <sphereGeometry args={[0.11, 16, 12]} />
              <meshStandardMaterial color={pb.pais === 'mx' ? '#e0262f' : '#2f7fd0'} emissive={pb.pais === 'mx' ? '#801010' : '#103a80'} roughness={0.4} />
            </mesh>
            <Etiqueta tex={tex[pb.nombre]} position={[pb.p.x, pb.p.y + 1.25, pb.p.z]} alto={alto} o={o} />
          </group>
        );
      })}
      <Etiqueta tex={tex.tacanaR} position={region.tacana.clone().add(P(0, 1.2, 0))} alto={0.7} o={soloTajumulco ? 0 : cimasO} />
      <Etiqueta tex={tex.tajumulco} position={region.tajumulco.clone().add(P(0, 0.75, 0))} alto={0.5} o={cimasO} />
      <MarNubes t={t} centro={P(0, 0, 0)} rMin={0} rMax={17} y={(2300 / 1000 / REG_KM) * REG_EXAG} n={220} o={nubes} tam={2.2} plano />
      <MarNubes t={t + 7} centro={P(0, 0, 0)} rMin={REG_H / 2 - 1} rMax={45} y={0.25} n={160} o={nubes} tam={4.5} plano />
    </group>
  );
};

const VolcanReal: React.FC<{ t: number; brasa: number; frontera: number; nube: number; flujos: number; vapor: number; fumarolas: number; lodo: number; texMx?: THREE.Texture | null; texGt?: THREE.Texture | null }> = ({ t, brasa, frontera, nube, flujos, vapor, fumarolas, lodo, texMx = null, texGt = null }) => {
  const banderas = useMemo(() => ({ mx: bandera('mx'), gt: bandera('gt') }), []);
  // la brecha se abre desde la cima hacia los dos lados
  const largo = BRECHA_L * frontera;
  const brecha = useMemo(() => brechaCompleta.clone(), []);
  if (frontera > 0) {
    const n = brecha.index!.count / 6;
    const visibles = Math.round(((largo / BRECHA_L) * n) / 2);
    brecha.setDrawRange((Math.floor(n / 2) - visibles) * 6, visibles * 12);
  }
  const mxP = P(PERP_FR.x * -1.15 + 0.2, 0, PERP_FR.z * -1.15 + 0.9);
  const gtP = P(PERP_FR.x * 1.15 + 0.2, 0, PERP_FR.z * 1.15 + 0.9);
  const cima = P(0, ALTO_TACANA, 0);
  return (
    <group>
      <mesh geometry={dem.g} castShadow receiveShadow>
        <meshStandardMaterial vertexColors map={detalleTex} roughness={0.95} envMapIntensity={0.2} />
      </mesh>
      {/* la selva alrededor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[80, 64]} />
        <meshStandardMaterial map={selvaTex} color="#9ab080" roughness={0.95} />
      </mesh>
      {/* brasa en el cráter: está vivo */}
      {brasa > 0 && (
        <>
          <Brillo p={[0, ALTO_TACANA + 0.05, 0]} tam={1.1} color="#ff5a12" o={brasa * (0.55 + Math.sin(t * 5) * 0.2)} />
          <Humo t={t} desde={P(0, ALTO_TACANA, 0)} n={10} color="#d8d0c8" sube={1.4} abre={0.3} vida={3} o={brasa * 0.5} tam={0.6} viento={0.5} />
          <pointLight position={[0, ALTO_TACANA + 0.4, 0]} color="#ff6a1a" intensity={brasa * 25} distance={6} />
        </>
      )}
      {/* bosque ligero en las laderas */}
      <mesh geometry={bosqueTacana} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} />
      </mesh>
      {/* frontera México | Guatemala: la brecha sin árboles y las mojoneras blancas */}
      {frontera > 0 && (
        <>
          <mesh geometry={brecha} receiveShadow>
            <meshStandardMaterial color="#9fbf6a" roughness={0.95} polygonOffset polygonOffsetFactor={-2} />
          </mesh>
          {mojoneras.map((m, i) =>
            Math.abs(m.s) <= largo ? (
              <mesh key={i} position={[m.p.x, m.p.y + (m.s === 0 ? 0.09 : 0.05), m.p.z]}>
                <boxGeometry args={m.s === 0 ? [0.06, 0.18, 0.06] : [0.035, 0.1, 0.035]} />
                <meshStandardMaterial color="#f4f4f0" emissive="#555" roughness={0.6} />
              </mesh>
            ) : null,
          )}
        </>
      )}
      {frontera > 0.6 && (
        <>
          <Bandera tex={banderas.mx} p={P(mxP.x, alturaVolcan(mxP.x, mxP.z), mxP.z)} t={t} fase={0} />
          <Bandera tex={banderas.gt} p={P(gtP.x, alturaVolcan(gtP.x, gtP.z), gtP.z)} t={t} fase={1.3} />
          <Etiqueta tex={texMx} position={P(mxP.x, alturaVolcan(mxP.x, mxP.z) + 1.55, mxP.z)} alto={0.36} o={Math.min(1, (frontera - 0.6) * 4)} />
          <Etiqueta tex={texGt} position={P(gtP.x, alturaVolcan(gtP.x, gtP.z) + 1.55, gtP.z)} alto={0.36} o={Math.min(1, (frontera - 0.6) * 4)} />
        </>
      )}
      {/* erupción fuerte: columna de ceniza y nubes de fuego bajando */}
      <Humo t={t} desde={cima} n={45} color="#4a403a" sube={8} abre={2} vida={3.5} o={nube} tam={2.8} viento={0.7} />
      {flujos > 0 &&
        Array.from({ length: 8 }, (_, j) => {
          const a = j * AUREO;
          return Array.from({ length: 6 }, (_, i) => {
            const l = ((t * 0.35 + i / 6 + j * 0.13) % 1) * flujos;
            const r = 0.4 + l * 7;
            const x = Math.cos(a) * r;
            const z = Math.sin(a) * r;
            return humoTex ? (
              <sprite key={`${j}-${i}`} position={[x, alturaVolcan(x, z) + 0.3, z]} scale={[0.9 + l * 1.6, 0.6 + l, 1]}>
                <spriteMaterial map={humoTex} color={l < 0.4 ? '#ffb070' : '#a06a50'} transparent opacity={0.85 * (1 - l)} depthWrite={false} toneMapped={false} />
              </sprite>
            ) : null;
          });
        })}
      {flujos > 0 && rutas.map((r, j) => <RioLava key={j} pts={r} avance={flujos * (0.6 + rnd(j * 3) * 0.4)} t={t + j} />)}
      {nube > 0 &&
        Array.from({ length: 40 }, (_, i) => {
          const l = (t * 0.8 + rnd(i)) % 1;
          const a = rnd(i * 5) * Math.PI * 2;
          const v = 1 + rnd(i * 7) * 2;
          return <Brillo key={i} p={[Math.cos(a) * v * l * 1.5, ALTO_TACANA + v * 2.2 * l - 3.2 * l * l, Math.sin(a) * v * l * 1.5]} tam={0.25} color={i % 3 ? '#ff8a2a' : '#ffe08a'} o={nube * (1 - l)} />;
        })}
      {nube > 0 && <Brillo p={[0, ALTO_TACANA + 0.3, 0]} tam={3.5} color="#ff4a0a" o={nube * (0.7 + Math.sin(t * 7) * 0.15)} />}
      {nube > 0 && <pointLight position={[0, ALTO_TACANA + 1, 0]} color="#ff5a1a" intensity={nube * 40} distance={14} />}
      {/* 1986: explosión de vapor en el flanco noroeste, a 3,800 m */}
      <Humo t={t} desde={P(-0.25, ALTO_TACANA * 0.93, -0.3)} n={14} color="#f2f2f2" sube={1.6} abre={0.5} vida={2.2} o={vapor} tam={0.8} />
      {/* fumarolas a 3,600 m */}
      {[0, 1, 2].map((i) => (
        <Humo key={i} t={t + i * 0.7} desde={P(-0.6 + i * 0.25, ALTO_TACANA * 0.87, 0.5 + i * 0.1)} n={8} color="#ffffff" sube={0.9} abre={0.15} vida={2.6} o={fumarolas * 0.8} tam={0.35} viento={0.4} />
      ))}
      {/* lodo volcánico bajando por las cañadas hacia los valles */}
      {lodo > 0 && rutas.map((r, j) => <RioLava key={j} pts={r} avance={lodo * (0.7 + rnd(j) * 0.3)} t={t} lodo grosor={0.04} />)}
    </group>
  );
};

// ---------- 2D ----------
const Sello: React.FC<{ t: number; desde: number; hasta: number; top: number; size: number; color?: string; fondo?: string; giro?: number; children: React.ReactNode }> = ({
  t,
  desde,
  hasta,
  top,
  size,
  color = CREMA,
  fondo,
  giro = -2,
  children,
}) => {
  if (t < desde || t > hasta + 0.3) return null;
  const e = interpolate(t, [desde, desde + 0.28], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2.2)) });
  const s = avance(t, hasta, 0.25);
  return (
    <div style={{ position: 'absolute', left: 30, right: 30, top, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
      <div
        style={{
          fontFamily: TITULO,
          fontSize: size,
          lineHeight: 0.95,
          color,
          textAlign: 'center',
          letterSpacing: size * 0.03,
          padding: fondo ? `${size * 0.12}px ${size * 0.3}px ${size * 0.05}px` : 0,
          background: fondo,
          borderRadius: size * 0.12,
          textShadow: fondo ? undefined : `0 ${size * 0.05}px ${size * 0.25}px rgba(0,0,0,.8)`,
          boxShadow: fondo ? `0 ${size * 0.1}px ${size * 0.4}px rgba(0,0,0,.45)` : undefined,
          opacity: e * (1 - s),
          transform: `rotate(${giro}deg) scale(${(0.4 + 0.6 * e) * (1 + s * 0.2)})`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

// grupos de 3 palabras que no cruzan de una línea a otra: si no, la cuenta regresiva dejaba ver la respuesta
const Subtitulos: React.FC<{ t: number; palabras: Tiempos['palabras']; inicios: number[]; hasta: number; top: number; size: number }> = ({ t, palabras, inicios, hasta, top, size }) => {
  if (t >= hasta || !palabras.length) return null;
  const i = palabras.findIndex((p, j) => t >= p.t && (j === palabras.length - 1 || t < palabras[j + 1].t));
  if (i < 0) return null;
  const linea = (p: { t: number }) => inicios.filter((x) => p.t >= x - 0.1).length;
  const li = linea(palabras[i]);
  const ini = palabras.findIndex((p) => linea(p) === li);
  const g = ini + Math.floor((i - ini) / 3) * 3;
  const grupo = palabras.slice(g, g + 3).filter((p) => linea(p) === li);
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', columnGap: size * 0.35 }}>
      {grupo.map((p, j) => {
        const activa = g + j === i;
        const dicha = g + j <= i;
        const pop = activa ? interpolate(t - p.t, [0, 0.12, 0.25], [0.85, 1.08, 1], { extrapolateRight: 'clamp' }) : 1;
        return (
          <span
            key={g + j}
            style={{
              fontFamily: TITULO,
              fontSize: size,
              color: activa ? ORO : dicha ? '#ffffff' : 'rgba(255,255,255,.55)',
              transform: `scale(${pop})`,
              display: 'inline-block',
              WebkitTextStroke: `${size * 0.05}px rgba(0,0,0,.85)`,
              paintOrder: 'stroke fill',
              textShadow: `0 ${size * 0.06}px ${size * 0.2}px rgba(0,0,0,.6)`,
            }}
          >
            {p.w.toUpperCase()}
          </span>
        );
      })}
    </div>
  );
};

// regla de profundidad / altura a un lado
const Regla: React.FC<{ valor: string; sub: string; o: number; u: number; top: number }> = ({ valor, sub, o, u, top }) =>
  o > 0 ? (
    <div style={{ position: 'absolute', right: 40 * u, top, opacity: o, textAlign: 'right', fontFamily: TITULO, color: CREMA, textShadow: '0 4px 18px rgba(0,0,0,.8)' }}>
      <div style={{ fontSize: 120 * u, color: ORO, lineHeight: 0.9 }}>{valor}</div>
      <div style={{ fontSize: 46 * u, letterSpacing: 2 }}>{sub}</div>
    </div>
  ) : null;

// ---------- video ----------

// Botones animados al final: Seguir, Me gusta y Comenta (una mano los toca uno por uno)
const BotonesFinal: React.FC<{ t: number; desde: number; u: number; w: number; h: number; hor: boolean }> = ({ t, desde, u, w, h, hor }) => {
  if (t < desde) return null;
  const l = t - desde;
  const entra = avance(l, 0, 0.5);
  const toques = [0.9, 1.9, 2.9];
  const boton = (i: number) => {
    const tocado = l > toques[i];
    const pop = Math.max(0, 1 - Math.abs(l - toques[i]) * 4);
    return { tocado, escala: 1 + pop * 0.18 - (Math.abs(l - toques[i]) < 0.08 ? 0.08 : 0) };
  };
  const items = [
    { icono: '➕', texto: 'SEGUIR', hecho: '✓ SIGUIENDO', color: '#fe2c55' },
    { icono: '🤍', texto: 'ME GUSTA', hecho: '❤️ ¡GRACIAS!', color: '#ff4d6d' },
    { icono: '💬', texto: 'COMENTA', hecho: '💬 ¡TE LEEMOS!', color: '#25a3ff' },
  ];
  const tam = (hor ? 34 : 40) * u;
  const i = toques.findIndex((x) => l < x + 0.35);
  const actual = i < 0 ? 2 : i;
  const mano = Math.min(1, Math.max(0, (l - 0.4) / 0.4));
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: h * (hor ? 0.05 : 0.07), display: 'flex', justifyContent: 'center', gap: 18 * u, opacity: entra, transform: `translateY(${(1 - entra) * 60 * u}px)` }}>
      {items.map((it, k) => {
        const b = boton(k);
        return (
          <div key={k} style={{ position: 'relative', fontFamily: TITULO, fontSize: tam, letterSpacing: 2 * u, color: '#fff', background: b.tocado ? 'rgba(20,20,20,.85)' : it.color, border: `${3 * u}px solid ${b.tocado ? it.color : '#fff'}`, borderRadius: 60 * u, padding: `${14 * u}px ${26 * u}px ${8 * u}px`, transform: `scale(${b.escala})`, boxShadow: `0 ${8 * u}px ${24 * u}px rgba(0,0,0,.45)` }}>
            {b.tocado ? it.hecho : `${it.icono} ${it.texto}`}
            {k === actual && mano > 0 && (
              <div style={{ position: 'absolute', right: -10 * u, bottom: -46 * u, fontSize: 64 * u, transform: `translateY(${Math.abs(l - toques[k]) < 0.12 ? 6 * u : 0}px)`, opacity: mano }}>👆</div>
            )}
          </div>
        );
      })}
      <div style={{ position: 'absolute', width: w, height: 1 }} />
    </div>
  );
};

// Episodios de la serie: qué escena del mundo 3D va con cada línea de la voz y qué rótulos salen.
type Rotulo = { l: number; w?: string; texto: string; fondo?: string; color?: string; big?: boolean; fila?: number; giro?: number; gigante?: boolean };
export type Episodio = { orden: number[]; rotulos: Rotulo[]; tomas?: number[]; ruta?: boolean; leyenda?: boolean; capital?: boolean; iximche?: boolean; lago?: boolean; pipil?: boolean; final?: boolean; mundos?: (string | null)[]; brasa?: boolean; vuelo?: (keyof typeof VUELO | null)[]; rebobinar?: boolean; lugares?: (Parada | null)[] };
// vuelo de dron sobre Chiapas en relieve (escena 15): a qué punto va la cámara en cada línea de la voz
const VUELO = {
  arriba: { uv: [0.45, 0.5], off: [0.0, 9.5, 6.5], etiqueta: 'chiapas' },
  palenque: { uv: [0.57, 0.19], off: [-1.2, 2.4, 3.2], etiqueta: 'palenque' },
  sumidero: { uv: [0.325, 0.36], off: [-1.1, 1.5, 2.2], etiqueta: 'sumidero' },
  sierra: { uv: [0.4, 0.62], off: [-2.6, 1.6, 2.6], etiqueta: 'sierra' },
  tacana: { uv: [0.5398, 0.7868], off: [-0.8, 1.2, 2.1], etiqueta: 'tacana' },
  soconusco: { uv: [0.49, 0.86], off: [-1.6, 1.6, 2.4], etiqueta: 'soconusco' },
  izapa: { uv: [0.5227, 0.8403], off: [-1.3, 2.1, 2.8], etiqueta: 'izapa' },
} as const;
const FIN = (n: number) => ({ w: 'continuará', texto: `CONTINUARÁ… PARTE ${n} DE 15`, fondo: '#111', fila: 2 });
export const EPISODIOS: Episodio[] = [
  {
    orden: [0, 1, 2, 3, 4, 5, 6, 7, 11],
    brasa: true,
    rotulos: [
      { l: 0, w: 'tacaná', texto: 'TACANÁ', big: true },
      { l: 0, w: 'fuego', texto: '🔥 CASA DE FUEGO', fondo: '#9b1c23', fila: 1, giro: 2 },
      { l: 1, w: 'vivo', texto: '¡TODAVÍA ESTÁ VIVO!', color: '#ffb070', big: true },
      { l: 2, texto: '🌊 TODO EMPEZÓ BAJO EL MAR', fondo: 'rgba(10,20,40,.8)' },
      { l: 3, w: 'magma', texto: 'LA ROCA SE FUNDE: MAGMA', fondo: '#7a1c0c' },
      { l: 4, w: 'reventar', texto: '¡ERUPCIÓN!', color: '#ffb070', big: true, giro: -4 },
      { l: 5, w: 'estratovolcán', texto: 'ESTRATOVOLCÁN · CAPA SOBRE CAPA', fondo: '#3a2a20' },
      { l: 7, w: 'países', texto: '¿QUÉ DOS PAÍSES? 👇', fondo: '#9b1c23' },
      { l: 7, ...FIN(1) },
      { l: 8, w: 'rambután', texto: 'AQUÍ CRECE NUESTRO RAMBUTÁN', fondo: '#133621' },
    ],
  },
  {
    orden: [7, 6, 14, 6, 14, 0, 11, 1, 11],
    rotulos: [
      { l: 0, w: 'dos', texto: '¿DOS PAÍSES A LA VEZ?', big: true, color: '#ffd84d' },
      { l: 1, w: 'segundo', texto: '2º PICO MÁS ALTO DE CENTROAMÉRICA', fondo: '#133621', fila: 1 },
      { l: 2, w: 'chiapas', texto: '🇲🇽 CHIAPAS, MÉXICO', fondo: '#006847' },
      { l: 2, w: 'guatemala', texto: 'SAN MARCOS, GUATEMALA 🇬🇹', fondo: '#4997d0', fila: 1, giro: 2 },
      { l: 3, w: 'diez', texto: '⛰️ UNAS 10 HORAS DE SUBIDA', fondo: '#3a2a20' },
      { l: 4, w: 'tajumulco', texto: 'SE VE EL TAJUMULCO, EL MÁS ALTO DE CENTROAMÉRICA', fondo: '#2a3a4a' },
      { l: 5, w: 'reserva', texto: '🌳 RESERVA DE LA BIOSFERA', fondo: '#133621' },
      { l: 6, w: 'soconusco', texto: '🌱 EL SOCONUSCO', fondo: '#133621' },
      { l: 7, w: 'dormido', texto: 'NO ESTÁ DORMIDO…', color: '#ffb070', big: true },
      { l: 7, w: 'despertó', texto: '¿CUÁNDO DESPERTÓ? 👇', fondo: '#9b1c23', fila: 1 },
      { l: 7, ...FIN(2) },
    ],
  },
  {
    orden: [8, 8, 1, 9, 9, 9, 0, 10, 11],
    brasa: true,
    rotulos: [
      { l: 0, w: 'años', texto: 'HACE CASI 2,000 AÑOS', fondo: '#7a1c0c', big: true },
      { l: 1, w: 'ceniza', texto: 'CENIZA · ROCA ARDIENTE · GAS', fondo: '#3a2a20' },
      { l: 2, w: 'apagó', texto: '…PERO NUNCA SE APAGÓ', color: '#ffb070', big: true },
      { l: 3, texto: '1855 · 1878 · 1949', fondo: '#2a3a4a' },
      { l: 3, w: 'vapor', texto: 'EXPLOSIONES DE VAPOR', fondo: '#555', fila: 1 },
      { l: 4, w: 'mayo', texto: '8 DE MAYO DE 1986', fondo: '#2a3a4a' },
      { l: 4, w: 'boca', texto: 'UNA BOCA NUEVA A 3,800 M', fondo: '#7a1c0c', fila: 1 },
      { l: 5, w: 'fumarolas', texto: '♨️ FUMAROLAS A 3,600 M', fondo: '#2a3a4a' },
      { l: 5, w: 'termales', texto: 'AGUAS TERMALES', fondo: '#1d6a9a', fila: 1, giro: 2 },
      { l: 6, w: 'vigilan', texto: '🔭 VIGILADO DÍA Y NOCHE', fondo: '#2a3a4a' },
      { l: 7, w: 'vida', texto: 'EL FUEGO QUE LE DIO VIDA AL SOCONUSCO', fondo: '#133621' },
      { l: 7, ...FIN(3) },
    ],
  },
  {
    orden: [1, 8, 10, 10, 10, 10, 11, 11, 12, 11],
    brasa: true,
    rotulos: [
      { l: 0, w: 'silencio', texto: 'DESPUÉS DEL FUEGO… SILENCIO', fondo: '#222' },
      { l: 1, w: 'ceniza', texto: 'LA CENIZA LO CUBRIÓ TODO', fondo: '#3a2a20' },
      { l: 2, w: 'lluvia', texto: '🌧️ LLEGÓ LA LLUVIA', fondo: '#2a3a4a', big: true },
      { l: 3, w: 'ríos', texto: 'LOS RÍOS BAJARON CENIZA Y LODO', fondo: '#5a4632' },
      { l: 4, w: 'volcánico', texto: 'SUELO VOLCÁNICO: DE LOS MÁS FÉRTILES', fondo: '#133621' },
      { l: 5, w: 'lluviosas', texto: 'DE LAS REGIONES MÁS LLUVIOSAS DE MÉXICO', fondo: '#2a3a4a' },
      { l: 6, w: 'rambután', texto: '¡Y RAMBUTÁN!', color: '#ff6b74', big: true },
      { l: 7, w: 'fruta', texto: 'DEL FUEGO… A LA FRUTA', fondo: '#9b1c23' },
      { l: 8, w: 'primeros', texto: '¿QUIÉNES FUERON LOS PRIMEROS? 👇', fondo: '#133621' },
      { l: 8, ...FIN(4) },
    ],
  },
  {
    orden: [15, 15, 15, 15, 15, 15, 11, 15, 11],
    vuelo: ['arriba', 'palenque', 'sumidero', 'sierra', 'tacana', 'soconusco', null, 'izapa', null],
    rotulos: [
      { l: 0, w: 'sabías', texto: '¿DEL MAR A 4,000 M?', big: true, color: '#ffd84d' },
      { l: 0, w: 'km', texto: 'EN MENOS DE 100 KM 🤯', fondo: '#9b1c23', fila: 2, giro: 2 },
      { l: 0, w: 'despegamos', texto: '🚁 ¡DESPEGAMOS!', big: true, color: '#ffd84d' },
      { l: 0, w: 'reales', texto: 'CHIAPAS EN 3D · ALTURAS REALES', fondo: '#133621', fila: 2 },
      { l: 1, w: 'palenque', texto: '🗿 PALENQUE', fondo: '#3a2a20', big: true },
      { l: 1, w: 'mayas', texto: 'CIUDAD MAYA FAMOSA EN TODO EL MUNDO', fondo: '#133621', fila: 1 },
      { l: 2, w: 'sumidero', texto: 'CAÑÓN DEL SUMIDERO', fondo: '#2a3a4a' },
      { l: 2, w: 'paredes', texto: 'PAREDES DE MÁS DE 1,000 M', fondo: '#3a2a20', fila: 1 },
      { l: 2, w: 'grijalva', texto: '🌊 RÍO GRIJALVA', fondo: '#1d6a9a', fila: 1, giro: 2 },
      { l: 3, w: 'sierra', texto: '⛰️ SIERRA MADRE DE CHIAPAS', fondo: '#133621' },
      { l: 3, w: 'espina', texto: 'LA ESPINA DORSAL DEL ESTADO', fondo: '#3a2a20', fila: 1 },
      { l: 4, w: 'tacaná', texto: '🌋 TACANÁ', fondo: '#7a1c0c', big: true },
      { l: 4, w: '060', texto: '4,060 M · EL TECHO DE CHIAPAS', fondo: '#3a2a20', fila: 1 },
      { l: 5, w: 'soconusco', texto: '🌱 EL SOCONUSCO', fondo: '#133621' },
      { l: 5, w: 'costa', texto: '❄️ DEL FRÍO… AL CALOR 🌴', fondo: '#2a3a4a', fila: 1 },
      { l: 6, w: 'rambután', texto: '¡Y NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true },
      { l: 7, w: 'primeros', texto: '¿QUIÉNES FUERON LOS PRIMEROS? 👇', fondo: '#133621' },
      { l: 7, ...FIN(5) },
    ],
  },
  // parte 6: Izapa, contada desde el final (mediodía cenital) y de regreso al principio
  {
    orden: [16, 16, 16, 16, 16, 16, 11, 16, 11],
    rebobinar: true,
    rotulos: [
      { l: 0, w: 'mediodía', texto: '☀️ MEDIODÍA', big: true, color: '#ffd84d' },
      { l: 0, w: 'desaparece', texto: '¡LA SOMBRA DESAPARECE! 😱', fondo: '#9b1c23', fila: 2, giro: 2 },
      { l: 0, w: '260', texto: '🌞 CALENDARIO DE 260 DÍAS', fondo: '#133621', fila: 2 },
      { l: 1, w: 'principio', texto: '⏪ VAMOS AL PRINCIPIO', big: true, color: '#fff' },
      { l: 2, w: '500', texto: 'HACE 3,500 AÑOS', fondo: '#3a2a20', big: true },
      { l: 2, w: 'izapa', texto: '🗿 IZAPA · TUXTLA CHICO', fondo: '#133621', fila: 2 },
      { l: 3, w: '100', texto: '+100 MONTÍCULOS', fondo: '#3a2a20', big: true },
      { l: 3, w: 'río', texto: 'TIERRA Y PIEDRA DE RÍO', fondo: '#2a3a4a', fila: 2 },
      { l: 4, w: '80', texto: '+80 ESTELAS TALLADAS', fondo: '#3a2a20' },
      { l: 4, w: 'vida', texto: '🌳 EL ÁRBOL DE LA VIDA', fondo: '#133621', fila: 1, giro: 2 },
      { l: 5, w: 'abril', texto: '☀️ FINALES DE ABRIL', fondo: '#7a1c0c' },
      { l: 5, w: 'agosto', texto: '☀️ MEDIADOS DE AGOSTO', fondo: '#7a1c0c', fila: 1 },
      { l: 5, w: '260', texto: '= 260 DÍAS 🤯', big: true, color: '#ffd84d', fila: 2 },
      { l: 6, w: 'olmecas', texto: 'OLMECAS ➜ IZAPA ➜ MAYAS', fondo: '#3a2a20' },
      { l: 6, w: 'rambután', texto: '¡A MINUTOS DE NUESTRO RAMBUTÁN!', color: '#ff6b74', fila: 1 },
      { l: 7, w: 'mokaya', texto: '¿QUIÉNES ERAN LOS MOKAYA? 👇', fondo: '#133621' },
      { l: 7, ...FIN(6) },
    ],
  },
  // parte 7: los mokaya, la costa y el juego de pelota de Paso de la Amada
  {
    orden: [17, 17, 17, 17, 17, 17, 11, 17, 11],
    rotulos: [
      { l: 0, w: 'canchas', texto: '🏟️ JUEGO DE PELOTA', big: true, color: '#ffd84d' },
      { l: 0, w: 'cuatrocientos', texto: 'HACE 3,400 AÑOS 🤯', fondo: '#9b1c23', fila: 2, giro: 2 },
      { l: 1, w: 'mokaya', texto: '🌽 LOS MOKAYA', fondo: '#3a2a20', big: true },
      { l: 1, w: 'gente', texto: '“LA GENTE DEL MAÍZ”', fondo: '#133621', fila: 2 },
      { l: 2, w: 'manglar', texto: '🦐 ESTEROS Y MANGLAR', fondo: '#1d6a9a' },
      { l: 2, w: 'sembraban', texto: '🌽 Y SU MILPA', fondo: '#133621', fila: 1, giro: 2 },
      { l: 3, w: 'barro', texto: '🏺 DE LAS PRIMERAS OLLAS', fondo: '#7a1c0c' },
      { l: 3, w: 'pulidas', texto: 'PULIDAS Y PINTADAS', fondo: '#3a2a20', fila: 1 },
      { l: 4, w: 'cacao', texto: '🍫 ¡RESTOS DE CACAO!', big: true, color: '#ffd84d' },
      { l: 4, w: 'antiguos', texto: 'DE LOS MÁS ANTIGUOS', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'amada', texto: 'PASO DE LA AMADA', fondo: '#3a2a20' },
      { l: 5, w: 'ochenta', texto: '📏 ~80 M DE LARGO', fondo: '#133621', fila: 1 },
      { l: 5, w: 'hule', texto: '⚫ PELOTA DE HULE', fondo: '#111', fila: 2, giro: 2 },
      { l: 6, w: 'rambután', texto: '¡Y NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true },
      { l: 7, w: 'mexicas', texto: '¿QUÉ PRECIO LE PUSIERON? 👇', fondo: '#133621' },
      { l: 7, ...FIN(7) },
    ],
  },
  // corto 1 (18:00): pregunta rápida con cuenta regresiva
  {
    orden: [6, 6, 7, 11, 11],
    rotulos: [
      { l: 0, w: 'países', texto: '¿EN QUÉ 2 PAÍSES ESTÁ? 🤔', big: true, color: '#ffd84d', fila: 2 },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 4, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'méxico', texto: '🇲🇽 MÉXICO', fondo: '#006847', big: true },
      { l: 2, w: 'guatemala', texto: 'GUATEMALA 🇬🇹', fondo: '#4997d0', fila: 1, big: true, giro: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true },
    ],
  },
  // corto 2 (18:00): el calendario de Izapa, con cuenta regresiva
  {
    orden: [16, 16, 16, 11, 11],
    rotulos: [
      { l: 0, w: 'días', texto: '¿CUÁNTOS DÍAS TENÍA? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'izapa', texto: '📜 EL CALENDARIO SAGRADO', fondo: '#3a2a20', fila: 2 },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 4, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: '260', texto: '¡260 DÍAS! 🤯', big: true, color: '#ffd84d' },
      { l: 2, w: 'sol', texto: '☀️ EL SOL JUSTO ENCIMA', fondo: '#7a1c0c', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true },
    ],
  },
  // parte 8: el tributo del Soconusco a Tenochtitlan (sin personas: objetos, huellas y paisajes)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    rotulos: [
      { l: 0, w: 'cacao', texto: '🍫 MONTAÑAS DE CACAO', big: true, color: '#ffd84d' },
      { l: 0, w: 'ochocientos', texto: '➜ A MÁS DE 800 KM', fondo: '#3a2a20', fila: 2, giro: 2 },
      { l: 0, w: 'quién', texto: '¿QUIÉN SE LO LLEVABA? 🤔', fondo: '#9b1c23', fila: 4 },
      { l: 1, w: 'ochenta', texto: '1486 · AHUÍZOTL', big: true, color: '#ffd84d' },
      { l: 1, w: 'conquistó', texto: '⚔️ CONQUISTA MEXICA', fondo: '#9b1c23', fila: 2 },
      { l: 2, w: 'tenochtitlan', texto: 'TRIBUTO A TENOCHTITLAN', fondo: '#3a2a20' },
      { l: 2, w: 'mendoza', texto: '📜 CÓDICE MENDOZA', fondo: '#7a1c0c', fila: 1 },
      { l: 2, w: 'doscientas', texto: '200 CARGAS DE CACAO', big: true, color: '#ffd84d', fila: 2 },
      { l: 3, w: 'veinticuatro', texto: '1 CARGA ≈ 24,000 GRANOS', fondo: '#3a2a20' },
      { l: 3, w: 'millones', texto: '≈ 4,800,000 GRANOS 🤯', big: true, color: '#ffd84d', fila: 2 },
      { l: 4, w: 'quetzal', texto: '🪶 800 MANOJOS DE PLUMAS', fondo: '#0f5a3a' },
      { l: 4, w: 'jaguar', texto: '🐆 40 PIELES DE JAGUAR', fondo: '#7a4a10', fila: 1 },
      { l: 4, w: 'jícaras', texto: '🥣 800 JÍCARAS', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'dinero', texto: '💰 EL CACAO ERA DINERO', big: true, color: '#ffd84d' },
      { l: 6, w: 'pie', texto: '👣 TODO A PIE', fondo: '#3a2a20', big: true },
      { l: 6, w: 'cargadores', texto: 'EN LA ESPALDA DE LOS CARGADORES', fondo: '#133621', fila: 2 },
      { l: 7, w: 'xoconochco', texto: 'XOCONOCHCO', big: true, color: '#ffd84d' },
      { l: 7, w: 'agrias', texto: '🌵 “LUGAR DE TUNAS AGRIAS”', fondo: '#3a2a20', fila: 2 },
      { l: 7, w: 'rambután', texto: '¡Y HOY, NUESTRO RAMBUTÁN!', color: '#ff6b74', fila: 4 },
      { l: 8, w: 'veinticuatro', texto: '⚔️ 1524', big: true, color: '#ffd84d' },
      { l: 8, w: 'otros', texto: '¿QUIÉNES LLEGARON? 👇', fondo: '#133621', fila: 2 },
      { l: 8, ...FIN(8) },
    ],
  },
  // parte 9: Pedro de Alvarado cruza el Soconusco (1524), sin personas: huellas, cañones, banderas
  {
    orden: [18, 18, 18, 18, 18, 17, 18, 18, 18, 11],
    tomas: [0, 1, 2, 3, 4, 2, 6, 7, 8],
    ruta: true,
    rotulos: [
      { l: 0, w: 'veinticuatro', texto: 'INICIOS DE 1524', fondo: '#3a2a20' },
      { l: 0, w: 'galope', texto: '🐎 EL GALOPE DE UN CABALLO', big: true, color: '#ffd84d', fila: 2 },
      { l: 1, w: 'alvarado', texto: '⚔️ PEDRO DE ALVARADO', big: true, color: '#ffd84d' },
      { l: 1, w: 'cortés', texto: 'ENVIADO POR HERNÁN CORTÉS', fondo: '#9b1c23', fila: 2 },
      { l: 2, w: 'ochenta', texto: '🐎 ~180 JINETES', fondo: '#3a2a20' },
      { l: 2, w: 'trescientos', texto: '🛡️ 300 SOLDADOS A PIE', fondo: '#133621', fila: 1 },
      { l: 2, w: 'cañones', texto: '💥 4 CAÑONES', big: true, color: '#ffd84d', fila: 2 },
      { l: 3, w: 'miles', texto: 'MILES DE GUERREROS ALIADOS', big: true, color: '#ffd84d' },
      { l: 3, w: 'tlaxcaltecas', texto: 'TLAXCALTECAS · CHOLULTECAS · MEXICAS', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'guarnición', texto: '🏹 GUARNICIÓN MEXICA DEL SOCONUSCO', fondo: '#7a1c0c' },
      { l: 5, w: 'costa', texto: '🌊 POR LA COSTA', fondo: '#1d6a9a' },
      { l: 5, w: 'quichés', texto: '➜ TIERRAS QUICHÉS', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'ocho', texto: '8 DE FEBRERO DE 1524', big: true, color: '#ffd84d' },
      { l: 6, w: 'zapotitlán', texto: '⚔️ BATALLA DE ZAPOTITLÁN', fondo: '#9b1c23', fila: 2 },
      { l: 7, w: 'tráileres', texto: '🚛 HOY PASAN LOS TRÁILERES', fondo: '#133621' },
      { l: 7, w: 'rambután', texto: '…CON NUESTRO RAMBUTÁN', color: '#ff6b74', fila: 2 },
      { l: 8, w: 'quetzaltenango', texto: 'LLANOS DE QUETZALTENANGO', fondo: '#3a2a20' },
      { l: 8, w: 'leyenda', texto: '¿QUIÉN ERA ESE GUERRERO? 👇', fondo: '#133621', fila: 2 },
      { l: 8, ...FIN(9) },
    ],
  },
  // parte 10: la leyenda de Tecún Umán (sin personas: el quetzal que baja, el penacho, el escudo, las huellas)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    leyenda: true,
    rotulos: [
      { l: 0, w: 'quetzal', texto: '¿POR QUÉ EL QUETZAL TIENE EL PECHO ROJO? 🤔', big: true, color: '#ffd84d' },
      { l: 1, w: 'tecún', texto: 'TECÚN UMÁN', big: true, color: '#ffd84d' },
      { l: 1, w: 'quiché', texto: 'SEÑOR DEL PUEBLO QUICHÉ', fondo: '#133621', fila: 2 },
      { l: 2, w: 'veinticuatro', texto: 'FEBRERO DE 1524', fondo: '#3a2a20' },
      { l: 2, w: 'quetzaltenango', texto: '📍 LLANOS DE QUETZALTENANGO', fondo: '#7a1c0c', fila: 2 },
      { l: 3, w: 'caballo', texto: '🐎 NUNCA HABÍAN VISTO UN CABALLO', fondo: '#3a2a20' },
      { l: 3, w: 'leyenda', texto: '📜 CUENTA LA LEYENDA…', fondo: '#133621', fila: 1 },
      { l: 3, w: 'ser', texto: '¿JINETE Y CABALLO = UN SOLO SER?', big: true, color: '#ffd84d', fila: 2 },
      { l: 4, w: 'cayó', texto: 'EL CABALLO CAYÓ…', fondo: '#9b1c23' },
      { l: 4, w: 'pie', texto: '…PERO ALVARADO SEGUÍA EN PIE', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'segundo', texto: '⚔️ EL SEGUNDO ATAQUE', fondo: '#9b1c23' },
      { l: 6, w: 'nahual', texto: 'SU NAHUAL: UN QUETZAL', big: true, color: '#ffd84d' },
      { l: 6, w: 'rojo', texto: '❤️ PECHO ROJO PARA SIEMPRE', fondo: '#9b1c23', fila: 2 },
      { l: 7, w: 'febrero', texto: '🗓️ CADA 20 DE FEBRERO', fondo: '#3a2a20' },
      { l: 7, w: 'nacional', texto: '🇬🇹 HÉROE NACIONAL DESDE 1960', fondo: '#1d4f8a', fila: 1 },
      { l: 8, w: 'rambután', texto: '¡Y AQUÍ, NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true },
      { l: 9, w: 'pasó', texto: '¿PASÓ ASÍ…', fondo: '#133621' },
      { l: 9, w: 'leyenda', texto: '…O ES PURA LEYENDA? 👇', big: true, color: '#ffd84d', fila: 2 },
    ],
  },
  // corto 3 (18:00): ¿con qué pagaba el Soconusco a Tenochtitlan? (mundo del tributo)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [0, 2, 3, 7],
    rotulos: [
      { l: 0, w: 'quinientos', texto: 'HACE +500 AÑOS… 🍫', fondo: '#3a2a20', fila: 2 },
      { l: 0, w: 'tenochtitlan', texto: '➜ TRIBUTO A TENOCHTITLAN', fondo: '#7a1c0c', fila: 3 },
      { l: 0, w: 'dinero', texto: '¿CON QUÉ LE PAGABAN? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 4, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'cacao', texto: '🍫 ¡CACAO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'millones', texto: '≈ 4,800,000 GRANOS 🤯', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // parte 11: Q'umarkaj, la capital quiché (sin personas: la meseta, los templos, el fuego, la carta)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    capital: true,
    rotulos: [
      { l: 0, w: 'ardiendo', texto: '🔥 UNA CAPITAL MAYA EN LLAMAS', big: true, color: '#ffd84d' },
      { l: 0, w: 'reyes', texto: '¿QUÉ PASÓ CON SUS DOS REYES? 🤔', fondo: '#9b1c23', fila: 2 },
      { l: 1, w: 'capital', texto: "Q'UMARKAJ", big: true, color: '#ffd84d' },
      { l: 1, w: 'veinticuatro', texto: 'MARZO DE 1524', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'mensajeros', texto: '📜 UNA INVITACIÓN', fondo: '#133621' },
      { l: 3, w: 'barrancos', texto: 'RODEADA DE BARRANCOS', fondo: '#3a2a20' },
      { l: 3, w: 'entrada', texto: '⚠️ UNA SOLA ENTRADA', big: true, color: '#ffd84d', fila: 2 },
      { l: 4, w: 'afuera', texto: '⛺ ACAMPÓ AFUERA', fondo: '#3a2a20' },
      { l: 5, w: 'trampa', texto: '¿UNA TRAMPA DE FUEGO? 🔥', big: true, color: '#ffd84d' },
      { l: 6, w: 'oro', texto: 'LES EXIGIÓ ORO', fondo: '#7a5a10' },
      { l: 6, w: 'ciudad', texto: '🔥 Y QUEMÓ LA CIUDAD', fondo: '#9b1c23', fila: 2 },
      { l: 7, w: 'trampa', texto: '¿DE VERDAD HABÍA TRAMPA? 👇', big: true, color: '#ffd84d' },
      { l: 7, w: 'mentira', texto: 'LAS CASAS: "ERA MENTIRA"', fondo: '#3a2a20', fila: 2 },
      { l: 8, w: 'ruinas', texto: '📍 SANTA CRUZ DEL QUICHÉ, HOY', fondo: '#133621' },
      { l: 8, w: 'rambután', texto: '¡Y AQUÍ, NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true, fila: 2 },
      { l: 9, w: 'aliados', texto: '¿NUEVOS ALIADOS? 👇', fondo: '#133621' },
      { l: 9, ...FIN(11) },
    ],
  },
  // corto 4 (18:00): ¿por qué el quetzal tiene el pecho rojo? (mundo de la leyenda)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [1, 2, 0, 8],
    leyenda: true,
    rotulos: [
      { l: 0, w: 'quetzal', texto: '¿POR QUÉ EL QUETZAL TIENE EL PECHO ROJO? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'leyenda', texto: '📜 CUENTA LA LEYENDA…', fondo: '#133621' },
      { l: 2, w: 'tecún', texto: 'TECÚN UMÁN, 1524', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'rojo', texto: '❤️ ROJO PARA SIEMPRE', big: true, color: '#ffd84d', fila: 3 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LA CONOCÍAS? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 5 (18:00): ¿trampa o pretexto? (mundo de Q'umarkaj)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [3, 5, 10, 8],
    capital: true,
    rotulos: [
      { l: 0, w: 'entrada', texto: '⚠️ UNA SOLA ENTRADA', big: true, color: '#ffd84d' },
      { l: 0, w: 'veinticuatro', texto: '1524', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'trampa', texto: '¿UNA TRAMPA DE FUEGO? 🔥', big: true, color: '#ffd84d' },
      { l: 2, w: 'primero', texto: '🔥 ÉL LA QUEMÓ PRIMERO', fondo: '#9b1c23' },
      { l: 2, w: 'mentira', texto: 'LAS CASAS: "ERA MENTIRA"', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'pretexto', texto: '¿TRAMPA O PRETEXTO? 👇', big: true, color: '#ffd84d' },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621', fila: 2 },
    ],
  },
  // parte 12: Iximché, la capital kaqchikel y las mil hojas de oro (mundo de la meseta, variante)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    capital: true,
    iximche: true,
    rotulos: [
      { l: 0, w: 'oro', texto: '🪙 1,000 HOJAS DE ORO', big: true, color: '#ffd84d' },
      { l: 0, w: 'aliados', texto: '¿A SUS PROPIOS ALIADOS? 🤔', fondo: '#9b1c23', fila: 2 },
      { l: 1, w: 'iximché', texto: 'IXIMCHÉ', big: true, color: '#ffd84d' },
      { l: 1, w: 'abril', texto: 'ABRIL DE 1524', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'ramón', texto: '🌳 "ÁRBOL DE RAMÓN"', fondo: '#133621' },
      { l: 2, w: 'barrancos', texto: 'BARRANCOS POR 3 LADOS', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'pelota', texto: '2 JUEGOS DE PELOTA', fondo: '#3a2a20' },
      { l: 3, w: 'foso', texto: 'UN FOSO DIVIDÍA LA CIUDAD', fondo: '#133621', fila: 2 },
      { l: 4, w: 'aliado', texto: '🤝 ALIADOS CONTRA LOS QUICHÉS', fondo: '#133621' },
      { l: 5, w: 'capital', texto: '1ª CAPITAL ESPAÑOLA DE GUATEMALA', big: true, color: '#ffd84d' },
      { l: 6, w: 'oro', texto: '🪙 LA EXIGENCIA', fondo: '#7a5a10' },
      { l: 6, w: 'abandonaron', texto: 'ABANDONARON SU CIUDAD', fondo: '#9b1c23', fila: 2 },
      { l: 7, w: 'treinta', texto: 'RESISTIERON HASTA 1530', fondo: '#3a2a20' },
      { l: 7, w: 'quemaron', texto: '🔥 1526: IXIMCHÉ EN LLAMAS', fondo: '#9b1c23', fila: 2 },
      { l: 8, w: 'tecpán', texto: '📍 TECPÁN, GUATEMALA, HOY', fondo: '#133621' },
      { l: 8, w: 'rambután', texto: '¡Y AQUÍ, NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true, fila: 2 },
      { l: 9, w: 'atitlán', texto: '¿EL LAGO DE ATITLÁN? 👇', fondo: '#133621' },
      { l: 9, ...FIN(12) },
    ],
  },
  // parte 13: el lago de Atitlán y las 300 canoas (sin personas)
  {
    orden: [18, 19, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    lago: true,
    lugares: [null, { k: 'atitlan', toma: 0 }],
    rotulos: [
      { l: 0, w: 'canoas', texto: '🛶 300 CANOAS', big: true, color: '#ffd84d' },
      { l: 0, w: 'tarde', texto: '…PERO LLEGARON TARDE 🤔', fondo: '#9b1c23', fila: 2 },
      { l: 1, w: 'atitlán', texto: 'LAGO DE ATITLÁN', big: true, color: '#ffd84d' },
      { l: 1, w: 'abril', texto: 'ABRIL DE 1524', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'jinetes', texto: '🐎 60 JINETES', fondo: '#3a2a20' },
      { l: 2, w: 'pie', texto: '150 A PIE + KAQCHIKELES', fondo: '#133621', fila: 2 },
      { l: 3, w: 'isla', texto: '🏝️ UNA ISLA POBLADA', fondo: '#133621' },
      { l: 3, w: 'calzada', texto: 'UNA CALZADA ANGOSTA', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'caballos', texto: '🐎 ¡NO CABÍAN LOS CABALLOS!', big: true, color: '#ffd84d' },
      { l: 5, w: 'dieciocho', texto: '18 DE ABRIL', fondo: '#9b1c23' },
      { l: 5, w: 'nadaron', texto: '🌊 ESCAPARON NADANDO', fondo: '#1d4f8a', fila: 2 },
      { l: 6, w: 'canoas', texto: '¿Y LAS 300 CANOAS? 👇', big: true, color: '#ffd84d' },
      { l: 7, w: 'vacía', texto: 'UNA CAPITAL VACÍA', fondo: '#3a2a20' },
      { l: 7, w: 'tributo', texto: 'SE RINDIERON', fondo: '#9b1c23', fila: 2 },
      { l: 8, w: 'volcanes', texto: '🌋 3 VOLCANES', fondo: '#133621' },
      { l: 8, w: 'rambután', texto: '¡Y AQUÍ, NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true, fila: 2 },
      { l: 9, w: 'pipiles', texto: '¿LOS PIPILES? 👇', fondo: '#133621' },
      { l: 9, ...FIN(13) },
    ],
  },
  // parte 14: los pipiles, el cacao y la flecha de Acajutla (sin personas)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    pipil: true,
    rotulos: [
      { l: 0, w: 'flecha', texto: '🏹 UNA SOLA FLECHA', big: true, color: '#ffd84d' },
      { l: 0, w: 'conquistador', texto: '¿QUIÉN LA DISPARÓ? 🤔', fondo: '#9b1c23', fila: 2 },
      { l: 1, w: 'junio', texto: 'JUNIO DE 1524', fondo: '#3a2a20' },
      { l: 1, w: 'pipiles', texto: '📍 HOY EL SALVADOR: LOS PIPILES', fondo: '#1d4f8a', fila: 2 },
      { l: 2, w: 'náhuat', texto: 'HABLABAN NÁHUAT', fondo: '#133621' },
      { l: 2, w: 'cacao', texto: '🍫 TIERRA RICA EN CACAO', big: true, color: '#ffd84d', fila: 2 },
      { l: 3, w: 'algodón', texto: 'ARMADURAS DE ALGODÓN', fondo: '#3a2a20' },
      { l: 3, w: 'grueso', texto: '3 DEDOS DE GRUESO', fondo: '#133621', fila: 2 },
      { l: 4, w: 'acajutla', texto: '⚔️ ACAJUTLA, 8 DE JUNIO', fondo: '#9b1c23' },
      { l: 4, w: 'fingió', texto: '¿UNA RETIRADA FALSA?', big: true, color: '#ffd84d', fila: 2 },
      { l: 5, w: 'levantarse', texto: 'NO PODÍAN LEVANTARSE', fondo: '#3a2a20' },
      { l: 6, w: 'muslo', texto: '🏹 FLECHA EN EL MUSLO', fondo: '#9b1c23' },
      { l: 6, w: 'corta', texto: 'COJO DE POR VIDA', big: true, color: '#ffd84d', fila: 2 },
      { l: 7, w: 'atonal', texto: '¿EL PRÍNCIPE ATONAL? 👇', big: true, color: '#ffd84d' },
      { l: 8, w: 'cacao', texto: '🍫 TODAVÍA HAY CACAO', fondo: '#133621' },
      { l: 8, w: 'rambután', texto: '¡Y AQUÍ, NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true, fila: 2 },
      { l: 9, w: 'montes', texto: 'RESISTIERON DESDE LOS MONTES', fondo: '#133621' },
      { l: 9, ...FIN(14) },
    ],
  },
  // corto 6 (18:00): ¿qué le exigió Alvarado a sus aliados? (Iximché)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [1, 4, 0, 8],
    capital: true,
    iximche: true,
    rotulos: [
      { l: 0, w: 'veinticuatro', texto: '1524', fondo: '#3a2a20', fila: 2 },
      { l: 0, w: 'aliados', texto: '¿QUÉ LES EXIGIÓ? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'oro', texto: '🪙 ¡ORO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'pesos', texto: '1,000 HOJAS DE 15 PESOS', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 7 (18:00): ¿cómo escaparon de la isla? (Atitlán)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [3, 1, 5, 8],
    lago: true,
    lugares: [null, null, null, { k: 'atitlan', toma: 0 }],
    rotulos: [
      { l: 0, w: 'atitlán', texto: 'LAGO DE ATITLÁN, 1524', fondo: '#1d4f8a', fila: 2 },
      { l: 0, w: 'escaparon', texto: '¿CÓMO ESCAPARON? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'nadando', texto: '🌊 ¡NADANDO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'tarde', texto: '🛶 300 CANOAS… TARDE', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 8 (18:00): ¿de qué era la armadura? (pipiles)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [5, 1, 3, 8],
    pipil: true,
    rotulos: [
      { l: 0, w: 'levantar', texto: '¡NO SE PODÍAN LEVANTAR!', fondo: '#3a2a20', fila: 2 },
      { l: 0, w: 'era', texto: '¿DE QUÉ ERA? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'algodón', texto: '¡DE ALGODÓN!', big: true, color: '#ffd84d' },
      { l: 2, w: 'grueso', texto: '3 DEDOS DE GRUESO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 9 (18:00): ¿cuándo empieza la venta? (anuncio de temporada, mundo del tributo)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [31, 30, 26, 35],
    rotulos: [
      { l: 0, w: 'negocio', texto: '🏪 ¿TIENES NEGOCIO DE FRUTA?', fondo: '#133621', fila: 0 },
      { l: 0, w: 'mes', texto: '¿EN QUÉ MES EMPIEZA LA VENTA? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'abril', texto: '🗓️ ¡EN ABRIL!', big: true, color: '#ffd84d' },
      { l: 2, w: 'toneladas', texto: 'DESDE 5 TONELADAS', fondo: '#9b1c23', fila: 2 },
      { l: 2, w: 'tráiler', texto: '🚚 TRAE TU TRÁILER', fondo: '#3a2a20', fila: 3 },
      { l: 3, w: 'apartar', texto: '📲 APARTA DESDE AHORA', big: true, color: '#ffd84d' },
      { l: 3, w: 'comentarios', texto: '¿LO SABÍAS? 👇', fondo: '#133621', fila: 2 },
    ],
  },
  // parte 15 (final): Iximché capital, el Soconusco provincia, la muerte de Alvarado y la petición de Cervantes (cambia de mundo por línea)
  {
    orden: [18, 18, 19, 19, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [0, 5, 9, 6, 6, 5, 6, 7, 8, 9, 9, 0],
    lugares: [null, null, { k: 'almolonga', toma: 0 }, { k: 'tacana', toma: 0 }],
    mundos: ['final', 'iximche', null, null, null, 'final', 'final', 'final', 'final', 'final', null, null, null],
    rotulos: [
      { l: 0, w: 'quijote', texto: '📖 EL AUTOR DEL QUIJOTE', big: true, color: '#ffd84d' },
      { l: 0, w: 'gobernar', texto: '¿QUISO GOBERNAR EL SOCONUSCO? 🤔', fondo: '#9b1c23', fila: 2 },
      { l: 1, w: 'julio', texto: 'JULIO DE 1524', fondo: '#3a2a20' },
      { l: 1, w: 'capital', texto: 'SANTIAGO DE LOS CABALLEROS', big: true, color: '#ffd84d', fila: 2 },
      { l: 2, w: 'veintisiete', texto: '1527', big: true, color: '#ffd84d' },
      { l: 2, w: 'almolonga', texto: '➜ VALLE DE ALMOLONGA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'veintiséis', texto: '1526: PROVINCIA DEL SOCONUSCO', fondo: '#133621' },
      { l: 3, w: 'méxico', texto: '🏛️ GOBERNADO DESDE LA CIUDAD DE MÉXICO', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'enfermedades', texto: '🦠 ENFERMEDADES DE EUROPA', fondo: '#9b1c23' },
      { l: 4, w: 'malos', texto: 'MALOS TRATOS', fondo: '#3a2a20', fila: 1 },
      { l: 4, w: 'fueron', texto: 'PUEBLOS VACÍOS', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'cuarenta', texto: '1541', big: true, color: '#ffd84d' },
      { l: 5, w: 'nochistlán', texto: '📍 NOCHISTLÁN (HOY ZACATECAS)', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'espantado', texto: '🐎 UN CABALLO ESPANTADO', big: true, color: '#ffd84d' },
      { l: 6, w: 'julio', texto: '✝️ 4 DE JULIO DE 1541', fondo: '#3a2a20', fila: 2 },
      { l: 7, w: 'galope', texto: 'LLEGÓ CON EL GALOPE…', fondo: '#3a2a20' },
      { l: 7, w: 'terminó', texto: '…Y CAYÓ BAJO UN CABALLO', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'cacao', texto: '🍫 EL CACAO MÁS FAMOSO', fondo: '#3a2a20' },
      { l: 8, w: 'cervantes', texto: '✍️ MIGUEL DE CERVANTES', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'no', texto: '❌ "BUSQUE POR ACÁ…"', fondo: '#9b1c23' },
      { l: 9, w: 'quijote', texto: '📖 DON QUIJOTE, 1605', big: true, color: '#ffd84d', fila: 2 },
      { l: 10, w: 'cuarenta', texto: '🇲🇽 1842: SE UNE A MÉXICO', fondo: '#133621' },
      { l: 10, w: 'rambután', texto: '¡Y HOY, NUESTRO RAMBUTÁN!', color: '#ff6b74', big: true, fila: 2 },
      { l: 11, w: 'termina', texto: '🎬 FIN DE LA SERIE', big: true, color: '#ffd84d' },
      { l: 11, w: 'serie', texto: '¿QUÉ HISTORIA SIGUE? 👇', fondo: '#133621', fila: 2 },
    ],
  },
  // corto 10 (vie 25, 18:00): ¿qué escritor pidió gobernar el Soconusco? (Cervantes, mundo final)
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [0, 6, 8, 9],
    mundos: ['final', 'final', 'final', null, null],
    rotulos: [
      { l: 0, w: 'famoso', texto: '✍️ UN ESCRITOR FAMOSO', fondo: '#3a2a20', fila: 2 },
      { l: 0, w: 'quién', texto: '¿QUIÉN FUE? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'cervantes', texto: '¡MIGUEL DE CERVANTES!', big: true, color: '#ffd84d' },
      { l: 2, w: 'quijote', texto: '📖 EL AUTOR DEL QUIJOTE', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'no', texto: '❌ 1590: LE DIJERON QUE NO', fondo: '#9b1c23', fila: 3 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 11 (13:00): ¿qué significa rambután?
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [0, 6, 7, 7],
    rotulos: [
      { l: 0, w: 'idioma', texto: '🌏 UN NOMBRE DE OTRO IDIOMA', fondo: '#133621', fila: 2 },
      { l: 0, w: 'significa', texto: '¿QUÉ SIGNIFICA RAMBUTÁN? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'pelo', texto: '¡PELO! 💇', big: true, color: '#ffd84d' },
      { l: 2, w: 'malayo', texto: 'EN MALAYO: RAMBUT = PELO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 12 (13:00): ¿cuántos kilos da un árbol?
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [6, 1, 9, 0],
    rotulos: [
      { l: 0, w: 'árbol', texto: '🌳 UN SOLO ÁRBOL', fondo: '#133621', fila: 2 },
      { l: 0, w: 'kilos', texto: '¿CUÁNTOS KILOS AL AÑO? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'cuatrocientos', texto: '¡HASTA 400 KG!', big: true, color: '#ffd84d' },
      { l: 2, w: 'racimos', texto: 'RACIMOS DE 10 A 20', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'tonelada', texto: '🚚 POR ESO VENDEMOS POR TONELADA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 13 (13:00): ¿cuál es su prima famosa?
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [9, 6, 9, 9],
    rotulos: [
      { l: 0, w: 'famosa', texto: '👀 UNA PRIMA MUY FAMOSA', fondo: '#133621', fila: 2 },
      { l: 0, w: 'cuál', texto: '¿CUÁL ES SU PRIMA? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'lichi', texto: '¡EL LICHI!', big: true, color: '#ffd84d' },
      { l: 2, w: 'familia', texto: 'MISMA FAMILIA QUE EL LONGAN', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡Y AQUÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 14 (13:00): ¿de dónde viene?
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [21, 30, 20, 35],
    rotulos: [
      { l: 0, w: 'aquí', texto: '🌎 NO NACIÓ AQUÍ', fondo: '#133621', fila: 2 },
      { l: 0, w: 'viene', texto: '¿DE DÓNDE VIENE? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'asia', texto: '¡DEL SUDESTE DE ASIA!', big: true, color: '#ffd84d' },
      { l: 2, w: 'malayo', texto: '🏝️ ARCHIPIÉLAGO MALAYO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'tropical', texto: '☀️ HOY CRECE EN EL SOCONUSCO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // corto 15 (13:00): ¿cuánto mide el árbol?
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [32, 30, 27, 21],
    rotulos: [
      { l: 0, w: 'cuidado', texto: '🌳 UN ÁRBOL BIEN CUIDADO', fondo: '#133621', fila: 2 },
      { l: 0, w: 'medir', texto: '¿CUÁNTO MIDE? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'veinte', texto: '¡DE 12 A 20 METROS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'pisos', texto: '🏢 MÁS QUE 4 PISOS', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rambután', texto: '¡ASÍ CRECE NUESTRO RAMBUTÁN!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 30 · Secretos del rambután, parte 1: de Malasia al Soconusco (estreno dom 20 dic 10:00)
  {
    orden: [18, 18, 18, 18, 18, 15, 18, 18, 18, 18, 11],
    tomas: [9, 9, 6, 6, 9, 9, 0, 9, 9, 6, 9],
    vuelo: [null, null, null, null, null, 'soconusco', null, null, null, null, null],
    rotulos: [
      { l: 0, w: 'peluda', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'tuxtla', texto: '🌍 UN VIAJE DE MEDIO MUNDO', fondo: '#133621', fila: 2 },
      { l: 1, w: 'asia', texto: '🌏 SUDESTE DE ASIA', big: true, color: '#ffd84d' },
      { l: 1, w: 'malasia', texto: 'MALASIA E INDONESIA', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'árabes', texto: '⛵ COMERCIANTES ÁRABES', fondo: '#1d3a5c' },
      { l: 2, w: 'zanzíbar', texto: 'ZANZÍBAR Y PEMBA · ÁFRICA', big: true, color: '#ffd84d', fila: 2 },
      { l: 3, w: 'holandeses', texto: '⛵ SIGLO XIX · HOLANDESES', fondo: '#1d3a5c' },
      { l: 3, w: 'surinam', texto: 'SURINAM · SUDAMÉRICA', big: true, color: '#ffd84d', fila: 2 },
      { l: 4, w: 'filipinas', texto: '1912 · FILIPINAS', big: true, color: '#ffd84d' },
      { l: 5, w: 'méxico', texto: '¿Y A MÉXICO? 🇲🇽', big: true, color: '#ffd84d' },
      { l: 5, w: 'soconusco', texto: 'SOCONUSCO · 1950-1960', fondo: '#9b1c23', fila: 2 },
      { l: 6, w: 'semilla', texto: '🌱 PRIMERO, POR SEMILLA', fondo: '#133621' },
      { l: 6, w: 'experimental', texto: 'TUXTLA CHICO, CHIAPAS', big: true, color: '#ffd84d', fila: 2 },
      { l: 7, w: 'húmedo', texto: '🌧️ CLIMA HÚMEDO DEL SOCONUSCO', fondo: '#133621' },
      { l: 7, w: 'siempre', texto: '¡SE QUEDÓ PARA SIEMPRE!', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'rambután', texto: '¿RAMBUTÁN, ACHOTILLO O MAMÓN CHINO?', fondo: '#3a2a20' },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'parte', texto: 'PARTE 1 DE 15', big: true, color: '#ffd84d' },
      { l: 9, w: 'sábado', texto: 'PARTE 2: SÁBADO 26', fondo: '#111', fila: 2 },
    ],
  },
  // índice 31 · corto 16 (vie 25, 13:00): ¿cuántos años para la primera cosecha?
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [17, 21, 28, 32],
    rotulos: [
      { l: 0, w: 'arbolito', texto: '🌱 SIEMBRAS UN ARBOLITO', fondo: '#133621', fila: 2 },
      { l: 0, w: 'cosecha', texto: '¿CUÁNTOS AÑOS? 🤔', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'seis', texto: '¡DE 4 A 6 AÑOS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'racimo', texto: '🔴 HASTA VER EL PRIMER RACIMO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'espera', texto: '¡VALE LA ESPERA!', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 32 · Secretos del rambután, parte 2: árboles macho y hembra (sáb 26 dic 10:00)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [41, 42, 10, 32, 28, 18, 21, 35, 42, 31],
    rotulos: [
      { l: 0, w: 'jamás', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'fruta', texto: '🚫 ÁRBOLES QUE NUNCA DAN FRUTA', fondo: '#9b1c23', fila: 2 },
      { l: 1, w: 'macho', texto: '♂️ ÁRBOLES MACHO', big: true, color: '#8fd3ff' },
      { l: 1, w: 'hembra', texto: '♀️ Y ÁRBOLES HEMBRA', big: true, color: '#ffb0c8', fila: 2 },
      { l: 2, w: 'polen', texto: '🌼 SOLO FLORES CON POLEN', fondo: '#3a2a20' },
      { l: 2, w: 'milímetros', texto: 'FLORES DE 2 MM, SIN PÉTALOS', big: true, color: '#ffd84d', fila: 2 },
      { l: 3, w: 'hembras', texto: '🔴 LAS HEMBRAS SÍ DAN FRUTA', fondo: '#133621' },
      { l: 3, w: 'hermafroditas', texto: 'Y LAS HERMAFRODITAS', big: true, color: '#ffd84d', fila: 2 },
      { l: 4, w: 'florece', texto: '🤷 NO LO SABES HASTA QUE FLORECE', fondo: '#3a2a20' },
      { l: 4, w: 'seis', texto: 'DE 4 A 6 AÑOS', big: true, color: '#ffd84d', fila: 2 },
      { l: 5, w: 'machos', texto: '✂️ SE QUITAN LOS MACHOS', fondo: '#9b1c23' },
      { l: 5, w: 'injerta', texto: 'O SE LES INJERTA UNA RAMA', big: true, color: '#ffd84d', fila: 2 },
      { l: 6, w: 'racimos', texto: '¡RACIMOS Y RACIMOS!', big: true, color: '#ffd84d' },
      { l: 7, w: 'tuxtla', texto: '📍 TUXTLA CHICO, CHIAPAS', fondo: '#133621' },
      { l: 8, w: 'macho', texto: '¿SABÍAS QUE HABÍA MACHO Y HEMBRA?', fondo: '#3a2a20' },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'parte', texto: 'PARTE 2 DE 15', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: ¿CUÁNTO DA UN ÁRBOL?', fondo: '#111', fila: 2 },
    ],
  },
  // índice 33 · corto 17
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [22, 30, 23, 37],
    rotulos: [
      { l: 0, w: 'semillas', texto: '🌰 ¿CUÁNTAS SEMILLAS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'una', texto: '¡SOLO UNA!', big: true, color: '#ffd84d' },
      { l: 2, w: 'semilla', texto: '🌰 UNA SEMILLA GRANDE', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'pulpa', texto: '🍽️ TODA LA PULPA ES TUYA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 34 · corto 18
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [31, 32, 30, 22],
    rotulos: [
      { l: 0, w: 'pican', texto: '🔴 ¿PICAN SUS PELITOS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'pican', texto: '¡NO PICAN!', big: true, color: '#ffd84d' },
      { l: 2, w: 'suaves', texto: 'SUAVES COMO CABELLO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'manos', texto: '🖐️ SE PELA CON LAS MANOS', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 35 · corto 19
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [31, 21, 29, 32],
    rotulos: [
      { l: 0, w: 'color', texto: '🎨 ¿HAY DE OTRO COLOR?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'amarillos', texto: '¡SÍ! AMARILLO Y NARANJA', big: true, color: '#ffd84d' },
      { l: 2, w: 'naranja', texto: '🟡 VARIEDADES DE COLOR', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rojo', texto: '🔴 EL ROJO, EL DEL SOCONUSCO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 36 · corto 20
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [9, 21, 25, 32],
    rotulos: [
      { l: 0, w: 'centímetros', texto: '📏 ¿CUÁNTOS CENTÍMETROS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'seis', texto: '¡DE 3 A 6 CM!', big: true, color: '#ffd84d' },
      { l: 2, w: 'huevo', texto: '🥚 COMO UN HUEVO PEQUEÑO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'racimos', texto: '🍇 CRECE EN RACIMOS', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 37 · corto 21
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [30, 21, 22, 37],
    rotulos: [
      { l: 0, w: 'pulpa', texto: '🤍 ¿DE QUÉ COLOR ES LA PULPA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'blanca', texto: '¡BLANCA, CASI TRANSPARENTE!', big: true, color: '#ffd84d' },
      { l: 2, w: 'uva', texto: '🍇 JUGOSA COMO UVA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'roja', texto: 'ROJA POR FUERA, BLANCA POR DENTRO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 38 · corto 22
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [21, 32, 36, 35],
    rotulos: [
      { l: 0, w: 'produce', texto: '🌏 ¿QUIÉN PRODUCE MÁS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'tailandia', texto: '¡TAILANDIA! 🇹🇭', big: true, color: '#ffd84d' },
      { l: 2, w: 'productor', texto: 'EL MAYOR PRODUCTOR DEL MUNDO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'soconusco', texto: '📍 Y AQUÍ, EN EL SOCONUSCO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 39 · Secretos del rambután, parte 3
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [21, 31, 25, 9, 28, 35, 32, 26, 37, 27],
    vuelo: [null, null, null, null, null, null, null, null, null, null, null],
    rotulos: [
      { l: 0, w: 'árbol', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'año', texto: '⚖️ ¿CUÁNTA FRUTA EN UN AÑO?', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'cuatrocientos', texto: '¡HASTA 400 KG!', big: true, color: '#ffd84d' },
      { l: 1, w: 'adulto', texto: '🌳 UN SOLO ÁRBOL ADULTO', fondo: '#133621', fila: 2 },
      { l: 2, w: 'gramos', texto: 'DE 17 A 45 GRAMOS', big: true, color: '#ffd84d' },
      { l: 2, w: 'rambután', texto: '🔴 CADA FRUTO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'miles', texto: '¡MILES DE FRUTOS!', big: true, color: '#ffd84d' },
      { l: 3, w: 'racimos', texto: '🍇 RACIMOS DE 10 A 20', fondo: '#133621', fila: 2 },
      { l: 4, w: 'paciencia', texto: '⏳ PACIENCIA', fondo: '#3a2a20' },
      { l: 4, w: 'seis', texto: 'DE 4 A 6 AÑOS', big: true, color: '#ffd84d', fila: 2 },
      { l: 5, w: 'crece', texto: '📈 CADA AÑO DA MÁS', big: true, color: '#ffd84d' },
      { l: 6, w: 'ramas', texto: '¡LAS RAMAS SE DOBLAN!', big: true, color: '#ffd84d' },
      { l: 7, w: 'tonelada', texto: '🚛 VENDEMOS POR TONELADA', big: true, color: '#ffd84d' },
      { l: 7, w: 'cinco', texto: 'DESDE 5 TONELADAS', fondo: '#9b1c23', fila: 2 },
      { l: 8, w: 'kilos', texto: '¿CUÁNTOS KILOS TE COMERÍAS?', fondo: '#3a2a20' },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'parte', texto: 'PARTE 3 DE 15', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: EL GIGANTE DEL HUERTO', fondo: '#111', fila: 2 },
    ],
  },
  // índice 40 · Secretos del rambután, parte 4
  {
    orden: [18, 18, 18, 18, 18, 18, 19, 18, 18, 11],
    tomas: [32, 27, 21, 41, 35, 9, 30, 32, 24],
    lugares: [null, null, null, null, null, null, { k: 'tacana', toma: 0 }, null, null],
    rotulos: [
      { l: 0, w: 'gigante', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'rojo', texto: '🌳 UN GIGANTE ROJO', fondo: '#9b1c23', fila: 2 },
      { l: 1, w: 'veinte', texto: '¡DE 12 A 20 METROS!', big: true, color: '#ffd84d' },
      { l: 1, w: 'pisos', texto: '🏢 COMO 5 PISOS', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'diez', texto: 'COPA DE 8 A 10 METROS', big: true, color: '#ffd84d' },
      { l: 2, w: 'espacio', texto: '↔️ CADA ÁRBOL, SU ESPACIO', fondo: '#133621', fila: 2 },
      { l: 3, w: 'sol', texto: '☀️ SOL PLENO', fondo: '#3a2a20' },
      { l: 3, w: 'cacao', texto: 'SU SOMBRA CUBRE AL CACAO', big: true, color: '#ffd84d', fila: 2 },
      { l: 4, w: 'pelón', texto: '🍃 VERDE TODO EL AÑO', big: true, color: '#ffd84d' },
      { l: 5, w: 'racimos', texto: '¡SE LLENA DE RACIMOS ROJOS!', big: true, color: '#ffd84d' },
      { l: 6, w: 'tuxtla', texto: '📍 TUXTLA CHICO, CHIAPAS', fondo: '#133621' },
      { l: 7, w: 'cerca', texto: '¿LO HABÍAS VISTO DE CERCA?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 4 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: LOS CLONES DE TUXTLA CHICO', fondo: '#111', fila: 2 },
    ],
  },
  // índice 41 · Secretos del rambután, parte 5
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [35, 21, 16, 42, 18, 31, 26, 30, 22],
    rotulos: [
      { l: 0, w: 'nombre', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'tuxtla', texto: '📍 UN NOMBRE DE TUXTLA CHICO', fondo: '#133621', fila: 2 },
      { l: 1, w: 'rosario', texto: 'RI = ROSARIO IZAPA', big: true, color: '#ffd84d' },
      { l: 1, w: 'inifap', texto: '🔬 CAMPO EXPERIMENTAL INIFAP', fondo: '#1d3a5c', fila: 2 },
      { l: 2, w: 'semilla', texto: '🌱 PRIMERO, POR SEMILLA', fondo: '#133621' },
      { l: 2, w: 'sesenta', texto: '1950-1960', big: true, color: '#ffd84d', fila: 2 },
      { l: 3, w: 'distinto', texto: 'CADA ÁRBOL SALE DISTINTO', big: true, color: '#ffd84d' },
      { l: 4, w: 'clones', texto: 'LOS CLONES RI', big: true, color: '#ffd84d' },
      { l: 4, w: 'ciento', texto: 'RI-104 · RI-115 · RI-148', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'parejos', texto: '🔴 FRUTOS PAREJOS', big: true, color: '#ffd84d' },
      { l: 5, w: 'dulces', texto: 'GRANDES, ROJOS Y DULCES', fondo: '#9b1c23', fila: 2 },
      { l: 6, w: 'estados', texto: '🇺🇸 ESTADOS UNIDOS Y 🇬🇹 GUATEMALA', fondo: '#1d3a5c' },
      { l: 7, w: 'mercado', texto: '¿NACIÓ EN TUXTLA CHICO?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 5 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: ¿QUÉ TAN DULCE ES?', fondo: '#111', fila: 2 },
    ],
  },
  // índice 42 · corto 23
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [38, 21, 39, 32],
    rotulos: [
      { l: 0, w: 'madura', texto: '🟢 ¿MADURA DESPUÉS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'madura', texto: '¡NO MADURA!', big: true, color: '#ffd84d' },
      { l: 2, w: 'rojo', texto: 'SE CORTA YA ROJO 🔴', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'cosecha', texto: '🌳 DEL ÁRBOL A LA COSECHA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 43 · corto 24
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [32, 31, 30, 9],
    rotulos: [
      { l: 0, w: 'llaman', texto: '🔴 ¿CÓMO SE LLAMAN SUS PELITOS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'espinternos', texto: '¡ESPINTERNOS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'agua', texto: '💧 LE AYUDAN A SACAR AGUA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'trabajo', texto: 'CADA PELITO TIENE SU TRABAJO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 44 · corto 25
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [30, 21, 33, 31],
    rotulos: [
      { l: 0, w: 'científico', texto: '🔬 ¿SU NOMBRE CIENTÍFICO?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'nephelium', texto: 'NEPHELIUM LAPPACEUM', big: true, color: '#ffd84d' },
      { l: 2, w: 'familia', texto: 'FAMILIA DEL LICHI Y EL LONGAN', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'peluda', texto: '¡UNA FRUTA PELUDA! 🔴', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 45 · corto 26
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [32, 21, 35, 26],
    rotulos: [
      { l: 0, w: 'veces', texto: '📅 ¿CUÁNTAS VECES AL AÑO?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'dos', texto: '¡HASTA 2 VECES!', big: true, color: '#ffd84d' },
      { l: 2, w: 'regiones', texto: '🌍 EN ALGUNAS REGIONES', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'abril', texto: '📅 AQUÍ, VENTA DESDE ABRIL', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 46 · corto 27
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [32, 30, 9, 31],
    rotulos: [
      { l: 0, w: 'semanas', texto: '⏳ ¿CUÁNTAS SEMANAS DURA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'siete', texto: '¡DE 4 A 7 SEMANAS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'poco', texto: '✂️ SE CORTA POCO A POCO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'fruta', texto: '🔴 MÁS Y MÁS FRUTA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 47 · corto 28
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [23, 30, 40, 37],
    rotulos: [
      { l: 0, w: 'comer', texto: '🌰 ¿SE COME LA SEMILLA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'mejor', texto: '¡MEJOR NO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'amarga', texto: 'ES AMARGA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'pulpa', texto: '🤍 LO RICO ES LA PULPA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 48 · Secretos del rambután, parte 6
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [22, 34, 30, 23, 21, 37, 43, 31, 9],
    vuelo: [null, null, null, null, null, null, null, null, null, null],
    rotulos: [
      { l: 0, w: 'huele', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'conoces', texto: '👃 ¿A QUÉ HUELE?', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'vainillina', texto: '¡VAINILLINA!', big: true, color: '#ffd84d' },
      { l: 1, w: 'vainilla', texto: 'LA MOLÉCULA DE LA VAINILLA', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'compuestos', texto: '🌸 MUCHOS AROMAS NATURALES', fondo: '#3a2a20' },
      { l: 3, w: 'dulce', texto: 'DULCE Y JUGOSA', big: true, color: '#ffd84d' },
      { l: 3, w: 'agua', texto: '💧 78% ES AGUA', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'silvestres', texto: 'LOS SILVESTRES, MÁS ÁCIDOS', fondo: '#3a2a20' },
      { l: 4, w: 'dulces', texto: '🌳 LOS DEL HUERTO, DULCES', big: true, color: '#ffd84d', fila: 2 },
      { l: 5, w: 'fresco', texto: '🖐️ SE ABRE CON LOS DEDOS', big: true, color: '#ffd84d' },
      { l: 6, w: 'mermelada', texto: '🇲🇾 MERMELADA EN MALASIA', big: true, color: '#ffd84d' },
      { l: 6, w: 'clavo', texto: 'CON AZÚCAR Y CLAVO', fondo: '#3a2a20', fila: 2 },
      { l: 7, w: 'comes', texto: '¿TÚ CÓMO LO COMES?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 6 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: UNA FRUTA DELICADA', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 49 · Secretos del rambután, parte 7
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [30, 37, 39, 21, 32, 31, 26, 9, 33],
    vuelo: [null, null, null, null, null, null, null, null, null, null],
    rotulos: [
      { l: 0, w: 'secreto', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'delicada', texto: '⚠️ UNA FRUTA DELICADA', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'golpea', texto: 'SE GOLPEA FÁCIL', big: true, color: '#ffd84d' },
      { l: 1, w: 'poco', texto: '⏳ DURA POCO', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'verde', texto: '🚫 NO SE CORTA VERDE', fondo: '#3a2a20' },
      { l: 2, w: 'rojo', texto: 'MADURA EN EL ÁRBOL 🔴', big: true, color: '#ffd84d', fila: 2 },
      { l: 3, w: 'siete', texto: 'DE 4 A 7 SEMANAS DE CORTE', big: true, color: '#ffd84d' },
      { l: 4, w: 'racimo', texto: '✂️ RACIMO POR RACIMO', big: true, color: '#ffd84d' },
      { l: 5, w: 'punto', texto: 'ROJA, FIRME Y DULCE', big: true, color: '#ffd84d' },
      { l: 6, w: 'tonelada', texto: '🚛 TRAE TU TRÁILER', big: true, color: '#ffd84d' },
      { l: 6, w: 'huerta', texto: 'CARGA DIRECTO EN LA HUERTA', fondo: '#3a2a20', fila: 2 },
      { l: 7, w: 'delicado', texto: '¿SABÍAS QUE ERA TAN DELICADO?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 7 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: SUS PRIMOS FAMOSOS', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 50 · Secretos del rambután, parte 8
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [33, 21, 47, 44, 45, 46, 48, 33, 35],
    vuelo: [null, null, null, null, null, null, null, null, null, null],
    rotulos: [
      { l: 0, w: 'solo', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'familia', texto: '👨‍👩‍👧 UNA FAMILIA FAMOSA', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'sapindáceas', texto: 'FAMILIA SAPINDÁCEAS', big: true, color: '#ffd84d' },
      { l: 1, w: 'jabón', texto: '🧼 EL ÁRBOL DEL JABÓN', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'espuma', texto: '🫧 FRUTOS QUE HACEN ESPUMA', big: true, color: '#ffd84d' },
      { l: 3, w: 'lichi', texto: 'PRIMO 1: EL LICHI', big: true, color: '#ffd84d' },
      { l: 3, w: 'blanco', texto: 'BLANCO Y JUGOSO POR DENTRO', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'longan', texto: 'PRIMO 2: EL LONGAN', big: true, color: '#ffd84d' },
      { l: 4, w: 'dragón', texto: '🐉 OJO DE DRAGÓN', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'guaya', texto: 'PRIMO 3: LA GUAYA', big: true, color: '#ffd84d' },
      { l: 5, w: 'racimos', texto: 'O MAMONCILLO', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'maple', texto: '🍁 ¡Y EL MAPLE!', big: true, color: '#ffd84d' },
      { l: 6, w: 'familia', texto: 'TAMBIÉN ES PARIENTE', fondo: '#3a2a20', fila: 2 },
      { l: 7, w: 'probado', texto: '¿CUÁL HAS PROBADO?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 8 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: TIERRA DE RAMBUTÁN', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 51 · Secretos del rambután, parte 9
  {
    orden: [18, 18, 18, 18, 18, 18, 19, 18, 18, 11],
    tomas: [35, 49, 21, 31, 55, 56, 32, 26, 30],
    lugares: [null, null, null, null, null, null, { k: 'tacana', toma: 0, giro: -1 }, null, null],
    rotulos: [
      { l: 0, w: 'rambután', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'logrado', texto: '🌎 YA VIAJÓ POR EL MUNDO', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'volado', texto: '✈️ DESDE EL AÑO 2000', big: true, color: '#ffd84d' },
      { l: 1, w: 'japón', texto: 'JAPÓN · EE. UU. · CANADÁ · GUATEMALA', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'único', texto: 'CHIAPAS: EL ÚNICO ESTADO', big: true, color: '#ffd84d' },
      { l: 3, w: 'siete', texto: '2011: ~7,000 TONELADAS', big: true, color: '#ffd84d' },
      { l: 4, w: 'diez', texto: '8 DE CADA 10', big: true, color: '#ffd84d' },
      { l: 4, w: 'exportación', texto: 'CALIDAD DE EXPORTACIÓN', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'millón', texto: 'CASI 1 MILLÓN DE HECTÁREAS', big: true, color: '#ffd84d' },
      { l: 5, w: 'aptas', texto: 'APTAS PARA RAMBUTÁN', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'soconusco', texto: '📍 SOCONUSCO · TUXTLA CHICO', big: true, color: '#ffd84d' },
      { l: 7, w: 'país', texto: '¿A QUÉ PAÍS?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 9 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: OTRO SECRETO', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 52 · corto 29
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [9, 21, 32, 31],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '🍒 ¿CUÁNTOS POR RACIMO?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'diez', texto: '¡DE 10 A 20!', big: true, color: '#ffd84d' },
      { l: 2, w: 'cuelgan', texto: 'RACIMOS ROJOS', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'corta', texto: '✂️ RACIMO POR RACIMO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 53 · corto 30
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [32, 30, 31, 21],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '🌳 ¿CUÁNTOS FRUTOS DA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'mil', texto: '¡5,000 O MÁS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'árbol', texto: 'UN SOLO ÁRBOL', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'huerta', texto: 'IMAGINA UNA HUERTA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 54 · corto 31
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [32, 30, 60, 41],
    rotulos: [
      { l: 0, w: 'medir', texto: '🍃 ¿CUÁNTO MIDE SU HOJA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'treinta', texto: '¡HASTA 30 CM!', big: true, color: '#ffd84d' },
      { l: 2, w: 'hojuelas', texto: 'VARIOS PARES DE HOJUELAS', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'sombra', texto: '🌳 SOMBRA FRESCA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 55 · corto 32
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [21, 30, 31, 26],
    rotulos: [
      { l: 0, w: 'toneladas', texto: '¿TONELADAS POR HECTÁREA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'veinte', texto: '¡HASTA 20 TONELADAS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'menos', texto: 'UNO JOVEN, MUCHO MENOS', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'vendemos', texto: '🚛 VENTA POR TONELADA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 56 · corto 33
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [23, 30, 12, 37],
    rotulos: [
      { l: 0, w: 'sirve', texto: '🌰 ¿PARA QUÉ SIRVE LA SEMILLA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'jabón', texto: '¡PARA HACER JABÓN!', big: true, color: '#ffd84d' },
      { l: 2, w: 'aceites', texto: 'TIENE ACEITES NATURALES', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'aprovecha', texto: 'SE APROVECHA TODO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 57 · corto 34
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [22, 21, 61, 31],
    rotulos: [
      { l: 0, w: 'mineral', texto: '💪 ¿QUÉ MINERAL DESTACA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'manganeso', texto: '¡EL MANGANESO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'aporta', texto: 'EL QUE MÁS APORTA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'nutritivo', texto: 'RICO Y NUTRITIVO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 58 · Secretos del rambután, parte 10
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [30, 50, 51, 52, 53, 54, 35, 32, 9],
    lugares: [],
    rotulos: [
      { l: 0, w: 'lugar', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'exigente', texto: '🧐 MUY EXIGENTE', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'ecuador', texto: '🌍 CERCA DEL ECUADOR', big: true, color: '#ffd84d' },
      { l: 1, w: 'latitud', texto: 'A 12–15° DE LATITUD', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'norte', texto: 'TUXTLA CHICO: ~15° N', big: true, color: '#ffd84d' },
      { l: 2, w: 'franja', texto: '✅ DENTRO DE LA FRANJA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'quinientos', texto: '⛰️ MENOS DE 500 M', big: true, color: '#ffd84d' },
      { l: 4, w: 'metros', texto: 'TUXTLA CHICO: ~320 M', big: true, color: '#ffd84d' },
      { l: 4, w: 'medida', texto: '✅ A SU MEDIDA', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'profundo', texto: '🌱 SUELO PROFUNDO', big: true, color: '#ffd84d' },
      { l: 5, w: 'agua', texto: 'RICO Y CON BUEN DRENAJE', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'soconusco', texto: '💚 SOCONUSCO + RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'exigente', texto: '¿LO SABÍAS?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 10 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: OTRO SECRETO', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 59 · corto 35
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [21, 30, 36, 35],
    rotulos: [
      { l: 0, w: 'mes', texto: '🎉 ¿EN QUÉ MES ES SU FERIA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'agosto', texto: '¡EN AGOSTO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'fiesta', texto: '🇹🇭 EN TAILANDIA, CADA AÑO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'abril', texto: '🚛 AQUÍ: VENTA DESDE ABRIL', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 60 · corto 36
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [42, 32, 54, 28],
    rotulos: [
      { l: 0, w: 'usa', texto: '🌳 ¿QUÉ MÁS SE USA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'corteza', texto: '¡RAÍZ, CORTEZA Y HOJAS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'tradicional', texto: 'MEDICINA TRADICIONAL', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'todo', texto: 'UN ÁRBOL QUE LO DA TODO', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 61 · Secretos del rambután, parte 11
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [30, 31, 26, 21, 57, 37, 32, 35, 33],
    vuelo: [null, null, null, null, null, null, null, null, null, null],
    rotulos: [
      { l: 0, w: 'ciudad', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'compras', texto: '🛒 ASÍ NOS COMPRAS', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'tonelada', texto: '1️⃣ POR TONELADA', big: true, color: '#ffd84d' },
      { l: 1, w: 'pedido', texto: 'DESDE 5 TONELADAS', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'tráiler', texto: '2️⃣ TRAE TU TRÁILER 🚛', big: true, color: '#ffd84d' },
      { l: 2, w: 'tuxtla', texto: 'SE CARGA EN TUXTLA CHICO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'abril', texto: '3️⃣ VENTA DESDE ABRIL', big: true, color: '#ffd84d' },
      { l: 3, w: 'apartar', texto: '📅 APARTA DESDE AHORA', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'preséntate', texto: '4️⃣ PRESÉNTATE', big: true, color: '#ffd84d' },
      { l: 4, w: 'negocio', texto: 'NOMBRE · NEGOCIO · CIUDAD', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'probar', texto: '😋 VEN A PROBARLA', big: true, color: '#ffd84d' },
      { l: 5, w: 'temporada', texto: 'EN TEMPORADA, EN LA HUERTA', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'punto', texto: 'LISTO PARA TU MERCADO', big: true, color: '#ffd84d' },
      { l: 7, w: 'ciudad', texto: '¿DESDE QUÉ CIUDAD?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 11 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: OTRO SECRETO', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 62 · corto 37
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [31, 21, 26, 35],
    rotulos: [
      { l: 0, w: 'mínimo', texto: '🚛 ¿PEDIDO MÍNIMO?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'cinco', texto: '¡5 TONELADAS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'tráiler', texto: 'TRAE TU TRÁILER', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'abril', texto: '📅 VENTA DESDE ABRIL', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 63 · corto 38
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [30, 21, 64, 39],
    rotulos: [
      { l: 0, w: 'idioma', texto: '🗣️ ¿EN QUÉ IDIOMA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'malayo', texto: '¡EN MALAYO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'malasia', texto: 'RAMBUT = PELO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'peluda', texto: 'UNA FRUTA PELUDA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 64 · Secretos del rambután, parte 12 (las abejas nativas)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [10, 59, 10, 58, 31, 11, 21, 11, 32],
    rotulos: [
      { l: 0, w: 'rambután', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'aliada', texto: '🐝 SU ALIADA DIMINUTA', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'nativa', texto: '🐝 ABEJA NATIVA', big: true, color: '#ffd84d' },
      { l: 1, w: 'chiquita', texto: 'SIN AGUIJÓN', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'flores', texto: '🌼 FLORES PEQUEÑITAS', big: true, color: '#ffd84d' },
      { l: 2, w: 'polen', texto: 'NECESITAN QUIEN LLEVE EL POLEN', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'metapa', texto: 'METAPA DE DOMÍNGUEZ', big: true, color: '#ffd84d' },
      { l: 3, w: 'taparon', texto: 'FLORES TAPADAS vs. LIBRES', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'nueve', texto: '¡9 VECES MÁS FRUTA!', big: true, color: '#ffd84d' },
      { l: 5, w: 'colmenas', texto: '🍯 COLMENAS EN EL HUERTO', big: true, color: '#ffd84d' },
      { l: 6, w: 'tres', texto: 'DE 3.5 A 7 TON POR HECTÁREA', big: true, color: '#ffd84d' },
      { l: 6, w: 'doble', texto: '¡EL DOBLE EN 4 AÑOS!', fondo: '#133621', fila: 2 },
      { l: 7, w: 'conocías', texto: '¿LAS CONOCÍAS?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 12 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: OTRO SECRETO', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 65 · Secretos del rambután, parte 13 (velas, jabón y seda)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [23, 40, 13, 12, 14, 15, 22, 37, 33],
    rotulos: [
      { l: 0, w: 'semilla', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'velas', texto: '🕯️ ¿VELAS DE RAMBUTÁN?', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'semilla', texto: 'LO QUE TODOS TIRAN', big: true, color: '#ffd84d' },
      { l: 1, w: 'basura', texto: 'LA SEMILLA', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'grasa', texto: 'GRASA NATURAL', big: true, color: '#ffd84d' },
      { l: 2, w: 'cacao', texto: 'COMO MANTECA DE CACAO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'velas', texto: '🕯️ VELAS Y JABÓN 🧼', big: true, color: '#ffd84d' },
      { l: 3, w: 'lámparas', texto: 'ACEITE PARA LÁMPARAS', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'cáscara', texto: 'LA CÁSCARA TIÑE', big: true, color: '#ffd84d' },
      { l: 4, w: 'negro', texto: 'SEDA NEGRA', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'brotes', texto: '🌿 LOS BROTES TIERNOS', big: true, color: '#ffd84d' },
      { l: 5, w: 'verde', texto: 'SEDA VERDE', fondo: '#133621', fila: 2 },
      { l: 6, w: 'fruta', texto: 'LO MEJOR: LA FRUTA', big: true, color: '#ffd84d' },
      { l: 7, w: 'sorprendió', texto: '¿QUÉ TE SORPRENDIÓ?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 13 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'mañana', texto: 'MAÑANA: OTRO SECRETO', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 66 · corto 39
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [39, 31, 29, 24],
    rotulos: [
      { l: 0, w: 'variedades', texto: '¿CUÁNTAS VARIEDADES?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'doscientas', texto: '¡MÁS DE 200!', big: true, color: '#ffd84d' },
      { l: 2, w: 'asia', texto: 'EN EL ASIA TROPICAL', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'pelitos', texto: 'TODAS CON PELITOS', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 67 · corto 40
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [10, 30, 31, 11],
    rotulos: [
      { l: 0, w: 'cuántas', texto: '🐝 ¿CUÁNTAS VECES MÁS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'nueve', texto: '¡9 VECES MÁS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'soconusco', texto: 'ESTUDIO EN EL SOCONUSCO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'aguijón', texto: 'ABEJAS SIN AGUIJÓN', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 68 · corto 41
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [37, 13, 14, 14],
    rotulos: [
      { l: 0, w: 'color', texto: '🧵 ¿DE QUÉ COLOR TIÑE?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'negra', texto: '¡NEGRA!', big: true, color: '#ffd84d' },
      { l: 2, w: 'plantas', texto: 'MEZCLADA CON OTRAS PLANTAS', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'rojo', texto: '¿DIJISTE ROJO?', fondo: '#9b1c23' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 69 · corto 42
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [62, 30, 63, 62],
    rotulos: [
      { l: 0, w: 'litros', texto: '🌧️ ¿CUÁNTA LLUVIA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'dos', texto: '¡2,000 A 3,000 LITROS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'soconusco', texto: 'POR M², CADA AÑO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'lluvia', texto: 'AQUÍ NO FALTA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 70 · Secretos del rambután, parte 14 (sembrar la semilla)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [40, 16, 16, 42, 28, 18, 32, 17, 35],
    rotulos: [
      { l: 0, w: 'rambután', texto: 'SECRETOS DEL RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'semilla', texto: '🌱 ¿Y SI LA SIEMBRAS?', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'espera', texto: '1️⃣ LA SEMILLA NO ESPERA', big: true, color: '#ffd84d' },
      { l: 1, w: 'seca', texto: 'SI SE SECA, YA NO NACE', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'fresca', texto: 'SE SIEMBRA FRESCA', big: true, color: '#ffd84d' },
      { l: 3, w: 'tres', texto: '2️⃣ HASTA 2 DE 3 SON MACHOS', big: true, color: '#ffd84d' },
      { l: 3, w: 'fruta', texto: 'Y NO DAN FRUTA', fondo: '#9b1c23', fila: 2 },
      { l: 4, w: 'primera', texto: '⏳ DE 4 A 6 AÑOS', big: true, color: '#ffd84d' },
      { l: 5, w: 'injerto', texto: 'EL TRUCO: EL INJERTO', big: true, color: '#ffd84d' },
      { l: 5, w: 'yema', texto: 'YEMA + PLANTA JOVEN', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'madre', texto: 'IGUAL QUE SU ÁRBOL MADRE', big: true, color: '#ffd84d' },
      { l: 7, w: 'sembrado', texto: '¿TÚ LA HAS SEMBRADO?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 14 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'final', texto: 'MAÑANA: EL GRAN FINAL', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 71 · Secretos del rambután, parte 15 (el gran final)
  {
    orden: [18, 18, 18, 18, 18, 18, 18, 18, 18, 11],
    tomas: [31, 20, 30, 10, 12, 31, 35, 33, 9],
    rotulos: [
      { l: 0, w: 'secretos', texto: '15 SECRETOS, 1 FRUTA', big: true, color: '#ffd84d' },
      { l: 0, w: 'final', texto: '🎬 EL GRAN FINAL', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'asia', texto: '🌏 DESDE ASIA…', big: true, color: '#ffd84d' },
      { l: 1, w: 'soconusco', texto: 'HASTA EL SOCONUSCO', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'suaves', texto: 'PELITOS SUAVES', big: true, color: '#ffd84d' },
      { l: 2, w: 'dulce', texto: 'BLANCO, DULCE Y JUGOSO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'abeja', texto: '🐝 SU ABEJA AYUDANTE', big: true, color: '#ffd84d' },
      { l: 4, w: 'velas', texto: '🕯️ VELAS Y JABÓN', big: true, color: '#ffd84d' },
      { l: 5, w: 'cuatrocientos', texto: '¡HASTA 400 KILOS!', big: true, color: '#ffd84d' },
      { l: 5, w: 'año', texto: 'UN SOLO ÁRBOL, EN UN AÑO', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'tuxtla', texto: '📍 TUXTLA CHICO, CHIAPAS', big: true, color: '#ffd84d' },
      { l: 7, w: 'favorito', texto: '¿TU SECRETO FAVORITO?', fondo: '#3a2a20' },
      { l: 7, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 8, w: 'parte', texto: 'PARTE 15 DE 15', big: true, color: '#ffd84d' },
      { l: 8, w: 'gracias', texto: '¡GRACIAS POR ACOMPAÑARNOS!', fondo: '#133621', fila: 2 },
    ],
  },
  // índice 72 · corto 43
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [17, 16, 42, 18],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '🌱 ¿CUÁNTOS SALEN MACHOS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'dos', texto: '¡HASTA 2 DE 3!', big: true, color: '#ffd84d' },
      { l: 2, w: 'injertados', texto: 'POR ESO SE INJERTAN', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'fruta', texto: 'ASÍ TODOS DAN FRUTA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 73 · corto 44
  {
    orden: [18, 18, 18, 18, 11],
    tomas: [10, 30, 39, 9],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '🌼 DE FLOR A FRUTA: ¿DÍAS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'ciento', texto: '¡UNOS 110 DÍAS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'meses', texto: 'CASI 4 MESES', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'prisa', texto: 'SIN PRISA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
    ],
  },
  // índice 74 · Chiapas desde el cielo, parte 1 (El Chichón)
  {
    orden: [19, 19, 19, 19, 19, 19, 19, 18, 19, 19, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 9, 8, 9],
    lugares: [{ k: 'chichon', toma: 2 }, { k: 'chichon', toma: 0 }, { k: 'chichon', toma: 1, noche: true }, { k: 'chichon', toma: 3, ceniza: 1 }, { k: 'chichon', toma: 1, ceniza: 1, giro: -1 }, { k: 'chichon', toma: 0, ceniza: 1, giro: -1 }, { k: 'chichon', toma: 2, giro: -1 }, null, { k: 'chichon', toma: 0 }, { k: 'chichon', toma: 1 }],
    rotulos: [
      { l: 0, w: 'turquesa', texto: '🌋 UN LAGO EN UN VOLCÁN', big: true, color: '#ffd84d' },
      { l: 0, w: 'chiapas', texto: 'CHIAPAS, MÉXICO', fondo: '#133621', fila: 2 },
      { l: 1, w: 'chichón', texto: 'VOLCÁN EL CHICHÓN', big: true, color: '#ffd84d' },
      { l: 1, w: 'siglos', texto: 'SIGLOS DORMIDO', fondo: '#3a2a20', fila: 2 },
      { l: 2, w: 'marzo', texto: '28 DE MARZO DE 1982', big: true, color: '#ffd84d' },
      { l: 3, w: 'explosiones', texto: 'EXPLOSIONES ENORMES', big: true, color: '#ffb070' },
      { l: 3, w: 'ceniza', texto: 'LA CENIZA TAPÓ EL CIELO', fondo: '#3a2a20', fila: 2 },
      { l: 4, w: 'tragedia', texto: 'UNA TRAGEDIA', fondo: '#9b1c23' },
      { l: 5, w: 'vuelta', texto: '🌍 DIO LA VUELTA AL MUNDO', big: true, color: '#ffd84d' },
      { l: 5, w: 'semanas', texto: 'EN UNAS 3 SEMANAS', fondo: '#3a2a20', fila: 2 },
      { l: 6, w: 'kilómetro', texto: 'CRÁTER: 1 KM DE ANCHO', big: true, color: '#ffd84d' },
      { l: 6, w: 'ácido', texto: 'LAGO ÁCIDO', fondo: '#133621', fila: 2 },
      { l: 7, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'tacaná', texto: 'OTRO VOLCÁN: EL TACANÁ', fondo: '#133621', fila: 2 },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'parte', texto: 'PARTE 1 DE 7', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: UN CAÑÓN GIGANTE', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 75 · Chiapas desde el cielo, parte 2 (Cañón del Sumidero)
  {
    orden: [19, 19, 19, 19, 19, 19, 19, 18, 19, 19, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 9, 8, 9],
    lugares: [{ k: 'sumidero', toma: 3 }, { k: 'sumidero', toma: 0 }, { k: 'sumidero', toma: 1 }, { k: 'sumidero', toma: 2 }, { k: 'sumidero', toma: 3, giro: -1 }, { k: 'sumidero', toma: 1, giro: -1 }, { k: 'sumidero', toma: 0, giro: -1 }, null, { k: 'sumidero', toma: 2, giro: -1 }, { k: 'sumidero', toma: 1 }],
    rotulos: [
      { l: 0, w: 'montaña', texto: 'UN RÍO PARTIÓ LA MONTAÑA', big: true, color: '#ffd84d' },
      { l: 0, w: 'mil', texto: 'PAREDES DE HASTA 1,000 METROS', fondo: '#3a2a20', fila: 2 },
      { l: 1, w: 'sumidero', texto: 'CAÑÓN DEL SUMIDERO', big: true, color: '#ffd84d' },
      { l: 1, w: 'tuxtla', texto: 'JUNTO A TUXTLA GUTIÉRREZ', fondo: '#133621', fila: 2 },
      { l: 2, w: 'grijalva', texto: 'RÍO GRIJALVA', big: true, color: '#ffd84d' },
      { l: 2, w: 'trece', texto: '13 KM DE ROCA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'millones', texto: '35 MILLONES DE AÑOS', big: true, color: '#ffd84d' },
      { l: 4, w: 'fósiles', texto: '🐚 FÓSILES MARINOS', big: true, color: '#ffd84d' },
      { l: 4, w: 'mar', texto: 'ESTUVO BAJO EL MAR', fondo: '#12405a', fila: 2 },
      { l: 5, w: 'cocodrilos', texto: '🐊 COCODRILOS', big: true, color: '#ffd84d' },
      { l: 5, w: 'aves', texto: 'CASI 200 ESPECIES DE AVES', fondo: '#133621', fila: 2 },
      { l: 6, w: 'serpiente', texto: 'UNA SERPIENTE VERDE', big: true, color: '#ffd84d' },
      { l: 7, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'lluvia', texto: 'LA LLUVIA DEL SOCONUSCO', fondo: '#133621', fila: 2 },
      { l: 8, w: 'conoces', texto: '¿YA LO CONOCES?', fondo: '#3a2a20' },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'parte', texto: 'PARTE 2 DE 7', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: EL RÍO TURQUESA', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 76 · Chiapas desde el cielo, parte 3 (Agua Azul)
  {
    orden: [19, 19, 19, 19, 19, 19, 19, 18, 19, 19, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 9, 8, 9],
    lugares: [{ k: 'aguaazul', toma: 0, cascada: 0 }, { k: 'aguaazul', toma: 0 }, { k: 'aguaazul', toma: 1 }, { k: 'aguaazul', toma: 0, cascada: 1 }, { k: 'aguaazul', toma: 0, cascada: 3 }, { k: 'aguaazul', toma: 0, cascada: 2, agua: [1, 0] }, { k: 'aguaazul', toma: 0, cascada: 0, giro: -1, agua: [0, 1] }, null, { k: 'aguaazul', toma: 0, cascada: 2 }, { k: 'aguaazul', toma: 1, giro: -1 }],
    rotulos: [
      { l: 0, w: 'turquesa', texto: '¿POR QUÉ ES TURQUESA?', big: true, color: '#ffd84d' },
      { l: 1, w: 'azul', texto: 'CASCADAS DE AGUA AZUL', big: true, color: '#ffd84d' },
      { l: 1, w: 'palenque', texto: 'A 70 KM DE PALENQUE', fondo: '#133621', fila: 2 },
      { l: 2, w: 'caliza', texto: 'PIEDRA CALIZA', big: true, color: '#ffd84d' },
      { l: 2, w: 'minerales', texto: 'AGUA LLENA DE MINERALES', fondo: '#12405a', fila: 2 },
      { l: 3, w: 'capa', texto: 'UNA CAPA DURA', big: true, color: '#ffd84d' },
      { l: 4, w: 'escalones', texto: 'ASÍ NACEN LOS ESCALONES', big: true, color: '#ffd84d' },
      { l: 5, w: 'noviembre', texto: 'NOVIEMBRE DE 2017', big: true, color: '#ffd84d' },
      { l: 5, w: 'agua', texto: 'CASI SIN AGUA', fondo: '#9b1c23', fila: 2 },
      { l: 6, w: 'volvió', texto: '¡EL AGUA VOLVIÓ! 💧', big: true, color: '#ffd84d' },
      { l: 7, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'agua', texto: 'EL AGUA DA VIDA 💧', fondo: '#133621', fila: 2 },
      { l: 8, w: 'nadar', texto: '¿NADARÍAS AQUÍ?', fondo: '#12405a' },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'parte', texto: 'PARTE 3 DE 7', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: LOS LAGOS DE COLORES', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 77 · corto 45
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'chichon', toma: 2 }, { k: 'chichon', toma: 0 }, { k: 'chichon', toma: 2 }, { k: 'chichon', toma: 1 }],
    rotulos: [
      { l: 0, w: 'cómo', texto: '🌋 ¿CÓMO SE LLAMA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'chichón', texto: '¡EL CHICHÓN!', big: true, color: '#ffd84d' },
      { l: 2, w: 'kilómetro', texto: 'CRÁTER DE 1 KM', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'nació', texto: 'NACIÓ EN 1982', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 78 · corto 46
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'chichon', toma: 3, ceniza: 1 }, { k: 'chichon', toma: 0 }, { k: 'chichon', toma: 1 }, { k: 'chichon', toma: 2 }],
    rotulos: [
      { l: 0, w: 'cuántas', texto: '🌍 ¿EN CUÁNTAS SEMANAS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'tres', texto: '¡UNAS 3 SEMANAS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'chichón', texto: 'VOLCÁN EL CHICHÓN', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'selva', texto: 'LA SELVA VOLVIÓ 🌿', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 79 · corto 47
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'sumidero', toma: 3 }, { k: 'sumidero', toma: 1 }, { k: 'sumidero', toma: 2 }, { k: 'sumidero', toma: 0 }],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '📏 ¿CUÁNTOS METROS?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'mil', texto: '¡HASTA 1,000 METROS!', big: true, color: '#ffd84d' },
      { l: 2, w: 'roca', texto: '1 KM DE PURA ROCA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'grijalva', texto: 'RÍO GRIJALVA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 80 · corto 48
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'sumidero', toma: 1 }, { k: 'sumidero', toma: 0 }, { k: 'sumidero', toma: 3 }, { k: 'sumidero', toma: 2 }],
    rotulos: [
      { l: 0, w: 'cuál', texto: '¿QUÉ REPTIL VIVE AQUÍ?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'cocodrilo', texto: '🐊 ¡EL COCODRILO!', big: true, color: '#ffd84d' },
      { l: 2, w: 'sumidero', texto: 'CAÑÓN DEL SUMIDERO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'ojos', texto: 'ABRE BIEN LOS OJOS 👀', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 81 · corto 49
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'aguaazul', toma: 0, cascada: 0 }, { k: 'aguaazul', toma: 1 }, { k: 'aguaazul', toma: 0, cascada: 3 }, { k: 'aguaazul', toma: 0, cascada: 2 }],
    rotulos: [
      { l: 0, w: 'qué', texto: '¿QUÉ LO PINTA ASÍ?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'minerales', texto: '¡LOS MINERALES!', big: true, color: '#ffd84d' },
      { l: 2, w: 'caliza', texto: 'DE LA PIEDRA CALIZA', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'azul', texto: 'CASCADAS DE AGUA AZUL', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 82 · corto 50
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'aguaazul', toma: 0, cascada: 2, agua: [1, 0] }, { k: 'aguaazul', toma: 0, cascada: 1, agua: [0, 0] }, { k: 'aguaazul', toma: 1 }, { k: 'aguaazul', toma: 0, cascada: 0, agua: [0, 1] }],
    rotulos: [
      { l: 0, w: 'cómo', texto: '💧 ¿CÓMO SE LLAMAN?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'azul', texto: '¡AGUA AZUL!', big: true, color: '#ffd84d' },
      { l: 2, w: 'rocas', texto: 'LAS ROCAS BLOQUEARON EL RÍO', fondo: '#3a2a20', fila: 2 },
      { l: 3, w: 'volvió', texto: 'EL AGUA VOLVIÓ', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 83 · Chiapas desde el cielo, parte 4 (montebello)
  {
    orden: [19, 19, 19, 19, 19, 19, 19, 18, 19, 19, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 9, 8, 9],
    lugares: [{ k: 'montebello', toma: 1 }, { k: 'montebello', toma: 0 }, { k: 'montebello', toma: 0, giro: -1 }, { k: 'montebello', toma: 2 }, { k: 'montebello', toma: 3 }, { k: 'montebello', toma: 1, giro: -1 }, { k: 'montebello', toma: 2, giro: -1 }, null, { k: 'montebello', toma: 3, giro: -1 }, { k: 'montebello', toma: 0 }],
    rotulos: [
      { l: 0, w: 'colores', texto: '¿POR QUÉ TANTOS COLORES?', big: true, color: '#ffd84d' },
      { l: 1, w: 'montebello', texto: 'LAGUNAS DE MONTEBELLO', big: true, color: '#ffd84d' },
      { l: 2, w: 'cincuenta', texto: '59 LAGOS', big: true, color: '#ffd84d' },
      { l: 2, w: 'verdes', texto: 'VERDES, TURQUESAS, AZULES…', fondo: '#12405a', fila: 2 },
      { l: 3, w: 'minerales', texto: 'LOS MINERALES', big: true, color: '#ffd84d' },
      { l: 4, w: 'mil', texto: 'DE 1,500 A 1,800 METROS', fondo: '#133621' },
      { l: 5, w: 'mil', texto: 'AÑO 1959', big: true, color: '#ffd84d' },
      { l: 5, w: 'primer', texto: 'PRIMER PARQUE NACIONAL DE CHIAPAS', fondo: '#133621', fila: 2 },
      { l: 6, w: 'color', texto: 'PIERDEN SU COLOR', big: true, color: '#ffd84d' },
      { l: 6, w: 'sucia', texto: 'AGUA SUCIA Y TALA', fondo: '#9b1c23', fila: 2 },
      { l: 7, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'calor', texto: 'PREFIERE EL CALOR', fondo: '#133621', fila: 2 },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d' },
      { l: 9, w: 'parte', texto: 'PARTE 4 DE 7', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: LA CIUDAD MAYA DEL RÍO', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 84 · Chiapas desde el cielo, parte 5 (yaxchilan)
  {
    orden: [19, 19, 19, 19, 19, 19, 19, 18, 19, 19, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 9, 8, 9],
    lugares: [{ k: 'yaxchilan', toma: 1 }, { k: 'yaxchilan', toma: 3 }, { k: 'yaxchilan', toma: 0, giro: -1 }, { k: 'yaxchilan', toma: 2, lancha: true }, { k: 'yaxchilan', toma: 0, mascara: true, pieza: 'dintel25' }, { k: 'yaxchilan', toma: 0, mascara: true, pieza: 'dintel24' }, { k: 'yaxchilan', toma: 1, pieza: 'jaguar' }, null, { k: 'yaxchilan', toma: 2, giro: -1 }, { k: 'yaxchilan', toma: 3 }],
    rotulos: [
      { l: 0, w: 'ciudad', texto: 'UNA CIUDAD MAYA ESCONDIDA', big: true, color: '#ffd84d' },
      { l: 1, w: 'yaxchilán', texto: 'YAXCHILÁN', big: true, color: '#ffd84d' },
      { l: 2, w: 'usumacinta', texto: 'RÍO USUMACINTA', big: true, color: '#ffd84d' },
      { l: 2, w: 'guatemala', texto: 'ENFRENTE: GUATEMALA', fondo: '#12405a', fila: 2 },
      { l: 3, w: 'lancha', texto: 'SE LLEGA EN LANCHA', big: true, color: '#ffd84d' },
      { l: 4, w: 'cien', texto: 'MÁS DE 100 TEXTOS', big: true, color: '#ffd84d' },
      { l: 4, w: 'grabados', texto: 'GRABADOS EN PIEDRA', fondo: '#3a2a20', fila: 2 },
      { l: 5, w: 'escudo', texto: 'ESCUDO JAGUAR', big: true, color: '#ffd84d' },
      { l: 5, w: 'sesenta', texto: 'CERCA DE 60 AÑOS DE REY', fondo: '#133621', fila: 2 },
      { l: 6, w: 'abandonada', texto: 'ABANDONADA', big: true, color: '#ffd84d' },
      { l: 6, w: 'selva', texto: 'LA SELVA LA CUBRIÓ', fondo: '#133621', fila: 2 },
      { l: 7, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'asia', texto: 'LLEGÓ DE ASIA', fondo: '#133621', fila: 2 },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d' },
      { l: 9, w: 'parte', texto: 'PARTE 5 DE 7', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: LA TUMBA SECRETA', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 85 · Chiapas desde el cielo, parte 6 (palenque)
  {
    orden: [19, 19, 19, 19, 19, 19, 19, 18, 19, 19, 11],
    tomas: [0, 1, 2, 3, 4, 5, 6, 9, 8, 9],
    lugares: [{ k: 'palenque', toma: 1 }, { k: 'palenque', toma: 5, gala: true }, { k: 'palenque', toma: 3 }, { k: 'palenque', toma: 4 }, { k: 'palenque', toma: 3, giro: -1 }, { k: 'palenque', toma: 0, mascara: true }, { k: 'palenque', toma: 0, mascara: true, pieza: 'pakal' }, null, { k: 'palenque', toma: 3, gala: true }, { k: 'palenque', toma: 0, gala: true }],
    rotulos: [
      { l: 0, w: 'rey', texto: 'AQUÍ DURMIÓ UN REY', big: true, color: '#ffd84d' },
      { l: 1, w: 'palenque', texto: 'PALENQUE', big: true, color: '#ffd84d' },
      { l: 2, w: 'escalera', texto: 'UNA ESCALERA LLENA DE PIEDRAS', fondo: '#3a2a20' },
      { l: 3, w: 'tres', texto: 'MÁS DE 3 AÑOS', big: true, color: '#ffd84d' },
      { l: 4, w: 'junio', texto: 'JUNIO DE 1952', big: true, color: '#ffd84d' },
      { l: 4, w: 'tumba', texto: '¡APARECIÓ UNA TUMBA!', fondo: '#9b1c23', fila: 2 },
      { l: 5, w: 'pakal', texto: 'EL REY PAKAL', big: true, color: '#ffd84d' },
      { l: 5, w: 'jade', texto: 'MÁSCARA DE JADE', fondo: '#133621', fila: 2 },
      { l: 6, w: 'doce', texto: 'REY A LOS 12 AÑOS', big: true, color: '#ffd84d' },
      { l: 7, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'cacao', texto: 'TIERRA DE CACAO 🍫', fondo: '#133621', fila: 2 },
      { l: 8, w: 'conoces', texto: '¿YA LO CONOCES?', fondo: '#12405a' },
      { l: 8, w: 'comentarios', texto: 'CUÉNTAME 👇', big: true, color: '#ffd84d', fila: 2 },
      { l: 9, w: 'parte', texto: 'PARTE 6 DE 7', big: true, color: '#ffd84d' },
      { l: 9, w: 'mañana', texto: 'MAÑANA: EL GRAN FINAL', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 86 · Chiapas desde el cielo, parte 7 (tacana)
  {
    orden: [19, 19, 19, 19, 19, 19, 18, 19, 19, 11],
    tomas: [0, 1, 2, 3, 4, 5, 9, 7, 8],
    lugares: [{ k: 'tacana', toma: 1 }, { k: 'tacana', toma: 0 }, { k: 'tacana', toma: 1, giro: -1, capa: 'frontera' }, { k: 'tacana', toma: 4, capa: 'erupcion' }, { k: 'tacana', toma: 6, giro: -1, noche: true, capa: 'pueblos' }, { k: 'tacana', toma: 5, capa: 'rios' }, { k: 'tacana', toma: 3, giro: -1 }, { k: 'aguaazul', toma: 0, cascada: 0 }, { k: 'tacana', toma: 0, quetzal: true }],
    rotulos: [
      { l: 0, w: 'cuatro', texto: 'MÁS DE 4,000 METROS', big: true, color: '#ffd84d' },
      { l: 1, w: 'tacaná', texto: 'VOLCÁN TACANÁ', big: true, color: '#ffd84d' },
      { l: 1, w: 'segunda', texto: 'EL 2.º MÁS ALTO DE CENTROAMÉRICA', fondo: '#133621', fila: 2 },
      { l: 2, w: 'tajumulco', texto: 'EL 1.º: TAJUMULCO', fondo: '#3a2a20' },
      { l: 2, w: 'frontera', texto: 'UN VOLCÁN, DOS PAÍSES', big: true, color: '#ffd84d' },
      { l: 3, w: 'mayo', texto: 'MAYO DE 1986', big: true, color: '#ffd84d' },
      { l: 3, w: 'erupción', texto: 'ERUPCIÓN PEQUEÑA', fondo: '#9b1c23', fila: 2 },
      { l: 4, w: 'doscientas', texto: 'MÁS DE 250,000 PERSONAS', fondo: '#133621' },
      { l: 5, w: 'ríos', texto: 'AQUÍ BAJAN LOS RÍOS', big: true, color: '#ffd84d' },
      { l: 6, w: 'rambután', texto: 'TIERRA DE RAMBUTÁN', big: true, color: '#ffd84d' },
      { l: 7, w: 'cuál', texto: '¿CUÁL TE GUSTÓ MÁS?', big: true, color: '#ffd84d' },
      { l: 8, w: 'parte', texto: 'PARTE 7 DE 7', big: true, color: '#ffd84d' },
      { l: 8, w: 'gracias', texto: 'GRACIAS POR VOLAR CON NOSOTROS', fondo: '#3a2a20', fila: 2 },
    ],
  },
  // índice 87 · corto 51
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'montebello', toma: 1 }, { k: 'montebello', toma: 0 }, { k: 'montebello', toma: 0 }, { k: 'montebello', toma: 2 }],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '¿CUÁNTOS LAGOS HAY?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'cincuenta', texto: '¡59 LAGOS!', big: true, color: '#ffd84d' },
      { l: 3, w: 'minerales', texto: 'EL COLOR: SUS MINERALES', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 88 · corto 52
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'montebello', toma: 2 }, { k: 'montebello', toma: 3 }, { k: 'montebello', toma: 0 }, { k: 'montebello', toma: 1 }],
    rotulos: [
      { l: 0, w: 'primer', texto: '¿CUÁL FUE EL PRIMER PARQUE NACIONAL?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'montebello', texto: '¡MONTEBELLO!', big: true, color: '#ffd84d' },
      { l: 3, w: 'guatemala', texto: 'CERCA DE GUATEMALA', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 89 · corto 53
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'yaxchilan', toma: 0 }, { k: 'yaxchilan', toma: 1 }, { k: 'yaxchilan', toma: 2, lancha: true }, { k: 'yaxchilan', toma: 3 }],
    rotulos: [
      { l: 0, w: 'cómo', texto: '¿CÓMO SE LLEGA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'lancha', texto: '¡EN LANCHA!', big: true, color: '#ffd84d' },
      { l: 3, w: 'yaxchilán', texto: 'YAXCHILÁN, CHIAPAS', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 90 · corto 54
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'yaxchilan', toma: 0, mascara: true, pieza: 'dintel24' }, { k: 'yaxchilan', toma: 4 }, { k: 'yaxchilan', toma: 0, mascara: true, pieza: 'dintel24', giro: -1 }, { k: 'yaxchilan', toma: 0 }],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '¿CUÁNTOS AÑOS FUE REY?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'sesenta', texto: '¡CERCA DE 60!', big: true, color: '#ffd84d' },
      { l: 3, w: 'yaxchilán', texto: 'YAXCHILÁN, CHIAPAS', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 91 · corto 55
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'palenque', toma: 0, mascara: true }, { k: 'palenque', toma: 3, gala: true }, { k: 'palenque', toma: 0, mascara: true, giro: -1 }, { k: 'palenque', toma: 5 }],
    rotulos: [
      { l: 0, w: 'piedra', texto: '¿DE QUÉ PIEDRA ERA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'jade', texto: '¡DE JADE!', big: true, color: '#ffd84d' },
      { l: 3, w: 'palenque', texto: 'PALENQUE, 1952', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 92 · corto 56
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'palenque', toma: 0, mascara: true, pieza: 'pakal' }, { k: 'palenque', toma: 3, gala: true }, { k: 'palenque', toma: 0, mascara: true, pieza: 'pakal', giro: -1 }, { k: 'palenque', toma: 5, giro: -1, gala: true }],
    rotulos: [
      { l: 0, w: 'cuántos', texto: '¿CUÁNTOS AÑOS TENÍA?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'doce', texto: '¡12 AÑOS!', big: true, color: '#ffd84d' },
      { l: 3, w: 'palenque', texto: 'PALENQUE, CHIAPAS', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 93 · corto 57
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'tacana', toma: 0 }, { k: 'tacana', toma: 1 }, { k: 'tacana', toma: 2 }, { k: 'tacana', toma: 3 }],
    rotulos: [
      { l: 0, w: 'cuánto', texto: '¿CUÁNTO MIDE?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'cuatro', texto: '¡MÁS DE 4,000 METROS!', big: true, color: '#ffd84d' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índice 94 · corto 58
  {
    orden: [19, 19, 19, 19, 18, 11],
    tomas: [0, 1, 2, 3, 9],
    lugares: [{ k: 'tacana', toma: 0 }, { k: 'tacana', toma: 2 }, { k: 'tacana', toma: 4, capa: 'erupcion' }, { k: 'tacana', toma: 0 }],
    rotulos: [
      { l: 0, w: 'año', texto: '¿EN QUÉ AÑO FUE?', big: true, color: '#ffd84d' },
      { l: 0, w: 'segundos', texto: '⏱️ TIENES 3 SEGUNDOS', fondo: '#9b1c23', fila: 3, giro: 2 },
      { l: 1, w: 'tres', texto: '3', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'dos', texto: '2', big: true, color: '#fff', fila: 2, gigante: true },
      { l: 1, w: 'uno', texto: '1', big: true, color: '#ffb070', fila: 2, gigante: true },
      { l: 2, w: 'ochenta', texto: '¡EN 1986!', big: true, color: '#ffd84d' },
      { l: 3, w: 'vigilan', texto: 'HOY LO VIGILAN', fondo: '#133621' },
      { l: 3, w: 'comentarios', texto: '¿LE ATINASTE? 👇', color: '#ffd84d', big: true, fila: 2 },
      { l: 4, w: 'rambután', texto: '🔴 NUESTRO RAMBUTÁN', big: true, color: '#ffd84d' },
    ],
  },
  // índices 95-112 · México desde el cielo (6 partes y cortos 59-70); 113-130 · Volcanes de México (6 partes y cortos 71-82): los escribe voz_local/mexico.py
  ...(mexico as Episodio[]),
  // índices 131-136 · El mundo de los mayas (6 partes); 137-150 · cortos 83-96: los escribe voz_local/mundo.py
  ...(mundoMaya as Episodio[]),
  ...(guerraMexico as Episodio[]),
  ...(leyendasChiapas as Episodio[]),
  ...(piratasMexico as Episodio[]),
  ...(frutasHistoria as Episodio[]),
  ...(nuncaContado as Episodio[]),
  ...(ciudadesPerdidas as Episodio[]),
];

// los episodios de lugares reales esperan a que carguen el relieve y la foto de satélite
export const Tacana: React.FC<Tiempos & { ep?: Episodio }> = (p) => {
  const listo = useSitios([...new Set((p.ep?.lugares ?? []).flatMap((q) => (q ? [q.k] : [])))]);
  return listo ? <TacanaEscena {...p} /> : <AbsoluteFill style={{ background: '#05060a' }} />;
};
const TacanaEscena: React.FC<Tiempos & { ep?: Episodio }> = ({ voz, inicios, palabras, ep }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { w, h, u, tipo, fov } = useFormato();
  const hor = tipo === 'horizontal';
  const vert = tipo === 'vertical';
  const PROV = [0.2, 8.72, 13.05, 23.05, 30.62, 37.36, 47.36, 53.4, 60.5, 67.73, 79.42, 88.34, 96.63, 106.9];
  const s = PROV.map((x, i) => inicios[i] ?? x);
  s[0] = 0;
  const fin = palabras.length ? palabras[palabras.length - 1].t + 0.8 : s[13];
  s[13] = Math.max(s[12] + 3, fin);
  const W = (p: string, desde = 0, otro = 0) => cuando(palabras, p, desde, otro);
  let esc = s.filter((x) => t >= x).length - 1;
  // episodios: cada línea (o grupo de líneas seguidas con la misma escena) usa su escena del mundo 3D
  let tCard = 0;
  let trA = 0;
  let trB = 0;
  let regN = 0;
  let tramos: { a: number; b: number; e: number; l0: number; l1: number }[] = [];
  if (ep) {
    const finVoz = palabras.length ? palabras[palabras.length - 1].t + 0.8 : 60;
    // la tarjeta sale cuando la voz dice la marca en la última línea (no la del correo)
    const ultima = inicios[inicios.length - 1] ?? 0;
    tCard = W('ixchel', ultima - 0.3, W('ixel', ultima - 0.3, ultima)) - 0.2;
    const ini = inicios.map((x, i) => (i === 0 ? 0 : x));
    ep.orden.forEach((e, i) => {
      const a = ini[i] ?? finVoz;
      const b = ini[i + 1] ?? finVoz + 10;
      const ult = tramos[tramos.length - 1];
      if (ult && ult.e === e) {
        ult.b = b;
        ult.l1 = i;
      } else tramos.push({ a, b, e, l0: i, l1: i });
    });
    const tr = tramos.filter((x) => t >= x.a).pop() ?? tramos[0];
    esc = tr.e;
    trA = tr.a;
    trB = tr.b;
    regN = tramos.filter((x) => x.e === 14 && x.a < tr.a).length;
    for (let i = 0; i < 14; i++) s[i] = i < esc ? tr.a : i === esc ? tr.a : tr.b;
    s[13] = esc === 12 ? Math.max(tr.b, tCard) : tCard;
    if (esc === 12) s[12] = tr.a;
  }
  const k = (a: number, b: number) => suave(t, a, b);
  // línea de la voz que suena ahora (para el vuelo de la escena 15)
  const li = Math.max(0, inicios.map((x, i) => (i === 0 ? 0 : x)).filter((x) => t >= x).length - 1);
  // toma del mundo 3D para esta línea (los cortos reusan tomas de la parte larga)
  const lt = ep?.tomas?.[li] ?? li;
  // mundo de esta línea (la parte 15 cambia de mundo línea por línea)
  const mw = ep?.mundos?.[li] ?? null;
  const em = mw && ep ? { ...ep, ruta: mw === 'ruta', leyenda: mw === 'leyenda', capital: mw === 'capital' || mw === 'iximche', iximche: mw === 'iximche', lago: mw === 'lago', pipil: mw === 'pipil', final: mw === 'final' } : ep;
  const lerp = (a: THREE.Vector3, b: THREE.Vector3, x: number) => a.clone().lerp(b, x);
  // ventana [desde, hasta] de cada rótulo del episodio
  const ventana = (i: number): [number, number] => {
    const todos = ep!.rotulos;
    const r = todos[i];
    const tr = tramos.find((x) => r.l >= x.l0 && r.l <= x.l1);
    const inicio = (x: Rotulo) => {
      const a0 = (inicios[x.l] ?? 0) * (x.l === 0 ? 0 : 1);
      return x.w ? W(x.w, a0, a0 + 0.3) - 0.1 : a0 + 0.3;
    };
    const filas = (x: Rotulo) => [x.fila ?? 0, (x.fila ?? 0) + (x.big ? 1 : 0)];
    const [f0, f1] = filas(r);
    const desde = inicio(r);
    // se quita cuando termina su escena o cuando otro rótulo ocupa su lugar
    const choca = todos.slice(i + 1).filter((x) => {
      const [g0, g1] = filas(x);
      return g0 <= f1 && g1 >= f0;
    });
    const siguiente = choca.length ? Math.min(...choca.map(inicio)) : Infinity;
    // cada rótulo dura lo que dura su línea (los de fin de episodio, hasta la tarjeta)
    const finLinea = r.texto.startsWith('CONTINUARÁ') ? Infinity : inicios[r.l + 1] ?? Infinity;
    const hasta = Math.min(tr ? tr.b : desde + 4, tCard, siguiente, finLinea) - 0.2;
    return [desde, hasta];
  };
  // en el vuelo (escena 15) las etiquetas 3D se apagan mientras hay un rótulo o la tarjeta final, para que no se encimen
  const libre =
    ep && (esc === 15 || esc === 11)
      ? (1 - Math.max(0, ...ep.rotulos.map((_, i) => { const [a, b] = ventana(i); return k(a - 0.3, a) * (1 - k(b, b + 0.3)); }))) * (1 - k(tCard - 0.4, tCard))
      : 1;

  const etiquetas = useMemo(
    () => ({
      pacifico: etiqueta('OCÉANO PACÍFICO'),
      cocos: etiqueta('PLACA DE COCOS', '#cfeaff'),
      continente: etiqueta('PLACA NORTEAMERICANA'),
      mx: etiqueta('MÉXICO · CHIAPAS', '#ffffff', 'rgba(0,80,50,0.85)', '#ffffff'),
      gt: etiqueta('GUATEMALA · SAN MARCOS', '#ffffff', 'rgba(30,100,170,0.85)', '#ffffff'),
      mxCorto: etiqueta('MÉXICO', '#ffffff', 'rgba(0,80,50,0.85)', '#ffffff'),
      gtCorto: etiqueta('GUATEMALA', '#ffffff', 'rgba(30,100,170,0.85)', '#ffffff'),
      tacanaR: etiqueta('VOLCÁN TACANÁ', '#ffd08a', 'rgba(60,12,0,0.8)', FUEGO),
      tajumulco: etiqueta('VOLCÁN TAJUMULCO', '#ffd08a', 'rgba(60,12,0,0.8)', FUEGO),
      ...Object.fromEntries(Object.entries(REGION.pueblos).map(([n, v]) => [n, etiqueta(n, '#ffffff', v[2] === 'mx' ? 'rgba(90,10,14,0.82)' : 'rgba(10,40,90,0.82)', '#ffffff')])),
      magma: etiqueta('MAGMA', '#ffd08a', 'rgba(60,12,0,0.8)', FUEGO),
      tacana: etiqueta('VOLCÁN TACANÁ', '#ffd08a', 'rgba(60,12,0,0.8)', FUEGO),
      chiapas: etiqueta('CHIAPAS'),
      palenque: etiqueta('PALENQUE', '#ffe7b0', 'rgba(40,24,10,0.85)', ORO),
      sumidero: etiqueta('CAÑÓN DEL SUMIDERO', '#cfeaff', 'rgba(10,30,50,0.85)', '#7ac8ff'),
      sierra: etiqueta('SIERRA MADRE DE CHIAPAS', '#c8ffb8', 'rgba(10,40,12,0.8)', '#8dff7a'),
      izapa: etiqueta('IZAPA', '#ffe7b0', 'rgba(40,24,10,0.85)', ORO),
      soconusco: etiqueta('SOCONUSCO', '#c8ffb8', 'rgba(10,40,12,0.8)', '#8dff7a'),
      especies: ESPECIES.map((e) => etiqueta(e.nombre, CREMA, 'rgba(10,30,12,0.8)', e.fruto)),
    }),
    [],
  );

  // ¿qué mundo se ve?
  const tTacana = W('tacaná', 0, 3.2);
  const mapa = (esc === 0 && t < tTacana + 0.2 && (!ep || ep.orden[0] === 0)) || esc === 11 || esc === 12 || esc === 15;
  const diorama = esc >= 2 && esc <= 5;
  const real = !mapa && !diorama && esc <= 10;
  const reg = esc === 14;
  const izapa = esc === 16;
  const costa = esc === 17;
  const tributo = esc === 18;
  // lugares reales (relieve + satélite)
  const parada = esc === 19 ? ep?.lugares?.[li] ?? null : null;
  const t0li = li === 0 ? 0 : inicios[li] ?? 0;
  // sol de Izapa: en las líneas del mediodía sube hasta quedar justo encima
  const cenit = izapa ? (li === 0 ? k(t0li + 1, (inicios[1] ?? 12) - 2) : li === 5 ? k(W('cabeza', t0li, t0li + 9) - 1, W('cabeza', t0li, t0li + 9) + 1.5) : 0) : 0;
  const rebobina = izapa && ep?.rebobinar && li === 1 ? 1 - k((inicios[2] ?? 0) - 0.4, inicios[2] ?? 0) : 0;

  // cielo
  let cielo = cieloEntre('atardecer', 'atardecer', 0);
  let estrellas = 0;
  if (esc <= 1) {
    cielo = cieloEntre('atardecer', 'noche', esc === 1 ? 0.6 : 0.3);
    estrellas = esc === 1 ? 0.5 : 0;
  }
  if (esc === 6 || esc === 7) cielo = cieloEntre('dia', 'dia', 0);
  if (esc === 8) {
    cielo = cieloEntre('noche', 'noche', 0);
    estrellas = 0.3;
  }
  if (esc === 9) cielo = cieloEntre('amanecer', 'dia', k(s[9], s[10]));
  const lluviaF = esc === 10 ? k(s[10], s[10] + 1.5) * (1 - k(W('vida', s[10], s[10] + 3), W('vida', s[10], s[10] + 3) + 1.5) * 0.6) : 0;
  if (esc === 10) cielo = nublar(cieloEntre('dia', 'dia', 0), lluviaF * 0.9);
  if (esc === 15) cielo = cieloEntre('dia', 'atardecer', li / 9);
  if (costa) cielo = lt === 7 ? cieloEntre('atardecer', 'noche', k(t0li, t0li + 7) * 0.45) : lt === 1 || lt === 2 ? cieloEntre('amanecer', 'dia', lt === 1 ? 0.2 : 0.6) : lt === 0 || lt === 5 ? cieloEntre('atardecer', 'dia', 0.55) : cieloEntre('dia', 'dia', 0);
  if (tributo && em?.final) cielo = lt === 5 ? cieloEntre('dia', 'atardecer', 0.75) : lt === 6 || lt === 7 ? cieloEntre('atardecer', 'noche', 0.35) : cieloEntre('noche', 'noche', 0);
  else if (tributo && em?.pipil) cielo = lt === 9 ? cieloEntre('dia', 'atardecer', 0.85) : lt === 6 || lt === 7 ? cieloEntre('dia', 'atardecer', 0.4) : cieloEntre('dia', 'dia', 0);
  else if (tributo && em?.lago) cielo = lt === 0 ? cieloEntre('amanecer', 'dia', 0.3) : lt === 9 ? cieloEntre('dia', 'atardecer', 0.8) : lt === 7 ? cieloEntre('amanecer', 'dia', 0.5) : cieloEntre('dia', 'dia', 0);
  else if (tributo && em?.iximche) cielo = lt === 7 ? cieloEntre('atardecer', 'noche', 0.4) : lt === 9 ? cieloEntre('dia', 'atardecer', 0.8) : lt === 8 ? cieloEntre('amanecer', 'dia', 0.6) : cieloEntre('dia', 'dia', 0);
  else if (tributo && em?.capital) cielo = lt === 9 ? cieloEntre('atardecer', 'noche', 0.5) : lt === 0 ? cieloEntre('atardecer', 'noche', 0.7) : lt === 6 || lt === 10 ? cieloEntre('atardecer', 'noche', 0.45) : lt === 5 ? cieloEntre('dia', 'atardecer', 0.7) : lt === 8 ? cieloEntre('amanecer', 'dia', 0.6) : cieloEntre('dia', 'dia', 0);
  else if (tributo && em?.leyenda) cielo = lt === 9 ? cieloEntre('noche', 'noche', 0) : lt <= 1 ? cieloEntre('amanecer', 'dia', lt * 0.4) : lt === 6 || lt === 7 ? cieloEntre('dia', 'atardecer', 0.75) : cieloEntre('dia', 'dia', 0);
  else if (tributo && lt >= 20) {
    cielo = lt === 20 || lt === 36 || lt === 49 || lt === 50 || lt === 51 || lt === 64 ? cieloEntre('noche', 'noche', 0) : lt === 35 ? cieloEntre('dia', 'atardecer', 0.15) : cieloEntre('dia', 'dia', 0);
    if (lt === 62 || lt === 63) cielo = nublar(cielo, 0.6);
    if (lt === 20 || lt === 36 || lt === 49 || lt === 50 || lt === 51 || lt === 64) estrellas = 0.9;
  } else if (tributo) cielo = em?.ruta && lt === 8 ? cieloEntre('noche', 'noche', 0) : lt === 8 ? cieloEntre('atardecer', 'noche', k(t0li, t0li + 8) * 0.5) : lt === 1 ? cieloEntre('atardecer', 'atardecer', 0) : lt === 0 ? cieloEntre('amanecer', 'dia', k(t0li, t0li + 10) * 0.6) : lt === 6 ? cieloEntre('dia', 'atardecer', 0.3) : cieloEntre('dia', 'dia', 0);
  if (izapa) cielo = li <= 1 || li === 5 ? cieloEntre('dia', 'dia', 0) : li === 7 ? cieloEntre('atardecer', 'noche', k(t0li, t0li + 6) * 0.5) : cieloEntre('amanecer', 'dia', Math.min(1, (li - 2) / 3));
  if (esc >= 11 && esc <= 13) cielo = cieloEntre('dia', 'atardecer', k(s[11], s[13]));
  if (reg) cielo = cieloEntre('dia', 'dia', 0);
  if (parada?.noche) estrellas = 0.7;
  if (parada) cielo = parada.noche ? cieloEntre('noche', 'noche', 0) : cieloEntre('dia', parada.ceniza || parada.tarde ? 'atardecer' : 'dia', parada.tarde ? 0.85 : parada.ceniza ? 0.35 : 0);

  // la serie "El mundo de los mayas" trae su propio cielo
  const mundo = tributo && lt >= 700 ? ambienteCiudad(lt) : tributo && lt >= 600 ? ambienteNunca(lt) : tributo && lt >= 500 ? ambienteFruta(lt) : tributo && lt >= 400 ? ambientePirata(lt) : tributo && lt >= 300 ? ambienteLeyenda(lt) : tributo && lt >= 200 ? ambienteGuerra(lt) : tributo && lt >= 100 ? ambienteMundo(lt, k(t0li, inicios[li + 1] ?? t0li + 8)) : null;
  if (mundo) [cielo, estrellas] = [mundo.cielo, mundo.estrellas];

  // momentos clave
  const tMagma = W('magma', s[3], s[3] + 5);
  const fundir = esc === 3 ? k(s[3] + 1, tMagma + 0.5) : esc > 3 ? 1 : 0;
  const tRevienta = W('reventar', s[4], s[4] + 5);
  const subir = esc === 4 ? k(s[4] + 0.8, tRevienta) : esc > 4 ? 1 : 0;
  const crece = esc === 4 ? (t > tRevienta ? 0.12 : 0) : esc === 5 ? 0.12 + k(s[5] + 0.3, W('estratovolcán', s[5], s[6] - 1)) * 0.88 : esc > 5 ? 1 : 0;
  const erupcion = esc === 4 ? (t > tRevienta - 0.1 ? 1 : 0) : esc === 5 ? 1 - k(s[5] + 2, s[5] + 4) : 0;
  const temblor = esc === 4 ? Math.max(0, 1 - Math.abs(t - tRevienta) * 1.5) : esc === 8 ? 0.4 * k(s[8] + 1, s[8] + 2) : 0;
  const tFuego = W('fuego', 0, 6.5);
  const tVivo = W('vivo', s[1], s[2] - 1);
  const tMil = W('mil', s[6], s[6] + 2);
  const metros = esc === 6 ? Math.round(4060 * Math.min(1, k(s[6] + 0.2, tMil + 0.6))) : 0;
  const frontera = esc === 7 ? (ep ? k(trA + 0.3, trA + 2.6) : k(W('línea', s[7], s[7] + 2) - 0.2, W('guatemala', s[7], s[8] - 0.5))) : 0;
  const nube = esc === 8 ? k(s[8] + 0.6, s[8] + 2) : 0;
  const flujos = esc === 8 ? k(W('nubes', s[8], s[8] + 4) - 0.2, s[9] - 0.5) : 0;
  const tVapor = W('explosión', s[9], s[9] + 5);
  const vapor = esc === 9 ? k(tVapor - 0.3, tVapor + 0.3) * (1 - k(tVapor + 3, tVapor + 4)) : 0;
  const fumarolas = esc === 9 ? k(W('fumarolas', s[9], s[9] + 7) - 0.5, W('fumarolas', s[9], s[9] + 7) + 0.5) : esc === 10 ? 1 : 0;
  const lodo = esc === 10 ? k(W('ceniza', s[10], s[10] + 4), s[11] - 0.5) : 0;
  const brasa = ep && !ep.brasa ? 0 : esc === 14 ? 0 : esc === 0 ? (ep ? 1 : k(tFuego - 0.3, tFuego + 0.4)) : esc === 1 ? 1 : esc >= 6 && esc <= 9 ? 0.25 : 0;

  // cámara
  let pos = P(0, 6, 14);
  let mira = P(0, 0, 0);
  let fovE = fov;
  if (mapa && chiapas) {
    const tac = chiapas.punto(CHIAPAS.puntos.tacana);
    const soc = chiapas.punto(CHIAPAS.puntos.tuxtlaChico);
    if (esc === 0) {
      // Chiapas completo girando y picada hacia el Tacaná
      const x = Easing.inOut(Easing.cubic)(k(0.2, tTacana + 0.2));
      const g = t * 0.12;
      const lejos = P(Math.sin(g) * 3, 11, 9 + Math.cos(g) * 2);
      pos = lerp(lejos, tac.clone().add(P(-0.8, 1.3, 2.2)), x);
      mira = lerp(P(0, 0, 0.3), tac, x);
    } else if (esc === 15 && ep?.vuelo) {
      // dron: de la parada anterior a la de esta línea, y luego se queda flotando y girando poquito
      const ini = inicios.map((x, i) => (i === 0 ? 0 : x));
      const parada = (i: number) => {
        let j = i;
        while (j > 0 && !ep.vuelo![j]) j--;
        const v = VUELO[ep.vuelo![j] ?? 'arriba'];
        const c = chiapas.punto(v.uv as unknown as number[]);
        return { c, p: c.clone().add(P(v.off[0], v.off[1], v.off[2])) };
      };
      const a = parada(Math.max(0, li - 1));
      const b = parada(li);
      const t0 = ini[li] ?? 0;
      const dur = Math.max(1.2, Math.min(3, ((ini[li + 1] ?? t0 + 5) - t0) * 0.45));
      const x = li === 0 ? Easing.inOut(Easing.cubic)(k(0, 2.5)) : Easing.inOut(Easing.cubic)(k(t0 - 0.15, t0 + dur));
      // al despegar: desde muy cerca del suelo sube hasta ver todo el estado
      const desde = li === 0 ? b.c.clone().add(P(-2, 0.8, 3.5)) : a.p;
      const arco = Math.sin(Math.PI * x) * (li === 0 ? 0 : 1.6);
      pos = lerp(desde, b.p, x).add(P(0, arco, 0));
      const deriva = (t - t0) * 0.06;
      pos.add(P(Math.sin(deriva) * 0.5, 0, -Math.sin(deriva) * 0.2));
      mira = lerp(li === 0 ? b.c : a.c, b.c, x);
    } else if (esc === 11) {
      const x = k(s[11], s[12]);
      pos = lerp(soc.clone().add(P(-0.8, 4.6, 5.2)), soc.clone().add(P(0.4, 3.0, 3.6)), x);
      mira = lerp(soc.clone().add(P(-0.3, 0, 0)), tac.clone().lerp(soc, 0.7), x);
    } else {
      const g = 0.4 + (t - s[12]) * 0.08;
      pos = P(Math.sin(g) * 9, 7.5, Math.cos(g) * 9).add(P(0, 0, 0.5));
      mira = P(0.6, 0, 0.6);
    }
  } else if (izapa) {
    const t1 = inicios[li + 1] ?? t0li + 8;
    const x = Easing.inOut(Easing.sin)(k(t0li, t1));
    const tomas: Record<number, [number[], number[], number[], number[]]> = {
      0: [[5.5, 4.5, 11.5], [3.2, 3.4, 8.6], [0, 0.4, 2.6], [0, 0.3, 3.0]],
      1: [[3.2, 3.4, 8.6], [0, 16, 24], [0, 0.4, 3.2], [0, 0, -2]],
      2: [[-14, 8, 20], [-4, 5, 16], [0, 1, -3], [0, 1.5, -4]],
      3: [[-7, 2.4, 7], [5, 2.8, 6], [-1, 1.4, -4], [1, 1.6, -4]],
      4: [[-4, 1.8, 8.5], [0.8, 1.6, 7.2], [-1.6, 0.8, 2.5], [0, 0.8, 3.0]],
      5: [[4, 2, 8.5], [2, 9, 7.5], [0, 0.6, 2.8], [0, 0.3, 2.5]],
      7: [[0, 3.2, 15], [0, 2.4, 9.5], [0, 1.5, -4], [0, 1.6, -4]],
    };
    const [pa, pb, ma, mb] = (li === 1 && !ep?.rebobinar ? tomas[5] : tomas[li]) ?? tomas[2];
    const xr = li === 1 && ep?.rebobinar ? Easing.in(Easing.cubic)(k(t0li + 0.2, t1 - 0.1)) : x;
    pos = lerp(P(pa[0], pa[1], pa[2]), P(pb[0], pb[1], pb[2]), xr);
    mira = lerp(P(ma[0], ma[1], ma[2]), P(mb[0], mb[1], mb[2]), xr);
  } else if (parada) {
    const c = camaraLugar(parada, Math.min(1, (t - t0li) / Math.max(1, (inicios[li + 1] ?? t0li + 7) - t0li)));
    if (c) {
      pos = c.pos;
      mira = c.mira;
    }
    fovE = 42;
  } else if (tributo) {
    const t1 = inicios[li + 1] ?? t0li + 8;
    const x = Easing.inOut(Easing.sin)(k(t0li, t1));
    const [pa, pb, ma, mb] = (em?.final ? TOMAS_FINAL[lt] : em?.pipil ? TOMAS_PIPIL[lt] : em?.lago ? TOMAS_LAGO[lt] : em?.iximche ? TOMAS_IXIMCHE[lt] : em?.capital ? TOMAS_CAPITAL[lt] : em?.leyenda ? TOMAS_LEYENDA[lt] : em?.ruta ? TOMAS_RUTA[lt] : TOMAS_TRIBUTO[lt]) ?? TOMAS_TRIBUTO[0];
    pos = lerp(P(pa[0], pa[1], pa[2]), P(pb[0], pb[1], pb[2]), x);
    mira = lerp(P(ma[0], ma[1], ma[2]), P(mb[0], mb[1], mb[2]), x);
  } else if (costa) {
    const t1 = inicios[li + 1] ?? t0li + 8;
    const x = Easing.inOut(Easing.sin)(k(t0li, t1));
    const [pa, pb, ma, mb] = TOMAS_COSTA[lt] ?? TOMAS_COSTA[1];
    pos = lerp(P(pa[0], pa[1], pa[2]), P(pb[0], pb[1], pb[2]), x);
    mira = lerp(P(ma[0], ma[1], ma[2]), P(mb[0], mb[1], mb[2]), x);
  } else if (diorama) {
    const l = t - s[esc];
    if (esc === 2) {
      const x = k(s[2], s[3]);
      // el corte completo: el mar, la placa de Cocos que se hunde y el continente que se queda
      const lejos = vert ? 1 : tipo === 'cuadrado' ? 0.85 : 0.68;
      pos = lerp(P(-5, 7, 36 * lejos), P(-1, 3, 30 * lejos), x);
      mira = lerp(P(-1.5, -3.2, -2), P(-0.5, -3.6, -2), x);
    } else if (esc === 3) {
      const x = k(s[3], s[4]);
      pos = lerp(P(-1, -0.5, 11), P(3.5, -3.6, 6.5), x);
      mira = lerp(P(1, -2.5, -1), P(3.8, -4.2, 0), x);
    } else if (esc === 4) {
      const x = k(s[4], tRevienta);
      pos = lerp(P(3.5, -3.6, 6.5), P(5, 1.5, 11), x);
      mira = lerp(P(3.8, -4.0, 0), P(VX, -0.5, 0), x);
    } else {
      const x = k(s[5], s[6]);
      const g = -0.35 + x * 0.8;
      pos = P(VX + Math.sin(g) * 11, 2.8 + x * 1.5, Math.cos(g) * 11);
      mira = P(VX, 1.2, -1.2);
    }
    pos.add(P(Math.sin(l * 0.6) * 0.15, 0, 0));
  } else if (real) {
    if (esc === 0) {
      const x = k(tTacana, s[1]);
      pos = lerp(P(-9, 3.2, 13), P(-5.5, 4.6, 9), x);
      mira = P(0, 3.2, 0);
    } else if (esc === 1) {
      const x = k(s[1], s[2]);
      const latido = 1 + Math.max(0, Math.sin((t - tVivo) * 6)) * 0.03 * (t > tVivo ? 1 : 0);
      pos = lerp(P(-5.5, 4.6, 9), P(-2.6, 5.2, 4.2), x).multiplyScalar(1 / latido);
      mira = P(0, ALTO_TACANA - 0.3, 0);
    } else if (esc === 6) {
      // sube por la ladera hasta la cima mientras corre el contador
      const x = k(s[6], tMil + 0.6);
      pos = lerp(P(-12, 1.2, 13), P(-3.4, ALTO_TACANA + 1.2, 4.6), Easing.inOut(Easing.cubic)(x));
      mira = lerp(P(0, 2, 0), P(0.6, ALTO_TACANA - 0.2, -1), x);
      fovE = fov * 1.05;
    } else if (esc === 7) {
      const g = -0.4 + k(s[7], s[8]) * 0.9;
      pos = P(Math.sin(g) * 9, ALTO_TACANA + 3.4, Math.cos(g) * 9);
      mira = P(0, ALTO_TACANA - 0.6, 0);
    } else if (esc === 8) {
      const x = k(s[8], s[9]);
      pos = lerp(P(-10, 3, 15), P(-13, 6, 19), x);
      mira = P(0, 4.5, 0);
    } else if (esc === 9) {
      const x = k(s[9], s[10]);
      pos = lerp(P(-6, ALTO_TACANA + 1.6, 6), P(-4.2, ALTO_TACANA + 0.9, 4.4), x);
      mira = P(-0.4, ALTO_TACANA * 0.9, 0);
    } else {
      const x = k(s[10], s[11]);
      pos = lerp(P(-6, 6, 9), P(-12, 4, 16), x);
      mira = lerp(P(0, 2, 0), P(-2, 0.5, 4), x);
    }
  }
  // región: la línea por la cima, los dos países, los pueblos y el Tajumulco sobre el mar de nubes
  let trazo = 0;
  let paisesO = { mx: 0, gt: 0 };
  let pueblosO = 0;
  let cimasO = 0;
  let nubesReg = 0;
  if (reg) {
    const x = k(trA, trB);
    if (regN === 0) {
      const tCh = W('chiapas', trA, trA + 3);
      const tGt = W('guatemala', trA, trA + 5);
      trazo = k(trA + 0.2, tCh);
      paisesO = { mx: k(tCh - 0.2, tCh + 0.4), gt: k(tGt - 0.2, tGt + 0.4) };
      pueblosO = k(tGt + 0.4, trB - 0.3);
      cimasO = k(trA + 0.3, trA + 1);
      const e = Easing.inOut(Easing.cubic)(x);
      pos = lerp(region.tacana.clone().add(P(-2.2, 2.6, 4.2)), P(-1.5, 19, 20.5), e);
      mira = lerp(region.tacana, P(0.8, 0, -0.5), e);
    } else {
      trazo = 0;
      paisesO = { mx: 0, gt: 0 };
      pueblosO = 0;
      cimasO = k(W('tajumulco', trA, trA + 4) - 0.3, W('tajumulco', trA, trA + 4) + 0.3);
      nubesReg = 1;
      // parado en la cima del Tacaná, mirando al oriente: el Tajumulco asoma sobre las nubes
      pos = region.tacana.clone().add(P(-1.4 + x * 0.6, 0.75 + x * 0.25, 1.1 - x * 0.3));
      fovE = fov * (vert ? 0.6 : 0.42);
      mira = lerp(region.tacana.clone().add(P(3, 0, 0)), region.tajumulco.clone().add(P(0, 0.6, 0)), Easing.inOut(Easing.cubic)(k(trA, trA + 2.5)));
    }
  }
  if (temblor > 0) pos.add(P(Math.sin(t * 47) * 0.12 * temblor, Math.cos(t * 53) * 0.1 * temblor, 0));

  // árboles del Soconusco
  const arboles = useMemo(() => zonaSoconusco.slice(0, 90).map((p, i) => ({ p, esp: ESPECIES[i % 4], sem: rnd(i * 7), orden: i / 90 })), []);
  const tEspecie = ESPECIES.map((e, i) => W(['cacao', 'café', 'mango', 'rambután'][i], s[11], s[11] + 1 + i * 1.2));
  const brotan = (i: number, orden: number) => (esc === 15 ? (ep?.vuelo && li >= 7 ? 1 : 0) : esc >= 11 ? suave(t, tEspecie[i] - 0.3 + orden * 0.8, tEspecie[i] + 0.4 + orden * 0.8) : 0);

  const big = (hor ? 110 : vert ? 150 : 120) * u;
  const med = (hor ? 70 : vert ? 86 : 76) * u;
  const tituloTop = hor ? h * 0.08 : h * 0.1;
  const subTop = hor ? h * 0.82 : vert ? h * 0.72 : h * 0.8;
  const destello = esc === 4 ? Math.max(0, 1 - Math.abs(t - tRevienta) * 3) : esc === 8 ? Math.max(0, 1 - Math.abs(t - s[8] - 0.7) * 2.5) * 0.7 : 0;

  // transiciones entre escenas (episodios): destello + golpe de zoom en las pares, barrido oscuro con raya de luz en las impares
  const cortes = ep ? inicios.slice(1).filter((x) => x > 0.5 && x < tCard - 0.3) : [];
  let flashT = 0, oscuroT = 0, zoomT = 0, barridoT = -1;
  cortes.forEach((c, i) => {
    const d = t - c;
    if (d < -0.3 || d > 0.5) return;
    if (i % 2 === 0) {
      flashT = Math.max(flashT, d < 0 ? k(c - 0.12, c) : 1 - k(c, c + 0.32));
      zoomT = Math.max(zoomT, d >= 0 ? 1 - k(c, c + 0.45) : 0);
    } else {
      oscuroT = Math.max(oscuroT, d < 0 ? k(c - 0.22, c) : 1 - k(c, c + 0.22));
      barridoT = k(c - 0.25, c + 0.4);
    }
  });
  const zoomPunch = 1 + 0.07 * zoomT * zoomT;

  return (
    <AbsoluteFill style={{ background: '#05060a', overflow: 'hidden' }}>
      {voz && <Audio src={staticFile(`voz/${voz}/toma.mp3`)} />}
      {diorama ? (
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 35%, #1f2a3a, #07090f 75%)' }} />
      ) : (
        <FondoCielo c={cielo} t={t} w={w} h={h} sol={mundo && lt >= 150 && lt < 157 ? [-3, -3] : [0.25, 0.55]} bokeh={0} estrellas={estrellas} />
      )}
      {/* con la tarjeta final ya opaca, la escena 3D de atrás no se ve: no se dibuja (ahorra unos minutos por video) */}
      {!(ep && t > s[13] + 0.6) && (
      <ThreeCanvas width={w} height={h} style={{ position: 'absolute', inset: 0, transform: `scale(${zoomPunch})` }} gl={{ alpha: true, antialias: true }} shadows="soft">
        <Estudio />
        <CamaraSerie pos={pos} mira={mira} fov={fovE} w={w} h={h} tipo={tipo} />
        <hemisphereLight args={[cielo.amb, '#2c3a1e', diorama ? 0.9 : izapa || costa || tributo ? 0.45 : parada ? (parada.mascara ? 0.12 : parada.noche ? 0.7 : 0.55) : 1.1]} />
        <directionalLight
          position={izapa ? [-14 * (1 - cenit) + 0.2, 16 + 14 * cenit, 9 * (1 - cenit) + 0.2] : [-12, 14, 10]}
          intensity={diorama ? 2.2 : izapa || costa || tributo ? 0.25 : parada ? (parada.mascara ? 0.15 : parada.noche ? 0.7 : 2) : 2.6}
          color={diorama ? '#fff1dd' : cielo.luz}
          castShadow={!izapa && !costa && !tributo}
          shadow-mapSize={izapa ? [4096, 4096] : [2048, 2048]}
          shadow-bias={izapa ? -0.0004 : 0}
          shadow-normalBias={izapa ? 0.03 : parada ? 0.05 : 0}
          shadow-camera-left={izapa ? -18 : parada ? -15 : -5}
          shadow-camera-right={izapa ? 18 : parada ? 15 : 5}
          shadow-camera-top={izapa ? 18 : parada ? 15 : 5}
          shadow-camera-bottom={izapa ? -18 : parada ? -15 : -5}
          shadow-camera-far={izapa ? 80 : 500}
        />
        <directionalLight position={[15, 6, -12]} intensity={parada ? (parada.mascara ? 0 : 0.35) : 0.9} color="#ffb08a" />
        {parada && <fog attach="fog" args={[parada.noche ? '#1a2436' : parada.ceniza ? '#b8a898' : '#cfdfe8', parada.capa?.startsWith('siete') ? 34 : parada.cascada === undefined ? 13 : 16, parada.capa?.startsWith('siete') ? 90 : parada.cascada === undefined ? 40 : 75]} />}
        {parada && <Lugar3D t={t} lugar={parada.k} ceniza={parada.ceniza ? k(t0li, t0li + 2.5) * parada.ceniza : 0} vapor={parada.vapor} pieza={parada.pieza} detalle={parada.detalle} capa={parada.capa} gala={parada.gala} ave={parada.quetzal ? { pos, mira } : null} avance={Math.min(1, (t - t0li) / Math.max(1, (inicios[li + 1] ?? t0li + 7) - t0li))} mascara={parada.mascara} lancha={parada.lancha ? Math.min(1, (t - t0li) / Math.max(1, (inicios[li + 1] ?? t0li + 7) - t0li)) : -1} cascada={parada.cascada === undefined ? -1 : parada.agua ? parada.agua[0] + (parada.agua[1] - parada.agua[0]) * k(t0li + 0.8, (inicios[li + 1] ?? t0li + 7) - 1) : 1} />}
        {mapa && <fog attach="fog" args={['#c9d7e3', 10, 32]} />}
        {reg && <fog attach="fog" args={['#cfdbe6', 28, 95]} />}
        {costa && <fog attach="fog" args={[lt === 7 ? '#3a2a30' : lt === 0 || lt === 5 ? '#e8cfa8' : '#cfd8d0', lt === 0 || lt === 5 ? 50 : 35, lt === 0 || lt === 5 ? 200 : 150]} />}
        {tributo && em?.final && <fog attach="fog" args={[lt === 5 ? '#e0b890' : lt === 6 || lt === 7 ? '#6a4a40' : '#1a1418', 30, 260]} />}
        {tributo && em?.pipil && <fog attach="fog" args={['#d8dcd0', 50, 360]} />}
        {tributo && em?.lago && <fog attach="fog" args={[lt === 0 ? '#e0c8b0' : '#c8d8e0', 60, 420]} />}
        {tributo && em?.capital && <fog attach="fog" args={[em?.iximche ? (lt === 7 ? '#4a3030' : '#c8d4dc') : lt === 9 ? '#2a2030' : lt === 0 || lt === 6 || lt === 10 ? '#4a3030' : lt === 5 ? '#e0b890' : '#c8d4dc', 50, 380]} />}
        {tributo && em?.leyenda && <fog attach="fog" args={[lt === 9 ? '#2a2030' : lt === 6 || lt === 7 ? '#e0b890' : '#c8d4dc', 40, 420]} />}
        {mundo && <fog attach="fog" args={mundo.niebla} />}
        {tributo && !mundo && !em?.leyenda && !em?.capital && !em?.lago && !em?.pipil && !em?.final && <fog attach="fog" args={[lt === 8 ? '#3a2a30' : lt === 6 ? '#b8c8d0' : lt === 1 ? '#e0b890' : '#d8d0b8', lt >= 2 && lt <= 5 ? 6 : lt === 6 ? 60 : 30, lt >= 2 && lt <= 5 ? 40 : lt === 8 ? 220 : lt === 6 ? 700 : 160]} />}
        {izapa && <fog attach="fog" args={[li === 7 ? '#3a2a30' : '#c8d2c0', 28, 100]} />}
        {real && <fog attach="fog" args={[esc === 8 ? '#2a1a18' : '#b8a090', 18, 70]} />}
        {mapa && (
          <group>
            <ChiapasRelieve t={t} brilloSoconusco={esc === 15 ? (li === 5 ? k((inicios[5] ?? 0) + 0.5, (inicios[5] ?? 0) + 2) : li > 5 ? 1 : 0) : esc >= 11 ? k(s[11], s[11] + 1.5) : 0} />
            {chiapas && (
              <>
                <Etiqueta tex={etiquetas.tacana} position={chiapas.punto(CHIAPAS.puntos.tacana, 0.75)} alto={esc === 0 ? 0.32 : esc === 15 ? (li === 4 ? 0.14 : 0.3) : 0.45} o={esc === 0 ? k(0.6, 1.4) : esc === 15 && ep?.vuelo?.[li] === 'izapa' ? libre * (1 - k(inicios[li] ?? 0, (inicios[li] ?? 0) + 0.6)) : libre} />
                {esc === 15 && ep?.vuelo && (() => {
                  const clave = ep.vuelo[li];
                  if (!clave || clave === 'tacana') return null;
                  const v = VUELO[clave];
                  const t0 = li === 0 ? 0 : inicios[li] ?? 0;
                  const tex = (etiquetas as unknown as Record<string, THREE.Texture | null>)[v.etiqueta];
                  return <Etiqueta tex={tex} position={clave === 'arriba' ? P(0, 2.2, -1.2) : chiapas.punto(v.uv as unknown as number[], 0.55)} alto={clave === 'arriba' ? 0.8 : clave === 'sumidero' ? 0.17 : 0.3} o={k(t0 + 1, t0 + 1.8) * libre} />;
                })()}
                {esc === 0 && <Etiqueta tex={etiquetas.chiapas} position={P(0, 2.2, -1.2)} alto={0.8} o={k(0.1, 0.6) * (1 - k(1.6, 2.4))} />}
                {esc >= 11 && esc !== 15 && <Etiqueta tex={etiquetas.soconusco} position={chiapas.punto(CHIAPAS.puntos.tapachula, 0.6).add(vert ? P(0.2, 0, 0.75) : P(-0.2, 0, 0.3))} alto={vert ? 0.26 : 0.3} o={k(s[11] + 0.5, s[11] + 1.5) * (ep ? 1 - k(tCard - 0.4, tCard) : 1)} />}
                {arboles.map((a, i) => (
                  <Arbolito key={i} p={a.p} e={brotan(i % 4, a.orden)} esp={a.esp} sem={a.sem} />
                ))}
                {esc === 11 &&
                  ESPECIES.map((e, i) => (
                    <Etiqueta key={i} tex={etiquetas.especies[i]} position={chiapas!.punto(CHIAPAS.puntos.tuxtlaChico, 0.5 + i * 0.16).add(vert ? P(-0.55 + i * 0.36, 0, 0.2) : P(-0.9 + i * 0.6, 0, 0.2))} alto={vert ? 0.13 : 0.16} o={k(tEspecie[i], tEspecie[i] + 0.4) * (ep ? 1 - k(tCard - 0.4, tCard) : 1)} />
                  ))}
              </>
            )}
          </group>
        )}
        {diorama && (
          <group>
            <Diorama t={t} fundir={fundir} subir={subir} crece={crece} erupcion={erupcion} corte={1} />
            <Etiqueta tex={etiquetas.pacifico} position={P(-6.5, 1.4, -1)} alto={vert ? 1.05 : 0.8} o={esc === 2 ? k(s[2] + 0.5, s[2] + 1.2) : 0} />
            <Etiqueta tex={etiquetas.cocos} position={P(-5.5, -2.9, 0.3)} alto={vert ? 1.05 : 0.8} o={esc === 2 ? k(W('cocos', s[2], s[2] + 4) - 0.2, W('cocos', s[2], s[2] + 4) + 0.3) : 0} />
            <Etiqueta tex={etiquetas.continente} position={P(3.6, 1.6, -1)} alto={vert ? 1.05 : 0.8} o={esc === 2 ? k(W('continente', s[2], s[3] - 1) - 0.2, W('continente', s[2], s[3] - 1) + 0.3) : 0} />
            <Etiqueta tex={etiquetas.magma} position={P(3.8, -3.2, 0.3)} alto={0.45} o={esc === 3 ? k(tMagma - 0.2, tMagma + 0.3) : esc === 4 ? 1 - k(s[4] + 1, s[4] + 1.6) : 0} />
          </group>
        )}
        {reg && (
          <group>
            <RegionTacana t={t} trazo={trazo} pueblosO={pueblosO} paisesO={paisesO} nubes={nubesReg} cimasO={cimasO} soloTajumulco={regN > 0} tex={etiquetas as unknown as Record<string, THREE.Texture | null>} />
            <Nubes t={t} n={6} altura={12} dist={40} ancho={120} opacidad={0.6} tam={0.5} />
          </group>
        )}
        {costa && (
          <group>
            <Costa3D t={t} aves={lt === 7 ? 0 : 3} />
            <LuzSol position={lt === 7 ? [18, 6, -10] : lt === 0 || lt === 5 ? [5, 7, -16] : [-16, 14, 10]} mira={[mira.x, 0, mira.z]} color={cielo.luz} intensity={3.2} caja={lt === 3 || lt === 4 ? 4 : 30} mapa={4096} />
            <Sombras />
          </group>
        )}
        {tributo && (
          <group>
            <Tributo3D t={t} li={lt} t0={t0li} t1={inicios[li + 1] ?? t0li + 8} ruta={!!em?.ruta} leyenda={!!em?.leyenda} capital={!!em?.capital} iximche={!!em?.iximche} lago={!!em?.lago} pipil={!!em?.pipil} final={!!em?.final} />
            {mundo ? <LuzSol position={mundo.sol} mira={[mira.x, 0, mira.z]} color={cielo.luz} intensity={mundo.fuerza} caja={mundo.caja} mapa={4096} /> : <LuzSol position={em?.lago ? [-16, 13, 9] : lt === 8 ? [3, 4, -16] : lt === 1 ? [4, 5, -16] : lt >= 2 && lt <= 5 ? [-6, 9, 5] : [-16, 14, 10]} mira={[mira.x, 0, mira.z]} color={cielo.luz} intensity={3.2} caja={(lt >= 2 && lt <= 5 && !em?.lago) || [22, 23, 24, 25, 29, 30, 33, 34].includes(lt) ? 4 : 30} mapa={4096} />}
            <Sombras />
          </group>
        )}
        {izapa && (
          <group>
            <Izapa3D t={t} plaza aves={li === 7 ? 0 : 3} />
            <LuzSol position={[-16 * (1 - cenit) + 0.3, 7 + 23 * cenit, 10 * (1 - cenit) + 0.3]} mira={[0, 0, 1]} color={cielo.luz} intensity={3.2 + cenit * 0.6} caja={12} mapa={4096} />
            <Sombras />
          </group>
        )}
        {real && (
          <group>
            <VolcanReal t={t} brasa={brasa} frontera={esc === 7 ? frontera : 0} nube={nube} flujos={flujos} vapor={vapor} fumarolas={fumarolas} lodo={lodo} texMx={etiquetas.mxCorto} texGt={etiquetas.gtCorto} />
            {(esc === 6 || esc === 7) && <MarNubes t={t} centro={P(0, 0, 0)} rMin={4.2} rMax={15} y={ALTO_TACANA * 0.4} n={80} o={0.75} tam={2.6} />}
            {esc !== 8 && <Nubes t={t} n={6} altura={9} dist={30} ancho={90} opacidad={0.6} tam={0.4} />}
            {esc === 10 && <Lluvia t={t} fuerza={lluviaF} centro={pos.clone().add(P(0, -1, -3))} radio={6} alto={6} n={500} suelo={0} />}
          </group>
        )}
      </ThreeCanvas>
      )}
      {destello > 0 && <div style={{ position: 'absolute', inset: 0, background: '#ffd2a0', opacity: destello * 0.75, mixBlendMode: 'screen' }} />}
      {flashT > 0 && <div style={{ position: 'absolute', inset: 0, background: '#fff6e6', opacity: flashT * 0.7, mixBlendMode: 'screen' }} />}
      {oscuroT > 0 && <div style={{ position: 'absolute', inset: 0, background: '#05060a', opacity: oscuroT * 0.85 }} />}
      {barridoT > 0 && barridoT < 1 && (
        <div style={{ position: 'absolute', top: 0, bottom: 0, width: w * 0.5, left: -w * 0.6 + barridoT * w * 1.7, background: 'linear-gradient(100deg, transparent, rgba(255,236,200,.55), transparent)', filter: `blur(${18 * u}px)`, mixBlendMode: 'screen' }} />
      )}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.55) 100%)' }} />
      {(izapa || costa || tributo) && (
        <>
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'soft-light', background: (tributo ? lt === (em?.leyenda || em?.capital ? 9 : 8) : lt === 7) ? 'linear-gradient(180deg, rgba(90,60,160,.45), rgba(255,120,60,.35))' : 'linear-gradient(180deg, rgba(255,214,150,.35), rgba(120,80,40,.25))' }} />
          <Destello x={w * 0.62} y={h * 0.04} w={w} h={h} fuerza={0.25 + cenit * 0.6} />
        </>
      )}
      {rebobina > 0 && (
        <AbsoluteFill style={{ opacity: rebobina, pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', inset: 0, backdropFilter: 'sepia(0.6) contrast(1.2) saturate(0.6)', background: 'rgba(40,20,0,.12)' }} />
          <div style={{ position: 'absolute', inset: 0, background: `repeating-linear-gradient(0deg, rgba(255,255,255,.07) 0 ${2 * u}px, transparent ${2 * u}px ${6 * u}px)`, transform: `translateY(${(frame * 9) % (6 * u)}px)` }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: ((frame * 23) % 100) / 100 * h, height: 18 * u, background: 'rgba(255,255,255,.18)', filter: `blur(${4 * u}px)` }} />
          <div style={{ position: 'absolute', left: 40 * u, bottom: h * 0.36, color: '#fff', fontFamily: TITULO, fontSize: 96 * u, textShadow: '0 0 12px #000', background: 'rgba(0,0,0,.45)', padding: `${6 * u}px ${18 * u}px`, opacity: frame % 20 < 12 ? 1 : 0.2 }}>⏪ REBOBINANDO</div>
        </AbsoluteFill>
      )}

      {/* rótulos */}
      {ep
        ? ep.rotulos.map((r, i) => {
            const [desde, hasta] = ventana(i);
            const size = r.gigante ? big * 3.4 : r.big ? big : med * (r.texto.length > 28 ? 0.8 : 1);
            return (
              <Sello key={i} t={t} desde={desde} hasta={hasta} top={r.gigante ? h * 0.3 : tituloTop + (r.fila ?? 0) * big * 1.08} size={size} fondo={r.fondo} color={r.color} giro={r.giro}>
                {r.texto.replace(/ (\S{1,2})$/, '\u00a0$1')}
              </Sello>
            );
          })
        : null}
      {!ep && (
        <>
      <Sello t={t} desde={tTacana} hasta={s[1] - 0.2} top={tituloTop} size={big}>
        TACANÁ
      </Sello>
      <Sello t={t} desde={tFuego - 0.1} hasta={s[1] - 0.2} top={tituloTop + big * 1.05} size={med} fondo="#9b1c23" giro={2}>
        🔥 CASA DE FUEGO
      </Sello>
      <Sello t={t} desde={tVivo - 0.1} hasta={s[2] - 0.2} top={tituloTop} size={big} color="#ffb070">
        ¡TODAVÍA ESTÁ VIVO!
      </Sello>
      <Sello t={t} desde={s[2] + 0.3} hasta={s[3] - 0.2} top={tituloTop} size={med} fondo="rgba(10,20,40,.8)">
        🌊 TODO EMPEZÓ BAJO EL MAR
      </Sello>
      <Sello t={t} desde={W('derritió', s[3], s[3] + 4) - 0.1} hasta={s[4] - 0.2} top={tituloTop} size={med} fondo="#7a1c0c">
        LA ROCA SE FUNDE
      </Sello>
      <Sello t={t} desde={tRevienta - 0.1} hasta={s[5] - 0.2} top={tituloTop} size={big} color="#ffb070" giro={-4}>
        ¡ERUPCIÓN!
      </Sello>
      <Sello t={t} desde={W('estratovolcán', s[5], s[6] - 1.5) - 0.1} hasta={s[6] - 0.2} top={tituloTop} size={med} fondo="#3a2a20">
        ESTRATOVOLCÁN · CAPA SOBRE CAPA
      </Sello>
      <Sello t={t} desde={W('segundo', s[6], s[6] + 3) - 0.1} hasta={s[7] - 0.2} top={tituloTop + big * 1.1} size={med * 0.9} fondo="#133621">
        2º PICO MÁS ALTO DE CENTROAMÉRICA
      </Sello>
      <Sello t={t} desde={W('méxico', s[7], s[7] + 3) - 0.1} hasta={s[8] - 0.2} top={tituloTop} size={med} fondo="#006847">
        🇲🇽 MÉXICO
      </Sello>
      <Sello t={t} desde={W('guatemala', s[7], s[7] + 4) - 0.1} hasta={s[8] - 0.2} top={tituloTop + med * 1.3} size={med} fondo="#4997d0" giro={2}>
        GUATEMALA 🇬🇹
      </Sello>
      <Sello t={t} desde={s[8] + 0.4} hasta={s[9] - 0.2} top={tituloTop} size={med} fondo="#7a1c0c">
        HACE CASI 2,000 AÑOS
      </Sello>
      <Sello t={t} desde={W('mayo', s[9], s[9] + 3) - 0.1} hasta={W('fumarolas', s[9], s[10] - 2) - 0.3} top={tituloTop} size={med} fondo="#2a3a4a">
        8 DE MAYO DE 1986
      </Sello>
      <Sello t={t} desde={W('fumarolas', s[9], s[10] - 2) - 0.1} hasta={s[10] - 0.2} top={tituloTop} size={med} fondo="#2a3a4a">
        ♨️ FUMAROLAS A 3,600 M
      </Sello>
      <Sello t={t} desde={W('vida', s[10], s[10] + 3) - 0.1} hasta={s[11] - 0.2} top={tituloTop} size={med} fondo="#133621">
        🌧️ DEL FUEGO… A LA VIDA
      </Sello>
      <Sello t={t} desde={W('rambután', s[11], s[12] - 0.5) - 0.1} hasta={s[12] - 0.2} top={tituloTop} size={big} color="#ff6b74">
        ¡Y NUESTRO RAMBUTÁN!
      </Sello>
      <Sello t={t} desde={s[12] + 0.2} hasta={s[13] - 0.2} top={tituloTop} size={med * 0.95} fondo="#9b1c23">
        ¿SABÍAS QUE SIGNIFICA “CASA DE FUEGO”? 👇
      </Sello>
      <Sello t={t} desde={W('mayas', s[12], s[13] - 1) - 0.2} hasta={s[13] - 0.2} top={tituloTop + med * 1.5} size={med * 0.8} fondo="#133621" giro={2}>
        PRÓXIMO: LOS MAYAS DE IZAPA
      </Sello>

        </>
      )}
      <Regla valor={`${Math.round(100 * k(W('cien', s[3], s[3] + 3) - 0.6, W('cien', s[3], s[3] + 3) + 0.4))} KM`} sub="DE PROFUNDIDAD" o={esc === 3 ? k(W('cien', s[3], s[3] + 3) - 0.6, W('cien', s[3], s[3] + 3)) : 0} u={u} top={h * (vert ? 0.42 : 0.35)} />
      <Regla valor={`${metros.toLocaleString('en-US')} M`} sub="SOBRE EL NIVEL DEL MAR" o={esc === 6 ? k(s[6], s[6] + 0.4) : 0} u={u} top={tituloTop - 10 * u} />

      <Subtitulos t={t} palabras={palabras} inicios={inicios} hasta={s[13]} top={subTop} size={(hor ? 62 : 74) * u} />
      <CierreSerie t={t} desde={s[13]} velo={ep ? 1 : 0.86} fondo="radial-gradient(circle at 50% 40%, #4a1a0c, #0a0503 75%)" />
      {ep && <BotonesFinal t={t} desde={W('continuará', 0, tCard - 4) - 0.3} u={u} w={w} h={h} hor={hor} />}
      <div style={{ position: 'absolute', bottom: 0, height: 0, fontFamily: TEXTO }} />
    </AbsoluteFill>
  );
};
