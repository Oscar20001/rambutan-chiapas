import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ArmaMaya, DiscoPlumas, EscudoMaya, EstandarteMaya } from './EquipoMaya';
import { Gente, Movimiento, Persona, SUELTA, Tropa } from './Gente';
import { Agua } from './Modelos';
import { Modelo, useCarga } from './ModelosReales';
import { ArbolBajo, B, Selva, Vasija, en, hayPiedra, k01, liso, madera, monolito, piedraMat, tex, traePiedra, una } from './MundoMaya';
import { rnd, suave } from './Naturaleza';
import { JaguarVivo } from './Piezas';
import { Nubes, Pasto, SueloReal } from './Realismo';
import { Flecha, Fuego, Humo, Jicaras, Penacho, Templo } from './Tributo';
import { staticFile } from 'remotion';

// "Los guerreros de México": águilas y jaguares mexicas, Tlahuicole, purépechas, Ocho Venado y Bonampak. En metros; tomas 200 a 261
type P3 = [number, number, number];
type T = { t: number; u: number; li: number; x: number };
const TAU = Math.PI * 2;
const PASO = 1.35; // metros por ciclo de la marcha

/** cilindro con la textura de la piedra a escala y sin estirar */
const rueda = (r1: number, r0: number, h: number, y: number, z = 0, x = 0, tono = 1) => {
  const g = new THREE.CylinderGeometry(r1, r0, h, 56).toNonIndexed();
  const [uv, n] = [g.attributes.uv, g.attributes.normal];
  const p = g.attributes.position;
  const col: number[] = [];
  for (let i = 0; i < uv.count; i++) {
    const tapa = Math.abs(n.getY(i)) > 0.8;
    uv.setXY(i, tapa ? p.getX(i) / 2.6 : (uv.getX(i) * TAU * r0) / 2.6, tapa ? p.getZ(i) / 2.6 : (uv.getY(i) * h) / 2.6);
    const s = tono * (tapa ? 0.92 : p.getY(i) > 0 ? 1 : 0.62);
    col.push(s, s * 0.985, s * 0.95);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g.translate(x, y + h / 2, z);
};
const Malla: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: P3; r?: P3; s?: number | P3 }> = ({ g, m, p, r, s }) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow receiveShadow />;
const Llano: React.FC<{ color?: string; pasto?: P3 | null; radio?: number; alto?: number }> = ({ color = '#c4c09a', pasto = [0, 0, -4], radio = 16, alto = 0.3 }) => (
  <>
    <SueloReal radio={260} rep={80} color={color} />
    {pasto && <Pasto n={16000} radio={radio} alto={alto} centro={pasto} />}
  </>
);
/** fila de gente: columnas a lo ancho, filas hacia atrás */
const filas = (col: number, fil: number, dx: number, dz: number, p: P3, giro = 0, sem = 0): Persona[] =>
  Array.from({ length: col * fil }, (_, i) => en([p[0] + ((i % col) - (col - 1) / 2) * dx + (rnd(i * 3 + sem) - 0.5) * 0.25, p[1], p[2] - Math.floor(i / col) * dz + (rnd(i * 5 + sem) - 0.5) * 0.25], giro + (rnd(i * 7 + sem) - 0.5) * 0.12, 0.96 + rnd(i * 11 + sem) * 0.08, i));
const Estandartes: React.FC<{ t: number; ps: P3[]; e?: number }> = ({ t, ps, e = 1 }) => <>{ps.map((p, i) => <EstandarteMaya key={i} t={t + i * 0.7} position={p} v={i % 2 ? 1 : 0} escala={e} />)}</>;
const Brasero: React.FC<{ t: number; p: P3; e?: number }> = ({ t, p, e = 1 }) => (
  <group position={p} scale={e}>
    <Malla g={una('brasero', () => new THREE.LatheGeometry([[0, 0], [0.32, 0], [0.26, 0.12], [0.16, 0.3], [0.2, 0.5], [0.42, 0.74], [0.45, 0.84], [0.38, 0.82], [0.3, 0.7], [0, 0.66]].map(([a, b]) => new THREE.Vector2(a, b)), 28))} m={monolito('#c9a68c')} />
    <Fuego t={t} position={[0, 0.78, 0]} escala={0.42} n={7} luz={9} />
  </group>
);

// ---------- la plaza mexica ----------
const plaza = () => {
  const g: THREE.BufferGeometry[] = [];
  // plataforma baja con escalones y almenas, atrás
  g.push(B(64, 1.5, 9, 0, 0, -30, 0.7), B(64.6, 0.25, 9.6, 0, 1.5, -30, 0, 1.05));
  for (let i = 0; i < 6; i++) g.push(B(16, 0.25, 2.4 - i * 0.38, 0, i * 0.25, -25.6 + (2.4 - i * 0.38) / 2 - 0.4, 0, i % 2 ? 1.06 : 0.88));
  for (const s of [-1, 1]) g.push(B(7, 1.1, 34, s * 25, 0, -8, 0.6), B(7.4, 0.2, 34.4, s * 25, 1.1, -8, 0, 1.05));
  return mergeGeometries(g)!;
};
const Plaza: React.FC<{ t: number; templo?: boolean }> = ({ t, templo = true }) => (
  <>
    <SueloReal radio={260} rep={80} color="#cbbf9c" />
    <Malla g={una('losasPlaza', () => { const g = new THREE.PlaneGeometry(56, 60).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 15); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(uv.count * 3).fill(0.95), 3)); return g; })} m={piedraMat('#e2d8c2')} p={[0, 0.02, -2]} />
    <Malla g={una('plaza', plaza)} m={piedraMat()} />
    {templo && <Templo position={[0, 1.7, -40]} base={24} pisos={6} />}
    {templo && [-1, 1].map((s) => <Templo key={s} position={[s * 26, 1.2, -42]} base={13} pisos={4} />)}
    <Estandartes t={t} ps={[[-9.5, 1.7, -27], [9.5, 1.7, -27], [-16, 1.7, -27], [16, 1.7, -27]]} e={1.15} />
    {[-1, 1].map((s) => <DiscoPlumas key={s} t={t} position={[s * 6.8, 0, -22]} v={s > 0 ? 2 : 0} escala={1.2} />)}
    {[-1, 1].map((s) => <Brasero key={s} t={t + s} p={[s * 5.4, 0, -19]} e={1.5} />)}
    <Selva n={30} r0={74} r1={100} hueco={0.5} />
  </>
);
/** soga que baja un poco entre dos puntos */
const Soga: React.FC<{ a: P3; b: P3; cae?: number; r?: number }> = ({ a, b, cae = 0.12, r = 0.014 }) => {
  const g = useMemo(() => {
    const [A, C] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, A.clone().lerp(C, 0.5).add(new THREE.Vector3(0, -cae * 2, 0)), C), 24, r, 8);
  }, [a.join(), b.join(), cae, r]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Malla g={g} m={liso('#c9ad76', 0.95)} />;
};
const Aguilas: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 204) {
    // batalla: las águilas avanzan y los rivales se repliegan
    const adel: P3[] = [[-2.7, 0, -1.2], [-0.4, 0, -2.4], [1.9, 0, -1.0], [3.9, 0, -2.6], [-4.8, 0, -2.8]];
    return (
      <>
        <Llano pasto={[0, 0, -1]} radio={18} alto={0.26} />
        <Gente mov="aguilaA" lod={0} compases={3} ciclo={t / 1.7} quienes={adel.map(([a, b, c], i) => ({ p: [a, b, c + u * 0.35], giro: 0.35 - i * 0.12, fase: i / 5 }))} />
        <Gente mov="guardia" lod={0} compases={2} ciclo={t / 2.4} quienes={[-3.2, -0.6, 2.2].map((a, i) => ({ p: [a, 0, 1.9 + rnd(i) * 0.6 + u * 0.42], giro: Math.PI + 0.2 - i * 0.2, fase: i / 3 }))} />
        <Tropa mov="aguilaM" lod={1} ciclo={(u * 1.2) / PASO} gente={filas(9, 5, 1.7, 1.8, [0, 0, -8 + u * 1.2], 0, 3)} />
        <Tropa mov="aguilaM" lod={2} ciclo={(u * 1.2) / PASO} gente={filas(22, 6, 1.8, 2, [0, 0, -18 + u * 1.2], 0, 9)} />
        <Estandartes t={t} ps={[-9, -3, 3, 9].map((a, i): P3 => [a, 0, -19 - (i % 2) * 3])} e={1.1} />
        <Selva n={30} r0={60} r1={85} hueco={0.6} />
        <Nubes t={t} n={8} altura={46} dist={160} ancho={260} opacidad={0.8} />
      </>
    );
  }
  const w = 1.1 * u;
  return (
    <>
      <Plaza t={t} />
      {(li === 200 || li === 202 || li === 208) && (
        <>
          <Tropa mov="aguilaV" lod={0} ciclo={t / 3.4} gente={[en([0, 0, 0], 0.12, 1.04)]} />
          <Tropa mov="aguilaV" lod={1} ciclo={t / 3.4 + 0.3} gente={[-3.4, -1.9, 1.9, 3.4].map((a, i) => en([a, 0, -2.6 - Math.abs(a) * 0.5], -a * 0.05, 0.98, i))} />
          <Tropa mov="aguilaV" lod={2} ciclo={t / 3.4 + 0.6} gente={filas(10, 3, 1.7, 1.9, [0, 0, -9], 0, 2)} />
        </>
      )}
      {li === 201 && (
        <>
          {/* el guerrero y sus cuatro prisioneros, unidos por una soga a la cintura */}
          <Tropa mov="aguilaV" lod={0} ciclo={t / 3.4} gente={[en([1.5, 0, 0.9], -0.35, 1.06)]} />
          {[0, 1, 2, 3].map((i) => <Tropa key={i} mov="cautivo" lod={0} ciclo={t / 4 + i * 0.27} gente={[en([0.55 - i * 0.92, 0, -0.5 - i * 0.12], 0.15 + i * 0.05, 0.97 + rnd(i) * 0.05, i)]} />)}
          {[0, 1, 2].map((i) => <Soga key={i} a={[0.42 - i * 0.92, 1.0, -0.3 - i * 0.12]} b={[0.68 - (i + 1) * 0.92, 1.0, -0.3 - (i + 1) * 0.12]} />)}
          <Soga a={[1.3, 1.02, 1.1]} b={[0.68, 1.0, -0.3]} />
          <Tropa mov="aguilaV" lod={1} ciclo={t / 3.4 + 0.4} gente={filas(6, 2, 1.7, 1.9, [0, 0, -5], 0, 2)} />
        </>
      )}
      {li === 203 && (
        <>
          <Gente mov="aguilaA" lod={0} compases={3} ciclo={t / 1.9} quienes={[[-2.1, 0, 0.6], [0.4, 0, -0.4], [2.6, 0, 0.5]].map(([a, b, c], i) => ({ p: [a, b, c] as P3, giro: 0.5 - i * 0.35, fase: i / 3 }))} />
          <Tropa mov="heroeA" lod={1} ciclo={t / 1.9} gente={filas(6, 4, 1.9, 2.1, [0, 0, -4], 0, 4)} />
          <Tropa mov="observa" lod={1} ciclo={t / 5} gente={[-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => en([s * (7.4 + (i % 2) * 0.6), 0, -1.5 - i * 1.5], -s * 1.3, 1, i)))} />
          {[-1, 1].map((s) => <group key={s} position={[s * 6.2, 0, 1.2]}><EscudoMaya position={[0, 0.95, 0]} v={s > 0 ? 1 : 0} escala={1.1} /></group>)}
        </>
      )}
      {li === 207 && (
        <>
          <Tropa mov="aguilaM" lod={0} ciclo={w / PASO} gente={filas(3, 2, 1.7, 2.1, [0, 0, -1.5 + w])} />
          <Tropa mov="aguilaM" lod={1} ciclo={w / PASO + 0.5} gente={filas(5, 5, 1.7, 2.0, [0, 0, -5.6 + w], 0, 5)} />
        </>
      )}
      <Nubes t={t} n={8} altura={48} dist={170} ancho={280} opacidad={0.8} />
      {x < 0 && null}
    </>
  );
};

