import React from 'react';
import * as THREE from 'three';
import { Animal } from './animajs/Animal';
import { Caballo } from './Caballos';
import { Objeto } from './Frutas3D';
import { Campo, Cueva, Hoguera, Letrero, Piso, piedra, Plaza, Salon, Vela } from './Frutas';
import { Bruma, caja, cal, Cerros, Fachada, Halo, junta, Malla, Motas, Rio, TAU, Uno, V } from './Leyendas';
import { useCarga } from './ModelosReales';
import { ArbolBajo, en, hayPiedra, k01, liso, madera, monolito, Selva, tex, traePiedra, una } from './MundoMaya';
import { rnd, suave } from './Naturaleza';
import { Ambar, Bandera, Baul, Cafeto, Coche, Frasco, Granos, Hormiga, Lagartija, Libro, Locomotora, Mapa, Marimba, P3, Puente, Saco, Taza, Vapor, Via } from './Nunca3D';
import { arenaMat, Humo, Linterna, Mesa, Modelo, Oceano, Playa } from './Piratas';
import { Lluvia, Nubes } from './Realismo';
import { volcanReal, volcanTex } from './TierraVolcan';
import { Tropa } from './Gente';

// "Chiapas nunca contado": japoneses, café alemán, tierra sin país, marimba, ámbar y el tren. En metros; tomas 600 a 658
type T = { t: number; u: number; li: number; x: number };
const ANDA = 0.96; // metros por ciclo de paso, igual que en las otras series

// ---------- piezas que se repiten ----------
/** laderas que suben hacia el fondo, con lomos y cañadas */
const ladera = () => {
  const g = new THREE.PlaneGeometry(300, 110, 220, 90).rotateX(-Math.PI / 2).translate(0, 0, -99);
  const a = g.attributes.position;
  const c = new Float32Array(a.count * 3);
  const lomo = (x: number) => 1 - Math.abs(Math.sin(x));
  for (let i = 0; i < a.count; i++) {
    const [x, z] = [a.getX(i), a.getZ(i)];
    const k = suave(-z, 44, 145);
    const r = lomo(x * 0.045 + 0.6 * Math.sin(z * 0.03) + 0.7) * 0.6 + lomo(x * 0.11 + z * 0.02 + 2) * 0.28 + lomo(x * 0.27 - z * 0.05) * 0.1 + 0.05 * Math.sin(x * 0.9 + z * 0.7);
    a.setY(i, -1 + k * (6 + 34 * r));
    const v = 0.55 + 0.6 * r + 0.15 * rnd(i);
    c.set([v * (0.78 + 0.3 * k), v * (0.95 + 0.1 * k), v * (0.62 + 0.62 * k)], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
};
let mLad: THREE.MeshStandardMaterial | null = null;
const laderaMat = () => (mLad ??= new THREE.MeshStandardMaterial({ map: volcanTex, vertexColors: true, roughness: 1, envMapIntensity: 0.3 }));
/** sierra del Soconusco: laderas verdes con niebla entre los cerros */
const Sierra: React.FC<{ t: number; niebla?: number }> = ({ t, niebla = 0.16 }) => (
  <>
    <Malla sombra={false} m={laderaMat()} g={una('ladera', ladera)} />
    <mesh geometry={volcanReal} position={[20, -3, -250]} scale={16}><meshStandardMaterial vertexColors map={volcanTex} roughness={0.95} color="#c4d6dc" /></mesh>
    {niebla > 0 && <Bruma t={t} n={16} ancho={60} z0={-60} z1={-26} y={3.5} o={niebla} e={15} color="#eef3f0" />}
  </>
);
const Surcos: React.FC<{ z0?: number; filas?: number; cols?: number; hueco?: number; e?: number }> = ({ z0 = -0.8, filas = 5, cols = 7, hueco = 0, e = 1 }) => (
  <>{Array.from({ length: filas * cols }, (_, i) => { const [c, f] = [i % cols, Math.floor(i / cols)]; const x = (c - (cols - 1) / 2) * 1.25 + (rnd(i) - 0.5) * 0.2; return Math.abs(x) < hueco ? null : <Cafeto key={i} p={[x, 0, z0 - f * 1.35]} s={i} giro={i * 1.7} e={e * (0.92 + rnd(i * 3) * 0.2)} />; })}</>
);
/** casona de finca: dos pisos de madera, corredor y techo de lámina */
const Casona: React.FC<{ p: P3; giro?: number; nombre?: string }> = ({ p, giro = 0, nombre }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <Malla m={liso('#efe6cf', 0.85)} g={una('casonaC', () => junta([caja(10, 3, 6, 0, 1.6, -3), caja(10, 2.6, 6, 0, 4.5, -3), ...Array.from({ length: 15 }, (_, i) => caja(10.04, 0.03, 6.04, 0, 3.4 + i * 0.17, -3))]))} />
    <Malla m={madera('#7a4a2c')} g={una('casonaM', () => junta([caja(11.4, 0.16, 8.4, 0, 0.1, -2.2), caja(11.4, 0.16, 8.4, 0, 3.15, -2.2), ...[-5.4, -3.2, -1.1, 1.1, 3.2, 5.4].flatMap((x) => [caja(0.16, 5.8, 0.16, x, 2.9, 1.8)]), caja(11, 0.09, 0.09, 0, 4.05, 1.8), ...Array.from({ length: 45 }, (_, i) => caja(0.05, 0.8, 0.05, (i - 22) * 0.245, 3.65, 1.8)), ...[-3.6, 0, 3.6].flatMap((x) => [caja(1.0, 2.1, 0.1, x, 1.2, 0.02), caja(1.0, 1.9, 0.1, x, 4.2, 0.02)])]))} />
    <Malla m={liso('#2f5b46', 0.7)} g={una('casonaV', () => junta([-1.85, 1.85].flatMap((x) => [1.6, 4.4].flatMap((y) => [caja(0.42, 1.25, 0.08, x - 0.62, y, 0.05), caja(0.42, 1.25, 0.08, x + 0.62, y, 0.05)]))))} />
    <Malla m={liso('#1f2c33', 0.2, 0.3)} g={una('casonaG', () => junta([-1.85, 1.85].flatMap((x) => [1.6, 4.4].map((y) => caja(0.8, 1.2, 0.05, x, y, 0.02)))))} />
    <Malla m={liso('#a24a34', 0.6, 0.25)} g={una('casonaT', () => { const s = new THREE.Shape([[-5.1, 0], [0, 2.7], [5.1, 0], [4.9, -0.12], [0, 2.5], [-4.9, -0.12]].map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: 12, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-6, 5.9, -2.3); })} />
    <Malla m={liso('#efe6cf', 0.85)} g={una('casonaH', () => { const s = new THREE.Shape([[-3.9, 0], [0, 2.1], [3.9, 0]].map(([a, b]) => new THREE.Vector2(a, b))); return junta([-4.95, 4.9].map((x) => new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x, 5.8, -2.6))); })} />
    {nombre && <Letrero p={[0, 2.86, 1.95]} texto={nombre} w={2.8} h={0.5} color="#f0e4c0" tinta="#3a2416" />}
  </group>
);
/** jacal de horcones y palma, abierto al frente */
const Jacal: React.FC<{ p?: P3 }> = ({ p = [0, 0, 0] }) => (
  <group position={p}>
    <Malla m={madera('#7d5d3e')} g={una('jacalP', () => junta([...Array.from({ length: 34 }, (_, i) => new THREE.CylinderGeometry(0.055, 0.06, 2.5, 9).translate((i - 16.5) * 0.15, 1.25, -2.4 + rnd(i) * 0.03)), ...[-1, 1].flatMap((s) => Array.from({ length: 15 }, (_, i) => new THREE.CylinderGeometry(0.055, 0.06, 2.4, 9).translate(s * 2.55, 1.2, -2.3 + i * 0.155))), ...[-2.5, 2.5].map((x) => new THREE.CylinderGeometry(0.09, 0.1, 2.7, 12).translate(x, 1.35, 1.2)), new THREE.CylinderGeometry(0.07, 0.07, 5.6, 10).rotateZ(Math.PI / 2).translate(0, 2.65, 1.2)]))} />
    <Malla m={liso('#a98a52', 1)} g={una('jacalT', () => junta(Array.from({ length: 420 }, (_, i) => { const s = i % 2 ? 1 : -1; const f = Math.floor(i / 60); return new THREE.PlaneGeometry(0.16, 1.1, 1, 2).rotateX(-Math.PI / 2 + s * 0.62).rotateY((rnd(i) - 0.5) * 0.2).translate((rnd(i * 3) - 0.5) * 6, 4.0 - f * 0.21 + rnd(i * 5) * 0.04, -0.6 + s * (0.25 + f * 0.31)); })))} />
  </group>
);
/** un renglón de letra de pluma antigua: palabras inclinadas, con trazo grueso al bajar y delgado al subir */
const letraVieja = (g: CanvasRenderingContext2D, x0: number, y: number, ancho: number, s: number) => {
  let x = x0; let n = 0;
  g.lineCap = 'round';
  const traza = (pts: [number, number][]) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]]; const baja = b[1] > a[1] ? 1 : 0;
      g.strokeStyle = `rgba(${58 + 20 * rnd(s + n)},${30 + 8 * rnd(n)},14,${0.72 + 0.2 * rnd(s * 3 + n)})`; g.lineWidth = 1.3 + 2.3 * baja;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  };
  while (x < x0 + ancho - 24) {
    const letras = 2 + Math.floor(rnd(s + n * 7.3) * 7);
    for (let l = 0; l < letras && x < x0 + ancho; l++) {
      n++;
      const k = rnd(s * 1.7 + n * 3.1); const w = 8 + 4 * rnd(n * 5 + s);
      const sube = k > 0.8 ? 25 : k > 0.72 ? 19 : 11; const cae = k < 0.13 ? 15 : 0;
      const pts: [number, number][] = [];
      for (let i = 0; i <= 14; i++) {
        const u = i / 14; const a = u * TAU;
        // un lazo por letra; las altas suben, algunas bajan del renglón
        const py = -sube * Math.max(0, Math.sin(a * 0.5)) ** 1.4 * (0.75 + 0.25 * Math.cos(a)) + cae * Math.max(0, Math.sin(a - 2.2)) ** 2;
        const px = w * u + (k > 0.4 ? 3.4 : 1.4) * Math.sin(a);
        pts.push([x + px - py * 0.32, y + py + 1.2 * Math.sin(x * 0.05 + s)]);
      }
      traza(pts); x += w;
    }
    x += 9 + 7 * rnd(n + s * 2);
  }
};
/** sello de lacre rojo, con orilla irregular, brillo y una cruz marcada */
const lacre = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  const mancha = (k: number) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU; const q = r * k * (1 + 0.05 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 9)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
  g.fillStyle = 'rgba(50,20,8,.35)'; g.save(); g.translate(4, 6); mancha(1.03); g.fill(); g.restore();
  const d = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1); d.addColorStop(0, '#c0382c'); d.addColorStop(0.6, '#8f1a14'); d.addColorStop(1, '#5e0d0a'); g.fillStyle = d; mancha(1); g.fill();
  g.strokeStyle = 'rgba(60,6,6,.7)'; g.lineWidth = r * 0.07; g.beginPath(); g.arc(x, y, r * 0.68, 0, TAU); g.stroke();
  g.lineWidth = r * 0.13; g.beginPath(); g.moveTo(x, y - r * 0.42); g.lineTo(x, y + r * 0.42); g.moveTo(x - r * 0.3, y - r * 0.1); g.lineTo(x + r * 0.3, y - r * 0.1); g.stroke();
};
const Catre: React.FC<{ p: P3; giro?: number; color?: string; lleno?: boolean }> = ({ p, giro = 0, color = '#8f9a7e', lleno = false }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <Malla m={madera('#8a6440')} g={una('catre', () => junta([caja(0.07, 0.07, 2, -0.42, 0.42, 0), caja(0.07, 0.07, 2, 0.42, 0.42, 0), ...[-0.42, 0.42].flatMap((x) => [-0.9, 0.9].map((z) => caja(0.07, 0.45, 0.07, x, 0.22, z)))]))} />
    <Malla m={liso('#d8ccb0', 0.95)} g={una('catreT', () => junta([caja(0.86, 0.09, 1.95, 0, 0.48, 0), caja(0.6, 0.12, 0.32, 0, 0.57, -0.78)]))} />
    {lleno ? (
      // cobija que cubre a alguien de la cintura a los pies y cae por los lados, con pliegues
      <Malla m={liso(color, 0.95)} g={una(`cobijaL${color}`, () => {
        const g = new THREE.PlaneGeometry(1.3, 1.12, 70, 60).rotateX(-Math.PI / 2); const a = g.attributes.position;
        for (let i = 0; i < a.count; i++) {
          const [q, z] = [a.getX(i), a.getZ(i)]; const v = (z + 0.56) / 1.12; const x = Math.sign(q) * Math.min(Math.abs(q), 0.47);
          const cuerpo = 0.31 * Math.exp(-((q / (0.31 - 0.04 * v)) ** 4)) * (1 - 0.08 * v) + 0.05 * Math.exp(-(((z - 0.44) / 0.09) ** 2)) * Math.exp(-((q / 0.2) ** 4));
          const cae = Math.max(0, Math.abs(q) - 0.45);
          a.setXYZ(i, x + Math.sign(q) * cae * 0.06, 0.535 + cuerpo - cae * 0.95 + 0.010 * Math.sin(q * 17 + z * 9) + 0.008 * Math.sin(z * 23 - q * 8) + 0.02 * Math.exp(-(((z + 0.54) / 0.03) ** 2)), z + 0.012 * Math.sin(q * 11));
        }
        g.computeVertexNormals(); return g;
      })} p={[0, 0, 0.42]} />
    ) : (
      <Malla m={liso(color, 0.95)} g={una(`cobija${color}`, () => { const g = new THREE.BoxGeometry(0.92, 0.14, 1.35, 18, 3, 26); const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { const [x, z] = [a.getX(i), a.getZ(i)]; a.setY(i, 0.09 + 0.08 * Math.max(0, 1 - (x / 0.34) ** 2) * (0.8 + 0.3 * Math.sin(z * 4)) + 0.012 * Math.sin(x * 26 + z * 14)); } g.computeVertexNormals(); return g; })} p={[0, 0.55, 0.28]} />
    )}
  </group>
);
/** palmera costeña */
const Palma: React.FC<{ p: P3; s?: number; e?: number; t: number }> = ({ p, s = 0, e = 1, t }) => (
  <group position={p} rotation={[0, s * 2.1, 0]} scale={e}>
    <Malla m={madera('#a38a68')} g={una('palT', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.25, 2.2, 0), V(0.8, 4.6, 0), V(1.6, 6.8, 0)]), 30, 0.13, 14))} />
    <group position={[1.6, 6.8, 0]} rotation={[0.03 * Math.sin(t * 1.3 + s), 0, 0.03 * Math.sin(t + s)]}><Malla m={liso('#4f8038', 0.6)} g={una('palH', () => junta(Array.from({ length: 15 }, (_, i) => { const a = i * 2.4; const L = 2.7 + rnd(i) * 0.6; const alza = 0.75 - (i / 15) * 0.9; const c = (u: number) => V(Math.cos(a) * L * u, alza * L * u * (1 - u) * 1.5 - 1.2 * u * u, Math.sin(a) * L * u); const g: THREE.BufferGeometry[] = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.35, 0.7, 1].map(c)), 12, 0.022, 5)]; for (let j = 1; j < 26; j++) for (const d of [-1, 1]) { const u = j / 26; const q = c(u); const l = 0.62 * Math.sin(Math.PI * (0.12 + u * 0.8)); g.push(new THREE.PlaneGeometry(0.05, l).translate(0, -l / 2, 0).rotateX(d * 0.75).rotateY(-a).translate(q.x, q.y, q.z)); } return junta(g); })))} /></group>
    <Malla m={liso('#6a8a34', 0.6)} g={una('palC', () => junta(Array.from({ length: 5 }, (_, i) => new THREE.SphereGeometry(0.13, 16, 12).scale(1, 1.2, 1).translate(1.55 + Math.cos(i * 1.3) * 0.2, 6.55, Math.sin(i * 1.3) * 0.2))))} />
  </group>
);
const viajeros = (l: [number, number, number, number][], t: number, v = 0) => l.map(([x, z, g, s], i) => <Uno key={i} mov="viajero" ciclo={t / 1.15 + i * 0.37} p={[x, 0, z + v]} giro={g} tono={s + 4} />);
const pantano = (n: number, r = 7) => piedra(`pan${n}`, n, (i) => ({ p: [(rnd(i) - 0.5) * r * 2, 0.02, -rnd(i * 3) * r], e: [0.3 + rnd(i * 5) * 0.4, 0.12, 0.3] }), '#6e6554');

