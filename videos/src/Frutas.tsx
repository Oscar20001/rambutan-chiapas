import React from 'react';
import * as THREE from 'three';
import { Abejita, Aguacate, Bolas, Brote, FlorVainilla, Hueso, Mango, MangoCortado, MangosColgados, Mano, Mata, MataPina, MedioAguacate, Objeto, P3, Pelado, Perezoso, Pina, Polvillo, Racimo, TroncoChicle, Vainas, Vainillal, Zapote } from './Frutas3D';
import { Bruma, caja, cal, Cerros, Fachada, Halo, Iglesia, junta, Malla, Motas, TAU, Uno, V } from './Leyendas';
import { useCarga } from './ModelosReales';
import { ArbolBajo, hayPiedra, k01, liso, madera, monolito, Selva, tex, traePiedra, una } from './MundoMaya';
import { AUREO, rnd, suave } from './Naturaleza';
import { arenaMat, Barco, Bodega, Humo, Linterna, Mesa, Modelo, Monedas, Oceano, plata, Playa, seda, Tela } from './Piratas';
import { Nubes, Pasto, SueloReal } from './Realismo';
import { Fuego } from './Tributo';

// "Frutas con historia": aguacate, mango Ataulfo, vainilla, plátano, chicle y piña. En metros; tomas 500 a 558
type T = { t: number; u: number; li: number; x: number };
const ANDA = 0.96;