// ---------- Malinalco: el templo tallado en la montaña ----------
const cerro = () => {
  const g = new THREE.PlaneGeometry(150, 74, 220, 120);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [a, y] = [p.getX(i), p.getY(i) + 37];
    const hueco = Math.max(0, 1 - Math.hypot(a / 13, (y - 3) / 11) ** 2); // la terraza donde cortaron la roca
    const cresta = Math.sin(a * 0.11 + 1) * 5 + Math.sin(a * 0.05) * 6;
    const filo = Math.abs(Math.sin(a * 0.33 + Math.sin(y * 0.1) * 1.3)) * 1.9 + Math.abs(Math.sin(a * 0.9 + y * 0.22)) * 0.7;
    const capas = Math.sin(y * 0.55 + Math.sin(a * 0.2)) * 0.6;
    const z = -y * 0.42 - filo + capas - hueco * 7.5 + (rnd(i * 1.7) - 0.5) * 0.28 + Math.abs(a) * 0.12;
    p.setXYZ(i, a, y - 2 + cresta * (y / 74), z);
    uv.setXY(i, a / 4.5, y / 4.5);
  }
  g.computeVertexNormals();
  return g;
};
const malinalco = () => {
  const g: THREE.BufferGeometry[] = [];
  g.push(B(15, 3.1, 9, 0, 0, -1.6, 0.8), B(15.3, 0.22, 9.2, 0, 3.1, -1.6, 0, 1.06));
  // trece escalones, una alfarda a cada lado
  for (let i = 0; i < 13; i++) g.push(B(3.4, 3.3 / 13, 4.2 - i * 0.31, 0, (i * 3.3) / 13, 2.7 + (4.2 - i * 0.31) / 2, 0, i % 2 ? 1.06 : 0.86));
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) g.push(B(0.7, 3.3 / 13 + 0.25, 4.35 - i * 0.31, s * 2.05, (i * 3.3) / 13, 2.7 + (4.35 - i * 0.31) / 2, 0, 1));
  for (const s of [-1, 1]) g.push(B(1.5, 0.5, 1.9, s * 3.6, 0, 5.4, 0.2, 0.95));
  return mergeGeometries(g)!;
};
const JaguarPiedra: React.FC<{ p: P3; giro?: number }> = ({ p, giro = 0 }) => {
  const m = monolito('#d8cbb2');
  return (
    <group position={p} rotation={[0, giro, 0]} scale={0.9}>
      <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={m} p={[0, 0.62, -0.2]} s={[0.42, 0.62, 0.55]} />
      <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={m} p={[0, 1.32, 0.15]} s={[0.36, 0.33, 0.36]} />
      <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={m} p={[0, 1.2, 0.45]} s={[0.21, 0.16, 0.18]} />
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={m} p={[s * 0.26, 1.62, 0.05]} s={[0.12, 0.14, 0.07]} />
          <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={m} p={[s * 0.22, 0.42, 0.42]} s={[0.13, 0.45, 0.15]} />
          <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={m} p={[s * 0.24, 0.1, 0.58]} s={[0.16, 0.11, 0.24]} />
          <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={liso('#2a221a')} p={[s * 0.15, 1.4, 0.44]} s={0.05} />
        </React.Fragment>
      ))}
    </group>
  );
};
const techoPalma = () =>
  tex('techoPalma', 512, 512, (g) => {
    g.fillStyle = '#8c7347';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const c = rnd(i * 3.7);
      g.strokeStyle = `rgba(${90 + c * 130},${70 + c * 105},${34 + c * 60},.7)`;
      g.lineWidth = 1 + rnd(i) * 1.6;
      const [a, b] = [rnd(i * 1.3) * 512, rnd(i * 2.9) * 512];
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(a + (rnd(i * 5) - 0.5) * 8, b + 26 + rnd(i * 7) * 34);
      g.stroke();
    }
  });
const TechoCono: React.FC<{ p: P3; r: number; h: number }> = ({ p, r, h }) => (
  <group position={p}>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[0, h * (0.2 + i * 0.2), 0]} castShadow receiveShadow>
        <cylinderGeometry args={[Math.max(0.05, r * (0.74 - i * 0.235)), r * (1.02 - i * 0.235), h * 0.42, 48, 1, true]} />
        <meshStandardMaterial map={techoPalma()} roughness={1} envMapIntensity={0.2} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);
/** La puerta es la boca abierta de una serpiente: ojos, colmillos y la lengua tendida en el piso */
const Boca: React.FC = () => {
  const m = monolito('#dccdb0');
  const rojo = liso('#8e2f22', 0.85);
  const diente = useMemo(() => new THREE.ConeGeometry(0.13, 0.62, 5).rotateX(Math.PI), []);
  return (
    <group position={[0, 3.32, 1.55]}>
      <mesh position={[0, 1.15, 0.02]}><planeGeometry args={[1.7, 2.3]} /><meshBasicMaterial color="#0c0705" /></mesh>
      {[-1, 1].map((s) => <Malla key={s} g={B(0.62, 2.35, 0.5, s * 1.15, 0, 0, 0.1)} m={monolito('#e6d6b6')} />)}
      <Malla g={una('labio', () => new THREE.TorusGeometry(1.22, 0.3, 16, 48, Math.PI))} m={m} p={[0, 2.05, 0.12]} s={[1, 0.62, 1]} />
      <Malla g={una('labio2', () => new THREE.TorusGeometry(1.0, 0.09, 12, 48, Math.PI))} m={rojo} p={[0, 2.03, 0.36]} s={[1, 0.6, 1]} />
      {[-0.72, -0.36, 0.36, 0.72].map((a) => <Malla key={a} g={diente} m={liso('#f3ead2', 0.5)} p={[a, 2.12 - Math.abs(a) * 0.1, 0.34]} s={Math.abs(a) > 0.5 ? 1.35 : 0.8} />)}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.18, 2.75, 0.22]}>
          <Malla g={una('ojoA', () => new THREE.TorusGeometry(0.27, 0.075, 12, 32))} m={m} />
          <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={monolito('#c98f6c')} s={[0.23, 0.23, 0.1]} />
          <Malla g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={liso('#2a1c14', 0.7)} p={[0, -0.02, 0.07]} s={[0.12, 0.07, 0.05]} />
        </group>
      ))}
      {/* lengua bífida que sale por la puerta */}
      <Malla g={una('lengua', () => { const s = new THREE.Shape([[-0.5, 0], [0.5, 0], [0.46, -1.1], [0.62, -1.9], [0.12, -1.35], [-0.12, -1.35], [-0.62, -1.9], [-0.46, -1.1]].map(([a, b]) => new THREE.Vector2(a, b))); return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }).rotateX(Math.PI / 2); })} m={rojo} p={[0, 0.1, 0.25]} />
    </group>
  );
};
const Malinalco: React.FC<T> = ({ t, li }) => (
  <>
    <Llano color="#b9b48c" pasto={[0, 0, 12]} radio={12} alto={0.2} />
    <Malla g={una('cerroMal', cerro)} m={monolito('#cdbfa2')} p={[0, 0, -3]} />
    <Malla g={una('malinalco', malinalco)} m={monolito('#e2d3b4')} />
    <Malla g={una('tamborMal', () => rueda(4.1, 4.3, 3.4, 3.3, -2.9))} m={monolito('#dccba8')} />
    <Malla g={una('cornisaMal', () => rueda(4.5, 4.4, 0.32, 6.6, -2.9))} m={monolito('#c98f6c')} />
    <TechoCono p={[0, 6.7, -2.9]} r={5.4} h={4.6} />
    <Boca />
    <JaguarPiedra p={[-3.6, 0.5, 5.4]} giro={0.12} />
    <JaguarPiedra p={[3.6, 0.5, 5.4]} giro={-0.12} />
    <Tropa mov="aguilaV" lod={li === 206 ? 0 : 1} ciclo={t / 3.4} gente={[en([-2.95, 3.32, 2.1], 0.2, 1), en([2.95, 3.32, 2.1], -0.2, 1, 1)]} />
    <Tropa mov="aguilaV" lod={1} ciclo={t / 3.4 + 0.4} gente={[-1, 1].flatMap((s) => [0, 1, 2].map((i) => en([s * (5.4 + i * 1.5), 0, 7.4 + i * 0.5], -s * 0.3, 1, i)))} />
    {[-1, 1].map((s) => <Brasero key={s} t={t + s} p={[s * 2.7, 0, 7.6]} e={1.1} />)}
    <Estandartes t={t} ps={[[-5.6, 3.3, 1.6], [5.6, 3.3, 1.6]]} />
    {[[-17, 6, 1.4], [17, 5, 1.5], [-24, 13, 1.6], [25, 12, 1.4], [-13, 1, 1.1], [14, 0.5, 1.2]].map(([a, c, e], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 3.1 + 1} escala={e} />)}
    <Nubes t={t} n={7} altura={60} dist={170} ancho={260} opacidad={0.8} />
  </>
);

