import React from 'react';
import * as THREE from 'three';
import { follaje, gira, hoja } from './Frutas3D';
import { caja, Halo, junta, luzMat, Malla, TAU, V } from './Leyendas';
import { liso, madera, tex, una } from './MundoMaya';
import { AUREO, rnd } from './Naturaleza';
import { Humo } from './Piratas';

// Modelos de "Chiapas nunca contado": vapor, tren, marimba, ámbar, cafetal, mapa. En metros
export type P3 = [number, number, number];
type Q = { p?: P3; r?: P3; e?: number };
const cil = (a: number, b: number, h: number, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
const curva = (l: P3[]) => new THREE.CatmullRomCurve3(l.map((q) => V(...q)));
/** tubo con grueso variable: cuerpos de animal, tallos */
const cuerpo = (l: P3[], r: (u: number) => number, n = 40, m = 16, alto = 1) => {
  const c = curva(l);
  const g = new THREE.TubeGeometry(c, n, 1, m);
  const a = g.attributes.position;
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n); const k = r(i / n); for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; a.setXYZ(q, o.x + (a.getX(q) - o.x) * k, o.y + (a.getY(q) - o.y) * k * alto, o.z + (a.getZ(q) - o.z) * k); } }
  g.computeVertexNormals();
  return g;
};
const laton = () => liso('#c99a3c', 0.3, 0.95);
const fierro = () => liso('#23221f', 0.5, 0.55);

// ---------- barco de vapor de 1897 ----------
export const Vapor: React.FC<Q & { t: number; giro?: number; fase?: number }> = ({ p = [0, 0, 0], t, giro = 0, e = 1, fase = 0 }) => (
  <group position={[p[0], p[1] + 0.35 * Math.sin(t * 0.7 + fase), p[2]]} rotation={[0.02 * Math.sin(t * 0.6 + fase), giro, 0.028 * Math.sin(t * 0.8 + fase)]} scale={e}>
    <Malla m={liso('#1f2226', 0.55, 0.2)} g={una('vapC', () => { const g = new THREE.BoxGeometry(46, 7, 7, 60, 10, 10); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)]; const u = x / 23; const b = (y + 3.5) / 7; const w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 2.6 : 4.5)), 0.7) * (0.45 + 0.55 * Math.pow(Math.max(0, b), 0.45)); a.setXYZ(i, x + (u > 0 ? b * u * u * 2.6 : -b * u * u * 1.6), y + 0.9 + b * u * u * 1.5, z * Math.max(0.02, w)); } g.computeVertexNormals(); return g; })} />
    <Malla m={liso('#a5281f', 0.7)} g={una('vapF', () => { const g = new THREE.BoxGeometry(45.4, 2, 7.04, 60, 3, 6); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)]; const u = x / 22.7; const b = (y + 1) / 7; const w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), u > 0 ? 2.6 : 4.5)), 0.7) * (0.45 + 0.55 * Math.pow(Math.max(0, b), 0.45)); a.setXYZ(i, x, y - 1.55, z * Math.max(0.02, w)); } g.computeVertexNormals(); return g; })} />
    <Malla m={liso('#efe8d8', 0.7)} g={una('vapS', () => junta([caja(20, 2.3, 4.6, -1, 5.4, 0), caja(13, 2.1, 3.9, -0.5, 7.5, 0), caja(4, 2.0, 4.6, 6.5, 8.6, 0), caja(47, 0.16, 0.12, 0.2, 5.5, 0)]))} />
    <Malla m={liso('#22303a', 0.2, 0.4)} g={una('vapV', () => junta([-1, 1].flatMap((s) => [...Array.from({ length: 15 }, (_, i) => caja(0.55, 0.7, 0.06, -9.6 + i * 1.25, 5.6, s * 2.31)), ...Array.from({ length: 9 }, (_, i) => caja(0.6, 0.7, 0.06, -5.8 + i * 1.3, 7.7, s * 1.96)), ...Array.from({ length: 4 }, (_, i) => caja(0.7, 0.8, 0.06, 5 + i * 0.95, 8.9, s * 2.31))])))} />
    <Malla m={madera('#a37a50')} g={una('vapT', () => junta([caja(21, 0.14, 5.2, -1, 6.6, 0), caja(14, 0.14, 4.5, -0.5, 8.6, 0), caja(4.6, 0.14, 5, 6.5, 9.65, 0), ...[-15, 14].map((x) => cil(0.16, 0.26, 17, 16).translate(x, 12, 0)), ...[-15, 14].map((x) => cil(0.09, 0.12, 6, 12).rotateX(Math.PI / 2).translate(x, 17, 0))]))} />
    <Malla m={liso('#b3372a', 0.6, 0.1)} g={una('vapH', () => cil(1.1, 1.2, 7.4, 36).rotateZ(0.09).translate(-1.4, 12, 0))} /><Malla m={fierro()} g={una('vapHn', () => cil(1.13, 1.12, 1.5, 36).rotateZ(0.09).translate(-1.75, 15.5, 0))} />
    <Malla m={liso('#5e5142', 0.9)} g={una('vapJ', () => junta([[-15, 20, -24, 4.6], [-15, 20, -6, 8.6], [14, 20, 25, 6.2], [14, 20, 7.5, 9.6], [-15, 20, 14, 20]].flatMap(([a, b, c, d]) => [-0.8, 0.8].map((s) => new THREE.TubeGeometry(new THREE.LineCurve3(V(a, b, 0), V(c, d, a === -15 && c === 14 ? 0 : s * 2)), 2, 0.035, 5)))))} />
    <Humo p={[-2, 16.5, 0]} t={t} n={20} e={5} alto={13} o={0.5} color="#3f3a38" viento={-20} />
  </group>
);

