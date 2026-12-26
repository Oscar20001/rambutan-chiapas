import React from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { staticFile } from 'remotion';
import { Animal } from './animajs/Animal';
import { junta, Malla, TAU, V, velo } from './Leyendas';
import { useCarga } from './ModelosReales';
import { liso, madera, tex, una } from './MundoMaya';
import { AUREO, rnd, suave } from './Naturaleza';
import { conViento } from './Realismo';

// Frutas, plantas y animales de "Frutas con historia". Medidas reales en metros; las escenas de cerca los agrandan
export type P3 = [number, number, number];
const C = (h: string) => new THREE.Color(h);
/** pinta cada vértice; f recibe la posición */
const pinta = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number, i: number) => THREE.Color) => {
  const a = g.attributes.position;
  const c = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) f(a.getX(i), a.getY(i), a.getZ(i), i).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
};
export const mueve = (g: THREE.BufferGeometry, f: (p: THREE.Vector3) => void) => {
  const a = g.attributes.position;
  const p = V(0, 0, 0);
  for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); f(p); a.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals();
  return g;
};
const mats: Record<string, THREE.Material> = {};
const piel = (k: string, o: THREE.MeshPhysicalMaterialParameters) => (mats[k] ??= new THREE.MeshPhysicalMaterial({ vertexColors: true, envMapIntensity: 0.6, side: THREE.DoubleSide, ...o }));

// ---------- modelos de Poly Haven (CC0; public/modelos/frutas) ----------
type Pieza = { n: string; geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial };
type Nombre = 'aguacate' | 'platanos' | 'canasta' | 'comedor' | 'florero' | 'jarra' | 'marco' | 'plato' | 'tazon';
const listos: Partial<Record<Nombre, Pieza[]>> = {};
export const Objeto: React.FC<{ k: Nombre; p?: P3; r?: P3; e?: number | P3; filtro?: RegExp; centra?: boolean }> = ({ k, p, r, e, filtro, centra }) => {
  const ok = useCarga(() => !!listos[k], () =>
    new GLTFLoader().loadAsync(staticFile(`modelos/frutas/${k}.glb`)).then((g) => {
      const ps: Pieza[] = [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse((m) => {
        if (!(m instanceof THREE.Mesh)) return;
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.envMapIntensity = 0.6;
        ps.push({ n: m.name, geo: m.geometry.clone().applyMatrix4(m.matrixWorld), mat });
      });
      listos[k] = ps;
    }));
  if (!ok) return null;
  const ps = listos[k]!.filter((q) => !filtro || filtro.test(q.n));
  if (centra) ps.forEach((q) => { if (!q.geo.userData.c) { q.geo.computeBoundingBox(); const b = q.geo.boundingBox!; q.geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); q.geo.userData.c = true; } });
  return <group position={p} rotation={r} scale={e}>{ps.map((q, i) => <mesh key={i} geometry={q.geo} material={q.mat} castShadow receiveShadow />)}</group>;
};

// ---------- hojas ----------
/** hoja con nervio al centro, que nace en el origen, sube por +y y se dobla hacia +z */
export const hoja = (l: number, w: number, dobla = 1, o: { filo?: number; canal?: number; rota?: number; a?: string; b?: string } = {}) => {
  const { filo = 0.6, canal = 0.25, rota = 0, a = '#4c8a34', b = '#86b04c' } = o;
  const g = new THREE.PlaneGeometry(1, 1, 8, 28);
  const p = g.attributes.position;
  const ca = C(a); const cb = C(b);
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * 2; const v = p.getY(i) + 0.5;
    const an = Math.sin(Math.PI * Math.min(1, v ** 0.8 * 0.94 + 0.06)) ** filo * w * 0.5;
    const t = dobla * v;
    const s = dobla ? l / dobla : 0;
    const [y, z] = dobla ? [Math.sin(t) * s, (1 - Math.cos(t)) * s] : [v * l, 0];
    const rasga = rota * Math.abs(x) * (rnd(Math.floor(v * 13) + (x > 0 ? 50 : 0) + l * 9) - 0.3);
    const n = canal * Math.abs(x) * an - rasga;
    p.setXYZ(i, x * an, y - Math.sin(t) * n, z + Math.cos(t) * n);
    ca.clone().lerp(cb, 0.55 * (1 - Math.abs(x)) ** 6 + 0.25 * v + 0.12 * Math.sin(v * 60)).toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
export const follaje = (amp = 0.05) => (mats[`foll${amp}`] ??= conViento(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5, side: THREE.DoubleSide, envMapIntensity: 0.45 }), amp, 'hoja'));
export const gira = (g: THREE.BufferGeometry, rx: number, ry: number, p: P3 = [0, 0, 0], e = 1) => g.clone().scale(e, e, e).rotateX(rx).rotateY(ry).translate(...p);

