import React, { useMemo } from 'react';
import * as THREE from 'three';
import { danzante, vibora } from './danzante';
import { caja, junta, Malla, TAU, V } from './Leyendas';
import { B, k01, liso, madera, monolito, piedraMat, tex, una } from './MundoMaya';
import { rnd, suave } from './Naturaleza';

// Piezas de "Ciudades perdidas de México": cabezas olmecas, atlantes, danzantes, guacamayas, oro y adobe. En metros
export type P3 = [number, number, number];
const campana = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
const escalon = (v: number, a: number, w = 0.025) => suave(v, a - w, a + w);

// ---------- cabeza olmeca ----------
/** seis caras distintas: ancho de nariz, labios, cachetes, ojos y dibujo del casco cambian con `s`; pintada = como se cree que lucían */
const cabeza = (s: number, pintada: boolean) => {
  const q = (n: number, a: number, b: number) => a + rnd(s * 17 + n * 5) * (b - a);
  const [nar, lab, cach, alto] = [q(1, 0.17, 0.22), q(2, 0.34, 0.44), q(3, 0.05, 0.11), q(4, 1.1, 1.26)];
  const g = new THREE.SphereGeometry(1, 440, 340);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  // almendra: 1 en el centro del ojo, 0 en la orilla, negativo afuera
  const almendra = (a: number, b: number) => { const q = (a - 0.37) / 0.215; const h = 0.085 + 0.02 * rnd(s * 3); return 1 - q * q - Math.abs(b - 0.075 + 0.05 * q) / h; };
  for (let i = 0; i < p.count; i++) {
    // más puntos al frente, donde está la cara
    const te = Math.atan2(p.getX(i), p.getZ(i));
    const an = te - 0.62 * Math.sin(te);
    const fi = Math.acos(Math.max(-1, Math.min(1, p.getY(i))));
    const fj = fi + 0.16 * Math.sin(2 * fi);
    const [dx, dy, dz] = [Math.sin(fj) * Math.sin(an), Math.cos(fj), Math.sin(fj) * Math.cos(an)];
    const f = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k;
    let [x, y, z] = [f(dx, 0.8), f(dy, 0.84), f(dz, 0.74)];
    const yy = y;
    const casco = escalon(yy, 0.36);
    const cinta = casco * (1 - escalon(yy, 0.6));
    const correa = suave(Math.abs(an), 1.2, 1.25) * (1 - suave(Math.abs(an), 1.55, 1.6)) * (1 - casco) * escalon(yy, -0.62, 0.05);
    let d = casco * 0.085 + cinta * 0.05 + correa * 0.055;
    const dib = s % 4;
    const arriba = casco * (1 - cinta);
    let adorno = 0;
    if (dib === 0) adorno = arriba * suave(Math.cos(an * 7), 0.25, 0.5);
    else if (dib === 1) adorno = arriba * suave(campana(((an + TAU) % 0.62) - 0.31, yy, 0, 0.8, 0.17, 0.1), 0.35, 0.6) + cinta * suave(Math.cos(an * 14), 0.2, 0.5) * 0.7;
    else if (dib === 2) adorno = cinta * suave(Math.cos(an * 7), 0.4, 0.6) + arriba * suave(Math.sin(yy * 30), 0, 0.3) * 0.7;
    else adorno = arriba * Math.max(suave(campana(an, yy, 0, 0.78, 0.22, 0.1), 0.4, 0.6), ...[0.45, 0.62, 0.79].map((q) => suave(campana(Math.abs(an), yy, q, 0.76, 0.06, 0.15), 0.4, 0.6)));
    d += adorno * 0.035;
    const oreja = suave(campana(Math.abs(an), yy, 1.84, 0.0, 0.17, 0.28), 0.3, 0.6) * 0.085 + suave(campana(Math.abs(an), yy, 1.84, -0.36, 0.13, 0.12), 0.35, 0.5) * 0.1;
    d += oreja * (1 - casco);
    const k = 1 + d;
    x *= k; z *= k; y *= 1 + d * 0.6;
    const ax = Math.abs(x);
    const cara = suave(z, 0.35, 0.7) * (1 - escalon(yy, 0.35, 0.02));
    // ojos: cuenca honda, párpado con filo y globo
    const al = almendra(ax, yy);
    const globo = suave(al, 0, 0.22);
    const parpado = suave(al, -0.75, -0.35) * (1 - suave(al, -0.12, 0.06));
    const iris = 1 - suave(Math.hypot(ax - 0.355, (yy - 0.08) * 1.05), 0.05, 0.062);
    let e = -0.13 * campana(ax, yy, 0.38, 0.1, 0.27, 0.13) + 0.075 * parpado + 0.075 * globo - 0.018 * iris * globo;
    e += 0.1 * suave(campana(ax, yy, 0.3, 0.27 + 0.02 * Math.cos(ax * 6), 0.42, 0.075), 0.25, 0.7); // ceño
    // nariz ancha y chata: angosta arriba, aletas abajo, corte recto
    const ny = k01((0.2 - yy) / 0.5);
    const an2 = 0.085 + (nar * 1.32 - 0.085) * ny ** 1.7;
    const corte = suave(yy, -0.325, -0.275);
    const nariz = yy < 0.26 ? (0.07 + 0.2 * ny) * (1 - suave(ax / an2, 0.45, 1.05)) * corte * suave(-yy, -0.26, -0.12) : 0;
    const aleta = suave(campana(ax, yy, nar * 1.08, -0.225, 0.1, 0.085), 0.25, 0.75);
    const surco = campana(ax, yy, nar * 0.9, -0.17, 0.035, 0.07);
    e += Math.max(nariz, 0.16 * aleta) - 0.02 * surco;
    const fosa = campana(ax, yy, nar * 0.58, -0.318, 0.055, 0.022);
    e -= 0.07 * fosa;
    // labios gruesos con las comisuras caídas
    const q = ax / lab;
    const linea = -0.555 - 0.085 * q * q;
    const vivo = Math.max(0, 1 - q * q) ** 0.6;
    const [su, sl] = [(yy - linea) / (0.125 * vivo + 0.004), (linea - yy) / (0.135 * vivo + 0.004)];
    const labio = q < 1 ? (su > 0 && su < 1 ? Math.sin(Math.PI * Math.min(1, su * 0.86 + 0.1)) ** 0.55 : sl > 0 && sl < 1 ? 0.92 * Math.sin(Math.PI * Math.min(1, sl * 0.86 + 0.1)) ** 0.55 : 0) * Math.min(1, vivo * 1.6) : 0;
    const boca = q < 1.02 ? Math.exp(-(((yy - linea) / 0.018) ** 2)) : 0;
    e += 0.05 * campana(ax, yy, 0, -0.55, lab * 1.15, 0.2) + 0.135 * labio - 0.09 * boca;
    e += cach * 1.3 * campana(ax, yy, 0.58, -0.28, 0.22, 0.22) - 0.055 * campana(ax - 0.12 * (-0.3 - yy), yy, nar + 0.19, -0.4, 0.04, 0.15) + 0.09 * campana(ax, yy, 0, -0.88, 0.28, 0.09) - 0.05 * campana(ax, yy, 0, -0.755, 0.28, 0.035);
    z += e * cara;
    const picado = 0.007 * (Math.sin(x * 37 + s) * Math.sin(y * 41) * Math.sin(z * 39)) + 0.012 * Math.sin(x * 7 + s * 2) * Math.sin(y * 6 + s) * Math.sin(z * 8);
    p.setXYZ(i, x * (1 + picado), (y * alto + alto * 0.93) * 1, z * 0.96 * (1 + picado));
    // color: roca con sombras en lo hondo, o pintura
    const hondo = 1 - cara * Math.min(0.78, 0.7 * boca + 0.75 * fosa + 0.5 * campana(ax, yy, 0.38, 0.13, 0.27, 0.11) * (1 - globo) * (1 - parpado) + 0.4 * surco + 0.45 * (1 - suave(Math.abs(al), 0, 0.2)) + 0.4 * campana(ax, yy, 0, -0.35, nar * 1.5, 0.035) + 0.35 * campana(ax, yy, 0, -0.72, lab, 0.03)) - 0.42 * (1 - casco) * suave(yy, 0.24, 0.35) - 0.3 * casco * (1 - suave(Math.abs(yy - 0.61), 0, 0.03));
    if (pintada) {
      const gasta = 0.5 + 0.5 * Math.sin(x * 13 + s) * Math.sin(y * 11 + 2) * Math.sin(z * 12);
      c.set('#8a5238');
      if (casco > 0.5) c.set(cinta > 0.5 ? '#a87a30' : ['#7a2a1e', '#22565a', '#7a2a1e', '#355a3a'][dib]);
      if (adorno > 0.5) c.set(cinta > 0.5 ? '#7c2418' : '#b5a37c');
      if (correa > 0.5) c.set('#a87a30');
      if (oreja > 0.05 && casco < 0.5) c.set(yy < -0.2 ? '#1f7a5a' : '#9c5a3a');
      if (cara > 0.5) {
        c.lerp(new THREE.Color('#6e2016'), suave(labio, 0.2, 0.5));
        c.lerp(new THREE.Color('#ab9d80'), globo);
        c.lerp(new THREE.Color('#1c130e'), globo * iris);
      }
      c.lerp(new THREE.Color('#a89c88'), 0.16 + 0.5 * suave(gasta, 0.45, 0.8));
      c.multiplyScalar(hondo * (0.92 + 0.12 * rnd(i)));
    } else {
      const v = hondo * (0.92 + 0.12 * rnd(i * 3)) * (0.82 + 0.18 * suave(yy, -1, 0.2));
      const musgo = 0.35 * suave(Math.sin(x * 5 + s) * Math.sin(z * 4 + 1) + yy * 0.7, 0.3, 1.1);
      c.setRGB(v * (1 - musgo * 0.55), v * (0.98 - musgo * 0.22), v * (0.93 - musgo * 0.65));
    }
    col.set([c.r, c.g, c.b], i * 3);
    uv.setXY(i, (an * 1.1) / 1.6, y / 1.6);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
let mCab: THREE.MeshStandardMaterial[] | null = null;
const cabMat = (pintada: boolean) => {
  if (!mCab) {
    const m = monolito('#8d8a84');
    mCab = [false, true].map((x) => { const q = m.clone(); q.vertexColors = true; q.bumpScale = 0.7; q.color.set(x ? '#ffffff' : '#a5a29b'); if (x) { q.map = null; q.bumpScale = 0.9; q.roughness = 0.8; } return q; });
  }
  return mCab[pintada ? 1 : 0];
};
/** apoyada en y=0; con e=1 mide unos 2.4 m de alto */
export const CabezaOlmeca: React.FC<{ p?: P3; r?: P3; e?: number; s?: number; pintada?: boolean }> = ({ p, r, e = 1, s = 0, pintada = false }) => <Malla g={una(`olmeca${s}${pintada}`, () => cabeza(s, pintada))} m={cabMat(pintada)} p={p} r={r} s={e} />;
/** peñasco de basalto todavía sin tallar */
export const Penasco: React.FC<{ p?: P3; r?: P3; e?: number; s?: number }> = ({ p, r, e = 1, s = 0 }) => <Malla g={una(`penasco${s}`, () => { const g = new THREE.IcosahedronGeometry(1, 24); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = V(a.getX(i), a.getY(i), a.getZ(i)); let k = 1; for (let j = 0; j < 9; j++) { const n = V(rnd(j + s * 9) - 0.5, rnd(j * 3 + s) - 0.5, rnd(j * 7 + s) - 0.5).normalize(); k = Math.min(k, (0.86 + rnd(j * 5) * 0.1) / Math.max(0.05, v.dot(n))); } v.multiplyScalar(k * (1 + 0.012 * Math.sin(v.x * 21) * Math.sin(v.y * 19 + v.z * 23))); a.setXYZ(i, v.x * 1.05, v.y * 1.1 + 1.0, v.z); } g.computeVertexNormals(); return g; })} m={monolito('#7f7b74')} p={p} r={r} s={e} />;

// ---------- atlante de Tula ----------
const grano = (g: THREE.BufferGeometry, k = 0.6) => { const a = g.attributes.position; const n = g.attributes.normal; const uv = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { const nx = Math.abs(n.getX(i)) > 0.6; const ny = Math.abs(n.getY(i)) > 0.7; uv.set([(nx ? a.getZ(i) : a.getX(i)) * k, (ny ? a.getZ(i) : a.getY(i)) * k], i * 2); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
const suma = (g: THREE.BufferGeometry[]) => grano(junta(g.map((q) => { const x = q.clone(); for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; })));
const redonda = (w: number, h: number, d: number, x: number, y: number, z: number, r = 0.06) => {
  const S = new THREE.Shape();
  const [a, b] = [w / 2 - r, d / 2 - r];
  S.absarc(a, b, r, 0, Math.PI / 2, false); S.absarc(-a, b, r, Math.PI / 2, Math.PI, false); S.absarc(-a, -b, r, Math.PI, 1.5 * Math.PI, false); S.absarc(a, -b, r, 1.5 * Math.PI, TAU, false);
  return new THREE.ExtrudeGeometry(S, { depth: h - 0.04, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 8 }).rotateX(-Math.PI / 2).translate(x, y + 0.02, z);
};
const mariposa = (e: number) => {
  const S = new THREE.Shape();
  S.moveTo(0, 0.12);
  S.bezierCurveTo(0.12, 0.3, 0.42, 0.4, 0.5, 0.27); S.bezierCurveTo(0.52, 0.16, 0.42, 0.06, 0.3, 0.02);
  S.bezierCurveTo(0.44, -0.04, 0.44, -0.22, 0.32, -0.27); S.bezierCurveTo(0.2, -0.3, 0.1, -0.2, 0, -0.12);
  S.bezierCurveTo(-0.1, -0.2, -0.2, -0.3, -0.32, -0.27); S.bezierCurveTo(-0.44, -0.22, -0.44, -0.04, -0.3, 0.02);
  S.bezierCurveTo(-0.42, 0.06, -0.52, 0.16, -0.5, 0.27); S.bezierCurveTo(-0.42, 0.4, -0.12, 0.3, 0, 0.12);
  return new THREE.ExtrudeGeometry(S, { depth: 0.07, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 20 }).scale(e, e, 1);
};
const atlante = () => {
  const g: THREE.BufferGeometry[] = [];
  g.push(redonda(1.1, 0.16, 0.95, 0, 0, 0, 0.1));
  for (const s of [-1, 1]) {
    g.push(redonda(0.44, 0.2, 0.86, s * 0.25, 0.14, 0.06, 0.12)); // sandalia
    g.push(redonda(0.42, 1.12, 0.62, s * 0.245, 0.3, 0, 0.16));
    for (const y of [0.42, 0.56, 0.7]) g.push(redonda(0.47, 0.07, 0.68, s * 0.245, y, 0, 0.16));
    g.push(redonda(0.48, 0.13, 0.7, s * 0.245, 1.12, 0, 0.16), new THREE.SphereGeometry(0.075, 18, 12).translate(s * 0.245, 1.19, 0.36)); // rodillera
  }
  g.push(redonda(1.08, 0.62, 0.82, 0, 1.4, 0, 0.2), redonda(1.16, 0.14, 0.9, 0, 1.94, 0, 0.2)); // faldellín y cinturón
  g.push(redonda(0.34, 0.66, 0.1, 0, 1.3, 0.43, 0.04), redonda(0.42, 0.24, 0.12, 0, 1.9, 0.46, 0.05));
  for (let i = -4; i <= 4; i++) if (Math.abs(i) > 1) g.push(redonda(0.075, 0.5, 0.06, i * 0.118, 1.42, 0.405, 0.025));
  g.push(redonda(1.06, 1.12, 0.74, 0, 2.06, 0, 0.22)); // torso
  g.push(mariposa(0.94).translate(0, 2.72, 0.38), redonda(0.1, 0.44, 0.09, 0, 2.48, 0.48, 0.04));
  for (const s of [-1, 1]) {
    g.push(new THREE.TorusGeometry(0.085, 0.022, 10, 24).translate(s * 0.32, 2.93, 0.47), new THREE.TorusGeometry(0.06, 0.018, 10, 24).translate(s * 0.25, 2.58, 0.47));
    g.push(redonda(0.25, 1.12, 0.4, s * 0.655, 2.02, 0, 0.11), redonda(0.3, 0.2, 0.46, s * 0.655, 1.86, 0.02, 0.1)); // brazo pegado y puño
    for (const y of [2.16, 2.26, 2.92]) g.push(redonda(0.29, 0.06, 0.45, s * 0.655, y, 0, 0.12));
  }
  // átlatl en la derecha y dardos en la izquierda
  g.push(redonda(0.1, 1.15, 0.09, -0.7, 1.32, 0.29, 0.03), redonda(0.17, 0.16, 0.12, -0.7, 2.38, 0.29, 0.04));
  for (const [a, b] of [[0.62, 0], [0.7, 0.05], [0.78, 0]]) g.push(redonda(0.055, 1.2, 0.055, a, 1.3, 0.28 + b, 0.02));
  // cabeza: cara cuadrada, banda y plumas
  g.push(redonda(0.62, 0.14, 0.56, 0, 3.16, 0, 0.16), redonda(0.8, 0.66, 0.7, 0, 3.26, 0, 0.2));
  g.push(redonda(0.17, 0.27, 0.12, 0, 3.44, 0.37, 0.05), redonda(0.09, 0.2, 0.08, 0, 3.6, 0.35, 0.03));
  for (const s of [-1, 1]) {
    g.push(new THREE.TorusGeometry(0.085, 0.02, 8, 24).scale(1.25, 0.72, 1).translate(s * 0.21, 3.66, 0.355), redonda(0.28, 0.045, 0.07, s * 0.21, 3.75, 0.35, 0.02));
    g.push(redonda(0.13, 0.4, 0.2, s * 0.45, 3.4, 0.05, 0.05), new THREE.CylinderGeometry(0.095, 0.095, 0.1, 24).rotateZ(Math.PI / 2).translate(s * 0.53, 3.48, 0.07));
  }
  g.push(new THREE.TorusGeometry(0.115, 0.026, 8, 28).scale(1.3, 0.5, 1).translate(0, 3.36, 0.36));
  g.push(redonda(0.94, 0.2, 0.82, 0, 3.86, 0, 0.18));
  for (let i = -3; i <= 3; i++) g.push(new THREE.SphereGeometry(0.052, 14, 10).translate(i * 0.125, 3.96, 0.42));
  g.push(redonda(0.98, 0.62, 0.66, 0, 4.05, 0, 0.12));
  for (let i = -4; i <= 4; i++) { g.push(redonda(0.088, 0.6, 0.07, i * 0.108, 4.06, 0.335, 0.03), redonda(0.088, 0.6, 0.07, i * 0.108, 4.06, -0.335, 0.03)); }
  g.push(redonda(0.92, 0.07, 0.62, 0, 4.64, 0, 0.1));
  return suma(g);
};
/** guerrero de piedra de 4.7 m, en cuatro bloques */
export const Atlante: React.FC<{ p?: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla g={una('atlante', atlante)} m={monolito('#c9ab86')} />
    <Malla g={una('juntasA', () => suma([1.385, 2.05, 3.2].map((y, i) => redonda([1.02, 1.1, 0.72][i], 0.045, [0.72, 0.8, 0.62][i], 0, y, 0, 0.18))))} m={liso('#5e4a38', 1)} />
  </group>
);

// ---------- losa con "danzante" ----------
export const Danzante: React.FC<{ p: P3; giro?: number; e?: number; s?: number }> = ({ p, giro = 0, e = 1, s = 0 }) => {
  const [map, bump] = [false, true].map((alto) => tex(`danz${s}${alto}`, 1024, 1536, (g) => danzante(g, s, alto)));
  return (
    <group position={p} rotation={[0, giro, 0]} scale={e}>
      <Malla g={una(`losaD${s % 5}`, () => { const S = new THREE.Shape(); const k = (i: number) => (rnd(s * 3 + i) - 0.5) * 0.13; const q = [[-0.5, 0], [0.5, 0], [0.53 + k(1), 0.8], [0.47 + k(2), 1.52], [0.2 + k(3), 1.62], [-0.3, 1.58 + k(4)], [-0.5 + k(5), 1.45], [-0.53 + k(6), 0.7]]; q.forEach(([a, b], i) => (i ? S.lineTo(a, b) : S.moveTo(a, b))); S.closePath(); const g = new THREE.ExtrudeGeometry(S, { depth: 0.2, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }).translate(0, 0, -0.23); return grano(g, 0.6); })} m={monolito('#c4b498')} />
      <mesh position={[0, 0.79, 0.004]} receiveShadow><planeGeometry args={[0.98, 1.47]} /><meshStandardMaterial map={map} bumpMap={bump} bumpScale={12} roughness={1} transparent alphaMap={tex('bordeD', 128, 192, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 192); g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(9, 9, 110, 174, 20); g.fill(); })} /></mesh>
    </group>
  );
};

/** losa del muro de serpientes, 2.6 x 1.08 m */
export const LosaVibora: React.FC<{ p: P3; voltea?: boolean }> = ({ p, voltea }) => {
  const [map, bump] = [false, true].map((alto) => tex(`vibR${alto}`, 1536, 640, (g) => vibora(g, alto)));
  return <mesh position={p} scale={[voltea ? -1 : 1, 1, 1]} receiveShadow><planeGeometry args={[2.6, 1.08]} /><meshStandardMaterial map={map} bumpMap={bump} bumpScale={14} roughness={0.95} side={THREE.DoubleSide} /></mesh>;
};
/** átlatl (lanzadardos) con su dardo puesto, acostado sobre dos horquetas; mide 1.5 m con todo y dardo */
export const Atlatl: React.FC<{ p: P3; r?: P3; e?: number; suelto?: boolean }> = ({ p, r, e = 1, suelto = false }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={madera('#8a5a34')} g={una(`atl1${suelto}`, () => junta([
      ...Array.from({ length: 12 }, (_, i) => redonda(0.062 - 0.018 * Math.abs(i - 8) / 8, 0.024, 0.055, 0, 0, -0.29 + i * 0.052, 0.012)),
      new THREE.CapsuleGeometry(0.017, 0.62, 8, 18).rotateX(Math.PI / 2).translate(0, 0.012, 0.0), new THREE.ConeGeometry(0.017, 0.06, 16).rotateX(-0.9).translate(0, 0.045, -0.3), // gancho
      ...(suelto ? [] : [-0.42, 0.62]).flatMap((z) => [new THREE.CylinderGeometry(0.017, 0.022, 0.4, 14).translate(0, -0.21, z), ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.01, 0.014, 0.13, 12).rotateZ(-s * 0.6).translate(s * 0.036, 0.03, z))]),
    ]))} />
    <Malla m={madera('#d8b47c')} p={[0, 0.062, 0.36]} g={una('atl2', () => new THREE.CylinderGeometry(0.0105, 0.0125, 1.3, 16).rotateX(Math.PI / 2))} />
    <Malla m={liso('#16191c', 0.15)} p={[0, 0.062, 1.06]} g={una('atl3', () => new THREE.ConeGeometry(0.034, 0.13, 4).rotateX(Math.PI / 2).scale(1, 0.35, 1))} />
    <Malla m={liso('#efe6d0', 0.8)} g={una('atl4', () => junta([...[-0.035, 0.035].map((x) => new THREE.TorusGeometry(0.026, 0.0085, 12, 28).rotateX(Math.PI / 2).translate(x * 1.35, 0.012, 0.17)), ...[0.95, 0.99].map((z) => new THREE.TorusGeometry(0.014, 0.004, 8, 18).translate(0, 0.062, z))]))} />
    {[0, 1, 2].map((i) => <Malla key={i} m={liso(['#1f8a57', '#c0392b', '#e0b23a'][i], 0.7)} g={una(`atlP${i}`, () => { const S = new THREE.Shape(); S.moveTo(0, 0); S.quadraticCurveTo(0.06, 0.03, 0.17, 0.052); S.quadraticCurveTo(0.2, 0.03, 0.18, 0); S.lineTo(0, 0); return new THREE.ExtrudeGeometry(S, { depth: 0.003, bevelEnabled: false }).rotateY(Math.PI / 2).translate(0, 0.012, 0).rotateZ((i * TAU) / 3).translate(0, 0.062, -0.1); })} />)}
  </group>
);