// ---------- los jaguares ----------
const PLANTAS = ['helechoA', 'arbustoA', 'helechoB', 'calateaA', 'helechoC', 'arbustoB', 'helechoD', 'calateaB'];
const Matas: React.FC<{ t: number; n?: number; ancho?: number; z0?: number; z1?: number; hueco?: number }> = ({ t, n = 40, ancho = 7, z0 = -7, z1 = 2.4, hueco = 1.5 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const s = i % 2 ? 1 : -1;
      return <Modelo key={i} tipo={PLANTAS[i % 8]} position={[s * (hueco + rnd(i * 2.3) * ancho), 0, z0 + rnd(i * 4.3) * (z1 - z0)]} giro={i * 1.9 + Math.sin(t * 0.9 + i) * 0.03} escala={0.9 + rnd(i * 3.3) * 0.9} />;
    })}
  </>
);
const Monte: React.FC<{ t: number; color?: string }> = ({ t, color = '#8d9270' }) => (
  <>
    <SueloReal radio={200} rep={70} color={color} oscuro={0.25} />
    <Pasto n={9000} radio={11} alto={0.24} centro={[0, 0, -3]} hueco={0} />
    <Matas t={t} />
    {Array.from({ length: 18 }, (_, i) => <ArbolBajo key={i} position={[(i % 2 ? 1 : -1) * (5 + rnd(i * 3) * 12), 0, -5 - rnd(i * 5) * 22]} semilla={i * 2.1 + 1} escala={1.1 + rnd(i) * 0.7} />)}
  </>
);
const sala = () => {
  const g: THREE.BufferGeometry[] = [B(20, 6.4, 0.6, 0, 0, -6, 0, 0.95), B(20, 0.35, 13, 0, 5.9, 0, 0, 0.6)];
  for (const s of [-1, 1]) {
    g.push(B(0.6, 6.4, 13, s * 7.4, 0, 0, 0, 0.9));
    for (let i = 0; i < 3; i++) g.push(B(0.85, 5.4, 0.85, s * 4.3, 0, -4 + i * 3.4, 0.05), B(1.3, 0.5, 1.3, s * 4.3, 5.4, -4 + i * 3.4, 0, 1.05), B(1.2, 0.4, 1.2, s * 4.3, 0, -4 + i * 3.4, 0.1));
  }
  return mergeGeometries(g)!;
};
const frisoTex = () =>
  tex('friso', 1024, 256, (g) => {
    g.fillStyle = '#9b2f22';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#e6c78a';
    g.fillRect(0, 14, 1024, 12);
    g.fillRect(0, 230, 1024, 12);
    for (let i = 0; i < 8; i++) {
      // greca escalonada y disco
      const a = i * 128;
      g.fillStyle = i % 2 ? '#2d6f86' : '#e9dcc0';
      for (let j = 0; j < 4; j++) g.fillRect(a + 10 + j * 14, 200 - j * 32, 108 - j * 28, 32);
      g.fillStyle = '#e8b63c';
      g.beginPath();
      g.arc(a + 64, 60, 20, 0, TAU);
      g.fill();
      g.fillStyle = '#7d1f1a';
      g.beginPath();
      g.arc(a + 64, 60, 9, 0, TAU);
      g.fill();
    }
  });
/** Salón del palacio: muros con friso pintado, columnas, petate y braseros */
const Sala: React.FC<{ t: number; children?: React.ReactNode }> = ({ t, children }) => (
  <>
    <SueloReal radio={60} rep={30} color="#b8a888" />
    <Malla g={una('pisoSala', () => { const g = new THREE.PlaneGeometry(22, 26).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i) * 9); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(uv.count * 3).fill(0.9), 3)); return g; })} m={piedraMat('#d6c4a0')} p={[0, 0.015, 3]} />
    <Malla g={una('sala', sala)} m={piedraMat('#ead9bb')} />
    {[0, 1].map((i) => (
      <mesh key={i} position={[0, 1.0 + i * 3.6, -5.68]} receiveShadow><planeGeometry args={[14, 1.5]} /><meshStandardMaterial map={frisoTex()} roughness={0.9} envMapIntensity={0.25} /></mesh>
    ))}
    {[-1, 1].map((s) => <mesh key={s} position={[s * 7.08, 1.0, -0.4]} rotation={[0, -s * Math.PI / 2, 0]} receiveShadow><planeGeometry args={[11, 1.5]} /><meshStandardMaterial map={frisoTex()} roughness={0.9} envMapIntensity={0.25} /></mesh>)}
    <mesh position={[0, 0.03, -0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[6.4, 6.4]} /><meshStandardMaterial map={techoPalma()} color="#e6cf9c" roughness={1} /></mesh>
    {[-1, 1].map((s) => <Brasero key={s} t={t + s * 2} p={[s * 3.1, 0, -4.4]} e={1.25} />)}
    <pointLight position={[0, 4.6, 2.4]} intensity={26} color="#ffd6a0" distance={16} decay={1.6} />
    {children}
  </>
);
/** gobernante de pie con penacho de quetzal */
const Senor: React.FC<{ t: number; p: P3; giro?: number; e?: number }> = ({ t, p, giro = 0, e = 1 }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <Tropa mov="calma" lod={0} ciclo={t / 4} gente={[en([0, 0, 0], 0, 1.03)]} />
    <group position={[0, 0.62, -0.13]}><Penacho t={t} position={[0, 0, 0]} /></group>
  </group>
);
const Jaguares: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 215)
    return (
      <Sala t={t}>
        <Tropa mov="jaguarV" lod={0} ciclo={t / 3.4} gente={[en([-0.92, 0, -1.0], 0.4, 1.02)]} />
        <Tropa mov="aguilaV" lod={0} ciclo={t / 3.4 + 0.4} gente={[en([0.92, 0, -1.0], -0.4, 1.02)]} />
        {/* la mesa servida, y las plumas de quetzal */}
        <Malla g={una('mesa', () => B(2.3, 0.42, 1.3, 0, 0, 0, 0.12))} m={piedraMat('#d9c6a2')} p={[0, 0, 0.2]} />
        <Jicaras position={[0, 0.44, 0.35]} n={5} />
        <Vasija p={[-0.85, 0.42, 0.1]} e={0.5} /><Vasija p={[0.85, 0.42, 0.1]} e={0.5} v={1} />
        <Penacho t={t} position={[0, 0.7, -3.4]} />
        <Malla g={una('basePen', () => B(0.9, 0.7, 0.9, 0, 0, 0, 0.1))} m={piedraMat('#cfae8c')} p={[0, 0, -3.4]} />
      </Sala>
    );
  if (li === 212 || li === 218) {
    const lejos = li === 218;
    return (
      <>
        <Llano pasto={[0, 0, -1]} radio={16} alto={0.24} />
        {[-0.82, 0.82].map((a, i) => <Tropa key={a} mov="toca" lod={0} ciclo={t / 1.0 + i * 0.5} gente={[en([a, 0, 0], -a * 0.12, 1, i)]} />)}
        <Tropa mov="sopla" lod={0} ciclo={t / 4} gente={[en([0, 0, -1.3], 0.25, 1.08, 2)]} />
        <Tropa mov="sopla" lod={1} ciclo={t / 4 + 0.3} gente={[en([-2.3, 0, -1.0], 0.2, 1, 1), en([2.3, 0, -1.0], -0.2, 1, 3)]} />
        <Tropa mov={lejos ? 'jaguarA' : 'jaguarV'} lod={1} ciclo={t / (lejos ? 1.9 : 3.2)} gente={filas(8, 3, 1.6, 1.9, [0, 0, -4], 0, 1)} />
        <Tropa mov="aguilaV" lod={2} ciclo={t / 3.2} gente={filas(20, 6, 1.7, 1.9, [0, 0, -10], 0, 7)} />
        <Estandartes t={t} ps={[-7, -2.5, 2.5, 7].map((a): P3 => [a, 0, -7.4])} e={1.05} />
        <Selva n={30} r0={58} r1={82} hueco={0.6} />
        <Nubes t={t} n={8} altura={46} dist={160} ancho={260} opacidad={0.8} />
      </>
    );
  }
  if (li === 214 || li === 217) {
    const w = 1.1 * u;
    return (
      <>
        <Plaza t={t} />
        {li === 214 ? (
          <>
            <Tropa mov="jaguarM" lod={0} ciclo={w / PASO} gente={filas(3, 2, 1.7, 2.1, [0, 0, -1.5 + w])} />
            <Tropa mov="jaguarM" lod={1} ciclo={w / PASO + 0.5} gente={filas(5, 5, 1.7, 2.0, [0, 0, -5.6 + w], 0, 5)} />
          </>
        ) : (
          <>
            <Tropa mov="aguilaV" lod={0} ciclo={t / 3.4} gente={[en([-0.6, 0, 0], 0.22, 1.04)]} />
            <Tropa mov="jaguarV" lod={0} ciclo={t / 3.4 + 0.45} gente={[en([0.6, 0, 0], -0.22, 1.04)]} />
            <Tropa mov="aguilaV" lod={1} ciclo={t / 3.4 + 0.2} gente={filas(3, 3, 1.5, 1.9, [-3.2, 0, -4])} />
            <Tropa mov="jaguarV" lod={1} ciclo={t / 3.4 + 0.6} gente={filas(3, 3, 1.5, 1.9, [3.2, 0, -4])} />
          </>
        )}
        <Nubes t={t} n={8} altura={48} dist={170} ancho={280} opacidad={0.8} />
      </>
    );
  }
  return (
    <>
      <Monte t={t} />
      {li === 216 ? (
        <>
          <JaguarVivo t={t} position={[0, 0, 0]} giro={1.0} alto={1.25} />
          <Matas t={t} n={12} ancho={2} z0={0.6} z1={2.2} hueco={1.8} />
        </>
      ) : li === 213 ? (
        <>
          <Tropa mov="jaguarA" lod={0} ciclo={t / 1.9} gente={[en([0.95, 0, -1.9], -0.25, 1.02)]} />
          {/* la macana, clavada en un tronco, con sus filos de vidrio negro */}
          <Malla g={una('tocon', () => new THREE.CylinderGeometry(0.42, 0.5, 0.55, 28))} m={madera()} p={[-0.45, 0.27, 0.5]} />
          <ArmaMaya tipo="macana" position={[-0.45, 1.1, 0.5]} rotation={[0, 0.35 + Math.sin(t * 0.8) * 0.15, 0.1]} largo={1.25} />
        </>
      ) : (
        <>
          <Tropa mov={li === 210 ? 'jaguarM' : 'jaguarV'} lod={0} ciclo={li === 210 ? (u * 0.75) / PASO : t / 3.4} gente={[en([0, 0, li === 210 ? -2.4 + u * 0.75 * (1 - 0.35 * x) : 0], 0.08, 1.04)]} />
          <Tropa mov="jaguarV" lod={1} ciclo={t / 3.4 + 0.4} gente={[en([-2.4, 0, -4.4], 0.2, 1, 1), en([2.6, 0, -5], -0.2, 1, 2)]} />
        </>
      )}
      <Humo t={t} position={[-6, -0.6, -9]} n={7} color="#cfd8d0" />
    </>
  );
};

