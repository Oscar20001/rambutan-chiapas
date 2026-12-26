import React from 'react';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Atlante, Atlatl, adobe, BocaHoyo, Cacto, CabezaOlmeca, Collar, CopaOro, Danzante, Guacamaya, Jaula, JaulaVaras, LosaVibora, Muro, Nichos, oro, Orejera, P3, Pectoral, Penasco, Robot, Soga, Troncos } from './Ciudades3D';
import { EstandarteMaya } from './EquipoMaya';
import { Campo, Piso, piedra } from './Frutas';
import { Tropa } from './Gente';
import { Bruma, caja, Cerros, Halo, junta, Malla, Motas, Rio, TAU, Uno, V } from './Leyendas';
import { useCarga } from './ModelosReales';
import { ArbolBajo, B, en, hayPiedra, k01, liso, madera, monolito, MundoMaya, piedraMat, Selva, Serpiente, tex, traePiedra, una, Vasija } from './MundoMaya';
import { rnd, suave } from './Naturaleza';
import { Humo, Linterna, Modelo, Playa } from './Piratas';
import { Lluvia, Nubes, Pasto, SueloReal } from './Realismo';
import { Fuego } from './Tributo';

// "Ciudades perdidas de México": olmecas, Teotihuacan, Monte Albán, Tula, El Tajín y Paquimé. En metros; tomas 700 a 758
type T = { t: number; u: number; li: number; x: number };
const ANDA = 0.96; // metros por ciclo de paso
const filas = (col: number, fil: number, dx: number, dz: number, p: P3, giro = 0, sem = 0) =>
  Array.from({ length: col * fil }, (_, i) => en([p[0] + ((i % col) - (col - 1) / 2) * dx + (rnd(i * 3 + sem) - 0.5) * dx * 0.5, p[1], p[2] - Math.floor(i / col) * dz + (rnd(i * 5 + sem) - 0.5) * dz * 0.5], giro + (rnd(i * 7 + sem) - 0.5) * 0.9, 0.95 + rnd(i * 11 + sem) * 0.09, i));

// ---------- 1. olmecas ----------
const Claro: React.FC<{ t: number; tierra?: string }> = ({ t, tierra }) => (
  <>
    <Campo t={t} tierra={tierra} color="#7f8a4c" pasto={tierra ? 0 : 15000} alto={0.22} selva={30} r0={13} hueco={0.55} />
    <Bruma t={t} n={12} ancho={34} z0={-24} z1={-10} y={1.2} o={0.12} e={9} color="#e8f0e4" />
  </>
);
const Olmecas: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 700 || li === 708)
    return (
      <>
        <Claro t={t} />
        <CabezaOlmeca p={[0, -0.25, -2.4]} r={[0, li === 708 ? -0.35 : 0.12, 0.02]} e={1.12} s={li === 708 ? 3 : 0} />
        {li === 700 && <><Uno mov="observa" ciclo={t / 5} p={[-1.75, 0, -1.7]} giro={0.7} tono={0} /><Uno mov="calma" ciclo={t / 4} p={[1.85, 0, -2.1]} giro={-0.6} tono={2} /></>}
        {[[-2.8, -3.6, 0.35], [2.9, -4.2, 0.5], [-3.9, -1, 0.25]].map(([a, b, e], i) => <Penasco key={i} p={[a, -0.2, b]} e={e} s={i} r={[0, i, 0]} />)}
      </>
    );
  if (li === 701)
    return (
      <>
        <Claro t={t} />
        {Array.from({ length: 17 }, (_, i) => { const f = i < 3 ? 0 : i < 7 ? 1 : i < 12 ? 2 : 3; const [c0, n] = [[0, 3], [3, 4], [7, 5], [12, 5]][f]; return <CabezaOlmeca key={i} p={[(i - c0 - (n - 1) / 2) * 2.75 + (rnd(i) - 0.5) * 0.3, -0.15, -1.8 - f * 3.1]} r={[0, (rnd(i * 3) - 0.5) * 0.4, 0]} e={0.86 + rnd(i * 7) * 0.12 + f * 0.1} s={i % 6} />; })}
      </>
    );
  if (li === 702 || li === 703 && x < 0.42) {
    const z = -8.2;
    const a = -2.4 + u * 0.42;
    return (
      <>
        <Rio t={t} dia />
        <group position={[a, -0.3 + Math.sin(t * 1.4) * 0.025, z]} rotation={[Math.sin(t * 1.1) * 0.012, 0, Math.sin(t * 0.9) * 0.014]}>
          <Malla m={madera('#b08a5e')} g={una('balsaO', () => junta([...Array.from({ length: 13 }, (_, i) => new THREE.CylinderGeometry(0.19, 0.19, 8.4, 18).rotateZ(Math.PI / 2).translate((rnd(i) - 0.5) * 0.4, 0, (i - 6) * 0.37)), ...[-3.1, -1, 1, 3.1].map((q) => new THREE.CylinderGeometry(0.11, 0.11, 4.9, 14).rotateX(Math.PI / 2).translate(q, 0.28, 0))]))} />
          <Penasco p={[0, 0.26, 0]} e={1.12} s={2} r={[0, 0.4, 0]} />
          {[[-1.7, 1.6], [1.7, 1.6], [-1.7, -1.6], [1.7, -1.6]].map(([q, r], i) => <Soga key={i} a={[q * 1.4, 0.35, r]} b={[q * 0.25, 1.9, r * 0.25]} cae={0.04} r={0.03} />)}
          <Tropa mov="calma" ciclo={t / 4} gente={[en([-2.9, 0.2, 1.1], 1.4, 1, 1), en([2.8, 0.2, 0.9], 1.7, 1, 2)]} />
          {[[-3.0, 1.55], [2.95, 1.35]].map(([q, r], i) => <Malla key={i} m={madera('#a98256')} g={una('pertiga', () => new THREE.CylinderGeometry(0.03, 0.035, 4.2, 10))} p={[q, 0.9, r]} r={[0.14, 0, 0.16 + 0.07 * Math.sin(t * 1.1 + i)]} />)}
        </group>
      </>
    );
  }
  if (li === 703) {
    const z = -7.2 + Math.min(u, 9) * 0.16;
    return (
      <>
        <Claro t={t} tierra="#b08c62" />
        <Troncos p={[0, 0, -3.4]} n={13} w={3.6} giro={-z * 5.5} />
        <group position={[0, 0.34, z]}>
          <Malla m={madera('#9c754c')} g={una('trineo', () => junta([-0.9, -0.3, 0.3, 0.9].map((q) => caja(0.3, 0.2, 3.4, q, 0.1, 0))))} />
          <Penasco p={[0, 0.16, 0]} e={1.05} s={2} r={[0, 0.9, 0]} />
          {[-1, 1].map((s) => <Soga key={s} a={[s * 0.8, 0.3, 1.6]} b={[s * 1.25, 0.95, 4.3]} cae={0.07} r={0.026} />)}
        </group>
        <Tropa mov="carga" ciclo={(u * 0.16) / ANDA * 2} gente={[-1, 1].flatMap((s) => [0, 1].map((i) => en([s * (0.95 + i * 0.3), 0, z + 2.7 + i * 1.35], -s * 0.05, 1, i + (s > 0 ? 1 : 0))))} />
        <Tropa mov="calma" ciclo={t / 4} gente={[en([-1.95, 0, z + 0.6], 1.2, 1, 3), en([2.0, 0, z + 0.3], -1.3, 1, 1)]} />
        <Humo p={[0, 0.1, z - 1.2]} t={t} n={7} e={1.6} alto={1.4} o={0.16} color="#c9ab84" />
      </>
    );
  }
  if (li === 704) {
    const k = Math.min(2, Math.floor(x * 3));
    return (
      <>
        <Claro t={t} />
        {[0, 1, 2].map((i) => <CabezaOlmeca key={i} p={[(i - k) * 4.2 + (x * 3 - k - 0.5) * -0.35, 0, -1.6]} r={[0, 0.25 - x * 0.3, 0]} e={1.05} s={[1, 4, 3][i]} />)}
      </>
    );
  }
  if (li === 705) {
    return (
      <>
        <Claro t={t} tierra="#b99568" />
        <CabezaOlmeca p={[0, 0, -3.4]} r={[0, 0.1, 0]} e={1.12} s={0} pintada />
        <CabezaOlmeca p={[-3.4, 0, -5]} r={[0, 0.4, 0]} e={1.05} s={1} pintada /><CabezaOlmeca p={[3.5, 0, -5.2]} r={[0, -0.4, 0]} e={1.05} s={3} pintada />
        <Uno mov="observa" ciclo={t / 5} p={[-1.12, 0, -1.7]} giro={2.5} tono={1} /><Uno mov="princesa" ciclo={0} p={[0, -50, 0]} />
        <Uno mov="interprete" ciclo={t / 5} p={[1.2, 0, -1.8]} giro={-1.9} tono={2} />
        {[['#a82a1e', 0.35], ['#e0b23a', 0.7], ['#1f6f7a', 1.03]].map(([c, a], i) => <group key={i} position={[a as number, 0, -0.55 + i * 0.12]}><Vasija p={[0, 0, 0]} e={0.24} v={0} azul={false} /><mesh position={[0, 0.145, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.055, 24]} /><meshStandardMaterial color={c as string} roughness={0.3} /></mesh></group>)}
      </>
    );
  }
  if (li === 706) {
    const k = suave(x, 0.35, 0.85);
    return (
      <>
        <Campo t={t} color="#7f8a4c" pasto={20000} radio={20} alto={0.32} selva={26} r0={13} hueco={0.55} />
        <CabezaOlmeca p={[0, -1.55 + 0.25 * k, -1.9]} r={[-0.22, 0.1, 0.06]} e={1.12} s={4} />
        {Array.from({ length: 34 }, (_, i) => { const a = (i / 34) * TAU; return <Malla key={i} m={monolito('#7a5c40')} g={una(`terron${i % 4}`, () => { const g = new THREE.IcosahedronGeometry(1, 4); const q = g.attributes.position; for (let j = 0; j < q.count; j++) { const v = V(q.getX(j), q.getY(j), q.getZ(j)); v.multiplyScalar(1 + 0.2 * Math.sin(v.x * 4 + i) * Math.sin(v.y * 5 + v.z * 3)); q.setXYZ(j, v.x, v.y * 0.5, v.z); } g.computeVertexNormals(); return g; })} p={[Math.cos(a) * (1.7 + rnd(i) * 0.5), 0.02, -1.9 + Math.sin(a) * (1.5 + rnd(i * 3) * 0.5)]} s={0.28 + rnd(i * 5) * 0.3} r={[0, i, 0]} />; })}
        <Uno mov="peonF" ciclo={t / 4} p={[-2.0, 0, -1.6]} giro={0.8} tono={0} /><Uno mov="peonP" ciclo={t / 5} p={[2.2, 0, -2.0]} giro={-0.8} tono={2} />
      </>
    );
  }
  // 707: dos frente a frente
  return (
    <>
      <Claro t={t} />
      <CabezaOlmeca p={[-1.65, 0, -2.6]} r={[0, 0.5, 0]} e={1.05} s={3} /><CabezaOlmeca p={[1.65, 0, -2.6]} r={[0, -0.5, 0]} e={1.05} s={5} />
      <Uno mov="calma" ciclo={t / 4} p={[0, 0, -1.6]} giro={0} tono={1} />
    </>
  );
};