// ---------- tren ----------
const rueda = (R: number, n: number, k: string) => una(`rueda${k}`, () => junta([new THREE.TorusGeometry(R, R * 0.085, 14, 50).scale(1, 1, 1.5), new THREE.TorusGeometry(R * 0.93, R * 0.05, 10, 50).translate(0, 0, -0.05), cil(R * 0.16, R * 0.16, 0.16, 20).rotateX(Math.PI / 2), ...Array.from({ length: n }, (_, i) => caja(R * 1.86, R * 0.07, 0.05).rotateZ((i * Math.PI) / n))]));
export const Via: React.FC<{ z?: number; largo?: number; rota?: boolean; y?: number }> = ({ z = 0, largo = 60, rota = false, y = 0 }) => {
  const n = Math.round(largo / 0.7);
  return (
    <group position={[0, y, z]}>
      <Malla m={liso('#5e564c', 1)} g={una(`balasto${largo}`, () => { const g = new THREE.BoxGeometry(largo, 0.2, 3.6, largo * 4, 1, 14); const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setXYZ(i, a.getX(i), 0.02 + 0.07 * rnd(i) - Math.max(0, Math.abs(a.getZ(i)) - 1.4) * 0.3, a.getZ(i)); g.computeVertexNormals(); return g; })} />
      <Malla m={madera('#5c4636')} g={una(`durm${largo}${rota}`, () => junta(Array.from({ length: n }, (_, i) => caja(0.26, 0.15, 2.5).rotateY(rota ? (rnd(i) - 0.5) * 0.25 : 0).translate((i - n / 2) * 0.7, 0.13 + (rota ? rnd(i * 3) * 0.05 : 0), 0))))} />
      <Malla m={rota ? liso('#8a5638', 0.85, 0.3) : liso('#9a958e', 0.3, 0.9)} g={una(`riel${largo}${rota}`, () => junta([-0.72, 0.72].flatMap((s) => [caja(largo, 0.05, 0.08, 0, 0.36, s), caja(largo, 0.11, 0.025, 0, 0.29, s), caja(largo, 0.03, 0.14, 0, 0.22, s)])))} />
    </group>
  );
};
export const Locomotora: React.FC<Q & { t: number; giro?: number; v?: number }> = ({ p = [0, 0, 0], giro = 0, e = 1, t, v = 4 }) => {
  const a = -(t * v) / 0.74;
  return (
    <group position={p} rotation={[0, giro, 0]} scale={e}>
      <group position={[0, 0.38, 0]}>
        <Malla m={liso('#1d2b26', 0.38, 0.45)} g={una('locC', () => junta([cil(0.72, 0.72, 4.4, 48).rotateZ(Math.PI / 2).translate(0.9, 2.05, 0), caja(1.9, 1.5, 2.2, -2.2, 2.35, 0), caja(0.14, 1.0, 0.14, -1.35, 3.4, 1.0), caja(0.14, 1.0, 0.14, -1.35, 3.4, -1.0), caja(0.14, 1.0, 0.14, -3.05, 3.4, 1.0), caja(0.14, 1.0, 0.14, -3.05, 3.4, -1.0), caja(7.6, 0.24, 1.5, 0.4, 1.12, 0)]))} />
        <Malla m={fierro()} g={una('locN', () => junta([cil(0.77, 0.77, 1.0, 48).rotateZ(Math.PI / 2).translate(3.55, 2.05, 0), cil(0.2, 0.24, 0.9, 24).translate(3.5, 3.1, 0), cil(0.42, 0.2, 0.5, 28).translate(3.5, 3.72, 0), cil(0.42, 0.42, 0.07, 28).translate(3.5, 3.98, 0), new THREE.SphereGeometry(0.6, 30, 16, 0, TAU, 0, Math.PI / 2).scale(1, 0.28, 1).rotateZ(-Math.PI / 2).translate(4.05, 2.05, 0), ...[-1, 1].map((s) => cil(0.27, 0.27, 1.0, 26).rotateZ(Math.PI / 2).translate(3.4, 1.12, s * 0.95)), new THREE.CylinderGeometry(1.35, 1.35, 2.3, 40, 1, false, -0.95, 1.9).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(-2.2, 2.75, 0)]))} />
        <Malla m={laton()} g={una('locL', () => junta([...[-0.9, 0.25, 1.4, 2.6, 3.06].map((x) => cil(0.735, 0.735, 0.07, 48).rotateZ(Math.PI / 2).translate(x, 2.05, 0)), cil(0.3, 0.33, 0.5, 26).translate(0.5, 2.95, 0), new THREE.SphereGeometry(0.3, 24, 12, 0, TAU, 0, Math.PI / 2).translate(0.5, 3.2, 0), cil(0.24, 0.27, 0.4, 24).translate(2.1, 2.9, 0), new THREE.SphereGeometry(0.24, 24, 12, 0, TAU, 0, Math.PI / 2).translate(2.1, 3.1, 0), cil(0.1, 0.17, 0.22, 20).translate(1.35, 3.05, 0), cil(0.28, 0.28, 0.06, 26).rotateZ(Math.PI / 2).translate(4.24, 2.05, 0), new THREE.TorusGeometry(0.27, 0.05, 10, 30).rotateY(Math.PI / 2).translate(4.42, 3.05, 0)]))} />
        <Malla m={liso('#a92f22', 0.5, 0.2)} g={una('locR', () => junta([caja(0.25, 0.42, 2.3, 4.25, 1.05, 0), ...Array.from({ length: 9 }, (_, i) => { const s = (i - 4) / 4; return new THREE.TubeGeometry(new THREE.LineCurve3(V(4.35, 1.0, s * 1.05), V(5.35 - Math.abs(s) * 0.8, 0.15, s * 1.05)), 2, 0.045, 8); }), new THREE.TubeGeometry(curva([[4.5, 0.12, -1.05], [5.38, 0.12, 0], [4.5, 0.12, 1.05]]), 20, 0.05, 8), ...[-1, 1].map((s) => caja(5.2, 0.08, 0.4, 0.6, 1.62, s * 1.0))]))} />
        <Malla m={fierro()} g={una('locF', () => cil(0.27, 0.23, 0.34, 26).rotateZ(Math.PI / 2).translate(4.25, 3.05, 0))} />
        <Malla m={luzMat('#fff0c4', 1.5)} g={una('locFl', () => cil(0.21, 0.21, 0.03, 26).rotateZ(Math.PI / 2).translate(4.44, 3.05, 0))} sombra={false} /><Halo p={[4.7, 3.05, 0]} e={2.4} color="#ffe2a0" o={0.5} />
        {[-1, 1].map((s) => (
          <group key={s}>
            {[-1.25, 0.35, 1.95].map((x) => <Malla key={x} m={liso('#a92f22', 0.5, 0.2)} g={rueda(0.68, 7, 'g')} p={[x, 0.7, s * 0.78]} r={[0, 0, a]} />)}
            {[3.0, 3.95].map((x) => <Malla key={x} m={liso('#a92f22', 0.5, 0.2)} g={rueda(0.36, 5, 'c')} p={[x, 0.38, s * 0.76]} r={[0, 0, a * 1.9]} />)}
            <Malla m={liso('#c4c2bc', 0.25, 0.95)} g={una('biela', () => junta([caja(3.4, 0.11, 0.06, 0.35, 0, 0), ...[-1.25, 0.35, 1.95].map((x) => cil(0.1, 0.1, 0.12, 16).rotateX(Math.PI / 2).translate(x, 0, 0))]))} p={[Math.cos(a) * 0.3, 0.7 + Math.sin(a) * 0.3, s * 0.95]} />
            <Malla m={liso('#c4c2bc', 0.25, 0.95)} g={una('embolo', () => caja(1.6, 0.07, 0.05, 2.15, 0, 0))} p={[Math.cos(a) * 0.3, 0.92, s * 1.0]} />
          </group>
        ))}
        <mesh position={[-2.2, 3.28, 1.09]}><planeGeometry args={[1.4, 0.01]} /><meshBasicMaterial color="#000" /></mesh>
        <mesh position={[-2.2, 2.4, 1.112]}><planeGeometry args={[1.5, 0.5]} /><meshStandardMaterial transparent roughness={0.6} map={tex('locNum', 512, 170, (g) => { g.clearRect(0, 0, 512, 170); g.fillStyle = '#e0b04a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 130px Georgia, serif'; g.fillText('1908', 256, 92); })} /></mesh>
        {/* ténder con carbón */}
        <Malla m={liso('#1d2b26', 0.42, 0.4)} g={una('tenC', () => junta([caja(3.3, 1.35, 2.1, -5.2, 1.9, 0), caja(3.6, 0.2, 2.2, -5.2, 1.13, 0)]))} />
        <Malla m={liso('#17151a', 0.75)} g={una('tenK', () => junta(Array.from({ length: 80 }, (_, i) => new THREE.DodecahedronGeometry(0.2 + rnd(i) * 0.12, 0).rotateX(i).translate(-5.2 + (rnd(i * 3) - 0.5) * 2.8, 2.6 + rnd(i * 5) * 0.35, (rnd(i * 7) - 0.5) * 1.7))))} />
        {[-1, 1].flatMap((s) => [-6.4, -5.5, -4.8, -3.95].map((x) => <Malla key={`${s}${x}`} m={fierro()} g={rueda(0.36, 5, 'c')} p={[x, 0.38, s * 0.76]} r={[0, 0, a * 1.9]} />))}
        <Humo p={[3.4, 4.1, 0]} t={t * 1.4} n={22} e={2.6} alto={7} o={0.55} color="#5a5450" viento={-10} />
        <Humo p={[3.5, 1.0, 1.4]} t={t * 1.6} n={9} e={1.1} alto={1.0} o={0.4} color="#f4f0ea" viento={-3} />
      </group>
    </group>
  );
};
export const Coche: React.FC<Q & { t: number; v?: number; carga?: React.ReactNode }> = ({ p = [0, 0, 0], e = 1, t, v = 4, carga }) => {
  const a = -(t * v * 1.9) / 0.74;
  return (
    <group position={p} scale={e}><group position={[0, 0.38, 0]}>
      {carga ? (
        <><Malla m={madera('#7a5236')} g={una('cocA', () => junta([caja(7.6, 0.2, 2.3, 0, 1.05, 0), ...[-1, 1].flatMap((s) => [caja(7.6, 0.7, 0.07, 0, 1.5, s * 1.13), ...Array.from({ length: 6 }, (_, i) => caja(0.1, 0.9, 0.1, -3.6 + i * 1.44, 1.5, s * 1.19))]), ...[-1, 1].map((s) => caja(0.07, 0.7, 2.3, s * 3.78, 1.5, 0))]))} />{carga}</>
      ) : (
        <><Malla m={liso('#7a2a22', 0.5, 0.1)} g={una('cocP', () => junta([caja(7.6, 0.95, 2.3, 0, 1.6, 0), caja(7.6, 0.3, 2.3, 0, 3.15, 0), ...[-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => caja(0.22, 1.0, 0.1, -3.68 + i * 0.92, 2.55, s * 1.1)))]))} />
          <Malla m={luzMat('#ffd592', 0.85)} g={una('cocV', () => caja(7.3, 0.95, 1.9, 0, 2.55, 0))} sombra={false} />
          <Malla m={liso('#2f2b28', 0.7)} g={una('cocT', () => new THREE.CylinderGeometry(1.75, 1.75, 8.1, 40, 1, false, -0.8, 1.6).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, 2.15, 0))} />
          <Malla m={laton()} g={una('cocL', () => junta([-1, 1].flatMap((s) => [caja(7.62, 0.05, 0.03, 0, 2.1, s * 1.16), caja(7.62, 0.04, 0.03, 0, 1.3, s * 1.16)])))} /></>
      )}
      {[-1, 1].flatMap((s) => [-3.1, -2.2, 2.2, 3.1].map((x) => <Malla key={`${s}${x}`} m={fierro()} g={rueda(0.36, 5, 'c')} p={[x, 0.38, s * 0.76]} r={[0, 0, a]} />))}
    </group></group>
  );
};
/** puente de fierro sobre pilotes; roto: sin el tramo de en medio */
export const Puente: React.FC<Q & { roto?: boolean; oxido?: boolean; largo?: number }> = ({ p = [0, 0, 0], r, roto = false, oxido = roto, largo = 30 }) => (
  <group position={p} rotation={r}>
    <Malla m={liso(oxido ? '#7a5140' : '#5b5f60', 0.65, 0.5)} g={una(`pte${roto}${largo}`, () => { const g: THREE.BufferGeometry[] = []; const n = Math.round(largo / 2.5); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.5; if (roto && Math.abs(x) < 0.4) continue; const cae = roto && Math.abs(x) < 2 ? 1 : 0; const pieza = (q: THREE.BufferGeometry) => { if (cae) q.translate(x < 0 ? 1.25 : -1.25, 0, 0).rotateZ(x < 0 ? -0.42 : 0.42).translate(x < 0 ? -1.25 : 1.25, -0.35, 0); g.push(q.translate(x, 0, 0)); }; for (const s of [-1.3, 1.3]) { pieza(caja(2.55, 0.18, 0.16, 0, 0, s)); pieza(caja(2.55, 0.16, 0.16, 0, 2.1, s)); pieza(caja(0.14, 2.1, 0.14, -1.25, 1.05, s)); pieza(caja(3.2, 0.1, 0.08).rotateZ(i % 2 ? 0.7 : -0.7).translate(0, 1.05, s)); } pieza(caja(0.16, 0.16, 2.6, 0, -0.1, 0)); for (const s of [-0.72, 0.72]) pieza(caja(2.5, 0.12, 0.09, 0, 0.3, s)); for (const q of [-0.9, -0.3, 0.3, 0.9]) pieza(caja(0.22, 0.14, 2.3, q, 0.16, 0)); } return junta(g); })} />
    <Malla m={madera('#5c4636')} g={una(`pteP${roto}${largo}`, () => junta(Array.from({ length: 7 }, (_, i) => (i - 3) * (largo / 7)).filter((x) => !roto || Math.abs(x) > 1.5).flatMap((x) => [-1.2, 0, 1.2].map((z) => cil(0.17, 0.2, 7, 14).rotateX(z * 0.07).translate(x, -3.6, z * 1.15)))))} />
  </group>
);