// ---------- aguacate ----------
const pera = (v: number) => 0.047 * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 2)) * (1.22 - 0.62 * v + 0.12 * Math.sin(v * Math.PI)); // radio según la altura (0 abajo)
const LA = 0.125;
export const Aguacate: React.FC<{ p?: P3; r?: P3; e?: number }> = (q) => <Objeto k="aguacate" {...q} />;
/** medio aguacate acostado con la pulpa hacia +z; h = tamaño del hueso */
export const MedioAguacate: React.FC<{ p?: P3; r?: P3; e?: number; hueso?: number }> = ({ p, r, e = 1, hueso = 1 }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={piel('aguaP', { roughness: 0.62, bumpMap: tex('aguaR', 256, 256, (g) => { g.fillStyle = '#777'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { g.fillStyle = rnd(i) > 0.5 ? '#aaa' : '#444'; g.beginPath(); g.arc(rnd(i * 3) * 256, rnd(i * 7) * 256, 1 + rnd(i * 5) * 3, 0, TAU); g.fill(); } }), bumpScale: 3 })} g={una('aguaC', () =>
      pinta(new THREE.LatheGeometry(Array.from({ length: 34 }, (_, i) => new THREE.Vector2(pera(i / 33) + 1e-5, (i / 33) * LA)), 36, Math.PI / 2, Math.PI), (x, y) => C('#1d2a14').lerp(C('#39491f'), rnd(Math.round(x * 4000) + Math.round(y * 900)) * 0.7)))} />
    <Malla m={piel('aguaM', { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.2 })} g={una('aguaF', () => {
      const g = new THREE.PlaneGeometry(1, 1, 40, 40);
      const a = g.attributes.position; const c = new Float32Array(a.count * 3);
      const [n, i1, i2, i3] = [C('#26331a'), C('#7f9c37'), C('#c5cf66'), C('#eee3a0')];
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i) * 2; const v = a.getY(i) + 0.5; const rr = pera(v);
        const borde = Math.min(1 - Math.abs(x), Math.min(v, 1 - v) * 9) * rr * 1000; // milímetros a la cáscara
        a.setXYZ(i, x * rr, v * LA, 0.0004 + 0.0012 * Math.sin(x * 9 + v * 7) * (borde > 3 ? 1 : 0));
        (borde < 1.2 ? n.clone() : borde < 5 ? i1.clone().lerp(i2, (borde - 1.2) / 3.8) : i2.clone().lerp(i3, suave(borde, 5, 15))).toArray(c, i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.computeVertexNormals();
      return g;
    })} />
    {hueso > 0 && <Hueso p={[0, 0.047, 0]} e={hueso} />}
  </group>
);
export const Hueso: React.FC<{ p?: P3; e?: number; r?: P3 }> = ({ p, e = 1, r }) => (
  <Malla p={p} s={e} r={r} m={piel('hueso', { roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 })} g={una('huesoG', () => pinta(new THREE.SphereGeometry(0.0235, 36, 26).scale(1, 1.14, 1), (x, y, z) => C('#6a3a1c').lerp(C('#a8692f'), 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 7 + y * 160 + Math.sin(y * 300) * 0.8) * rnd(Math.round(y * 3000)))))} />
);
/** semilla que echa raíz y brote; k de 0 a 1 */
export const Brote: React.FC<{ p?: P3; k: number; e?: number; sin?: boolean }> = ({ p, k, e = 1, sin }) => (
  <group position={p} scale={e}>
    {!sin && <Hueso p={[0, 0.012, 0]} />}
    <group scale={[0.4 + 0.6 * k, Math.max(0.02, k), 0.4 + 0.6 * k]} position={[0, 0.03, 0]}>
      <Malla m={liso('#7c9a48', 0.7)} g={una('brT', () => new THREE.CylinderGeometry(0.0022, 0.0035, 0.14, 10).translate(0, 0.07, 0))} />
      <Malla m={follaje(0.004)} g={una('brH', () => junta(Array.from({ length: 9 }, (_, i) => gira(hoja(0.09 - i * 0.004, 0.034, 0.9, { a: '#3f7a2c', b: '#8fbf57' }), 1.0 - i * 0.07, i * AUREO, [0, 0.07 + i * 0.0085, 0]))))} />
    </group>
  </group>
);

// ---------- mango ----------
const mangoG = (rojo: boolean) => una(`mango${rojo}`, () => {
  const g = mueve(new THREE.SphereGeometry(1, 48, 34), (p) => { const y = p.y; p.set(p.x * 0.031 * (1 + 0.14 * -y) * (rojo ? 1.25 : 1) + 0.010 * y * y * (y > 0 ? 1 : -1) + (y < -0.55 ? 0.006 * (y + 0.55) : 0), y * 0.058 * (rojo ? 0.95 : 1), p.z * 0.027 * (rojo ? 1.28 : 1)); });
  return pinta(g, (x, y, z, i) => {
    const s = 0.5 + 0.5 * Math.sin(x * 60 + y * 34 + 1.3);
    const c = rojo ? C('#5f8a35').lerp(C('#c23a24'), suave(s, 0.2, 0.75)).lerp(C('#e8a02c'), suave(-y, 0.0, 0.055) * 0.7) : C('#f4b21e').lerp(C('#ee8f1c'), s * 0.65).lerp(C('#c9b53a'), suave(y, 0.038, 0.06) * 0.7);
    return c.multiplyScalar(0.94 + 0.1 * rnd(i));
  });
});
export const Mango: React.FC<{ p?: P3; r?: P3; e?: number; rojo?: boolean; tallo?: boolean }> = ({ p, r, e = 1, rojo = false, tallo = true }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={piel('mango', { roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.35 })} g={mangoG(rojo)} />
    {tallo && <Malla m={liso('#6b4e2a', 0.9)} g={una('mangT', () => new THREE.CylinderGeometry(0.0016, 0.0026, 0.016, 8).translate(0.009, 0.063, 0))} />}
  </group>
);
/** cachete de mango cortado en cuadritos */
export const MangoCortado: React.FC<{ p?: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={piel('mango', { roughness: 0.4 })} g={una('mcP', () => pinta(new THREE.SphereGeometry(1, 40, 20, 0, TAU, Math.PI / 2, Math.PI / 2).scale(0.032, 0.02, 0.054), () => C('#f0a81e')))} />
    <Malla m={piel('mPul', { roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 })} g={una('mcC', () => {
      const g: THREE.BufferGeometry[] = [];
      for (let i = -2; i <= 2; i++) for (let k = -4; k <= 4; k++) { const [x, z] = [i * 0.0115, k * 0.0115]; if ((x / 0.031) ** 2 + (z / 0.052) ** 2 > 0.92) continue; g.push(new THREE.BoxGeometry(0.0098, 0.018, 0.0098, 2, 2, 2).rotateZ(-x * 9).rotateX(z * 7).translate(x * 1.18, 0.005 - x * x * 5 - z * z * 2.5, z * 1.12)); }
      return pinta(junta(g), (x, y) => C('#f7a512').lerp(C('#ffc84a'), suave(y, -0.004, 0.014)));
    })} />
  </group>
);
/** mangos colgando de una copa: tallo largo y fruto */
export const MangosColgados: React.FC<{ p: P3; n?: number; r?: number; alto?: number; e?: number; s?: number }> = ({ p, n = 26, r = 1.6, alto = 1, e = 2, s = 1 }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => { const a = i * AUREO + s; const d = r * Math.sqrt((i + 0.6) / n); return (
      <group key={i} position={[Math.cos(a) * d, (rnd(i * 3 + s) - 0.5) * alto, Math.sin(a) * d]}>
        <Mango r={[0.1 * (rnd(i) - 0.5), a, 0.15 * (rnd(i * 5) - 0.5)]} e={e} />
        <Malla m={liso('#6f7a3c', 0.9)} g={una('mTal', () => new THREE.CylinderGeometry(0.004, 0.004, 0.6, 6).translate(0.02, 0.42, 0))} />
      </group>
    ); })}
  </group>
);