// ---------- Tlahuicole ----------
const soleTex = () =>
  tex('temalacatl', 1024, 1024, (g) => {
    g.fillStyle = '#c8b594';
    g.fillRect(0, 0, 1024, 1024);
    const c = 512;
    const aro = (r: number, col: string, w = 8) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); };
    g.fillStyle = '#a8402c';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * 470, c + Math.sin(a) * 470);
      g.lineTo(c + Math.cos(a + 0.2) * 250, c + Math.sin(a + 0.2) * 250);
      g.lineTo(c + Math.cos(a - 0.2) * 250, c + Math.sin(a - 0.2) * 250);
      g.fill();
    }
    g.fillStyle = '#6d5638';
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      g.beginPath();
      g.arc(c + Math.cos(a) * 205, c + Math.sin(a) * 205, 11, 0, TAU);
      g.fill();
    }
    aro(495, '#6d5638', 14);
    aro(250, '#6d5638', 12);
    aro(165, '#6d5638', 12);
    aro(80, '#a8402c', 22);
  });
/** la piedra redonda de la pelea, con su relieve pintado */
const Temalacatl: React.FC = () => (
  <group>
    <Malla g={una('temal', () => rueda(2.05, 2.15, 0.72, 0))} m={piedraMat('#d6c6a6')} />
    <mesh position={[0, 0.73, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[2.03, 64]} /><meshStandardMaterial map={soleTex()} roughness={0.95} envMapIntensity={0.2} /></mesh>
    <Malla g={una('argolla', () => new THREE.TorusGeometry(0.16, 0.045, 12, 32))} m={monolito('#bfae90')} p={[-0.85, 0.78, 0.95]} />
  </group>
);
const Tlahuicole: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 223)
    return (
      <Sala t={t}>
        <Malla g={una('estrado', () => mergeGeometries([B(4.6, 0.28, 2.4, 0, 0, 0), B(3.6, 0.28, 1.8, 0, 0.28, -0.1)])!)} m={piedraMat('#d8b48c')} p={[0, 0, -3.4]} />
        <Senor t={t} p={[0, 0.56, -3.2]} />
        <Tropa mov="heroeV" lod={0} ciclo={t / 3.6} gente={[en([0.55, 0, -0.5], Math.PI + 0.3, 1.08, 1)]} />
        <Tropa mov="jaguarV" lod={0} ciclo={t / 3.4} gente={[en([-1.55, 0, -2.0], 0.5, 1), en([1.75, 0, -2.0], -0.5, 1, 1)]} />
      </Sala>
    );
  if (li === 222)
    return (
      <>
        <Plaza t={t} />
        {/* la macana enorme en primer plano; a otro guerrero le cuesta moverla */}
        <Malla g={una('basalto', () => B(1.1, 0.5, 0.7, 0, 0, 0, 0.1))} m={piedraMat('#cdbb98')} p={[-0.1, 0, 1.1]} />
        <ArmaMaya tipo="macana" position={[-0.1, 1.3, 1.1]} rotation={[0, 0.4 + Math.sin(t * 0.7) * 0.2, 0.05 * Math.sin(t * 1.7)]} largo={1.62} />
        <Tropa mov="calma" lod={0} ciclo={t / 4} gente={[en([-1.6, 0, -0.7], 0.6, 0.98, 2)]} />
        <Tropa mov="heroeV" lod={0} ciclo={t / 3.6} gente={[en([1.45, 0, -0.6], -0.4, 1.08, 1)]} />
      </>
    );
  const pelea = li === 224 || li === 225 || li === 220;
  const caidos = li === 225 ? Math.floor(suave(x, 0.02, 0.55) * 8.001) : 8;
  return (
    <>
      <Plaza t={t} />
      {li === 221 || li === 226 ? (
        <Tropa mov="heroeV" lod={0} ciclo={t / 3.6} gente={[en([0, 0, 0], li === 226 ? 0.35 : 0.1, 1.08, 1)]} />
      ) : (
        <>
          <Temalacatl />
          <Tropa mov={li === 220 ? 'heroeV' : 'heroeA'} lod={0} ciclo={t / (li === 220 ? 3.6 : 1.7)} gente={[en([0, 0.73, 0.25], li === 220 ? 0.15 : 0.55, 1.08, 1)]} />
          {pelea && <Soga a={[-0.85, 0.88, 0.95]} b={[-0.1, 1.74, 0.42]} cae={0.14} r={0.028} />}
          {li === 224 && <Gente mov="jaguarA" lod={0} compases={2} ciclo={t / 2.1} quienes={[{ p: [1.5, 0, 2.3], giro: Math.PI + 0.55, fase: 0.1 }, { p: [-1.75, 0, 1.9], giro: Math.PI - 0.8, fase: 0.6 }]} />}
          {li === 225 && x > 0.6 && <Tropa mov="aguilaA" lod={0} ciclo={t / 1.8} gente={[en([1.4, 0, 2.3], Math.PI + 0.55, 1.04)]} />}
          {/* un escudo de pie por cada rival vencido */}
          {li === 225 &&
            Array.from({ length: 8 }, (_, i) => {
              const a = Math.PI * (0.98 - (i / 7) * 0.96);
              const s = i < caidos ? 1 : 0;
              return s ? (
                <group key={i} position={[Math.cos(a) * 3.3, 0, -Math.sin(a) * 2.6 + 0.2]}>
                  <Malla g={una('estaca', () => new THREE.CylinderGeometry(0.035, 0.05, 1.7, 10))} m={madera()} p={[0, 0.85, -0.06]} />
                  <EscudoMaya position={[0, 1.42, 0.02]} rotation={[0, -Math.cos(a) * 0.4, 0]} v={(i % 3) as 0 | 1 | 2} escala={0.85} />
                </group>
              ) : null;
            })}
        </>
      )}
      {/* el público */}
      <Tropa mov="observa" lod={1} ciclo={t / 5} gente={[-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => en([s * (5.2 + (i % 3) * 1.0), 0, -4.5 - Math.floor(i / 3) * 1.4 + (i % 3) * 0.7], -s * 0.6, 0.97 + rnd(i) * 0.06, i)))} />
      <Tropa mov="jaguarV" lod={1} ciclo={t / 3.4} gente={[-3.2, -1.6, 1.6, 3.2].map((a, i) => en([a, 0, -7.4], 0, 1, i))} />
      <Tropa mov="aguilaV" lod={2} ciclo={t / 3.4} gente={filas(16, 3, 1.6, 1.7, [0, 0, -11], 0, 5)} />
      <Nubes t={t} n={8} altura={48} dist={170} ancho={280} opacidad={0.8} />
    </>
  );
};

