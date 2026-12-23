import React, { useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { staticFile } from 'remotion';
import { useCarga } from './ModelosReales';
import { rnd } from './Naturaleza';

// Equipo de guerra maya, a la manera de los murales de Bonampak: estandartes de tela y plumas, discos de plumas en asta,
// escudos redondos y escudos flexibles, lanzas con punta de pedernal, capas de jaguar, penachos de quetzal y jade.
// Macana, hacha y cuchillo son modelos libres (créditos en public/modelos/mayas/CREDITOS.md).
type P3 = [number, number, number];
const ROJO = '#a3271b';
const AZUL = '#2f86a0';
const JADE = '#2f9a72';
const CREMA = '#ead9b0';
const OCRE = '#d49a2c';
const NEGRO = '#1d1512';
const VERDE = '#157a55';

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
/** hilos y mugre encima de lo pintado, para que se vea tejido */
const teje = (g: CanvasRenderingContext2D, w: number, h: number) => {
  for (let y = 0; y < h; y += 3) {
    g.fillStyle = `rgba(30,15,5,${0.05 + rnd(y) * 0.1})`;
    g.fillRect(0, y, w, 1);
  }
  for (let x = 0; x < w; x += 3) {
    g.fillStyle = `rgba(255,240,210,${0.02 + rnd(x * 3) * 0.06})`;
    g.fillRect(x, 0, 1, h);
  }
  for (let i = 0; i < 40; i++) {
    const [x, y, r] = [rnd(i) * w, rnd(i * 7) * h, 20 + rnd(i * 3) * 70];
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, 'rgba(50,28,10,0.10)');
    d.addColorStop(1, 'rgba(50,28,10,0)');
    g.fillStyle = d;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
};
const manchas = (g: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, paso: number) => {
  g.fillStyle = '#cf9440';
  g.fillRect(x0, y0, w, h);
  g.save();
  g.beginPath();
  g.rect(x0, y0, w, h);
  g.clip();
  let i = 0;
  for (let y = y0; y < y0 + h + paso; y += paso * 0.86)
    for (let x = x0; x < x0 + w + paso; x += paso) {
      i++;
      const [cx, cy, r] = [x + (Math.round((y - y0) / paso) % 2) * paso * 0.5 + (rnd(i) - 0.5) * paso * 0.3, y + (rnd(i * 3) - 0.5) * paso * 0.3, paso * (0.26 + rnd(i * 5) * 0.08)];
      g.fillStyle = '#a5621f';
      g.beginPath();
      g.arc(cx, cy, r * 0.8, 0, 7);
      g.fill();
      g.fillStyle = NEGRO;
      const n = 4 + Math.floor(rnd(i * 9) * 2);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.283 + rnd(i * 11);
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.44, r * 0.3, a + 1.57, 0, 7);
        g.fill();
      }
    }
  g.restore();
};
/** greca escalonada (xicalcoliuhqui) en una franja */
const greca = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number, a: string, b: string) => {
  g.fillStyle = a;
  g.fillRect(x, y, w, h);
  g.fillStyle = b;
  const p = w / n;
  const u = h / 5;
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) g.fillRect(x + i * p + (k * p) / 5, y + h - (k + 1) * u, p * 0.8 - (k * p) / 5, u + 1);
};
/** el sol K'in: flor de cuatro pétalos dentro de un disco */
const kin = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fondo: string, flor: string) => {
  const disco = (rr: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, rr, 0, 7);
    g.fill();
  };
  disco(r, NEGRO);
  disco(r * 0.95, OCRE);
  disco(r * 0.84, NEGRO);
  disco(r * 0.8, fondo);
  for (const [e, c] of [[1, NEGRO], [0.88, flor]] as [number, string][])
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(x, y);
      g.rotate((i * Math.PI) / 2 + Math.PI / 4);
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(0, -r * 0.42, r * 0.26 * e, r * 0.32 * e, 0, 0, 7);
      g.fill();
      g.restore();
    }
  disco(r * 0.2, NEGRO);
  disco(r * 0.15, JADE);
};
const telaTex = [0, 1].map((v) =>
  lienzo(640, 1088, (g) => {
    const [f, c] = v ? [AZUL, ROJO] : [ROJO, AZUL];
    g.fillStyle = f;
    g.fillRect(0, 0, 640, 1088);
    manchas(g, 0, 0, 640, 150, 74);
    greca(g, 0, 150, 640, 96, 7, NEGRO, CREMA);
    kin(g, 320, 545, 235, c, CREMA);
    // rayos en las esquinas
    g.fillStyle = OCRE;
    for (const [sx, sy] of [[0, 300], [640, 300], [0, 800], [640, 800]]) {
      g.beginPath();
      g.moveTo(sx, sy - 50);
      g.lineTo(Math.abs(sx - 95), sy);
      g.lineTo(sx, sy + 50);
      g.fill();
    }
    greca(g, 0, 850, 640, 96, 7, NEGRO, OCRE);
    g.fillStyle = CREMA;
    g.fillRect(0, 946, 640, 22);
    manchas(g, 0, 968, 640, 120, 74);
    g.strokeStyle = CREMA;
    g.lineWidth = 16;
    g.strokeRect(8, 8, 624, 1072);
    teje(g, 640, 1088);
  }),
);
const escudoTex = [0, 1, 2].map((v) =>
  lienzo(640, 640, (g) => {
    g.fillStyle = v === 1 ? OCRE : v === 2 ? CREMA : ROJO;
    g.fillRect(0, 0, 640, 640);
    if (v === 1) manchas(g, 0, 0, 640, 640, 92);
    g.save();
    g.translate(320, 320);
    for (let i = 0; i < 24; i++) {
      g.rotate(Math.PI / 12);
      g.fillStyle = i % 2 ? NEGRO : v === 1 ? CREMA : AZUL;
      g.beginPath();
      g.moveTo(-36, -318);
      g.lineTo(36, -318);
      g.lineTo(0, -246);
      g.fill();
    }
    g.restore();
    if (v === 2) {
      // estrella Ek' (Venus, el astro de la guerra)
      kin(g, 320, 320, 225, ROJO, OCRE);
    } else kin(g, 320, 320, 215, v ? ROJO : JADE, CREMA);
    teje(g, 640, 640);
  }),
);
const flexTex = [0, 1].map((v) =>
  lienzo(448, 832, (g) => {
    g.fillStyle = v ? AZUL : CREMA;
    g.fillRect(0, 0, 448, 832);
    // petate: tiras cruzadas
    for (let y = 0; y < 832; y += 26)
      for (let x = 0; x < 448; x += 26) {
        const o = (x / 26 + y / 26) % 2;
        g.fillStyle = `rgba(${o ? '60,35,12' : '255,235,190'},${0.12 + rnd(x + y * 3) * 0.12})`;
        g.fillRect(x, y, 26, 26);
      }
    manchas(g, 40, 60, 368, 170, 72);
    greca(g, 40, 270, 368, 80, 5, ROJO, CREMA);
    kin(g, 224, 480, 118, v ? ROJO : AZUL, CREMA);
    greca(g, 40, 610, 368, 80, 5, ROJO, OCRE);
    g.strokeStyle = ROJO;
    g.lineWidth = 26;
    g.strokeRect(13, 13, 422, 806);
    teje(g, 448, 832);
  }),
);
const pielTex = lienzo(512, 768, (g) => manchas(g, 0, 0, 512, 768, 66));