// ---------- 2. Teotihuacan ----------
const solG = () => {
  const g: THREE.BufferGeometry[] = [];
  [[112, 13, 16], [92, 12, 15], [73, 11, 14], [55, 6, 6], [45, 12, 15]].reduce((y, [w, h, ta]) => { g.push(B(w, h, w, 0, y, 0, ta), B(w - ta + 0.8, 0.5, w - ta + 0.8, 0, y + h - 0.3, 0, 0, 1.06)); return y + h; }, 0);
  const cuerpo = (n: number, y0: number, y1: number, z0: number, z1: number, w: number) => { for (let i = 0; i < n; i++) { const [y, z] = [y0 + ((y1 - y0) * i) / n, z0 + ((z1 - z0) * i) / n]; g.push(B(w, (y1 - y0) / n + 0.05, 2.4, 0, y, z - 0.6, 0, i % 2 ? 1.08 : 0.84)); } for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const [y, z] = [y0 + ((y1 - y0) * i) / 12, z0 + ((z1 - z0) * i) / 12]; g.push(B(1.6, (y1 - y0) / 12 + 1.0, (z0 - z1) / 12 + 1.6, s * (w / 2 + 0.8), y, z - 1.2, 0, 1.04)); } };
  cuerpo(40, 0, 13, 58.5, 49.5, 14); cuerpo(36, 13, 25, 47.5, 39.5, 12); cuerpo(34, 25, 36, 38, 30.5, 11); cuerpo(16, 36, 42, 28.5, 25, 10); cuerpo(36, 42, 54, 24, 16, 9);
  return junta(g);
};
export const Sol: React.FC<{ p: P3; e?: number; giro?: number; verde?: number }> = ({ p, e = 1, giro = 0, verde = 0 }) => <Malla p={p} r={[0, giro, 0]} s={e} g={una('piramSol', solG)} m={piedraMat(`#${new THREE.Color('#d9b795').lerp(new THREE.Color('#7c8450'), verde).getHexString()}`)} />;
/** basamento con talud y tablero, como los de la Calzada de los Muertos */
const Tablero: React.FC<{ p: P3; w?: number; d?: number; n?: number; giro?: number; viva?: boolean }> = ({ p, w = 14, d = 12, n = 2, giro = 0, viva = true }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <Malla m={piedraMat(viva ? '#efe2cc' : '#cbbd9c')} g={una(`tab${w}${d}${n}`, () => junta([...Array.from({ length: n }, (_, k) => { const [a, b, y] = [w - k * 2.6, d - k * 2.6, k * 2.5]; return [B(a, 1.05, b, 0, y, 0, 1.1), B(a - 0.7, 1.35, b - 0.7, 0, y + 1.0, 0, 0, 0.72), B(a - 0.2, 0.28, b - 0.2, 0, y + 1.0, 0), B(a - 0.2, 0.3, b - 0.2, 0, y + 2.2, 0, 0, 1.06), ...[-1, 1].flatMap((s) => [B(0.35, 1.2, b - 0.2, (s * (a - 0.55)) / 2, y + 1.1, 0), B(a - 0.2, 1.2, 0.35, 0, y + 1.1, (s * (b - 0.55)) / 2).translate(0, 0, 0)]).filter((_, i) => i % 2 === 0)]; }).flat(), ...Array.from({ length: n * 9 }, (_, i) => B(w * 0.3, (n * 2.5) / (n * 9) + 0.03, 0.5 + (n * 9 - i) * 0.3, 0, (i * 2.5) / 9, d / 2 - n * 1.3 + 0.25 + (n * 9 - i) * 0.15, 0, i % 2 ? 1.06 : 0.86))]))} />
    {viva && <Malla m={piedraMat('#b5402c')} g={una(`tabR${w}${d}${n}`, () => junta(Array.from({ length: n }, (_, k) => B(w - k * 2.6 - 0.62, 0.86, d - k * 2.6 - 0.62, 0, k * 2.5 + 1.3, 0))))} />}
  </group>
);
const Calzada: React.FC<{ t: number; viva?: boolean; gente?: boolean }> = ({ t, viva = true }) => (
  <>
    {viva ? <Piso radio={230} rep={90} color="#cdb796" losa /> : <SueloReal radio={230} rep={80} color="#c9c08e" />}
    <Cerros color="#33523f" z={-190} />
    {[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => <Tablero key={`${s}${i}`} p={[s * 15.5, 0, -6 - i * 17]} giro={-s * Math.PI / 2} n={i % 2 ? 2 : 3} viva={viva} />))}
    <Nubes t={t} n={9} altura={52} dist={190} ancho={300} opacidad={0.9} />
  </>
);
const serpFachada = () => {
  const g: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) { const [y, z] = [k * 2.6, -k * 1.7]; g.push(B(34, 1.0, 3, 0, y, z - 1.5, 0.5), B(34, 1.5, 3, 0, y + 1.0, z - 1.7, 0, 0.75), B(34.4, 0.28, 3.4, 0, y + 1.0, z - 1.55), B(34.4, 0.32, 3.4, 0, y + 2.35, z - 1.55, 0, 1.06)); }
  for (let i = 0; i < 26; i++) g.push(B(5, 0.42, 1 + (26 - i) * 0.27, 0, i * 0.4, -5.4 + (1 + (26 - i) * 0.27) / 2, 0, i % 2 ? 1.06 : 0.85));
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) g.push(B(1, 1.2, 1.5 + (13 - i) * 0.54, s * 3, i * 0.8, -5.4 + (1.5 + (13 - i) * 0.54) / 2, 0, 1.03));
  return junta(g);
};
const FachadaSerpientes: React.FC<{ t: number }> = () => (
  <group>
    <Malla m={piedraMat('#dcc7a6')} g={una('serpF', serpFachada)} />
    {[0, 1, 2].flatMap((k) => [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => (i % 2
      ? <Malla key={`${k}${s}${i}`} p={[s * (4.7 + i * 2.5), 1.75 + k * 2.6, 0.02 - k * 1.7]} m={monolito('#dccaa8')} g={una('tlalocS', () => junta([caja(1.2, 1.1, 0.4), ...[-0.28, 0.28].map((q) => new THREE.TorusGeometry(0.2, 0.07, 12, 32).translate(q, 0.12, 0.24)), ...[-0.42, -0.21, 0, 0.21, 0.42].map((q) => caja(0.13, 0.26, 0.16, q, -0.36, 0.22))]))} />
      : <Serpiente key={`${k}${s}${i}`} p={[s * (4.7 + i * 2.5), 1.15 + k * 2.6, 0.5 - k * 1.7]} e={0.62} />))))}
  </group>
);
/** túnel con polvo de pirita que centellea */
const Tunel: React.FC<{ t: number; brillo?: number }> = ({ t, brillo = 1 }) => {
  const g = una('tunelT', () => { const q = new THREE.CylinderGeometry(1.75, 1.75, 30, 90, 160, true).rotateX(Math.PI / 2); const a = q.attributes.position; const uv = q.attributes.uv; for (let i = 0; i < a.count; i++) { const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)]; const an = Math.atan2(y, x); const k = 1 + 0.07 * Math.sin(an * 5 + z * 1.7) * Math.sin(z * 2.3 + an) + 0.035 * Math.sin(an * 13 + z * 5) + 0.02 * rnd(i); a.setXYZ(i, x * k, Math.max(-0.9 + 0.03 * Math.sin(x * 9 + z * 4), y * k), z - 11); uv.setXY(i, an * 1.1, z * 0.55); } q.computeVertexNormals(); return q; });
  return (
    <>
      <mesh geometry={g} receiveShadow><meshStandardMaterial map={monolito('#ffffff').map} bumpMap={monolito('#ffffff').bumpMap} bumpScale={2.6} color="#7d5f46" roughness={0.95} side={THREE.BackSide} /></mesh>
      <mesh position={[0, 0, -24]}><circleGeometry args={[3, 40]} /><meshStandardMaterial map={monolito('#ffffff').map} color="#2a1c12" roughness={1} /></mesh>
      {Array.from({ length: 260 }, (_, i) => { const an = -0.45 + rnd(i) * (Math.PI + 0.9); const z = 2 - rnd(i * 3) * 15; const o = brillo * Math.max(0, Math.sin(t * (1.2 + rnd(i * 5) * 2.4) + i * 2.4)) ** 5; return o < 0.03 ? null : <sprite key={i} position={[Math.cos(an) * 1.6, Math.sin(an) * 1.6, z]} scale={0.05 + rnd(i * 7) * 0.075}><spriteMaterial map={tex('chispaT', 64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,240,200,.75)'); r.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); })} color={rnd(i * 9) > 0.4 ? '#fff1c8' : '#cfe4ff'} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>; })}
    </>
  );
};
const Teoti: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 710 || li === 719)
    return (
      <>
        <Calzada t={t} />
        <Sol p={[0, 0, -128]} />
        <Tropa mov="marcha" lod={1} ciclo={(u * 1.1) / 1.35} gente={filas(3, 3, 1.6, 2.2, [-2.6, 0, -5 + u * 1.1], 0, 2).map((q) => q)} />
        <Tropa mov="calma" lod={1} ciclo={t / 4} gente={filas(6, 9, 2.3, 4.6, [1, 0, -12], 0, 7)} />
        <Tropa mov="carga" lod={1} ciclo={(u * 0.7) / ANDA} gente={filas(2, 7, 2.2, 5.5, [4.4, 0, -4 - u * 0.7], Math.PI, 9)} />
        {li === 710 && <Uno mov="interprete" ciclo={t / 5} p={[-1.0, 0, -0.9]} giro={0.5} tono={2} />}
        {[-1, 1].flatMap((s) => [0, 1, 2].map((i) => <EstandarteMaya key={`${s}${i}`} t={t + i} position={[s * 6.8, 0, -7 - i * 14]} v={i % 2 ? 1 : 0} escala={1.2} />))}
      </>
    );
  if (li === 711)
    return (
      <>
        <Piso radio={230} rep={90} color="#cdb796" losa /><Cerros color="#33523f" z={-190} />
        <Sol p={[0, 0, -92]} />
        {[-1, 1].map((s) => <Tablero key={s} p={[s * 19, 0, -20]} n={2} w={16} giro={-s * 0.5} />)}
        <Tropa mov="calma" lod={2} ciclo={t / 4} gente={filas(18, 9, 1.8, 2.6, [0, 0, -9], Math.PI, 3)} />
        <Uno mov="observa" ciclo={t / 5} p={[-0.9, 0, -1.5]} giro={2.9} tono={1} /><Uno mov="calma" ciclo={t / 4} p={[0.9, 0, -2.0]} giro={-2.8} tono={2} />
        <Nubes t={t} n={8} altura={70} dist={190} ancho={300} opacidad={0.9} />
      </>
    );
  if (li === 712 || li === 718)
    return (
      <>
        <Calzada t={t} viva={false} />
        <Sol p={[0, -1.5, -118]} verde={0.55} />
        <Pasto n={16000} radio={16} alto={0.4} centro={[0, 0, -7]} hueco={0} />
        {[[-7, -12, 1], [7.5, -18, 1.2], [-6, -32, 1.3], [5, -44, 1.4], [-9, -4, 0.8], [11, -8, 0.9]].map(([a, c, e], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 3 + 1} escala={e} />)}
        <Bruma t={t} n={16} ancho={44} z0={-40} z1={-10} y={1.4} o={0.2} e={12} color="#e9e2d2" />
        {li === 712 ? <><Tropa mov="aguilaV" lod={0} ciclo={t / 3.4} gente={[en([-1.35, 0, -1.8], 2.7, 1)]} /><Tropa mov="jaguarV" lod={0} ciclo={t / 3.6} gente={[en([1.45, 0, -2.2], -2.75, 1)]} /><Uno mov="calma" ciclo={t / 4} p={[0.1, 0, -2.9]} giro={Math.PI} tono={1} /></> : <Uno mov="calma" ciclo={t / 4} p={[-0.8, 0, -2.2]} giro={2.8} tono={1} />}
      </>
    );
  if (li === 713) {
    const k = suave(x, 0.42, 0.62);
    return (
      <>
        <SueloReal radio={170} rep={60} color="#a79a72" /><Pasto n={9000} radio={11} alto={0.2} centro={[0, 0, -2]} hueco={1.6} />
        <group position={[0, 0, -9]}><FachadaSerpientes t={t} /></group>
        <Cerros color="#4c5f60" z={-140} />
        <BocaHoyo p={[0, 0.03, -2.2]} e={Math.max(0.001, k * 1.12)} />
        {Array.from({ length: 54 }, (_, i) => { const a = (i / 54) * TAU; return <Malla key={i} m={monolito('#6d543c')} g={una(`terron${i % 4}`, () => { const g = new THREE.IcosahedronGeometry(1, 4); const q = g.attributes.position; for (let j = 0; j < q.count; j++) { const v = V(q.getX(j), q.getY(j), q.getZ(j)); v.multiplyScalar(1 + 0.2 * Math.sin(v.x * 4 + i) * Math.sin(v.y * 5 + v.z * 3)); q.setXYZ(j, v.x, v.y * 0.5, v.z); } g.computeVertexNormals(); return g; })} p={[Math.cos(a) * (1.02 + rnd(i) * 0.2) * k, -0.2 + 0.2 * k, -2.2 + Math.sin(a) * (1.02 + rnd(i * 3) * 0.2) * k]} s={0.12 + rnd(i * 5) * 0.17} r={[0, i, 0]} />; })}
        <Lluvia t={t} fuerza={1} radio={9} n={900} suelo={0} centro={V(0, 0, -2)} />
      </>
    );
  }
  if (li === 714)
    return (
      <>
        <Tunel t={t} />
        <Robot p={[0.1, -0.88, -2.0 - Math.min(u, 10) * 0.12]} giro={0.45} t={t} e={1.25} />
        <spotLight position={[0.1, 0, -1.2]} target-position={[0, 0, -12]} color="#ffe6b8" intensity={60} distance={18} angle={0.9} penumbra={0.8} />
        <pointLight position={[0.4, 0.8, 1]} color="#ffc98a" intensity={7} distance={7} /><pointLight position={[0, 0.4, -6]} color="#ffd9a0" intensity={12} distance={9} />
        <Motas t={t} n={26} caja={[2.4, 2, 7]} p={[0, -0.6, -4]} color="#ffe2b0" e={0.018} sube={0.01} />
      </>
    );
  if (li === 715)
    return (
      <>
        <Tunel t={t} brillo={0.8} />
        {/* paisaje en miniatura: cerritos y charcos de mercurio */}
        <mesh position={[0, -0.86, -2]} receiveShadow castShadow geometry={una('mini', () => { const g = new THREE.PlaneGeometry(3.6, 6, 180, 260).rotateX(-Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [q, z] = [a.getX(i), a.getZ(i)]; const h = 0.13 * Math.sin(q * 3.1 + 1) * Math.sin(z * 2.6 + 0.5) + 0.07 * Math.sin(q * 6.7 + z * 3) + 0.025 * Math.sin(q * 17) * Math.sin(z * 15) + 0.09; a.setY(i, h); } g.computeVertexNormals(); return g; })}><meshStandardMaterial map={monolito('#ffffff').map} bumpMap={monolito('#ffffff').bumpMap} bumpScale={2} color="#a07a56" roughness={0.95} /></mesh>
        <mesh position={[0, -0.8, -2]} geometry={una('merc', () => { const g = new THREE.PlaneGeometry(3.5, 5.9, 120, 180).rotateX(-Math.PI / 2); return g; })} onUpdate={(m) => { const a = (m.geometry as THREE.BufferGeometry).attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, 0.0025 * Math.sin(a.getX(i) * 9 + t * 1.6) * Math.sin(a.getZ(i) * 8 - t * 1.2)); a.needsUpdate = true; (m.geometry as THREE.BufferGeometry).computeVertexNormals(); }}><meshPhysicalMaterial color="#dfe6ec" metalness={1} roughness={0.06} envMapIntensity={2.2} /></mesh>
        {[[-0.75, -3.4], [0.75, -3.6]].map(([a, c], i) => <Malla key={i} p={[a, -0.72, c]} r={[0, -a * 0.4, 0]} s={0.62} m={monolito('#5f8f70')} g={una('idolo', () => junta([
          // falda, torso y brazos pegados, cara ancha con orejeras y tocado, como las figuras de piedra verde de la ciudad
          ...[-0.12, 0.12].map((q) => new THREE.CapsuleGeometry(0.105, 0.26, 10, 24).translate(q, 0.17, 0)),
          new THREE.CylinderGeometry(0.235, 0.29, 0.3, 40).scale(1, 1, 0.72).translate(0, 0.42, 0),
          new THREE.TorusGeometry(0.225, 0.03, 14, 48).rotateX(Math.PI / 2).scale(1, 1, 0.74).translate(0, 0.58, 0),
          new THREE.SphereGeometry(0.29, 40, 30).scale(1, 0.95, 0.68).translate(0, 0.76, 0),
          ...[-1, 1].flatMap((q) => [new THREE.CapsuleGeometry(0.07, 0.24, 10, 20).rotateZ(q * 0.16).translate(q * 0.29, 0.76, 0.03), new THREE.CapsuleGeometry(0.058, 0.2, 10, 20).rotateZ(q * 1.35).translate(q * 0.17, 0.6, 0.18), new THREE.CylinderGeometry(0.075, 0.075, 0.06, 28).rotateX(Math.PI / 2).translate(q * 0.285, 1.16, 0.05), new THREE.TorusGeometry(0.045, 0.016, 12, 24).translate(q * 0.285, 1.16, 0.09), new THREE.SphereGeometry(0.05, 20, 14).scale(1.25, 0.5, 0.5).translate(q * 0.1, 1.2, 0.205), new THREE.CapsuleGeometry(0.016, 0.11, 8, 14).rotateZ(Math.PI / 2 - q * 0.12).translate(q * 0.1, 1.255, 0.2)]),
          new THREE.TorusGeometry(0.19, 0.035, 14, 44).rotateX(1.25).scale(1.1, 1, 0.85).translate(0, 0.94, 0.05),
          new THREE.SphereGeometry(0.27, 44, 32).scale(1, 0.86, 0.76).translate(0, 1.17, 0),
          new THREE.CapsuleGeometry(0.032, 0.1, 10, 18).rotateX(-0.2).translate(0, 1.165, 0.215), new THREE.SphereGeometry(0.052, 20, 14).scale(1.1, 0.6, 0.7).translate(0, 1.115, 0.215),
          new THREE.CapsuleGeometry(0.02, 0.1, 8, 14).rotateZ(Math.PI / 2).translate(0, 1.055, 0.185), new THREE.CapsuleGeometry(0.02, 0.085, 8, 14).rotateZ(Math.PI / 2).translate(0, 1.02, 0.178),
          new THREE.CylinderGeometry(0.265, 0.25, 0.13, 44).scale(1, 1, 0.8).translate(0, 1.38, 0), new THREE.CylinderGeometry(0.2, 0.25, 0.07, 44).scale(1, 1, 0.8).translate(0, 1.47, 0)]))} />)}
        <pointLight position={[-0.7, 0.9, -0.6]} color="#ffd296" intensity={9} distance={7} /><pointLight position={[0.9, 0.7, -3.4]} color="#9fc8ff" intensity={7} distance={6} />
        <Halo p={[0, -0.5, -3.6]} e={1.6} color="#cfe0ff" o={0.16} />
      </>
    );
  if (li === 716)
    return (
      <>
        <Piso radio={170} rep={70} color="#cdb796" losa /><Cerros color="#33523f" z={-140} />
        <group position={[-4.8, 0, -4.4]}><FachadaSerpientes t={t} /></group>
        <Uno mov="observa" ciclo={t / 5} p={[1.7, 0, -1.6]} giro={2.7} tono={1} />
        <Nubes t={t} n={7} altura={52} dist={170} ancho={260} opacidad={0.9} />
      </>
    );
  // 717
  return (
    <>
      <Calzada t={t} /><Sol p={[0, 0, -110]} />
      <Uno mov="interprete" ciclo={t / 5} p={[-0.75, 0, -1.6]} giro={0.35} tono={1} /><Uno mov="calma" ciclo={t / 4} p={[0.75, 0, -1.9]} giro={-0.35} tono={2} />
    </>
  );
};