// ---------- piezas que se repiten ----------
/** suelo sin pasto: tierra apisonada o empedrado */
export const Piso: React.FC<{ radio?: number; rep?: number; color?: string; losa?: boolean; y?: number; z?: number; cuadro?: [number, number] }> = ({ radio = 170, rep = 60, color = '#c9ad82', losa = false, y = 0, z = 0, cuadro }) => {
  const dibuja = (alto: boolean) => (g: CanvasRenderingContext2D) => {
    g.fillStyle = alto ? '#8a8a8a' : '#d8d8d8'; g.fillRect(0, 0, 512, 512);
    if (losa) for (let f = 0; f < 8; f++) for (let c = 0; c < 6; c++) { const k = rnd(f * 7 + c); const v = Math.round((alto ? 170 : 205) + k * 45); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.roundRect(c * 85.3 + (f % 2) * 42 - 40 + 3, f * 64 + 3, 79, 58, 12); g.fill(); if (f % 2 && c === 5) { g.beginPath(); g.roundRect(c * 85.3 + 88, f * 64 + 3, 79, 58, 12); g.fill(); } }
    for (let i = 0; i < 5200; i++) { const v = rnd(i) > 0.5 ? 255 : 40; g.fillStyle = `rgba(${v},${v},${v},${0.03 + rnd(i * 3) * 0.12})`; const r = 0.6 + rnd(i * 5) ** 6 * 5; g.beginPath(); g.arc(rnd(i * 7) * 512, rnd(i * 11) * 512, r, 0, TAU); g.fill(); }
  };
  const [map, bump] = [false, true].map((a) => { const x = tex(`piso${losa}${a}${rep}`, 512, 512, dibuja(a)); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rep, rep); return x; });
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, z]} receiveShadow>{cuadro ? <planeGeometry args={cuadro} /> : <circleGeometry args={[radio, 80]} />}<meshStandardMaterial map={map} bumpMap={bump} bumpScale={losa ? 2.2 : 1.1} roughness={0.95} color={color} /></mesh>;
};
/** lomas verdes que tapan la línea recta del horizonte */
export const Lomas: React.FC = () => (
  <mesh receiveShadow geometry={una('lomas', () => {
    const g = new THREE.RingGeometry(40, 165, 150, 26).rotateX(-Math.PI / 2);
    const a = g.attributes.position;
    const c = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      const [x, z] = [a.getX(i), a.getZ(i)];
      const d = Math.hypot(x, z);
      const an = Math.atan2(z, x);
      const y = suave(d, 40, 95) * (7 + 3.4 * Math.sin(an * 5 + 1) + 2.2 * Math.sin(an * 11 + d * 0.05) + 1.1 * Math.sin(x * 0.21) * Math.sin(z * 0.17)) - 0.05;
      a.setY(i, y);
      const k = 0.5 + 0.5 * Math.sin(x * 0.16 + Math.sin(z * 0.13) * 2);
      const v = new THREE.Color('#4d6a2c').lerp(new THREE.Color('#87994a'), k * 0.6 + rnd(i) * 0.25);
      c.set([v.r, v.g, v.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.computeVertexNormals();
    return g;
  })}><meshStandardMaterial vertexColors roughness={1} /></mesh>
);
export const Campo: React.FC<{ t: number; color?: string; pasto?: number; radio?: number; alto?: number; selva?: number; r0?: number; hueco?: number; nubes?: boolean; tierra?: string; cerros?: boolean }> = ({ t, color = '#8a7c50', pasto = 12000, radio = 15, alto = 0.18, selva = 28, r0 = 20, hueco = 0.35, nubes = true, tierra, cerros = true }) => (
  <>
    {tierra ? <Piso color={tierra} /> : <SueloReal radio={170} rep={60} color={`#${new THREE.Color(color).lerp(new THREE.Color('#fff3c8'), 0.55).getHexString()}`} />}
    {cerros && <><Lomas /><Cerros color="#4f6e52" z={-125} /></>}
    {pasto > 0 && <Pasto n={pasto} radio={radio} alto={alto} centro={[0, 0, 0]} hueco={0.8} />}
    {selva > 0 && <Selva n={selva} r0={r0} r1={r0 + 26} hueco={hueco} />}
    {nubes && <Nubes t={t} n={7} altura={42} dist={160} ancho={260} opacidad={0.88} />}
  </>
);
const Huacal: React.FC<{ p: P3; giro?: number; e?: number; children?: React.ReactNode }> = ({ p, giro = 0, e = 1, children }) => <group position={p} rotation={[0, giro, 0]} scale={e}><Modelo k="cajon" filtro={/crate_02_crate|_crate$/} />{children}</group>;
/** caja abierta de tablas, llena de la fruta que se ponga */
export const Reja: React.FC<{ p: P3; giro?: number; e?: number; w?: number; d?: number; h?: number; children?: React.ReactNode }> = ({ p, giro = 0, e = 1, w = 0.6, d = 0.42, h = 0.26, children }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <Malla m={madera('#c39a66')} g={una(`reja${w}${d}${h}`, () => junta([
      ...[0, 1, 2].flatMap((i) => [-1, 1].map((s) => caja(w, h / 3 - 0.014, 0.012, 0, (i + 0.5) * (h / 3), (s * d) / 2))),
      ...[0, 1, 2].flatMap((i) => [-1, 1].map((s) => caja(0.012, h / 3 - 0.014, d, (s * w) / 2, (i + 0.5) * (h / 3), 0))),
      ...[-1, 1].flatMap((a) => [-1, 1].map((b) => caja(0.034, h + 0.02, 0.034, a * (w / 2 - 0.02), h / 2, b * (d / 2 - 0.02)))),
      ...Array.from({ length: 5 }, (_, i) => caja(w, 0.012, d / 5 - 0.012, 0, 0.012, ((i - 2) * d) / 5)),
    ]))} />
    {children}
  </group>
);
/** monta frutas en capas dentro de una reja */
const capas = (w: number, d: number, paso: number, y0: number, n: number, f: (p: P3, i: number) => React.ReactNode) => {
  const s: React.ReactNode[] = [];
  let i = 0;
  for (let c = 0; c < n; c++) for (let a = -w / 2 + paso * (0.6 + c * 0.5); a < w / 2 - paso * 0.4; a += paso) for (let b = -d / 2 + paso * (0.6 + c * 0.5); b < d / 2 - paso * 0.4; b += paso) s.push(<React.Fragment key={i}>{f([a, y0 + c * paso * 0.62, b], i++)}</React.Fragment>);
  return s;
};
const RejaMango: React.FC<{ p: P3; giro?: number; e?: number; rojo?: boolean }> = ({ p, giro, e, rojo }) => <Reja p={p} giro={giro} e={e}>{capas(0.6, 0.42, 0.088, 0.21, 2, (q, i) => <Mango p={q} r={[Math.PI / 2 + (rnd(i) - 0.5) * 0.7, rnd(i * 3) * TAU, 0]} rojo={rojo} tallo={false} />)}</Reja>;
const RejaAguacate: React.FC<{ p: P3; giro?: number; e?: number }> = ({ p, giro, e }) => <Reja p={p} giro={giro} e={e}>{capas(0.6, 0.42, 0.1, 0.2, 2, (q, i) => <Aguacate p={[q[0], q[1], q[2]]} r={[Math.PI / 2 + (rnd(i) - 0.5) * 0.5, rnd(i * 3) * TAU, 0]} e={0.95} />)}</Reja>;
const RejaZapote: React.FC<{ p: P3; giro?: number; e?: number }> = ({ p, giro, e }) => <Reja p={p} giro={giro} e={e}>{capas(0.6, 0.42, 0.078, 0.2, 2, (q, i) => <Zapote p={q} r={[rnd(i) * 3, rnd(i * 3) * 3, 0]} />)}</Reja>;
const RejaPina: React.FC<{ p: P3; giro?: number; e?: number }> = ({ p, giro, e }) => <Reja p={p} giro={giro} e={e} w={0.8}>{[-0.28, -0.09, 0.1, 0.29].map((a, i) => <React.Fragment key={i}><Pina p={[a, 0.08, -0.08]} e={0.26} k={0.6 + 0.2 * (i % 2)} r={[0, i, 0]} /><Pina p={[a - 0.02, 0.06, 0.1]} e={0.25} k={0.8} r={[0.06, i * 2, 0.03]} /></React.Fragment>)}</Reja>;
/** letrero de tabla pintado a mano */
export const Letrero: React.FC<{ p: P3; giro?: number; texto: string; w?: number; h?: number; color?: string; tinta?: string; patas?: number }> = ({ p, giro = 0, texto, w = 1.2, h = 0.4, color = '#e8d7a8', tinta = '#7a2417', patas = 0 }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <Malla m={madera('#a37a4c')} g={una(`let${w}${h}${patas}`, () => junta([caja(w + 0.06, h + 0.06, 0.03, 0, 0, -0.02), ...(patas ? [-1, 1].map((s) => caja(0.05, patas, 0.05, s * (w / 2 - 0.08), -h / 2 - patas / 2, -0.03)) : [])]))} />
    <mesh receiveShadow><planeGeometry args={[w, h]} /><meshStandardMaterial roughness={0.9} map={tex(`letr${texto}`, 1024, Math.round((1024 * h) / w), (g) => {
      const H = Math.round((1024 * h) / w);
      g.fillStyle = color; g.fillRect(0, 0, 1024, H);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(110,80,40,${rnd(i) * 0.07})`; g.fillRect(rnd(i * 3) * 1024, rnd(i * 5) * H, 60 + rnd(i * 7) * 260, 2); }
      const ls = texto.split('|');
      g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
      let s = (H / ls.length) * 0.72;
      g.font = `bold ${s}px Georgia, serif`;
      while (ls.some((l) => g.measureText(l).width > 940)) { s *= 0.94; g.font = `bold ${s}px Georgia, serif`; }
      ls.forEach((l, i) => g.fillText(l, 512, (H * (i + 0.53)) / ls.length));
    })} /></mesh>
  </group>
);
/** puesto de mercado: toldo de colores y tarima */
export const Puesto: React.FC<{ p: P3; giro?: number; a?: string; b?: string; children?: React.ReactNode }> = ({ p, giro = 0, a = '#b8322a', b = '#f0e4c8', children }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <Malla m={madera('#9a7148')} g={una('pstM', () => junta([...[-1.45, 1.45].flatMap((x) => [[-0.75, 2.5], [0.75, 2.25]].map(([z, h]) => new THREE.CylinderGeometry(0.035, 0.04, h, 10).translate(x, h / 2, z))), ...Array.from({ length: 9 }, (_, i) => caja(2.8, 0.035, 0.135, 0, 0.78 - i * 0.03, -0.55 + i * 0.145)), caja(2.8, 0.09, 0.05, 0, 0.7, -0.6), caja(2.8, 0.3, 0.04, 0, 0.4, 0.72), ...[-1.3, 0, 1.3].flatMap((x) => [-0.55, 0.62].map((z) => caja(0.06, 0.72, 0.06, x, 0.36, z)))]))} />
    <mesh castShadow geometry={una('toldo', () => { const g = new THREE.PlaneGeometry(3.3, 2.0, 24, 12).rotateX(-Math.PI / 2 + 0.16); const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + 2.42 - 0.07 * Math.cos((q.getX(i) / 1.45) * Math.PI * 0.5) - 0.05 * Math.sin(q.getZ(i) * 2.4)); g.computeVertexNormals(); return g; })}>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.95} map={tex(`toldo${a}${b}`, 512, 64, (g) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect((i * 512) / 12, 0, 512 / 12 + 1, 64); } })} />
    </mesh>
    {children}
  </group>
);
/** calle de pueblo de día, con iglesia al fondo */
export const Plaza: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Piso radio={170} rep={70} color="#b9a27c" losa />
    <Fachada p={[-6.4, 0, -4]} giro={0.5} w={7} h={3.8} color="#e6c56a" banda="#a4502c" />
    <Fachada p={[6.6, 0, -5]} giro={-0.5} w={7} h={3.9} color="#8fb7b0" banda="#3f6a68" />
    <Fachada p={[-9.5, 0, -14]} giro={0.6} w={7} h={3.7} color="#d99077" banda="#7a3428" />
    <Fachada p={[9.8, 0, -15]} giro={-0.6} w={7} h={3.8} color="#efe3c6" banda="#94502e" />
    <Iglesia p={[0, 0, -30]} t={t} />
    {[[-4.6, -11], [4.8, -12], [-13, -8], [13, -9]].map(([a, c], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 4 + 2} escala={0.9} />)}
    <Nubes t={t} n={7} altura={40} dist={150} ancho={240} opacidad={0.88} />
  </>
);
/** salón elegante del siglo XVIII */
export const Salon: React.FC<{ t: number; muro?: string }> = ({ t, muro = '#3f5a52' }) => (
  <>
    <Malla m={madera('#8a5c38')} sombra={false} g={una('salP', () => junta(Array.from({ length: 30 }, (_, i) => caja(0.29, 0.04, 14, (i - 14.5) * 0.3, -0.02 - rnd(i) * 0.004, -1))))} />
    <mesh position={[0, 2.4, -4]} receiveShadow><planeGeometry args={[11, 4.8]} /><meshStandardMaterial roughness={0.85} color="#ffffff" map={tex(`tapiz${muro}`, 512, 512, (g) => {
      g.fillStyle = muro; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(232,208,150,.30)'; g.lineWidth = 3;
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const [x, y] = [a * 128 + (b % 2) * 64, b * 128]; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos((k * TAU) / 6) * 16, y + Math.sin((k * TAU) / 6) * 16, 15, 7, (k * TAU) / 6, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(x, y + 30); g.quadraticCurveTo(x + 18, y + 50, x, y + 74); g.stroke(); }
    })} /></mesh>
    <Malla m={madera('#5b3a22')} g={una('salZ', () => junta([caja(11, 0.9, 0.08, 0, 0.45, -3.95), caja(11, 0.07, 0.14, 0, 0.94, -3.93), caja(11, 0.16, 0.16, 0, 4.7, -3.93), ...Array.from({ length: 9 }, (_, i) => caja(0.95, 0.6, 0.04, (i - 4) * 1.2, 0.46, -3.88))]))} />
    {[-3.1, 3.1].map((a) => <group key={a} position={[a, 2.3, -3.8]}><mesh material={liso('#caa24c', 0.35, 0.9)} castShadow><cylinderGeometry args={[0.05, 0.1, 0.22, 16]} /></mesh><Malla m={liso('#f3ead2', 0.6)} g={una('velaS', () => new THREE.CylinderGeometry(0.026, 0.026, 0.24, 12))} p={[0, 0.22, 0]} /><Halo p={[0, 0.44, 0.06]} e={1.0 + 0.05 * Math.sin(t * 11 + a)} o={0.85} /><Halo p={[0, 0.4, 0.07]} e={0.2} color="#fff3cf" o={1} /></group>)}
    <pointLight color="#ffc37a" intensity={22} distance={11} decay={1.5} position={[-2.2, 3.1, 0.4]} /><pointLight color="#ffd09a" intensity={15} distance={10} decay={1.5} position={[2.6, 2.8, 1.6]} />
    <Motas t={t} n={22} caja={[7, 3, 5]} color="#ffe0a8" e={0.045} sube={0.02} />
  </>
);
export const Vela: React.FC<{ p: P3; t: number }> = ({ p, t }) => <group position={p}><Malla m={liso('#caa24c', 0.35, 0.9)} g={una('canV', () => new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.055, 0.015], [0.014, 0.035], [0.012, 0.15], [0.03, 0.17], [0.03, 0.18], [0, 0.18]].map(([a, b]) => new THREE.Vector2(a, b)), 28))} /><Malla m={liso('#f3ead2', 0.6)} g={una('velaM', () => new THREE.CylinderGeometry(0.014, 0.015, 0.2, 12))} p={[0, 0.28, 0]} /><Halo p={[0, 0.4, 0]} e={0.5 + 0.03 * Math.sin(t * 12 + p[0] * 9)} o={0.8} /><Halo p={[0, 0.4, 0]} e={0.1} color="#fff3cf" o={1} /></group>;
/** mesa de trabajo para las tomas de cerca */
export const Cerca: React.FC<{ t: number; fondo?: 'campo' | 'noche'; children?: React.ReactNode }> = ({ t, fondo = 'campo', children }) => (
  <>
    {fondo === 'campo' && <Campo t={t} pasto={6000} radio={9} selva={26} r0={11} />}
    <Mesa w={2.6} />
    {children}
  </>
);
/** roca natural: bulto irregular con grietas y aristas gastadas; las normales se promedian por punto para que no se vea en facetas */
const rocaGeo = (i: number, e: P3) => {
  const g = new THREE.IcosahedronGeometry(1, 9);
  const a = g.attributes.position;
  for (let j = 0; j < a.count; j++) {
    const [x, y, z] = [a.getX(j), a.getY(j), a.getZ(j)];
    const grieta = Math.abs(Math.sin(x * 3.1 + y * 2.3 + z * 1.7 + i * 1.3 + 0.6 * Math.sin(z * 5 + i)));
    const k = 1 + 0.12 * Math.sin(x * 5 + i) * Math.sin(y * 4 + i * 2) + 0.07 * Math.sin(z * 9 + i * 3) + 0.03 * Math.sin(x * 13 + i * 5) * Math.sin(y * 15 + z * 11) - 0.09 * Math.exp(-grieta * 9);
    a.setXYZ(j, x * k * e[0], y * k * e[1], z * k * e[2]);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const suma = new Map<string, THREE.Vector3>();
  const clave = (j: number) => `${a.getX(j).toFixed(4)},${a.getY(j).toFixed(4)},${a.getZ(j).toFixed(4)}`;
  for (let j = 0; j < a.count; j++) { const c = clave(j); const v = suma.get(c) ?? new THREE.Vector3(); v.x += n.getX(j); v.y += n.getY(j); v.z += n.getZ(j); suma.set(c, v); }
  for (let j = 0; j < a.count; j++) { const v = suma.get(clave(j))!; const l = v.length() || 1; n.setXYZ(j, v.x / l, v.y / l, v.z / l); }
  return g;
};
export const piedra = (k: string, n: number, f: (i: number) => { p: P3; e: P3 }, color = '#8d8172') => <Malla m={monolito(color)} g={una(k, () => junta(Array.from({ length: n }, (_, i) => { const { p, e } = f(i); return rocaGeo(i, e).rotateY(i * 1.7).translate(...p); })))} />;
/** hoguera con piedras de río, leños y llama viva */
export const Hoguera: React.FC<{ p: P3; t: number; e?: number }> = ({ p, t, e = 1 }) => (
  <group position={p} scale={e}>
    {piedra('hogP', 9, (i) => ({ p: [Math.cos((i * TAU) / 9) * 0.36, 0.06, Math.sin((i * TAU) / 9) * 0.36], e: [0.12 + 0.03 * rnd(i), 0.09 + 0.03 * rnd(i * 3), 0.1] }), '#7b7168')}
    <Malla m={madera('#5b3a24')} g={una('hogL', () => junta(Array.from({ length: 6 }, (_, i) => new THREE.CylinderGeometry(0.03, 0.038, 0.46, 10).rotateX(1.05).translate(0, 0.12, 0.11).rotateY((i * TAU) / 6 + 0.3))))} />
    <Fuego t={t} position={[0, 0.14, 0]} escala={0.5} n={10} luz={20} />
    <Humo p={[0, 0.7, 0]} t={t} n={8} e={0.7} alto={2.6} o={0.16} color="#cfc4b4" viento={0.5} />
  </group>
);
/** boca de cueva vista desde adentro */
export const Cueva: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Piso radio={60} rep={26} color="#8d7758" />
    {piedra('cuevaR', 34, (i) => { const a = -0.25 + (i / 33) * (Math.PI + 0.5); const d = 5.6 + rnd(i) * 1.1; return { p: [Math.cos(a) * d, Math.max(0, Math.sin(a)) * 4.6 + 0.3, -4.4 + rnd(i * 3) * 2.2], e: [1.5 + rnd(i * 5), 1.3 + rnd(i * 7) * 0.7, 2.4] }; }, '#9a8a74')}
    {piedra('cuevaL', 14, (i) => ({ p: [(i % 2 ? 1 : -1) * (4.4 + rnd(i) * 0.8), 0.6 + (i % 3) * 1.3, -1 + Math.floor(i / 3) * 1.1], e: [1.3, 1.3, 1.5] }), '#7f7262')}
    <Selva n={18} r0={24} r1={44} centro={[0, 0, -8]} hueco={0.6} />
    <Nubes t={t} n={6} altura={36} dist={150} ancho={230} opacidad={0.85} />
  </>
);

// ---------- 1: el aguacate y los gigantes ----------
const AguacatesArbol: React.FC<{ p: P3; n?: number; r?: number; e?: number; s?: number }> = ({ p, n = 18, r = 1.5, e = 1.8, s = 0 }) => <group position={p}>{Array.from({ length: n }, (_, i) => { const a = i * AUREO + s; const d = r * Math.sqrt((i + 0.5) / n); return <group key={i} position={[Math.cos(a) * d, (rnd(i * 3 + s) - 0.5) * 0.9, Math.sin(a) * d]}><Aguacate r={[0, a, 0]} e={e} p={[0, -0.13 * e, 0]} /><Malla m={liso('#66713a', 0.9)} g={una('aTal', () => new THREE.CylinderGeometry(0.005, 0.006, 0.7, 6).translate(0, 0.34, 0))} /></group>; })}</group>;
const Gigantes: React.FC<T> = ({ t, u, li, x }) => {
  const suelo = (n: number, r: number) => Array.from({ length: n }, (_, i) => { const a = i * AUREO; const d = r * Math.sqrt((i + 1) / n); return <Aguacate key={i} p={[Math.cos(a) * d, 0.075, Math.sin(a) * d]} r={[Math.PI / 2 + 0.1, a * 3, 0]} e={1.8} />; });
  if (li === 500)
    return (
      <>
        <Campo t={t} color="#7f7850" alto={0.3} pasto={14000} radio={18} selva={34} r0={17} hueco={0.45} />
        <ArbolBajo position={[3.1, 0, -6.2]} semilla={5} escala={1.8} />
        <AguacatesArbol p={[1.5, 4.7, -3.2]} n={18} r={1.3} />
        <Perezoso act="rear" s={1.75 + Math.min(3.8, u * 0.6)} p={[-0.55, 0, -3.0]} giro={0.8} e={2.1} />
        <Bruma t={t} n={18} ancho={22} z0={-12} z1={2} y={0.5} o={0.16} />
        <Motas t={t} n={30} caja={[9, 5, 6]} color="#ffe9b0" e={0.06} />
      </>
    );
  if (li === 501)
    return (
      <>
        <Campo t={t} color="#948a58" alto={0.26} pasto={15000} radio={20} selva={30} r0={24} />
        <Perezoso act="walk" s={t} p={[-3.4 + u * 0.95, 0, -4.2]} giro={Math.PI / 2} e={2.2} />
        <Perezoso act="walk" s={t * 0.95 + 2} p={[-9.4 + u * 0.95, 0, -10]} giro={Math.PI / 2 - 0.1} e={1.9} />
        {piedra('rocas501', 6, (i) => ({ p: [(i - 2.5) * 0.75, 0.1, 1.7 + (i % 2) * 0.4], e: [0.55, 0.45 + rnd(i) * 0.3, 0.45] }))}
        <Uno mov="cuevaO" ciclo={t / 5} p={[-0.95, 0, 1.0]} giro={2.7} tono={1} /><Uno mov="cuevaO" ciclo={t / 4.6 + 0.4} p={[1.1, 0, 1.2]} giro={-2.8} tono={3} />
        <Motas t={t} n={20} caja={[9, 3, 5]} color="#fff0c0" e={0.05} />
      </>
    );
  if (li === 502) {
    const f = suave(u, 0.9, 2.0);
    return (
      <>
        <Campo t={t} color="#7f7850" selva={34} r0={13} />
        <ArbolBajo position={[3.2, 0, -4.6]} semilla={9} escala={1.5} />
        <Perezoso act="idle" s={t * 0.8} p={[-1.0, 0, -0.6]} giro={1.4} e={2.1} />
        {f < 0.99 && <Aguacate p={[2.08 - 0.33 * f, 2.35 - 0.5 * f, -0.13 - 0.18 * f]} r={[0.5 * f, 0, 1.2 * f]} e={2.0} />}
        <AguacatesArbol p={[2.1, 3.3, -0.4]} n={9} r={0.8} e={1.8} s={3} />
        <Motas t={t} n={18} caja={[5, 3, 4]} color="#ffeab0" e={0.05} />
      </>
    );
  }
  if (li === 503)
    return (
      <>
        <Campo t={t} color="#84784c" alto={0.16} selva={34} r0={18} />
        <Perezoso act="walk" s={t} p={[0.6 - u * 0.66, 0, -3.6 - u * 0.7]} giro={Math.PI + 0.75} e={2.1} />
        <Malla m={liso('#5c4024', 1)} g={una('monton', () => { const g = new THREE.SphereGeometry(0.42, 40, 20, 0, TAU, 0, Math.PI / 2).scale(1, 0.32, 1); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * (0.85 + 0.3 * rnd(i))); g.computeVertexNormals(); return g; })} p={[0.55, 0, 0.8]} />
        <Brote p={[0.55, 0.1, 0.8]} k={suave(u, 0.7, 3.6)} e={4.6} />
        <Motas t={t} n={18} caja={[4, 2, 3]} color="#ffeab0" e={0.04} />
      </>
    );
  if (li === 504)
    return (
      <>
        <Campo t={t} color="#8c7a56" alto={0.12} pasto={7000} selva={16} r0={30} />
        <ArbolBajo position={[1.4, 0, -7]} semilla={5} escala={1.7} />
        <group position={[0.2, 0, -1.6]}>{suelo(34, 2.5)}</group>
        {Array.from({ length: 7 }, (_, i) => <Hueso key={i} p={[Math.cos(i * 2.1) * (0.7 + rnd(i)), 0.03, 0.3 + Math.sin(i * 2.1) * 0.8]} r={[i, i * 2, 0]} e={1.5} />)}
        <Humo p={[0, 0.2, -8]} t={t} n={10} e={6} alto={3} o={0.1} color="#c8b894" viento={6} />
      </>
    );
  if (li === 505 || li === 508) {
    if (li === 508)
      return (
        <>
          <Cueva t={t} />
          <Malla m={liso('#7a5c38', 1)} g={una('excava', () => { const g = new THREE.PlaneGeometry(2.6, 2, 50, 40).rotateX(-Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const [q, w] = [a.getX(i), a.getZ(i)]; a.setY(i, 0.12 + 0.05 * Math.sin(q * 7) * Math.sin(w * 6) + 0.012 * rnd(i) - 0.1 * Math.exp(-(q * q + w * w) * 3)); } g.computeVertexNormals(); return g; })} p={[0, 0, 0]} />
          {Array.from({ length: 11 }, (_, i) => <Hueso key={i} p={[Math.cos(i * AUREO) * 0.13 * Math.sqrt(i), 0.09 + 0.014 * Math.sqrt(i), Math.sin(i * AUREO) * 0.1 * Math.sqrt(i)]} r={[i, i * 2, i]} e={1.7 + rnd(i) * 0.7} />)}
          <Malla m={madera('#b98a54')} g={una('brochaM', () => new THREE.CylinderGeometry(0.018, 0.014, 0.3, 14).rotateZ(Math.PI / 2))} p={[0.62 + 0.05 * Math.sin(t * 5), 0.13, 0.3]} r={[0, 0.5, 0.25]} />
          <Malla m={liso('#e2cf9e', 0.95)} g={una('brochaC', () => new THREE.CylinderGeometry(0.02, 0.045, 0.12, 20).rotateZ(-Math.PI / 2))} p={[0.44 + 0.05 * Math.sin(t * 5), 0.085, 0.39]} r={[0, 0.5, 0.25]} />
          <Linterna p={[-0.62, 0.1, -0.5]} t={t} luz={9} e={0.9} />
          {/* fondo y techo de roca: la excavación está dentro de la cueva, sin cielo a la vista */}
          {piedra('cueva508', 46, (i) => { const f = Math.floor(i / 8); const q = i % 8; return { p: [(q - 3.5) * 0.95 + (rnd(i) - 0.5) * 0.5, 0.25 + f * 0.72, -2.5 + f * f * 0.09 + rnd(i * 3) * 0.35], e: [0.95 + rnd(i * 5) * 0.4, 0.75 + rnd(i * 7) * 0.3, 0.8] }; }, '#6f5c46')}
          {piedra('suelta508', 16, (i) => { const l = i % 2 ? 1 : -1; return { p: [l * (1.0 + rnd(i) * 0.9), 0.06, -1.5 + rnd(i * 3) * 1.6], e: [0.12 + rnd(i * 5) * 0.16, 0.1 + rnd(i * 7) * 0.1, 0.14] }; }, '#8a7762')}
          {/* cuadrícula de excavación: estacas, cordel y regla de medir */}
          {[[-0.85, -0.75], [0.85, -0.75], [0.85, 0.62], [-0.85, 0.62]].map(([q, w], i) => <Malla key={i} m={madera('#a9793f')} g={una('estaca508', () => new THREE.CylinderGeometry(0.016, 0.01, 0.34, 10))} p={[q, 0.2, w]} />)}
          <Malla m={liso('#f2ead6', 0.8)} g={una('cordel508', () => junta([[-0.85, -0.75, 0.85, -0.75], [0.85, -0.75, 0.85, 0.62], [-0.85, 0.62, 0.85, 0.62], [-0.85, -0.75, -0.85, 0.62], [0, -0.75, 0, 0.62]].map(([q, w, e, r]) => new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(q, 0.3, w), new THREE.Vector3(e, 0.3, r)), 1, 0.004, 6))))} />
          {Array.from({ length: 6 }, (_, i) => <Malla key={i} m={liso(i % 2 ? '#f4f1e8' : '#1d1b19', 0.6)} g={una('regla508', () => new THREE.BoxGeometry(0.1, 0.014, 0.04))} p={[-0.32 + i * 0.1, 0.15, 0.5]} />)}
          <Objeto k="canasta" p={[0.62, 0.1, -0.5]} e={1.0} />
          <pointLight color="#ffb060" intensity={2.2} distance={6} decay={1.6} position={[-0.5, 1.1, -0.7]} />
        </>
      );
    return (
      <>
        <Cueva t={t} />
        <Hoguera p={[0, 0, -0.35]} t={t} e={0.72} />
        <pointLight color="#ff9a48" intensity={22} distance={9} decay={1.6} position={[0, 0.9, -0.2]} />
        <Uno mov="cueva" ciclo={t / 5} p={[-0.92, 0, -0.9]} giro={0.8} tono={1} /><Uno mov="cueva" ciclo={t / 5.4 + 0.5} p={[0.95, 0, -1.0]} giro={-0.8} tono={3} /><Uno mov="cuevaO" ciclo={t / 5.2 + 0.3} p={[0.15, 0, -2.1]} giro={0} tono={2} e={0.95} />
        <Objeto k="canasta" p={[-0.35, 0, 0.75]} e={1.7} />{capas(0.44, 0.3, 0.12, 0.17, 1, (q, i) => <Aguacate p={[q[0] - 0.35, q[1], q[2] + 0.75]} r={[1.5, i, 0]} e={1.1} />)}
        <MedioAguacate p={[0.35, 0.05, 0.95]} r={[-1.25, 0.3, 0]} e={1.6} />
        {Array.from({ length: 6 }, (_, i) => <Hueso key={i} p={[0.7 + rnd(i) * 0.5, 0.03, 0.4 + rnd(i * 3) * 0.6]} r={[i, i, 0]} e={1.2} />)}
      </>
    );
  }
  if (li === 506)
    return (
      <>
        <Campo t={t} selva={28} r0={15} />
        <Mesa w={2.9} />
        {[0.42, 0.62, 0.86, 1.14, 1.5].map((e, i) => { const k = suave(u, 0.2 + i * 0.4, 0.75 + i * 0.4); return k > 0.01 && <group key={i} position={[-0.92 + i * 0.36 + i * i * 0.028, 0.85, 0.12]} scale={k}><MedioAguacate r={[-0.12, 0.05, 0]} e={e * 2.05} hueso={0.95} /></group>; })}
        <Uno mov="peonF" ciclo={t / 4} p={[-0.62, 0, -1.15]} giro={0.15} tono={1} /><Uno mov="sola" ciclo={t / 5} p={[0.72, 0, -1.2]} giro={-0.2} tono={2} />
        <ArbolBajo position={[3.4, 0, -5]} semilla={5} escala={1.2} /><AguacatesArbol p={[3.0, 3.4, -4.4]} n={12} r={1.2} e={1.5} />
      </>
    );
  // 507: de cerca, el hueso enorme
  return (
    <Cerca t={t}>
      <MedioAguacate p={[-0.12, 0.86, 0.12]} r={[-0.16, 0.18 + 0.12 * Math.sin(t * 0.5), 0]} e={4.4} />
      <Aguacate p={[0.36, 0.85, -0.12]} r={[0, 0.6, 0]} e={3.4} />
      <Hueso p={[0.33, 0.93, 0.33]} r={[0.4, t * 0.25, 0.3]} e={3.2} />
      <pointLight color="#ffe2b0" intensity={4} distance={5} position={[0.9, 1.9, 1.5]} />
    </Cerca>
  );
};

// ---------- 2: el mango Ataulfo ----------
const Ataulfo: React.FC<T> = ({ t, u, li, x }) => {
  const arbol = (p: P3, s: number, e = 1.25, m = 1.9) => <React.Fragment key={s}><ArbolBajo position={p} semilla={s} escala={e} /><MangosColgados p={[p[0] + 0.1, 3.05 * e, p[2] + 0.5]} n={18} r={1.45 * e} alto={1.3} e={m} s={s} /></React.Fragment>;
  if (li === 510)
    return (
      <>
        <Campo t={t} color="#8a7f50" alto={0.16} selva={30} r0={34} />
        {Array.from({ length: 8 }, (_, i) => arbol([(i % 2 ? 1 : -1) * 3.7, 0, -4.8 - Math.floor(i / 2) * 6.5], i + 2, 1.25, 3.4))}
        {/* mangos en primer plano: el gancho habla de árboles de mango y se tienen que ver desde el primer cuadro */}
        <MangosColgados p={[-0.95, 2.55, 1.0]} n={7} r={0.5} alto={0.5} e={2.6} s={3} /><MangosColgados p={[1.25, 2.6, 0.7]} n={8} r={0.55} alto={0.55} e={2.6} s={8} />
        <pointLight color="#ffe6b0" intensity={10} distance={7} decay={1.6} position={[0.4, 2.6, 3.2]} />
        <Uno mov="peonP" ciclo={t / 6} p={[0.0, 0, -1.0]} giro={0.15} tono={1} />
        {[[-1.7, 0.4], [1.9, -0.4]].map(([a, c], i) => <RejaMango key={i} p={[a, 0, c]} giro={0.3 - i * 0.7} e={1.25} />)}
        <Motas t={t} n={24} caja={[7, 4, 8]} p={[0, 0, -3]} color="#ffe9a8" e={0.06} />
      </>
    );
  if (li === 511)
    return (
      <>
        <Playa t={t} orilla={-2.5} />
        <Barco k="galeon" p={[-9 + 5 * x, 0, -50 + 9 * x]} giro={0.95} t={t} bandera="borgoña" />
        <Modelo k="barril" p={[1.75, 0, -0.7]} />
        <RejaMango p={[-0.95, 0, 0.4]} giro={0.35} e={1.6} rojo={false} /><RejaMango p={[0.55, 0, 0.1]} giro={-0.25} e={1.6} />
        <Mango p={[-0.15, 0.06, 1.15]} r={[1.5, 0.4, 0]} e={1.6} /><Mango p={[0.2, 0.06, 1.3]} r={[1.5, 2, 0]} e={1.6} />
        <Uno mov="carga" ciclo={(u * 0.5) / ANDA} p={[-2.1 + u * 0.12, 0, -1.6 + u * 0.35]} giro={0.35} tono={1} />
        <Nubes t={t} n={8} altura={42} dist={160} ancho={260} opacidad={0.9} arriba="#fff0d8" />
      </>
    );
  if (li === 512)
    return (
      <>
        <Plaza t={t} />
        <Uno mov="cano" ciclo={t / 5} p={[0, 0, 0]} giro={0.12} tono={2} />
        <group position={[0, 0, 0.62]}><Mesa w={2.2} /></group>
        <Monedas p={[-0.72, 0.85, 0.72]} r={[0.13, 0.05, 0.1]} n={90} m={plata()} /><Monedas p={[-0.42, 0.85, 0.82]} r={[0.1, 0.04, 0.08]} n={70} />
        {[[0.42, 0.62], [0.6, 0.78], [0.78, 0.6], [0.56, 0.5]].map(([a, c], i) => <Mango key={i} p={[a, 0.9, c]} r={[1.45, i * 1.4, 0]} e={1.65} />)}
        <Malla m={liso('#d9a83a', 0.28, 1)} g={una('anillos', () => junta([[-0.12, 0], [-0.02, 0.08], [0.08, -0.03]].map(([a, c]) => new THREE.TorusGeometry(0.032, 0.007, 12, 32).rotateX(Math.PI / 2 - 0.35).translate(a, 0.02, c))))} p={[-0.05, 0.86, 0.85]} />
        <Letrero p={[0, 2.27, -0.9]} texto="JOYERÍA" w={1.4} h={0.35} patas={2.1} />
      </>
    );
  if (li === 513)
    return (
      <>
        <Campo t={t} color="#8a7f50" selva={26} r0={26} />
        {arbol([1.6, 0, -5.2], 4, 1.4)}{arbol([-5.5, 0, -8], 6)}{arbol([5.6, 0, -9], 8)}
        <Uno mov="cano" ciclo={t / 4} p={[-0.32, 0, -0.1]} giro={0.45} tono={0} />
        <Mango p={[-0.16, 1.29, 0.24]} r={[0.2, t * 0.3, 0.2]} e={1.5} />
        <Mango p={[0.52, 1.75, 0.2]} e={2.0} /><Mango p={[0.8, 1.62, 0.05]} r={[0, 2, 0]} e={2.0} /><Mango p={[0.7, 1.98, -0.1]} r={[0, 1, 0]} e={2.0} />
        <Malla m={liso('#66713a', 0.9)} g={una('ramM', () => junta([[0.54, 1.88, 0.2], [0.82, 1.75, 0.05], [0.72, 2.1, -0.1]].map(([a, b, c]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(a, b, c), V(a, b + 0.5, c - 0.1), V(0.8, 3.3, -0.8)]), 14, 0.009, 7))))} />
        <Letrero p={[0.5, 0.95, 0.55]} giro={-0.2} texto="ÁRBOL|MADRE" w={0.62} h={0.4} patas={0.8} />
      </>
    );
  if (li === 514) {
    const k = suave(u, 0.8, 2.1);
    const v = suave(u, 2.4, 3.6);
    return (
      <>
        <Campo t={t} pasto={6000} radio={9} selva={26} r0={11} />
        <Mesa w={2.6} />
        <Malla m={liso('#8a4a2c', 0.85)} g={una('maceta', () => new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.18, 0.26], [0.2, 0.26], [0.2, 0.31], [0.17, 0.31], [0.16, 0.27], [0, 0.27]].map(([a, b]) => new THREE.Vector2(a, b)), 40))} p={[0, 0.85, 0]} />
        <Malla m={madera('#8f7a52')} g={una('patron', () => junta([new THREE.CylinderGeometry(0.03, 0.036, 0.34, 18).translate(0, 0.17, 0), ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.012, 0.027, 0.13, 12).rotateZ(-s * 0.13).translate(s * 0.02, 0.39, 0))]))} p={[0, 1.1, 0]} />
        <group position={[0.42 * (1 - k), 1.42 + 0.34 * (1 - k), 0.1 * (1 - k)]} rotation={[0, 0, -0.5 * (1 - k)]}>
          <Malla m={liso('#77903f', 0.6)} g={una('pua', () => junta([new THREE.CylinderGeometry(0.02, 0.018, 0.34, 14).translate(0, 0.24, 0), new THREE.CylinderGeometry(0.018, 0.002, 0.13, 14).translate(0, 0.01, 0)]))} />
          <group position={[0, 0.27, 0]}><Brote k={1} e={2.0} p={[0, -0.03, 0]} sin /></group>
        </group>
        {v > 0 && <Malla m={liso('#e9e4d2', 0.7)} g={una(`venda${Math.round(v * 14)}`, () => junta(Array.from({ length: Math.max(1, Math.round(v * 14)) }, (_, i) => new THREE.TorusGeometry(0.037, 0.0085, 8, 30).rotateX(Math.PI / 2 + 0.12).translate(0, 1.36 + i * 0.0135, 0))))} />}
        <Uno mov="cano" ciclo={t / 4} p={[-0.34, 0, -0.55]} giro={0.35} tono={0} />
        <Mango p={[-0.62, 0.92, 0.2]} r={[1.5, 0.5, 0]} e={2} /><Mango p={[-0.8, 0.92, 0.02]} r={[1.5, 2.2, 0]} e={2} />
      </>
    );
  }
  if (li === 515)
    return (
      <>
        <Piso radio={120} rep={50} color="#a8a296" losa />
        {[-1, 0, 1].map((i) => <Fachada key={i} p={[i * 7.2, 0, -7]} w={7} h={5.6} color={['#9a4a38', '#b8a68c', '#7a8a94'][i + 1]} banda="#4a3a30" />)}
        <Puesto p={[0, 0, -0.6]} a="#28527a" b="#f2ead6">
          <RejaMango p={[-0.95, 0.68, 0.0]} e={1.25} /><RejaMango p={[-0.1, 0.68, 0.0]} e={1.25} /><RejaMango p={[0.82, 0.68, 0.0]} e={1.25} />
          <Letrero p={[0, 1.95, 0.8]} texto="HONEY MANGO" w={1.7} h={0.36} color="#f7e2a0" tinta="#a4501a" />
        </Puesto>
        <Uno mov="catrin" ciclo={t / 5} p={[-0.82, 0, 0.75]} giro={2.2} tono={1} /><Uno mov="presume" ciclo={t / 5} p={[0.88, 0, 0.7]} giro={-2.1} tono={1} /><Uno mov="cano" ciclo={t / 5} p={[0.35, 0, -1.75]} giro={0} tono={0} />
        <Nubes t={t} n={6} altura={40} dist={150} ancho={240} opacidad={0.85} />
      </>
    );
  if (li === 516)
    return (
      <>
        <Plaza t={t} />
        <RejaMango p={[-0.75, 0, 0.6]} giro={0.25} e={1.5} /><RejaMango p={[0.6, 0, 0.35]} giro={-0.2} e={1.5} /><RejaMango p={[-0.1, 0.42, 0.4]} giro={0.05} e={1.5} />
        <Uno mov="peonP" ciclo={t / 6} p={[-0.85, 0, -0.75]} giro={0.3} tono={0} /><Uno mov="sola" ciclo={t / 5} p={[0.85, 0, -0.85]} giro={-0.3} tono={2} />
        <Mango p={[0.35, 0.07, 1.25]} r={[1.5, 0.6, 0]} e={1.6} /><Mango p={[0.62, 0.07, 1.4]} r={[1.5, 2.6, 0]} e={1.6} />
      </>
    );
  return (
    <Cerca t={t}>
      <Mango p={[-0.24, 1.06, 0.0]} r={[0.05, t * 0.22, 0.3]} e={3.9} /><Mango p={[0.02, 0.96, -0.24]} r={[1.45, 0.8, 0]} e={3.7} />
      <MangoCortado p={[0.3, 0.92, 0.28]} r={[0.25, 0.5, 0]} e={3.6} />
      <pointLight color="#ffe2b0" intensity={4} distance={5} position={[0.9, 1.9, 1.5]} />
    </Cerca>
  );
};

// ---------- 3: la vainilla ----------
const Invernadero: React.FC = () => (
  <>
    <Piso radio={60} rep={26} color="#9a9484" />
    <Malla m={liso('#e6e8e2', 0.5)} g={una('invM', () => { const g: THREE.BufferGeometry[] = []; const arco = (z: number, r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-3.2, 0, z), V(-3.2, 2.3, z), ...Array.from({ length: 9 }, (_, i) => V(-Math.cos((i / 8) * Math.PI) * 3.2, 2.3 + Math.sin((i / 8) * Math.PI) * 1.9, z)), V(3.2, 2.3, z), V(3.2, 0, z)]), 60, r, 7); for (let i = 0; i < 9; i++) g.push(arco(2.2 - i * 1.1, 0.04)); for (const a of [0, 0.25, 0.5, 0.75, 1]) g.push(new THREE.CylinderGeometry(0.025, 0.025, 9, 7).rotateX(Math.PI / 2).translate(-Math.cos(a * Math.PI) * 3.2, 2.3 + Math.sin(a * Math.PI) * 1.9, -2.2)); for (const s of [-1, 1]) for (const y of [0.8, 1.6]) g.push(new THREE.CylinderGeometry(0.025, 0.025, 9, 7).rotateX(Math.PI / 2).translate(s * 3.2, y, -2.2)); for (let i = -2; i <= 2; i++) g.push(new THREE.CylinderGeometry(0.03, 0.03, 4, 7).translate(i * 1.2, 2, -6.6)); return junta(g); })} />
    <mesh geometry={una('invV', () => { const g = new THREE.CylinderGeometry(3.2, 3.2, 9, 40, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.6, 1); return g.translate(0, 2.3, -2.2); })}><meshPhysicalMaterial color="#dcebee" transparent opacity={0.16} roughness={0.08} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <Selva n={22} r0={13} r1={26} hueco={0.5} />
  </>
);
const Vainilla: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 520 || li === 524) {
    const llega = suave(u, 0.6, 2.4);
    const q = V(0.62 - 0.6 * llega + 0.02 * Math.sin(t * 3), 1.62 - 0.05 * llega + 0.015 * Math.sin(t * 4.3) * (1 - 0.8 * llega), 0.95 - 0.27 * llega);
    return (
      <>
        <Campo t={t} pasto={0} selva={30} r0={7} hueco={0.2} />
        <Vainillal p={[0.12, 0, -0.55]} h={2.6} flores={0} s={2} />
        <FlorVainilla p={[-0.02, 1.52, 0.2]} r={[-0.1, 0.12 * Math.sin(t * 0.7), 0.05]} e={5.6} abre={li === 520 ? 0.12 + 0.88 * suave(u, 0.2, 3.0) : 1} />
        <FlorVainilla p={[-0.42, 1.28, -0.08]} r={[-0.1, -0.35, 2]} e={3.6} abre={li === 520 ? 0.1 : 0.9} />
        {li === 524 && <Abejita p={q.toArray() as P3} t={t} giro={Math.PI + 0.35 * (1 - llega)} e={5.2} />}
        <Polvillo p={[0, 1.55, 0.45]} t={t} e={0.8} />
      </>
    );
  }
  if (li === 521)
    return (
      <>
        <Campo t={t} color="#7a7048" alto={0.14} selva={34} r0={15} />
        {Array.from({ length: 14 }, (_, i) => <Vainillal key={i} p={[(i % 2 ? 1 : -1) * (1.55 + Math.floor(i / 7) * 2.1), 0, 0.2 - (i % 7) * 1.7]} h={2.2} s={i % 4} flores={i % 3 === 0 ? 2 : 1} vainas={i % 2 === 0} giro={(i % 2 ? -1 : 1) * 0.7} e={1.05} />)}
        <Uno mov="interprete" ciclo={t / 4.5} p={[-0.48, 0, 0]} giro={0.4} tono={2} e={0.94} /><Uno mov="observa" ciclo={t / 5} p={[0.62, 0, -1.1]} giro={-0.4} tono={1} />
        <Motas t={t} n={24} caja={[6, 3, 6]} color="#ffeab0" e={0.05} />
      </>
    );
  if (li === 522)
    return (
      <>
        <Campo t={t} color="#857650" selva={26} r0={13} />
        <Uno mov="vierte" ciclo={t / 2.6} p={[0, 0, -0.35]} giro={0.3} tono={1} />
        <Objeto k="canasta" p={[-0.85, 0, 0.55]} e={1.8} /><Vainas p={[-0.85, 0.42, 0.55]} r={[0.6, 0.4, 1.2]} e={2.2} n={12} seca />
        {Array.from({ length: 40 }, (_, i) => <Malla key={i} m={liso('#6a3a22', 0.7)} g={una('granoC', () => new THREE.SphereGeometry(0.02, 14, 10).scale(1, 0.55, 0.62))} p={[0.95 + Math.cos(i * AUREO) * 0.045 * Math.sqrt(i), 0.05 + 0.05 * (1 - i / 40), 0.6 + Math.sin(i * AUREO) * 0.035 * Math.sqrt(i)]} r={[rnd(i), i, 0]} />)}
        <Vainas p={[0.45, 0.06, 1.1]} r={[1.5, 0, 0.9]} e={2.3} n={12} seca />
      </>
    );
  if (li === 523)
    return (
      <>
        <Invernadero />
        {Array.from({ length: 10 }, (_, i) => <group key={i} position={[(i % 2 ? 1 : -1) * (1.5 + (i % 4 > 1 ? 0.7 : 0)), 0, 0.2 - Math.floor(i / 2) * 1.35]}><Malla m={liso('#a45a38', 0.85)} g={una('macG', () => new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.27, 0.36], [0.3, 0.36], [0.3, 0.42], [0.25, 0.42], [0.24, 0.37], [0, 0.37]].map(([a, b]) => new THREE.Vector2(a, b)), 36))} /><Vainillal p={[0, 0.3, 0]} h={1.75} s={i % 4} flores={2} e={1} abre={0.75} giro={(i % 2 ? -1 : 1) * 0.6} /></group>)}
        <Uno mov="catrin" ciclo={t / 5} p={[-0.25, 0, -0.5]} giro={0.5} tono={1} /><Uno mov="presume" ciclo={t / 5} p={[0.62, 0, -1.4]} giro={-0.3} tono={0} />
      </>
    );
  if (li === 525)
    return (
      <>
        <Campo t={t} color="#7a7048" alto={0.14} selva={34} r0={13} />
        <Vainillal p={[-0.08, 0, 0.56]} h={1.75} s={3} flores={0} giro={0} e={0.9} />
        <FlorVainilla p={[0.09, 1.02, 0.36]} r={[-0.3, 0.5, 0]} e={1.8} /><FlorVainilla p={[-0.15, 1.18, 0.68]} r={[0, -0.3, 1]} e={1.7} abre={0.85} />
        <Uno mov="nino" ciclo={t / 3.4} p={[0.1, 0, 0]} giro={-0.12} e={0.8} />
        {Array.from({ length: 9 }, (_, i) => <Vainillal key={i} p={[(i % 2 ? 1 : -1) * (1.7 + (i % 3) * 0.8), 0, -1 - Math.floor(i / 2) * 1.6]} h={2.1} s={i % 4} flores={1} giro={(i % 2 ? -1 : 1) * 0.6} />)}
        <Polvillo p={[0, 1.0, 0.5]} t={t} e={0.5} n={18} />
      </>
    );
  return (
    <Cerca t={t}>
      {[-0.42, -0.14, 0.14].map((a, i) => <Vainas key={i} p={[a - 0.1, 0.89, -0.05 + i * 0.05]} r={[-Math.PI / 2, 0, 0.35 + 0.12 * (i - 1)]} e={3.0} n={12} seca />)}
      <FlorVainilla p={[0.42, 1.02, 0.22]} r={[-0.55, -0.25, 0.2]} e={4.2} />
      <Monedas p={[0.58, 0.85, -0.22]} r={[0.2, 0.12, 0.14]} n={260} />
      <pointLight color="#ffe2b0" intensity={5} distance={5} position={[0.9, 1.9, 1.5]} />
    </Cerca>
  );
};

// ---------- 4: el plátano ----------
const platanar = (n: number, seca: number, o: { racimo?: 'verde' | 'malo' | null; igual?: boolean; z0?: number } = {}) => Array.from({ length: n }, (_, i) => { const [c, f] = [i % 4, Math.floor(i / 4)]; return <Mata key={i} p={[(c - 1.5) * 2.7 + (c > 1 ? 0.7 : -0.7) + (o.igual ? 0 : (rnd(i) - 0.5) * 0.7), 0, (o.z0 ?? -2) - f * 3.1 - (o.igual ? 0 : rnd(i * 3))]} s={o.igual ? 0 : i} seca={seca * (o.igual ? 1 : 0.75 + 0.25 * rnd(i * 5))} racimo={o.racimo === undefined ? 'verde' : o.racimo} giro={o.igual ? 0 : (rnd(i * 7) - 0.5) * 1.4} e={o.igual ? 1 : 0.92 + rnd(i * 9) * 0.2} />; });
export const Vagon: React.FC<{ p: P3; t: number }> = ({ p, t }) => (
  <group position={p}>
    <Malla m={madera('#6d4a30')} g={una('vagon', () => junta([caja(5.2, 0.16, 2.1, 0, 0.92, 0), ...Array.from({ length: 8 }, (_, i) => [-1, 1].map((s) => caja(0.09, 1.0, 0.09, -2.45 + i * 0.7, 1.5, s * 0.98))).flat(), ...[1.35, 1.75, 2.0].flatMap((y) => [-1, 1].map((s) => caja(5.1, 0.12, 0.05, 0, y, s * 1.02)))]))} />
    <Malla m={liso('#26221f', 0.6, 0.6)} g={una('ruedasM', () => junta([-1.7, 1.7].flatMap((x) => [-0.72, 0.72].map((z) => new THREE.CylinderGeometry(0.4, 0.4, 0.1, 30).rotateX(Math.PI / 2).translate(x, 0.42, z))).concat([-1.7, 1.7].map((x) => new THREE.CylinderGeometry(0.06, 0.06, 1.7, 12).rotateX(Math.PI / 2).translate(x, 0.42, 0)))))} />
    {[-1.7, 1.7].map((x) => <Malla key={x} m={liso('#8a8076', 0.5, 0.6)} g={una('rayosM', () => junta([0, 1, 2].map((i) => caja(0.66, 0.05, 0.03, 0, 0, 0).rotateZ((i * Math.PI) / 3))))} p={[x, 0.42, 0.79]} r={[0, 0, -t * 4]} />)}
    {Array.from({ length: 9 }, (_, i) => <Racimo key={i} p={[-2.1 + i * 0.53, 2.12, (i % 2 ? 1 : -1) * 0.42 + 0.35]} k="verde" flor={false} filas={5} e={1.15} />)}
  </group>
);
const Platano: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 530)
    return (
      <>
        <Campo t={t} color="#7c6e48" alto={0.1} pasto={8000} selva={20} r0={30} />
        <Mata p={[-1.35, 0, -1.1]} s={1} racimo="maduro" giro={0.55} e={1.0} />{platanar(12, 0, { z0: -4.5 })}
        <Uno mov="peonP" ciclo={t / 6} p={[-0.1, 0, -0.3]} giro={0.0} tono={1} /><Uno mov="sola" ciclo={t / 5} p={[0.72, 0, -0.5]} giro={-0.25} tono={2} />
        <Objeto k="canasta" p={[0.7, 0, 0.55]} e={1.8} /><Mano p={[0.7, 0.24, 0.5]} r={[-0.5, 0.2, 0]} e={1.7} /><Mano p={[0.62, 0.2, 0.68]} r={[-0.4, 0.9, 0]} e={1.6} />
      </>
    );
  if (li === 531)
    return (
      <Cerca t={t}>
        <Mano p={[-0.12, 1.13, -0.05]} r={[0.1, 0.25 + 0.1 * Math.sin(t * 0.5), 0]} e={2.9} n={11} />
        <Objeto k="florero" p={[0.62, 0.85, -0.25]} e={0.75} />
        {Array.from({ length: 5 }, (_, i) => { const f = (t * 0.2 + i / 5) % 1; return <Halo key={i} p={[-0.1 + Math.sin(t + i * 2) * 0.16, 1.3 + f * 0.6, 0.1]} e={0.5} color="#ffe6a0" o={0.22 * Math.sin(Math.PI * f)} />; })}
        <pointLight color="#ffe2b0" intensity={5} distance={5} position={[0.9, 2.0, 1.5]} />
      </Cerca>
    );
  if (li === 532)
    return (
      <>
        <Campo t={t} color="#6f5c3c" alto={0.08} pasto={3000} selva={18} r0={26} />
        <Mata p={[0.15, 0, -0.35]} s={2} seca={0.25 + 0.5 * suave(u, 0.6, 3)} racimo={null} />
        {platanar(8, 0.35, { z0: -4 })}
        {Array.from({ length: 24 }, (_, i) => { const a = -0.3 + (i / 23) * (Math.PI + 0.6); const l = 0.5 + rnd(i) * 0.75; const k = suave(u, 0.2 + rnd(i * 3) * 1.6, 1.2 + rnd(i * 3) * 1.6); return <group key={i} position={[0.15, 0, -0.35]}><Malla m={liso(k > 0.5 ? '#7d2a2c' : '#b79a6c', 0.6)} g={una(`raiz${i}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(Math.cos(a) * 0.13, 0.13, Math.sin(a) * 0.13), V(Math.cos(a) * 0.35, 0.05 + rnd(i) * 0.05, Math.sin(a) * 0.35), V(Math.cos(a + 0.2) * l, 0.02, Math.sin(a + 0.2) * l), V(Math.cos(a + 0.35 * (rnd(i * 9) - 0.3)) * (l + 0.3), -0.03, Math.sin(a) * (l + 0.3))]), 26, 0.022 - rnd(i) * 0.008, 8))} /></group>; })}
        {Array.from({ length: 34 }, (_, i) => { const k = suave(u, 0.6 + rnd(i) * 1.8, 1.4 + rnd(i) * 1.8); const a = rnd(i * 3) * Math.PI; const d = 0.2 + rnd(i * 5) * 0.9; return k > 0.02 && <Malla key={i} m={liso('#efe6dc', 1)} g={una('mohoH', () => junta(Array.from({ length: 26 }, (_, j) => new THREE.SphereGeometry(0.008 + 0.012 * rnd(j), 8, 6).translate(Math.cos(j * AUREO) * 0.012 * Math.sqrt(j), 0.012 + 0.02 * rnd(j * 3), Math.sin(j * AUREO) * 0.012 * Math.sqrt(j)))))} p={[0.15 + Math.cos(a) * d, 0.02, -0.35 + Math.sin(a) * d]} s={k * (0.7 + rnd(i * 7))} />; })}
        <Polvillo p={[0.15, 0.3, 0.3]} t={t} e={1.4} n={26} color="#e8d8c8" />
      </>
    );
  if (li === 533)
    return (
      <>
        <Campo t={t} color="#8a7a52" alto={0.12} pasto={7000} selva={0} />
        <Malla m={madera('#5a4130')} g={una('durmM', () => junta(Array.from({ length: 46 }, (_, i) => caja(0.24, 0.12, 2.5, (i - 23) * 0.75, 0.04, -3))))} />
        <Malla m={liso('#8b8580', 0.35, 0.9)} g={una('rielM', () => junta([-0.72, 0.72].map((z) => caja(40, 0.13, 0.07, 0, 0.16, -3 + z))))} />
        <group position={[-6 + u * 2.4, 0.2, -3]}>{[0, 1, 2, 3].map((i) => <Vagon key={i} p={[3.2 - i * 5.7, 0, 0]} t={t} />)}</group>
        {platanar(12, 0, { z0: -8 })}
        <Uno mov="peonP" ciclo={t / 5} p={[0.85, 0, -0.2]} giro={2.6} tono={1} /><Uno mov="peonF" ciclo={t / 5} p={[-0.95, 0, 0]} giro={-2.7} tono={3} />
        <Humo p={[4 + u, 3, -3.6]} t={t} n={12} e={4} alto={7} o={0.3} color="#6d6660" viento={-6} />
      </>
    );
  if (li === 534)
    return (
      <>
        <Campo t={t} color="#7a6444" alto={0.08} pasto={2600} selva={12} r0={40} />
        {platanar(20, 1, { racimo: 'malo' })}
        <Uno mov="peonP" ciclo={t / 7} p={[0, 0, -0.8]} giro={Math.PI * 0.93} tono={1} />
        {Array.from({ length: 6 }, (_, i) => <Mano key={i} p={[(rnd(i) - 0.5) * 2.6, 0.08, 0.2 - rnd(i * 3) * 2]} r={[0.6, i, 0]} k="malo" e={1.2} />)}
        <Humo p={[0, 0.2, -10]} t={t} n={12} e={8} alto={4} o={0.12} color="#b8a888" viento={6} />
      </>
    );
  if (li === 535)
    return (
      <>
        <Plaza t={t} />
        <Puesto p={[0, 0, -0.6]} a="#2f7a4a" b="#f4ecd2">
          {[-1.0, -0.35, 0.3, 0.95].map((a, i) => <React.Fragment key={i}><Mano p={[a, 0.86, -0.15]} r={[-0.15, 0.2 * i, 0]} e={1.75} n={10} /><Mano p={[a + 0.12, 0.72, 0.35]} r={[-0.25, -0.2 * i, 0]} e={1.6} n={9} /></React.Fragment>)}
          <Racimo p={[-1.15, 2.2, 0.55]} k="maduro" filas={4} flor={false} e={0.85} /><Racimo p={[1.15, 2.2, 0.55]} k="maduro" filas={4} flor={false} e={0.85} />
          <Letrero p={[0, 2.0, 0.8]} texto="PLÁTANO" w={1.2} h={0.32} color="#f7e2a0" tinta="#2f5a2a" />
        </Puesto>
        <Uno mov="sola" ciclo={t / 5} p={[-0.3, 0, -1.8]} giro={0.1} tono={2} /><Uno mov="peonP" ciclo={t / 6} p={[1.55, 0, 0.95]} giro={-2.5} tono={0} />
      </>
    );
  if (li === 536)
    return (
      <>
        <Campo t={t} color="#7c6e48" alto={0.09} pasto={7000} selva={0} />
        {platanar(28, 0, { igual: true })}
        <Uno mov="cano" ciclo={t / 5} p={[0, 0, -0.4]} giro={0.1} tono={0} />
        <Mano p={[0.02, 1.24, 0.03]} r={[-0.1, 0, 0]} e={0.9} n={7} />
      </>
    );
  return (
    <Cerca t={t}>
      <Pelado p={[-0.22, 0.9, 0.1]} r={[0.05, 0.6 + 0.12 * Math.sin(t * 0.5), -0.1]} e={4.0} />
      <Mano p={[0.36, 0.95, -0.12]} r={[0.3, -0.4, 0]} e={2.3} n={7} />
      <pointLight color="#ffe2b0" intensity={5} distance={5} position={[0.9, 2.0, 1.5]} />
    </Cerca>
  );
};