// ---------- plumas: una hoja angosta curva, con el raquis claro; se juntan en una sola malla ----------
const plumaBase = (ancho: number, largo: number, curva: number, color: string) => {
  const N = 9;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color(color);
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const w = ancho * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.86)) ** 0.55;
    const z = curva * u * u * largo;
    for (const [s, k] of [[-1, 0.72], [0, 1.5], [1, 0.95]]) {
      pos.push(s * w * 0.5, u * largo, z + (s ? 0 : ancho * 0.12));
      col.push(...[c.r, c.g, c.b].map((q) => q * k * (0.75 + 0.45 * u)));
    }
    if (i < N) for (const b of [0, 1]) idx.push(i * 3 + b, i * 3 + b + 1, i * 3 + b + 4, i * 3 + b, i * 3 + b + 4, i * 3 + b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
type Pl = { p: P3; giro: number; an: number; la: number; c: string; curva?: number; inc?: number };
const plumero = (ps: Pl[]) =>
  mergeGeometries(ps.map((q) => plumaBase(q.an, q.la, q.curva ?? 0.12, q.c).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(q.inc ?? 0, 0, q.giro, 'ZXY')), new THREE.Vector3(1, 1, 1)))))!;
const plumaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.12, side: THREE.DoubleSide, envMapIntensity: 0.7 });
const verdes = [VERDE, '#1d8f63', '#0f6a58', '#27a070'];
/** abanico de plumas largas de quetzal con dos hileras cortas de colores */
const abanicoGeo = (n: number, abre: number, largo: number, r: number) =>
  plumero([
    ...Array.from({ length: n }, (_, i): Pl => {
      const a = (i / (n - 1) - 0.5) * abre;
      return { p: [Math.sin(-a) * r, Math.cos(a) * r, -0.03 - (i % 2) * 0.012], giro: a, an: 0.06 * largo + 0.015, la: largo * (0.82 + 0.18 * Math.cos(a) + rnd(i) * 0.08), c: verdes[i % 4], curva: 0.2 };
    }),
    ...Array.from({ length: n - 2 }, (_, i): Pl => {
      const a = (i / (n - 3) - 0.5) * abre * 0.97;
      return { p: [Math.sin(-a) * r, Math.cos(a) * r, 0.0], giro: a, an: 0.05 * largo + 0.012, la: largo * 0.42, c: i % 2 ? AZUL : '#3aa6c4', curva: 0.08 };
    }),
    ...Array.from({ length: n - 4 }, (_, i): Pl => {
      const a = (i / (n - 5) - 0.5) * abre * 0.95;
      return { p: [Math.sin(-a) * r, Math.cos(a) * r, 0.018], giro: a, an: 0.05 * largo + 0.012, la: largo * 0.24, c: i % 2 ? '#c22a1c' : '#e8b93a', curva: 0.05 };
    }),
  ]);