// ---------- oro de la tumba 7 ----------
export const oro = () => liso('#e2a93a', 0.24, 1);
const turq = () => liso('#2f9d93', 0.4);
export const Pectoral: React.FC<{ p: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={oro()} g={una('pector', () => junta([
      new THREE.SphereGeometry(0.3, 48, 36).scale(1, 1.05, 0.42).translate(0, 0.62, 0), // cara
      new THREE.CapsuleGeometry(0.024, 0.12, 8, 16).rotateX(-0.12).translate(0, 0.635, 0.132), new THREE.SphereGeometry(0.036, 20, 14).scale(1, 0.8, 0.9).translate(0, 0.575, 0.142), ...[-1, 1].map((s) => new THREE.SphereGeometry(0.022, 16, 12).translate(s * 0.032, 0.57, 0.132)), // nariz
      new THREE.CapsuleGeometry(0.009, 0.15, 6, 12).rotateZ(Math.PI / 2).translate(0, 0.54, 0.15), ...[-1, 1].map((s) => new THREE.SphereGeometry(0.018, 14, 10).translate(s * 0.085, 0.54, 0.15)), // nariguera
      new THREE.SphereGeometry(0.1, 28, 16).scale(1, 0.62, 0.35).translate(0, 0.465, 0.085), ...[0.492, 0.44].map((y) => new THREE.CapsuleGeometry(0.0125, 0.1, 8, 16).rotateZ(Math.PI / 2).translate(0, y, 0.122)), ...Array.from({ length: 6 }, (_, i) => caja(0.016, 0.026, 0.012, -0.045 + i * 0.018, 0.466, 0.118)), // dientes
      ...[-1, 1].flatMap((s) => [new THREE.SphereGeometry(0.075, 22, 16).scale(1, 0.8, 0.4).translate(s * 0.15, 0.56, 0.088), new THREE.TorusGeometry(0.075, 0.009, 8, 24, Math.PI * 0.8).rotateZ(Math.PI * 0.1).translate(s * 0.115, 0.7, 0.118)]), // pómulos y cejas
      redonda(0.5, 0.085, 0.26, 0, 0.8, 0.01, 0.12), ...Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.12 + (0.76 * i) / 10); return new THREE.SphereGeometry(0.0175, 12, 10).translate(-Math.cos(a) * 0.23, 0.843, 0.02 + Math.sin(a) * 0.125); }), // diadema
      ...Array.from({ length: 26 }, (_, i) => { const a = Math.PI * (1.08 + (0.84 * i) / 25); return new THREE.SphereGeometry(0.0125, 10, 8).translate(Math.cos(a) * 0.3, 0.62 + Math.sin(a) * 0.315, 0.03); }), // granulado de la barba
      ...[-1, 1].flatMap((s) => [...[-0.16, 0.16].map((q) => new THREE.CapsuleGeometry(0.011, 0.38, 6, 10).translate(s * 0.2 + q, 0.06, 0.026)), ...[-0.13, 0.25].map((y) => new THREE.CapsuleGeometry(0.011, 0.31, 6, 10).rotateZ(Math.PI / 2).translate(s * 0.2, y, 0.026)), ...Array.from({ length: 5 }, (_, i) => new THREE.SphereGeometry(0.012, 10, 8).translate(s * 0.2 - 0.1 + i * 0.05, 0.215, 0.028))]),
      ...[-1, 1].flatMap((s) => [new THREE.TorusGeometry(0.05, 0.013, 10, 26).scale(1.25, 0.8, 1).translate(s * 0.115, 0.69, 0.11), new THREE.CylinderGeometry(0.07, 0.07, 0.03, 26).rotateX(Math.PI / 2).translate(s * 0.32, 0.6, 0.03), new THREE.TorusGeometry(0.045, 0.012, 8, 22).translate(s * 0.32, 0.6, 0.05)]),
      ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.06 + (0.88 * i) / 12); return new THREE.CapsuleGeometry(0.026, 0.22, 6, 12).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 0.42, 0.68 + Math.sin(a) * 0.4, -0.02); }),
      new THREE.TorusGeometry(0.31, 0.022, 10, 48, Math.PI).scale(1, 1, 1).translate(0, 0.7, 0.02),
      ...[-1, 1].map((s) => caja(0.36, 0.44, 0.045, s * 0.2, 0.06, 0)),
      ...[-1, 1].flatMap((s) => Array.from({ length: 4 }, (_, i) => new THREE.SphereGeometry(0.024, 12, 10).translate(s * 0.2 - 0.12 + i * 0.08, -0.19, 0))),
      ...[-1, 1].flatMap((s) => [new THREE.TorusGeometry(0.085, 0.013, 8, 26).translate(s * 0.2, 0.1, 0.03), new THREE.TorusGeometry(0.045, 0.012, 8, 20).translate(s * 0.2, 0.1, 0.035), ...[-0.08, -0.03].map((y) => caja(0.26, 0.018, 0.02, s * 0.2, y, 0.03))]),
    ]))} />
    <Malla m={turq()} g={una('pectT', () => junta([...[-1, 1].flatMap((s) => [new THREE.SphereGeometry(0.036, 18, 12).scale(1.2, 0.75, 0.6).translate(s * 0.115, 0.69, 0.11), new THREE.SphereGeometry(0.03, 14, 10).translate(s * 0.32, 0.6, 0.055), new THREE.SphereGeometry(0.03, 14, 10).scale(1, 1, 0.6).translate(s * 0.2, 0.1, 0.035)])]))} />
  </group>
);
/** collar de cuentas tendido en óvalo */
export const Collar: React.FC<{ p: P3; r?: P3; e?: number; m?: 'oro' | 'jade' | 'turquesa' }> = ({ p, r, e = 1, m = 'oro' }) => <Malla p={p} r={r} s={e} m={m === 'oro' ? oro() : m === 'jade' ? liso('#1f8a57', 0.22) : turq()} g={una('collarO', () => junta((Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU; const k = 0.017 + 0.007 * Math.cos(a) ** 2; return new THREE.SphereGeometry(k, 14, 10).translate(Math.cos(a) * 0.2, k, Math.sin(a) * 0.15); }) as THREE.BufferGeometry[]).concat(Array.from({ length: 7 }, (_, i) => new THREE.ConeGeometry(0.014, 0.06, 10).rotateX(-Math.PI / 2 + Math.PI).translate((i - 3) * 0.035, 0.014, 0.19 - Math.abs(i - 3) * 0.006)))))} />;
export const CopaOro: React.FC<{ p: P3; e?: number; m?: 'oro' | 'jade' }> = ({ p, e = 1, m = 'oro' }) => <Malla p={p} s={e} m={m === 'oro' ? oro() : liso('#d9ddd2', 0.25)} g={una('copaO', () => new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.07, 0.015], [0.03, 0.03], [0.026, 0.06], [0.07, 0.095], [0.09, 0.15], [0.092, 0.19], [0.084, 0.19], [0.08, 0.15], [0.058, 0.105], [0, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)), 40))} />;
export const Orejera: React.FC<{ p: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => <Malla p={p} r={r} s={e} m={oro()} g={una('orejO', () => junta([new THREE.TorusGeometry(0.075, 0.016, 12, 36), new THREE.CylinderGeometry(0.07, 0.07, 0.012, 36).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.04, 0.009, 10, 28).translate(0, 0, 0.012), new THREE.SphereGeometry(0.02, 14, 10).translate(0, 0, 0.012), ...Array.from({ length: 12 }, (_, i) => new THREE.SphereGeometry(0.009, 10, 8).translate(Math.cos((i / 12) * TAU) * 0.058, Math.sin((i / 12) * TAU) * 0.058, 0.01))]))} />;