// ---------- 3. Monte Albán ----------
const altCerro = (x: number, z: number, corta: boolean) => {
  const d = Math.hypot(x / 1.35, z); const an = Math.atan2(z, x); const k = suave(d, 6, 46);
  const lomos = 0.13 * Math.sin(an * 7 + 1 + d * 0.012) + 0.07 * Math.sin(an * 16 + d * 0.03) + 0.03 * Math.sin(an * 34 + d * 0.05);
  const y = 80 * Math.exp(-((d / 60) ** 2)) * (1 + k * lomos) + 5 * Math.sin(x * 0.028 + 1) * Math.cos(z * 0.031) + 1.5 * Math.sin(x * 0.17 + z * 0.06) * Math.sin(z * 0.15) + 0.7 * Math.sin(x * 0.41) * Math.sin(z * 0.37 + x * 0.1);
  return corta ? Math.min(y, 52) : y;
};
const cerroG = (corta: boolean) => {
  const g = new THREE.PlaneGeometry(420, 300, 420, 300).rotateX(-Math.PI / 2);
  const a = g.attributes.position; const c = new Float32Array(a.count * 3); const k = new THREE.Color();
  for (let i = 0; i < a.count; i++) {
    const [x, z] = [a.getX(i), a.getZ(i)]; const y = altCerro(x, z, corta); a.setY(i, y);
    const an = Math.atan2(z, x); const m = 0.5 + 0.5 * Math.sin(an * 7 + 1 + Math.hypot(x / 1.35, z) * 0.012);
    const pen = Math.abs(altCerro(x + 1.5, z, corta) - y) + Math.abs(altCerro(x, z + 1.5, corta) - y);
    const mancha = 0.5 + 0.22 * Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.27 - x * 0.12) + 0.5 * (rnd(i * 3) - 0.5); // pasto a manchones
    k.set('#3b5226').lerp(new THREE.Color('#857a45'), suave(0.1 + 0.4 * m + 0.4 * mancha, 0.2, 0.95) * 0.75).lerp(new THREE.Color('#7d6a4c'), 0.6 * suave(pen, 2.2, 3.6)).multiplyScalar(0.72 + 0.3 * rnd(i));
    if (corta && y >= 51.9) k.set('#d9ceb4');
    c.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
};
/** monte bajo: miles de copas chicas, cada una con su verde, más tupidas en las cañadas */
const Monte: React.FC<{ corta: boolean }> = ({ corta }) => {
  const m = React.useMemo(() => {
    // copa de hojas sueltas alrededor de un centro oscuro, con tronco corto: de lejos se lee como árbol, no como bola
    const pos: number[] = []; const nor: number[] = []; const col: number[] = [];
    const tri = (q: THREE.Vector3[], n: THREE.Vector3[], v: number[]) => q.forEach((a, h) => { pos.push(a.x, a.y, a.z); nor.push(n[h].x, n[h].y, n[h].z); col.push(v[0], v[1], v[2]); });
    const nucleo = new THREE.IcosahedronGeometry(0.62, 1).attributes.position;
    for (let h = 0; h < nucleo.count; h += 3) { const q = [0, 1, 2].map((d) => V(nucleo.getX(h + d), nucleo.getY(h + d) * 0.75, nucleo.getZ(h + d))); tri(q, q.map((a) => a.clone().normalize()), [0.3, 0.32, 0.26]); }
    for (let h = 0; h < 84; h++) {
      const y = 1 - ((h + 0.5) / 84) * 1.75; const w = Math.sqrt(1 - Math.min(1, y * y)); const an = h * 2.39996;
      const gajo = 0.72 + 0.34 * rnd(h * 7) + 0.14 * Math.sin(an * 3 + y * 4);
      const n = V(Math.cos(an) * w, y, Math.sin(an) * w); const c = n.clone().multiplyScalar(gajo); c.y *= 0.8;
      const lado = V(rnd(h) - 0.5, rnd(h * 3) - 0.5, rnd(h * 5) - 0.5).cross(n).normalize(); const alto = lado.clone().cross(n).normalize().multiplyScalar(0.27); lado.multiplyScalar(0.2);
      const borde = n.clone().multiplyScalar((rnd(h * 11) - 0.5) * 0.34); const v = (0.5 + 0.55 * suave(y, -0.6, 0.8)) * (0.78 + 0.44 * rnd(h * 13));
      const [a, b, d, f] = [c.clone().sub(alto).sub(borde), c.clone().add(lado), c.clone().add(alto).add(borde), c.clone().sub(lado)];
      tri([a, b, d], [n, n, n], [v, v, v]); tri([a, d, f], [n, n, n], [v * 0.92, v * 0.92, v * 0.92]);
    }
    for (let h = 0; h < 5; h++) { const [a, b] = [(h / 5) * TAU, ((h + 1) / 5) * TAU]; const q = [V(Math.cos(a) * 0.09, -1.15, Math.sin(a) * 0.09), V(Math.cos(b) * 0.09, -1.15, Math.sin(b) * 0.09), V(0, -0.2, 0)]; tri(q, [V(Math.cos(a), 0, Math.sin(a)), V(Math.cos(b), 0, Math.sin(b)), V(0, 1, 0)], [0.62, 0.42, 0.34]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const pts: [number, number, number, number][] = [];
    for (let i = 0; i < 26000 && pts.length < 11000; i++) {
      const [x, z] = [(rnd(i * 3 + 1) - 0.5) * 220, -8 + rnd(i * 5 + 2) * 100]; const y = altCerro(x, z, corta);
      const ralo = 0.42 + 0.4 * Math.sin(Math.atan2(z, x) * 7 + 1 + Math.hypot(x / 1.35, z) * 0.012);
      const mata = i % 2 === 1; // una de cada dos es mata baja, que llena los claros
      if ((corta && y > 51.4) || (!mata && rnd(i * 7) < ralo)) continue;
      pts.push([x, y, z, mata ? 0.22 + 0.3 * rnd(i * 11) : 0.6 + 0.85 * rnd(i * 11) ** 2]);
    }
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), pts.length); const k = new THREE.Color();
    pts.forEach(([x, y, z, e], i) => { im.setMatrixAt(i, new THREE.Matrix4().compose(V(x, y + e * 0.95, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0)), V(e * (0.85 + rnd(i) * 0.4), e, e))); im.setColorAt(i, k.set(['#5d7a38', '#6f8a40', '#4a6630', '#7f9148'][i % 4]).multiplyScalar(0.8 + 0.4 * rnd(i * 13))); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
  }, [corta]);
  return <primitive object={m} />;
};
const Cerro: React.FC<{ p: P3; corta?: boolean; e?: number }> = ({ p, corta = true, e = 1 }) => (
  <group position={p} scale={e}>
    <mesh geometry={una(`cerroM${corta}`, () => cerroG(corta))} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={1} /></mesh>
    <Monte corta={corta} />
  </group>
);
/** valle de Oaxaca visto desde arriba, para que se note la altura */
const Valle: React.FC<{ t: number; y?: number }> = ({ t, y = -46 }) => (
  <group position={[0, y, 0]}>
    <mesh receiveShadow geometry={una('valleO', () => { const g = new THREE.PlaneGeometry(700, 420, 200, 120).rotateX(-Math.PI / 2).translate(0, 0, -230); const a = g.attributes.position; const c = new Float32Array(a.count * 3); const k = new THREE.Color(); for (let i = 0; i < a.count; i++) { const [x, z] = [a.getX(i), a.getZ(i)]; const m = suave(-z, 250, 420); a.setY(i, m * (62 + 30 * Math.sin(x * 0.021 + 1) + 14 * Math.sin(x * 0.053) + 7 * Math.sin(x * 0.13 + z * 0.05) + 4 * Math.abs(Math.sin(x * 0.19 - z * 0.07)))); const q = rnd(Math.floor(x / 16) * 13 + Math.floor(z / 11) * 7); k.set(q > 0.66 ? '#8c9a50' : q > 0.33 ? '#b59d62' : '#6d8446').lerp(new THREE.Color('#2c4a38'), m * 0.8 + suave(-z, 80, 380) * 0.15); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })}><meshStandardMaterial vertexColors roughness={1} /></mesh>
    <Bruma t={t} n={14} ancho={260} z0={-230} z1={-90} y={14} o={0.28} e={52} color="#eef2f2" />
  </group>
);
const Basamento: React.FC<{ p: P3; w?: number; d?: number; n?: number; giro?: number; templo?: boolean }> = ({ p, w = 20, d = 12, n = 3, giro = 0, templo = true }) => (
  <Malla p={p} r={[0, giro, 0]} m={piedraMat('#efe6d2')} g={una(`basO${w}|${d}|${n}|${templo}`, () => junta([...Array.from({ length: n }, (_, k) => [B(w - k * 2.2, 1.5, d - k * 2.2, 0, k * 1.5, 0, 0.8), B(w - k * 2.2 - 0.5, 0.3, d - k * 2.2 - 0.5, 0, k * 1.5 + 1.22, 0, 0, 1.08)]).flat(), ...Array.from({ length: n * 6 }, (_, i) => B(w * 0.42, 0.27, 0.5 + (n * 6 - i) * 0.32, 0, i * 0.25, d / 2 - n * 1.1 + (0.5 + (n * 6 - i) * 0.32) / 2, 0, i % 2 ? 1.05 : 0.86)), ...[-1, 1].map((s) => B(1.1, n * 1.5 + 0.2, n * 1.25, s * (w * 0.21 + 0.5), 0, d / 2 - n * 1.1 + n * 0.6, 0.6, 1.02)), ...(templo ? [B(w * 0.42, 2.6, d * 0.36, 0, n * 1.5, -d * 0.08), B(w * 0.46, 0.5, d * 0.42, 0, n * 1.5 + 2.6, -d * 0.08, -0.4, 1.06), B(w * 0.14, 1.9, 0.2, 0, n * 1.5, d * 0.1 + 0.02, 0, 0.12)] : [])]))} />
);
const PlazaAlban: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Valle t={t} />
    <Piso radio={62} rep={36} color="#f0e8d6" losa />
    {[-1, 1].flatMap((s) => [0, 1, 2].map((i) => <Basamento key={`${s}${i}`} p={[s * 19, 0, -8 - i * 17]} giro={-s * Math.PI / 2} w={15} n={2 + (i % 2)} />))}
    <Basamento p={[0, 0, -58]} w={36} d={18} n={5} /><Basamento p={[0, 0, -30]} w={12} d={9} n={2} />
    <Nubes t={t} n={9} altura={40} dist={190} ancho={300} opacidad={0.9} />
  </>
);
/** cámara de piedra de la tumba, con nichos */
const Tumba: React.FC<{ t: number; luz?: number }> = ({ t, luz = 1 }) => (
  <>
    <Malla m={piedraMat('#b89b78')} g={una('tumba7', () => junta([B(5, 0.2, 8, 0, -0.2, -2), ...[-1, 1].map((s) => B(0.6, 2.5, 8, s * 1.8, 0, -2)), B(4.2, 2.5, 0.6, 0, 0, -5), ...Array.from({ length: 9 }, (_, i) => B(2.1, 0.26, 0.86, -0.88, 2.4, 1.4 - i * 0.88, 0, 0.7 + 0.14 * (i % 3)).toNonIndexed().applyMatrix4(new THREE.Matrix4().makeRotationZ(0).setPosition(0, 0, 0))), ...Array.from({ length: 9 }, (_, i) => B(2.1, 0.26, 0.86, 0.88, 2.4, 1.4 - i * 0.88, 0, 0.75 + 0.12 * (i % 2))), B(3.2, 0.42, 0.9, 0, 0, -4.2, 0, 0.92), ...[-1, 1].map((s) => B(0.7, 0.42, 3, s * 1.2, 0, -2.6, 0, 0.88))]))} />
    <Motas t={t} n={34} caja={[3, 2.2, 5]} p={[0, 0, -2]} color="#ffdf9e" e={0.016} sube={0.012} />
    <pointLight position={[0.5, 1.5, 0.4]} color="#ffbf70" intensity={9 * luz} distance={8} /><pointLight position={[-0.5, 1.3, -3]} color="#ffb060" intensity={6 * luz} distance={6} />
  </>
);
const Tesoro: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pectoral p={[0, 0.72, -4.05]} r={[-0.1, 0, 0]} e={0.95} />
    {[[-0.75, -3.95, 0], [0.78, -3.95, 1], [-0.62, -4.4, 0], [0.55, -4.42, 0]].map(([a, c, k], i) => <CopaOro key={i} p={[a, 0.42, c]} e={1.5} m={k ? 'jade' : 'oro'} />)}
    {[[-1.2, -1.8, 'oro'], [1.2, -1.9, 'turquesa'], [-1.2, -2.6, 'jade'], [1.2, -2.8, 'oro'], [-1.15, -3.4, 'turquesa'], [1.18, -3.5, 'jade']].map(([a, c, k], i) => <Collar key={i} p={[a as number, 0.42, c as number]} e={1.15} m={k as 'oro'} r={[0, i, 0]} />)}
    {[-0.95, -0.42, 0.42, 1.0].map((a, i) => <Orejera key={i} p={[a, 0.5, -3.78]} r={[-0.25, 0, 0]} e={0.95} />)}
    {Array.from({ length: 70 }, (_, i) => <Malla key={i} m={i % 5 ? oro() : liso('#1f8a57', 0.2)} g={una('cuentaT', () => new THREE.SphereGeometry(0.02, 12, 10))} p={[(rnd(i) - 0.5) * 1.7, 0.02, -2.6 + (rnd(i * 3) - 0.5) * 2.2]} />)}
    {[[0.1, 1.25, -3.8], [-0.7, 0.75, -3.8], [0.8, 0.7, -3.8], [1.2, 0.5, -2.7]].map(([a, b, c], i) => <Halo key={i} p={[a, b, c]} e={0.3 * Math.max(0, Math.sin(t * 2.1 + i * 1.7)) ** 6 + 0.001} color="#fff0c0" o={0.95} />)}
  </>
);
const Alban: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 720 || li === 728) {
    const k = li === 728 ? 0 : suave(x, 0.5, 0.62);
    return (
      <>
        <SueloReal radio={260} rep={90} color="#b9b07c" /><Pasto n={13000} radio={14} alto={0.24} centro={[0, 0, -4]} hueco={0} />
        <Cerro p={[0, -3, -135]} corta={li === 728 || k > 0} />
        {k > 0 && k < 1 && <group position={[0, 49 + k * 40, -135]}><Humo p={[0, 0, 0]} t={t} n={12} e={26} alto={16} o={0.5 * (1 - k)} color="#d9c7a4" /></group>}
        {(li === 728 || k > 0.5) && <group position={[0, 49, -135]} scale={1.5}>{[-20, -7, 7, 20].map((a, i) => <Basamento key={a} p={[a, 0, 4]} w={10} d={8} n={2 + (i % 2)} />)}</group>}
        {[[-11, -16, 1.2], [12, -19, 1.3], [-20, -34, 1.5], [22, -38, 1.6]].map(([a, c, e], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 4 + 1} escala={e} />)}
        <Uno mov="observa" ciclo={t / 5} p={[-0.9, 0, -1.9]} giro={2.8} tono={1} /><Uno mov="calma" ciclo={t / 4} p={[0.95, 0, -2.3]} giro={-2.8} tono={2} />
        <Nubes t={t} n={8} altura={90} dist={210} ancho={320} opacidad={0.9} />
      </>
    );
  }
  if (li === 721)
    return (
      <>
        <Valle t={t} /><Piso radio={46} rep={22} color="#c3a67c" />
        {piedra('obraA', 46, (i) => ({ p: [(rnd(i) - 0.5) * 26, 0.1, -6 - rnd(i * 3) * 18], e: [0.3 + rnd(i * 5) * 0.7, 0.25 + rnd(i * 7) * 0.5, 0.3 + rnd(i * 9) * 0.6] }), '#b7a686')}
        <Basamento p={[-9, 0, -20]} w={13} n={2} templo={false} />
        <Tropa mov="carga" ciclo={(u * 0.75) / ANDA} gente={[0, 1, 2].map((i) => en([-1.5 + i * 0.3, 0, -5.6 - i * 1.9 + u * 0.75], 0.05, 1, i))} />
        <Tropa mov="carga" lod={1} ciclo={(u * 0.75) / ANDA + 0.4} gente={filas(1, 7, 1, 2.4, [3.4, 0, -5 - u * 0.75], Math.PI, 5)} />
        <Uno mov="observa" ciclo={t / 5} p={[1.3, 0, -2.8]} giro={-2.6} tono={1} />
        <Tropa mov="calma" lod={1} ciclo={t / 4} gente={filas(6, 3, 3, 3, [2, 0, -14], 0, 8)} />
        <Humo p={[1, 0, -7]} t={t} n={9} e={3} alto={2.6} o={0.14} color="#d6bd94" />
        <Nubes t={t} n={8} altura={40} dist={190} ancho={300} opacidad={0.9} />
      </>
    );
  if (li === 722)
    return (
      <>
        <PlazaAlban t={t} />
        <Tropa mov="calma" lod={1} ciclo={t / 4} gente={filas(9, 6, 2.6, 4, [0, 0, -8], 0, 4)} />
        <Tropa mov="marcha" lod={1} ciclo={(u * 1.1) / 1.35} gente={filas(2, 4, 1.7, 2.1, [-4.5, 0, -8 + u * 1.1], 0, 2)} />
        {[-1, 1].map((s) => <EstandarteMaya key={s} t={t + s} position={[s * 4.6, 0, -11]} v={s > 0 ? 1 : 0} escala={1.2} />)}
      </>
    );
  if (li === 723 || li === 724 || li === 729) { // 729: recorrido por la fila entera
    const k = li === 724 ? suave(x, 0.35, 0.5) : 0;
    return (
      <>
        <Piso radio={170} rep={70} color="#cdb48c" /><Cerros color="#3a5a42" z={-140} />
        <Malla m={piedraMat('#d8caae')} g={una('muroD', () => junta([B(30, 4.2, 4, 0, 0, -5.4, 0.7), B(30, 0.4, 4, 0, 4.2, -5.5, 0, 1.06)]))} />
        {(li === 729 ? [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6] : [-2, -1, 0, 1, 2]).map((i) => <Danzante key={i} p={[i * 1.75, 0, -3.1]} e={1.45} s={((i + 3) % 5 + 5) % 5 + 1} />)}
        {li === 724 && k > 0.02 && <><Tropa mov="cautivo" ciclo={t / 4.4} gente={[en([-0.75, 0, -1.2], 0.25, 1, 1), en([0.75, 0, -1.35], -0.2, 1, 2)]} /><Tropa mov="guardia" ciclo={t / 4} gente={[en([-2.2, 0, -1.9], 0.5, 1, 0), en([2.2, 0, -1.9], -0.5, 1, 3)]} /></>}
        {li === 723 && <Uno mov="cano" ciclo={t / 5} p={[1.7, 0, -1.7]} giro={-2.4} tono={1} />}
        <Pasto n={3000} radio={7} alto={0.14} centro={[0, 0, 1]} hueco={0} /><Nubes t={t} n={6} altura={48} dist={170} ancho={260} opacidad={0.88} />
      </>
    );
  }
  if (li === 725)
    return (
      <>
        <Tumba t={t} luz={0.35 + 0.65 * suave(x, 0.35, 0.7)} />
        <Uno mov="cano" ciclo={t / 5} p={[-0.45, 0, -1.7]} giro={0.45} tono={1} /><Uno mov="peonF" ciclo={t / 4.5} p={[0.75, 0, -2.4]} giro={-0.3} tono={2} />
        <Linterna p={[0.15, 0, -1.0]} t={t} luz={9} />
        {[-1.2, 1.2].map((a) => <Collar key={a} p={[a, 0.42, -2.6]} e={1.1} />)}
      </>
    );
  if (li === 726) return <><Tumba t={t} /><Tesoro t={t} /></>;
  // 727
  return <><Tumba t={t} /><Tesoro t={t} /><Uno mov="peonP" ciclo={t / 5} p={[-0.85, 0, -1.6]} giro={2.6} tono={1} /></>;
};