const abanicoAsta = abanicoGeo(15, 2.5, 0.72, 0.06);
const abanicoPenacho = abanicoGeo(27, 3.0, 0.88, 0.15);
// flecos del estandarte: plumas a los lados y un faldón largo abajo
const flecoTela = plumero([
  ...Array.from({ length: 2 * 21 }, (_, i): Pl => ({ p: [(i % 2 ? 1 : -1) * 0.47, -0.08 - Math.floor(i / 2) * 0.0765, 0.005 + (i % 4 < 2 ? 0 : 0.008)], giro: (i % 2 ? -1 : 1) * 2.15, an: 0.05, la: 0.3, c: i % 4 < 2 ? '#c22a1c' : '#e8b93a', curva: 0.05 })),
  ...Array.from({ length: 15 }, (_, i): Pl => ({ p: [-0.46 + i * 0.0657, -1.6, 0.0], giro: Math.PI, an: 0.085, la: 0.62 + rnd(i) * 0.08, c: verdes[i % 4], curva: -0.06 })),
  ...Array.from({ length: 14 }, (_, i): Pl => ({ p: [-0.43 + i * 0.0657, -1.59, 0.014], giro: Math.PI, an: 0.08, la: 0.25, c: i % 2 ? AZUL : '#c22a1c', curva: -0.03 })),
]);
const aro = (n: number, r: number, la: number, cs: string[], z: number, an = 0.1) => Array.from({ length: n }, (_, i): Pl => { const a = (i / n) * 6.2832; return { p: [-Math.sin(a) * r, Math.cos(a) * r, z], giro: a, an, la: la * (0.94 + rnd(i) * 0.12), c: cs[i % cs.length], curva: -0.1 }; });
const flecoDisco = plumero([...aro(40, 0.33, 0.5, verdes, -0.02, 0.085), ...aro(36, 0.32, 0.24, [AZUL, '#3aa6c4'], 0.0, 0.075), ...aro(32, 0.31, 0.13, ['#c22a1c', '#e8b93a'], 0.015, 0.075)]);
const flecoEscudo = plumero([
  ...aro(34, 0.36, 0.17, ['#e8b93a', '#c22a1c', '#e8b93a', AZUL], -0.01, 0.085),
  ...Array.from({ length: 11 }, (_, i): Pl => ({ p: [-0.25 + i * 0.05, -0.33 - Math.sin((i / 10) * 3.14) * 0.05, 0.0], giro: Math.PI + (i - 5) * 0.03, an: 0.06, la: 0.46 + rnd(i) * 0.08, c: verdes[i % 4], curva: -0.05 })),
]);
const flecoFlex = plumero(Array.from({ length: 12 }, (_, i): Pl => ({ p: [-0.24 + i * 0.0436, -0.5, 0.0], giro: Math.PI, an: 0.055, la: 0.26, c: i % 2 ? '#c22a1c' : '#e8b93a', curva: -0.05 })));
const anilloLanza = plumero(Array.from({ length: 14 }, (_, i): Pl => ({ p: [0, 0, 0], giro: Math.PI + (rnd(i) - 0.5) * 0.9, inc: (rnd(i * 3) - 0.5) * 0.9, an: 0.045, la: 0.2 + rnd(i * 5) * 0.08, c: i % 3 === 0 ? '#e8b93a' : i % 3 === 1 ? '#c22a1c' : VERDE })));