// ---------- 1: los japoneses de Acacoyagua ----------
const Japoneses: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 600) {
    const d = u * ANDA * 0.6;
    return (
      <>
        <Playa t={t} orilla={-9} arena="#cdb58a" />
        <Vapor p={[-14, 0.6, -70]} t={t} giro={0.35} e={0.8} />
        {viajeros([[-1.0, -1.4, 0.08, 0], [0.1, -0.7, 0, 1], [1.15, -1.5, -0.08, 3], [-0.45, -3.0, 0.05, 2], [0.75, -3.3, 0, 0], [-1.6, -3.9, 0.1, 1], [1.8, -4.2, -0.1, 2]], t, d)}
        <Baul p={[-1.25, 0, 1.7]} giro={0.5} e={0.95} /><Baul p={[1.45, 0, 1.3]} giro={-0.6} e={0.8} color="#6d4a30" />
        <Palma p={[-3.6, 0, -4]} s={0} t={t} /><Palma p={[4.2, 0, -5.5]} s={1.6} t={t} e={0.9} />
        <Nubes t={t} n={8} altura={38} dist={170} ancho={260} opacidad={0.9} />
      </>
    );
  }
  if (li === 601)
    return (
      <>
        <Oceano t={t} orilla={30} />
        <Vapor p={[-7 + u * 1.3, 0.8, -24]} t={t} giro={-0.45} />
        <Nubes t={t} n={10} altura={36} dist={170} ancho={280} opacidad={0.92} />
      </>
    );
  if (li === 602)
    return (
      <>
        <Campo t={t} cerros={false} color="#6f6a42" pasto={7000} radio={9} selva={26} r0={16} tierra="#9a7a58" />
        <Surcos z0={-1.0} hueco={0.4} cols={8} /><Sierra t={t} />
        <Cafeto p={[-0.85, 0, 0.5]} s={2} e={1.0} /><Cafeto p={[0.95, 0, 0.35]} s={1} e={0.95} />
        <Uno mov="cano" ciclo={t / 5} p={[-0.12, 0, -0.35]} giro={0.15} tono={6} /><Uno mov="catrin" ciclo={t / 6 + 0.3} p={[0.5, 0, -1.6]} giro={-0.25} tono={0} />
      </>
    );
  if (li === 603)
    return (
      <>
        <Campo t={t} color="#4e5236" pasto={14000} radio={10} alto={0.4} selva={46} r0={7.5} hueco={0.1} nubes={false} />
        {Array.from({ length: 7 }, (_, i) => <ArbolBajo key={i} position={[(i - 3) * 1.9 + rnd(i) * 0.6, 0, -4.6 - rnd(i * 3) * 2]} semilla={i * 3 + 1} escala={1.5 + rnd(i) * 0.5} />)}
        <Uno mov="rielero" ciclo={t / 1.7} p={[-0.75, 0, -1.3]} giro={0.7} tono={4} /><Uno mov="rielero" ciclo={t / 1.7 + 0.5} p={[1.05, 0, -2.1]} giro={-0.6} tono={6} />
        <Uno mov="viajero" ciclo={t / 1.4} p={[0.25, 0, -3.6 + u * 0.35]} giro={0} tono={5} />
        <Modelo k="tocon" p={[-1.25, 0, -0.5]} e={1.0} />{pantano(12)}
        <Lluvia t={t} fuerza={0.9} centro={V(0, 0, 0)} radio={9} alto={8} n={1500} suelo={0.05} />
        <Bruma t={t} n={12} ancho={16} z0={-9} z1={-3} y={0.6} o={0.16} color="#cfdcd6" />
      </>
    );
  if (li === 604)
    return (
      <>
        <Piso radio={40} rep={20} color="#8a6d4c" /><Jacal /><Selva n={18} r0={14} r1={28} />
        <Catre p={[-1.0, 0, -0.75]} giro={-0.5} lleno /><Catre p={[1.0, 0, -0.75]} giro={0.5} color="#7a6e8c" lleno />
        <Uno mov="cano" ciclo={t / 6} p={[0.0, 0, -2.05]} giro={0.2} tono={7} />
        {[[-1.0, -0.5, 0], [1.0, 0.5, 0.45]].map(([a, g, f], i) => <group key={i} position={[a, 0, -0.75]} rotation={[0, g, 0]}><group position={[0, 0.665, 0.72]} rotation={[-Math.PI / 2, 0, 0]}><Uno mov="enfermo" ciclo={t / 4.5 + f} p={[0, 0, 0]} giro={0} tono={i} e={0.96} /></group></group>)}
        <Baul p={[0, 0, -0.35]} e={0.75} /><Objeto k="tazon" p={[0, 0.33, -0.35]} e={0.9} />
        <Linterna p={[0.02, 2.05, 0.1]} t={t} luz={9} e={1.1} /><pointLight color="#ffc07a" intensity={8} distance={7} position={[0.4, 2.2, 1.8]} />
        <Lluvia t={t} fuerza={0.55} centro={V(0, 0, -8)} radio={7} alto={7} n={500} suelo={0.05} />
      </>
    );
  if (li === 605)
    return (
      <>
        <Piso radio={30} rep={14} color="#a08058" />
        <Malla m={cal('#dfe6da')} g={una('farmM', () => caja(9, 4.4, 0.2, 0, 2.2, -2.6))} />
        <Malla m={madera('#7a4e30')} g={una('farmE', () => junta([0.95, 1.4, 1.85, 2.3].map((y) => caja(4.4, 0.05, 0.34, 0, y, -2.32)).concat([-2.2, -0.74, 0.74, 2.2].map((x) => caja(0.06, 1.8, 0.34, x, 1.5, -2.32)), [caja(4.5, 0.12, 0.4, 0, 2.55, -2.32), caja(3.4, 0.9, 0.6, 0, 0.45, 0.0), caja(3.6, 0.06, 0.74, 0, 0.93, 0.02)])))} />
        {Array.from({ length: 44 }, (_, i) => <Frasco key={i} p={[-1.98 + (i % 15) * 0.283, [0.975, 1.425, 1.875][Math.floor(i / 15)], -2.28]} e={1.05 + rnd(i) * 0.25} color={['#8a5a2a', '#4f7a3c', '#a8402c', '#d8c88a', '#5a3a6a', '#c98a2c'][Math.floor(rnd(i * 7) * 6)]} lleno={0.4 + rnd(i * 3) * 0.5} />)}
        {[[-0.9, '#a8402c'], [-0.66, '#4f7a3c'], [0.95, '#c98a2c']].map(([a, c], i) => <Frasco key={i} p={[a as number, 0.965, 0.02]} e={1.3} color={c as string} />)}
        <Letrero p={[0, 2.86, -2.4]} texto="FARMACIA" w={2.0} h={0.4} color="#f5ecd0" tinta="#1f5a3c" />
        <Uno mov="cano" ciclo={t / 5} p={[-0.25, 0, -0.85]} giro={0.15} tono={7} />
        <Uno mov="sola" ciclo={t / 5} p={[0.72, 0, 0.55]} giro={-2.6} tono={1} /><Uno mov="nino" ciclo={t / 4} p={[1.12, 0, 0.75]} giro={-2.7} tono={0} e={0.68} />
        <pointLight color="#ffd9a0" intensity={14} distance={9} position={[-1.4, 2.9, 1.6]} />
        <Motas t={t} n={16} caja={[5, 2.5, 3]} color="#ffeec0" e={0.03} sube={0.02} />
      </>
    );
  if (li === 606)
    return (
      <>
        <Salon t={t} muro="#4a3a2a" /><Mesa w={2.4} />
        <Malla m={madera('#8a5c38')} g={una('atril', () => junta([caja(0.8, 0.02, 0.56).rotateX(0.95).translate(0, 1.07, -0.03), caja(0.8, 0.05, 0.05, 0, 0.87, 0.16), ...[-0.3, 0.3].map((q) => caja(0.03, 0.42, 0.03).rotateX(-0.4).translate(q, 1.05, -0.2))]))} />
        <Libro p={[0, 1.09, 0]} r={[0.95, 0, 0]} e={1.12} />
        <Modelo k="linterna" p={[-0.78, 0.85, -0.22]} e={1.0} /><Frasco p={[0.78, 0.85, -0.2]} color="#16141c" lleno={0.6} e={0.9} />
        <Malla m={liso('#e9e2d0', 0.7)} g={una('pluma', () => { const g = new THREE.PlaneGeometry(0.05, 0.3, 4, 16); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = a.getY(i) / 0.3 + 0.5; a.setX(i, a.getX(i) * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.12)) + 0.04 * v * v); a.setZ(i, 0.02 * v * v); } g.computeVertexNormals(); return g; })} p={[0.78, 1.17, -0.2]} r={[0, 0.3, -0.25]} />
        <pointLight color="#ffdca0" intensity={5} distance={4} position={[-0.8, 1.6, 0.8]} />
      </>
    );
  if (li === 607)
    return (
      <>
        <Plaza t={t} />
        <Uno mov="cano" ciclo={t / 5} p={[-0.75, 0, -0.9]} giro={0.3} tono={2} /><Uno mov="sola" ciclo={t / 5 + 0.3} p={[0.05, 0, -1.25]} giro={0.02} tono={2} /><Uno mov="nino" ciclo={t / 4} p={[0.72, 0, -0.6]} giro={-0.25} tono={0} e={0.74} /><Uno mov="peonP" ciclo={t / 6} p={[1.35, 0, -1.6]} giro={-0.35} tono={3} />
        <Letrero p={[0.0, 0.56, -0.3]} giro={0.05} texto="ACACOYAGUA" w={1.1} h={0.27} patas={0.46} />
      </>
    );
  // 608: un libro viejo cerrado, sin decir cuál es
  return (
    <>
      <Salon t={t} muro="#4a3a2a" /><Mesa w={2.4} />
      <Malla m={madera('#8a5c38')} g={una('atril', () => junta([caja(0.8, 0.02, 0.56).rotateX(0.95).translate(0, 1.07, -0.03), caja(0.8, 0.05, 0.05, 0, 0.87, 0.16), ...[-0.3, 0.3].map((q) => caja(0.03, 0.42, 0.03).rotateX(-0.4).translate(q, 1.05, -0.2))]))} />
      <group position={[0, 1.1, 0.01]} rotation={[0.95, 0.06 * Math.sin(t * 0.5), 0]} scale={1.3}>
        <Malla m={liso('#ecdfbd', 0.95)} g={una('cerP', () => junta(Array.from({ length: 16 }, (_, i) => caja(0.3 - 0.003 * (i % 2), 0.0042, 0.41, 0.004, 0.012 + i * 0.0046, 0))))} />
        <Malla m={liso('#6a241c', 0.55)} g={una('cerT', () => junta([caja(0.33, 0.012, 0.44, 0, 0.004, 0), caja(0.33, 0.012, 0.44, 0, 0.09, 0), new THREE.CylinderGeometry(0.049, 0.049, 0.44, 24, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).translate(-0.16, 0.047, 0)]))} />
        <mesh position={[0.01, 0.0965, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.3, 0.41]} /><meshStandardMaterial transparent roughness={0.4} metalness={0.5} map={tex('cerD', 600, 820, (g) => { g.clearRect(0, 0, 600, 820); g.strokeStyle = '#d9a93e'; g.lineWidth = 10; g.strokeRect(50, 50, 500, 720); g.lineWidth = 4; g.strokeRect(74, 74, 452, 672); g.fillStyle = '#d9a93e'; g.textAlign = 'center'; g.font = 'bold 330px Georgia, serif'; g.fillText('?', 300, 530); })} /></mesh>
      </group>
      <Modelo k="linterna" p={[-0.78, 0.85, -0.22]} e={1.0} /><Halo p={[-0.78, 1.1, -0.1]} e={0.9} o={0.5} />
      <Motas t={t} n={16} caja={[1.6, 1, 1]} p={[0, 0.9, 0.2]} color="#ffe9b0" e={0.02} sube={0.03} />
    </>
  );
};