// ---------- plátano ----------
const bananaG = (k: 'verde' | 'maduro' | 'malo') => una(`ban${k}`, () => {
  const [n, m] = [22, 12];
  const g = new THREE.CylinderGeometry(1, 1, 1, m, n);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const v = a.getY(i) + 0.5; const an = Math.atan2(a.getZ(i), a.getX(i)); const cen = Math.hypot(a.getX(i), a.getZ(i)) > 0.5 ? 1 : 0;
    const r = cen * 0.0185 * Math.min(1, Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.05)) ** 0.42) * (v < 0.1 ? 0.35 + v * 6.5 : v > 0.95 ? 0.5 : 1) * (1 + 0.06 * Math.cos(an * 5));
    const t = v * 1.15; const R = 0.165;
    a.setXYZ(i, Math.cos(an) * r, Math.sin(t) * R + Math.sin(an) * r * -Math.sin(t), (1 - Math.cos(t)) * R + Math.sin(an) * r * Math.cos(t));
  }
  g.computeVertexNormals();
  const [c1, c2] = k === 'verde' ? ['#7ca23a', '#a9bf58'] : k === 'maduro' ? ['#efc52c', '#f7dc62'] : ['#5b4426', '#8a7434'];
  return pinta(g, (x, y, z, i) => { const v = y / 0.151; return C(c1).lerp(C(c2), 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 5)).lerp(C('#3a2c16'), Math.max(suave(v, 0.93, 1.0), 0)).lerp(C('#8aa040'), suave(-v, -0.14, 0) * 0.7).multiplyScalar(0.93 + 0.12 * rnd(i)); });
});
/** mano de plátanos: dos filas pegadas a un tallo */
const manoG = (k: 'verde' | 'maduro' | 'malo', n = 14) => una(`mano${k}${n}`, () => junta(Array.from({ length: n }, (_, i) => { const f = i % 2; const a = ((i - (n - 1) / 2) / n) * 2.3; return bananaG(k).clone().rotateX(0.75 + f * 0.28).translate(0, -f * 0.014, 0.022).rotateY(a); })));
const cascara = () => piel('banana', { roughness: 0.52, clearcoat: 0.12 });
export const Mano: React.FC<{ p?: P3; r?: P3; e?: number; k?: 'verde' | 'maduro' | 'malo'; n?: number }> = ({ p, r, e = 1, k = 'maduro', n = 9 }) => (
  <group position={p} rotation={r} scale={e}><Malla m={cascara()} g={manoG(k, n)} /><Malla m={liso(k === 'malo' ? '#4a3820' : '#8b9040', 0.8)} g={una('manoT', () => new THREE.SphereGeometry(0.03, 14, 10).scale(1.2, 0.6, 0.8))} /></group>
);
/** racimo completo que cuelga hacia abajo desde p */
export const Racimo: React.FC<{ p?: P3; e?: number; k?: 'verde' | 'maduro' | 'malo'; filas?: number; flor?: boolean; r?: P3 }> = ({ p, e = 1, k = 'verde', filas = 7, flor = true, r }) => (
  <group position={p} scale={e} rotation={r}>
    <Malla m={liso(k === 'malo' ? '#5a4a2c' : '#77903c', 0.7)} g={una(`raq${filas}`, () => new THREE.CylinderGeometry(0.024, 0.018, filas * 0.125 + 0.42, 14).translate(0, -(filas * 0.125 + 0.42) / 2, 0))} />
    {Array.from({ length: filas }, (_, i) => [0, 1].map((j) => <Malla key={`${i}${j}`} m={cascara()} g={manoG(k)} p={[0, -0.16 - i * 0.125, 0]} r={[0, i * 0.55 + j * Math.PI, 0]} s={1.12 - i * 0.055} />))}
    {flor && <Malla m={piel('bellota', { roughness: 0.55 })} p={[0, -(filas * 0.125 + 0.5), 0]} g={una('bellotaG', () => pinta(mueve(new THREE.SphereGeometry(0.075, 26, 22), (q) => { const v = (q.y + 0.075) / 0.15; q.x *= 0.45 + 0.75 * v * (2 - v) * 0.9; q.z *= 0.45 + 0.75 * v * (2 - v) * 0.9; q.y *= 1.55; }), (x, y, z) => C('#5a1230').lerp(C('#8d2f50'), 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 3 + y * 40))))} />}
  </group>
);
/** mata de plátano; k: sana o enferma (1 = seca) */
export const Mata: React.FC<{ p: P3; e?: number; s?: number; seca?: number; racimo?: 'verde' | 'maduro' | 'malo' | null; giro?: number }> = ({ p, e = 1, s = 0, seca = 0, racimo = 'verde', giro = 0 }) => {
  const q = Math.round(seca * 4) / 4;
  return (
    <group position={p} scale={e} rotation={[0, giro, 0]}>
      <Malla m={piel('seudo', { roughness: 0.7 })} g={una(`seudo${q}`, () => pinta(mueve(new THREE.CylinderGeometry(0.095, 0.15, 2.5, 26, 22).translate(0, 1.25, 0), (v) => { const a = Math.atan2(v.z, v.x); const k = 1 + 0.07 * Math.sin(a * 3 + v.y * 1.4) + 0.02 * Math.sin(a * 13); v.x *= k; v.z *= k; }), (x, y, z) => C('#8a9a50').lerp(C('#6a4c2a'), Math.min(1, 0.35 + 0.35 * Math.sin(Math.atan2(z, x) * 3 + y * 5) + q * 0.7 - y * 0.12))))} />
      <Malla m={follaje(0.05)} g={una(`mataH${q}${s % 3}`, () => junta(Array.from({ length: 10 }, (_, i) => {
        const cae = q * (0.9 + 0.5 * rnd(i + s)); const l = 1.9 + rnd(i * 3 + s) * 0.5;
        return gira(hoja(l, 0.56, 1.25 + 0.4 * rnd(i * 5 + s) + cae * 0.7, { filo: 0.36, canal: 0.3, rota: 0.10 + q * 0.12, a: q > 0.4 ? '#7a5a26' : '#4d8a32', b: q > 0.4 ? '#a88a44' : '#a3c25a' }), 0.12 + (i / 10) * 0.75 + cae, i * AUREO + s, [0, 2.42, 0]);
      })))} />
      {racimo && <><Malla m={liso(q > 0.4 ? '#5a4a2c' : '#77903c', 0.7)} g={una('pinzote', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 2.35, 0), V(0, 2.66, 0.14), V(0, 2.62, 0.4), V(0, 2.3, 0.5)]), 22, 0.028, 10))} /><Racimo p={[0, 2.34, 0.5]} k={racimo} e={0.95} /></>}
    </group>
  );
};
/** plátano pelado a la mitad */
export const Pelado: React.FC<{ p?: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={piel('pulpaB', { roughness: 0.6 })} g={una('pulB', () => pinta(bananaG('maduro').clone().scale(0.86, 0.96, 0.86), () => C('#f6ebc4')))} />
    <Malla m={cascara()} g={una('casB', () => { const f = bananaG('maduro').clone().toNonIndexed(); const a = f.attributes.position; const keep: number[] = []; for (let i = 0; i < a.count; i += 3) if ((a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3 < 0.07) keep.push(i, i + 1, i + 2); f.setIndex(keep); return f.toNonIndexed(); })} />
    <Malla m={cascara()} g={una('tirasB', () => junta(Array.from({ length: 4 }, (_, i) => pinta(hoja(0.105, 0.026, 2.3, { filo: 0.4 }), (x, y) => C('#f2cf40').lerp(C('#f8eeb8'), 0.25 + 0.2 * Math.sin(y * 90))).rotateX(0.25).translate(0, 0, 0.016).rotateY((i * TAU) / 4 + 0.4).translate(0, 0.066, 0.013))))} />
  </group>
);

// ---------- piña ----------
/** piña de 1 unidad de alto sin el penacho; k = madurez, mal = podrida */
export const Pina: React.FC<{ p?: P3; r?: P3; e?: number; k?: number; mal?: boolean }> = ({ p, r, e = 1, k = 0.7, mal = false }) => {
  const q = Math.round(k * 5) / 5;
  const R = (v: number) => 0.4 * Math.sin(Math.PI * Math.min(1, 0.13 + v * 0.76)) ** 0.55;
  return (
    <group position={p} rotation={r} scale={e}>
      <Malla m={piel('pina', { roughness: 0.55, clearcoat: 0.15 })} g={una(`pina${q}${mal}`, () => {
        const g: THREE.BufferGeometry[] = [];
        const tono = (v: number, i: number) => (mal ? C('#4a3318').lerp(C('#7a6230'), rnd(i)) : C('#5d7a34').lerp(C('#e0932a'), suave(q * 1.35 - v * 0.75, -0.1, 0.75)).multiplyScalar(0.85 + 0.25 * rnd(i)));
        g.push(pinta(new THREE.LatheGeometry(Array.from({ length: 24 }, (_, i) => new THREE.Vector2(R(i / 23) * 0.93, i / 23)), 40), () => C(mal ? '#2c1e10' : '#6a4a20')));
        const N = 168;
        for (let i = 0; i < N; i++) {
          const v = (i + 0.5) / N; const a = i * AUREO; const rr = R(v); const c = tono(v, i);
          const n = V(Math.cos(a), (R(v - 0.02) - R(v + 0.02)) / 0.04, Math.sin(a)).normalize();
          const qn = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), n);
          const ojo = new THREE.SphereGeometry(0.068 * (0.75 + rr * 0.7), 8, 7).scale(1.02, 0.86, 0.5);
          g.push(pinta(ojo.applyQuaternion(qn).translate(Math.cos(a) * rr * 0.93, v, Math.sin(a) * rr * 0.93), (x, y, z) => c.clone().lerp(C('#3f3a1a'), suave(-(V(x, y, z).sub(V(Math.cos(a) * rr, v, Math.sin(a) * rr)).dot(n)), 0.015, 0.05) * 0.7)));
          g.push(pinta(new THREE.ConeGeometry(0.016, 0.055, 5).rotateX(1.2).translate(0, 0.01, 0.036).applyQuaternion(qn).translate(Math.cos(a) * rr * 0.93, v, Math.sin(a) * rr * 0.93), () => C(mal ? '#2a1c0e' : '#8d7a3c')));
        }
        return junta(g);
      })} />
      <Malla m={follaje(0.006)} g={una(`penacho${mal}`, () => junta(Array.from({ length: 58 }, (_, i) => { const v = i / 58; return gira(hoja(0.34 + 0.3 * v, 0.085 - 0.025 * v, mal ? 1.9 : 0.95 - 0.6 * v, { filo: 0.55, canal: 0.5, a: mal ? '#5c4a26' : '#3c6a44', b: mal ? '#86703c' : '#86ad72' }), 1.05 - 0.95 * v, i * AUREO, [Math.sin(i * AUREO) * 0.09 * (1 - v), 0.97 + v * 0.13, Math.cos(i * AUREO) * 0.09 * (1 - v)]); })))} />
    </group>
  );
};
/** planta de piña con su fruto */
export const MataPina: React.FC<{ p: P3; e?: number; fruto?: boolean; s?: number }> = ({ p, e = 1, fruto = true, s = 0 }) => (
  <group position={p} scale={e} rotation={[0, s, 0]}>
    <Malla m={follaje(0.012)} g={una('mpH', () => junta(Array.from({ length: 40 }, (_, i) => { const v = i / 40; return gira(hoja(0.85 + 0.1 * rnd(i), 0.065, 0.9 - 0.4 * v, { filo: 0.4, canal: 0.6, a: '#4d7450', b: '#9db184' }), 1.25 - 0.85 * v, i * AUREO, [0, 0.03, 0]); })))} />
    {fruto && <><Malla m={liso('#7f8f50', 0.8)} g={una('mpT', () => new THREE.CylinderGeometry(0.025, 0.035, 0.5, 10).translate(0, 0.25, 0))} /><Pina p={[0, 0.46, 0]} e={0.27} k={0.6} /></>}
  </group>
);