// ---------- madera, piedra ----------
const palo = new THREE.MeshStandardMaterial({ color: '#5f4026', roughness: 0.85, envMapIntensity: 0.4 });
const rojoMat = new THREE.MeshStandardMaterial({ color: ROJO, roughness: 0.8 });
const cremaMat = new THREE.MeshStandardMaterial({ color: CREMA, roughness: 0.9 });
const jadeMat = new THREE.MeshPhysicalMaterial({ color: '#2c9a6c', roughness: 0.22, clearcoat: 0.6 });
const pedernalMat = new THREE.MeshPhysicalMaterial({ color: '#8d8578', roughness: 0.35, clearcoat: 0.35, flatShading: true });
const puntaGeo = (() => {
  // punta de hoja tallada: lascas en las dos caras
  const N = 12;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const w = 0.062 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * u)) ** 0.7 * (1 + (i % 2 ? 0.07 : -0.05));
    const h = 0.016 * (1 - u * 0.7) * (1 + (rnd(i * 7) - 0.5) * 0.5);
    pos.push(-w, u * 0.36, 0, (rnd(i) - 0.5) * 0.014, u * 0.36, h, w, u * 0.36, 0, (rnd(i * 3) - 0.5) * 0.014, u * 0.36, -h);
    if (i < N) for (let k = 0; k < 4; k++) { const [a, b] = [i * 4 + k, i * 4 + ((k + 1) % 4)]; idx.push(a, b, b + 4, a, b + 4, a + 4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const h = g.toNonIndexed();
  h.computeVertexNormals();
  return h;
})();
const M: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: P3; r?: P3; s?: number | P3 }> = ({ g, m, p, r, s }) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow receiveShadow />;
const cil = (a: number, b: number, h: number, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const astaGeo = cil(0.022, 0.03, 4.3);
const vendaGeo = cil(0.034, 0.034, 0.09, 14);
const travesGeo = cil(0.018, 0.018, 1.12, 10);
const lanzaGeo = cil(0.013, 0.017, 2.1, 10);
const nudoGeo = cil(0.022, 0.022, 0.11, 12);
const bolaGeo = new THREE.SphereGeometry(1, 20, 14);

/** Estandarte de tela y plumas clavado en el suelo (4.3 m). `y` del grupo = suelo */
export const EstandarteMaya: React.FC<{ t: number; position: P3; giro?: number; v?: 0 | 1; escala?: number }> = ({ t, position, giro = 0, v = 0, escala = 1 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(0.94, 1.6, 10, 18).translate(0, -0.8, 0), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [base[i * 3], base[i * 3 + 1]];
    p.setZ(i, 0.045 * -y * Math.sin(x * 4.5 + y * 2.2 - t * 2.6 + position[0]));
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  const viento = 0.07 + 0.06 * Math.sin(t * 1.3 + position[0]);
  return (
    <group position={position} rotation={[0, giro, Math.sin(t * 0.9 + position[2]) * 0.008]} scale={escala}>
      <M g={astaGeo} m={palo} p={[0, 2.15, 0]} />
      {[0.9, 1.25, 1.6, 1.95, 2.3].map((y) => <M key={y} g={vendaGeo} m={y > 1.2 && y < 2 ? cremaMat : rojoMat} p={[0, y, 0]} />)}
      <M g={travesGeo} m={palo} p={[0, 4.02, 0.045]} r={[0, 0, Math.PI / 2]} />
      {[-0.56, 0.56].map((x) => <M key={x} g={bolaGeo} m={jadeMat} p={[x, 4.02, 0.045]} s={0.04} />)}
      <M g={abanicoAsta} m={plumaMat} p={[0, 4.1, 0]} />
      <M g={bolaGeo} m={jadeMat} p={[0, 4.18, 0.03]} s={[0.07, 0.07, 0.04]} />
      <group position={[0, 4.0, 0.06]} rotation={[-viento, 0, 0]}>
        <mesh geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial map={telaTex[v]} roughness={0.9} side={THREE.DoubleSide} envMapIntensity={0.4} />
        </mesh>
        <group rotation={[-viento * 0.5, 0, Math.sin(t * 1.7 + position[0]) * 0.012]}>
          <M g={flecoTela} m={plumaMat} />
        </group>
      </group>
    </group>
  );
};
/** Disco de plumas en asta larga, como los de los murales de Bonampak */
export const DiscoPlumas: React.FC<{ t: number; position: P3; giro?: number; v?: 0 | 1 | 2; escala?: number }> = ({ t, position, giro = 0, v = 0, escala = 1 }) => (
  <group position={position} rotation={[0, giro, Math.sin(t * 1.1 + position[0]) * 0.012]} scale={escala}>
    <M g={astaGeo} m={palo} p={[0, 1.85, 0]} />
    {[1.1, 1.5, 1.9, 2.3].map((y, i) => <M key={y} g={vendaGeo} m={i % 2 ? cremaMat : rojoMat} p={[0, y, 0]} />)}
    <group position={[0, 3.7, 0.04]} rotation={[-0.06 + Math.sin(t * 1.5 + position[2]) * 0.03, 0, 0]}>
      <M g={flecoDisco} m={plumaMat} />
      <mesh position={[0, 0, 0.03]} castShadow>
        <circleGeometry args={[0.34, 48]} />
        <meshStandardMaterial map={escudoTex[v]} roughness={0.8} />
      </mesh>
    </group>
  </group>
);
const discoGeo = (() => {
  const g = new THREE.CircleGeometry(0.38, 56, 0, Math.PI * 2);
  const h = new THREE.SphereGeometry(0.9, 48, 12, 0, Math.PI * 2, 0, Math.asin(0.38 / 0.9)).rotateX(Math.PI / 2).translate(0, 0, -0.9 * Math.cos(Math.asin(0.38 / 0.9)));
  const p = h.attributes.position;
  const u = h.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 0.76 + 0.5, p.getY(i) / 0.76 + 0.5);
  g.dispose();
  return h;
})();
/** Escudo redondo con fleco de plumas; el centro es el origen y mira a +z */
export const EscudoMaya: React.FC<{ position: P3; rotation?: P3; v?: 0 | 1 | 2; escala?: number }> = ({ position, rotation, v = 0, escala = 1 }) => (
  <group position={position} rotation={rotation} scale={escala}>
    <M g={flecoEscudo} m={plumaMat} />
    <mesh geometry={discoGeo} castShadow receiveShadow>
      <meshStandardMaterial map={escudoTex[v]} roughness={0.75} side={THREE.DoubleSide} envMapIntensity={0.5} />
    </mesh>
    <mesh castShadow>
      <torusGeometry args={[0.38, 0.018, 10, 56]} />
      <meshStandardMaterial color="#5b2a18" roughness={0.8} />
    </mesh>
  </group>
);
const flexGeo = (() => {
  const g = new THREE.PlaneGeometry(0.54, 1.0, 12, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 - p.getX(i) ** 2 * 1.2);
  g.computeVertexNormals();
  return g;
})();
/** Escudo flexible: petate forrado que se enrolla */
export const EscudoFlexible: React.FC<{ position: P3; rotation?: P3; v?: 0 | 1; escala?: number }> = ({ position, rotation, v = 0, escala = 1 }) => (
  <group position={position} rotation={rotation} scale={escala}>
    <mesh geometry={flexGeo} castShadow receiveShadow>
      <meshStandardMaterial map={flexTex[v]} roughness={0.9} side={THREE.DoubleSide} envMapIntensity={0.4} />
    </mesh>
    <M g={flecoFlex} m={plumaMat} p={[0, 0, 0.05]} />
    <M g={cil(0.018, 0.018, 0.6, 10)} m={palo} p={[0, 0.5, 0.05]} r={[0, 0, Math.PI / 2]} />
  </group>
);
/** Lanza con punta de pedernal y collar de plumas; la base es el origen */
export const LanzaMaya: React.FC<{ position: P3; rotation?: P3; escala?: number }> = ({ position, rotation, escala = 1 }) => (
  <group position={position} rotation={rotation} scale={escala}>
    <M g={lanzaGeo} m={palo} p={[0, 1.05, 0]} />
    <M g={nudoGeo} m={rojoMat} p={[0, 2.05, 0]} />
    <M g={nudoGeo} m={cremaMat} p={[0, 1.93, 0]} />
    <M g={puntaGeo} m={pedernalMat} p={[0, 2.08, 0]} />
    <M g={anilloLanza} m={plumaMat} p={[0, 1.9, 0]} />
  </group>
);

// ---------- macana, hacha y cuchillo (modelos libres) ----------
type Arma = 'macana' | 'hacha' | 'cuchillo';
const armas: Partial<Record<Arma, THREE.Group>> = {};
const traeArma = async (k: Arma) => {
  const o = (await new GLTFLoader().loadAsync(staticFile(`modelos/mayas/${k}.glb`))).scene;
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
    const a = m.material as THREE.MeshStandardMaterial;
    m.material = new THREE.MeshStandardMaterial({ map: a.map ?? null, normalMap: a.normalMap ?? null, color: a.map ? '#ffffff' : (a.color ?? '#999'), roughness: 0.6, envMapIntensity: 0.5 });
    m.castShadow = m.receiveShadow = true;
  });
  // el lado más largo queda vertical, centrado y con largo 1
  const caja = new THREE.Box3().setFromObject(o, true);
  const s = caja.getSize(new THREE.Vector3());
  o.position.sub(caja.getCenter(new THREE.Vector3()));
  const g = new THREE.Group();
  g.add(o);
  if (s.x >= s.y && s.x >= s.z) g.rotation.z = Math.PI / 2;
  else if (s.z >= s.y) g.rotation.x = Math.PI / 2;
  g.scale.setScalar(1 / Math.max(s.x, s.y, s.z));
  const f = new THREE.Group();
  f.add(g);
  armas[k] = f;
};
export const ArmaMaya: React.FC<{ tipo: Arma; position: P3; rotation?: P3; largo: number }> = ({ tipo, position, rotation, largo }) => {
  const ok = useCarga(() => !!armas[tipo], () => traeArma(tipo));
  const o = useMemo(() => (ok ? armas[tipo]!.clone() : null), [ok, tipo]);
  return o ? (
    <group position={position} rotation={rotation} scale={largo}>
      <primitive object={o} />
    </group>
  ) : null;
};