// ---------- 4. Tula ----------
const PiramideB: React.FC<{ templo?: boolean }> = ({ templo }) => (
  <>
    <Malla m={piedraMat('#dcc3a0')} g={una('pirB', () => junta([...Array.from({ length: 5 }, (_, k) => [B(38 - k * 3.4, 1.9, 38 - k * 3.4, 0, k * 1.9, 0, 0.9), B(37.4 - k * 3.4, 0.35, 37.4 - k * 3.4, 0, k * 1.9 + 1.55, 0, 0, 1.07)]).flat(), ...Array.from({ length: 30 }, (_, i) => B(8, 0.35, 1 + (30 - i) * 0.33, 0, (i * 9.5) / 30, 11.2 + (1 + (30 - i) * 0.33) / 2, 0, i % 2 ? 1.06 : 0.85)), ...[-1, 1].flatMap((s) => Array.from({ length: 15 }, (_, i) => B(1.2, 1.1, 1.4 + (15 - i) * 0.66, s * 4.6, (i * 9.5) / 15, 11.2 + (1.4 + (15 - i) * 0.66) / 2, 0, 1.03)))]))} />
    <group position={[0, 9.5, 0]}>
      {[-4.8, -1.6, 1.6, 4.8].map((a) => <Atlante key={a} p={[a, 0, 4]} e={0.98} />)}
      {[-4.8, -1.6, 1.6, 4.8].map((a) => <Malla key={a} m={piedraMat('#cdae88')} g={una('pilarT', () => B(1, 4.6, 1, 0, 0, 0))} p={[a, 0, -3]} />)}
      {templo && <Malla m={madera('#8a6238')} g={una('techoT', () => junta([...[-5.6, -1.9, 1.9, 5.6].map((a) => caja(0.42, 0.42, 15, a, 4.86, 0.5)), ...Array.from({ length: 24 }, (_, i) => new THREE.CylinderGeometry(0.15, 0.15, 14, 12).rotateZ(Math.PI / 2).translate(0, 5.2, -6.4 + i * 0.6))]))} />}
      {templo && <Malla m={piedraMat('#e9dcc2')} g={una('techoT2', () => junta([B(14.6, 0.8, 15, 0, 5.35, 0.5), ...Array.from({ length: 11 }, (_, i) => B(0.7, 0.9, 0.5, -6.6 + i * 1.32, 6.15, 7.6)), ...[-1, 1].map((s) => B(0.6, 4.7, 13, s * 6.9, 0, 0))]))} />}
    </group>
  </>
);
const Tula: React.FC<T> = ({ t, u, li, x }) => {
  const suelo = <><Piso radio={210} rep={90} color="#c9ad84" /><Cerros color="#5b5a3c" z={-170} /><Nubes t={t} n={8} altura={46} dist={180} ancho={280} opacidad={0.9} /></>;
  const cima = <><Malla m={piedraMat('#d6bd99')} g={una('cimaT', () => B(26, 1, 22, 0, -1, -4))} /><Piso cuadro={[26, 22]} rep={7} color="#d2ba95" losa y={0.012} z={-4} /><mesh position={[0, -11, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[240, 64]} /><meshStandardMaterial color="#a9a56c" roughness={1} /></mesh><group position={[0, -11, 0]}><Cerros color="#5b5a3c" z={-170} /><Selva n={26} r0={42} r1={70} hueco={0} /></group><Nubes t={t} n={9} altura={34} dist={180} ancho={280} opacidad={0.92} /></>;
  if (li === 730 || li === 737)
    return (
      <>
        {cima}
        {[-4.2, -1.4, 1.4, 4.2].map((a, i) => <Atlante key={a} p={[a, 0, -4.4 - Math.abs(i - 1.5) * 0.1]} />)}
        {li === 737 && <Uno mov="viajero" ciclo={t / 6} p={[0, 0, -1.9]} giro={2.9} tono={2} />}
      </>
    );
  if (li === 731) return <>{cima}<Atlante p={[0.45, 0, -2.6]} r={[0, -0.2, 0]} /><Atlante p={[3.7, 0, -4.2]} r={[0, -0.2, 0]} /><Uno mov="observa" ciclo={t / 5} p={[-0.95, 0, -2.0]} giro={1.6} tono={1} /></>;
  if (li === 732 || li === 739) return <>{cima}<Atlante p={[0, 0, -1.6]} r={[0, 0.3 - x * 0.35, 0]} /></>;
  if (li === 733)
    return x < 0.36 ? <>{cima}<Atlante p={[0, 0, -2.4]} r={[0, 0.32 - x * 0.3, 0]} /></> : (
      <>
        {suelo}
        <PiramideBLejos />
        <Malla p={[0, 0, -0.55]} m={piedraMat('#d8c3a0')} g={una('mesaA', () => junta([B(1.5, 0.84, 0.5, 0, 0, 0), B(1.64, 0.1, 0.62, 0, 0.84, 0, 0, 1.08)]))} />
        <Malla p={[0, 0.94, -0.72]} m={monolito("#8a7f70")} g={una('respaldoA', () => junta([B(0.84, 1.18, 0.1, 0, 0.06, 0), B(0.96, 0.09, 0.24, 0, 0, 0.02), B(0.92, 0.06, 0.15, 0, 1.22, 0)]))} />
        <group position={[-0.2, 1.32, -0.62]} rotation={[0, 0, 0.94]}><Atlatl suelto p={[0, 0, 0]} r={[Math.PI / 2, Math.PI / 2, 0]} e={0.98} /></group>
        <Tropa mov="guardia" ciclo={t / 4} gente={[en([-1.0, 0, -2.3], 0.3, 1, 1)]} />
        <Uno mov="heroeV" ciclo={t / 3.6} p={[0.95, 0, -2.0]} giro={-0.15} tono={1} />
        {[-1, 1].map((s) => <group key={s} position={[s * 2.9, 0, -3.4]}><EstandarteMaya t={t + s} position={[0, 0, 0]} v={s > 0 ? 1 : 0} escala={1} /></group>)}
      </>
    );
  if (li === 734)
    return (
      <>
        {suelo}
        <group position={[0, 0, -34]}><PiramideB templo /></group>
        <Tropa mov="calma" lod={1} ciclo={t / 4} gente={filas(9, 5, 2.2, 3, [0, 0, -4], 0, 4)} />
        <Tropa mov="carga" lod={1} ciclo={(u * 0.8) / ANDA} gente={filas(1, 5, 1, 2.8, [-2.4, 0, -5 + u * 0.8], 0, 3)} />
        <Uno mov="interprete" ciclo={t / 5} p={[1.1, 0, -1.3]} giro={-0.4} tono={2} />
        {[-1, 1].map((s) => <EstandarteMaya key={s} t={t + s} position={[s * 5.4, 0, -12]} v={s > 0 ? 1 : 0} escala={1.3} />)}
      </>
    );
  if (li === 738) // los arqueólogos los sacan de la tierra
    return (
      <>
        <Piso radio={120} rep={50} color="#a8845a" /><Cerros color="#5a6a42" z={-120} />
        <group rotation={[0, 0.5, 0]} position={[1.0, 0.16, 0.1]}><Atlante r={[-1.5, 0, 0]} /></group>
        {piedra('tierraA', 90, (i) => { const a = rnd(i) * TAU; const d = 2.9 + rnd(i * 3) * 2.4; return { p: [Math.cos(a) * d * 0.95 - 0.4, 0.02, Math.sin(a) * d * 0.8 - 2.3], e: [0.5 + rnd(i * 5) * 0.5, 0.22 + rnd(i * 7) * 0.4, 0.5 + rnd(i * 9) * 0.4] }; }, '#8a6844')}
        <Uno mov="rielero" ciclo={t / 1.7} p={[-1.35, 0, -2.2]} giro={1.1} tono={1} /><Uno mov="rielero" ciclo={t / 1.7 + 0.5} p={[1.5, 0, -3.4]} giro={-1.2} tono={2} /><Uno mov="peonP" ciclo={t / 5} p={[-0.9, 0, -4.6]} giro={0.4} tono={3} />
        <Motas t={t} n={40} caja={[5, 2.4, 5]} p={[0, 0, -2]} color="#e8cfa0" e={0.02} sube={0.05} /><Nubes t={t} n={6} altura={48} dist={170} ancho={260} opacidad={0.88} />
      </>
    );
  if (li === 735)
    return (
      <>
        {suelo}
        <group position={[0, 0, -3.6]}>
          <Malla m={piedraMat('#d9c4a0')} g={una('coate', () => junta([B(26, 0.5, 1.6, 0, 0, 0), B(26, 2.3, 0.9, 0, 0.5, 0, 0.1, 0.9), B(26, 0.25, 1.1, 0, 0.95, 0), B(26, 0.25, 1.1, 0, 2.35, 0), ...Array.from({ length: 22 }, (_, i) => [B(0.62, 0.35, 0.6, -12.5 + i * 1.19, 2.8, 0), B(0.36, 0.35, 0.6, -12.5 + i * 1.19 + 0.13, 3.15, 0), B(0.62, 0.3, 0.6, -12.5 + i * 1.19, 3.5, 0)]).flat()]))} />
          {[-3, -2, -1, 0, 1, 2, 3].map((i) => <LosaVibora key={i} p={[i * 2.66, 1.73, 0.475]} />)}
        </group>
        <Tropa mov="guardia" ciclo={t / 4} gente={[en([-1.5, 0, -1.7], 0.2, 1, 1), en([1.6, 0, -1.7], -0.2, 1, 2)]} />
      </>
    );
  // 736: arde la ciudad
  return (
    <>
      <Piso radio={210} rep={90} color="#8a6b4c" /><Cerros color="#2c2a30" z={-170} />
      <group position={[0, 0, -30]}><PiramideB templo /></group>
      {[[-6, 10, -24, 2.4], [0, 14.5, -25, 3.6], [6, 10, -24, 2.6], [-12, 0.2, -12, 2.2], [12, 0.2, -13, 2.4], [-3.4, 14.8, -26, 2.6], [3.6, 14.8, -26, 2.8]].map(([a, b, c, e], i) => <Fuego key={i} t={t + i * 1.7} position={[a, b, c]} escala={e} n={10} luz={34} />)}
      {[[0, 16, -28], [-12, 2, -13], [12, 2, -14]].map((p, i) => <Humo key={i} p={p as P3} t={t + i} n={14} e={7} alto={20} o={0.5} color="#3a2f2a" viento={0.6} />)}
      <Tropa mov="huye" ciclo={t / 0.8} gente={[en([-1.4 - u * 0.2, 0, -7 + u * 2.2], -0.1, 1, 1), en([1.7 + u * 0.15, 0, -9 + u * 2.2], 0.1, 1, 2), en([0.2, 0, -12 + u * 2.2], 0, 1, 3)]} />
      <Motas t={t} n={50} caja={[16, 9, 14]} p={[0, 0, -12]} color="#ff9a40" e={0.09} sube={0.5} />
    </>
  );
};
/** los atlantes de fondo, para la toma del guerrero con sus armas */
const PiramideBLejos: React.FC = () => <group position={[0, 0, -30]}><PiramideB /></group>;

// ---------- 5. El Tajín ----------
const palo = (h: number) => new THREE.CylinderGeometry(0.16, 0.24, h, 22).translate(0, h / 2, 0);
const Voladores: React.FC<{ t: number; u: number; p?: P3; h?: number }> = ({ t, u, p = [0, 0, 0], h = 20 }) => {
  const giro = u * 1.05;
  const baja = Math.min(0.78, 0.1 + u * 0.05);
  const L = 3.2 + baja * 9.5;
  return (
    <group position={p}>
      <Malla m={madera('#b58a5a')} g={una(`palo${h}`, () => palo(h))} />
      <group position={[0, h, 0]} rotation={[0, giro, 0]}>
        <Malla m={madera('#8d5f36')} g={una('marcoV', () => junta([...[0, 1, 2, 3].map((i) => new THREE.CylinderGeometry(0.06, 0.06, 2.3, 12).rotateZ(Math.PI / 2).translate(0, 0, 1.15).rotateY((i * Math.PI) / 2)), new THREE.CylinderGeometry(0.34, 0.3, 0.5, 24).translate(0, 0.15, 0)]))} />
        {[0, 1, 2, 3].map((i) => {
          const a = (i * Math.PI) / 2;
          const an = 0.5 + 0.12 * Math.sin(t + i);
          const [r, y] = [1.2 + Math.sin(an) * L, -Math.cos(an) * L];
          return (
            <group key={i} rotation={[0, a, 0]}>
              <Soga a={[0, 0, 1.15]} b={[0, y, r]} cae={-0.06} r={0.02} />
              {/* de cabeza, amarrado de los pies */}
              <group position={[0, y, r]} rotation={[-an * 0.9 - 0.2, 0, 0]}><group rotation={[Math.PI, 0, 0]}><Uno mov="calma" ciclo={t / 4 + i * 0.2} p={[0, 0, 0]} giro={0} tono={i} /></group></group>
            </group>
          );
        })}
      </group>
      <group position={[0, h + 0.4, 0]}><Uno mov="toca" ciclo={t / 1.4} p={[0, 0, 0]} giro={giro * 0.3} tono={1} /></group>
    </group>
  );
};
const Rayo: React.FC<{ u: number }> = ({ u }) => {
  const f = [0.9, 1.05, 3.4, 3.55, 6.1].reduce((m, a) => Math.max(m, u > a ? Math.exp(-(u - a) * 9) : 0), 0);
  if (f < 0.02) return null;
  const i = u > 6 ? 2 : u > 3 ? 1 : 0;
  return (
    <>
      <mesh position={[[-14, 13, 3][i], 0, -62]} geometry={una(`rayo${i}`, () => { const pts: THREE.Vector3[] = []; let x = 0; for (let j = 0; j <= 18; j++) { pts.push(V(x, 46 - j * 2.4, 0)); x += (rnd(j * 3 + i * 11) - 0.5) * 3.6; } const g = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.02), 120, 0.2, 6)]; for (const j of [5, 9, 12]) { const q = pts[j]; g.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([q, V(q.x + (rnd(j) - 0.4) * 7, q.y - 4, 0), V(q.x + (rnd(j) - 0.4) * 11, q.y - 9, 0)], false, 'catmullrom', 0.05), 30, 0.09, 5)); } return junta(g); })}><meshBasicMaterial color={[3.2 * f, 3.4 * f, 4.4 * f]} toneMapped={false} fog={false} transparent opacity={Math.min(1, f * 1.6)} /></mesh>
      <directionalLight position={[6, 20, 10]} color="#cfe0ff" intensity={7 * f} />
    </>
  );
};
const Tajin: React.FC<T> = ({ t, u, li, x }) => {
  const campo = <><Campo t={t} color="#7f9a4c" pasto={14000} radio={18} alto={0.16} selva={34} r0={40} hueco={0.4} /></>;
  if (li === 740 || li === 742 || li === 749) { // 749: Diego Ruiz frente a la pirámide, 1785
    const tapada = li === 742;
    return (
      <>
        {tapada ? <><Campo t={t} color="#66793c" pasto={16000} alto={0.45} selva={0} /><Selva n={30} r0={9} r1={34} hueco={0.42} /><Bruma t={t} n={16} ancho={36} z0={-26} z1={-6} y={1.5} o={0.2} e={11} color="#dbe8dc" /></> : campo}
        <Nichos p={[0, tapada ? -1.4 : 0, -36]} giro={tapada ? 0.3 : 0.22 - x * 0.12} verde={tapada ? 0.75 : li === 749 ? 0.45 : 0.05} />
        {tapada && [[-8, 6.8, -30, 0.7], [6, 9.4, -30, 0.6], [10, 4, -24, 0.9], [-12, 2.5, -24, 0.9], [1, 14, -34, 0.55]].map(([a, b, c, e], i) => <ArbolBajo key={i} position={[a, b, c]} semilla={i * 5 + 2} escala={e} />)}
        {li === 749 && <Uno mov="oficial" ciclo={t / 5} p={[0.1, 0, -1.7]} giro={0.45} tono={1} />}
        {li === 740 && <><Tropa mov="calma" lod={1} ciclo={t / 4} gente={filas(7, 3, 2.4, 3, [0, 0, -7], 0, 5)} /><Uno mov="observa" ciclo={t / 5} p={[-0.9, 0, -2.2]} giro={2.8} tono={1} /></>}
      </>
    );
  }
  if (li === 741) return <>{campo}<Nichos p={[0, 0, -22.6]} giro={0.32 - x * 0.22} e={1} /></>;
  if (li === 743 || li === 748)
    return (
      <>
        <Campo t={t} color="#66793c" pasto={12000} alto={0.42} selva={0} /><Selva n={30} r0={9} r1={34} hueco={0.42} />
        {li === 743 && <Nichos p={[2, -1.4, -34]} giro={0.3} verde={0.6} />}
        <Bruma t={t} n={12} ancho={30} z0={-22} z1={-6} y={1.4} o={0.16} e={10} color="#dbe8dc" />
        <Uno mov="oficial" ciclo={t / 5} p={[li === 743 ? -0.42 : 0, 0, -2.0]} giro={li === 743 ? 0.9 : 0.2} tono={1} />
        {li === 743 && Array.from({ length: 9 }, (_, i) => <group key={i} position={[0.55 + (i % 3) * 0.62, 0, -1.4 - Math.floor(i / 3) * 0.75]} rotation={[0, i * 1.3, 0]}><Malla m={liso('#6f9440', 0.7)} g={una('tabaco', () => junta([new THREE.CylinderGeometry(0.018, 0.026, 1.0, 10).translate(0, 0.5, 0), ...Array.from({ length: 15 }, (_, j) => { const l = 0.5 - j * 0.019; const g = new THREE.PlaneGeometry(l * 0.42, l, 6, 14).translate(0, l / 2, 0); const a = g.attributes.position; for (let k = 0; k < a.count; k++) { const v = a.getY(k) / l; a.setX(k, a.getX(k) * Math.sin(Math.PI * (0.06 + v * 0.93)) ** 0.7); a.setZ(k, Math.abs(a.getX(k)) * 0.3 - v * v * l * 0.42); } g.computeVertexNormals(); return g.rotateX(1.0).rotateY(j * 2.4).translate(0, 0.08 + j * 0.062, 0); })]))} /></group>)}
      </>
    );
  if (li === 745 || li === 747)
    return (
      <>
        {campo}
        <Nichos p={[li === 745 ? -13 : 12, 0, -52]} giro={0.2} />
        <Voladores t={t} u={u + (li === 747 ? 2 : 0)} p={[0, 0, -13]} h={li === 745 ? 19 : 17} />
        <Tropa mov="observa" lod={1} ciclo={t / 5} gente={filas(6, 2, 1.7, 1.6, [0, 0, -4.5], Math.PI, 6)} />
      </>
    );
  // 746: el trueno
  return (
    <>
      <Campo t={t} color="#5b6b40" pasto={11000} radio={18} alto={0.18} selva={34} r0={40} hueco={0.4} nubes={false} cerros={false} />
      <Nichos p={[0, 0, -38]} giro={0.18} /><Rayo u={u} />
      <Bruma t={t} n={22} ancho={120} z0={-70} z1={-45} y={26} o={0.7} e={34} color="#4a5560" />
      <Lluvia t={t} fuerza={1} radio={11} n={1100} suelo={0} centro={V(0, 0, -5)} />
    </>
  );
};