// ---------- vainilla ----------
/** pétalo de orquídea: lanceolado, acanalado, con nervaduras, el borde apenas ondulado y la punta hacia atrás; crece hacia +y y mira a +z */
const petaloOrquidea = (largo: number, ancho: number, s: number) => {
  const g = new THREE.PlaneGeometry(1, 1, 22, 64);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const [q, v] = [a.getX(i) * 2, a.getY(i) + 0.5];
    const w = ancho * (0.34 + 0.66 * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08) ** 0.8)) * Math.sqrt(Math.max(0, 1 - v ** 7));
    const onda = 0.09 * ancho * Math.abs(q) ** 3 * Math.sin(v * 15 + s * 2 + Math.sign(q));
    const nervio = 0.018 * ancho * Math.cos(q * 15);
    a.setXYZ(i, q * w + 0.05 * largo * Math.sin(v * 2.2 + s) * v, v * largo, 0.42 * w * q * q - 0.16 * largo * v ** 2.6 + onda + nervio);
  }
  g.computeVertexNormals();
  return pinta(g, (_x, y) => { const v = y / largo; return C('#b9cf7c').lerp(C('#f1efc0'), suave(v, 0.0, 0.42)).lerp(C('#cddb92'), suave(v, 0.78, 1) * 0.7); });
};
/** flor de vainilla; abre de 0 a 1. Mira hacia +z */
export const FlorVainilla: React.FC<{ p?: P3; r?: P3; e?: number; abre?: number }> = ({ p, r, e = 1, abre = 1 }) => {
  const m = piel('petVm', { roughness: 0.5, sheen: 0.4, transmission: 0 });
  return (
    <group position={p} rotation={r} scale={e}>
      {/* tres sépalos atrás y dos pétalos un poco adelante, como en la vainilla de verdad */}
      {[[0, 1, 0], [2.18, 0.98, 0], [-2.18, 0.98, 0], [1.05, 0.93, 0.0022], [-1.05, 0.93, 0.0022]].map(([giro, tam, z], i) => (
        <group key={i} rotation={[0, 0, giro]} position={[0, 0, z]}><Malla m={m} g={una(`petOrq${i}`, () => petaloOrquidea(0.064, i > 2 ? 0.0105 : 0.0092, i * 1.7))} r={[Math.PI / 2 - 1.05 * abre - 0.12, 0, 0]} s={tam * (0.75 + 0.25 * abre)} /></group>
      ))}
      {/* labio: trompeta enrollada con el borde rizado y la garganta amarilla */}
      <Malla m={m} s={[0.55 + 0.45 * abre, 0.55 + 0.45 * abre, 1]} g={una('labOrq', () => {
        const g = new THREE.CylinderGeometry(1, 1, 1, 180, 60, true).rotateX(Math.PI / 2);
        const a = g.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const v = a.getZ(i) + 0.5; const an = Math.atan2(a.getY(i), a.getX(i));
          const abajo = 0.5 - 0.5 * Math.sin(an);
          const rizo = suave(v, 0.72, 1);
          const rr = 0.0056 + 0.0105 * v ** 1.5 + rizo ** 1.5 * (0.0062 + 0.004 * abajo + 0.0013 * Math.sin(an * 13) + 0.0007 * Math.sin(an * 29 + 1));
          a.setXYZ(i, Math.cos(an) * rr, Math.sin(an) * rr * 0.94 - 0.006 * v * v, v * 0.05 - rizo ** 2 * (0.004 + 0.004 * abajo) + rizo * 0.0014 * Math.cos(an * 13));
        }
        g.computeVertexNormals();
        return pinta(g, (_x, y, z) => C('#e2a01f').lerp(C('#f0dc7c'), suave(z, 0.014, 0.034)).lerp(C('#f5f1cf'), suave(z, 0.036, 0.047)).lerp(C('#f0c33c'), 0.45 * (1 - suave(y, -0.016, -0.006)) * (1 - suave(z, 0.04, 0.048))));
      })} />
      {/* cepillo de pelitos de la garganta y la columna con su tapita */}
      <Malla m={liso('#eebb3a', 0.7)} g={una('cepV', () => junta(Array.from({ length: 34 }, (_, i) => new THREE.CapsuleGeometry(0.0005, 0.0042 + 0.0016 * rnd(i), 3, 6).rotateX(0.5 + rnd(i * 3) * 0.5).translate((rnd(i * 5) - 0.5) * 0.009, -0.0092 - 0.002 * rnd(i), 0.024 + (i / 34) * 0.014))))} />
      <Malla m={m} g={una('colOrq', () => pinta(junta([new THREE.CapsuleGeometry(0.0036, 0.028, 8, 20).rotateX(Math.PI / 2).translate(0, 0.003, 0.019), new THREE.SphereGeometry(0.0046, 20, 14).scale(1, 0.85, 0.8).translate(0, 0.0026, 0.0355)]), (_x, _y, z) => C('#f6f0c6').lerp(C('#fffbe6'), suave(z, 0.03, 0.036))))} />
      <Malla m={liso('#8fa850', 0.7)} g={una('pedOrq', () => new THREE.CylinderGeometry(0.0032, 0.0042, 0.05, 16).rotateX(Math.PI / 2 - 0.3).translate(0, -0.007, -0.024))} />
    </group>
  );
};
/** vaina: verde en la planta o negra y curada */
const vainaG = (i: number) => una(`vaina${i}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.004 * (i % 3), -0.06, 0.006), V(0.01 * ((i % 2) - 0.5), -0.13, 0.002 * i), V(0.012 * (i % 3), -0.19, 0.014)]), 26, 0.0046, 9));
export const Vainas: React.FC<{ p?: P3; r?: P3; e?: number; n?: number; seca?: boolean }> = ({ p, r, e = 1, n = 9, seca = false }) => (
  <group position={p} rotation={r} scale={e}>
    {Array.from({ length: n }, (_, i) => <Malla key={i} g={vainaG(i % 6)} m={seca ? (mats.vs ??= new THREE.MeshPhysicalMaterial({ color: '#2a1710', roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.4, envMapIntensity: 0.7 })) : liso('#7f9c3e', 0.55)} p={seca ? [((i % 5) - 2) * 0.0095, 0, Math.floor(i / 5) * 0.009] : [Math.cos(i * 1.3) * 0.02, -rnd(i) * 0.03, Math.sin(i * 1.3) * 0.02]} r={seca ? [0, i * 1.7, (rnd(i) - 0.5) * 0.06] : [Math.sin(i * 1.3) * 0.22, i, Math.cos(i * 1.3) * 0.22]} />)}
    {seca && <Malla m={liso('#c9b07a', 0.95)} g={una('lazoV', () => junta([-0.05, -0.054, -0.13, -0.134].map((y) => new THREE.TorusGeometry(0.0235, 0.0016, 6, 30).rotateX(Math.PI / 2).scale(1.15, 1, 0.62 * 1.1).translate(0.002, y, 0.007))))} />}
  </group>
);
/** guía de vainilla enredada en un tutor de alto h */
export const Vainillal: React.FC<{ p: P3; h?: number; e?: number; s?: number; flores?: number; vainas?: boolean; abre?: number; giro?: number }> = ({ p, h = 2.2, e = 1, s = 0, flores = 3, vainas = false, abre = 1, giro = 0 }) => {
  const en = (v: number) => { const a = v * 9 + s; return V(Math.cos(a) * 0.085, v * h, Math.sin(a) * 0.085); };
  return (
    <group position={p} scale={e} rotation={[0, giro, 0]}>
      <Malla m={madera('#a08c70')} g={una(`tutor${h}`, () => mueve(new THREE.CylinderGeometry(0.05, 0.065, h + 0.5, 18, 14).translate(0, h / 2 + 0.1, 0), (q) => { q.x += 0.02 * Math.sin(q.y * 3); q.z += 0.015 * Math.sin(q.y * 4.3); }))} />
      <Malla m={liso('#5d8a3c', 0.5)} g={una(`guiaV${h}${s}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => en(i / 39))), 160, 0.0085, 10))} />
      <Malla m={follaje(0.008)} g={una(`hojV${h}${s}`, () => junta(Array.from({ length: Math.round(h * 13) }, (_, i) => { const v = (i + 0.5) / Math.round(h * 13); const q = en(v); const a = v * 9 + s; return gira(hoja(0.17, 0.058, 0.6, { filo: 0.6, canal: 0.3, a: '#3f7a30', b: '#7dab4c' }), 0.95 + 0.4 * (i % 2), -a + Math.PI / 2 + (i % 2 ? 0.7 : -0.7), q.toArray() as P3); })))} />
      {Array.from({ length: flores }, (_, i) => { const v = 0.42 + i * 0.13; const q = en(v); return <FlorVainilla key={i} p={[q.x * 0.6 + 0.02 * (i - 1), q.y, 0.13]} r={[-0.15, (i - 1) * 0.5, i]} e={1.25} abre={abre} />; })}
      {vainas && [0.34, 0.56, 0.78].map((v, i) => <Vainas key={i} p={[(i - 1) * 0.05, v * h, 0.11]} n={8} />)}
    </group>
  );
};