const capaGeo = (() => {
  const g = new THREE.CylinderGeometry(0.36, 0.52, 1.0, 28, 8, true, Math.PI * 0.62, Math.PI * 0.76);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const k = 1 + 0.05 * (0.5 - y) * Math.sin(a * 9);
    p.setXYZ(i, x * k, y, z * k * 0.78);
  }
  g.computeVertexNormals();
  return g;
})();
/** Lo que se pone encima de la armadura de algodón en su percha: penacho, capa de jaguar, collar y cinturón de jade, y escudo */
export const Atuendo: React.FC<{ t: number; v?: 0 | 1 | 2; capa?: boolean; penacho?: boolean; escudo?: boolean }> = ({ t, v = 0, capa = true, penacho = true, escudo = true }) => (
  <group>
    {capa && (
      <mesh geometry={capaGeo} position={[0, 0.82, -0.02]} castShadow receiveShadow>
        <meshStandardMaterial map={pielTex} roughness={0.95} side={THREE.DoubleSide} envMapIntensity={0.3} />
      </mesh>
    )}
    {/* collar de cuentas de jade en dos vueltas */}
    {[[17, 0.2, 1.27, 0.03], [13, 0.165, 1.33, 0.023]].map(([n, r, y, e], k) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 6.2832;
        const f = Math.max(0, Math.sin(a));
        return <M key={`${k}-${i}`} g={bolaGeo} m={jadeMat} p={[Math.cos(a) * r, y - f * 0.1, Math.sin(a) * (r * 0.62 + f * 0.07)]} s={e} />;
      }),
    )}
    <M g={bolaGeo} m={jadeMat} p={[0, 1.12, 0.235]} s={[0.06, 0.075, 0.025]} />
    {/* cinturón: banda roja con placas y hachitas colgantes */}
    <mesh position={[0, 0.87, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.63, 1]} castShadow>
      <torusGeometry args={[0.315, 0.032, 10, 48]} />
      <meshStandardMaterial color={ROJO} roughness={0.85} />
    </mesh>
    {[-0.13, 0, 0.13].map((x) => (
      <group key={x} position={[x, 0.86, 0.225 - Math.abs(x) * 0.15]}>
        <M g={bolaGeo} m={jadeMat} s={[0.045, 0.045, 0.02]} />
        {[-0.026, 0, 0.026].map((d) => <M key={d} g={bolaGeo} m={jadeMat} p={[d, -0.12, 0.005]} s={[0.012, 0.07, 0.007]} />)}
      </group>
    ))}
    {penacho && (
      <group position={[0, 1.56, 0]}>
        <mesh castShadow scale={[1, 1, 0.92]}>
          <cylinderGeometry args={[0.15, 0.135, 0.17, 32]} />
          <meshStandardMaterial map={pielTex} roughness={0.9} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 8 - 0.5) * 2.5;
          return <M key={i} g={bolaGeo} m={jadeMat} p={[Math.sin(a) * 0.152, -0.05, Math.cos(a) * 0.14]} s={[0.022, 0.03, 0.014]} />;
        })}
        <M g={bolaGeo} m={jadeMat} p={[0, 0.05, 0.145]} s={[0.05, 0.06, 0.025]} />
        <group rotation={[-0.16 + Math.sin(t * 1.4 + v) * 0.02, 0, 0]}>
          <M g={abanicoPenacho} m={plumaMat} p={[0, -0.02, -0.06]} />
        </group>
      </group>
    )}
    {escudo && <EscudoMaya v={v} position={[-0.42, 0.95, 0.22]} rotation={[0, -0.28, 0]} escala={0.78} />}
  </group>
);