// ---------- 2: el café de los alemanes ----------
const Cafe: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 610 || li === 618)
    return (
      <>
        <Campo t={t} cerros={false} color="#6a6c42" pasto={9000} radio={11} selva={20} r0={20} hueco={0.8} /><Sierra t={t} niebla={0.22} />
        <Surcos z0={-3.4} filas={5} cols={10} hueco={0.9} />
        <Letrero p={[0, 1.72, -1.4]} giro={0.05} texto="HAMBURGO" w={2.4} h={0.62} patas={1.35} color="#efe0b4" tinta="#3a2416" />
        {li === 610 && <><Letrero p={[-0.6, 0.42, -1.2]} giro={0.05} texto="BREMEN" w={1.08} h={0.34} patas={0.25} /><Letrero p={[0.6, 0.42, -1.2]} giro={0.05} texto="PRUSIA" w={1.08} h={0.34} patas={0.25} /></>}
        <Bruma t={t} n={9} ancho={18} z0={-10} z1={-4} y={0.8} o={0.14} color="#f2f6f2" />
      </>
    );
  if (li === 611)
    return (
      <>
        <Campo t={t} cerros={false} color="#6a6c42" pasto={7000} radio={10} selva={24} r0={22} hueco={0.4} tierra="#b0906a" /><Sierra t={t} />
        <Casona p={[1.6, 0, -9]} giro={-0.25} /><Surcos z0={-5.5} filas={3} cols={4} e={1} />
        <Uno mov="catrin" ciclo={t / 5} p={[-0.7, 0, -0.9]} giro={0.25} tono={3} /><Uno mov="presume" ciclo={t / 5 + 0.4} p={[0.12, 0, -1.1]} giro={0.0} tono={5} /><Uno mov="viajero" ciclo={t / 1.2} p={[1.3, 0, -3.2 + u * 0.45]} giro={-0.1} tono={6} />
        <Baul p={[-1.35, 0, 0.1]} giro={0.45} /><Baul p={[-1.3, 0.44, 0.08]} giro={0.6} e={0.7} color="#6d4a30" /><Baul p={[0.95, 0, 0.0]} giro={-0.35} e={0.85} />
      </>
    );
  if (li === 612)
    return (
      <>
        <Campo t={t} cerros={false} color="#4e6238" pasto={9000} radio={12} selva={18} r0={24} hueco={0.9} nubes={false} /><Sierra t={t} niebla={0.3} />
        <Surcos z0={-1.6} filas={7} cols={11} hueco={0.3} />
        <Lluvia t={t} fuerza={0.6} centro={V(0, 0, -2)} radio={11} alto={10} n={1100} suelo={0.05} />
        <Nubes t={t} n={11} altura={30} dist={130} ancho={220} opacidad={0.85} arriba="#d8dedf" abajo="#8f9ba0" />
      </>
    );
  if (li === 613)
    return (
      <>
        <Campo t={t} color="#5f6a3c" pasto={6000} radio={8} selva={26} r0={12} /><Surcos z0={-1.7} filas={3} cols={7} />
        <Cafeto p={[-0.98, 0, 0.05]} s={1} e={1.05} /><Cafeto p={[1.0, 0, -0.35]} s={2} e={1.05} />
        <Uno mov="pizca" ciclo={t / 3.4} p={[0.08, 0, -0.45]} giro={0.1} tono={1} /><Uno mov="peonP" ciclo={t / 6} p={[-1.35, 0, -1.1]} giro={0.5} tono={2} />
        <Objeto k="canasta" p={[0.2, 0, 0.62]} e={2.2} /><Granos p={[0.2, 0.17, 0.62]} r={0.2} alto={0.09} n={420} e={1.15} />
      </>
    );
  if (li === 614)
    return (
      <>
        <Campo t={t} cerros={false} color="#7a7448" pasto={0} selva={24} r0={26} /><Sierra t={t} />
        <Malla m={monolito('#cbbfa6')} g={una('patioC', () => caja(18, 0.1, 15, 0, 0.0, -4))} />
        {Array.from({ length: 6 }, (_, i) => <Malla key={i} m={liso(['#8a5a34', '#9a6a3e', '#7e4e2c'][i % 3], 0.85)} g={una(`patio${i}`, () => { const g = new THREE.BoxGeometry(2.6, 0.1, 6, 34, 1, 70); const a = g.attributes.position; for (let j = 0; j < a.count; j++) if (a.getY(j) > 0) a.setY(j, 0.05 + 0.028 * Math.sin(a.getX(j) * 17) + 0.02 * rnd(j)); g.computeVertexNormals(); return g; })} p={[((i % 3) - 1) * 3.0, 0.07, -0.6 - Math.floor(i / 3) * 6.6]} />)}
        <Granos p={[0.0, 0.1, 1.2]} n={1500} r={1.25} alto={0.16} color="#7a4526" e={1.3} />
        {[[-0.85, -0.7, 0.3, 0], [1.3, -2.2, -0.3, 0.5]].map(([a, c, g, f], i) => { const b = Math.sin((t / 1.6 + f) * TAU); return <group key={i}><Uno mov="peonP" ciclo={t / 3.2 + f} p={[a, 0.05, c]} giro={g} tono={i} /><group position={[a + 0.32, 0.12, c + 0.75 + 0.18 * b]} rotation={[-0.72, g, 0]}><Malla m={madera('#a8804e')} g={una('rastrillo', () => junta([new THREE.CylinderGeometry(0.016, 0.016, 1.5, 10).translate(0, 0.75, 0), caja(0.6, 0.12, 0.03, 0, 0, 0)]))} /></group></group>; })}
        <Casona p={[4.5, 0, -17]} giro={-0.2} />
      </>
    );
  if (li === 615)
    return (
      <>
        <Campo t={t} cerros={false} color="#7a7448" pasto={0} selva={24} r0={24} tierra="#b0906a" /><Sierra t={t} />
        {Array.from({ length: 6 }, (_, f) => Array.from({ length: 9 - f }, (_, i) => <Saco key={`${f}${i}`} p={[(i - (8 - f) / 2) * 0.56, f * 0.33 + 0.16, -2.6 + rnd(i + f * 9) * 0.05]} giro={(rnd(i * 3 + f) - 0.5) * 0.14} echado e={1} />))}
        {[[-1.5, -0.3, 0.3], [1.4, -0.1, -0.35], [0.85, 0.5, 0.1]].map(([a, c, g], i) => <Saco key={i} p={[a, 0, c]} giro={g} />)}
        <Granos p={[1.43, 0.78, -0.1]} r={0.13} alto={0.05} n={160} color="#7a4526" e={1.1} />
        <Uno mov="peonP" ciclo={t / 5} p={[-0.55, 0, -1.2]} giro={0.2} tono={1} /><Uno mov="catrin" ciclo={t / 5} p={[0.45, 0, -1.3]} giro={-0.2} tono={3} />
      </>
    );
  if (li === 616)
    return (
      <>
        <Campo t={t} cerros={false} color="#5f7a40" pasto={12000} radio={12} selva={24} r0={22} hueco={0.45} /><Sierra t={t} niebla={0.2} />
        <Casona p={[0, 0, -8.5]} giro={0.14} nombre="HAMBURGO" />
        <Surcos z0={-2.2} filas={2} cols={9} hueco={1.4} />
        <Uno mov="cano" ciclo={t / 5} p={[-0.45, 0, -0.9]} giro={0.2} tono={2} /><Uno mov="sola" ciclo={t / 5} p={[0.45, 0, -1.0]} giro={-0.2} tono={2} />
      </>
    );
  // 617: la taza
  return (
    <>
      <Campo t={t} cerros={false} color="#6a6c42" pasto={7000} radio={9} selva={14} r0={16} hueco={0.8} /><Sierra t={t} /><Surcos z0={-3} filas={4} cols={8} hueco={0.5} /><Mesa w={2.4} />
      <Taza p={[0, 0.85, 0.12]} e={2.1} t={t} />
      <Saco p={[-0.62, 0.85, -0.22]} giro={0.4} e={0.55} /><Granos p={[0.5, 0.85, 0.12]} r={0.2} alto={0.07} n={420} color="#4a2614" e={1.0} /><Granos p={[-0.42, 0.85, 0.28]} r={0.12} alto={0.03} n={120} color="#4a2614" />
      <Cafeto p={[0.95, 0.1, -0.7]} s={1} e={0.95} />
      <pointLight color="#ffe2b0" intensity={4} distance={4} position={[0.8, 1.9, 1.2]} />
    </>
  );
};