// ---------- los purépechas ----------
/** yácata: un cuerpo recto y largo unido a otro redondo, en doce escalones, con templo de palma */
const yacata = () => {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const m = i * 0.42;
    g.push(B(24 - m * 2, 0.95, 9.5 - m * 1.7, 0, i * 0.95, -8.6, 0.12, 0.96 + 0.08 * (i % 2)));
    g.push(B(7.4 - m * 0.9, 0.95, 9, 0, i * 0.95, -4.2, 0.1, 0.96 + 0.08 * (i % 2)));
    g.push(rueda(7.6 - m - 0.08, 7.6 - m, 0.95, i * 0.95, 1.6, 0, 0.96 + 0.08 * (i % 2)));
  }
  return mergeGeometries(g)!;
};
const Yacata: React.FC<{ p: P3; templo?: boolean }> = ({ p, templo = true }) => (
  <group position={p}>
    <Malla g={una('yacata', yacata)} m={piedraMat('#b5a48c')} />
    {templo && (
      <group position={[0, 11.4, 1.6]}>
        <Malla g={una('casaYac', () => new THREE.CylinderGeometry(1.9, 1.9, 2, 32))} m={madera('#d6a878')} p={[0, 1, 0]} />
        <mesh position={[0, 0.85, 1.92]}><planeGeometry args={[0.9, 1.7]} /><meshBasicMaterial color="#130b06" /></mesh>
        <TechoCono p={[0, 1.8, 0]} r={2.7} h={3.6} />
      </group>
    )}
  </group>
);
const montes = () => {
  const g = new THREE.PlaneGeometry(520, 80, 260, 30);
  const p = g.attributes.position;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const [a, y] = [p.getX(i), (p.getY(i) + 40) / 80];
    const alto = 26 + Math.sin(a * 0.018 + 1) * 15 + Math.sin(a * 0.05) * 7 + Math.sin(a * 0.13) * 2.4 + Math.sin(a * 0.31) * 1.1;
    p.setXYZ(i, a, y * alto - 1, -Math.abs(a) * 0.1 - y * 22);
    // lejanía azulada: más clara abajo, con cañadas en sombra y bosque arriba
    const s = 0.9 + 0.2 * Math.sin(a * 0.21 + y * 9) * Math.sin(a * 0.07 + y * 17) + 0.1 * Math.sin(a * 0.6 + y * 5);
    const lejos = 0.62 - 0.34 * y;
    col.push((0.05 * (1 - lejos) + 0.3 * lejos) * s, (0.12 * (1 - lejos) + 0.4 * lejos) * s, (0.1 * (1 - lejos) + 0.43 * lejos) * s);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
const Montes: React.FC<{ z?: number; e?: number; y?: number }> = ({ z = -190, e = 1, y = 0 }) => <mesh geometry={una('montes', montes)} position={[0, y, z]} scale={e}><meshBasicMaterial vertexColors fog={false} /></mesh>;
const hojaCobre = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.055, 0);
  s.lineTo(0.055, 0);
  s.lineTo(0.065, 0.2);
  s.quadraticCurveTo(0.09, 0.27, 0.15, 0.3);
  s.quadraticCurveTo(0, 0.37, -0.15, 0.3);
  s.quadraticCurveTo(-0.09, 0.27, -0.065, 0.2);
  return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3 });
};
/** hacha de cobre con mango de madera, de pie */
const HachaCobre: React.FC<{ p: P3; r?: P3; e?: number }> = ({ p, r, e = 1 }) => (
  <group position={p} rotation={r} scale={e}>
    <Malla g={una('mangoH', () => new THREE.CylinderGeometry(0.022, 0.03, 0.8, 14))} m={madera()} p={[0, 0.4, 0]} />
    <Malla g={una('hojaCobre', hojaCobre)} m={liso('#f08a4c', 0.3, 0.55)} p={[-0.02, 0.7, 0]} r={[0, 0, -Math.PI / 2]} />
    <Malla g={una('amarre', () => new THREE.CylinderGeometry(0.036, 0.036, 0.13, 14))} m={liso('#a9332a', 0.9)} p={[0, 0.7, 0]} />
  </group>
);
const muralla = () => {
  const g: THREE.BufferGeometry[] = [];
  for (let i = -4; i <= 4; i++) {
    const y = -Math.abs(i) * 0.9;
    g.push(B(8.2, 5.5, 3, i * 8, y, -Math.abs(i) * 1.6, 0.5, 0.95 + 0.08 * rnd(i + 9)));
    if (i % 2 === 0) g.push(B(4.6, 8, 4.6, i * 8, y, 0.4 - Math.abs(i) * 1.6, 0.6), B(5.0, 0.4, 5.0, i * 8, y + 8, 0.4 - Math.abs(i) * 1.6, 0, 1.06));
    for (let j = 0; j < 4; j++) g.push(B(1.1, 0.8, 0.6, i * 8 - 3 + j * 2, y + 5.5, 0.9 - Math.abs(i) * 1.6, 0.1));
  }
  return mergeGeometries(g)!;
};
const loma = () => {
  const g = new THREE.CircleGeometry(78, 90).toNonIndexed().rotateX(-Math.PI / 2);
  return g;
};
const Purepechas: React.FC<T> = ({ t, u, li }) => {
  if (li === 232)
    return (
      <>
        <Llano pasto={[0, 0, -7]} radio={9} />
        {/* taller: la fragua, las hachas recién hechas y los cascabeles */}
        <Malla g={una('mesaMetal', () => B(2.6, 0.75, 1.0, 0, 0, 0, 0.1))} m={piedraMat('#cbb898')} p={[0, 0, 0.4]} />
        {[-0.95, -0.45, 0.05, 0.55].map((a, i) => <HachaCobre key={a} p={[a, 0.75, 0.4]} r={[0, 0.25 + Math.sin(t * 0.7 + i) * 0.12, 0]} e={0.84} />)}
        {Array.from({ length: 7 }, (_, i) => <Malla key={i} g={una('esf', () => new THREE.SphereGeometry(1, 28, 20))} m={liso(i % 2 ? '#f5b84c' : '#f08a4c', 0.28, 0.55)} p={[0.98 + (i % 3) * 0.1, 0.8 + (i > 5 ? 0.09 : 0), 0.3 + Math.floor((i % 6) / 3) * 0.11]} s={0.055} />)}
        <Malla g={una('fragua', () => rueda(0.7, 0.85, 0.7, 0))} m={piedraMat('#a89478')} p={[-1.75, 0, -1.2]} />
        <Fuego t={t} position={[-1.75, 0.68, -1.2]} escala={0.75} n={9} luz={22} />
        <Humo t={t} position={[-1.75, 1.4, -1.4]} n={9} color="#8a8480" />
        <Tropa mov="calma" lod={0} ciclo={t / 4} gente={[en([-0.2, 0, -0.75], 0.05, 1, 1), en([1.3, 0, -1.0], -0.3, 0.98, 2)]} />
        <Tropa mov="guardia" lod={1} ciclo={t / 3} gente={filas(5, 2, 1.6, 1.8, [0.6, 0, -6], 0, 3)} />
        <Yacata p={[7, 0, -34]} /><Yacata p={[-19, 0, -38]} />
        <Selva n={26} r0={48} r1={70} hueco={0.6} />
      </>
    );
  if (li === 234)
    return (
      <>
        <Llano color="#a9ab80" pasto={[0, 0, 9]} radio={15} alto={0.32} />
        <Malla g={una('lomaF', () => new THREE.SphereGeometry(1, 64, 24, 0, TAU, 0, Math.PI / 2))} m={liso('#5b6a38', 1)} p={[0, -2, -14]} s={[60, 7.2, 22]} />
        <Malla g={una('muralla', muralla)} m={piedraMat('#c0ad90')} p={[0, 4.6, -11]} />
        <Tropa mov="guardia" lod={1} ciclo={t / 3} gente={[-4, -2, 0, 2, 4].flatMap((i) => [-1.1, 1.1].map((d, k) => en([i * 8 + d, 4.6 - Math.abs(i) * 0.9 + 8.4, -9.4 - Math.abs(i) * 1.6], 0, 1.05, k + 2)))} />
        <Estandartes t={t} ps={[-16, 0, 16].map((a): P3 => [a, 13 - Math.abs(a / 8) * 0.9, -11 - Math.abs(a / 8) * 1.6])} />
        <Tropa mov="guardia" lod={1} ciclo={t / 3 + 0.4} gente={filas(6, 2, 1.8, 1.8, [0, 0, 7.5], 0, 6)} />
        <Montes />
        {/* magueyes y matas en la ladera */}
        {Array.from({ length: 46 }, (_, i) => { const [a, c] = [(rnd(i * 3) - 0.5) * 34, -1 + rnd(i * 5) * 9]; return <Modelo key={`l${i}`} tipo={PLANTAS[i % 8]} position={[a, Math.max(0, 7.2 * Math.sqrt(Math.max(0, 1 - (a / 60) ** 2 - ((c + 14) / 22) ** 2)) - 2.1), c]} giro={i} escala={1.5 + rnd(i) * 1.6} />; })}
        {[[-15, 6, 1.3], [16, 7, 1.4], [-23, 0, 1.5], [25, -2, 1.5]].map(([a, c, e], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 3 + 1} escala={e} />)}
        <Nubes t={t} n={8} altura={52} dist={170} ancho={280} opacidad={0.8} />
      </>
    );
  if (li === 233) {
    // los arqueros purépechas tiran y el ejército mexica se da la vuelta
    const TIRO = 2.6;
    const huida = u * 1.9;
    return (
      <>
        <Llano pasto={[0, 0, 0]} radio={18} alto={0.26} />
        {[-3.3, -1.5, 0.4, 2.2].map((a, i) => {
          const c = u / TIRO + i * 0.21 - SUELTA + 0.75;
          const n = Math.floor(c);
          const f = ((c - n) * TIRO) / 1.1;
          const pie = new THREE.Vector3(a, 0, 1.4 + (i % 2) * 0.7);
          return (
            <React.Fragment key={i}>
              <Tropa mov="flecha" lod={0} ciclo={u / TIRO + i * 0.21 + 0.75} gente={[en([pie.x, 0, pie.z], Math.PI, 1, i)]} />
              {f < 1 && <Flecha a={pie.clone().add(new THREE.Vector3(0, 1.42, -0.75))} b={new THREE.Vector3(a + (rnd(i + n * 3) - 0.5) * 3, 0.1, -13 - rnd(i * 5 + n) * 4)} u={f} escala={1.15} />}
            </React.Fragment>
          );
        })}
        <Tropa mov="marcha" lod={1} ciclo={(u * 1.0) / PASO} gente={filas(7, 2, 1.7, 1.8, [0, 0, -1.4 - u * 1.0], Math.PI, 3)} />
        <Tropa mov="aguilaM" lod={1} ciclo={huida / PASO} gente={filas(9, 4, 1.7, 1.9, [0, 0, -12 - huida], Math.PI, 5)} />
        <Tropa mov="jaguarM" lod={2} ciclo={huida / PASO + 0.3} gente={filas(12, 5, 1.8, 1.9, [0, 0, -20 - huida], Math.PI, 8)} />
        <Estandartes t={t} ps={[[-5.6, 0, 0.4], [5.6, 0, 0.4]]} />
        <Selva n={24} r0={56} r1={80} hueco={0} />
        <Montes />
        <Nubes t={t} n={8} altura={52} dist={170} ancho={280} opacidad={0.8} />
      </>
    );
  }
  const w = u * 1.1;
  return (
    <>
      {/* la gran plataforma junto al lago, con sus cinco yácatas */}
      <Agua t={t} tam={420} color="#3b7f8c" position={[0, -7, -200]} />
      <Malla g={una('plataformaY', () => B(150, 9, 46, 0, 0, 0, 1.4, 1))} m={piedraMat('#b7a68b')} p={[0, -9, -8]} />
      <Malla g={una('lomaY', loma)} m={liso('#66723f', 1)} p={[0, -9, 40]} />
      <Malla g={una('pastoY', () => new THREE.PlaneGeometry(148, 44).rotateX(-Math.PI / 2))} m={liso('#6a783f', 1)} p={[0, 0.02, -8]} />
      <Pasto n={18000} radio={li === 235 ? 15 : 22} alto={0.24} centro={[0, 0.02, li === 235 ? 6 : 4]} />
      {(li === 231 ? [0, -28, 28] : [-56, -28, 0, 28, 56]).map((a) => <Yacata key={a} p={[a, 0, li === 235 ? -20 : -12]} />)}
      {li === 235 && (
        <>
          <Tropa mov="marcha" lod={0} ciclo={w / PASO} gente={filas(3, 2, 1.6, 1.9, [0, 0, 6 + w], 0, 2)} />
          <Tropa mov="marcha" lod={1} ciclo={w / PASO + 0.5} gente={filas(6, 4, 1.6, 1.9, [0, 0, 1.8 + w], 0, 6)} />
          <Estandartes t={t} ps={[[-6.4, 0, 3], [6.4, 0, 3]]} />
        </>
      )}
      {li !== 235 && <Tropa mov="guardia" lod={2} ciclo={t / 3} gente={[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => en([s * (4 + i * 1.6), 0, 5.4 + i * 0.3], 0, 1, i)))} />}
      {li !== 235 && [-1, 1].map((s) => <Brasero key={s} t={t + s} p={[s * 3, 0, 8]} e={1.5} />)}
      <Montes z={-250} e={1.5} y={-7} />
      <Nubes t={t} n={9} altura={62} dist={190} ancho={320} opacidad={0.85} />
    </>
  );
};