/** Armero: dos horcones con travesaño, escudos colgados, lanzas, macanas y hachas de pie */
export const Armero: React.FC<{ t: number; position: P3; giro?: number; escala?: number }> = ({ position, giro = 0, escala = 1 }) => (
  <group position={position} rotation={[0, giro, 0]} scale={escala}>
    {[-1.35, 1.35].map((x) => <M key={x} g={cil(0.045, 0.06, 1.75, 10)} m={palo} p={[x, 0.87, 0]} r={[0, 0, x * 0.02]} />)}
    {[1.62, 0.72].map((y) => <M key={y} g={cil(0.035, 0.04, 2.95, 10)} m={palo} p={[0, y, 0]} r={[0, 0, Math.PI / 2]} />)}
    {[-1.15, -0.85, 0.2, 0.95, 1.2].map((x, i) => <LanzaMaya key={x} position={[x, 0, 0.2]} rotation={[-0.09, i, (rnd(i) - 0.5) * 0.06]} escala={1 + rnd(i * 3) * 0.08} />)}
    <EscudoMaya v={0} position={[-0.5, 1.2, 0.12]} />
    <EscudoFlexible v={1} position={[0.58, 1.12, 0.1]} escala={0.95} />
    <ArmaMaya tipo="macana" position={[0.08, 0.52, 0.24]} rotation={[-0.2, 0, 0.04]} largo={0.95} />
    <ArmaMaya tipo="macana" position={[-0.98, 0.5, 0.26]} rotation={[-0.22, 0.2, -0.05]} largo={0.92} />
    <ArmaMaya tipo="hacha" position={[1.08, 0.36, 0.26]} rotation={[-0.2, 0, -0.06]} largo={0.62} />
  </group>
);

/** Escudo de pie, amarrado a dos lanzas cruzadas clavadas en el suelo */
export const Guardia: React.FC<{ position: P3; giro?: number; v?: number; escala?: number }> = ({ position, giro = 0, v = 0, escala = 1 }) => (
  <group position={position} rotation={[0, giro, 0]} scale={escala}>
    <LanzaMaya position={[-0.34, 0, 0]} rotation={[0, 0, -0.27]} />
    <LanzaMaya position={[0.34, 0, 0.03]} rotation={[0, 1, 0.27]} />
    {v % 3 === 2 ? <EscudoFlexible v={v % 2 ? 1 : 0} position={[0, 0.98, 0.08]} rotation={[-0.06, 0, 0]} /> : <EscudoMaya v={(v % 3) as 0 | 1} position={[0, 1.12, 0.09]} rotation={[-0.06, 0, 0]} />}
  </group>
);