// ---------- 3: la tierra que no era de ningún país ----------
const mesaMapa = (nombres: boolean, k: 'nadie' | 'frontera' = 'nadie') => <><Mesa w={3.0} /><Mapa p={[0, 0.985, 0.05]} r={[-Math.PI / 2 + 0.16, 0, 0]} w={1.75} nombres={nombres} k={k} /></>;
const Pais: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 620)
    return (
      <>
        <Salon t={t} muro="#4a3a2a" />{mesaMapa(false)}
        <Vela p={[-0.98, 0.86, -0.35]} t={t} /><Vela p={[0.98, 0.86, -0.35]} t={t + 2} />
        <Halo p={[0.1, 1.08, 0.2]} e={0.42 + 0.08 * Math.sin(t * 3)} color="#ffb040" o={0.22} />
        <pointLight color="#ffd9a0" intensity={1.6} distance={4} position={[0.3, 2.1, 1.1]} />
      </>
    );
  if (li === 621) {
    const j = 0.16 * Math.sin(t * 1.7);
    return (
      <>
        <Campo t={t} cerros={false} color="#8a7c50" pasto={9000} radio={12} selva={24} r0={18} /><Sierra t={t} />
        <group position={[j, 0, -1.4]}>
          <Malla m={liso('#b08a58', 0.95)} g={una('cuerda', () => new THREE.CylinderGeometry(0.022, 0.022, 3.9, 10).rotateZ(Math.PI / 2))} p={[0, 1.02, 0.32]} />
          <Letrero p={[0, 1.22, 0.42]} texto="SOCONUSCO" w={1.0} h={0.3} color="#f0c860" tinta="#6a1c10" />
          <Uno mov="catrin" ciclo={t / 5} p={[-0.88, 0, 0]} giro={0.95} tono={2} /><Uno mov="catrin" ciclo={t / 5 + 0.4} p={[0.88, 0, 0]} giro={-0.95} tono={1} />
        </group>
        <Bandera p={[-1.55, 0, -2.2]} t={t} k="mexico" h={3.0} /><Bandera p={[0.75, 0, -2.4]} t={t + 1} k="centro" h={3.0} />
      </>
    );
  }
  if (li === 622)
    return (
      <>
        <Salon t={t} muro="#3a4a5c" /><Mesa p={[0, 0, 0.1]} w={2.2} />
        <Uno mov="catrin" ciclo={t / 5} p={[-0.62, 0, -0.75]} giro={0.35} tono={1} /><Uno mov="catrin" ciclo={t / 5 + 0.45} p={[0.62, 0, -0.75]} giro={-0.35} tono={3} />
        <Bandera p={[-2.0, 0, -2.2]} t={t * 0.4} k="mexico" h={2.7} /><Bandera p={[1.15, 0, -2.3]} t={t * 0.4 + 1} k="centro" h={2.7} />
        <mesh position={[0, 0.885, 0.2]} rotation={[-Math.PI / 2 + 0.12, 0, 0]} castShadow><planeGeometry args={[0.72, 0.5]} /><meshStandardMaterial side={THREE.DoubleSide} roughness={0.95} map={tex('trato', 720, 500, (g) => { g.fillStyle = '#efe2c0'; g.fillRect(0, 0, 720, 500); g.fillStyle = '#5a2416'; g.textAlign = 'center'; g.font = 'bold 62px Georgia, serif'; g.fillText('ACUERDO', 360, 84); g.font = '30px Georgia, serif'; g.fillText('31 de agosto de 1825', 360, 130); g.fillStyle = '#2b1a10'; g.font = '38px Georgia, serif'; g.fillText('Sin soldados', 360, 220); g.fillText('Sin impuestos', 360, 280); g.strokeStyle = '#22304a'; g.lineWidth = 4; for (const x0 of [110, 430]) { g.beginPath(); for (let i = 0; i < 60; i++) g.lineTo(x0 + i * 3, 400 + Math.sin(i * 0.55) * 18 * Math.cos(i * 0.13)); g.stroke(); } lacre(g, 360, 414, 38); })} /></mesh>
        <Vela p={[-0.82, 0.86, 0.0]} t={t} /><Vela p={[0.82, 0.86, 0.0]} t={t + 3} />
      </>
    );
  if (li === 623)
    return (
      <>
        <Plaza t={t} />
        <Uno mov="cano" ciclo={t / 5} p={[0, 0, -0.9]} giro={0} tono={0} />
        {/* bastón de mando con listones */}
        <group position={[-0.42, 0, -0.55]} rotation={[0.04, 0, 0.03 * Math.sin(t)]}><Malla m={madera('#6a4026')} g={una('baston', () => new THREE.CylinderGeometry(0.018, 0.014, 1.35, 14).translate(0, 0.68, 0))} /><Malla m={liso('#d9b04a', 0.3, 0.9)} g={una('bastonP', () => new THREE.SphereGeometry(0.036, 18, 14).translate(0, 1.38, 0))} />{['#b3262c', '#1d6b45', '#f4efe2'].map((c, i) => <Malla key={c} m={liso(c, 0.6)} g={una(`liston${i}`, () => new THREE.PlaneGeometry(0.03, 0.34, 1, 6).translate(0, -0.17, 0))} p={[-0.02 + i * 0.02, 1.33, 0.025]} r={[0.1 * Math.sin(t * 2 + i), i * 0.5, -0.12 + i * 0.12]} />)}</group>
        <Uno mov="peonP" ciclo={t / 6} p={[-1.25, 0, -1.7]} giro={0.6} tono={2} /><Uno mov="sola" ciclo={t / 5} p={[1.15, 0, -1.6]} giro={-0.6} tono={1} /><Uno mov="peonP" ciclo={t / 6 + 0.4} p={[1.9, 0, -2.4]} giro={-0.6} tono={3} /><Uno mov="sola" ciclo={t / 5 + 0.4} p={[-1.95, 0, -2.5]} giro={0.5} tono={3} />
      </>
    );
  if (li === 624)
    return (
      <>
        <Cueva t={t} />
        <Uno mov="padre" ciclo={t / 5} p={[-0.5, 0, -1.2]} giro={0.35} tono={5} /><Uno mov="padre" ciclo={t / 5 + 0.5} p={[0.55, 0, -1.6]} giro={-0.35} tono={2} />
        <Hoguera p={[0.05, 0, -0.35]} t={t} e={0.5} /><Baul p={[1.45, 0, -1.0]} giro={-0.5} e={0.7} />
        <Linterna p={[-1.35, 0, -0.9]} t={t} luz={7} />
      </>
    );
  if (li === 625) {
    const d = u * 0.75;
    return (
      <>
        <Campo t={t} cerros={false} color="#8a7c50" pasto={5000} radio={12} selva={24} r0={18} hueco={0.4} tierra="#b89a70" /><Sierra t={t} />
        <Tropa mov="soldado" ciclo={t / 1.15} lod={1} gente={Array.from({ length: 18 }, (_, i) => en([((i % 3) - 1) * 0.95 + 0.35, 0, -3.4 - Math.floor(i / 3) * 1.35 + d], 0, 1, i % 4))} />
        <Tropa mov="soldado" ciclo={t / 1.15} lod={0} gente={[en([-0.65, 0, -1.9 + d], 0, 1, 1), en([0.35, 0, -2.0 + d], 0, 1, 2)]} />
        <Caballo tipo="caballo" ciclo={t / 1.75} paso="paso" t={t} position={[1.75, 0, -2.6 + d]} giro={0} />
        <group position={[-1.5, 0, -1.6 + d]}><Bandera p={[0, 0.15, 0]} t={t * 1.3} k="mexico" h={2.7} e={0.95} /><Uno mov="soldado" ciclo={t / 1.15} p={[0.1, 0, -0.1]} giro={0} tono={3} /></group>
        <Bruma t={t} n={8} ancho={8} z0={-9} z1={-2} y={0.25} o={0.13} color="#d8c09a" />
      </>
    );
  }
  if (li === 626 || li === 628)
    return (
      <>
        <Rio t={t} dia />
        <group position={[-1.8 + u * 0.32, -0.36 + 0.03 * Math.sin(t * 1.6), -6.2]} rotation={[0.01 * Math.sin(t), 0.25, 0.015 * Math.sin(t * 1.3)]}>
          <Malla m={madera('#8d6a44')} g={una('balsa', () => junta([...Array.from({ length: 11 }, (_, i) => new THREE.CylinderGeometry(0.12, 0.12, 3.4, 14).rotateZ(Math.PI / 2).translate(0, 0.08, (i - 5) * 0.23)), ...[-1.2, 0, 1.2].map((a) => caja(0.1, 0.07, 2.6, a, 0.23, 0))]))} />
          <Uno mov="peonP" ciclo={t / 5} p={[-0.7, 0.24, 0.2]} giro={0.2} tono={1} /><Saco p={[0.5, 0.25, 0]} giro={0.2} /><Saco p={[1.05, 0.25, 0.2]} giro={-0.3} />
        </group>
        {li === 626 && <><Letrero p={[0.42, 1.55, 0.5]} giro={-0.1} texto="MÉXICO" w={0.8} h={0.27} patas={1.35} color="#e9f0d8" tinta="#1d5a3c" /><Letrero p={[0.8, 2.7, -12.6]} giro={-0.05} texto="GUATEMALA" w={3.2} h={0.8} patas={2.4} color="#dfeaf4" tinta="#2a5f96" /></>}
      </>
    );
  // 627: gente que saluda desde todos lados
  return (
    <>
      <Plaza t={t} />
      {[['cano', -1.35, -1.3, 0.3, 1], ['sola', -0.6, -0.9, 0.12, 2], ['peonP', 0.12, -1.25, 0, 3], ['nino', 0.62, -0.5, -0.1, 0], ['catrin', 1.25, -1.35, -0.25, 2], ['sola', -1.95, -2.4, 0.3, 0], ['peonP', 1.95, -2.5, -0.3, 1], ['cano', 0.5, -2.6, 0, 3]].map(([m, a, c, g, s], i) => <Uno key={i} mov={m as 'cano'} ciclo={t / 5 + i * 0.31} p={[a as number, 0, c as number]} giro={g as number} tono={s as number} e={m === 'nino' ? 0.74 : 1} />)}
    </>
  );
};