// ---------- chicozapote y chicle ----------
/** tronco con cortes en zigzag; cae = segundos de savia corriendo */
export const TroncoChicle: React.FC<{ p: P3; t: number; cortes?: number; r0?: number; h?: number }> = ({ p, t, cortes = 6, r0 = 0.42, h = 7 }) => {
  const N = 11;
  const zig = (i: number) => { const y = 3.0 - i * 0.24; return { y, a: (i % 2 ? 1 : -1) * 0.62 }; };
  return (
    <group position={p}>
      <Malla m={madera('#93806a')} g={una(`trCh${r0}${h}`, () => mueve(new THREE.CylinderGeometry(r0 * 0.86, r0 * 1.12, h, 48, 60).translate(0, h / 2 - 0.2, 0), (q) => { const a = Math.atan2(q.z, q.x); const k = 1 + 0.03 * Math.sin(a * 7 + q.y * 2) + 0.018 * Math.sin(a * 23 + q.y * 9) + 0.25 * Math.max(0, 0.7 - q.y) ** 2 * (1 + 0.6 * Math.sin(a * 5)); q.x *= k; q.z *= k; }))} />
      {Array.from({ length: N }, (_, i) => {
        if (i >= cortes) return null;
        const f = zig(i);
        const R = r0 * (1.1 - 0.26 * (f.y / h)) * 1.03;
        const tubo = (w: number, dr: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, j) => { const u = j / 13; const a = f.a * (1 - u); return V(Math.sin(a) * (R + dr), f.y + 0.2 * (1 - u) ** 1.0, Math.cos(a) * (R + dr)); })), 26, w, 8);
        return <group key={i}><Malla m={liso('#c98a5e', 0.8)} g={una(`cor${i}${r0}`, () => tubo(0.03, -0.014))} /><Malla m={savia()} g={una(`sav${i}${r0}`, () => tubo(0.012, 0.012))} /></group>;
      })}
      <Malla m={savia()} g={una(`savC${cortes}${r0}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 20 }, (_, j) => { const y = 3.0 - (j / 19) * 2.45; const R = r0 * (1.1 - 0.26 * (y / h)) * 1.03; return V(0.012 * Math.sin(y * 11), y, R + 0.012); })), 60, 0.014, 8))} />
      {Array.from({ length: 9 }, (_, i) => { const f = (t * 0.22 + i / 9) % 1; const y = 3.0 - f * 2.45; const R = r0 * (1.1 - 0.26 * (y / h)) * 1.03; return <Malla key={i} m={savia()} g={una('gotaS', () => new THREE.SphereGeometry(0.024, 14, 12).scale(0.9, 1.5, 0.7))} p={[0.012 * Math.sin(y * 11), y, R + 0.02]} />; })}
      <Malla m={liso('#8a7048', 0.95)} g={una('bolsaCh', () => mueve(new THREE.SphereGeometry(0.17, 28, 20, 0, TAU, 0.9), (q) => { q.y *= 1.25; q.z *= 0.75; q.x *= 1 + 0.06 * Math.sin(q.y * 40); }))} p={[0, 0.42, r0 * 1.1 + 0.12]} />
      <Malla m={savia()} g={una('lleB', () => new THREE.CircleGeometry(0.125, 26).rotateX(-Math.PI / 2).scale(1, 1, 0.75))} p={[0, 0.51, r0 * 1.1 + 0.12]} />
    </group>
  );
};
export const savia = () => (mats.savia ??= new THREE.MeshPhysicalMaterial({ color: '#f6f1e4', roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.6 }));
export const Zapote: React.FC<{ p?: P3; r?: P3; e?: number; medio?: boolean }> = ({ p, r, e = 1, medio = false }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla m={piel('zap', { roughness: 0.92 })} g={una(`zap${medio}`, () => pinta(new THREE.SphereGeometry(0.036, 34, 26, 0, medio ? Math.PI : TAU).scale(1, 1.08, 1), (x, y, z) => C('#6f4a28').lerp(C('#9a7044'), rnd(Math.round(x * 2500) * 7 + Math.round(y * 2500) * 3 + Math.round(z * 2500)) * 0.8)))} />
    {medio && <><mesh rotation={[0, Math.PI, 0]} scale={[1, 1.08, 1]} castShadow receiveShadow><circleGeometry args={[0.0352, 40]} /><meshPhysicalMaterial roughness={0.45} clearcoat={0.3} map={tex('zapM', 256, 256, (g) => { const q = g.createRadialGradient(128, 128, 10, 128, 128, 126); q.addColorStop(0, '#c9843f'); q.addColorStop(0.8, '#b8692c'); q.addColorStop(1, '#6b4324'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd(i) > 0.5 ? '240,190,120' : '120,60,20'},.12)`; g.fillRect(rnd(i * 3) * 256, rnd(i * 7) * 256, 3, 2); } })} /></mesh>
      {[0.5, 2.6, 4.7].map((a, i) => <Malla key={i} m={(mats.semz ??= new THREE.MeshPhysicalMaterial({ color: '#17100c', roughness: 0.2, clearcoat: 0.8 }))} g={una('semZ', () => new THREE.SphereGeometry(0.006, 14, 10).scale(0.62, 1.4, 0.4))} p={[Math.cos(a) * 0.011, Math.sin(a) * 0.011, -0.001]} r={[0, 0, a - Math.PI / 2]} />)}</>}
  </group>
);
/** bolitas o bloque de chicle */
export const Bolas: React.FC<{ p?: P3; n?: number; r?: number; e?: number; colores?: string[] }> = ({ p, n = 26, r = 0.2, e = 1, colores = ['#e9e0cc', '#e2d4b6', '#efe8d8'] }) => (
  <group position={p} scale={e}>{Array.from({ length: n }, (_, i) => { const capa = i < n * 0.62 ? 0 : i < n * 0.9 ? 1 : 2; const a = i * AUREO; const d = r * (1 - capa * 0.32) * Math.sqrt(((i * 7) % 11 + 0.5) / 11); return <Malla key={i} m={liso(colores[i % colores.length], 0.5)} g={una('bolaCh', () => new THREE.SphereGeometry(0.026, 20, 16))} p={[Math.cos(a) * d, 0.024 + capa * 0.04, Math.sin(a) * d]} s={0.9 + rnd(i) * 0.2} />; })}</group>
);