// ---------- pirámide de los nichos ----------
/** siete cuerpos de nichos hondos con cornisa volada y escalera al frente; frente en +z, base de 35 m */
const nichos = (hondo: boolean) => {
  const g: THREE.BufferGeometry[] = [];
  const N = [18, 16, 14, 12, 10, 8, 6];
  let y = 1.2;
  if (!hondo) g.push(B(37, 1.2, 37, 0, 0, 0, 0.5));
  N.forEach((n, k) => {
    const w = 35 - k * 4.3;
    const [h, c] = [1.55, 0.62];
    if (hondo) g.push(B(w - 1.5, h + c, w - 1.5, 0, y, 0, 0, 0.36));
    else {
      g.push(B(w, 0.26, w, 0, y, 0), B(w, 0.26, w, 0, y + h - 0.02, 0));
      const paso = w / n;
      for (let i = 0; i <= n; i++) for (let l = 0; l < 4; l++) {
        const a = -w / 2 + i * paso;
        const x = Math.max(-w / 2 + 0.2, Math.min(w / 2 - 0.2, a));
        const q = B(paso * 0.36, h - 0.2, 0.8, 0, 0, 0, 0, 0.98).toNonIndexed();
        q.translate(x, y + 0.2, w / 2 - 0.42).rotateY((l * Math.PI) / 2);
        g.push(q);
        if (i < n) for (const [s, z] of [[0.5, 0.18], [0.36, 0.42]]) { const m = B(paso * s + 0.1, 0.11, 0.16, 0, 0, 0, 0, 1.08).toNonIndexed(); m.translate(a + paso / 2, y + h - 0.13 - (z > 0.3 ? 0.1 : 0), w / 2 - z).rotateY((l * Math.PI) / 2); g.push(m); }
      }
      // cornisa que se abre hacia arriba
      g.push(B(w + 0.2, 0.2, w + 0.2, 0, y + h + 0.2, 0, -0.5), B(w + 0.9, 0.22, w + 0.9, 0, y + h + 0.4, 0, 0, 1.08));
    }
    y += h + c;
  });
  if (!hondo) {
    const alto = y - 0.4;
    for (let i = 0; i < 34; i++) g.push(B(6.4, alto / 34 + 0.02, 1.0 + (34 - i) * 0.43, 0, (i * alto) / 34, 5.2 + (1.0 + (34 - i) * 0.43) / 2, 0, i % 2 ? 1.05 : 0.84));
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) g.push(B(1.3, alto / 17 + 0.4, 1.3 + (17 - i) * 0.86, s * 3.8, (i * alto) / 17, 5.2 + (1.3 + (17 - i) * 0.86) / 2, 0, 1.03));
    g.push(B(6.4, 2.4, 6, 0, y, 0, 0.3));
  }
  return junta(g);
};
export const Nichos: React.FC<{ p?: P3; giro?: number; e?: number; verde?: number }> = ({ p, giro = 0, e = 1, verde = 0 }) => {
  const c = `#${new THREE.Color('#e3d8c0').lerp(new THREE.Color('#77864e'), verde).getHexString()}`;
  return <group position={p} rotation={[0, giro, 0]} scale={e}><Malla g={una('nichos', () => nichos(false))} m={piedraMat(c)} /><Malla g={una('nichosH', () => nichos(true))} m={piedraMat(c)} /></group>;
};