// ---------- marimba ----------
const NEGRAS = [1, 1, 0, 1, 1, 1, 0];
export const Marimba: React.FC<Q & { giro?: number; t: number; doble?: number; suena?: boolean }> = ({ p = [0, 0, 0], giro = 0, e = 1, t, doble = 1, suena = true }) => {
  const N = 26;
  const W = 2.3;
  const x = (i: number) => (i / (N - 1) - 0.5) * W;
  const L = (i: number) => 0.44 - 0.2 * (i / (N - 1));
  const paso = Math.floor(t * 6);
  const toca = (i: number, fila: number) => (suena && Math.floor(rnd(paso * 3 + fila * 7) * N) === i ? Math.exp(-((t * 6) % 1) * 3) : 0);
  return (
    <group position={p} rotation={[0, giro, 0]} scale={e}>
      <Malla m={liso('#5a2c17', 0.34, 0.05)} g={una('marB', () => junta([caja(W + 0.28, 0.1, 0.05, 0, 0.84, 0.34), caja(W + 0.28, 0.1, 0.05, 0, 0.88, -0.34), ...[-1, 1].map((s) => caja(0.06, 0.14, 0.74, s * (W / 2 + 0.13), 0.86, 0)), ...[-1, 1].flatMap((s) => [-0.3, 0.3].map((z) => cil(0.035, 0.022, 0.84, 16).translate(s * (W / 2 + 0.05), 0.42, z))), caja(W + 0.1, 0.04, 0.05, 0, 0.18, 0)]))} />
      <Malla m={liso('#e8cf9a', 0.5)} g={una('marT', () => junta(Array.from({ length: 30 }, (_, i) => cil(0.026, 0.026, 0.006, 4).rotateX(Math.PI / 2).translate((i / 29 - 0.5) * (W + 0.1), 0.84, 0.367))))} />
      <Malla m={madera('#c08a58')} g={una('marC', () => junta(Array.from({ length: N }, (_, i) => { const h = 0.56 - 0.38 * (i / (N - 1)); return cil(0.052, 0.018, h, 4).rotateY(Math.PI / 4).translate(x(i), 0.83 - h / 2, 0.14); })))} />
      {Array.from({ length: N }, (_, i) => { const k = toca(i, 0); return <Malla key={i} m={k > 0.35 ? liso('#d98a4a', 0.35) : liso(i % 2 ? '#8a4a26' : '#96532b', 0.35)} g={una(`tec${i}`, () => { const g = new THREE.BoxGeometry(0.074, 0.024, L(i), 4, 2, 14); const a = g.attributes.position; for (let q = 0; q < a.count; q++) if (a.getY(q) < 0) a.setY(q, a.getY(q) + 0.012 * Math.cos((a.getZ(q) / L(i)) * Math.PI)); g.computeVertexNormals(); return g; })} p={[x(i), 0.92 - 0.012 * k, 0.15]} />; })}
      {doble > 0.01 && Array.from({ length: N - 1 }, (_, i) => { const k = toca(i, 1); const d = Math.min(1, Math.max(0, doble * 1.6 - (i / N) * 0.6)); return NEGRAS[i % 7] && d > 0 ? <Malla key={i} m={k > 0.35 ? liso('#c06a3a', 0.35) : liso('#4a2413', 0.32)} g={una(`tecN${i}`, () => new THREE.BoxGeometry(0.066, 0.024, L(i) * 0.86))} p={[(x(i) + x(i + 1)) / 2, 0.965 + (1 - d) * 0.8 - 0.012 * k, -0.19]} /> : null; })}
    </group>
  );
};