// ---------- Ocho Venado ----------
/** libro mixteco de piel de venado: bandas rojas, reyes sentados, pueblos y el nombre del rey: ocho puntos y un venado */
const libroMixteco = () =>
  tex('mixteco', 2048, 760, (g) => {
    g.fillStyle = '#efe0bd';
    g.fillRect(0, 0, 2048, 760);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(150,110,56,${rnd(i) * 0.06})`;
      g.beginPath();
      g.arc(rnd(i * 3) * 2048, rnd(i * 5) * 760, 4 + rnd(i * 7) * 60, 0, TAU);
      g.fill();
    }
    const [rojo, azul, oro, verde, tinta] = ['#a8301f', '#3f8c98', '#d99a2c', '#5e8a4a', '#1d1510'];
    g.lineJoin = g.lineCap = 'round';
    const forma = (f: () => void, relleno: string, w = 5) => { g.beginPath(); f(); g.fillStyle = relleno; g.fill(); g.strokeStyle = tinta; g.lineWidth = w; g.stroke(); };
    const venado = (x: number, y: number, e: number) => {
      g.save();
      g.translate(x, y);
      g.scale(e, e);
      for (const s of [0, 26]) { // astas
        g.strokeStyle = tinta;
        g.lineWidth = 9;
        g.beginPath();
        g.moveTo(-8 + s, -42);
        g.quadraticCurveTo(-34 + s, -84, -8 + s, -124);
        g.moveTo(-20 + s, -74);
        g.lineTo(-44 + s, -96);
        g.moveTo(-18 + s, -98);
        g.lineTo(6 + s, -112);
        g.stroke();
      }
      forma(() => g.ellipse(48, -34, 34, 13, -0.6, 0, TAU), '#c9804a');
      forma(() => { g.moveTo(34, -44); g.quadraticCurveTo(-20, -60, -48, -14); g.quadraticCurveTo(-92, 12, -96, 30); g.quadraticCurveTo(-88, 52, -52, 42); g.quadraticCurveTo(-10, 44, 20, 34); g.lineTo(56, 52); g.quadraticCurveTo(66, -10, 34, -44); }, '#c9804a');
      forma(() => g.arc(-16, -14, 11, 0, TAU), '#fff', 4);
      forma(() => g.arc(-18, -13, 4, 0, TAU), tinta, 2);
      forma(() => g.ellipse(-88, 24, 9, 7, 0, 0, TAU), tinta, 2);
      g.beginPath();
      g.moveTo(-88, 40);
      g.quadraticCurveTo(-60, 30, -44, 32);
      g.stroke();
      g.restore();
    };
    const rey = (x: number, y: number, e: number, manto: string, lado = 1) => {
      g.save();
      g.translate(x, y);
      g.scale(e * lado, e);
      for (let i = 0; i < 6; i++) forma(() => { const a = -2.7 + i * 0.27; g.moveTo(-14, -96); g.quadraticCurveTo(-14 + Math.cos(a) * 60 - 8, -96 + Math.sin(a) * 60, -14 + Math.cos(a) * 92, -96 + Math.sin(a) * 92); g.quadraticCurveTo(-14 + Math.cos(a) * 60 + 12, -96 + Math.sin(a) * 60 + 10, -14, -96); }, i % 2 ? verde : azul, 3);
      forma(() => g.rect(-46, 34, 96, 26), oro); // asiento
      forma(() => { g.moveTo(-34, -40); g.lineTo(18, -40); g.quadraticCurveTo(44, 0, 58, 34); g.lineTo(-44, 34); g.closePath(); }, manto);
      forma(() => { g.moveTo(20, 14); g.lineTo(76, 22); g.lineTo(78, 60); g.lineTo(98, 62); g.lineTo(96, 72); g.lineTo(62, 72); g.lineTo(60, 36); g.lineTo(18, 34); }, '#b9764a');
      forma(() => { g.moveTo(14, -30); g.lineTo(54, -14); g.lineTo(74, -40); g.lineTo(82, -34); g.lineTo(58, 2); g.lineTo(8, -12); }, '#b9764a');
      forma(() => { g.moveTo(-26, -92); g.quadraticCurveTo(0, -112, 20, -92); g.lineTo(32, -70); g.lineTo(20, -64); g.lineTo(18, -46); g.lineTo(-22, -46); g.closePath(); }, '#b9764a');
      forma(() => g.rect(-30, -104, 52, 16), rojo, 4);
      forma(() => g.arc(4, -76, 4, 0, TAU), tinta, 2);
      forma(() => g.arc(30, -60, 6, 0, TAU), '#35b0a8', 3); // nariguera de turquesa
      g.restore();
    };
    const pueblo = (x: number, y: number, e: number, c: string) => {
      g.save();
      g.translate(x, y);
      g.scale(e, e);
      forma(() => { g.moveTo(-70, 60); g.quadraticCurveTo(-78, 0, -34, -22); g.quadraticCurveTo(0, -70, 34, -22); g.quadraticCurveTo(78, 0, 70, 60); g.closePath(); }, c);
      for (let i = 0; i < 5; i++) forma(() => g.rect(-66 + i * 27, 60, 24, 16), i % 2 ? oro : rojo, 3);
      forma(() => g.rect(-26, -92, 52, 34), '#efe0bd', 4);
      forma(() => { g.moveTo(-36, -92); g.lineTo(-18, -126); g.lineTo(18, -126); g.lineTo(36, -92); g.closePath(); }, rojo, 4);
      forma(() => g.rect(-9, -84, 18, 26), tinta, 2);
      g.restore();
    };
    for (let p = 0; p < 4; p++) {
      const x = p * 512;
      g.strokeStyle = rojo;
      g.lineWidth = 9;
      for (const [y, a, b] of p % 2 ? [[256, 60, 512], [508, 0, 452]] : [[256, 0, 452], [508, 60, 512]]) { g.beginPath(); g.moveTo(x + a, y); g.lineTo(x + b, y); g.stroke(); }
      if (p === 1) {
        // el nombre: ocho puntos y la cabeza de venado, junto al rey
        rey(x + 150, 392, 1.25, '#d99a2c');
        venado(x + 392, 384, 0.92);
        for (let i = 0; i < 8; i++) forma(() => g.arc(x + 316 + (i % 4) * 46, 446 + Math.floor(i / 4) * 34, 13, 0, TAU), i % 2 ? azul : rojo, 4);
        for (const i of [0, 1, 2]) pueblo(x + 110 + i * 150, 128, 0.82, [verde, azul, oro][i]);
        for (const i of [0, 1, 2]) pueblo(x + 100 + i * 150, 640, 0.82, [oro, verde, azul][i]);
      } else
        for (let f = 0; f < 3; f++) {
          const y = 128 + f * 254;
          if ((p + f) % 2) for (const i of [0, 1, 2]) pueblo(x + 110 + i * 146, y + 6, 0.82, [verde, oro, azul][(i + f) % 3]);
          else {
            rey(x + 120, y + 8, 0.98, [rojo, azul, verde][f]);
            rey(x + 390, y + 8, 0.98, [oro, rojo, azul][f], -1);
            for (let i = 0; i < 2 + ((p * 3 + f) % 5); i++) forma(() => g.arc(x + 226 + (i % 3) * 30, y - 60 + Math.floor(i / 3) * 30, 11, 0, TAU), i % 2 ? azul : rojo, 3);
          }
        }
    }
  });
const LibroMixteco: React.FC<{ p: P3; e?: number }> = ({ p, e = 1 }) => {
  const g = useMemo(() => {
    const a = new THREE.PlaneGeometry(4, 1.48, 8, 1).rotateX(-Math.PI / 2);
    const q = a.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, (i % 9) % 2 ? 0.09 : 0);
    const n = a.toNonIndexed();
    n.computeVertexNormals();
    return n;
  }, []);
  return (
    <mesh geometry={g} position={p} scale={e} castShadow receiveShadow>
      <meshStandardMaterial map={libroMixteco()} roughness={0.92} side={THREE.DoubleSide} envMapIntensity={0.3} />
    </mesh>
  );
};
const pueblito = () => {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) g.push(B(3.4 - i * 0.62, 0.42, 3.4 - i * 0.62, 0, i * 0.42, 0, 0.14, 1));
  for (let i = 0; i < 7; i++) g.push(B(0.95, 0.24, 1.7 - i * 0.2, 0, i * 0.24, 0.95 + (1.7 - i * 0.2) / 2 - 0.35, 0, i % 2 ? 1.1 : 0.85)); // escalera
  const blanco = g.length;
  for (let i = 0; i < 4; i++) g.push(B(3.46 - i * 0.62, 0.07, 3.46 - i * 0.62, 0, i * 0.42 + 0.36, 0)); // filo rojo de cada cuerpo
  g.push(B(1.15, 0.75, 1.0, 0, 1.68, -0.1), B(1.3, 0.16, 1.15, 0, 2.43, -0.1), B(0.9, 0.45, 0.8, 0, 2.59, -0.1, 0.5));
  g.forEach((q, i) => {
    const c = q.attributes.color as THREE.BufferAttribute;
    for (let j = 0; j < c.count; j++) i < blanco ? c.setXYZ(j, c.getX(j) * 0.78, c.getY(j) * 0.7, c.getZ(j) * 0.56) : c.setXYZ(j, c.getX(j) * 0.42, c.getY(j) * 0.07, c.getZ(j) * 0.04);
  });
  return mergeGeometries(g)!;
};
/** noventa y cuatro pueblos que se encienden uno por uno sobre los cerros */
const cerritos = (a: number, b: number) => 1.5 * Math.sin(a * 0.13 + 1) * Math.cos(b * 0.11) + 1.1 * Math.sin(a * 0.05 + b * 0.09) + 1.4;
const Pueblos: React.FC<{ x: number }> = ({ x }) => {
  const [suelo, ps] = useMemo(() => {
    const g = new THREE.PlaneGeometry(150, 150, 150, 150).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const y = cerritos(p.getX(i), p.getZ(i));
      p.setY(i, y);
      const s = 0.75 + y * 0.09 + (rnd(i * 1.7) - 0.5) * 0.16;
      const v = 0.5 + 0.5 * Math.sin(p.getX(i) * 0.35) * Math.cos(p.getZ(i) * 0.31); col.push((0.1 + 0.08 * v) * s, (0.17 + 0.03 * v) * s, 0.055 * s);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    // 94 lugares en espiral, desde el centro
    const q = Array.from({ length: 94 }, (_, i): P3 => { const [r, a] = [4.2 * Math.sqrt(i + 0.4), i * 2.39996]; const [b, c] = [Math.cos(a) * r, Math.sin(a) * r]; return [b, cerritos(b, c) - 0.35, c]; });
    return [g, q] as const;
  }, []);
  const n = Math.min(94, suave(x, 0.04, 0.62) * 95);
  const inst = useMemo(() => new THREE.InstancedMesh(una('pueblito', pueblito), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 }), 94), []);
  const o = new THREE.Object3D();
  ps.forEach((p, i) => {
    const s = k01(n - i);
    o.position.set(...p);
    o.rotation.set(0, (rnd(i) - 0.5) * 0.5, 0);
    o.scale.setScalar(Math.max(0.001, s * (1 + 0.25 * Math.sin(s * Math.PI))) * (i ? 1 : 1.7));
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = inst.receiveShadow = true;
  inst.frustumCulled = false;
  return (
    <>
      <mesh geometry={suelo} receiveShadow><meshStandardMaterial vertexColors roughness={1} envMapIntensity={0.3} /></mesh>
      <primitive object={inst} />
    </>
  );
};
const OchoVenado: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 242)
    return (
      <>
        <Pueblos x={x} />
        <Montes z={-150} />
        <Nubes t={t} n={8} altura={52} dist={150} ancho={260} opacidad={0.75} />
      </>
    );
  if (li === 241)
    return (
      <Sala t={t}>
        <Malla g={una('mesaL', () => B(4.6, 0.85, 1.9, 0, 0, 0, 0.1))} m={piedraMat('#c9ad84')} p={[0, 0, 0.3]} />
        <LibroMixteco p={[0, 0.88, 0.3]} />
        <Tropa mov="calma" lod={0} ciclo={t / 4} gente={[en([-1.1, 0, -1.5], 0.2, 1, 1), en([1.2, 0, -1.6], -0.2, 1, 3)]} />
      </Sala>
    );
  if (li === 243)
    return (
      <Sala t={t}>
        {/* la joya sobre su pedestal: media luna y disco de turquesa con chispas de oro */}
        <Malla g={una('pedestal', () => B(0.8, 1.05, 0.8, 0, 0, 0, 0.14))} m={piedraMat('#cda980')} p={[0, 0, 1.0]} />
        <group position={[0, 1.42 + Math.sin(t * 1.2) * 0.02, 1.0]} rotation={[0, Math.sin(t * 0.7) * 0.45, 0]}>
          <Malla g={una('luna', () => { const s = new THREE.Shape(); s.absarc(0, 0, 0.24, 0, TAU, false); const h = new THREE.Path(); h.absarc(0, 0.08, 0.14, 0, TAU, true); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 48 }).translate(0, 0, -0.02); })} m={liso('#e2ab3c', 0.22, 0.95)} />
          {Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (1.08 + (i / 16) * 0.84); return <Malla key={i} g={una('gema', () => new THREE.OctahedronGeometry(1, 2))} m={liso('#0b8f8b', 0.3, 0.1)} p={[Math.cos(a) * 0.19, Math.sin(a) * 0.19 + 0.005, 0.03]} s={[0.022, 0.022, 0.016]} />; })}
          <Malla g={una('gema', () => new THREE.OctahedronGeometry(1, 2))} m={liso('#0b8f8b', 0.3, 0.1)} p={[0, 0.08, 0.02]} s={[0.075, 0.075, 0.04]} />
        </group>
        <pointLight position={[0.6, 2.2, 2.4]} intensity={9} color="#fff0d0" distance={6} decay={1.6} />
        <Tropa mov="jaguarV" lod={0} ciclo={t / 3.6} gente={[en([0, 0, -1.7], 0, 1.05)]} />
        <Tropa mov="calma" lod={1} ciclo={t / 4} gente={[en([-2.4, 0, -2.2], 0.4, 1, 1), en([2.4, 0, -2.2], -0.4, 1, 3)]} />
      </Sala>
    );
  if (li === 245) {
    const w = u * 1.0;
    return (
      <>
        <Llano color="#c2b184" pasto={[0, 0, -2]} radio={16} />
        <Tropa mov="jaguarM" lod={0} ciclo={w / PASO} gente={[en([0, 0, -1 + w], 0, 1.05)]} />
        <Tropa mov="marcha" lod={1} ciclo={w / PASO + 0.5} gente={filas(5, 7, 1.6, 1.9, [0, 0, -3.6 + w], 0, 4)} />
        <Estandartes t={t} ps={[[-5.2, 0, -5], [5.2, 0, -5], [-5.6, 0, -11], [5.6, 0, -11]]} />
        <Templo position={[-15, 0, -34]} base={15} pisos={5} />
        <Templo position={[17, 0, -40]} base={12} pisos={4} />
        <Selva n={26} r0={52} r1={76} hueco={0.6} />
        <Montes />
      </>
    );
  }
  return (
    <>
      {/* el rey en lo alto de su ciudad */}
      <Llano color="#c6b88c" pasto={null} />
      <Malla g={una('terraza', () => mergeGeometries([B(13, 1.2, 9, 0, 0, -1.5, 0.3), B(13.4, 0.2, 9.4, 0, 1.2, -1.5, 0, 1.05), ...Array.from({ length: 5 }, (_, i) => B(4, 0.24, 1.9 - i * 0.36, 0, i * 0.24, 3 + (1.9 - i * 0.36) / 2, 0, i % 2 ? 1.06 : 0.88))])!)} m={piedraMat('#eaddc0')} />
      <group position={[0, 1.4, 0]}>
        <Tropa mov="jaguarV" lod={0} ciclo={t / 3.6} gente={[en([0, 0, 0.6], 0.1, 1.06)]} />
        <Tropa mov="guardia" lod={1} ciclo={t / 3} gente={[-1, 1].flatMap((s) => [0, 1].map((i) => en([s * (2.3 + i * 1.5), 0, -0.6 - i * 0.7], -s * 0.15, 1, i + 1)))} />
        <Estandartes t={t} ps={[[-5.3, 0, -1], [5.3, 0, -1]]} />
        {[-1, 1].map((s) => <DiscoPlumas key={s} t={t} position={[s * 3.4, 0, -3.4]} v={s > 0 ? 1 : 0} />)}
      </group>
      <Templo position={[0, 0, -26]} base={20} pisos={6} />
      <Templo position={[-24, 0, -34]} base={13} pisos={4} />
      <Templo position={[24, 0, -34]} base={13} pisos={4} />
      <Selva n={26} r0={60} r1={84} hueco={0.6} />
      <Montes />
      <Nubes t={t} n={8} altura={52} dist={170} ancho={280} opacidad={0.8} />
    </>
  );
};

// ---------- Bonampak ----------
let muralTex: THREE.Texture | null = null;
const traeMural = async () => {
  const m = await new THREE.TextureLoader().loadAsync(staticFile('relieves/mural.jpg'));
  m.colorSpace = THREE.SRGBColorSpace;
  m.anisotropy = 8;
  muralTex = m;
};
const casaBonampak = () => {
  const g: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) g.push(B(26 - i * 1.6, 0.9, 9 - i * 1.1, 0, i * 0.9, -i * 0.2, 0.25, 0.98));
  for (let i = 0; i < 9; i++) g.push(B(6, 0.3, 4.2 - i * 0.42, 0, i * 0.3, 3.4 + (4.2 - i * 0.42) / 2, 0, i % 2 ? 1.06 : 0.88));
  // muro con tres puertas
  const y = 2.7;
  for (const [a, w] of [[-8, 3], [-2.7, 3.2], [2.7, 3.2], [8, 3]]) g.push(B(w, 2.7, 0.7, a, y, 1.6));
  g.push(B(19.2, 0.4, 4.4, 0, y + 2.7, -0.2, 0, 1.05), B(18.6, 2.3, 4, 0, y + 3.1, -0.3, 0.7), B(18.4, 0.3, 3.6, 0, y + 5.4, -0.3, 0, 1.05));
  g.push(B(18.4, 2.7, 0.5, 0, y, -2, 0, 0.5));
  for (const s of [-1, 1]) g.push(B(0.6, 2.7, 4, s * 9.3, y, -0.2));
  for (let i = 0; i < 5; i++) g.push(B(1.1, 1.1, 0.35, -7.2 + i * 3.6, y + 3.6, 1.62, 0.1, 1.08));
  return mergeGeometries(g)!;
};
const CasaBonampak: React.FC = () => (
  <>
    <Malla g={una('bonampak', casaBonampak)} m={piedraMat('#e7dcc3')} />
    <mesh position={[0, 4.05, 0.9]}><planeGeometry args={[18, 2.7]} /><meshBasicMaterial color="#0d0906" /></mesh>
    <mesh position={[0, 6.9, 1.74]} rotation={[-0.15, 0, 0]} receiveShadow><planeGeometry args={[18.2, 1.9]} /><meshStandardMaterial map={frisoTex()} roughness={0.95} envMapIntensity={0.2} /></mesh>
    {[-5.4, 0, 5.4].map((a) => (
      <group key={a} position={[a, 2.7, 1.98]}>
        {[-1, 1].map((s) => <Malla key={s} g={una('jamba', () => B(0.34, 2.5, 0.16, 0, 0, 0))} m={piedraMat('#c4513a')} p={[s * 1.12, 0, 0]} />)}
        <Malla g={una('dintelB', () => B(2.9, 0.36, 0.2, 0, 2.45, 0))} m={piedraMat('#c4513a')} />
      </group>
    ))}
    {[-2.7, 2.7].map((a, i) => <EscudoMaya key={a} position={[a, 4.5, 2.05]} v={i ? 1 : 0} escala={1.5} />)}
    {/* estela con el rey, al pie de la escalera */}
    <Malla g={una('estelaB', () => new THREE.BoxGeometry(1.9, 4.2, 0.32, 8, 16, 1).translate(0, 2.1, 0))} m={monolito('#d9ccae')} p={[-6.4, 0, 8.4]} />
  </>
);
/** cuarto de bóveda alta con las cuatro paredes pintadas */
const Cuarto: React.FC<{ cerca: boolean }> = ({ cerca }) => {
  const ok = useCarga(() => !!muralTex, traeMural);
  const pared = useMemo(() => {
    // fondo recto y bóveda que se cierra arriba
    const g = new THREE.PlaneGeometry(8, 5.2, 1, 20);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 2.6;
      p.setXYZ(i, p.getX(i), y, y > 2.6 ? (y - 2.6) * 0.62 : 0);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  if (!ok) return null;
  const pinta = <meshStandardMaterial map={muralTex!} roughness={0.93} envMapIntensity={0.25} side={THREE.DoubleSide} />;
  return (
    <>
      <mesh geometry={pared} position={[0, 0.5, -2]} receiveShadow>{pinta}</mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 4, 0.5, 0]} rotation={[0, (-s * Math.PI) / 2, 0]} receiveShadow>
          <primitive object={una('paredLado', () => new THREE.PlaneGeometry(6, 5.2).translate(0, 2.6, 0))} attach="geometry" />
          {pinta}
        </mesh>
      ))}
      <Malla g={una('bancaB', () => mergeGeometries([B(8, 0.5, 1.2, 0, 0, -1.4), B(1.1, 0.5, 6, -3.45, 0, 0.6), B(1.1, 0.5, 6, 3.45, 0, 0.6)])!)} m={piedraMat('#d8c4a0')} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[9, 9]} /><meshStandardMaterial color="#b09a78" roughness={1} /></mesh>
      <pointLight position={[-1.4, 3.0, 2.6]} intensity={cerca ? 17 : 24} color="#ffe2b8" distance={12} decay={1.4} />
      <pointLight position={[2.2, 1.6, 1.6]} intensity={9} color="#ffd09a" distance={9} decay={1.5} />
    </>
  );
};
const Bonampak: React.FC<T> = ({ t, u, li }) => {
  if (li === 251 || li === 254) return <Cuarto cerca={li === 254} />;
  if (li === 252)
    return (
      <>
        <Monte t={t} color="#98986e" />
        <Gente mov="jaguarA" lod={0} compases={3} ciclo={t / 1.8} quienes={[[-2.2, 0, -0.6], [0.2, 0, -1.6], [2.4, 0, -0.9]].map(([a, b, c], i) => ({ p: [a, b, c + u * 0.3] as P3, giro: 0.3 - i * 0.25, fase: i / 3 }))} />
        <Gente mov="aguilaV" lod={0} compases={2} ciclo={t / 2.6} quienes={[-1.0, 0.95].map((a, i) => ({ p: [a, 0, 1.1 + i * 0.4 + u * 0.36], giro: Math.PI + 0.3 - i * 0.5, fase: i / 2 }))} />
        <Tropa mov="jaguarM" lod={1} ciclo={(u * 0.9) / PASO} gente={filas(5, 3, 1.6, 1.8, [0, 0, -5.2 + u * 0.9], 0, 3)} />
      </>
    );
  const fiesta = li === 253;
  return (
    <>
      <SueloReal radio={200} rep={70} color="#a8aa7c" />
      <Pasto n={14000} radio={14} alto={0.2} centro={[0, 0, 13]} hueco={0} />
      <CasaBonampak />
      {Array.from({ length: 30 }, (_, i) => <ArbolBajo key={i} position={[(i % 2 ? 1 : -1) * (13 + rnd(i * 3) * 18), 0, 8 - rnd(i * 5) * 30]} semilla={i * 2.3 + 1} escala={1.3 + rnd(i) * 0.9} />)}
      {Array.from({ length: 8 }, (_, i) => <ArbolBajo key={i} position={[-14 + i * 4, 0, -9 - rnd(i) * 5]} semilla={i * 1.9 + 4} escala={2 + rnd(i) * 0.6} />)}
      {fiesta ? (
        <>
          {[-1, 1].map((s, i) => <Tropa key={s} mov="toca" lod={0} ciclo={t / 1.0 + i * 0.5} gente={[en([s * 2.5, 0, 9.6], -s * 0.35, 1, i)]} />)}
          <Tropa mov="sopla" lod={0} ciclo={t / 4} gente={[en([-1.2, 0, 8.7], 0.1, 1, 2), en([1.2, 0, 8.7], -0.1, 1, 1)]} />
          {/* el que baila, con su gran penacho */}
          <group position={[Math.sin(t * 2.4) * 0.22, Math.abs(Math.sin(t * 4.8)) * 0.06, 10.6]} rotation={[0, Math.sin(t * 1.2) * 0.7, Math.sin(t * 2.4) * 0.05]}><Senor t={t} p={[0, 0, 0]} /></group>
          <Tropa mov="observa" lod={1} ciclo={t / 4} gente={filas(8, 2, 1.1, 1.0, [0, 0, 7.4], 0, 3)} />
          <Estandartes t={t} ps={[[-4.6, 0, 8.4], [4.6, 0, 8.4]]} />
        </>
      ) : (
        <>
          {li === 255 && <Gente mov="calma" lod={0} compases={3} ciclo={t / 4} quienes={[[-0.9, 0, 13.6], [0.5, 0, 14.4], [1.6, 0, 13.4]].map(([a, b, c], i) => ({ p: [a, b, c] as P3, giro: Math.PI + (i - 1) * 0.25, fase: i / 3 }))} />}
          {li === 250 && <Tropa mov="jaguarV" lod={1} ciclo={t / 3.4} gente={[en([-3.6, 0, 8], 0.1, 1), en([3.6, 0, 8], -0.1, 1, 1)]} />}
          {li === 250 && [-1, 1].map((s) => <Brasero key={s} t={t + s} p={[s * 3.9, 2.7, 2.6]} />)}
          <Humo t={t} position={[-12, 0, -4]} n={9} color="#dfe6e0" />
        </>
      )}
      <Nubes t={t} n={6} altura={46} dist={150} ancho={220} opacidad={0.75} />
    </>
  );
};

// ---------- los chiapanecas, junto al río Grijalva ----------
const canon = (s: number) => {
  const g = new THREE.PlaneGeometry(190, 90, 200, 110);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [a, y] = [p.getX(i), p.getY(i) + 45];
    const f = Math.abs(Math.sin(a * 0.12 + Math.sin(y * 0.05))) * 4.5 + Math.abs(Math.sin(a * 0.41 + y * 0.09)) * 1.6 + Math.sin(y * 0.4) * 0.7;
    p.setXYZ(i, a, y - 6 + Math.sin(a * 0.06 + s) * 8 * (y / 90), -y * 0.2 - f + (rnd(i * 1.3 + s) - 0.5) * 0.5);
    uv.setXY(i, a / 14, y / 14);
  }
  g.computeVertexNormals();
  return g;
};
const Chiapanecas: React.FC<T> = ({ t, u, li }) => (
  <>
    <Agua t={t} tam={220} color="#3f7d62" position={[0, -1.1, -80]} />
    {[-1, 1].map((s) => <Malla key={s} g={una(`canon${s}`, () => canon(s))} m={monolito('#c9b795')} p={[s * 40, 0, -70]} r={[0, -s * 1.28, 0]} />)}
    <Malla g={una('orillaC', () => new THREE.SphereGeometry(1, 64, 20, 0, TAU, 0, Math.PI / 2))} m={liso('#8f8f5e', 1)} p={[0, -1.55, 8]} s={[70, 1.55, 17]} />
    <Pasto n={16000} radio={13} alto={0.24} centro={[0, 0, 2]} hueco={0} />
    {li === 260 ? (
      <>
        <Tropa mov="guardia" lod={0} ciclo={t / 3} gente={[en([0, 0, 2.2], 0.1, 1.05), en([-1.7, 0, 1.3], 0.15, 1, 1), en([1.7, 0, 1.3], -0.15, 1, 2)]} />
        <Tropa mov="guardia" lod={1} ciclo={t / 3 + 0.4} gente={filas(7, 2, 1.7, 1.7, [0, 0, -0.6], 0, 3)} />
      </>
    ) : (
      <>
        <Tropa mov="marcha" lod={0} ciclo={(u * 1.1) / PASO} gente={filas(3, 1, 1.7, 2, [0, 0, 0.4 + u * 1.1], 0, 2)} />
        <Tropa mov="marcha" lod={1} ciclo={(u * 1.1) / PASO + 0.5} gente={filas(5, 2, 1.7, 1.9, [0, 0, -1.8 + u * 1.1], 0, 5)} />
      </>
    )}
    <Estandartes t={t} ps={[[-5, 0, 0], [5, 0, 0]]} />
    {[-1, 1].map((s) => <DiscoPlumas key={s} t={t} position={[s * 3.7, 0, 0.6]} v={s > 0 ? 1 : 0} />)}
    {[[-10, 2, 1.2], [11, 1, 1.3], [-14, 8, 1.4], [15, 7, 1.4]].map(([a, c, e], i) => <ArbolBajo key={i} position={[a, -0.3, c]} semilla={i * 3 + 2} escala={e} />)}
    <Nubes t={t} n={7} altura={70} dist={190} ancho={200} opacidad={0.8} />
  </>
);

/** escena para sacar la imagen del mural: filas de guerreros sobre fondo plano (no sale en los videos) */
const Boceto: React.FC<{ t: number }> = ({ t }) => (
  <>
    <mesh position={[0, 6, -3]}><planeGeometry args={[60, 40]} /><meshBasicMaterial color="#3f8f9a" fog={false} /></mesh>
    {[0, 1, 2].map((f) => {
      const s = Math.floor(t);
      const ms: Movimiento[] = ['jaguarA', 'aguilaV', 'jaguarA', 'heroeA', 'jaguarM', 'marcha', 'guardia', 'aguilaA'];
      return Array.from({ length: 3 }, (_, i) => {
        const m = ms[(i * 3 + f * 5 + s * 7) % 8];
        return <Tropa key={`${f}${i}`} mov={m} lod={0} ciclo={rnd(i * 5 + f * 11 + s * 3)} gente={[en([-1.75 + i * 1.75, f * 3, 0], (rnd(i * 3 + f + s) < 0.55 ? 1 : -1) * (1.0 + rnd(i * 9 + f) * 0.4), 1.12, i + f)]} />;
      });
    })}
  </>
);

export const Guerreros: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const ok = useCarga(hayPiedra, traePiedra);
  if (!ok) return null;
  const u = t - t0;
  const q = { t, u, li, x: k01(u / Math.max(0.5, t1 - t0)) };
  if (li === 299) return <Boceto t={t} />;
  if (li === 205 || li === 206) return <Malinalco {...q} />;
  if (li < 210) return <Aguilas {...q} />;
  if (li < 220) return <Jaguares {...q} />;
  if (li < 230) return <Tlahuicole {...q} />;
  if (li < 240) return <Purepechas {...q} />;
  if (li < 250) return <OchoVenado {...q} />;
  if (li < 260) return <Bonampak {...q} />;
  return <Chiapanecas {...q} />;
};