// ---------- 5: el chicle ----------
const Chicle: React.FC<T> = ({ t, u, li, x }) => {
  const selva = <><Campo t={t} color="#6f6a44" alto={0.18} selva={40} r0={9} hueco={0.4} /><Motas t={t} n={26} caja={[7, 4, 5]} color="#ffeab0" e={0.05} /></>;
  if (li === 540)
    return (
      <>
        {selva}
        <TroncoChicle p={[0, 0, -0.6]} t={t} cortes={Math.min(11, 3 + Math.floor(u * 2.2))} />
        <Uno mov="cano" ciclo={t / 4} p={[-0.78, 0, 0.05]} giro={0.95} tono={1} />
      </>
    );
  if (li === 541)
    return (
      <>
        {selva}
        <ArbolBajo position={[1.1, 0, -2.8]} semilla={7} escala={1.5} />
        {Array.from({ length: 26 }, (_, i) => <group key={i} position={[1.1 + Math.cos(i * AUREO) * 0.33 * Math.sqrt(i), 3.4 + (rnd(i) - 0.5) * 1.3, -2.0 + Math.sin(i * AUREO) * 0.3 * Math.sqrt(i)]}><Zapote e={2.6} /></group>)}
        <Uno mov="observa" ciclo={t / 5} p={[-0.45, 0, -0.4]} giro={0.45} tono={1} />
        <RejaZapote p={[0.55, 0, 0.35]} giro={-0.25} e={1.6} />
        <Zapote p={[0.18, 0.13, 1.15]} r={[-0.55, Math.PI + 0.2, 0]} e={3.2} medio />
      </>
    );
  if (li === 542)
    return (
      <>
        {selva}
        <Hoguera p={[0.25, 0, -0.1]} t={t} e={0.68} />
        <Malla m={liso('#7a4a2c', 0.85)} g={una('ollaCh', () => new THREE.LatheGeometry([[0, 0], [0.2, 0.02], [0.32, 0.16], [0.3, 0.32], [0.24, 0.38], [0.28, 0.43], [0.25, 0.44], [0.21, 0.38], [0.26, 0.3], [0, 0.29]].map(([a, b]) => new THREE.Vector2(a, b)), 44))} p={[0.25, 0.32, -0.1]} />
        <Malla m={liso('#efe6d0', 0.35)} g={una('caldoCh', () => new THREE.CircleGeometry(0.225, 34).rotateX(-Math.PI / 2))} p={[0.25, 0.69 + 0.006 * Math.sin(t * 6), -0.1]} />
        {Array.from({ length: 7 }, (_, i) => { const f = (t * 0.9 + i / 7) % 1; return <Malla key={i} m={liso('#f6efdc', 0.3)} g={una('burCh', () => new THREE.SphereGeometry(0.03, 14, 10, 0, TAU, 0, Math.PI / 2))} p={[0.25 + Math.cos(i * 2.4) * 0.12, 0.69, -0.1 + Math.sin(i * 2.4) * 0.12]} s={f} />; })}
        <Uno mov="calma" ciclo={t / 5} p={[-0.62, 0, -0.35]} giro={0.7} tono={1} /><Uno mov="interprete" ciclo={t / 4.5} p={[0.95, 0, -0.95]} giro={-0.5} tono={3} e={0.94} />
        <Bolas p={[-0.15, 0.0, 0.9]} n={16} r={0.18} e={1.6} />
      </>
    );
  if (li === 543 || li === 548)
    return (
      <>
        <Piso radio={90} rep={40} color="#b7a27c" losa />
        <Malla m={cal('#e8dcc0')} g={una('casaMx', () => junta([caja(9, 3.6, 0.5, 0, 1.8, -3), caja(0.5, 3.6, 5, -4.5, 1.8, -0.7), caja(0.5, 3.6, 5, 4.5, 1.8, -0.7)]))} />
        <Malla m={cal('#a83a26')} g={una('casaMf', () => junta([caja(9.02, 0.7, 0.52, 0, 0.35, -2.98), caja(9.02, 0.24, 0.56, 0, 3.4, -2.98)]))} />
        {li === 543 ? (
          <>
            <Uno mov="interprete" ciclo={t / 4.5} p={[0.2, 0, -0.1]} giro={-0.25} tono={2} e={0.94} />
            <Tela p={[1.3, 2.75, -0.9]} t={t} color="#b8452c" w={1.3} h={2.7} /><Tela p={[-1.35, 2.75, -0.9]} t={t} color="#2f7a6a" w={1.3} h={2.7} />
            <group position={[-0.6, 0, 0.6]}><Malla m={monolito('#b9a98a')} g={una('bancoP', () => caja(0.7, 0.42, 0.5, 0, 0.21, 0))} /><Objeto k="tazon" p={[0, 0.42, 0]} e={1.5} /><Bolas p={[0, 0.48, 0]} n={14} r={0.13} e={1.2} /></group>
            <pointLight color="#ffb870" intensity={7} distance={7} position={[1.2, 2.2, 1.6]} />
          </>
        ) : (
          <>
            <Uno mov="interprete" ciclo={t / 4.5} p={[-0.78, 0, -0.2]} giro={0.3} tono={2} e={0.94} /><Uno mov="calma" ciclo={t / 4} p={[0.02, 0, -0.9]} giro={0} tono={1} /><Uno mov="aguilaV" ciclo={t / 5 + 0.3} p={[0.78, 0, -0.2]} giro={-0.3} tono={3} />
            <group position={[0, 0, 1.0]}><Malla m={monolito('#b9a98a')} g={una('bancoP2', () => caja(0.9, 0.42, 0.5, 0, 0.21, 0))} /><Objeto k="tazon" p={[0, 0.42, 0]} e={1.9} /><Bolas p={[0, 0.5, 0]} n={18} r={0.16} e={1.4} /></group>
          </>
        )}
      </>
    );
  if (li === 544)
    return (
      <>
        <Playa t={t} orilla={-5} arena="#a59a88" />
        {Array.from({ length: 13 }, (_, i) => <Fachada key={i} p={[(i - 6) * 8.4, 0.4, -86 - (i % 3) * 5]} w={8} h={9 + rnd(i) * 9} color={['#8a4a3a', '#a08a74', '#6f6a68', '#9a5c44'][i % 4]} banda="#3a302a" />)}
        <mesh position={[0, 0.15, -92]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[240, 20]} /><meshStandardMaterial color="#6f6a5e" roughness={1} /></mesh>
        <Barco k="mediano" p={[8.5, 0, -36]} giro={2.4} t={t} />
        <Modelo k="muelle" p={[2.6, -1.9, -7]} filtro={/section|planks/} />
        <Uno mov="general" ciclo={t / 5.5} p={[-0.35, 0, 0]} giro={0.2} tono={1} e={1.04} />
        <Huacal p={[0.95, 0, 0.1]} giro={-0.4} e={1.35}><Bolas p={[0, 0.5, 0]} n={20} r={0.2} e={1.3} /></Huacal>
        <Modelo k="barril" p={[-1.7, 0, -1.2]} />
        <Nubes t={t} n={9} altura={36} dist={150} ancho={260} opacidad={0.95} arriba="#e8e2d8" />
      </>
    );
  if (li === 545)
    return (
      <>
        <Bodega t={0} luz={13} />
        <group position={[0, 0, 0.3]}><Mesa w={2.5} /></group>
        <Uno mov="catrin" ciclo={t / 5} p={[0.1, 0, -0.55]} giro={0.05} tono={2} />
        <group position={[-0.52, 0.98, 0.32]} rotation={[0, 0.5 + 0.1 * Math.sin(t), 0]}><Malla m={liso('#d8ccb0', 0.75)} g={una('llantaCh', () => new THREE.TorusGeometry(0.2, 0.062, 18, 50).scale(1, 0.92 + 0.02, 1))} p={[0, 0.13, 0]} r={[-0.3, 0, 0]} /></group>
        <Bolas p={[0.52, 0.85, 0.42]} n={Math.min(30, Math.floor(4 + Math.max(0, u - 1.6) * 9))} r={0.18} e={1.5} />
        <Malla m={liso('#e6dcc4', 0.7)} g={una('bloqCh', () => { const g = new THREE.BoxGeometry(0.34, 0.16, 0.24, 14, 8, 10); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * (1 + 0.05 * Math.sin(a.getY(i) * 30 + i)), a.getY(i) + 0.008 * Math.sin(a.getX(i) * 30), a.getZ(i) * (1 + 0.04 * Math.sin(a.getX(i) * 25))); g.computeVertexNormals(); return g; })} p={[0.02, 0.93, 0.58]} r={[0, 0.3, 0]} />
        <pointLight color="#ffd9a0" intensity={9} distance={6} position={[1.0, 2.3, 1.9]} />
      </>
    );
  if (li === 546) {
    const quedan = Math.max(8, 60 - Math.floor(u * 11));
    return (
      <>
        <Piso radio={90} rep={40} color="#a09a8e" losa />
        <Fachada p={[0, 0, -2.6]} w={8} h={4.6} color="#4f6a5c" banda="#2e3f38" /><Fachada p={[8.2, 0, -2.6]} w={8} h={5.4} color="#8a4a3a" banda="#3a2a24" /><Fachada p={[-8.2, 0, -2.6]} w={8} h={5.6} color="#a08a74" banda="#3a2a24" />
        <group position={[0, 0, -0.2]}><Mesa w={2.6} /></group>
        {[-0.75, 0, 0.75].map((a, i) => <group key={i} position={[a, 0.85, -0.15]}><mesh renderOrder={2} geometry={una('frascoCh', () => new THREE.LatheGeometry([[0, 0], [0.19, 0], [0.21, 0.04], [0.21, 0.36], [0.15, 0.43], [0.16, 0.46]].map(([p, q]) => new THREE.Vector2(p, q)), 40))}><meshPhysicalMaterial color="#eef6f6" transparent opacity={0.18} roughness={0.04} side={THREE.DoubleSide} depthWrite={false} /></mesh>{Array.from({ length: 3 }, (_, k) => k * 20 < quedan && <Bolas key={k} p={[0, 0.01 + k * 0.1, 0]} n={Math.min(20, quedan - k * 20)} r={0.13} e={1.15} colores={[['#e9e0cc', '#efe8d8'], ['#e8a0a8', '#f2c4c4'], ['#b8d8b0', '#dcecc8']][i]} />)}</group>)}
        <Letrero p={[0, 2.35, -1.9]} texto="CHICLE" w={1.9} h={0.5} color="#f2e6c6" tinta="#8a2418" patas={0} />
        <Uno mov="catrin" ciclo={t / 5} p={[-0.78, 0, 0.62]} giro={2.6} tono={1} /><Uno mov="presume" ciclo={t / 5} p={[0.8, 0, 0.55]} giro={-2.6} tono={1} /><Uno mov="catrin" ciclo={t / 5.4 + 0.4} p={[0.1, 0, -1.2]} giro={0} tono={3} />
        <Nubes t={t} n={6} altura={40} dist={150} ancho={240} opacidad={0.85} />
      </>
    );
  }
  return (
    <Cerca t={t}>
      <Bolas p={[-0.2, 0.85, 0.15]} n={34} r={0.2} e={2.3} />
      <Objeto k="tazon" p={[0.5, 0.85, -0.2]} e={1.7} /><Bolas p={[0.5, 0.93, -0.2]} n={16} r={0.15} e={1.4} />
      <pointLight color="#ffe2b0" intensity={5} distance={5} position={[0.9, 2.0, 1.5]} />
    </Cerca>
  );
};