// ---------- ámbar ----------
const ambarMat = (o: number, lado: THREE.Side) => new THREE.MeshPhysicalMaterial({ color: '#e07a10', emissive: '#7a2f02', emissiveIntensity: 0.5, transparent: true, opacity: o, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, side: lado, depthWrite: false, envMapIntensity: 1.3 });
let mA: THREE.MeshPhysicalMaterial[] | null = null;
const formaA = (s: number) => una(`amb${s}`, () => { const g = new THREE.IcosahedronGeometry(1, 24); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = V(a.getX(i), a.getY(i), a.getZ(i)); const k = 1 + 0.1 * Math.sin(v.x * 3 + s) + 0.08 * Math.sin(v.y * 4 + s * 2) * Math.cos(v.z * 3 + s) + 0.03 * Math.sin(v.x * 9 + v.z * 7 + s); a.setXYZ(i, v.x * k * 1.15, v.y * k * 0.86, v.z * k * 0.8); } g.computeVertexNormals(); return g; });
export const Ambar: React.FC<Q & { s?: number; children?: React.ReactNode; claro?: boolean }> = ({ p, r, e = 0.1, s = 1, children, claro = true }) => {
  mA ??= [ambarMat(0.62, THREE.BackSide), ambarMat(0.36, THREE.FrontSide)];
  return (
    <group position={p} rotation={r} scale={e}>
      <mesh geometry={formaA(s)} material={mA[0]} renderOrder={2} castShadow />
      {children}
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[(rnd(i + s) - 0.5) * 1.3, (rnd(i * 3 + s) - 0.5) * 0.9, (rnd(i * 5 + s) - 0.5) * 0.8]} renderOrder={3}><sphereGeometry args={[0.012 + rnd(i * 7) * 0.02, 10, 8]} /><meshStandardMaterial color="#ffd890" transparent opacity={0.6} roughness={0.1} /></mesh>)}
      <mesh geometry={formaA(s)} material={mA[1]} renderOrder={4} />
      {claro && <Halo p={[0, 0, -0.6]} e={3.0} color="#ff9a30" o={0.35} />}
    </group>
  );
};
/** hormiga (mira hacia +x), un metro de largo antes de escalar */
export const Hormiga: React.FC<Q> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}><Malla m={liso('#1c0d07', 0.3)} g={una('hormi', () => junta([new THREE.SphereGeometry(0.17, 26, 18).scale(1.05, 0.9, 0.95).translate(0.42, 0.03, 0), new THREE.SphereGeometry(0.13, 24, 16).scale(1.5, 0.85, 0.8).translate(0.12, 0.02, 0), new THREE.SphereGeometry(0.05, 14, 10).translate(-0.1, 0.03, 0), new THREE.SphereGeometry(0.22, 28, 20).scale(1.35, 0.95, 0.95).translate(-0.4, 0.05, 0), ...[-1, 1].flatMap((s) => [...[0.22, 0.1, 0].map((x, i) => new THREE.TubeGeometry(curva([[x, 0, s * 0.08], [x + (1 - i) * 0.14, 0.16, s * 0.28], [x + (1 - i) * 0.26, -0.2, s * 0.44], [x + (1 - i) * 0.32, -0.22, s * 0.5]]), 26, 0.018, 7)), new THREE.TubeGeometry(curva([[0.54, 0.1, s * 0.06], [0.66, 0.26, s * 0.16], [0.86, 0.2, s * 0.24]]), 20, 0.012, 6), new THREE.TubeGeometry(curva([[0.56, -0.04, s * 0.06], [0.66, -0.06, s * 0.08], [0.68, -0.06, 0]]), 10, 0.018, 6)])]))} /></group>
);
/** lagartija (mira hacia +x), un metro de largo */
export const Lagartija: React.FC<Q> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={liso('#3b3013', 0.5)} g={una('lagart', () => junta([
      cuerpo([[0.55, 0.03, 0.02], [0.42, 0.045, 0], [0.3, 0.03, -0.01], [0.12, 0.03, 0.01], [-0.06, 0.02, 0], [-0.25, 0, -0.04], [-0.42, 0, 0.06], [-0.56, 0.0, 0.2]], (u) => { const K: [number, number][] = [[0, 0.006], [0.015, 0.02], [0.05, 0.034], [0.1, 0.05], [0.14, 0.046], [0.18, 0.035], [0.24, 0.044], [0.33, 0.062], [0.42, 0.06], [0.5, 0.042], [0.6, 0.028], [0.78, 0.014], [1, 0.002]]; const n = K.findIndex(([k]) => k >= u); if (n < 1) return K[0][1]; const [[a, p], [b, q]] = [K[n - 1], K[n]]; const f = (u - a) / (b - a); return p + (q - p) * f * f * (3 - 2 * f); }, 90, 18, 0.8),
      ...[-1, 1].flatMap((s) => [[0.2, 1], [-0.08, -1]].flatMap(([x, d]) => [new THREE.TubeGeometry(curva([[x, 0.02, s * 0.03], [x + d * 0.03, 0.05, s * 0.12], [x + d * 0.1, -0.02, s * 0.16]]), 18, 0.015, 9), ...[-1, 0, 1].map((k) => new THREE.TubeGeometry(curva([[x + d * 0.1, -0.02, s * 0.16], [x + d * 0.13 + 0.01, -0.025, s * 0.17 + k * 0.022], [x + d * 0.16, -0.03, s * 0.17 + k * 0.04]]), 8, 0.0055, 6))])),
    ]))} />
    <Malla m={liso('#0c0805', 0.15)} g={una('lagO', () => junta([-1, 1].map((s) => new THREE.SphereGeometry(0.013, 12, 10).translate(0.475, 0.066, s * 0.036))))} />
  </group>
);