// ---------- 4: la marimba ----------
const FiestaT: React.FC<{ t: number }> = ({ t }) => <Malla m={liso('#e8d8a8', 0.7)} g={una('hiloP', () => junta([0, 1, 2].map((k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-6, 4.2, -3 - k * 2.4), V(0, 3.4, -3 - k * 2.4), V(6, 4.2, -3 - k * 2.4)]), 30, 0.008, 5))))} />;
const Papel: React.FC<{ t: number }> = ({ t }) => <><FiestaT t={t} />{Array.from({ length: 30 }, (_, i) => { const [k, j] = [Math.floor(i / 10), i % 10]; const a = (j - 4.5) * 1.05; return <mesh key={i} position={[a, 3.43 + (a / 6) ** 2 * 0.78 - 0.24, -3 - k * 2.4]} rotation={[0.16 * Math.sin(t * 2 + i), 0, 0]} castShadow><planeGeometry args={[0.72, 0.46]} /><meshStandardMaterial side={THREE.DoubleSide} transparent alphaTest={0.4} roughness={0.9} color={['#d83a6a', '#2f9c8c', '#e8a02c', '#6a4ab0', '#d8502c'][(i * 3) % 5]} map={tex('picado', 256, 164, (g) => { g.clearRect(0, 0, 256, 164); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 140); for (let q = 0; q < 8; q++) { g.beginPath(); g.arc(16 + q * 32, 140, 16, 0, TAU); g.fill(); } g.globalCompositeOperation = 'destination-out'; for (let q = 0; q < 8; q++) { g.beginPath(); g.ellipse(128 + Math.cos((q * TAU) / 8) * 36, 74 + Math.sin((q * TAU) / 8) * 36, 13, 7, (q * TAU) / 8, 0, TAU); g.fill(); } for (const x0 of [30, 226]) for (const y0 of [30, 74, 116]) { g.beginPath(); g.moveTo(x0, y0 - 13); g.lineTo(x0 + 13, y0); g.lineTo(x0, y0 + 13); g.lineTo(x0 - 13, y0); g.fill(); } })} /></mesh>; })}</>;
const Musica: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 630) {
    const g = Math.abs(Math.sin(t * 5.5));
    return (
      <>
        <Plaza t={t} />
        <Marimba p={[0, 0, 0]} t={t} doble={1} />
        {[-1, 1].map((s) => { const k = s > 0 ? g : Math.abs(Math.cos(t * 5.5)); return <group key={s} position={[s * 0.2 - 0.05 + 0.08 * Math.sin(t * 1.1 + s), 0.975 + 0.09 * k, 0.12]} rotation={[0.5 - 0.35 * k, s * 0.35, 0]}><Malla m={liso('#a82a22', 0.6)} g={una('baqC', () => new THREE.SphereGeometry(0.024, 20, 14))} /><Malla m={madera('#d0a468')} g={una('baqP', () => new THREE.CylinderGeometry(0.006, 0.006, 0.42, 10).rotateX(Math.PI / 2).translate(0, 0, 0.22))} /></group>; })}
      </>
    );
  }
  if (li === 631 || li === 637)
    return (
      <>
        <Plaza t={t} /><Papel t={t} />
        <Marimba p={[0, 0, -0.75]} t={t} giro={0} doble={1} />
        <Uno mov="marimbero" ciclo={t / 2} p={[-0.55, 0, -1.6]} giro={0} tono={1} /><Uno mov="marimbero" ciclo={t / 2 + 0.4} p={[0.45, 0, -1.6]} giro={0} tono={2} />
        {li === 637 && [[-0.68, 0.75, 1.1], [0.68, 0.55, -1.0]].map(([a, c, d], i) => { const g = t * d * 1.3 + i * 2; const b = 0.03 * Math.abs(Math.sin(t * 6)); return <group key={i} position={[a, b, c - 0.2]} rotation={[0, g, 0]}><Uno mov="presume" ciclo={t / 2} p={[0, 0, -0.32]} giro={0} tono={i} /><Uno mov="cano" ciclo={t / 2} p={[0, 0, 0.32]} giro={Math.PI} tono={i + 1} /></group>; })}
      </>
    );
  if (li === 632)
    return (
      <>
        <Salon t={t} muro="#4a3a2a" /><Mesa w={2.4} />
        <mesh position={[0, 1.02, 0.08]} rotation={[-Math.PI / 2 + 0.3, 0, 0.06]} castShadow geometry={una('papelV', () => { const g = new THREE.PlaneGeometry(0.72, 0.92, 24, 30); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [q, w] = [a.getX(i), a.getY(i)]; a.setZ(i, 0.012 * Math.sin(q * 12) + 0.05 * Math.max(0, Math.abs(w) - 0.36) * 4); } g.computeVertexNormals(); return g; })}>
          <meshStandardMaterial side={THREE.DoubleSide} roughness={0.95} map={tex('p1545', 720, 920, (g) => { g.fillStyle = '#e2cd9c'; g.fillRect(0, 0, 720, 920); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,80,34,${rnd(i) * 0.08})`; g.beginPath(); g.arc(rnd(i * 3) * 720, rnd(i * 5) * 920, 4 + rnd(i * 7) * 44, 0, TAU); g.fill(); } g.fillStyle = '#5a2416'; g.textAlign = 'center'; g.font = 'italic bold 150px Georgia, serif'; g.fillText('1545', 360, 265); g.font = 'italic 56px Georgia, serif'; g.fillText('Jiquipilas, Chiapas', 360, 340); for (let f = 0; f < 10; f++) letraVieja(g, 74, 414 + f * 40, f === 9 ? 330 : 572, f * 37 + 5); const o = g.createLinearGradient(0, 0, 720, 0); for (const [k, a] of [[0, 0.42], [0.07, 0], [0.93, 0], [1, 0.42]]) o.addColorStop(k, `rgba(96,58,22,${a})`); g.fillStyle = o; g.fillRect(0, 0, 720, 920); lacre(g, 566, 822, 50); })} />
        </mesh>
        <Vela p={[-0.72, 0.86, -0.25]} t={t} /><Frasco p={[0.68, 0.85, -0.2]} color="#16141c" e={0.9} lleno={0.6} />
        <pointLight color="#ffd9a0" intensity={5} distance={4} position={[-0.5, 1.8, 1]} />
      </>
    );
  if (li === 633)
    return (
      <>
        <Campo t={t} color="#a08048" pasto={6000} radio={9} selva={20} r0={18} tierra="#b98a5c" /><Palma p={[-3.4, 0, -4.5]} t={t} /><Palma p={[3.6, 0, -6]} s={1.7} t={t} />
        {/* marimba de suelo: teclas sobre calabazos */}
        <group position={[0, 0.46, 0.12]}>
          <Malla m={madera('#8a6240')} g={una('balM', () => junta([-0.18, 0.18].flatMap((z) => [new THREE.CylinderGeometry(0.022, 0.022, 1.7, 12).rotateZ(Math.PI / 2).translate(0, 0.42, z), ...[-0.78, 0.78].map((q) => new THREE.CylinderGeometry(0.025, 0.022, 0.92, 12).translate(q, 0, z))])))} />
          <Malla m={liso('#c98a3c', 0.5)} g={una('balC', () => junta(Array.from({ length: 12 }, (_, i) => { const e = 0.115 - i * 0.0048; return new THREE.LatheGeometry([[0, -1.9], [0.55, -1.7], [0.95, -1.05], [0.8, -0.4], [0.4, 0], [0.34, 0.25]].map(([a, b]) => new THREE.Vector2(a * e, b * e)), 24).translate(-0.66 + i * 0.12, 0.39, 0); })))} />
          {Array.from({ length: 12 }, (_, i) => <Malla key={i} m={liso(i % 2 ? '#7a4426' : '#8a5030', 0.45)} g={una(`balT${i}`, () => caja(0.095, 0.03, 0.56 - i * 0.02))} p={[-0.66 + i * 0.12, 0.455 - 0.01 * Math.max(0, Math.sin(t * 9 + i * 2.1)), 0]} />)}
        </group>
        <Uno mov="africano" ciclo={t / 2} p={[0, 0, -0.3]} />
        <Uno mov="nino" ciclo={t / 4} p={[-0.85, 0, -1.2]} giro={0.4} /><Uno mov="nino" ciclo={t / 4 + 0.4} p={[0.9, 0, -1.3]} giro={-0.4} e={0.96} />
      </>
    );
  if (li === 634)
    return (
      <>
        <Plaza t={t} />
        <Marimba p={[0, 0, -0.1]} t={t} doble={0} />
        <Uno mov="marimbero" ciclo={t / 2} p={[0, 0, -1.0]} giro={0} tono={1} />
      </>
    );
  if (li === 635)
    return (
      <>
        <Piso radio={30} rep={14} color="#a08058" /><Malla m={cal('#e6d5b0')} g={una('tallM', () => caja(9, 4.2, 0.2, 0, 2.1, -3.2))} />
        <Malla m={madera('#8a6240')} g={una('tallT', () => junta([caja(3.6, 0.07, 0.4, 0, 1.7, -2.95), caja(3.6, 0.07, 0.4, 0, 2.25, -2.95), ...Array.from({ length: 15 }, (_, i) => caja(0.09, 0.03, 0.34 - 0.012 * i, -1.6 + i * 0.22, 1.76, -2.93)), ...Array.from({ length: 9 }, (_, i) => caja(0.12, 0.6 + rnd(i) * 0.5, 0.05).rotateZ((rnd(i * 3) - 0.5) * 0.2).translate(-3.2 + i * 0.13, 0.4, -2.9))]))} />
        <Marimba p={[0, 0, -0.1]} t={t} doble={suave(x, 0.18, 0.75)} suena={false} />
        <Uno mov="cano" ciclo={t / 4} p={[0.05, 0, -0.95]} giro={0} tono={1} />
        <Linterna p={[-1.45, 0.0, 0.2]} t={t} luz={6} /><pointLight color="#ffd9a0" intensity={14} distance={9} position={[1.2, 2.9, 1.8]} />
        <Motas t={t} n={20} caja={[5, 2.5, 3]} color="#ffeec0" e={0.03} sube={0.02} />
      </>
    );
  if (li === 636)
    return (
      <>
        <Salon t={t} muro="#5c2028" />
        <Marimba p={[0, 0, -1.6]} t={t} /><Uno mov="marimbero" ciclo={t / 2} p={[-0.5, 0, -2.45]} giro={0} tono={1} /><Uno mov="marimbero" ciclo={t / 2 + 0.5} p={[0.5, 0, -2.45]} giro={0} tono={2} />
        {[[-0.62, 0.0, 0], [0.62, -0.35, 2]].map(([a, c, f], i) => <group key={i} position={[a + 0.1 * Math.sin(t * 0.9 + f), 0, c + 0.15 * Math.cos(t * 0.9 + f)]} rotation={[0, t * 1.15 + f, 0]}><Uno mov="catrin" ciclo={t / 3} p={[0, 0, -0.3]} giro={0} tono={i} /><Uno mov="presume" ciclo={t / 3} p={[0.05, 0, 0.32]} giro={Math.PI} tono={i + 2} /></group>)}
      </>
    );
  // 638: el instrumento, sin decir su nombre
  return (
    <>
      <Salon t={t} muro="#2f4a4a" />
      <group rotation={[0, 0.35 * Math.sin(t * 0.4), 0]}><Marimba t={t} suena={false} /></group>
      <Halo p={[0, 1.6, -0.8]} e={3.6} color="#ffd890" o={0.28} />
      <pointLight color="#ffe0b0" intensity={12} distance={7} position={[0.6, 2.7, 1.8]} />
    </>
  );
};

// ---------- 5: el ámbar ----------
const Alacran: React.FC<{ p?: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}><Malla m={liso('#2a1408', 0.3)} g={una('alacr', () => { const tubo = (l: P3[], w: number, n = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map((q) => V(...q))), n, w, 8); return junta([...Array.from({ length: 6 }, (_, i) => new THREE.SphereGeometry(0.11 - Math.abs(i - 2) * 0.011, 20, 14).scale(0.7, 0.55, 1).translate(0.25 - i * 0.1, 0, 0)), ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.42; return new THREE.SphereGeometry(0.052 - i * 0.003, 16, 12).scale(1.15, 1, 1).translate(-0.34 - Math.sin(a) * 0.24, 0.02 + (1 - Math.cos(a)) * 0.24, 0); }), tubo([[-0.41, 0.46, 0], [-0.35, 0.52, 0], [-0.28, 0.49, 0]], 0.02), ...[-1, 1].flatMap((s) => [tubo([[0.3, 0, s * 0.07], [0.46, 0.05, s * 0.24], [0.62, 0.02, s * 0.2]], 0.028), new THREE.SphereGeometry(0.075, 18, 14).scale(1.4, 0.7, 0.8).translate(0.69, 0.02, s * 0.18), tubo([[0.74, 0.02, s * 0.21], [0.86, 0.02, s * 0.2], [0.92, 0.02, s * 0.14]], 0.02), tubo([[0.74, 0.02, s * 0.14], [0.84, 0.02, s * 0.11], [0.91, 0.02, s * 0.12]], 0.018), ...[0.2, 0.08, -0.04, -0.16].map((x, i) => tubo([[x, 0, s * 0.08], [x + (0.12 - i * 0.09), 0.1, s * 0.25], [x + (0.18 - i * 0.13), -0.1, s * 0.4]], 0.016, 16))])]); })} /></group>
);
const Arana: React.FC<{ p?: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}><Malla m={liso('#24120a', 0.45)} g={una('arana', () => junta([new THREE.SphereGeometry(0.2, 24, 18).scale(1.2, 0.9, 1).translate(-0.24, 0.03, 0), new THREE.SphereGeometry(0.13, 22, 16).scale(1.1, 0.75, 0.95).translate(0.06, 0, 0), ...[-1, 1].flatMap((s) => [0.9, 0.35, -0.3, -0.85].map((a) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.06, 0, s * 0.08), V(0.06 + Math.sin(a) * 0.25, 0.2, s * (0.1 + Math.cos(a) * 0.25)), V(0.06 + Math.sin(a) * 0.48, -0.08, s * (0.1 + Math.cos(a) * 0.45)), V(0.06 + Math.sin(a) * 0.56, -0.16, s * (0.1 + Math.cos(a) * 0.52))]), 24, 0.018, 7)))]))} /></group>
);
const Resina = (): THREE.Material => liso('#e08a1c', 0.1);
const vitrina = (t: number, hijos: React.ReactNode) => (
  <>
    <Campo t={t} pasto={9000} radio={11} alto={0.35} selva={30} r0={9} /><Mesa w={2.6} />
    <Malla m={monolito('#5f5648')} g={una('bancoA2', () => { const g = new THREE.SphereGeometry(1, 110, 60); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const v = V(a.getX(i), a.getY(i), a.getZ(i)); const k = 1 + 0.12 * Math.sin(v.x * 4 + v.z * 3) + 0.05 * Math.sin(v.z * 11 + v.y * 7); a.setXYZ(i, v.x * k * 0.5, Math.min(0.05, v.y * k * 0.14), v.z * k * 0.3); } g.computeVertexNormals(); return g; })} p={[0, 0.9, 0]} />
    {hijos}
    <pointLight color="#ffb860" intensity={3.2} distance={3} position={[0, 1.25, -0.6]} /><pointLight color="#fff0d8" intensity={3} distance={4} position={[0.7, 1.9, 1.1]} />
    <Motas t={t} n={14} caja={[1.6, 0.8, 1]} p={[0, 0.95, 0]} color="#ffd890" e={0.018} sube={0.02} />
  </>
);
const Ambares: React.FC<T> = ({ t, u, li, x }) => {
  const g = 0.35 * Math.sin(t * 0.45);
  if (li === 640) return vitrina(t, <Ambar p={[0, 1.19, 0.02]} r={[0.1, g, 0.05]} e={0.27} s={1}><Hormiga r={[0.9, 0.5, 0.25]} e={0.85} p={[0, 0.02, 0.1]} /></Ambar>);
  if (li === 647) return vitrina(t, <Ambar p={[0, 1.19, 0.02]} r={[0.1, g, 0.05]} e={0.27} s={3} />);
  if (li === 641)
    return vitrina(t, <><Ambar p={[-0.02, 1.15, 0.08]} r={[0, g, 0]} e={0.21} s={1} /><Ambar p={[-0.42, 1.04, 0.1]} r={[0.4, 1, 0]} e={0.12} s={2} claro={false} /><Ambar p={[0.42, 1.05, 0.12]} r={[0, 2, 0.3]} e={0.13} s={4} claro={false} /><Ambar p={[0.2, 0.99, 0.28]} r={[1, 0.6, 0]} e={0.075} s={5} claro={false} /><Ambar p={[-0.22, 0.99, 0.3]} r={[0, 1.6, 0.5]} e={0.07} s={6} claro={false} /></>);
  if (li === 642) {
    const cae = suave(x, 0.3, 0.92);
    return (
      <>
        <Campo t={t} color="#4e5a34" pasto={8000} radio={8} alto={0.3} selva={34} r0={9} hueco={0.1} />
        <Malla m={madera('#7f6a54')} g={una('algarrobo', () => { const q = new THREE.CylinderGeometry(0.62, 0.86, 9, 90, 120); const a = q.attributes.position; for (let i = 0; i < a.count; i++) { const [X, Y, Z] = [a.getX(i), a.getY(i), a.getZ(i)]; const h = Math.atan2(X, Z); const k = 1 + 0.03 * Math.sin(h * 9 + Y * 1.5) + 0.018 * Math.sin(h * 27 + Y * 5); a.setXYZ(i, X * k, Y, Z * k); } q.computeVertexNormals(); return q.translate(0, 4, 0); })} p={[0, 0, -0.75]} />
        <Malla m={Resina()} g={una('resinaT3', () => {
          // hilos de resina que nacen en una grieta y escurren pegados a la corteza, con la gota gorda en la punta
          const piel = (h: number, Y: number) => (0.86 - (0.24 * (Y + 0.5)) / 9) * (1 + 0.03 * Math.sin(h * 9 + (Y - 4) * 1.5) + 0.018 * Math.sin(h * 27 + (Y - 4) * 5));
          return junta([[-0.30, 0.62, 0.030], [-0.17, 1.02, 0.042], [0.035, 0.80, 0.024], [0.17, 0.70, 0.034], [0.31, 0.95, 0.044]].map(([h0, L, G], i) => {
            const alto = 2.3 - 0.05 * i; const M = 110; const q = new THREE.TubeGeometry(new THREE.LineCurve3(V(0, 0, 0), V(0, 1, 0)), M, 1, 22); const s = q.attributes.position;
            for (let j = 0; j <= M; j++) {
              const v = j < 60 ? (j / 60) * 0.9 : 0.9 + 0.1 * Math.sin(((j - 60) / (M - 60)) * Math.PI / 2); const Y = alto - L * v; const h = h0 + 0.022 * Math.sin(v * 7 + i * 2) + 0.010 * Math.sin(v * 17 + i);
              const gota = Math.exp(-(((v - 0.93) / (v < 0.93 ? 0.2 : 9)) ** 2)); const nudo = 0.35 * Math.exp(-(((v - 0.42 - 0.05 * i) / 0.06) ** 2));
              const k = G * (0.30 + 0.05 * Math.sin(v * 23 + i) + 0.78 * gota + nudo) * Math.sqrt(Math.max(0, 1 - ((v - 0.93) / 0.07) ** 2 * (v > 0.93 ? 1 : 0))) * suave(v, -0.01, 0.05);
              const R = piel(h, Y) + k * 0.42; const [ox, oz] = [Math.sin(h) * R, Math.cos(h) * R - 0.75];
              for (let w = 0; w <= 22; w++) { const a = (w / 22) * TAU; const [d, f] = [Math.cos(a) * k * 1.15, Math.sin(a) * k * 0.85]; s.setXYZ(j * 23 + w, ox + Math.cos(h) * d + Math.sin(h) * f, Y, oz - Math.sin(h) * d + Math.cos(h) * f); }
            }
            q.computeVertexNormals(); return q;
          }));
        })} />
        <mesh position={[0.03, 1.42 - 0.42 * cae, 0.09]} scale={[0.09 + 0.05 * cae, 0.13 + 0.05 * cae, 0.07 + 0.03 * cae]} renderOrder={3}><sphereGeometry args={[1, 36, 26]} /><meshPhysicalMaterial color="#e88a18" emissive="#8a3a04" emissiveIntensity={0.4} transparent opacity={0.6} roughness={0.08} clearcoat={1} depthWrite={false} /></mesh>
        <group position={[0.03, 1.03 - 0.02 * Math.sin(t * 9) * (1 - cae), 0.13]} rotation={[0, 0, 0.5 + 0.08 * Math.sin(t * 11) * (1 - cae)]}><Hormiga p={[0, 0, 0]} r={[Math.PI / 2, Math.PI / 2, 0]} e={0.17} /></group>
        <pointLight color="#ffca80" intensity={4} distance={4} position={[0.8, 2, 1.4]} />
      </>
    );
  }
  if (li === 643) {
    // corte de la tierra: capas y, abajo, el ámbar
    const y0 = 1.35;
    return (
      <>
        <Campo t={t} pasto={0} selva={0} /><Selva n={22} r0={9} r1={22} centro={[0, 2.1, -6]} />
        {[['#4a3524', 2.0, 2.45], ['#7a5636', 1.55, 2.0], ['#94745a', 0.95, 1.55], ['#6b5a52', 0.35, 0.95], ['#4c4448', -0.6, 0.35]].map(([c, a, b], i) => <Malla key={i} m={monolito(c as string)} g={una(`capa${i}`, () => { const q = new THREE.BoxGeometry(9, (b as number) - (a as number), 4, 90, 6, 10); const s = q.attributes.position; for (let j = 0; j < s.count; j++) { const X = s.getX(j); s.setXYZ(j, X, s.getY(j) + 0.07 * Math.sin(X * 1.3 + i) + 0.03 * Math.sin(X * 3.7 + i * 2), s.getZ(j) + (s.getZ(j) > 0 ? 0.08 * Math.sin(X * 5 + s.getY(j) * 9 + i) + 0.05 * rnd(j) : 0)); q.attributes.uv.setXY(j, X * 0.45 + i * 0.37, (s.getY(j) + (a as number)) * 0.45); } q.computeVertexNormals(); return q; })} p={[0, ((a as number) + (b as number)) / 2, -2.4]} />)}
        {[[0, 0.72, 0.17, 1], [-0.72, 0.62, 0.1, 2], [0.75, 0.8, 0.11, 4], [0.35, 0.5, 0.07, 5], [-0.33, 0.86, 0.065, 6]].map(([a, b, e, s], i) => <Ambar key={i} p={[a, b, -0.3]} r={[0.3 * i, i, 0]} e={e * (0.7 + 0.3 * suave(x, 0, 0.6))} s={s} claro={i === 0} />)}
        <Malla m={liso('#2e2219', 1)} g={una('capaF', () => caja(9, 2.9, 3.6, 0, 0.95, -2.62))} />
        <Malla m={liso('#4f7a34', 1)} g={una('pastoC', () => caja(9, 0.08, 3.9, 0, 2.47, -2.4))} />
        {Array.from({ length: 5 }, (_, i) => <ArbolBajo key={i} position={[(i - 2) * 1.7, 2.45, -2.6 - rnd(i)]} semilla={i * 3} escala={0.8 + rnd(i) * 0.3} />)}
        <pointLight color="#ffb050" intensity={5} distance={3} position={[0, y0 - 0.2, 0.7]} /><pointLight color="#fff0dc" intensity={9} distance={7} position={[-1.2, 1.6, 2.2]} />
      </>
    );
  }
  if (li === 644 || li === 648 || li === 649) {
    // 648: solo la lagartija; 649: solo hormiga, araña y alacrán (acertijo)
    const k = li === 648 ? 1 : li === 649 ? 0 : suave(x, 0.42, 0.56);
    return vitrina(t, <><group position={li === 649 ? [0, 0.352, 0] : [-1.6 * k, 0, 0]} scale={li === 649 ? 0.63 : 1}><Ambar p={[-0.3, 1.12, 0.1]} r={[0, g, 0]} e={0.17} s={2} claro={false}><Hormiga r={[0.9, 0.4, 0.2]} e={0.9} p={[0, 0, 0.1]} /></Ambar><Ambar p={[0.06, 1.17, 0.0]} r={[0, g, 0]} e={0.19} s={4} claro={false}><Arana r={[1.15, 0.3, 0]} e={1.05} p={[0.05, 0, 0.05]} /></Ambar><Ambar p={[0.4, 1.11, 0.12]} r={[0, g, 0]} e={0.17} s={6} claro={false}><Alacran r={[1.0, 0.35, 0]} e={0.8} p={[0, -0.05, 0.1]} /></Ambar></group><group position={[1.6 * (1 - k), 0, 0]}><Ambar p={[0, 1.2, 0.02]} r={[0, g * 0.7, 0]} e={0.29} s={1}><Lagartija r={[1.05, 0.25, 0.12]} e={1.3} p={[-0.02, 0.02, 0.12]} /></Ambar></group></>);
  }
  if (li === 645)
    return (
      <>
        <Piso radio={30} rep={12} color="#5e4c3c" />
        {piedra('tunel', 70, (i) => { const f = Math.floor(i / 10); const a = -0.15 + ((i % 10) / 9) * (Math.PI + 0.3); return { p: [Math.cos(a) * 1.95, Math.max(0, Math.sin(a)) * 2.8 + 0.15, 1.8 - f * 1.15], e: [0.62 + rnd(i) * 0.2, 0.55 + rnd(i * 3) * 0.2, 0.8] }; }, '#6d5a4a')}
        <mesh position={[0, 1, -2]} material={liso('#1d150f', 1)}><sphereGeometry args={[7.5, 40, 24]} /></mesh>
        {piedra('fondoT', 12, (i) => ({ p: [((i % 4) - 1.5) * 0.8, Math.floor(i / 4) * 0.85 + 0.2, -5.4], e: [0.7, 0.62, 0.5] }), '#4a3e36')}
        <Malla m={madera('#6e4e32')} g={una('ademe', () => junta([0.7, -1.9, -4.2].flatMap((z) => [caja(0.15, 2.05, 0.15, -1.08, 1.02, z), caja(0.15, 2.05, 0.15, 1.08, 1.02, z), caja(2.5, 0.16, 0.17, 0, 2.08, z)])))} />
        <Uno mov="rielero" ciclo={t / 1.7} p={[0.2, 0, -1.9]} giro={-0.9} tono={1} e={0.94} /><Uno mov="peonP" ciclo={t / 5} p={[0.66, 0, -3.1]} giro={-0.3} tono={2} e={0.92} />
        {[[0.98, 0.95, -0.35], [-0.98, 0.7, -0.5], [1.0, 1.4, -1.0], [0.92, 0.45, 0.1]].map(([a, b, c], i) => <Ambar key={i} p={[a, b, c]} r={[i, i * 2, 0]} e={0.07 + 0.02 * (i % 2)} s={i + 1} claro={i < 2} />)}
        <Linterna p={[0.55, 0.0, -0.9]} t={t} luz={7} e={0.95} /><Vela p={[-0.75, 0.0, -0.7]} t={t} />
        <pointLight color="#ffb868" intensity={14} distance={7} position={[0.2, 1.7, 0.6]} /><pointLight color="#ff9a48" intensity={9} distance={6} position={[0.1, 1.5, -3.4]} />
        <Motas t={t} n={26} caja={[2.4, 2, 5]} p={[0, 0, -1.5]} color="#ffd8a0" e={0.02} sube={0.01} />
      </>
    );
  // 646: pulido y en collar
  return vitrina(t, (
    <>
      <Malla m={liso('#c9ccd0', 0.25, 0.95)} g={una('cadenaA', () => { const c = new THREE.CatmullRomCurve3([V(-0.14, 1.62, -0.22), V(-0.17, 1.4, 0.02), V(-0.08, 1.27, 0.1), V(0, 1.245, 0.115), V(0.08, 1.27, 0.1), V(0.17, 1.4, 0.02), V(0.14, 1.62, -0.22)]); return junta(Array.from({ length: 90 }, (_, i) => { const q = c.getPointAt(i / 89); return new THREE.TorusGeometry(0.007, 0.0022, 6, 12).rotateY(i % 2 ? Math.PI / 2 : 0).translate(q.x, q.y, q.z); })); })} />
      <Malla m={liso('#3a2c40', 0.95)} g={una('bustoA2', () => new THREE.LatheGeometry([...new THREE.SplineCurve([[0.2, 0], [0.222, 0.05], [0.238, 0.2], [0.205, 0.4], [0.115, 0.5], [0.074, 0.6], [0.07, 0.72]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(70), ...Array.from({ length: 12 }, (_, i) => new THREE.Vector2(0.07 * Math.cos(((i + 1) / 12) * Math.PI / 2), 0.72 + 0.02 * Math.sin(((i + 1) / 12) * Math.PI / 2)))], 90).scale(1, 1, 0.62))} p={[0, 0.94, -0.12]} />
      <Ambar p={[0, 1.13, 0.12]} r={[0, g, 0]} e={0.1} s={1} />
      <Malla m={liso('#c9ccd0', 0.25, 0.95)} g={una('engarA', () => new THREE.TorusGeometry(0.02, 0.005, 8, 24))} p={[0, 1.232, 0.115]} />
      <Ambar p={[-0.42, 1.01, 0.18]} e={0.075} s={3} claro={false} /><Ambar p={[0.42, 1.01, 0.16]} e={0.08} s={5} claro={false} /><Ambar p={[0.3, 0.98, 0.32]} e={0.05} s={7} claro={false} />
    </>
  ));
};

// ---------- 6: el tren de la costa ----------
const Carro: React.FC<{ p: P3; t: number; v?: number; children?: React.ReactNode }> = ({ p, t, v = 1, children }) => (
  <group position={p}>
    <Malla m={madera('#8a6440')} g={una('carroC', () => junta([caja(1.5, 0.1, 2.3, 0, 0.85, 0), ...[-0.72, 0.72].flatMap((x) => [caja(0.06, 0.12, 2.3, x, 1.3, 0), caja(0.06, 0.12, 2.3, x, 1.08, 0), ...[-1.1, -0.37, 0.37, 1.1].map((z) => caja(0.07, 0.55, 0.07, x, 1.12, z))]), ...[-0.42, 0.42].map((x) => caja(0.08, 0.08, 2.5, x, 0.85, 2.0))]))} />
    {[-0.86, 0.86].map((x) => <Malla key={x} m={madera('#6a4a30')} g={una('carroR', () => junta([new THREE.TorusGeometry(0.62, 0.05, 10, 44), new THREE.CylinderGeometry(0.1, 0.1, 0.18, 16).rotateX(Math.PI / 2), ...Array.from({ length: 6 }, (_, i) => caja(1.2, 0.05, 0.05).rotateZ((i * Math.PI) / 6))]).rotateY(Math.PI / 2))} p={[x, 0.66, 0]} r={[(t * v) / 0.66, 0, 0]} />)}
    {children}
  </group>
);
const Estacion: React.FC<{ p: P3; nombre?: string }> = ({ p, nombre = 'TAPACHULA' }) => (
  <group position={p}>
    <Malla m={cal('#e4c67e')} g={una('estM', () => caja(13, 3.6, 4, 0, 1.8, -2.4))} /><Malla m={monolito('#c4b698')} g={una('estA', () => caja(15, 0.5, 3.4, 0, 0.2, 1.1))} />
    <Malla m={madera('#7a4a2c')} g={una('estP', () => junta([...[-7, -4.3, -1.5, 1.5, 4.3, 7].map((x) => caja(0.16, 3.0, 0.16, x, 1.9, 2.3)), ...[-7, -4.3, -1.5, 1.5, 4.3, 7].flatMap((x) => [-1, 1].map((s) => caja(0.1, 0.9, 0.1).rotateZ(s * 0.8).translate(x + s * 0.35, 3.05, 2.3))), caja(14.4, 0.16, 0.16, 0, 3.4, 2.3), ...[-4.5, 0, 4.5].map((x) => caja(1.3, 2.4, 0.1, x, 1.6, -0.38))]))} />
    <Malla m={liso('#8f3a2c', 0.7, 0.2)} g={una('estT', () => junta([caja(15, 0.1, 3.6).rotateX(0.16).translate(0, 3.72, 1.2), caja(14, 0.1, 5.2).rotateX(0.001).translate(0, 4.05, -2.4)]))} />
    <Letrero p={[0, 2.72, 2.42]} texto={nombre} w={2.6} h={0.5} color="#f4ead0" tinta="#26221f" />
  </group>
);
const sacosCoche = <>{Array.from({ length: 21 }, (_, i) => <Saco key={i} p={[-3.2 + (i % 11) * 0.62 + (i > 10 ? 0.3 : 0), 1.15 + (i > 10 ? 0.5 : 0), i > 10 ? 0.1 : 0.55]} giro={(rnd(i) - 0.5) * 0.3} e={0.95} />)}</>;
const Tren: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 650) {
    const d = u * 0.8;
    return (
      <>
        <Campo t={t} cerros={false} color="#6f6a42" pasto={9000} radio={11} alto={0.26} selva={30} r0={11} hueco={0.25} tierra="#9f7c58" /><Sierra t={t} />
        <Carro p={[0.55, 0, -6.1 + d]} t={t} v={0.8}><Baul p={[-0.25, 0.9, 0.3]} giro={1.4} /><Baul p={[0.3, 0.9, -0.55]} giro={0.2} color="#6d4a30" /><Saco p={[0.35, 0.9, 0.5]} /></Carro>
        <Animal pack="equines" k="horse" act="walk" s={(t * 0.8) / 1.59} p={[0.55, 0, -3.2 + d]} giro={0} semilla={3} />
        <Uno mov="viajero" ciclo={t / 1.2} p={[-0.62, 0, -2.9 + d]} giro={0} tono={1} /><Uno mov="peonM" ciclo={t / 1.2 + 0.4} p={[1.45, 0, -3.4 + d]} giro={0} tono={2} />
        {pantano(16, 8)}<Bruma t={t} n={8} ancho={8} z0={-8} z1={-2} y={0.2} o={0.14} color="#d8c09a" />
      </>
    );
  }
  if (li === 651) {
    const d = -9 + x * 9.5;
    return (
      <>
        <Campo t={t} cerros={false} color="#6f6a42" pasto={7000} radio={12} alto={0.22} selva={30} r0={17} hueco={0.2} /><Sierra t={t} />
        <group rotation={[0, -1.02, 0]} position={[0.6, 0, -5.5]}><Via largo={70} /><Locomotora p={[d, 0, 0]} t={t} v={2.4} /><Coche p={[d - 11.2, 0, 0]} t={t} v={2.4} /><Coche p={[d - 19.4, 0, 0]} t={t} v={2.4} /></group>
      </>
    );
  }
  if (li === 652)
    return (
      <>
        <Campo t={t} color="#565a38" pasto={7000} radio={10} alto={0.3} selva={44} r0={9} hueco={0.12} tierra="#8a6a4a" />
        <group rotation={[0, Math.PI / 2 - 0.12, 0]} position={[0, 0, -8]}><Via largo={18} /></group>
        <Malla m={madera('#5c4636')} g={una('durmS', () => junta(Array.from({ length: 5 }, (_, i) => caja(2.5, 0.15, 0.26, 0, 0.1, 1.5 + i * 0.7 - 0.9))))} />
        <Uno mov="rielero" ciclo={t / 1.7} p={[-1.0, 0, -0.9]} giro={0.8} tono={1} /><Uno mov="rielero" ciclo={t / 1.7 + 0.5} p={[1.1, 0, -1.7]} giro={-0.75} tono={2} /><Uno mov="viajero" ciclo={t / 1.4} p={[0.1, 0.15, -4.4 + u * 0.4]} giro={0} tono={2} /><Uno mov="catrin" ciclo={t / 5} p={[1.95, 0, -3.2]} giro={-0.5} tono={3} />
        <Bruma t={t} n={10} ancho={14} z0={-12} z1={-5} y={0.7} o={0.13} color="#dfe6d8" />
      </>
    );
  if (li === 653)
    return (
      <>
        <Campo t={t} color="#8a7c50" pasto={0} selva={22} r0={24} tierra="#b89a70" />
        <Estacion p={[0.7, 0, -4.8]} />
        <Via largo={60} z={-1.2} />
        {[['viajero', -0.75, -3.1, 0.1, 5], ['sola', 0.0, -3.0, 0.05, 2], ['catrin', 0.75, -3.2, -0.1, 2], ['nino', 1.2, -2.9, -0.1, 0], ['presume', 1.75, -3.2, -0.2, 1], ['peonP', 2.5, -3.1, -0.3, 1]].map(([m, a, c, g, s], i) => <Uno key={i} mov={m as 'sola'} ciclo={t / (m === 'viajero' ? 1.6 : 5) + i * 0.3} p={[a as number, 0.45, c as number]} giro={g as number} tono={s as number} e={m === 'nino' ? 0.72 : 1} />)}
        <group position={[-11.2 + 4.6 * suave(x, 0, 0.8), 0, -1.2]}><Locomotora t={t} v={x < 0.8 ? 1.1 : 0} /></group>
      </>
    );
  if (li === 654) {
    const d = -4 + x * 6;
    return (
      <>
        <Campo t={t} cerros={false} color="#6f6a42" pasto={7000} radio={11} alto={0.2} selva={28} r0={18} hueco={0.2} /><Sierra t={t} />
        <group position={[0, 0, -2.6]} rotation={[0, -0.42, 0]}><Via largo={80} />{[8.6, 0.4, -7.8, -16].map((a, i) => <Coche key={i} p={[d + a, 0, 0]} t={t} v={1.7} carga={sacosCoche} />)}<Locomotora p={[d + 19.8, 0, 0]} t={t} v={1.7} /></group>
        <Uno mov="peonP" ciclo={t / 5} p={[-0.35, 0, 0.2]} giro={0.3} tono={1} /><Saco p={[0.35, 0, 0.6]} giro={-0.3} /><Saco p={[0.85, 0, 0.45]} giro={0.2} e={0.95} />
      </>
    );
  }
  // 659: la creciente sacude el puente; 655: ya se lo llevó
  if (li === 655 || li === 659) {
    const s = Math.sin(t * 2.2);
    return (
      <>
        <Rio t={t * 2.6} dia />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.28 + 0.04 * s, -11]}><planeGeometry args={[60, 17]} /><meshStandardMaterial color="#6e5134" roughness={0.35} transparent opacity={0.86} /></mesh>
        {li === 655 ? <Puente p={[0.2, 1.5, -7]} r={[0, 0.22, 0]} roto largo={26} /> : <Puente p={[0.2 + 0.03 * Math.sin(t * 9), 1.5 + 0.03 * Math.sin(t * 13), -7]} r={[0.02 * Math.sin(t * 5), 0.22, 0.012 * Math.sin(t * 7)]} oxido largo={26} />}
        {Array.from({ length: 9 }, (_, i) => { const f = (t * 0.17 + rnd(i)) % 1; return <group key={i} position={[-14 + f * 28, -0.2 + 0.1 * Math.sin(t * 3 + i), -5.5 - rnd(i * 3) * 9]} rotation={[0.2, rnd(i * 5) * 3 + t * 0.3, 0.1]}><Malla m={madera('#5a4330')} g={una('troncoF', () => new THREE.CylinderGeometry(0.14, 0.2, 2.6, 14).rotateZ(Math.PI / 2))} /></group>; })}
        {Array.from({ length: 16 }, (_, i) => <Halo key={i} p={[((t * 3.4 + rnd(i) * 26) % 26) - 13, -0.1, -5 - rnd(i * 7) * 9]} e={0.9 + rnd(i) * 0.8} color="#d8c8b0" o={0.24} />)}
        <Lluvia t={t} fuerza={1} centro={V(0, 0, -3)} radio={11} alto={10} n={2200} suelo={0} />
        <Nubes t={t * 3} n={13} altura={24} dist={95} ancho={190} opacidad={0.95} arriba="#6a7278" abajo="#343a40" />
        <Bruma t={t * 3} n={14} ancho={30} z0={-22} z1={-5} y={1.4} o={0.2} color="#aab4b8" e={9} />
      </>
    );
  }
  // 656 y 657: los rieles que quedan
  return (
    <>
      <Campo t={t} cerros={false} color="#7a7a48" pasto={15000} radio={11} alto={0.34} selva={30} r0={14} hueco={0.25} /><Sierra t={t} />
      <group rotation={[0, Math.PI / 2 - 0.1, 0]} position={[0.3, 0, -10]}><Via largo={34} rota /></group>
      {li === 656 ? (
        <><Uno mov="cano" ciclo={t / 6} p={[-0.42, 0.12, -1.7]} giro={0.4} tono={1} /><Uno mov="sola" ciclo={t / 6 + 0.4} p={[-1.0, 0, -2.2]} giro={0.45} tono={2} /><Uno mov="nino" ciclo={t / 5} p={[0.75, 0.1, -1.0]} giro={-0.75} tono={0} e={0.72} /></>
      ) : (
        <><group position={[0, 0, -12.5]} rotation={[0, -Math.PI / 2 - 0.1, 0]}><Locomotora t={t} v={1.0} p={[u * 0.6, 0, 0]} /></group><Uno mov="viajero" ciclo={t / 6} p={[-0.95, 0, -1.7]} giro={0.3} tono={2} /><Uno mov="sola" ciclo={t / 5} p={[-1.5, 0, -2.4]} giro={0.35} tono={1} /><Uno mov="nino" ciclo={t / 4} p={[1.15, 0, -1.9]} giro={-0.4} tono={0} e={0.72} /></>
      )}
    </>
  );
};
export const Nunca: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const ok = useCarga(hayPiedra, traePiedra);
  if (!ok) return null;
  const u = t - t0;
  const q = { t, u, li, x: k01(u / Math.max(0.5, t1 - t0)) };
  if (li < 610) return <Japoneses {...q} />;
  if (li < 620) return <Cafe {...q} />;
  if (li < 630) return <Pais {...q} />;
  if (li < 640) return <Musica {...q} />;
  if (li < 650) return <Ambares {...q} />;
  return <Tren {...q} />;
};