// ---------- 6: la piña ----------
/** la piña va en las manos del señor: mismo vaivén que el movimiento catrinP */
const PinaMano: React.FC<{ t: number }> = ({ t }) => { const f = (t / 5) * TAU; const b = Math.sin(f); return <group position={[0, 0, 0.3]} rotation={[0, 0.08, 0]}><Pina p={[0.02 * b, 1.04 + 0.012 * Math.cos(2 * f), 0.36]} r={[-0.06, 0.35 * b, 0]} e={0.26} k={0.85} /></group>; };
const Pinas: React.FC<T> = ({ t, u, li, x }) => {
  const plato = (p: P3, e = 1, k = 0.8, mal = false, r = 0) => <group position={p}><Malla m={plata()} g={una('charola', () => new THREE.LatheGeometry([[0, 0.02], [0.05, 0.02], [0.04, 0.1], [0.1, 0.12], [0.24, 0.13], [0.26, 0.15], [0.23, 0.145], [0, 0.135]].map(([a, b]) => new THREE.Vector2(a, b)), 50))} s={e} /><Pina p={[0, 0.135 * e, 0]} e={0.34 * e} k={k} mal={mal} r={[0, r, 0]} /></group>;
  if (li === 550 || li === 557) {
    const tapa = li === 557;
    return (
      <>
        <Salon t={t} muro={tapa ? '#5a2f38' : '#3f5a52'} />
        {tapa ? (
          <>
            <Objeto k="comedor" p={[0, 0, 0]} />
            <group position={[0, 0.84, 0.05]}><Malla m={plata()} g={una('charT', () => new THREE.LatheGeometry([[0, 0], [0.36, 0], [0.38, 0.02], [0.34, 0.03], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 60))} /><Malla m={liso('#c9ccd0', 0.18, 1)} g={una('domo', () => junta([new THREE.SphereGeometry(0.29, 50, 26, 0, TAU, 0, Math.PI / 2).scale(1, 1.55, 1).translate(0, 0.03, 0), new THREE.SphereGeometry(0.035, 24, 18).translate(0, 0.51, 0), new THREE.TorusGeometry(0.29, 0.012, 10, 60).rotateX(Math.PI / 2).translate(0, 0.035, 0)]))} p={[0, 0.015 * Math.abs(Math.sin(t * 2.2)), 0]} /></group>
            <Vela p={[-0.68, 0.86, 0]} t={t} /><Vela p={[0.68, 0.86, 0]} t={t + 2} />
          </>
        ) : null}
        <Uno mov={tapa ? 'catrin' : 'catrinP'} ciclo={t / 5} p={tapa ? [-0.85, 0, -1.15] : [0, 0, 0.3]} giro={tapa ? 0.3 : 0.08} tono={1} />
        <Uno mov="presume" ciclo={t / 5} p={tapa ? [0.85, 0, -1.15] : [1.25, 0, -0.9]} giro={-0.35} tono={3} /><Uno mov="catrin" ciclo={t / 5.5 + 0.5} p={[tapa ? 2.0 : -1.35, 0, -1.7]} giro={tapa ? -0.6 : 0.5} tono={2} />
        {!tapa && <PinaMano t={t} />}
        {!tapa && <Uno mov="sola" ciclo={t / 5} p={[-2.2, 0, -2.3]} giro={0.5} tono={1} />}
      </>
    );
  }
  if (li === 551)
    return (
      <>
        <Playa t={t} orilla={-6.5} />
        {[[-1.45, 0.25, 1], [1.5, 0.3, 2], [-2.4, -1.3, 3], [2.6, -1.2, 4], [0.6, 1.15, 5]].map(([a, c, s]) => <MataPina key={s} p={[a, 0, c]} s={s} e={1.15} />)}
        <Uno mov="colon" ciclo={t / 5} p={[0.55, 0, -0.9]} giro={-0.45} tono={0} /><Uno mov="observa" ciclo={t / 5} p={[-0.6, 0, -1.0]} giro={0.5} tono={1} />
        <Barco k="galeon" p={[-9, 0, -54]} giro={0.6} t={t} bandera="borgoña" e={0.8} /><Barco k="mediano" p={[12, 0, -66]} giro={0.4} t={t} fase={2} />
        <Nubes t={t} n={8} altura={42} dist={160} ancho={260} opacidad={0.9} />
      </>
    );
  if (li === 552)
    return (
      <>
        <Bodega t={t} luz={14} />
        <RejaPina p={[-0.75, 0, -0.7]} giro={0.25} e={1.5} />
        <Reja p={[0.75, 0, -0.5]} giro={-0.3} e={1.5} w={0.8}>{[-0.27, 0, 0.27].map((a, i) => <Pina key={i} p={[a, 0.07, 0]} e={0.26} mal r={[0.15 * (i - 1), i, 0.12]} />)}</Reja>
        <Pina p={[0.05, 0.13, 0.7]} e={0.36} mal r={[1.45, 0.3, 0.5]} /><Pina p={[-0.75, 0.13, 0.85]} e={0.34} mal r={[1.5, -0.7, 0]} />
        {Array.from({ length: 16 }, (_, i) => { const a = t * (2.4 + rnd(i)) + i * 2; return <mesh key={i} position={[0.35 + Math.cos(a) * (0.35 + rnd(i) * 0.5), 0.55 + 0.35 * Math.sin(a * 1.3 + i), 0.3 + Math.sin(a) * 0.4]} material={liso('#14100c', 0.6)}><sphereGeometry args={[0.009, 8, 6]} /></mesh>; })}
        <Uno mov="cano" ciclo={t / 5} p={[0.0, 0, -1.9]} giro={0} tono={1} />
      </>
    );
  if (li === 553)
    return (
      <>
        <Salon t={t} muro="#33324e" />
        <Malla m={monolito('#e0dcd2')} g={una('pedestal', () => new THREE.LatheGeometry([[0, 0], [0.34, 0], [0.34, 0.1], [0.24, 0.16], [0.22, 0.86], [0.3, 0.93], [0.32, 1.0], [0, 1.0]].map(([a, b]) => new THREE.Vector2(a, b)), 50))} p={[0, 0, 0]} />
        {plato([0, 0.98, 0], 1.3, 0.85, false, t * 0.35)}
        {[[-0.62, 0.3, 260], [0.62, 0.25, 260], [-0.42, 0.62, 160], [0.42, 0.66, 160]].map(([a, c, n], i) => <Monedas key={i} p={[a, 0, c]} r={[0.36, 0.22 * suave(u, 0.5 + i * 0.3, 1.5 + i * 0.3) + 0.03, 0.26]} n={n} e={1.25} />)}
        <Halo p={[0, 1.6, -0.3]} e={2.2} o={0.28} color="#ffd98a" />
        <Uno mov="catrin" ciclo={t / 5} p={[-0.85, 0, -0.95]} giro={0.5} tono={1} /><Uno mov="presume" ciclo={t / 5} p={[0.85, 0, -1.0]} giro={-0.6} tono={3} />
      </>
    );
  if (li === 554)
    return (
      <>
        <Salon t={t} />
        <Objeto k="comedor" p={[0, 0, 0]} e={1.15} />
        {plato([0, 0.96, 0], 1.25, 0.9, false, 0.4)}
        <Vela p={[-0.62, 0.98, 0]} t={t} /><Vela p={[0.62, 0.98, 0]} t={t + 2} />
        {[[-0.85, 0.42], [0, 0.48], [0.85, 0.42]].map(([a, c], i) => <Objeto key={i} k="plato" p={[a, 0.985, c]} e={1.1} />)}
        <Modelo k="copas" p={[-0.4, 0.98, 0.36]} e={0.9} />
        {[['catrin', -1.35, -0.95, 0.5, 1], ['presume', -0.5, -1.15, 0.12, 2], ['catrin', 0.5, -1.15, -0.15, 0], ['presume', 1.35, -0.95, -0.5, 3]].map(([m, a, c, g, s], i) => <Uno key={i} mov={m as 'catrin'} ciclo={t / 5 + i * 0.27} p={[a as number, 0, c as number]} giro={g as number} tono={s as number} />)}
      </>
    );
  if (li === 555)
    return (
      <>
        <Salon t={t} muro="#5c2028" />
        <mesh position={[0, 1.95, -3.66]}><planeGeometry args={[3.0, 2.3]} /><meshStandardMaterial roughness={0.8} map={tex('jardinRey', 512, 392, (g) => { const q = g.createLinearGradient(0, 0, 0, 392); q.addColorStop(0, '#7d93a0'); q.addColorStop(0.5, '#c9b98c'); q.addColorStop(0.52, '#5e7040'); q.addColorStop(1, '#384a28'); g.fillStyle = q; g.fillRect(0, 0, 512, 392); g.fillStyle = '#9a7a5a'; g.fillRect(150, 120, 212, 84); g.fillStyle = '#5a3a2a'; for (let i = 0; i < 9; i++) g.fillRect(162 + i * 22, 136, 10, 24); g.fillStyle = '#6a4632'; g.beginPath(); g.moveTo(140, 122); g.lineTo(256, 84); g.lineTo(372, 122); g.fill(); for (let i = 0; i < 380; i++) { g.fillStyle = `rgba(${40 + rnd(i) * 40},${70 + rnd(i * 3) * 40},30,.7)`; const s = i % 2 ? 0 : 392; g.beginPath(); g.arc(rnd(i * 5) * 130 + (s ? 382 : 0), 120 + rnd(i * 7) * 150, 6 + rnd(i * 9) * 12, 0, TAU); g.fill(); } })} /></mesh>
        <group position={[0, 0.79, -3.6]} scale={[1, 1, 0.12]}><Uno mov="galan" ciclo={0.2} p={[-0.45, 0, 0.12]} giro={0.35} tono={0} e={0.98} /><Uno mov="catrinP" ciclo={0} p={[0.5, 0, 0.14]} giro={-0.5} tono={2} e={0.94} /><Pina p={[0.34, 0.985, 0.44]} e={0.25} k={0.85} /></group>
        <group position={[0, 1.95, -3.74]} scale={[5.3, 5.3, 5]}><Objeto k="marco" filtro={/frame_01$/} /></group>
        <pointLight color="#ffe0ae" intensity={16} distance={6} position={[0, 3.4, -1.6]} />
        <Uno mov="catrin" ciclo={t / 5} p={[-1.5, 0, -1.2]} giro={2.6} tono={1} />
      </>
    );
  if (li === 556)
    return (
      <>
        <Plaza t={t} />
        <Puesto p={[0, 0, -0.6]} a="#c98a1e" b="#f6eed6">
          {Array.from({ length: 11 }, (_, i) => <Pina key={i} p={[-1.15 + (i % 6) * 0.45 + (i > 5 ? 0.22 : 0), 0.72 + (i > 5 ? -0.05 : 0.04), i > 5 ? 0.35 : -0.05]} e={0.3} k={0.5 + 0.4 * rnd(i)} r={[0, i, (rnd(i) - 0.5) * 0.12]} />)}
          <Letrero p={[0, 2.0, 0.8]} texto="PIÑA DULCE" w={1.5} h={0.34} color="#f7e2a0" tinta="#8a4a12" />
        </Puesto>
        <RejaPina p={[-0.8, 0, 0.85]} giro={0.2} e={1.15} /><RejaMango p={[0.85, 0, 0.85]} giro={-0.2} e={1.2} />
        <Uno mov="sola" ciclo={t / 5} p={[-0.35, 0, -1.8]} giro={0.1} tono={2} /><Uno mov="peonP" ciclo={t / 6} p={[0.75, 0, -1.8]} giro={-0.1} tono={0} />
      </>
    );
  if (li === 559) // el puesto con todas las frutas de la serie, sin letrero: ahí va el título
    return (
      <>
        <Plaza t={t} />
        <Puesto p={[0, 0, -0.6]} a="#c98a1e" b="#f6eed6">
          {Array.from({ length: 4 }, (_, i) => <Pina key={i} p={[-1.15 + i * 0.34, 0.76, -0.1]} e={0.3} k={0.6 + 0.4 * rnd(i)} r={[0, i, 0]} />)}
          <Racimo p={[-0.95, 2.05, 0.5]} k="maduro" filas={4} flor={false} e={0.85} /><Racimo p={[0.95, 2.05, 0.5]} k="maduro" filas={4} flor={false} e={0.85} />
          <group position={[-0.62, 0.62, 0.32]} rotation={[0.2, 0, 0]}><RejaMango p={[0, 0, 0]} e={0.95} rojo /></group>
          <group position={[0.12, 0.62, 0.32]} rotation={[0.2, 0, 0]}><Reja p={[0, 0, 0]} e={0.95}>{capas(0.5, 0.26, 0.1, 0.23, 2, (q, i) => <Aguacate p={[q[0], q[1], q[2]]} r={[Math.PI / 2 + (rnd(i) - 0.5) * 0.3, rnd(i * 3) * 0.6 + Math.PI / 2, 0]} e={0.85} />)}</Reja></group>
          <group position={[0.86, 0.62, 0.32]} rotation={[0.2, 0, 0]}><RejaZapote p={[0, 0, 0]} e={0.95} /></group>
        </Puesto>
        <RejaPina p={[-0.8, 0, 0.95]} giro={0.2} e={1.15} /><RejaMango p={[0.85, 0, 0.95]} giro={-0.2} e={1.2} />
        <Uno mov="sola" ciclo={t / 5} p={[-0.35, 0, -1.8]} giro={0.1} tono={2} /><Uno mov="peonP" ciclo={t / 6} p={[0.6, 0, -1.8]} giro={-0.1} tono={0} />
      </>
    );
  // 558: campo de piñas
  return (
    <>
      <Campo t={t} color="#8a6a44" pasto={0} selva={26} r0={26} />
      {Array.from({ length: 40 }, (_, i) => <MataPina key={i} p={[((i % 8) - 3.5) * 1.05 + (Math.floor(i / 8) % 2) * 0.5, 0, 0.2 - Math.floor(i / 8) * 1.35]} s={i * 1.3} e={1 + rnd(i) * 0.2} fruto={i % 4 !== 1} />)}
      <MataPina p={[0.1, 0, 1.25]} s={2} e={1.35} />
      <Cerros z={-110} color="#6f8a74" />
    </>
  );
};
export const Frutas: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const ok = useCarga(hayPiedra, traePiedra);
  if (!ok) return null;
  const u = t - t0;
  const q = { t, u, li, x: k01(u / Math.max(0.5, t1 - t0)) };
  if (li < 510) return <Gigantes {...q} />;
  if (li < 520) return <Ataulfo {...q} />;
  if (li < 530) return <Vainilla {...q} />;
  if (li < 540) return <Platano {...q} />;
  if (li < 550) return <Chicle {...q} />;
  return <Pinas {...q} />;
};