// ---------- café ----------
export const Cafeto: React.FC<{ p: P3; s?: number; e?: number; giro?: number }> = ({ p, s = 0, e = 1, giro = 0 }) => {
  const v = Math.abs(Math.round(s)) % 3;
  const ramas = Array.from({ length: 22 }, (_, i) => { const y = 0.35 + (i / 21) * 1.5; const a = i * AUREO + v; const l = (0.78 - 0.42 * (i / 21)) * (0.85 + 0.3 * rnd(i + v * 9)); return { y, a, l, c: curva([[0, y, 0], [Math.cos(a) * l * 0.5, y + 0.09, Math.sin(a) * l * 0.5], [Math.cos(a) * l, y - 0.06, Math.sin(a) * l]]) }; });
  const nudos = ramas.flatMap((r, i) => [0.35, 0.52, 0.68, 0.84].map((u, j) => ({ q: r.c.getPointAt(u), k: i * 4 + j })));
  return (
    <group position={p} rotation={[0, giro, 0]} scale={e}>
      <Malla m={madera('#8b765a')} g={una(`cafT${v}`, () => junta([cil(0.018, 0.035, 1.95, 12).translate(0, 0.97, 0), ...ramas.map((r) => new THREE.TubeGeometry(r.c, 12, 0.007, 6))]))} />
      <Malla m={follaje(0.02)} g={una(`cafH${v}`, () => junta(ramas.flatMap((r, i) => [0.3, 0.44, 0.58, 0.72, 0.86, 1].flatMap((u, j) => { const q = r.c.getPointAt(u); return [-1, 1].map((d) => gira(hoja(0.17, 0.062, 0.9, { canal: 0.5, a: '#1f4a22', b: '#4d7f38' }), 1.15 + 0.3 * rnd(i * 9 + j), -r.a + Math.PI / 2 + d * 0.85, q.toArray() as P3)); }))))} />
      {[['#b3161c', 0], ['#d4421e', 1], ['#6f8f2e', 2]].map(([c, m]) => <Malla key={c} m={liso(c as string, 0.28)} g={una(`cafG${v}${m}`, () => junta(nudos.flatMap(({ q, k }) => Array.from({ length: 6 }, (_, i) => i).filter((i) => (rnd(k * 7 + i) < 0.62 ? 0 : rnd(k * 7 + i) < 0.8 ? 1 : 2) === m).map((i) => new THREE.SphereGeometry(0.0145, 12, 9).scale(1, 1.15, 1).translate(q.x + Math.cos(i * 1.05) * 0.021, q.y - 0.004 + (i % 2) * 0.016, q.z + Math.sin(i * 1.05) * 0.021)))))} />)}
    </group>
  );
};
/** montón de granos; color rojo (cereza) o café */
export const Granos: React.FC<{ p: P3; n?: number; r?: number; alto?: number; color?: string; e?: number }> = ({ p, n = 420, r = 0.5, alto = 0.12, color = '#a8191c', e = 1 }) => <Malla m={liso(color, 0.35)} g={una(`gra${n}${r}${alto}${e}`, () => junta(Array.from({ length: n }, (_, i) => { const d = r * Math.sqrt(rnd(i)); const a = i * AUREO; return new THREE.SphereGeometry(0.0135 * e, 8, 6).scale(1, 0.75, 0.8).rotateY(i).translate(Math.cos(a) * d, alto * Math.max(0, 1 - (d / r) ** 1.6) + 0.01 + 0.006 * rnd(i * 3), Math.sin(a) * d); })))} p={p} />;
export const Saco: React.FC<{ p: P3; giro?: number; e?: number; echado?: boolean }> = ({ p, giro = 0, e = 1, echado = false }) => (
  <group position={p} rotation={[echado ? Math.PI / 2 : 0, giro, 0]} scale={e}>
    <Malla m={(liso('#b99862', 1))} g={una('sacoC', () => { const g = new THREE.BoxGeometry(0.52, 0.8, 0.3, 14, 18, 10); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i) / 0.26, a.getY(i) / 0.4, a.getZ(i) / 0.15]; const L = Math.max(Math.abs(x), Math.abs(z)); const M = Math.pow(Math.abs(x) ** 2.7 + Math.abs(z) ** 2.7, 1 / 2.7) || 1; const k = (L / M) * (1 - 0.42 * Math.pow(Math.abs(y), 5)); const o = 1 + 0.035 * Math.sin(x * 4 + y * 6) * Math.sin(z * 3 + y * 8); a.setXYZ(i, 0.3 * x * k * o, 0.4 * y * (1 - 0.1 * (x * x + z * z) * (Math.abs(y) > 0.99 ? 1 : 0)) + 0.4, 0.21 * z * k * o); } g.computeVertexNormals(); return g; })} />
    <mesh position={[0, 0.42, 0.219]}><planeGeometry args={[0.34, 0.24]} /><meshStandardMaterial transparent roughness={1} map={tex('sacoL', 256, 180, (g) => { g.clearRect(0, 0, 256, 180); g.fillStyle = 'rgba(70,36,18,.85)'; g.textAlign = 'center'; g.font = 'bold 66px Georgia, serif'; g.fillText('CAFÉ', 128, 82); g.font = 'bold 34px Georgia, serif'; g.fillText('SOCONUSCO', 128, 132); })} /></mesh>
  </group>
);
export const Taza: React.FC<Q & { t: number }> = ({ p, e = 1, t }) => (
  <group position={p} scale={e}>
    <Malla m={liso('#f2ece0', 0.18)} g={una('taza', () => junta([new THREE.LatheGeometry([[0, 0.012], [0.035, 0.012], [0.04, 0], [0.045, 0.012], [0.07, 0.05], [0.078, 0.1], [0.073, 0.1], [0.065, 0.052], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b + 0.012)), 48), new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.12, 0.016], [0.122, 0.022], [0.06, 0.008], [0, 0.008]].map(([a, b]) => new THREE.Vector2(a, b)), 48), new THREE.TorusGeometry(0.026, 0.0065, 10, 26).translate(0.092, 0.075, 0)]))} />
    <Malla m={liso('#2a1409', 0.12)} g={una('cafeL', () => new THREE.CircleGeometry(0.0725, 40).rotateX(-Math.PI / 2).translate(0, 0.098, 0))} />
    <Humo p={[0, 0.13, 0]} t={t} n={9} e={0.13} alto={0.42} o={0.3} color="#fff6ea" viento={0.05} />
  </group>
);