// ---------- abeja y perezoso ----------
export const Abejita: React.FC<{ p: P3; t: number; giro?: number; e?: number }> = ({ p, t, giro = 0, e = 1 }) => (
  <group position={p} rotation={[0.15, giro, 0]} scale={e}>
    <Malla m={piel('abeja', { roughness: 0.45, clearcoat: 0.5, sheen: 0.8, sheenRoughness: 0.5, sheenColor: C('#ffd890') })} g={una('abejaG', () => junta([
      pinta(new THREE.SphereGeometry(0.0062, 24, 18).scale(1, 0.95, 1.1), (_x, y) => C('#5b3a14').lerp(C('#d09a34'), suave(y, -0.002, 0.005))),
      pinta(mueve(new THREE.SphereGeometry(0.0068, 26, 22), (q) => { q.z = q.z * 1.65 - 0.0135; q.y = q.y * 0.92 - 0.0014 - (q.z + 0.0135) ** 2 * 8; }), (_x, _y, z) => (Math.sin(z * 2100) > -0.1 ? C('#1f5b3c') : C('#e0b040'))),
      pinta(new THREE.SphereGeometry(0.0045, 20, 16).scale(1.15, 1, 0.8).translate(0, -0.0008, 0.0088), () => C('#3a2a16')),
      ...[-1, 1].map((s) => pinta(new THREE.SphereGeometry(0.0021, 14, 12).scale(0.7, 1.3, 0.9).translate(s * 0.0045, 0, 0.0098), () => C('#0c0a0a'))),
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => pinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.004, -0.004, 0.003 - i * 0.004), V(s * 0.0095, -0.0062, 0.004 - i * 0.0065), V(s * 0.0085, -0.0125, 0.002 - i * 0.0075)]), 10, i === 2 ? 0.0011 : 0.0006, 6), () => C('#241a10')))),
      ...[-1, 1].map((s) => pinta(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * 0.0014, 0.0022, 0.0118), V(s * 0.004, 0.0052, 0.0165), V(s * 0.0062, 0.0036, 0.0205)]), 10, 0.0004, 5), () => C('#15100c'))),
    ]))} />
    {[-1, 1].map((s) => <group key={s} position={[s * 0.003, 0.0052, 0.001]} rotation={[0.25, 0, s * (0.35 + 0.75 * Math.sin(t * 95))]}><mesh geometry={una(`ala${s}`, () => new THREE.CircleGeometry(1, 26).scale(0.0085, 0.0036, 1).rotateX(-Math.PI / 2).translate(s * 0.0085, 0, -0.002))}><meshPhysicalMaterial color="#eaf2f4" transparent opacity={0.42} roughness={0.2} side={THREE.DoubleSide} depthWrite={false} iridescence={0.5} /></mesh></group>)}
  </group>
);
/** perezoso gigante: de pie (s entre 1.6 y 5.7) o caminando */
export const Perezoso: React.FC<{ p: P3; giro?: number; e?: number; act?: 'walk' | 'rear' | 'idle'; s: number }> = ({ p, giro = 0, e = 2.1, act = 'walk', s }) => <Animal pack="perezoso" k="brown-bear" act={act} s={s} p={p} giro={giro} escala={e} tinte={[1.5, 1.22, 0.86]} />;
export const Polvillo: React.FC<{ p: P3; t: number; n?: number; e?: number; color?: string }> = ({ p, t, n = 14, e = 0.5, color = '#ffe9a8' }) => (
  <group position={p}>{Array.from({ length: n }, (_, i) => { const f = (t * 0.25 + rnd(i)) % 1; return <sprite key={i} position={[(rnd(i * 3) - 0.5) * e, (f - 0.3) * e, (rnd(i * 5) - 0.5) * e * 0.5]} scale={e * 0.05}><spriteMaterial map={velo()} color={color} transparent opacity={0.7 * Math.sin(Math.PI * f)} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>; })}</group>
);