// ---------- guacamaya roja ----------
const pluma = (l: number, w: number) => { const g = new THREE.PlaneGeometry(w, l, 4, 10).translate(0, -l / 2, 0); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = -a.getY(i) / l; const an = Math.sin(Math.PI * Math.min(1, 0.16 + k * 0.84)) ** 0.5 * (k > 0.98 ? 0.2 : 1); a.setX(i, a.getX(i) * an); a.setZ(i, -((a.getX(i) / w) ** 2) * w * 0.7 + k * k * l * 0.06); } g.computeVertexNormals(); return g; };
const plumasDe = (n: number, f: (i: number) => { l: number; w: number; m: THREE.Matrix4; c: string }) => { const c = new THREE.Color(); return junta(Array.from({ length: n }, (_, i) => { const q = f(i); const g = pluma(q.l, q.w).toNonIndexed(); g.applyMatrix4(q.m); c.set(q.c); const a = new Float32Array(g.attributes.position.count * 3); for (let j = 0; j < a.length; j += 3) { const v = 0.82 + 0.3 * rnd(i * 5 + (j % 7)); a.set([c.r * v, c.g * v, c.b * v], j); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; })); };
let mPlu: THREE.MeshStandardMaterial | null = null;
const pluMat = () => (mPlu ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.6 }));
const [ROJO, AMAR, AZUL] = ['#d8201a', '#f2b21c', '#1a52b8'];
const cuerpoG = () => {
  // cuerpo y cabeza en una sola piel, de la cola (-y) a la coronilla
  const perfil = [[-0.36, 0.02, 0.05], [-0.3, 0.065, 0.02], [-0.2, 0.1, 0.0], [-0.08, 0.125, 0.01], [0.05, 0.128, 0.02], [0.15, 0.108, 0.02], [0.22, 0.088, 0.015], [0.28, 0.09, 0.03], [0.34, 0.093, 0.045], [0.4, 0.075, 0.045], [0.435, 0.04, 0.035], [0.445, 0.002, 0.03]];
  const c = new THREE.CatmullRomCurve3(perfil.map(([y, r, z]) => V(r, y, z)));
  const g = new THREE.CylinderGeometry(1, 1, 1, 96, 150, true);
  const a = g.attributes.position; const col = new Float32Array(a.count * 3); const k = new THREE.Color();
  for (let i = 0; i < a.count; i++) {
    const v = c.getPoint(a.getY(i) + 0.5); const an = Math.atan2(a.getX(i), a.getZ(i));
    const esc = 1 + 0.035 * Math.max(0, Math.sin(v.y * 150 + Math.cos(an * 16) * 1.5)) * (v.y < 0.3 ? 1 : 0.35);
    a.setXYZ(i, Math.sin(an) * v.x * esc, v.y, v.z + Math.cos(an) * v.x * 1.02 * esc);
    k.set(ROJO).multiplyScalar(0.8 + 0.3 * rnd(i) + 0.12 * Math.sin(v.y * 150));
    // piel blanca de la cara, a los lados del pico, con rayitas de plumas rojas
    const piel = 1 - suave(Math.hypot((Math.abs(an) - 0.95) / 0.62, (v.y - 0.335) / 0.052), 0.82, 1.0);
    if (piel > 0) k.lerp(new THREE.Color(Math.sin(v.y * 330 + an * 5) > 0.86 && Math.abs(an) > 0.9 ? '#c8483c' : '#e9dccd'), piel);
    col.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
/** ala: se arma extendida hacia +x; plegada se cierra sobre el lomo */
const alaG = (abierta: boolean) => plumasDe(46, (i) => {
  const cap = i < 14 ? 0 : i < 30 ? 1 : 2; const j = cap === 0 ? i / 13 : cap === 1 ? (i - 14) / 15 : (i - 30) / 15;
  const l = cap === 0 ? 0.3 + 0.2 * j : cap === 1 ? 0.2 + 0.06 * j : 0.12; const c = cap === 0 ? AZUL : cap === 1 ? (j > 0.8 ? '#2f8f4a' : AMAR) : ROJO;
  const m = abierta ? V(0.03 + j * 0.5, 0.05 + 0.05 * Math.sin(j * Math.PI), 0.012 * (cap + 1)) : V(0.012 * (cap + 1) + 0.01, 0.12 - j * 0.1 - (2 - cap) * 0.035, -0.055 + j * 0.08);
  const giro = abierta ? j * (cap === 0 ? 1.25 : 1.0) : -0.05 + j * 0.1;
  return { l: abierta ? l : l * 0.95, w: cap === 2 ? 0.085 : 0.07, c, m: new THREE.Matrix4().compose(m, new THREE.Quaternion().setFromEuler(abierta ? new THREE.Euler(0, 0, giro) : new THREE.Euler(0.12, Math.PI / 2, giro, 'YXZ')), V(1, 1, 1)) };
});
/** jaula de varas para cargar una guacamaya */
export const JaulaVaras: React.FC<{ p: P3; e?: number }> = ({ p, e = 1 }) => <Malla p={p} s={e} m={madera('#b98d55')} g={una('jvaras', () => junta([new THREE.CylinderGeometry(0.27, 0.27, 0.035, 36), ...[0.3, 0.62].map((y) => new THREE.TorusGeometry(0.262, 0.0105, 8, 48).rotateX(Math.PI / 2).translate(0, y, 0)), ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU; const f = (r: number, y: number) => V(Math.cos(a) * r, y, Math.sin(a) * r); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([f(0.262, 0), f(0.262, 0.35), f(0.262, 0.66), f(0.17, 0.84), f(0.02, 0.92)]), 20, 0.0075, 8); }), new THREE.TorusGeometry(0.045, 0.012, 8, 20).translate(0, 0.96, 0)]))} />;
/** posada (vuela=false) mira a +z y la percha queda en y=0; volando avanza hacia +z */
export const Guacamaya: React.FC<{ p: P3; giro?: number; e?: number; t: number; vuela?: boolean; s?: number }> = ({ p, giro = 0, e = 1, t, vuela = false, s = 0 }) => {
  const cola = una('colaG', () => plumasDe(11, (i) => { const q = i - 5; const l = 0.62 - Math.abs(q) * 0.055; return { l, w: 0.055, c: Math.abs(q) > 3 ? AZUL : ROJO, m: new THREE.Matrix4().compose(V(q * 0.012, -0.28, -0.03 - Math.abs(q) * 0.004), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, q * 0.022)), V(1, 1, 1)) }; }));
  const f = Math.sin(t * TAU * 2.1 + s) ;
  const cabeceo = vuela ? 0 : Math.sin(t * 1.3 + s * 2) * 0.05;
  return (
    <group position={vuela ? [p[0], p[1] - f * 0.06 * e, p[2]] : p} rotation={[0, giro, 0]} scale={e}>
      <group position={vuela ? [0, 0, 0] : [0, 0.33, 0]} rotation={vuela ? [1.35, 0, 0] : [-0.2 + cabeceo * 0.4, 0, cabeceo]}>
        <mesh geometry={una('cuerpoG', cuerpoG)} material={pluMat()} castShadow receiveShadow />
        <mesh geometry={cola} material={pluMat()} castShadow />
        <group rotation={vuela ? [-1.0, 0, 0] : [0, 0, 0]} position={vuela ? [0, 0.07, 0.24] : [0, 0, 0]}>
          {vuela && <mesh geometry={una('cabG', () => { const g = new THREE.SphereGeometry(0.094, 30, 22).translate(0, 0.33, 0.045); const n = g.attributes.position.count; const c = new THREE.Color(ROJO); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => { const q = g.attributes.position; const an = Math.abs(Math.atan2(q.getX(i), q.getZ(i) - 0.045)); return Math.hypot((an - 0.95) / 0.62, (q.getY(i) - 0.335) / 0.052) < 0.95 ? new THREE.Color('#e9dccd').toArray() : c.toArray(); }).flat(), 3)); return g; })} material={pluMat()} />}
          {[-1, 1].map((l) => (
            <group key={l}>
              <mesh material={liso('#ead27a', 0.3)} position={[l * 0.0815, 0.35, 0.093]} rotation={[0, l * 1.02, 0]} scale={[0.0125, 0.0125, 0.006]}><sphereGeometry args={[1, 18, 14]} /></mesh>
              <mesh material={liso('#0b0908', 0.1)} position={[l * 0.0855, 0.35, 0.0955]} rotation={[0, l * 1.02, 0]} scale={[0.0072, 0.0072, 0.005]}><sphereGeometry args={[1, 14, 10]} /></mesh>
            </group>
          ))}
          <Malla m={liso('#efe2c4', 0.35)} g={una('picoG', () => { const c = new THREE.QuadraticBezierCurve3(V(0, 0.36, 0.115), V(0, 0.365, 0.235), V(0, 0.262, 0.212)); const g = new THREE.TubeGeometry(c, 26, 0.04, 20, false); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = Math.floor(i / 21) / 26; const q = c.getPoint(k); const r = 1 - k ** 1.6 * 0.95; a.setXYZ(i, a.getX(i) * r * 0.85, q.y + (a.getY(i) - q.y) * r, q.z + (a.getZ(i) - q.z) * r); } g.computeVertexNormals(); return g; })} />
          <mesh material={liso('#1b1714', 0.4)} position={[0, 0.292, 0.142]} scale={[0.026, 0.028, 0.036]} castShadow><sphereGeometry args={[1, 18, 14]} /></mesh>
        </group>
        {[-1, 1].map((l) => (vuela
          ? <group key={l} position={[l * 0.08, 0.05, -0.05]} rotation={[0, l * (0.1 - f * 0.62), 0]}><mesh geometry={una('alaA', () => alaG(true))} material={pluMat()} scale={[l * 1.25, 1.25, 1]} castShadow /></group>
          : <mesh key={l} geometry={una('alaC', () => alaG(false))} material={pluMat()} position={[l * 0.1, 0.05, 0.0]} scale={[l, 1, 1]} castShadow />))}
      </group>
      {!vuela && <Malla m={liso('#3a332e', 0.8)} g={una('patasG', () => junta([-1, 1].flatMap((l) => [new THREE.CapsuleGeometry(0.016, 0.06, 4, 10).translate(l * 0.05, 0.05, 0.03), ...[-0.02, 0.01].map((x) => new THREE.TorusGeometry(0.024, 0.009, 8, 16, 4).rotateY(Math.PI / 2).translate(l * 0.05 + x, 0, 0.03))])))} />}
    </group>
  );
};