// ---------- libro, frascos, baúl, bandera ----------
export const Libro: React.FC<Q> = ({ p, r, e = 1 }) => {
  const pag = (k: string, l: [string, string][], t1: string) => tex(`lib${k}`, 640, 860, (g) => { g.fillStyle = '#f0e4c6'; g.fillRect(0, 0, 640, 860); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(130,96,50,${rnd(i) * 0.06})`; g.beginPath(); g.arc(rnd(i * 3) * 640, rnd(i * 5) * 860, 4 + rnd(i * 7) * 30, 0, TAU); g.fill(); } g.fillStyle = '#7a2417'; g.textAlign = 'center'; g.font = 'bold 58px Georgia, serif'; g.fillText(t1, 320, 92); g.fillRect(70, 118, 500, 4); l.forEach(([a, b], i) => { g.fillStyle = '#2b1a10'; g.textAlign = 'left'; g.font = 'bold 50px Georgia, serif'; g.fillText(a, 60, 210 + i * 108); g.textAlign = 'right'; g.font = '54px "Noto Sans CJK JP", "IPAGothic", sans-serif'; g.fillText(b, 585, 210 + i * 108); }); });
  const hojaL = (s: number) => una(`hojaL${s}`, () => { const g = new THREE.PlaneGeometry(0.32, 0.43, 24, 2).rotateX(-Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = s > 0 ? a.getX(i) / 0.32 + 0.5 : 0.5 - a.getX(i) / 0.32; a.setY(i, 0.012 + 0.05 * Math.sin(Math.min(1, u * 1.5) * Math.PI) * (1 - u * 0.5)); } g.computeVertexNormals(); return g.translate(s * 0.16, 0, 0); });
  return (
    <group position={p} rotation={r} scale={e}>
      <Malla m={liso('#6a241c', 0.6)} g={una('libT', () => caja(0.68, 0.014, 0.46, 0, 0.004, 0))} />
      <mesh geometry={hojaL(-1)} castShadow receiveShadow><meshStandardMaterial side={THREE.DoubleSide} roughness={0.95} map={pag('a', [['café', 'コーヒー'], ['fruta', '果物'], ['agua', '水'], ['tierra', '土'], ['amigo', '友達'], ['pan', 'パン']], 'ESPAÑOL')} /></mesh>
      <mesh geometry={hojaL(1)} castShadow receiveShadow><meshStandardMaterial side={THREE.DoubleSide} roughness={0.95} map={pag('b', [['sol', '太陽'], ['lluvia', '雨'], ['árbol', '木'], ['familia', '家族'], ['gracias', '感謝'], ['casa', '家']], 'JAPONÉS')} /></mesh>
    </group>
  );
};
export const Frasco: React.FC<{ p: P3; e?: number; color?: string; lleno?: number }> = ({ p, e = 1, color = '#8a5a2a', lleno = 0.7 }) => (
  <group position={p} scale={e}>
    <Malla m={liso(color, 0.5)} g={una(`frL${lleno}`, () => cil(0.052, 0.052, 0.15 * lleno, 26).translate(0, 0.006 + 0.075 * lleno, 0))} />
    <Malla m={madera('#c49a6a')} g={una('frC', () => cil(0.03, 0.026, 0.035, 18).translate(0, 0.205, 0))} />
    <Malla m={liso('#efe4c8', 0.9)} g={una('frE', () => new THREE.CylinderGeometry(0.0605, 0.0605, 0.06, 20, 1, true, -0.7, 1.4).translate(0, 0.085, 0))} />
    <mesh renderOrder={3} geometry={una('frV', () => new THREE.LatheGeometry([[0, 0], [0.057, 0], [0.06, 0.01], [0.06, 0.15], [0.03, 0.18], [0.03, 0.2], [0.036, 0.205]].map(([a, b]) => new THREE.Vector2(a, b)), 34))}><meshPhysicalMaterial color="#d9ece6" transparent opacity={0.24} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} /></mesh>
  </group>
);
export const Baul: React.FC<{ p: P3; giro?: number; e?: number; color?: string }> = ({ p, giro = 0, e = 1, color = '#8a5c36' }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <Malla m={madera(color)} g={una('baulC', () => caja(0.8, 0.44, 0.46, 0, 0.22, 0))} /><Malla m={liso('#3a2a20', 0.7)} g={una('baulF', () => junta([-0.3, 0.3].map((x) => caja(0.05, 0.46, 0.48, x, 0.22, 0)).concat([caja(0.82, 0.03, 0.48, 0, 0.32, 0)])))} /><Malla m={laton()} g={una('baulL', () => caja(0.08, 0.09, 0.02, 0, 0.3, 0.24))} />
  </group>
);
export const Bandera: React.FC<{ p: P3; t: number; k: 'mexico' | 'centro' | 'japon' | 'alemania'; h?: number; e?: number }> = ({ p, t, k, h = 3, e = 1 }) => {
  const g = new THREE.PlaneGeometry(1.3, 0.8, 26, 10); const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const u = a.getX(i) / 1.3 + 0.5; a.setZ(i, 0.1 * u * Math.sin(u * 6 - t * 5 + a.getY(i))); }
  g.computeVertexNormals();
  const m = tex(`band${k}`, 390, 240, (c) => { const f = (x: number, y: number, w: number, q: number, col: string) => { c.fillStyle = col; c.fillRect(x, y, w, q); }; if (k === 'mexico') { f(0, 0, 130, 240, '#1d6b45'); f(130, 0, 130, 240, '#f4efe2'); f(260, 0, 130, 240, '#b3262c'); const fig = (col: string, l: number[][]) => { c.fillStyle = col; c.beginPath(); l.forEach(([x, y], n) => (n ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
        c.fillStyle = '#4f7a3c'; for (const [x, y, w, q, g2] of [[195, 172, 11, 22, 0], [174, 158, 10, 19, -0.7], [217, 158, 10, 19, 0.7], [160, 140, 8, 14, -0.2], [231, 141, 8, 14, 0.2]]) { c.beginPath(); c.ellipse(x, y, w, q, g2, 0, TAU); c.fill(); }
        fig('#6b4a24', [[196, 66], [206, 70], [212, 80], [210, 96], [224, 84], [244, 60], [247, 84], [243, 104], [232, 122], [214, 134], [208, 148], [190, 150], [176, 140], [166, 146], [150, 144], [160, 132], [170, 118], [160, 112], [150, 96], [148, 72], [164, 86], [184, 98], [184, 80]]);
        c.strokeStyle = '#8f6a38'; c.lineWidth = 3; for (let n = 0; n < 4; n++) { c.beginPath(); c.moveTo(214 + n * 7, 96 - n * 5); c.lineTo(218 + n * 6, 122 - n * 6); c.stroke(); c.beginPath(); c.moveTo(177 - n * 7, 100 - n * 5); c.lineTo(174 - n * 5, 120 - n * 6); c.stroke(); }
        fig('#d9a93e', [[184, 78], [174, 82], [180, 88]]); c.strokeStyle = '#3f7a4a'; c.lineWidth = 5; c.beginPath(); c.moveTo(176, 84); c.bezierCurveTo(150, 76, 176, 104, 158, 108); c.stroke();
      } else if (k === 'centro') { f(0, 0, 390, 80, '#3f7fc0'); f(0, 80, 390, 80, '#f4efe2'); f(0, 160, 390, 80, '#3f7fc0'); c.strokeStyle = '#b9943c'; c.lineWidth = 6; c.beginPath(); c.arc(195, 120, 26, 0, TAU); c.stroke(); c.fillStyle = '#4a7a3c'; c.beginPath(); c.moveTo(177, 132); c.lineTo(195, 102); c.lineTo(213, 132); c.fill(); } else if (k === 'japon') { f(0, 0, 390, 240, '#f6f2e8'); c.fillStyle = '#b8202c'; c.beginPath(); c.arc(195, 120, 68, 0, TAU); c.fill(); } else { f(0, 0, 390, 80, '#1c1a1a'); f(0, 80, 390, 80, '#f4efe2'); f(0, 160, 390, 80, '#b3262c'); } });
  return <group position={p} scale={e}><Malla m={madera('#8a6a48')} g={una(`asta${h}`, () => cil(0.03, 0.04, h, 14).translate(0, h / 2, 0))} /><Malla m={laton()} g={una('astaB', () => new THREE.SphereGeometry(0.055, 16, 12))} p={[0, h + 0.03, 0]} /><mesh geometry={g} position={[0.68, h - 0.45, 0]} castShadow><meshStandardMaterial map={m} side={THREE.DoubleSide} roughness={0.9} /></mesh></group>;
};

// ---------- mapa de 1825 ----------
export const Mapa: React.FC<Q & { w?: number; nombres?: boolean; k?: 'nadie' | 'frontera'; rio?: number }> = ({ p, r, e = 1, w = 2.4, nombres = true, k = 'nadie' }) => (
  <group position={p} rotation={r} scale={e}>
    <mesh receiveShadow castShadow geometry={una(`mapaG${w}`, () => { const g = new THREE.PlaneGeometry(w, w * 0.75, 40, 30); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [x, y] = [a.getX(i) / w, a.getY(i) / w]; a.setZ(i, 0.02 * Math.sin(x * 9 + y * 5) * Math.sin(y * 8) + 0.12 * Math.max(0, Math.abs(x) - 0.42) * 2); } g.computeVertexNormals(); return g; })}>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.95} map={tex(`mapa${nombres}${k}`, 1280, 960, (g) => {
        const X = (o: number) => ((o + 95.2) / 5.6) * 1280; const Y = (l: number) => ((17.9 - l) / 4.2) * 960;
        const poli = (l: [number, number][], c: string, borde?: string, ancho = 4) => { g.beginPath(); l.forEach(([o, q], i) => (i ? g.lineTo(X(o), Y(q)) : g.moveTo(X(o), Y(q)))); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (borde) { g.strokeStyle = borde; g.lineWidth = ancho; g.stroke(); } };
        g.fillStyle = '#c9d6cf'; g.fillRect(0, 0, 1280, 960);
        const costa: [number, number][] = [[-96, 15.75], [-95.2, 16.15], [-94.7, 16.2], [-94.1, 16.05], [-93.6, 15.75], [-93.2, 15.42], [-92.8, 15.1], [-92.45, 14.72], [-92.25, 14.53], [-91.9, 14.3], [-91.4, 13.98], [-90.8, 13.9], [-90.1, 13.75], [-89, 13.4]];
        poli([...costa, [-89, 19], [-96, 19]], '#cdb77e', '#6a4a2c', 5);
        const soco: [number, number][] = [[-93.2, 15.42], [-92.8, 15.1], [-92.45, 14.72], [-92.25, 14.53], [-92.15, 14.9], [-92.1, 15.07], [-92.2, 15.26], [-92.5, 15.5], [-92.95, 15.75]];
        poli([[-92.25, 14.53], [-92.15, 14.9], [-92.1, 15.07], [-92.2, 15.26], [-91.75, 16.07], [-90.45, 16.07], [-90.4, 16.4], [-91.4, 17.25], [-91, 17.25], [-91, 17.8], [-89, 17.8], [-89, 13.4], [-90.1, 13.75], [-90.8, 13.9], [-91.4, 13.98], [-91.9, 14.3]], '#8fb0c4', '#6a4a2c', 5);
        poli(soco, k === 'nadie' ? '#e8a52c' : '#cdb77e', k === 'nadie' ? '#8a2417' : undefined, 9);
        g.strokeStyle = 'rgba(90,60,30,.55)'; g.lineWidth = 4;
        for (let i = 0; i < 46; i++) { const u = i / 45; const [o, l] = [-94.6 + u * 4.2 + (rnd(i) - 0.5) * 0.3, 16.45 - u * 1.4 + (rnd(i * 3) - 0.5) * 0.7]; g.beginPath(); g.moveTo(X(o) - 16, Y(l) + 12); g.lineTo(X(o), Y(l) - 14); g.lineTo(X(o) + 16, Y(l) + 12); g.stroke(); }
        if (k === 'frontera') { g.strokeStyle = '#2a6f9a'; g.lineWidth = 16; g.beginPath(); [[-92.1, 15.07], [-92.18, 14.95], [-92.14, 14.8], [-92.24, 14.68], [-92.25, 14.53]].forEach(([o, l], i) => (i ? g.lineTo(X(o), Y(l)) : g.moveTo(X(o), Y(l)))); g.stroke(); }
        g.textAlign = 'center'; g.fillStyle = '#4a2a18'; g.font = 'bold 76px Georgia, serif'; g.fillText('MÉXICO', X(-93.6), Y(17.1)); g.font = 'bold 50px Georgia, serif'; g.fillText('CENTRO-', X(-90.55), Y(15.35)); g.fillText('AMÉRICA', X(-90.55), Y(15.1)); g.font = 'italic 42px Georgia, serif'; g.fillStyle = '#3f6a74'; g.fillText('Océano Pacífico', X(-94), Y(14.6));
        if (nombres) { g.save(); g.translate(X(-92.7), Y(15.13)); g.rotate(0.72); g.fillStyle = '#7a1c12'; g.font = 'bold 40px Georgia, serif'; g.fillText(k === 'nadie' ? 'SOCONUSCO' : 'SOCONUSCO', 0, 8); g.restore(); } else { g.fillStyle = '#7a1c12'; g.font = 'bold 110px Georgia, serif'; g.fillText('?', X(-92.62), Y(15.02)); }
        for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(110,76,36,${rnd(i) * 0.07})`; g.beginPath(); g.arc(rnd(i * 3) * 1280, rnd(i * 5) * 960, 5 + rnd(i * 7) * 50, 0, TAU); g.fill(); }
        const b = g.createRadialGradient(640, 480, 380, 640, 480, 820); b.addColorStop(0, 'rgba(80,46,16,0)'); b.addColorStop(1, 'rgba(80,46,16,.5)'); g.fillStyle = b; g.fillRect(0, 0, 1280, 960);
      })} />
    </mesh>
  </group>
);