// ---------- 6. Paquimé ----------
const Desierto: React.FC<{ t: number; cactos?: boolean; z?: number }> = ({ t, cactos = true }) => (
  <>
    <Piso radio={230} rep={80} color="#d9b483" />
    <mesh geometry={una('sierraN', () => { const g = new THREE.PlaneGeometry(460, 60, 220, 30).rotateX(-Math.PI / 2).translate(0, 0, -150); const a = g.attributes.position; const c = new Float32Array(a.count * 3); const k = new THREE.Color(); for (let i = 0; i < a.count; i++) { const [x, z] = [a.getX(i), a.getZ(i)]; const m = suave(-z, 121, 165); const y = m * (15 + 8 * Math.abs(Math.sin(x * 0.024 + 1)) + 4 * Math.abs(Math.sin(x * 0.07)) + 1.6 * Math.sin(x * 0.21 + z * 0.2)); a.setY(i, y - 0.3); k.set('#b98563').lerp(new THREE.Color('#8e7d86'), 0.45 + 0.25 * Math.sin(y * 1.1)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })}><meshStandardMaterial vertexColors roughness={1} /></mesh>
    {cactos && [[-4.6, -6, 1], [5.2, -8, 1.1], [-9, -14, 1.2], [9.5, -17, 1.3], [-3, -22, 1.1], [14, -11, 1.1], [-15, -24, 1.3]].map(([a, c, e], i) => <Cacto key={i} p={[a, 0, c]} e={e} s={i} />)}
    {piedra('rocaD', 34, (i) => ({ p: [(rnd(i) - 0.5) * 34, 0.02, -3 - rnd(i * 3) * 26], e: [0.12 + rnd(i * 5) * 0.4, 0.1 + rnd(i * 7) * 0.25, 0.12 + rnd(i * 9) * 0.35] }), '#a9825f')}
    {Array.from({ length: 26 }, (_, i) => <Malla key={i} m={liso('#a89a5c', 1)} g={una('mataS', () => junta(Array.from({ length: 26 }, (_, j) => new THREE.ConeGeometry(0.011, 0.42 + rnd(j) * 0.25, 5).translate(0, 0.24, 0).rotateZ((rnd(j * 3) - 0.5) * 1.5).rotateY(j * 2.4))))} p={[(rnd(i * 3 + 1) - 0.5) * 26, 0, -2.6 - rnd(i * 7) * 17]} s={0.7 + rnd(i) * 0.7} />)}
    <Nubes t={t} n={5} altura={50} dist={190} ancho={300} opacidad={0.75} />
  </>
);
/** bloque de casas de adobe de varios pisos */
const Casas: React.FC<{ p: P3; giro?: number; s?: number; puertas?: boolean }> = ({ p, giro = 0, s = 0, puertas = true }) => (
  <group position={p} rotation={[0, giro, 0]}>
    {[[0, 0, 0, 9, 3.1, 7], [-1.6, 3.0, -1.4, 5.6, 2.8, 4.6], [-2.4, 5.7, -1.9, 3.4, 2.5, 3.2]].slice(0, 3 - (s % 2)).map(([a, b, c, w, h, d], i) => (
      <group key={i} position={[a, b, c]}>
        <Malla m={adobe(['#cf9f70', '#c99768', '#d6a97a'][(i + s) % 3])} g={una(`casaP${i}`, () => caja(w - 0.1, h - 0.05, d - 0.4, 0, h / 2, -0.2))} />
        <Muro p={[0, 0, d / 2 - 0.25]} w={w} h={h + 0.4} d={0.5} color={['#d6a878', '#cfa072', '#dcb285'][(i + s) % 3]} ts={puertas ? (i ? [[0.2, 0]] : [[-2.6, 0], [1.9, 0]]) : []} ventanas={i ? [] : [[-0.2, 1.9]]} />
        {puertas && (i ? [0.2] : [-2.6, 1.9]).map((q) => <mesh key={q} position={[q, 0.95, d / 2 - 0.36]}><planeGeometry args={[1.34, 1.8]} /><meshBasicMaterial color="#1c110a" /></mesh>)}
        <Malla m={madera('#8b6540')} g={una(`vigasP${i}`, () => junta(Array.from({ length: Math.floor(w / 0.9) }, (_, j) => new THREE.CylinderGeometry(0.09, 0.09, 0.8, 12).rotateX(Math.PI / 2).translate(-w / 2 + 0.6 + j * 0.9, h - 0.25, d / 2 + 0.2))))} />
      </group>
    ))}
  </group>
);
const Escalera: React.FC<{ p: P3; giro?: number }> = ({ p, giro = 0 }) => <Malla p={p} r={[-0.24, giro, 0]} m={madera('#a07a4e')} g={una('escalP', () => junta([...[-1, 1].map((s) => new THREE.CylinderGeometry(0.045, 0.05, 4, 10).translate(s * 0.26, 2, 0)), ...Array.from({ length: 9 }, (_, i) => new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8).rotateZ(Math.PI / 2).translate(0, 0.4 + i * 0.4, 0))]))} />;
/** olitas que corren por el canal */
const ondas = (t: number) => {
  const m = tex('ondasC', 256, 1024, (c) => { c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 1024); c.filter = 'blur(3px)'; for (let i = 0; i < 520; i++) { const [x, y, w] = [rnd(i) * 256, rnd(i * 3) * 1024, 14 + rnd(i * 5) * 46]; for (const [dx, dy] of [[0, 0], [0, 1024], [0, -1024], [256, 0], [-256, 0]]) { c.strokeStyle = rnd(i * 7) > 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.45)'; c.lineWidth = 2 + rnd(i * 9) * 5; c.beginPath(); c.moveTo(x - w + dx, y + dy); c.quadraticCurveTo(x + dx, y + dy + 12 + rnd(i * 11) * 16, x + w + dx, y + dy); c.stroke(); } } });
  m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(1, 4.5); m.offset.y = (t * 0.19) % 1; return m;
};
const Paquime: React.FC<T> = ({ t, u, li }) => {
  if (li === 750)
    return (
      <>
        <Desierto t={t} />
        <Malla m={madera('#a88458')} g={una('perchaD', () => { const c = new THREE.CatmullRomCurve3([V(-1.3, 0, -0.3), V(-0.9, 0.75, -0.1), V(-0.2, 1.1, 0), V(0.9, 1.22, 0.05)]); const g = new THREE.TubeGeometry(c, 40, 0.07, 14); return junta([g, new THREE.SphereGeometry(0.07, 14, 10).translate(0.9, 1.22, 0.05), new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.5, 1, -0.02), V(-0.3, 1.5, -0.15), V(-0.45, 1.95, -0.2)]), 20, 0.035, 10)]); })} p={[0, 0, -1.8]} />
        <Guacamaya p={[0.1, 1.2, -1.78]} giro={0.95} e={1.25} t={t} />
        <Guacamaya p={[3.4 - u * 0.75, 3.1 + Math.sin(t) * 0.1, -5]} giro={-1.35} e={1.25} t={t} vuela s={1} />
      </>
    );
  if (li === 751)
    return (
      <>
        <Desierto t={t} />
        <Tropa mov="carga" ciclo={(u * 0.75) / ANDA} gente={[en([-0.8 + u * 0.05, 0, -4.4 + u * 0.75], 0.06, 1, 1), en([0.4 + u * 0.05, 0, -6.6 + u * 0.75], 0.06, 1, 2), en([-0.6 + u * 0.05, 0, -8.9 + u * 0.75], 0.06, 1, 0)]} />
{[[-0.8, -4.62, 0.9, 0], [0.4, -6.82, -0.9, 2], [-0.6, -9.12, 0.6, 1]].map(([x0, z0, g0, q], i) => <group key={i} position={[x0 + u * 0.05, 1.78, z0 + u * 0.75]}><Guacamaya p={[0, 0.16, 0]} giro={g0} e={0.72} t={t} s={q} /><JaulaVaras p={[0, 0.0, 0]} e={1.05} /></group>)}
        <Humo p={[0, 0, -6 + u * 0.75]} t={t} n={7} e={1.8} alto={0.9} o={0.14} color="#dbbd92" />
      </>
    );
  if (li === 752 || li === 756 || li === 758) {
    const sola = li === 756;
    return (
      <>
        <Desierto t={t} cactos={sola} />
        <Casas p={[-6.4, 0, -13]} giro={0.4} s={0} puertas={li !== 758} /><Casas p={[6.6, 0, -14]} giro={-0.45} s={1} puertas={li !== 758} /><Casas p={[-0.6, 0, -23]} s={2} puertas={li !== 758} /><Casas p={[-16, 0, -25]} giro={0.5} s={1} puertas={li !== 758} /><Casas p={[15, 0, -27]} giro={-0.5} s={0} puertas={li !== 758} />
        {!sola && <><Escalera p={[-3.4, 0, -8.3]} giro={0.4} /><Tropa mov="calma" lod={1} ciclo={t / 4} gente={filas(6, 3, 2.0, 2.4, [0, 0, -5], 0, 4)} /><Uno mov="interprete" ciclo={t / 5} p={[-0.9, 0, -1.8]} giro={0.4} tono={1} /></>}
        {!sola && [[1.2, -2.2], [1.7, -2.5]].map(([a, c], i) => <Vasija key={i} p={[a, 0, c]} e={0.7} v={i} />)}
        {sola && <><Humo p={[-6, 0, -5]} t={t * 1.5} n={12} e={4} alto={2} o={0.22} color="#dfc096" viento={3} /><Humo p={[-9, 0, -9]} t={t * 1.4 + 3} n={12} e={5} alto={2.4} o={0.2} color="#dfc096" viento={3} /><Vasija p={[-0.9, -0.08, -3.6]} e={0.8} v={0} /></>}
      </>
    );
  }
  if (li === 753 || li === 757)
    return (
      <>
        <Desierto t={t} cactos={false} />
        <Muro p={[0, 0, -4.1]} w={14} h={3.6} /><Casas p={[8.5, 0, -11]} giro={-0.3} s={0} />
        {[-2, -1, 0, 1, 2].flatMap((i) => [0, 1].map((f) => <Jaula key={`${i}${f}`} p={[i * 1.36, f * 1.2, -2.9]} e={1.0}>{(i + f * 2 + 6) % 3 !== 1 && <><Malla m={madera('#8b6540')} g={una('percha', () => new THREE.CylinderGeometry(0.03, 0.03, 1.1, 12).rotateZ(Math.PI / 2))} p={[0, 0.27, 0.42]} /><Guacamaya p={[0.05 * i, 0.3, 0.44]} giro={0.5 * Math.sin(i * 3 + f)} e={0.72} t={t} s={i + f * 3} /></>}</Jaula>))}
        {li === 753 ? <><Uno mov="interprete" ciclo={t / 5} p={[-0.74, 0, -1.75]} giro={2.45} tono={1} /><Vasija p={[-0.2, 0, -2.1]} e={0.6} v={0} /></> : <Uno mov="calma" ciclo={t / 4} p={[1.4, 0, -1.4]} giro={-0.5} tono={2} />}
        {li === 753 && Array.from({ length: 22 }, (_, i) => <Malla key={i} m={liso('#d8201a', 0.6)} g={una('plumaS', () => { const g = new THREE.PlaneGeometry(0.05, 0.36, 4, 10); const a = g.attributes.position; for (let j = 0; j < a.count; j++) { const k = a.getY(j) / 0.36 + 0.5; a.setX(j, a.getX(j) * Math.sin(Math.PI * (0.05 + k * 0.92))); a.setZ(j, 0.05 * k * k); } g.computeVertexNormals(); return g.rotateX(-Math.PI / 2); })} p={[(rnd(i) - 0.3) * 3, 0.02, -1.9 + rnd(i * 3) * 1.6]} r={[0, i * 1.9, 0]} />)}
      </>
    );
  if (li === 754)
    return (
      <>
        <Desierto t={t} cactos={false} />
        <Casas p={[-6.6, 0, -11]} giro={0.45} s={0} /><Casas p={[6.8, 0, -13]} giro={-0.45} s={1} />
        {piedra('canalP', 60, (i) => { const f = i % 30; return { p: [(i < 30 ? -0.62 : 0.62) + Math.sin(f * 0.21) * 0.5, 0.06, 1.4 - f * 0.62], e: [0.2, 0.19 + rnd(i) * 0.05, 0.36] }; }, '#c2a27c')}
        <mesh position={[0, 0.1, 0]} receiveShadow geometry={una('aguaC', () => { const g = new THREE.PlaneGeometry(1.12, 19, 10, 160).rotateX(-Math.PI / 2).translate(0, 0, -7.6); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + Math.sin(((1.4 - a.getZ(i)) / 0.62) * 0.21) * 0.5); return g; })}><meshPhysicalMaterial color="#3f8f94" roughness={0.12} metalness={0.05} clearcoat={1} transparent opacity={0.88} envMapIntensity={1.8} bumpScale={5} bumpMap={ondas(t)} /></mesh>
        <Uno mov="interprete" ciclo={t / 5} p={[-1.35, 0, -2.9]} giro={0.5} tono={1} /><Uno mov="carga" ciclo={(u * 0.7) / ANDA} p={[1.7, 0, -7 + u * 0.7]} giro={0} tono={2} />
        <Vasija p={[1.25, 0, -1.8]} e={0.7} v={1} />
      </>
    );
  // 755: puerta en T
  return (
    <>
      <Desierto t={t} cactos={false} />
      <Muro p={[0, 0, -3]} w={13} h={3.7} ts={[[0, 0]]} d={0.8} /><Muro p={[0, 0, -7]} w={11} h={3.9} ts={[[0, 0]]} d={0.7} color="#c08f62" /><Muro p={[0, 0, -11.5]} w={11} h={4.1} ts={[[0, 0]]} d={0.7} color="#b58457" />
      {[-1, 1].map((s) => <Muro key={s} p={[s * 3.2, 0, -7]} giro={Math.PI / 2} w={8.6} h={3.7} color="#b98a5e" />)}
      <Uno mov="calma" ciclo={t / 4} p={[-1.35, 0, -1.7]} giro={0.6} tono={1} /><Vasija p={[1.3, 0, -2.1]} e={0.8} v={1} />
      <Uno mov="carga" ciclo={(u * 0.62) / ANDA} p={[0.05, 0, -9.4 + Math.min(u, 7) * 0.62]} giro={0} tono={2} />
      <Malla m={madera('#7a5433')} g={una('vigasT', () => junta([-5, -3.9, -2.8, -1.7, -0.6, 0.6, 1.7, 2.8, 3.9, 5].map((x, i) => new THREE.CylinderGeometry(0.115, 0.115, 1.2 + rnd(i) * 0.2, 18).rotateX(Math.PI / 2).translate(x, 2.85 + rnd(i * 3) * 0.04, -2.4))))} />
    </>
  );
};

export const Ciudades: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const ok = useCarga(hayPiedra, traePiedra);
  if (!ok) return null;
  const u = t - t0;
  const q = { t, u, li, x: k01(u / Math.max(0.5, t1 - t0)) };
  if (li < 710) return <Olmecas {...q} />;
  if (li < 720) return <Teoti {...q} />;
  if (li < 730) return <Alban {...q} />;
  if (li < 740) return <Tula {...q} />;
  if (li === 744) return <MundoMaya t={t} li={100} t0={t0} t1={t1} />;
  if (li < 750) return <Tajin {...q} />;
  return <Paquime {...q} />;
};