// ---------- adobe de Paquimé ----------
export const adobe = (color = '#c99a6c') => {
  const k = 'adobeP';
  const map = tex(k, 1024, 1024, (g) => {
    g.fillStyle = '#d3cbbf'; g.fillRect(0, 0, 1024, 1024);
    const cada = (n: number, f: (i: number, x: number, y: number) => void) => { for (let i = 0; i < n; i++) f(i, rnd(i * 7 + n) * 1024, rnd(i * 11 + n) * 1024); };
    g.filter = 'blur(22px)'; cada(90, (i, x, y) => { g.fillStyle = rnd(i) > 0.5 ? 'rgba(255,248,232,.22)' : 'rgba(96,74,56,.2)'; g.beginPath(); g.ellipse(x, y, 40 + rnd(i * 3) * 110, 20 + rnd(i * 5) * 50, rnd(i * 9) * 0.6, 0, TAU); g.fill(); }); g.filter = 'none';
    cada(26000, (i, x, y) => { const v = rnd(i) > 0.5 ? 255 : 60; g.fillStyle = `rgba(${v},${v - 10},${v - 24},${rnd(i * 3) * 0.2})`; const r = 0.6 + rnd(i * 5) ** 6 * 5; g.fillRect(x, y, r, r * 0.8); });
    g.lineCap = 'round'; cada(1500, (i, x, y) => { const [l, q] = [5 + rnd(i * 3) * 17, rnd(i * 5) * TAU]; g.strokeStyle = rnd(i) > 0.45 ? `rgba(255,236,176,${0.2 + rnd(i * 9) * 0.4})` : `rgba(84,58,34,${0.15 + rnd(i * 9) * 0.3})`; g.lineWidth = 0.8 + rnd(i * 13) * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); g.stroke(); }); // paja
    cada(34, (i, x0, y0) => { let [x, y, q] = [x0, y0, rnd(i * 3) * TAU]; g.strokeStyle = 'rgba(58,38,24,.5)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { q += (rnd(i * 31 + j) - 0.5) * 1.3; x += Math.cos(q) * 13; y += Math.sin(q) * 13; g.lineTo(x, y); } g.stroke(); }); // grietas
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return (mAdo[color] ??= new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.4, color, roughness: 1, envMapIntensity: 0.25 }));
};
const mAdo: Record<string, THREE.MeshStandardMaterial> = {};
/** muro con puertas en T: `ts` = [x, base y]; el frente mira a +z */
export const Muro: React.FC<{ p: P3; giro?: number; w: number; h: number; ts?: [number, number][]; d?: number; color?: string; ventanas?: [number, number][] }> = ({ p, giro = 0, w, h, ts = [], d = 0.6, color, ventanas = [] }) => (
  <Malla p={p} r={[0, giro, 0]} m={adobe(color)} g={una(`muroT${w}|${h}|${d}|${ts.join()}|${ventanas.join()}`, () => {
    const S = new THREE.Shape();
    S.moveTo(-w / 2, 0);
    // las puertas que llegan al piso se recortan del contorno; las altas y las ventanas son huecos
    const T = (x: number, y: number) => [[x - 0.34, y], [x - 0.34, y + 0.85], [x - 0.66, y + 0.85], [x - 0.66, y + 1.8], [x + 0.66, y + 1.8], [x + 0.66, y + 0.85], [x + 0.34, y + 0.85], [x + 0.34, y]];
    for (const [x, y] of [...ts].sort((a, b) => a[0] - b[0])) if (y === 0) for (const [a, b] of T(x, 0)) S.lineTo(a, b);
    S.lineTo(w / 2, 0);
    const n = Math.round(w * 2.5);
    for (let i = 0; i <= n; i++) S.lineTo(w / 2 - (i / n) * w, h + (rnd(i * 3 + w * 7) - 0.5) * 0.09);
    S.closePath();
    const hueco = (q: number[][]) => { const H = new THREE.Path(); q.forEach(([a, b], i) => (i ? H.lineTo(a, b) : H.moveTo(a, b))); H.closePath(); S.holes.push(H); };
    for (const [x, y] of ts) if (y > 0) hueco(T(x, y));
    for (const [x, y] of ventanas) hueco([[x - 0.2, y], [x + 0.2, y], [x + 0.2, y + 0.4], [x - 0.2, y + 0.4]]);
    return grano(new THREE.ExtrudeGeometry(S, { depth: d - 0.08, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }).translate(0, 0, -d / 2 + 0.04), 0.35);
  })} />
);
/** jaula de adobe con boca redonda y tapón de piedra */
export const Jaula: React.FC<{ p: P3; giro?: number; e?: number; children?: React.ReactNode }> = ({ p, giro = 0, e = 1, children }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <Malla m={adobe('#d2a577')} g={una('jaulaA', () => { const S = new THREE.Shape(); S.moveTo(-0.62, 0); S.lineTo(0.62, 0); S.lineTo(0.6, 1.08); S.lineTo(-0.6, 1.08); S.closePath(); const H = new THREE.Path(); H.absarc(0, 0.56, 0.36, 0, TAU, true); S.holes.push(H); const f = grano(new THREE.ExtrudeGeometry(S, { depth: 0.12, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 40 }).translate(0, 0, 0.5), 0.5); return junta([f, ...[-1, 1].map((s) => grano(caja(0.14, 1.1, 1.2, s * 0.58, 0.55, 0), 0.5)), grano(caja(1.3, 0.12, 1.3, 0, 1.12, 0), 0.5), grano(caja(1.2, 1.1, 0.1, 0, 0.55, -0.58), 0.5)]); })} />
    <Malla m={adobe('#e0b98c')} g={una('aroJ', () => grano(new THREE.TorusGeometry(0.39, 0.06, 14, 50).translate(0, 0.56, 0.66), 0.5))} />
    {children}
  </group>
);
/** cacto columnar con brazos y costillas */
export const Cacto: React.FC<{ p: P3; e?: number; s?: number }> = ({ p, e = 1, s = 0 }) => (
  <Malla p={p} s={e} r={[0, s * 2, 0]} m={liso('#4c7043', 0.85)} g={una(`cacto${s % 3}`, () => {
    const tubo = (c: THREE.Curve<THREE.Vector3>, r: number) => { const g = new THREE.TubeGeometry(c, 60, r, 60, false); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const k = Math.floor(i / 61) / 60; const j = (i % 61) / 60; const q = c.getPointAt(k); const f = (1 + 0.13 * Math.cos(j * TAU * 11)) * Math.sqrt(Math.max(0.0001, 1 - Math.max(0, (k - 0.9) / 0.1) ** 2)); a.setXYZ(i, q.x + (a.getX(i) - q.x) * f, q.y + (a.getY(i) - q.y) * f, q.z + (a.getZ(i) - q.z) * f); } g.computeVertexNormals(); return g; };
    return junta([tubo(new THREE.LineCurve3(V(0, -0.1, 0), V(0, 3.6 + (s % 3) * 0.5, 0)), 0.21), ...[-1, 1].slice(0, 1 + (s % 3 ? 1 : 0)).map((l) => tubo(new THREE.CatmullRomCurve3([V(0, 1.2 + l * 0.3, 0), V(l * 0.55, 1.25 + l * 0.3, 0), V(l * 0.72, 1.7 + l * 0.3, 0), V(l * 0.74, 2.7 + l * 0.35, 0)]), 0.13))]);
  })} />
);
/** rollos de tronco para mover piedra, tendidos a lo ancho (eje x) */
export const Troncos: React.FC<{ p: P3; n?: number; w?: number; paso?: number; giro?: number; r?: number }> = ({ p, n = 7, w = 3.4, paso = 0.62, giro = 0, r = 0.17 }) => <group position={p}>{Array.from({ length: n }, (_, i) => <Malla key={i} m={madera('#b08a5e')} g={una(`rollo${w}${r}`, () => new THREE.CylinderGeometry(r, r, w, 22).rotateZ(Math.PI / 2))} p={[(rnd(i) - 0.5) * 0.16, r, -i * paso]} r={[giro + i, 0, 0]} />)}</group>;
export const Soga: React.FC<{ a: P3; b: P3; cae?: number; r?: number }> = ({ a, b, cae = 0.12, r = 0.016 }) => {
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(...a), V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - cae * 2, (a[2] + b[2]) / 2), V(...b)), 26, r, 8), [a.join(), b.join(), cae, r]);
  return <Malla g={g} m={liso('#b99a66', 1)} />;
};
/** robot chico con orugas, cámara y luces */
/** boca de un hoyo visto desde un lado: orilla irregular, pared de tierra al fondo y negro hacia abajo */
export const BocaHoyo: React.FC<{ p: P3; e: number }> = ({ p, e }) => (
  <mesh position={p} scale={[e, 1, e]} geometry={una('bocaHoyo', () => {
    const [R, N] = [30, 120];
    const [q, c, ix] = [[] as number[], [] as number[], [] as number[]];
    for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
      const a = (j / N) * TAU; const borde = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.045 * Math.sin(a * 7) + 0.025 * Math.sin(a * 13 + 2);
      const [x, z] = [Math.cos(a) * borde * (i / R), Math.sin(a) * borde * (i / R)];
      const h = Math.hypot(x, z - 0.42); const capa = 0.85 + 0.15 * Math.sin(h * 34 + Math.sin(a * 9) * 1.4) + 0.12 * Math.sin(a * 41 + h * 5);
      const l = suave(h, 0.5, 1.42) ** 1.5 * capa;
      q.push(x, 0, z); c.push(0.34 * l + 0.003, 0.2 * l + 0.002, 0.11 * l + 0.001);
      if (i < R && j < N) { const k = i * (N + 1) + j; ix.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
  })}><meshBasicMaterial vertexColors side={THREE.DoubleSide} /></mesh>
);
export const Robot: React.FC<{ p: P3; giro?: number; t: number; e?: number }> = ({ p, giro = 0, t, e = 1 }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <Malla m={liso('#d9a417', 0.38, 0.35)} g={una('robA2', () => suma([redonda(0.32, 0.11, 0.52, 0, 0.14, 0, 0.05), redonda(0.22, 0.07, 0.24, 0, 0.25, -0.1, 0.05), ...[-1, 1].map((s) => redonda(0.13, 0.02, 0.5, s * 0.225, 0.232, 0, 0.03))]))} />
    <Malla m={liso('#1b1c1e', 0.8)} g={una('robB2', () => {
      const S = new THREE.Shape(); S.absarc(0.21, 0, 0.1, -Math.PI / 2, Math.PI / 2, false); S.absarc(-0.21, 0, 0.1, Math.PI / 2, 1.5 * Math.PI, false);
      const H = new THREE.Path(); H.absarc(0.21, 0, 0.082, -Math.PI / 2, Math.PI / 2, false); H.absarc(-0.21, 0, 0.082, Math.PI / 2, 1.5 * Math.PI, false); S.holes.push(H);
      const L = 2 * 0.42 + TAU * 0.1; const n = 38;
      return suma([-1, 1].flatMap((s) => [
        new THREE.ExtrudeGeometry(S, { depth: 0.1, bevelEnabled: false, curveSegments: 24 }).rotateY(-Math.PI / 2).translate(s * 0.225 + 0.05, 0.11, 0),
        ...Array.from({ length: n }, (_, i) => { let d = (i / n) * L; const c = caja(0.108, 0.014, 0.018, 0, 0, 0); const [r, a] = [0.105, Math.PI * 0.1];
          if (d < 0.42) c.translate(0, r, -0.21 + d); else if ((d -= 0.42) < a) c.translate(0, r, 0).rotateX(d / 0.1).translate(0, 0, 0.21); else if ((d -= a) < 0.42) c.translate(0, -r, 0.21 - d); else { d -= 0.42; c.translate(0, -r, 0).rotateX(d / 0.1).translate(0, 0, -0.21); }
          return c.translate(s * 0.225, 0.11, 0); }),
      ]));
    })} />
    <Malla m={liso('#8b8f94', 0.4, 0.6)} g={una('robR', () => suma([-1, 1].flatMap((s) => [-0.21, -0.07, 0.07, 0.21].flatMap((z, i) => { const r = i % 3 ? 0.055 : 0.078; return [new THREE.CylinderGeometry(r, r, 0.09, 28).rotateZ(Math.PI / 2).translate(s * 0.225, i % 3 ? 0.085 : 0.11, z), new THREE.CylinderGeometry(0.02, 0.02, 0.112, 14).rotateZ(Math.PI / 2).translate(s * 0.225, i % 3 ? 0.085 : 0.11, z)]; }))))} />
    <Malla m={liso('#26282b', 0.5, 0.3)} g={una('robD', () => suma([
      ...[-0.05, 0, 0.05].map((x) => redonda(0.018, 0.004, 0.16, x, 0.342, -0.1, 0.008)),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.07, 0.31, -0.02), V(0.1, 0.4, 0.03), V(0.06, 0.45, 0.09), V(0.015, 0.43, 0.12)]), 24, 0.007, 10),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.27, -0.21), V(0.02, 0.24, -0.32), V(0.06, 0.06, -0.42), V(0.1, 0.02, -0.7), V(-0.1, 0.02, -1.2), V(0.1, 0.02, -2)]), 60, 0.01, 10),
      ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.034, 0.03, 0.05, 24).rotateX(Math.PI / 2).translate(s * 0.1, 0.2, 0.27)),
    ]))} />
    {[-1, 1].map((s) => <mesh key={s} position={[s * 0.1, 0.2, 0.297]}><circleGeometry args={[0.026, 24]} /><meshBasicMaterial color={[4, 3.7, 3]} toneMapped={false} /></mesh>)}
    <group position={[0, 0.33, 0.12]} rotation={[0, Math.sin(t * 1.4) * 0.45, 0]}>
      <Malla m={liso('#5b6066', 0.35, 0.7)} g={una('robC2', () => suma([new THREE.CylinderGeometry(0.014, 0.018, 0.2, 16).translate(0, 0.03, 0), new THREE.CylinderGeometry(0.03, 0.035, 0.03, 20).translate(0, -0.05, 0), redonda(0.18, 0.085, 0.1, 0, 0.13, 0.01, 0.035), ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.036, 0.034, 0.05, 28).rotateX(Math.PI / 2).translate(s * 0.045, 0.175, 0.07))]))} />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.045, 0.175, 0.096]}><mesh><circleGeometry args={[0.029, 28]} /><meshPhysicalMaterial color="#0b1a2c" roughness={0.05} clearcoat={1} metalness={0.4} /></mesh><mesh position={[-0.009, 0.01, 0.002]}><circleGeometry args={[0.007, 16]} /><meshBasicMaterial color={[2, 2.2, 2.6]} toneMapped={false} /></mesh></group>)}
      <mesh position={[0.075, 0.225, 0.02]}><sphereGeometry args={[0.009, 14, 10]} /><meshBasicMaterial color={Math.sin(t * 6) > 0 ? [4, 0.3, 0.2] : [0.5, 0.04, 0.03]} toneMapped={false} /></mesh>
    </group>
  </group>
);
