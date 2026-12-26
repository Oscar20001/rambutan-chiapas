import React, { useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { staticFile } from 'remotion';
import { Casa as Choza } from './Antiguos';
import type { Movimiento } from './Gente';
import { Bruma, caja, cal, Calle, Cerros, Fachada, Halo, Iglesia, junta, LunaLlena, luzMat, Malla, Motas, TAU, Uno, V, velo } from './Leyendas';
import { useCarga } from './ModelosReales';
import { ArbolBajo, en, hayPiedra, k01, liso, madera, monolito, Selva, tex, traePiedra, una } from './MundoMaya';
import { rnd, suave } from './Naturaleza';
import { Mar } from './Paisaje';
import { Nubes, Pasto, SueloReal } from './Realismo';
import { Fuego } from './Tributo';

// "Piratas en México": Huatulco, el galeón Santa Ana, Campeche, Lorencillo, la muralla y el palo de tinte. En metros; tomas 400 a 458
type P3 = [number, number, number];
type T = { t: number; u: number; li: number; x: number };
const ANDA = 0.96;

// ---------- modelos (Poly Haven, CC0; public/modelos/piratas) ----------
type Pieza = { n: string; geo: THREE.BufferGeometry; mat: THREE.Material };
type Nombre = 'galeon' | 'corsario' | 'mediano' | 'canon' | 'cofre' | 'barril' | 'cajon' | 'copas' | 'microscopio' | 'linterna' | 'fuerte' | 'muelle' | 'tocon' | 'hacha';
const listos: Partial<Record<Nombre, Pieza[]>> = {};
const trae = (k: Nombre) =>
  new GLTFLoader().loadAsync(staticFile(`modelos/piratas/${k}.glb`)).then((g) => {
    const ps: Pieza[] = [];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const geo = m.geometry.clone();
      const n = `${m.name} ${m.parent?.name ?? ''}`;
      if (k !== 'fuerte') geo.applyMatrix4(m.matrixWorld); // las piezas del fuerte se acomodan una por una
      if (k === 'mediano') geo.rotateY(-Math.PI / 2); // todas las proas miran hacia +z
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.envMapIntensity = 0.55;
      if (/sail|rigging/.test(n)) mat.side = THREE.DoubleSide;
      ps.push({ n, geo, mat });
    });
    listos[k] = ps;
  });
export const Modelo: React.FC<{ k: Nombre; p?: P3; r?: P3; e?: number | P3; filtro?: RegExp; sombra?: boolean }> = ({ k, p, r, e, filtro, sombra = true }) => {
  const ok = useCarga(() => !!listos[k], () => trae(k));
  return ok ? (
    <group position={p} rotation={r} scale={e}>
      {listos[k]!.filter((q) => !filtro || filtro.test(q.n)).map((q, i) => <mesh key={i} geometry={q.geo} material={q.mat} castShadow={sombra} receiveShadow frustumCulled={false} />)}
    </group>
  ) : null;
};
/** altura de la cubierta del barco corsario en un punto (rayo hacia abajo) */
const alturas: Record<string, number> = {};
const cubierta = (x: number, z: number) =>
  (alturas[`${x.toFixed(2)},${z.toFixed(2)}`] ??= (() => {
    const ray = new THREE.Raycaster(V(x, 8.2, z), V(0, -1, 0));
    const hs = listos.corsario!.filter((q) => /deck|hull/.test(q.n)).flatMap((q) => ray.intersectObject(new THREE.Mesh(q.geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), false));
    hs.sort((a, b) => a.distance - b.distance);
    return hs[0]?.point.y ?? 3;
  })());

// ---------- banderas ----------
type Seña = 'negra' | 'borgoña' | 'san jorge' | 'roja';
const telaB = (k: Seña) =>
  tex(`band${k}`, 192, 128, (g) => {
    g.fillStyle = k === 'negra' ? '#15131a' : k === 'roja' ? '#7d1418' : '#efe6d0';
    g.fillRect(0, 0, 192, 128);
    g.strokeStyle = '#b3202a';
    g.lineWidth = k === 'borgoña' ? 17 : 24;
    if (k === 'borgoña') {
      g.lineCap = 'butt';
      for (const [a, b, c, d] of [[14, 10, 178, 118], [178, 10, 14, 118]]) {
        g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
        for (let i = 1; i < 8; i++) { const [x, y] = [a + ((c - a) * i) / 8, b + ((d - b) * i) / 8]; g.fillStyle = '#b3202a'; for (const s of [-1, 1]) { g.save(); g.translate(x, y + s * 11); g.rotate(0.5); g.fillRect(-4, -4, 8, 8); g.restore(); } }
      }
    }
    if (k === 'san jorge') { g.beginPath(); g.moveTo(96, 0); g.lineTo(96, 128); g.moveTo(0, 64); g.lineTo(192, 64); g.stroke(); }
    if (k === 'negra') {
      // reloj de arena, como en las banderas de la época
      g.fillStyle = '#e8e0cc';
      g.beginPath(); g.moveTo(74, 30); g.lineTo(118, 30); g.lineTo(98, 64); g.lineTo(118, 98); g.lineTo(74, 98); g.lineTo(94, 64); g.closePath(); g.fill();
      g.fillRect(68, 22, 56, 9); g.fillRect(68, 97, 56, 9);
    }
  });
const Bandera: React.FC<{ k: Seña; p: P3; t: number; w?: number; giro?: number; asta?: number }> = ({ k, p, t, w = 3, giro = 0, asta = 0 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(w, w * 0.64, 16, 6).translate(w / 2, 0, 0), [w]);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, Math.sin(x * (5 / w) - t * 5 + a.getY(i) * 0.6) * 0.1 * x); }
  a.needsUpdate = true;
  g.computeVertexNormals();
  return (
    <group position={p} rotation={[0, giro, 0]}>
      <mesh geometry={g} castShadow><meshStandardMaterial map={telaB(k)} side={THREE.DoubleSide} roughness={0.9} envMapIntensity={0.5} /></mesh>
      {asta > 0 && <Malla g={una(`asta${asta}`, () => new THREE.CylinderGeometry(0.05, 0.06, asta, 10).translate(0, -asta / 2 + 1, 0))} m={madera('#8a6844')} />}
    </group>
  );
};

// ---------- barcos ----------
const espuma = () =>
  tex('espuma', 256, 256, (g) => {
    for (let i = 0; i < 900; i++) {
      const a = rnd(i) * TAU;
      const r = 78 + (rnd(i * 3) - 0.5) * 44 * (0.4 + rnd(i * 7));
      g.fillStyle = `rgba(240,250,250,${0.05 + rnd(i * 5) * 0.3})`;
      g.beginPath();
      g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2 + rnd(i * 9) * 7, 0, TAU);
      g.fill();
    }
  });
const LARGO = { galeon: 31, corsario: 34, mediano: 22 };
const TOPE: Record<string, P3> = { galeon: [0, 30, 1.6], corsario: [0, 30, 0.4], mediano: [0, 22.5, 1.4] };
export const Barco: React.FC<{ k: 'galeon' | 'corsario' | 'mediano'; p: P3; giro?: number; t: number; e?: number; vaiven?: number; bandera?: Seña; farol?: boolean; sombra?: boolean; fase?: number }> = ({ k, p, giro = 0, t, e = 1, vaiven = 1, bandera, farol, sombra = true, fase = 0 }) => (
  <group position={[p[0], p[1] + Math.sin(t * 0.8 + fase) * 0.22 * vaiven, p[2]]} rotation={[0, giro, 0]} scale={e}>
    <group rotation={[Math.sin(t * 0.7 + fase) * 0.022 * vaiven, 0, Math.sin(t * 0.55 + 1 + fase) * 0.035 * vaiven]}>
      <Modelo k={k} sombra={sombra} />
      {bandera && <Bandera k={bandera} p={TOPE[k]} t={t + fase} w={3.6} giro={Math.PI / 2 + 0.5} />}
      {farol && <><mesh position={[0, 9.4, -LARGO[k] * 0.41]} material={luzMat('#ffb050', 1.6)}><sphereGeometry args={[0.28, 12, 10]} /></mesh><Halo p={[0, 9.4, -LARGO[k] * 0.41]} e={7} o={0.6} /></>}
    </group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.16, 0.5]} scale={[LARGO[k] * 0.42, LARGO[k] * 1.45, 1]}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={espuma()} transparent opacity={0.42} depthWrite={false} color="#cfe0e2" /></mesh>
  </group>
);
/** mar abierto: la orilla queda detrás de la cámara (z = orilla) y el agua se va hacia −z */
export const Oceano: React.FC<{ t: number; orilla?: number; color?: string }> = ({ t, orilla = 60, color = '#0f3442' }) => (
  <>
    <group rotation={[0, Math.PI, 0]}><Mar t={t} position={[0, 0, -orilla]} /></group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, -500]}><planeGeometry args={[2400, 1100]} /><meshStandardMaterial color={color} roughness={0.35} envMapIntensity={0.5} /></mesh>
  </>
);
export const Playa: React.FC<{ t: number; orilla?: number; arena?: string }> = ({ t, orilla = -7, arena = '#e0cda2' }) => (
  <>
    <Oceano t={t} orilla={orilla} />
    <group position={[0, -0.05, orilla + 60 - 0.6]}><mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={arenaMat(arena)}><planeGeometry args={[320, 124]} /></mesh></group>
  </>
);
export const arenaMat = (c: string) => {
  const m = tex('arenaP', 512, 512, (g) => {
    g.fillStyle = '#e9e2d2';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd(i) > 0.5 ? '90,70,40' : '255,250,235'},${0.04 + rnd(i * 3) * 0.12})`; const s = 1 + rnd(i * 5) ** 6 * 26; g.beginPath(); g.ellipse(rnd(i * 7) * 512, rnd(i * 11) * 512, s, s * 0.5, 0.2, 0, TAU); g.fill(); }
  });
  if (m.wrapS !== THREE.RepeatWrapping) { m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(64, 25); m.needsUpdate = true; }
  return (arenas[c] ??= new THREE.MeshStandardMaterial({ map: m, bumpMap: m, bumpScale: 2.2, color: c, roughness: 0.95, envMapIntensity: 0.3 }));
};
const arenas: Record<string, THREE.MeshStandardMaterial> = {};
/** lancha de remos: casco curvo con bancas; mira hacia +z, 5.4 m */
const cascoGeo = () =>
  una('lancha', () => {
    const [n, m] = [26, 12];
    const g = new THREE.PlaneGeometry(1, 1, n, m);
    const a = g.attributes.position;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
      const u = j / n; const an = (i / m - 0.5) * Math.PI;
      const w = 0.82 * Math.min(1, Math.sin(Math.PI * (0.08 + 0.92 * u)) ** 0.62 * 1.1) * (u > 0.985 ? 0.05 : 1);
      a.setXYZ(i * (n + 1) + j, Math.sin(an) * w, 0.62 + 0.22 * (2 * u - 1) ** 4 + 0.14 * u - Math.cos(an) ** 0.7 * (0.62 - 0.2 * (2 * u - 1) ** 4), (u - 0.5) * 5.4);
    }
    g.computeVertexNormals();
    return g;
  });
const cascoMat = () => (cascoM.m ??= Object.assign(madera('#9a7048').clone(), { side: THREE.DoubleSide }) as THREE.MeshStandardMaterial);
const cascoM: { m?: THREE.MeshStandardMaterial } = {};
export const Lancha: React.FC<{ p: P3; giro?: number; ladeo?: number; children?: React.ReactNode }> = ({ p, giro = 0, ladeo = 0, children }) => (
  <group position={p} rotation={[0, giro, ladeo]}>
    <Malla g={cascoGeo()} m={cascoMat()} />
    <Malla g={una('bancas', () => junta([[-1.5, 1.28], [-0.3, 1.5], [0.9, 1.44]].map(([z, w]) => caja(w, 0.05, 0.28, 0, 0.44, z))))} m={madera('#b08a5c')} />
    <Malla g={una('borda', () => junta([-1, 1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 14 }, (_, j) => { const u = j / 13; return V(s * 0.83 * Math.min(1, Math.sin(Math.PI * (0.08 + 0.92 * u)) ** 0.62 * 1.1) * (u > 0.985 ? 0.05 : 1), 0.63 + 0.22 * (2 * u - 1) ** 4 + 0.14 * u, (u - 0.5) * 5.4); })), 40, 0.035, 6))))} m={madera('#6d4a2c')} />
    {children}
  </group>
);

// ---------- humo, disparos y tesoro ----------
export const Humo: React.FC<{ p: P3; t: number; n?: number; e?: number; alto?: number; o?: number; color?: string; viento?: number }> = ({ p, t, n = 12, e = 2.6, alto = 9, o = 0.4, color = '#4a4240', viento = 2.4 }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => {
      const f = (t * 0.16 + i / n + rnd(i) * 0.05) % 1;
      return <sprite key={i} position={[(rnd(i * 3) - 0.5) * e * 0.5 + viento * f * f, f * alto, (rnd(i * 5) - 0.5) * e * 0.5]} scale={e * (0.5 + 1.5 * f)}><spriteMaterial map={velo()} color={color} transparent opacity={o * Math.sin(Math.PI * Math.min(1, f * 1.1 + 0.04))} depthWrite={false} rotation={i + t * 0.2} /></sprite>;
    })}
  </group>
);
/** cañonazo o disparo: destello corto y humo que se abre; f = segundos desde el tiro */
const Tiro: React.FC<{ p: P3; f: number; e?: number; d?: P3 }> = ({ p, f, e = 1, d = [0, 0, 1] }) =>
  f < 0 || f > 3.2 ? null : (
    <group position={p}>
      {f < 0.16 && <><Halo p={[d[0] * 0.5 * e, d[1] * 0.5 * e, d[2] * 0.5 * e]} e={4.2 * e} color="#ffcf7a" o={1} /><Halo p={[d[0] * e, d[1] * e, d[2] * e]} e={2 * e} color="#fff2cc" o={1} /><pointLight color="#ffb45a" intensity={60 * e} distance={16 * e} /></>}
      {Array.from({ length: 11 }, (_, i) => {
        const k = 1 - Math.exp(-f * (2.2 + rnd(i) * 2)); const l = (0.4 + i * 0.26) * e * k;
        return <sprite key={i} position={[d[0] * l + (rnd(i * 3) - 0.5) * e * k, d[1] * l + (rnd(i * 5) - 0.4) * 0.8 * e * k + f * 0.16 * e, d[2] * l + (rnd(i * 7) - 0.5) * e * k]} scale={e * (0.5 + 1.5 * k + f * 0.3)}><spriteMaterial map={velo()} color="#dcd6ca" transparent opacity={0.62 * (1 - suave(f, 0.7, 3.2)) * Math.min(1, f * 14)} depthWrite={false} rotation={i} /></sprite>;
      })}
    </group>
  );
const Chapuzon: React.FC<{ p: P3; f: number; e?: number }> = ({ p, f, e = 1 }) =>
  f < 0 || f > 1.6 ? null : (
    <group position={p}>
      {Array.from({ length: 16 }, (_, i) => { const v = 5 + rnd(i) * 5; const y = v * f - 4.9 * f * f; return y > -0.2 && <sprite key={i} position={[(rnd(i * 3) - 0.5) * 2.4 * f * e, y * e, (rnd(i * 5) - 0.5) * 2.4 * f * e]} scale={e * (0.7 + f)}><spriteMaterial map={velo()} color="#eef7f7" transparent opacity={0.75 * (1 - f / 1.6)} depthWrite={false} /></sprite>; })}
    </group>
  );
export const oro = () => liso('#e0a83a', 0.28, 1);
export const plata = () => liso('#c9ccd0', 0.32, 0.95);
const Lingotes: React.FC<{ p: P3; n?: [number, number, number]; giro?: number; e?: number; m?: THREE.Material }> = ({ p, n = [4, 3, 3], giro = 0, e = 1, m }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <Malla m={m ?? plata()} g={una(`ling${n}`, () => {
      const g: THREE.BufferGeometry[] = [];
      for (let y = 0; y < n[1]; y++) for (let a = 0; a < n[0]; a++) for (let b = 0; b < n[2]; b++) {
        const q = new THREE.CylinderGeometry(0.075, 0.105, 0.09, 4).rotateY(Math.PI / 4).scale(1, 1, 2.6).rotateY((rnd(a * 7 + b * 3 + y) - 0.5) * 0.08);
        g.push((y % 2 ? q.rotateY(Math.PI / 2) : q).translate(y % 2 ? (a - (n[0] - 1) / 2) * 0.42 * (n[2] / n[0]) * 1.3 : (a - (n[0] - 1) / 2) * 0.17, 0.045 + y * 0.092, y % 2 ? (b - (n[2] - 1) / 2) * 0.17 * (n[0] / n[2]) * 1.6 : (b - (n[2] - 1) / 2) * 0.42));
      }
      return junta(g);
    })} />
  </group>
);
/** montón de monedas: disco por disco sobre un casquete */
export const Monedas: React.FC<{ p: P3; r?: P3; n?: number; m?: THREE.Material; e?: number }> = ({ p, r = [0.4, 0.16, 0.22], n = 420, m, e = 1 }) => (
  <Malla p={p} s={e} m={m ?? oro()} g={una(`mon${r}${n}`, () => junta(Array.from({ length: n }, (_, i) => {
    const a = rnd(i) * TAU; const k = Math.sqrt(rnd(i * 3));
    return new THREE.CylinderGeometry(0.019, 0.019, 0.004, 12).rotateX((rnd(i * 5) - 0.5) * 1.5).rotateZ((rnd(i * 7) - 0.5) * 1.5).translate(Math.cos(a) * k * r[0], r[1] * (1 - k * k) * (0.82 + 0.2 * rnd(i * 9)), Math.sin(a) * k * r[2]);
  })))} />
);
export const Cofre: React.FC<{ p: P3; giro?: number; e?: number; abre?: number; lleno?: 'oro' | 'plata' }> = ({ p, giro = 0, e = 1, abre = 0, lleno }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <Modelo k="cofre" filtro={/bottom|handle/} />
    <group position={[0, 0.41, -0.26]} rotation={[-abre * 1.75, 0, 0]}><group position={[0, -0.41, 0.26]}><Modelo k="cofre" filtro={/lid/} /></group></group>
    {!abre && <Modelo k="cofre" filtro={/lock/} />}
    {abre > 0 && lleno && <><mesh position={[0, 0.27, 0]} material={lleno === 'oro' ? oro() : plata()}><boxGeometry args={[0.84, 0.1, 0.42]} /></mesh><Monedas p={[0, 0.31, 0]} r={[0.41, 0.2, 0.2]} m={lleno === 'oro' ? oro() : plata()} />{lleno === 'oro' && <Halo p={[0, 0.5, 0.1]} e={1.5} o={0.3} color="#ffd070" />}</>}
  </group>
);
/** cadena de oro de eslabones, colgada entre dos puntos */
const cadena = () => una('cadenaO', () => junta(Array.from({ length: 38 }, (_, i) => { const u = i / 37; const x = (u - 0.5) * 0.9; return new THREE.TorusGeometry(0.024, 0.006, 8, 16).scale(1.25, 0.8, 1).rotateX(i % 2 ? Math.PI / 2 : 0).rotateZ(Math.sinh(x * 3) * 0.5).translate(x, 0.24 * (Math.cosh(x * 3) - 1), 0); })));
/** rollo de seda con brillo */
export const seda = (c: string) => (sedas[c] ??= new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, sheen: 0.35, sheenRoughness: 0.4, sheenColor: new THREE.Color('#fff1d8'), envMapIntensity: 0.8, side: THREE.DoubleSide }));
const sedas: Record<string, THREE.Material> = {};
const Rollos: React.FC<{ p: P3; giro?: number; e?: number }> = ({ p, giro = 0, e = 1 }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    {[[0, 0, '#b3202f'], [0.27, 0, '#c78a22'], [0.54, 0, '#1f5f7a'], [0.135, 0.235, '#7a2a6a'], [0.405, 0.235, '#2d7a4e'], [0.27, 0.47, '#d9c6a0']].map(([x, y, c], i) => (
      <group key={i} position={[+x, +y + 0.13, 0]}>
        <Malla m={seda(c as string)} g={una('rollo', () => { const s = Array.from({ length: 70 }, (_, j) => { const a = (j / 69) * TAU * 5; const r = 0.03 + (j / 69) * 0.1; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }); const g = new THREE.ExtrudeGeometry(new THREE.Shape([...s, ...s.slice().reverse().map((q) => q.clone().multiplyScalar(0.93))]), { depth: 1.1, bevelEnabled: false }).translate(0, 0, -0.55); return junta([g, new THREE.CylinderGeometry(0.128, 0.128, 1.09, 28, 1, true).rotateX(Math.PI / 2)]); })} />
      </group>
    ))}
  </group>
);
export const Costal: React.FC<{ p: P3; color: string; e?: number }> = ({ p, color, e = 1 }) => (
  <group position={p} scale={e}>
    <Malla m={liso('#b89a68', 0.98)} g={una('costal', () => { const g = new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.31, 0.08], [0.33, 0.24], [0.3, 0.42], [0.27, 0.5], [0.33, 0.56], [0.345, 0.52], [0.31, 0.46]].map(([x, y]) => new THREE.Vector2(x, y)), 40); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const n = Math.atan2(a.getZ(i), a.getX(i)); const f = 1 + 0.03 * Math.sin(n * 9 + a.getY(i) * 9) + 0.02 * Math.sin(n * 17); a.setXYZ(i, a.getX(i) * f, a.getY(i), a.getZ(i) * f); } g.computeVertexNormals(); return g; })} />
    <Malla m={liso(color, 0.95)} g={una('especia', () => { const g = new THREE.ConeGeometry(0.3, 0.2, 40, 8); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + (rnd(i) - 0.5) * 0.014); g.computeVertexNormals(); return g; })} p={[0, 0.57, 0]} />
  </group>
);
export const Linterna: React.FC<{ p: P3; t: number; luz?: number; e?: number }> = ({ p, t, luz = 12, e = 1 }) => {
  const f = 0.9 + 0.07 * Math.sin(t * 9 + p[0]) + 0.03 * Math.sin(t * 23);
  return (
    <group position={p} rotation={[Math.sin(t * 0.9) * 0.05, 0, Math.sin(t * 0.7) * 0.07]} scale={e}>
      <Modelo k="linterna" sombra={false} />
      <Halo p={[0, 0.2, 0]} e={1.4 * f} o={0.75} />
      <pointLight color="#ffa850" intensity={luz * f} distance={12} decay={1.6} position={[0, 0.2, 0.2]} />
    </group>
  );
};
const Llama: React.FC<{ p: P3; t: number; luz?: number }> = ({ p, t, luz = 9 }) => (
  <group position={p}>
    <Halo p={[0, 0.12, 0]} e={1.5 + 0.12 * Math.sin(t * 17)} o={0.8} />
    {[0, 1, 2, 3].map((i) => { const f = (t * 2.3 + i / 4) % 1; return <sprite key={i} position={[Math.sin(t * 9 + i * 2) * 0.03, f * 0.34, 0]} scale={[0.3 * (1 - f * 0.8), 0.42 * (1 - f * 0.6), 1]}><spriteMaterial map={velo()} color={f < 0.4 ? '#ffd67a' : '#ff8a2c'} transparent opacity={0.95 * (1 - f)} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>; })}
    {luz > 0 && <pointLight color="#ff9a44" intensity={luz * (0.9 + 0.1 * Math.sin(t * 13))} distance={11} decay={1.7} />}
  </group>
);
/** pirata que camina con antorcha: la llama sigue a la mano */
const ConAntorcha: React.FC<{ p: P3; giro: number; ciclo: number; t: number; tono?: number; luz?: number }> = ({ p, giro, ciclo, t, tono = 0, luz = 9 }) => (
  <>
    <Uno mov="pirataM" ciclo={ciclo} p={p} giro={giro} tono={tono} />
    <group position={p} rotation={[0, giro, 0]}><Llama p={[0.3, 1.94 + 0.012 * Math.cos(ciclo * 2 * TAU), 0.31]} t={t + tono} luz={luz} /></group>
  </>
);

// ---------- interiores y edificios ----------
/** bodega de un barco: costillas, tablas y linterna colgada */
export const Bodega: React.FC<{ t: number; luz?: number }> = ({ t, luz = 16 }) => (
  <group rotation={[0, 0, Math.sin(t * 0.6) * 0.018]}>
    <Malla m={madera('#7c5a3a')} g={una('bodPiso', () => junta(Array.from({ length: 22 }, (_, i) => caja(0.29, 0.07, 9, (i - 10.5) * 0.3, -0.035 - rnd(i) * 0.012, -1))))} />
    <Malla m={cascoMat()} g={una('bodCasco', () => { const g: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const y = i * 0.29; const x = 2.15 + 1.05 * Math.sin(Math.min(1, y / 2.4) * 1.45); const y2 = y + 0.29; const x2 = 2.15 + 1.05 * Math.sin(Math.min(1, y2 / 2.4) * 1.45); const an = Math.atan2(x2 - x, y2 - y); g.push(new THREE.BoxGeometry(0.06, 0.3, 9).rotateZ(-s * an).translate((s * (x + x2)) / 2, (y + y2) / 2, -1)); } g.push(caja(7, 3.4, 0.1, 0, 1.6, -5.4)); return junta(g); })} />
    <Malla m={madera('#5d3f26')} g={una('bodCost', () => { const g: THREE.BufferGeometry[] = []; for (let k = 0; k < 6; k++) for (const s of [-1, 1]) g.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => { const y = i * 0.42; return V(s * (2.06 + 1.05 * Math.sin(Math.min(1, y / 2.4) * 1.45)), y, 2.2 - k * 1.45); })), 24, 0.1, 6)); for (let k = 0; k < 6; k++) g.push(caja(6.4, 0.22, 0.2, 0, 2.85, 2.2 - k * 1.45)); g.push(caja(0.34, 3, 0.34, 0.9, 1.5, -3.6)); return junta(g); })} />
    <Malla m={madera('#6d4c30')} g={una('bodTecho', () => junta(Array.from({ length: 22 }, (_, i) => caja(0.29, 0.06, 9, (i - 10.5) * 0.3, 3.0, -1))))} />
    <Linterna p={[-0.35, 2.05, 0.1]} t={t} luz={luz} e={1.3} />
    <pointLight color="#ff9c50" intensity={luz * 0.5} distance={9} position={[1.3, 1.9, -3.4]} />
    <Motas t={t} n={20} caja={[4, 2.4, 5]} p={[0, 0.2, -1]} color="#ffd9a0" e={0.05} sube={0.02} />
  </group>
);
/** casa de piedra con azotea plana y pretil, como en Campeche */
export const CasaPlana: React.FC<{ p: P3; giro?: number; w?: number; h?: number; color?: string }> = ({ p, giro = 0, w = 7, h = 4, color = '#e2d6bc' }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <Malla m={cal(color)} g={una(`plana${w}${h}`, () => junta([caja(w, h, 6, 0, h / 2, -3), caja(w, 0.46, 0.3, 0, h + 0.23, -0.15), caja(w, 0.75, 0.3, 0, h + 0.375, -5.85), caja(0.3, 0.75, 6, -w / 2 + 0.15, h + 0.375, -3), caja(0.3, 0.75, 6, w / 2 - 0.15, h + 0.375, -3), caja(w + 0.24, 0.16, 0.5, 0, h - 0.05, -0.05)]))} />
    <Malla m={monolito('#c8b896')} g={una(`planaM${w}`, () => junta([-0.28, 0.28].flatMap((k, i) => [caja(0.18, i ? 1.5 : 2.4, 0.14, k * w - 0.62, i ? 1.75 : 1.2, 0.04), caja(0.18, i ? 1.5 : 2.4, 0.14, k * w + 0.62, i ? 1.75 : 1.2, 0.04), caja(1.6, 0.22, 0.18, k * w, i ? 2.55 : 2.5, 0.05)])))} />
    <Malla m={madera('#6b4a30')} g={una(`planaP${w}`, () => junta([caja(1.08, 2.4, 0.08, -0.28 * w, 1.2, 0.02), caja(1.08, 1.5, 0.08, 0.28 * w, 1.75, 0.02)]))} />
  </group>
);
/** pieza del fuerte (Poly Haven); la cara de afuera mira a −x del modelo */
const Fuerte: React.FC<{ n: string; p: P3; giro?: number; e?: number | P3 }> = ({ n, p, giro = 0, e }) => <Modelo k="fuerte" filtro={new RegExp(`${n}( |$)`)} p={p} r={[0, giro, 0]} e={e} />;
/** muralla recta de n tramos que corre por x y mira hacia +z */
const Muro: React.FC<{ x0: number; n: number; z?: number; hasta?: number }> = ({ x0, n, z = 0, hasta = n }) => (
  <>{Array.from({ length: n }, (_, i) => i < hasta && <Fuerte key={i} n={i % 2 ? 'wall_thin_straight_01' : 'wall_thin_straight_02'} p={[x0 + i * 14.8, 0, z]} giro={Math.PI / 2} />)}</>
);
export const Mesa: React.FC<{ p?: P3; w?: number }> = ({ p = [0, 0, 0], w = 1.9 }) => (
  <group position={p}><Malla m={madera('#9a7148')} g={una(`mesaP${w}`, () => junta([...Array.from({ length: 5 }, (_, i) => caja(w, 0.06, 0.195, 0, 0.82, (i - 2) * 0.2)), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => caja(0.1, 0.8, 0.1, a * (w / 2 - 0.12), 0.4, b * 0.38))), caja(w - 0.3, 0.1, 0.06, 0, 0.7, 0.42)]))} /></group>
);
const Cruz: React.FC<{ p: P3; e?: number }> = ({ p, e = 1 }) => (
  <group position={p} scale={e}>
    <Malla m={madera('#7a5636')} g={una('cruzM', () => { const g = [new THREE.CylinderGeometry(0.15, 0.19, 4.4, 14).translate(0, 2.2, 0), new THREE.CylinderGeometry(0.13, 0.14, 2.3, 14).rotateZ(Math.PI / 2).translate(0, 3.25, 0)]; return junta(g); })} />
    <Malla m={liso('#a08a5c', 0.95)} g={una('amarre', () => junta([-0.5, 0.5].flatMap((s) => [0, 1, 2, 3].map((i) => new THREE.TorusGeometry(0.2, 0.022, 6, 20).rotateX(Math.PI / 2).rotateZ(s * 1.6).translate(0, 3.17 + i * 0.05, 0)))))} />
    <Malla m={monolito('#a89a80')} g={una('pieCruz', () => junta(Array.from({ length: 16 }, (_, i) => new THREE.DodecahedronGeometry(0.18 + rnd(i) * 0.16, 1).scale(1.2, 0.8, 1).translate(Math.cos(i * 0.8) * (0.35 + rnd(i * 3) * 0.3), 0.08 + rnd(i * 5) * 0.12, Math.sin(i * 0.8) * (0.35 + rnd(i * 7) * 0.3)))))} />
  </group>
);
/** tronco cortado de palo de tinte: corteza gris y corazón rojo */
const Troza: React.FC<{ p: P3; r?: P3; l?: number; d?: number; palido?: boolean }> = ({ p, r = [0, 0, 0], l = 0.5, d = 0.09, palido }) => (
  <group position={p} rotation={r}>
    <Malla m={madera('#a08e7a')} g={una(`troza${l}${d}`, () => { const g = new THREE.CylinderGeometry(d, d * 1.05, l, 22, 6, true).rotateZ(Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const n = Math.atan2(a.getZ(i), a.getY(i)); const f = 1 + 0.09 * Math.sin(n * 5) + 0.04 * Math.sin(n * 11); a.setY(i, a.getY(i) * f); a.setZ(i, a.getZ(i) * f); } g.computeVertexNormals(); return g; })} />
    {[-1, 1].map((s) => <mesh key={s} position={[(s * l) / 2, 0, 0]} rotation={[0, (s * Math.PI) / 2, 0]} material={palido ? liso('#cdb48c', 0.9) : corazon()} castShadow receiveShadow><circleGeometry args={[d * 1.04, 26]} /></mesh>)}
  </group>
);
const corazon = () => (corazonM.m ??= new THREE.MeshStandardMaterial({ roughness: 0.75, map: tex('corazon', 256, 256, (g) => { g.fillStyle = '#d8b98c'; g.fillRect(0, 0, 256, 256); const q = g.createRadialGradient(128, 128, 4, 128, 128, 104); q.addColorStop(0, '#5a1512'); q.addColorStop(0.9, '#a83a20'); q.addColorStop(1, '#c89866'); g.fillStyle = q; g.beginPath(); g.arc(128, 128, 104, 0, TAU); g.fill(); for (let i = 1; i < 17; i++) { g.strokeStyle = `rgba(50,10,5,${0.14 + 0.16 * rnd(i)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(128 + rnd(i) * 3, 128, i * 6.4, 0, TAU); g.stroke(); } }) }));
const corazonM: { m?: THREE.MeshStandardMaterial } = {};
/** vasija de vidrio con agua; k = qué tanto se pintó */
const Vasija: React.FC<{ p: P3; t: number; k: number; e?: number; morado?: number }> = ({ p, t, k, e = 1, morado = 0 }) => {
  const c = new THREE.Color('#8fc4d2').lerp(new THREE.Color('#6a0008'), Math.min(1, k * 1.15)).lerp(new THREE.Color('#38084e'), morado);
  return (
    <group position={p} scale={e}>
      <mesh geometry={una('agV', () => new THREE.CylinderGeometry(0.262, 0.215, 0.34, 48).translate(0, 0.2, 0))}><meshPhysicalMaterial color={c} transparent opacity={0.55 + 0.39 * Math.min(1, k)} roughness={0.08} envMapIntensity={1 - 0.75 * Math.min(1, k)} /></mesh>
      <mesh renderOrder={3} geometry={una('vidrio', () => new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.235, 0.03], [0.285, 0.42], [0.3, 0.52], [0.29, 0.525], [0.272, 0.42], [0.222, 0.035], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 56))}><meshPhysicalMaterial color="#e8f6f6" transparent opacity={0.12} roughness={0.03} clearcoat={1} envMapIntensity={1.6} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {k < 0.96 && k > 0.02 && Array.from({ length: 22 }, (_, i) => { const f = (t * 0.13 + i / 22) % 1; const a = i * 2.4 + t * 0.35; const r = 0.05 + 0.15 * f; return <sprite key={i} position={[Math.cos(a) * r, 0.36 - f * 0.3, Math.sin(a) * r]} scale={0.1 + f * 0.17}><spriteMaterial map={velo()} color="#c0101c" transparent opacity={0.75 * Math.sin(Math.PI * f) * Math.min(1, k * 4)} depthWrite={false} /></sprite>; })}
      {[0, 1, 2, 3].map((i) => <Troza key={i} p={[Math.cos(i * 1.7) * 0.08, 0.35 + 0.008 * Math.sin(t * 2 + i), Math.sin(i * 1.7) * 0.09]} r={[0, i * 0.9, 0.1]} l={0.16} d={0.03} palido={k <= 0} />)}
    </group>
  );
};
/** tela teñida colgada de una cuerda */
export const Tela: React.FC<{ p: P3; t: number; color: string; w?: number; h?: number; giro?: number }> = ({ p, t, color, w = 1.3, h = 2.1, giro = 0 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(w, h, 18, 22).translate(0, -h / 2, 0), [w, h]);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const [x, y] = [a.getX(i), a.getY(i)]; const c = -y / h; a.setZ(i, 0.05 * Math.sin(x * 11 + p[0] * 5) * (0.5 + c) + 0.16 * c * Math.sin(t * 1.5 + p[0] + x * 1.4 - y)); }
  a.needsUpdate = true;
  g.computeVertexNormals();
  return <mesh geometry={g} material={seda(color)} position={p} rotation={[0, giro, 0]} castShadow receiveShadow />;
};
const chozas = (li: number): [number, number, number][] => [[-6, -5, 0.5], [1.2, -9, 0.1], [7, -6, -0.5], [-13, -11, 0.4], [13, -12, -0.4], [4, -17, 0]].slice(0, li === 405 ? 6 : 5) as [number, number, number][];

// ---------- 1: Drake en Huatulco ----------
const Huatulco: React.FC<T> = ({ t, u, li, x }) => {
  const nave = useCarga(() => !!listos.corsario, () => trae('corsario'));
  if (li === 400)
    return (
      <>
        <Oceano t={t} color="#4e6470" />
        <Barco k="corsario" p={[-3 + 2.5 * x, 0, -62 + 26 * x]} giro={0.42} t={t} bandera="san jorge" farol />
        <Bruma t={t} n={26} ancho={90} z0={-58} z1={-6} y={2.4} o={0.3 * (1 - 0.45 * x)} color="#c6d2d8" e={26} />
        <Bruma t={t + 40} n={12} ancho={60} z0={-30} z1={-8} y={7} o={0.16 * (1 - 0.6 * x)} color="#c6d2d8" e={22} />
      </>
    );
  if ((li === 401 || li === 402) && nave) {
    const pers: [Movimiento, number, number, number, number, number][] = li === 401 ? [['capitan', 1.75, 9.0, 0.25, 5, 3], ['pirataV', 2.9, 7.6, -0.1, 5.2, 1], ['pirataV', 0.75, 7.5, 0.4, 4.6, 2]] : [['capitan', 3.0, 7.7, 0.1, 5, 3]];
    return (
      <>
        <Oceano t={t} color="#1d4a58" />
        <group rotation={[Math.sin(t * 0.7) * 0.01, 0, Math.sin(t * 0.55) * 0.014]}>
          <Modelo k="corsario" />
          {pers.map(([m, a, c, g, s, to], i) => <Uno key={i} mov={m} ciclo={t / s + i * 0.3} p={[a, cubierta(a, c), c]} giro={g} tono={to} />)}
          {li === 402 && (
            <>
              {[0, 1, 2].map((i) => { const f = ((u * 0.55 + i * 2.5) % 7.5) - 3.75; return <Uno key={i} mov="pirataC" ciclo={(u * 0.55) / ANDA + i * 0.3} p={[f, cubierta(1.6, 8), 8.5]} giro={Math.PI / 2} tono={i} />; })}
              <Lingotes p={[2.95, 4.69, 9.2]} n={[4, 5, 3]} e={1.35} giro={0.3} />
              <Lingotes p={[0.6, 4.69, 9.1]} n={[4, 4, 3]} e={1.35} giro={-0.2} />
              <Cofre p={[1.85, 4.69, 10.0]} giro={0.25} abre={1} lleno="plata" e={1.1} />
            </>
          )}
        </group>
        {li === 402 && <Barco k="mediano" p={[-12.5, 0, -3]} giro={0.05} t={t} fase={2} bandera="borgoña" />}
        <Nubes t={t} n={7} altura={38} dist={150} ancho={240} opacidad={0.9} />
      </>
    );
  }
  if (li === 403)
    return (
      <>
        <Playa t={t} orilla={-6} />
        <Barco k="corsario" p={[8, 0, -46]} giro={2.4} t={t} bandera="san jorge" />
        <Lancha p={[-1.9, 0, -5.2]} giro={0.25} ladeo={0.08} /><Lancha p={[3.4, 0, -6]} giro={-0.2} ladeo={-0.06} />
        {[[-1.05, -2.4], [0.25, -3.9], [1.35, -2.9], [-2.1, -5.0], [2.5, -4.6]].map(([a, c], i) => <Uno key={i} mov={i % 2 ? 'pirataC' : 'pirataM'} ciclo={(u * 0.72) / ANDA + i * 0.37} p={[a, 0, c + u * 0.72]} giro={0.04 * (i - 2)} tono={i} />)}
        <Cerros color="#4b6a58" z={-150} />
        <Nubes t={t} n={7} altura={42} dist={150} ancho={240} opacidad={0.85} />
      </>
    );
  if (li === 404)
    return (
      <>
        <Playa t={t} orilla={-7} />
        <Cofre p={[-0.32, 0, 0]} giro={0.22} abre={suave(u, 0.1, 1.2)} lleno="oro" e={1.25} />
        <Malla g={cadena()} m={oro()} p={[-0.3, 0.44, 0.42]} r={[0.35, 0.22, 0]} s={1.15} />
        <Lingotes p={[0.95, 0, 0.1]} n={[4, 4, 2]} giro={-0.4} e={1.35} />
        <Rollos p={[-1.75, 0, -0.55]} giro={0.5} e={1.05} />
        <Modelo k="copas" p={[0.55, 0, 0.92]} e={1.15} />
        {[[0.0, 0.98, 0.13], [-0.36, 1.1, 0.15], [1.25, 0.95, 0.12]].map(([a, c, r], i) => <Malla key={i} m={i === 1 ? plata() : liso('#f2f0ea', 0.18)} g={una(`plato${r}`, () => new THREE.LatheGeometry([[0, 0.012], [r * 0.6, 0.012], [r, 0.04], [r, 0.05], [r * 0.6, 0.024], [0, 0.022]].map(([p, q]) => new THREE.Vector2(p, q)), 40))} p={[a, 0.01, c]} />)}
        <Monedas p={[0.15, 0, 0.62]} r={[0.34, 0.05, 0.24]} n={130} />
        <Lancha p={[3.3, 0, -5.2]} giro={-0.5} ladeo={0.1} />
        <Barco k="corsario" p={[-9, 0, -52]} giro={0.7} t={t} />
        <Nubes t={t} n={6} altura={42} dist={150} ancho={240} opacidad={0.85} />
      </>
    );
  if (li === 405)
    return (
      <>
        <SueloReal radio={120} rep={46} color="#6e5a40" />
        {chozas(li).map(([a, c, g], i) => <group key={i}><Choza position={[a, 0, c]} giro={g} />{[[-1.5, 2.5, 1.7], [-0.4, 3.2, 2.1], [0.8, 2.7, 1.8], [1.7, 2.2, 1.5], [0.1, 1.2, 1.4]].map(([dx, y, e], j) => <Fuego key={j} t={t + i + j * 1.7} position={[a + dx, y, c + 2.7]} escala={e} n={9} luz={i < 3 && j === 1 ? 45 : 0} />)}<Humo p={[a, 3.6, c]} t={t + i} e={4.4} alto={15} o={0.42} color="#2e2624" /></group>)}
        {[0, 1, 2].map((i) => <ConAntorcha key={i} p={[-2.4 + i * 2.1, 0, -4.4 + i * 0.7 + u * 0.7]} giro={0.1 - i * 0.1} ciclo={(u * 0.7) / ANDA + i * 0.4} t={t} tono={i} luz={i === 1 ? 9 : 0} />)}
        <Motas t={t} n={60} caja={[16, 8, 10]} p={[0, 0, -4]} color="#ff9a3c" e={0.12} sube={0.16} />
        <Selva n={20} r0={26} r1={46} hueco={0.3} />
      </>
    );
  if (li === 406)
    return (
      <>
        <Playa t={t} orilla={-13} arena="#c8b48c" />
        <Cruz p={[0, 0, 0]} e={1.15} />
        {[[-3.4, -2.4], [3.1, -3.0], [-1.8, -5], [4.8, 0.2]].map(([a, c], i) => <group key={i}><Malla m={liso('#17120f', 1)} g={una(`quemado${i}`, () => junta(Array.from({ length: 9 }, (_, j) => new THREE.CylinderGeometry(0.06, 0.08, 1 + rnd(j + i) * 1.4, 7).rotateZ((rnd(j * 3 + i) - 0.5) * 2.6).rotateY(j).translate((rnd(j * 5 + i) - 0.5) * 1.5, 0.3 + rnd(j) * 0.3, (rnd(j * 7 + i) - 0.5) * 1.2))))} p={[a, 0, c]} /><Humo p={[a, 0.4, c]} t={t + i} n={8} e={1.1} alto={5} o={0.3} color="#8a8480" /></group>)}
        <Motas t={t} n={22} caja={[8, 4, 6]} color="#ffb060" e={0.07} sube={0.09} />
        <Nubes t={t} n={7} altura={40} dist={150} ancho={240} opacidad={0.85} arriba="#ffe0b8" />
        <pointLight color="#ffc07a" intensity={12} distance={12} position={[2, 2.4, 3]} />
      </>
    );
  return (
    <>
      {/* 407: la plata al fondo del barco, como lastre */}
      <Bodega t={t} luz={20} />
      <Lingotes p={[0, 0, -1.1]} n={[9, 6, 5]} e={1.5} />
      <Lingotes p={[-1.5, 0, 0.5]} n={[5, 4, 3]} giro={0.4} e={1.35} /><Lingotes p={[1.55, 0, 0.3]} n={[5, 5, 3]} giro={-0.3} e={1.35} />
      <Cofre p={[1.6, 0, -2.6]} giro={-0.5} e={1.2} /><Modelo k="barril" p={[-2.0, 0, -2.2]} /><Modelo k="barril" p={[-1.5, 0, -3.1]} />
    </>
  );
};

// ---------- 2: el galeón Santa Ana ----------
const SantaAna: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 411 || li === 414)
    return (
      <>
        <Bodega t={t} luz={18} />
        {li === 411 ? (
          <>
            <Rollos p={[-1.55, 0, -0.75]} giro={0.2} e={1.15} />
            <Cofre p={[0.05, 0, -0.6]} giro={0.05} abre={suave(u, 0.2, 1.6)} lleno="oro" e={1.05} />
            {[['#b4541c', 1.0, -0.35], ['#d8a01c', 0.78, 0.5], ['#6d3418', 1.55, 0.35], ['#8a1f14', 1.6, -0.6]].map(([c, a, z], i) => <Costal key={i} p={[+a, 0, +z]} color={c as string} e={0.95} />)}
            <Monedas p={[-0.35, 0, 0.35]} r={[0.3, 0.05, 0.22]} n={110} />
          </>
        ) : (
          <>
            {[0, 1, 2, 3, 4, 5, 6].flatMap((i) => [0, 1, 2, 3].map((j) => (i + j < 9 && <Modelo key={`${i}${j}`} k="cajon" p={[-2.2 + i * 0.72, j * 0.62 , -2.4 + (rnd(i * 3 + j) - 0.5) * 0.12]} r={[0, (rnd(i + j * 7) - 0.5) * 0.12, 0]} e={1.32} />)))}
            {[-2.0, -1.2, 1.25, 2.05].map((a, i) => <React.Fragment key={i}><Modelo k="barril" p={[a, 0, -1.05]} />{i % 2 === 0 && <Modelo k="barril" p={[a + 0.38, 0.88, -1.1]} />}<Modelo k="barril" p={[a, 0, -0.2 + 0.1 * i]} /></React.Fragment>)}
            <Rollos p={[-0.35, 0, -1.0]} giro={0.1} e={1.1} />
            <Costal p={[0.55, 0, 0.1]} color="#d8a01c" /><Costal p={[-0.6, 0, 0.25]} color="#b4541c" />
          </>
        )}
      </>
    );
  const nubes = <Nubes t={t} n={8} altura={40} dist={160} ancho={260} opacidad={0.9} />;
  if (li === 410)
    return (
      <>
        <Oceano t={t} color="#1b4a5c" />
        <Barco k="galeon" p={[1 - 2 * x, 0, -66 + 12 * x]} giro={0.5} t={t} bandera="borgoña" />
        <Barco k="corsario" p={[-15.5, 0, -24]} giro={2.5} t={t} fase={2} e={0.8} />
        <Barco k="mediano" p={[15, 0, -30]} giro={-2.5} t={t} fase={4} e={0.95} />
        {nubes}
      </>
    );
  if (li === 412)
    return (<><Oceano t={t} color="#13485e" /><Barco k="galeon" p={[-7 + 14 * x, 0, -52]} giro={1.25} t={t} bandera="borgoña" vaiven={1.5} />{nubes}</>);
  if (li === 413)
    return (<><Oceano t={t} color="#13485e" /><Barco k="galeon" p={[0, 0, -20]} giro={1.5} t={t} vaiven={0.7} />{nubes}</>);
  if (li === 415) {
    const tiros = [0.5, 1.5, 2.6, 3.5, 4.6, 5.7, 6.8];
    return (
      <>
        <Oceano t={t} color="#1b4a5c" />
        <Barco k="galeon" p={[5 + 3 * x, 0, -74]} giro={1.3} t={t} bandera="borgoña" vaiven={1.4} />
        <Barco k="corsario" p={[-7 + 5 * x, 0, -42]} giro={1.2} t={t} fase={2} vaiven={1.3} e={0.85} bandera="san jorge" />
        {tiros.map((s, i) => <React.Fragment key={i}><Tiro p={[-9 + 5 * x + (i % 4) * 2.7, 3.4, -44.6 - (i % 4) * 0.6]} f={u - s} e={2.2} d={[0.25, 0.1, -1]} /><Tiro p={[-9 + 5 * x + (i % 3) * 3.2, 3.2, -38.4 - (i % 3)]} f={u - s - 0.35} e={2} d={[0.3, 0.05, 1]} /><Chapuzon p={[-2 + rnd(i) * 11, 0, -62 + rnd(i * 3) * 6]} f={u - s - 0.6} e={0.8} /></React.Fragment>)}
        {nubes}
      </>
    );
  }
  return (
    <>
      <Oceano t={t} color="#3a2c34" />
      <Barco k="galeon" p={[0, 0, -34]} giro={1.1} t={t} vaiven={0.8} />
      {[[-9, 6.5], [-4, 6], [1, 5.6], [5.5, 6], [9.5, 6.6]].map(([a, y], i) => <Fuego key={i} t={t + i * 1.7} position={[a * 0.95, y, -33 - a * 0.42]} escala={3.6} n={8} luz={i % 2 ? 0 : 130} />)}
      {[[-3, 14], [3, 13], [0, 20]].map(([a, y], i) => <Fuego key={i} t={t + i * 2.3} position={[a, y, -33.5]} escala={2.6} n={7} luz={0} />)}
      {[-6, 0, 6].map((a, i) => <Humo key={i} p={[a, 11, -36]} t={t + i} n={16} e={9} alto={34} o={0.55} color="#1d1618" viento={13} />)}
      <Motas t={t} n={70} caja={[30, 26, 10]} p={[0, 4, -30]} color="#ff9a3c" e={0.32} sube={0.12} />
      <Halo p={[0, 7, -32]} e={46} color="#ff7a28" o={0.22} />
      <Barco k="corsario" p={[-26, 0, -78]} giro={-1.6} t={t} e={0.9} />
      <Nubes t={t} n={7} altura={40} dist={160} ancho={260} opacidad={0.8} arriba="#e6a27c" abajo="#6a4550" />
    </>
  );
};

// ---------- 3 y 4: Campeche y Veracruz ----------
const faseTiro = (t: number, i: number, ciclo = 3.4) => ((t + i * 1.13) % ciclo) / ciclo;
const Defensor: React.FC<{ p: P3; giro: number; t: number; i: number }> = ({ p, giro, t, i }) => {
  const f = faseTiro(t, i);
  return (
    <>
      <Uno mov="dispara" ciclo={f} p={p} giro={giro} tono={i} />
      <group position={p} rotation={[0, giro, 0]}><Tiro p={[0.0, 0.92, 1.55]} f={(f - 0.5) * 3.4} e={0.55} d={[0, -0.15, 1]} /></group>
    </>
  );
};
const Asalto: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 421)
    return (
      <>
        <Playa t={t} orilla={-7} arena="#8f8a7c" />
        <LunaLlena p={[-9, 20, -70]} />
        {[[-3.2, -6.0, 0.2], [1.4, -6.6, -0.1], [5.2, -6.2, -0.3]].map(([a, c, g], i) => <Lancha key={i} p={[a, 0, c]} giro={g} ladeo={i % 2 ? 0.07 : -0.06} />)}
        {Array.from({ length: 15 }, (_, i) => { const [a, c] = [(i % 5) * 1.35 - 2.7 + (rnd(i) - 0.5) * 0.7, -1.9 - Math.floor(i / 5) * 1.6 + (rnd(i * 3) - 0.5) * 0.7]; return i % 7 === 2 ? <ConAntorcha key={i} p={[a, 0, c + u * 0.6]} giro={0} ciclo={(u * 0.6) / ANDA + rnd(i)} t={t} tono={i} luz={i === 2 ? 10 : 0} /> : <Uno key={i} mov={i % 5 === 4 ? 'pirataC' : 'pirataM'} ciclo={(u * 0.6) / ANDA + rnd(i)} p={[a, 0, c + u * 0.6]} giro={(rnd(i * 5) - 0.5) * 0.2} tono={i} />; })}
        {[[-16, -62], [6, -70], [22, -58]].map(([a, c], i) => <Barco key={i} k={i % 2 ? 'galeon' : 'mediano'} p={[a, 0, c]} giro={0.6 + i} t={t} fase={i} farol />)}
        <Bruma t={t} n={12} ancho={30} z0={-22} z1={-7} y={0.6} o={0.16} e={9} />
      </>
    );
  if (li === 422)
    return (
      <>
        <Oceano t={t} color="#0a1a2c" />
        <LunaLlena p={[10, 27, -120]} r={5.5} />
        {Array.from({ length: 22 }, (_, i) => { const f = Math.floor(i / 5); return <Barco key={i} k={(['mediano', 'galeon', 'mediano', 'galeon'] as const)[i % 4]} p={[((i % 5) - 2) * (15 + f * 5) + (f % 2) * 8 + (rnd(i) - 0.5) * 3, 0, -34 - f * 24 - rnd(i * 3) * 5]} giro={0.5 + (rnd(i * 5) - 0.5) * 0.7} t={t} fase={i} farol sombra={false} e={0.68} />; })}
        <Bruma t={t} n={14} ancho={90} z0={-90} z1={-24} y={1.5} o={0.14} e={22} />
      </>
    );
  if (li === 423 || li === 424)
    return (
      <>
        <Terreno />
        <CasaPlana p={[0, 0, 0]} w={8} h={4.2} />
        {/* las azoteas miran al mar: la cámara está arriba, detrás de los defensores (423) o en la calle (424) */}
        <CasaPlana p={[-9.4, 0, 0.6]} w={7} h={3.6} color="#d8c090" /><CasaPlana p={[9.6, 0, -0.4]} w={7} h={4.8} color="#cfd2c4" />
        {li === 423 ? (
          <>
            {[[-2.3, -1.15, 0], [-0.2, -1.05, 1], [2.1, -1.2, 2]].map(([a, c, i]) => <Uno key={i} mov="dispara" ciclo={0.04 * Math.sin(t + i) + 0.08} p={[a, 4.2, c]} giro={0.1 * (i - 1)} tono={i} />)}
            <group position={[0, 0.12, 0]} rotation={[0, Math.PI, 0]}><Oceano t={t} orilla={-17} color="#2a5a68" /></group>
            {[[-13, 48], [2, 56], [15, 46], [-26, 66], [28, 68]].map(([a, c], i) => <Barco key={i} k={i % 2 ? 'galeon' : 'mediano'} p={[a, 0, c]} giro={Math.PI + 0.7 - i * 0.3} t={t} fase={i} bandera="negra" />)}
            {Array.from({ length: 12 }, (_, i) => <Uno key={i} mov={i % 3 ? 'pirataA' : 'pirataM'} ciclo={i % 3 ? t / 1.7 + rnd(i) : (u * 0.7) / ANDA + rnd(i)} p={[(i % 6) * 2.1 - 5.2 + rnd(i), 0, 13.5 + Math.floor(i / 6) * 2 - u * 0.5]} giro={Math.PI} tono={i} />)}
          </>
        ) : (
          <>
            {[[-2.6, 0], [-0.5, 1], [1.9, 2], [3.3, 3]].map(([a, i]) => <Defensor key={i} p={[a, 4.5, -0.75]} giro={0.12 * (i - 1.5)} t={t} i={i} />)}
            <Defensor p={[-8.4, 3.6, -0.35]} giro={0.4} t={t} i={5} />
            {Array.from({ length: 9 }, (_, i) => <Uno key={i} mov={i % 4 === 1 ? 'pirataM' : 'pirataA'} ciclo={i % 4 === 1 ? 0.2 : t / 1.6 + rnd(i)} p={[(i % 5) * 1.7 - 3.5 + (rnd(i) - 0.5) * 0.6, 0, 2.2 + Math.floor(i / 5) * 1.7 + rnd(i * 3) * 0.4]} giro={Math.PI + (rnd(i * 7) - 0.5) * 0.5} tono={i} />)}
          </>
        )}
        {li === 424 && <Cerros color="#7c8a80" />}
        <Nubes t={t} n={7} altura={40} dist={150} ancho={240} opacidad={0.85} arriba="#ffe2c0" />
      </>
    );
  if (li === 425)
    return (
      <>
        <Playa t={t} orilla={-9} arena="#a89678" />
        <Uno mov="pirataV" ciclo={t / 5} p={[0, 0, 0]} giro={0.1} tono={3} />
        <ConAntorcha p={[-1.7, 0, -2.4]} giro={0.3} ciclo={0.1} t={t} tono={1} luz={12} /><Uno mov="pirataV" ciclo={t / 5.5 + 0.4} p={[1.6, 0, -2.2]} giro={-0.3} tono={2} />
        <Barco k="corsario" p={[8, 0, -48]} giro={0.8} t={t} bandera="negra" farol />
        <Nubes t={t} n={6} altura={40} dist={150} ancho={240} opacidad={0.7} arriba="#e8b48c" abajo="#6c5064" />
      </>
    );
  if (li === 426)
    return (
      <>
        <Oceano t={t} color="#2a5664" />
        {Array.from({ length: 14 }, (_, i) => <Barco key={i} k={(['mediano', 'galeon'] as const)[i % 2]} p={[((i % 3) - 1) * (10 + i * 1.6) + rnd(i) * 4, 0, -26 - Math.floor(i / 3) * 21 - 7 * x - rnd(i * 3) * 6]} giro={Math.PI - 0.35 + (rnd(i * 5) - 0.5) * 0.4} t={t} fase={i} bandera={i < 6 ? 'negra' : undefined} sombra={i < 5} e={0.9} />)}
        <Nubes t={t} n={8} altura={42} dist={170} ancho={280} opacidad={0.9} arriba="#fff0d8" />
      </>
    );
  if (li === 427)
    return (
      <>
        <Playa t={t} orilla={-3} />
        {[0, 1].map((i) => <Modelo key={i} k="muelle" p={[-0.6, -1.9, -6 - i * 12]} filtro={/section|planks/} />)}
        {[[-1.5, -0.6, 0.2], [-1.0, -1.3, 0.5], [1.35, -0.9, -0.3]].map(([a, c, g], i) => <Modelo key={i} k="cajon" p={[a, 0, c]} r={[0, g, 0]} e={1.4} />)}
        {[[1.75, 0.0], [2.2, -0.8], [1.1, -1.8], [-1.9, -1.6]].map(([a, c], i) => <Modelo key={i} k="barril" p={[a, 0, c]} />)}
        <Malla m={liso('#a8905c', 0.95)} g={una('soga', () => junta(Array.from({ length: 5 }, (_, i) => new THREE.TorusGeometry(0.42 - i * 0.012, 0.045, 8, 32).rotateX(Math.PI / 2).translate(0, 0.045 + i * 0.085, 0))))} p={[-0.9, 0, 0.5]} />
        <Uno mov="rivalV" ciclo={t / 6} p={[0.75, 0, 0.6]} giro={-0.3} tono={0} />
        <Nubes t={t} n={7} altura={40} dist={150} ancho={240} opacidad={0.85} />
      </>
    );
  return <Calle t={t} />; // 420: Campeche dormido
};
const Lorencillo: React.FC<T> = ({ t, u, li, x }) => {
  if (li === 430)
    return (
      <>
        <Oceano t={t} color="#23505e" />
        <Barco k="galeon" p={[-6.5 + 1.5 * x, 0, -46 + 13 * x]} giro={0.3} t={t} bandera="borgoña" />
        <Barco k="mediano" p={[10 - x, 0, -62 + 13 * x]} giro={0.15} t={t} bandera="borgoña" fase={2} />
        <Nubes t={t} n={8} altura={42} dist={160} ancho={260} opacidad={0.9} arriba="#fff0dc" />
      </>
    );
  if (li === 431)
    return (
      <>
        <Bodega t={t} luz={15} />
        {[[-1.2, -0.9, 0.5, 0], [0.1, -1.5, 0.05, 1], [1.3, -0.8, -0.5, 2], [-0.6, -2.6, 0.2, 3], [0.85, -2.7, -0.2, 4]].map(([a, c, g, i]) => <Uno key={i} mov="pirataV" ciclo={t / 5 + i * 0.23} p={[a, 0, c]} giro={g} tono={i} />)}
        <Modelo k="barril" p={[2.0, 0, -1.9]} /><Modelo k="barril" p={[-2.1, 0, -2.2]} />
        <Modelo k="cajon" p={[-2.0, 0, 0.1]} e={1.3} />
      </>
    );
  if (li === 432)
    return (
      <>
        <Playa t={t} orilla={-9} arena="#d2bf98" />
        <Uno mov="galan" ciclo={t / 5.5} p={[0, 0, 0]} giro={0.12} tono={3} e={1.07} />
        <Uno mov="pirataV" ciclo={t / 5} p={[-1.9, 0, -2.4]} giro={0.35} tono={0} /><Uno mov="pirataV" ciclo={t / 5.6 + 0.4} p={[1.9, 0, -2.8]} giro={-0.35} tono={2} />
        <Barco k="corsario" p={[-9, 0, -46]} giro={0.6} t={t} bandera="negra" />
        <Nubes t={t} n={6} altura={40} dist={150} ancho={240} opacidad={0.85} arriba="#ffe6c4" />
      </>
    );
  if (li === 433)
    return (
      <>
        <SueloReal radio={90} rep={36} color="#6d6656" />
        <Fuerte n="wall_thin_gate_01" p={[-3.7, 0, -2.6]} giro={Math.PI / 2} />
        <Muro x0={-18.5} n={1} z={-2.6} /><Muro x0={3.7} n={1} z={-2.6} />
        <Uno mov="duerme" ciclo={t / 4.5} p={[-1.95, 0.0, -1.9]} giro={0.25} tono={1} /><Uno mov="duerme" ciclo={t / 5 + 0.4} p={[1.95, 0.0, -1.9]} giro={-0.3} tono={2} />
        <Linterna p={[-1.35, 0, -0.9]} t={0} luz={9} />
        {[0, 1, 2].map((i) => <ConAntorcha key={i} p={[-0.75 + i * 0.75, 0, 2.3 + (i % 2) * 0.9 - u * 0.5]} giro={Math.PI} ciclo={(u * 0.5) / ANDA + i * 0.4} t={t} tono={i} luz={i ? 0 : 8} />)}
        <LunaLlena p={[7, 22, -70]} />
      </>
    );
  if (li === 434 || li === 441)
    return (
      <>
        <Calle t={t} luces={false} cerradas />
        {[[-3.6, -2, 3.4], [3.7, -7, 3.4], [-3.7, -13, 3.8], [3.6, 0.6, 1.4]].slice(0, li === 441 ? 4 : 2).map(([a, c, y], i) => <group key={i}><Fuego t={t + i * 2} position={[a, y, c]} escala={2.6} n={11} luz={i < 3 ? 45 : 0} /><Humo p={[a * 1.1, y + 1.2, c]} t={t + i} e={3.6} alto={14} o={0.42} color="#2a2220" viento={1.5} /></group>)}
        {Array.from({ length: li === 434 ? 15 : 8 }, (_, i) => {
          const f = Math.floor(i / 4); const a = ((i % 4) - 1.5) * 1.45 + (rnd(i) - 0.5) * 0.5; const c = -4.5 - f * 2.6 + rnd(i * 3) + u * 0.75;
          return i % 4 === 1 ? <ConAntorcha key={i} p={[a, 0.03, c]} giro={0} ciclo={(u * 0.75) / ANDA + rnd(i)} t={t} tono={i} luz={i === 1 ? 10 : 0} /> : <Uno key={i} mov={i % 5 === 2 ? 'pirataC' : 'pirataM'} ciclo={(u * 0.75) / ANDA + rnd(i)} p={[a, 0.03, c]} giro={(rnd(i * 7) - 0.5) * 0.15} tono={i} />;
        })}
        <Motas t={t} n={46} caja={[8, 7, 14]} p={[0, 0, -7]} color="#ff9a3c" e={0.1} sube={0.15} />
      </>
    );
  if (li === 435)
    return (
      <>
        <Oceano t={t} orilla={90} color="#2a6470" />
        <Malla m={arenaMat('#e6d6ae')} sombra={false} g={una('isla', () => new THREE.SphereGeometry(1, 60, 20, 0, TAU, 0, Math.PI / 2).scale(13, 1.3, 6.5))} p={[0, -0.32, -15]} />
        <Malla m={monolito('#c2b18c')} g={una('ruina', () => junta([caja(4, 0.6, 3, 0, 0.3, 0), caja(3, 0.6, 2.2, 0, 0.9, 0), caja(2, 0.6, 1.4, 0, 1.5, 0)]))} p={[6.4, 0.55, -17]} />
        {Array.from({ length: 16 }, (_, i) => <Uno key={i} mov={i % 3 ? 'peonP' : 'sola'} ciclo={t / 6 + rnd(i)} p={[((i % 8) - 3.5) * 1.05 - 0.6 + (rnd(i) - 0.5) * 0.4, 0.86 - Math.floor(i / 8) * 0.0, -14.6 + Math.floor(i / 8) * 1.3]} giro={(rnd(i * 3) - 0.5) * 0.7} tono={i} />)}
        {[[-6.4, -13], [5.1, -12.4], [-2.4, -11.4]].map(([a, c], i) => <Uno key={i} mov="pirataV" ciclo={t / 5 + i * 0.3} p={[a, 0.7, c]} giro={0.2 - i * 0.2} tono={i} />)}
        <Barco k="corsario" p={[-9, 0, -52]} giro={1.1} t={t} bandera="negra" />
        <Lancha p={[4.5, 0.0, -7.6]} giro={2.6} ladeo={0.05} />
        <Nubes t={t} n={8} altura={42} dist={160} ancho={260} opacidad={0.9} />
      </>
    );
  // 436: el duelo; 437: los dos capitanes, enojados
  return (
    <>
      <Playa t={t} orilla={-9} arena="#d8c49a" />
      {li === 436 ? (
        <>
          <Uno mov="dueloA" ciclo={t / 1.75} p={[-0.92, 0, 0]} giro={Math.PI / 2} tono={3} e={1.05} /><Uno mov="dueloB" ciclo={t / 1.75 + 0.5} p={[0.92, 0, 0]} giro={-Math.PI / 2} tono={1} />
          {[0.36, 0.86].map((f, i) => { const s = ((t / 1.75 - f) % 1 + 1) % 1; return s < 0.12 && <Halo key={i} p={[i ? 0.25 : -0.25, 1.25, 0.15]} e={0.6} color="#fff0c0" o={0.95} />; })}
        </>
      ) : (
        <><Uno mov="galan" ciclo={t / 3.4} p={[-0.62, 0, 0]} giro={1.05} tono={3} e={1.07} /><Uno mov="rivalV" ciclo={t / 3 + 0.45} p={[0.66, 0, 0]} giro={-1.05} tono={1} /></>
      )}
      {[[-2.9, -2.6, 0.7], [-1.5, -3.6, 0.3], [0.2, -3.9, 0], [1.7, -3.5, -0.3], [3.0, -2.5, -0.7]].map(([a, c, g], i) => <Uno key={i} mov="pirataV" ciclo={t / 5 + i * 0.27} p={[a, 0, c]} giro={g} tono={i} />)}
      <Barco k="corsario" p={[9, 0, -50]} giro={0.8} t={t} bandera="negra" />
      <Nubes t={t} n={7} altura={40} dist={150} ancho={240} opacidad={0.85} arriba="#ffe2bc" />
    </>
  );
};

// ---------- 5: la muralla de Campeche ----------
const Pueblo: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 24 }, (_, i) => <CasaPlana key={i} p={[((i % 6) - 2.5) * 9.6 + (rnd(i) - 0.5), 0, -14 - Math.floor(i / 6) * 11]} w={7} h={3.6 + rnd(i * 3) * 1.4} color={['#e2d6bc', '#d8b070', '#c9d2c4', '#d9a48a', '#e8e0cc'][i % 5]} />)}
    <Iglesia p={[2, 0, -64]} t={t} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -44]} receiveShadow material={arenaMat('#cdb48a')}><planeGeometry args={[150, 82]} /></mesh>
    {Array.from({ length: 14 }, (_, i) => <ArbolBajo key={i} position={[((i * 5) % 7 - 3) * 9.6 + 4.8, 0, -19 - (i % 4) * 11 - rnd(i) * 3]} semilla={i + 3} escala={0.8 + rnd(i * 3) * 0.4} />)}
    <group position={[0, 0.1, 0]}><Oceano t={t} orilla={-88} color="#2c6a78" /></group>
  </>
);
const Terreno: React.FC = () => <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={arenaMat('#cbb286')}><planeGeometry args={[320, 240]} /></mesh>;
const Muralla: React.FC<T> = ({ t, u, li, x }) => {
  const nubes = <Nubes t={t} n={8} altura={46} dist={170} ancho={280} opacidad={0.9} />;
  if (li === 442 || li === 443) {
    const n = 4 + Math.floor(u * (li === 442 ? 3.2 : 0));
    const cara = (k: number) => { const f = Math.floor(k / 6); return { p: [((k % 6) - 2.5) * 0.98 + (f % 2) * 0.3, 0.3 + f * 0.56, -0.4] as P3 }; };
    return (
      <>
        <Terreno />
        {li === 442 ? (
          <>
            {Array.from({ length: Math.min(n, 26) }, (_, k) => { const nace = (k - 4) / 3.2; const cae = k < 4 ? 1 : suave(u, nace, nace + 0.3); const { p } = cara(k); return <Malla key={k} m={monolito(['#cbbd9c', '#bfae8a', '#d3c6a6'][k % 3])} g={una(`blq${k % 5}`, () => { const g = new THREE.BoxGeometry(0.95, 0.54, 0.9, 5, 4, 4); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * (1 - 0.05 * rnd(i + k)), a.getY(i) * (1 - 0.04 * rnd(i * 3 + k)), a.getZ(i) * (1 - 0.05 * rnd(i * 5 + k))); g.computeVertexNormals(); return g; })} p={[p[0], p[1] + (1 - cae) * 1.1, p[2]]} />; })}
            <Uno mov="carga" ciclo={t / 2} p={[-0.8, 0, 0.9]} giro={2.6} tono={0} /><Uno mov="peonF" ciclo={t / 3} p={[0.85, 0, 0.8]} giro={-2.5} tono={2} />
          </>
        ) : (
          <>
            <Muro x0={-18.6} n={1} z={-3} />
            {Array.from({ length: 40 }, (_, k) => { const [c, f] = [k % 8, Math.floor(k / 8)]; return f < 5 - c * 0.55 && <Malla key={k} m={monolito(k % 2 ? '#cbbd9c' : '#bfae8a')} g={una('blqG', () => caja(1.15, 0.92, 2.4))} p={[-3.3 + c * 1.18 + (f % 2) * 0.3, 0.46 + f * 0.94, -4.2]} />; })}
            <Malla m={madera('#a07a4c')} g={una('andamio', () => { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 6; i++) for (const z of [0, 1.2]) g.push(new THREE.CylinderGeometry(0.06, 0.07, 6.4, 8).translate(i * 1.7, 3.2, z)); for (const y of [1.9, 3.9, 5.7]) { for (const z of [0, 1.2]) g.push(new THREE.CylinderGeometry(0.05, 0.05, 8.9, 8).rotateZ(Math.PI / 2).translate(4.25, y, z)); for (let i = 0; i < 3; i++) g.push(caja(8.8, 0.05, 0.36, 4.25, y + 0.07, 0.2 + i * 0.4)); } return junta(g); })} p={[-4.3, 0, -2.4]} />
            {[[-3.4, 1.98, -1.8, 'peonF'], [-0.6, 1.98, -1.8, 'peonP'], [-2.2, 3.98, -1.8, 'peonF'], [2.5, 1.98, -1.8, 'peonF']].map(([a, y, c, m], i) => <Uno key={i} mov={m as 'peonF'} ciclo={t / 3 + i * 0.3} p={[a as number, y as number, c as number]} giro={Math.PI + (i - 1) * 0.3} tono={i} />)}
            {[0, 1, 2].map((i) => <Uno key={i} mov="carga" ciclo={(u * 0.6) / ANDA + i * 0.3} p={[-3.8 + i * 1.7 + u * 0.6, 0, 1.4 + (i % 2) * 0.9]} giro={Math.PI / 2} tono={i} />)}
            <Malla m={monolito('#c9ba98')} g={una('pila', () => junta(Array.from({ length: 12 }, (_, i) => caja(0.7, 0.45, 0.5, (i % 4) * 0.74, 0.23 + Math.floor(i / 4) * 0.46, rnd(i) * 0.1))))} p={[2.3, 0, 0.2]} />
          </>
        )}
        <Selva n={18} r0={34} r1={60} hueco={0.3} />
        {nubes}
      </>
    );
  }
  const hoy = li === 446;
  return (
    <>
      {hoy ? <SueloReal radio={260} rep={90} color="#9aa06c" /> : <Terreno />}
      {(hoy || li === 444) && <Pasto n={9000} radio={18} alto={0.13} centro={[0, 0, 6]} hueco={hoy ? 2.2 : 0} />}
      {li === 440 || li === 444 ? (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 6.5]} receiveShadow material={arenaMat('#c9b088')}><planeGeometry args={[240, 6]} /></mesh>
          <Muro x0={-52} n={7} />
          <Fuerte n="tower_round" p={[-55, 0, -3]} e={0.85} /><Fuerte n="tower_round" p={[55, 0, -3]} e={0.85} />
          {li === 440 && <><Fuerte n="tower_round" p={[-7.6, 0, 0]} e={[0.6, 0.8, 0.6]} /><Fuerte n="tower_round" p={[7.6, 0, 0]} e={[0.6, 0.8, 0.6]} /></>}
          <Pueblo t={t} />
          {[0, 1, 2].map((i) => <Uno key={i} mov="carga" ciclo={(u * 0.7) / ANDA + i * 0.4} p={[li === 440 ? -4 + i * 1.6 + u * 0.7 : -3 + i * 1.5 + u * 0.7, 0, 5 + i]} giro={Math.PI / 2} tono={i} />)}
        </>
      ) : (
        <>
          {/* puerta entre dos baluartes, con cañones arriba */}
          <Fuerte n="wall_thin_gate_01" p={[-3.7, 0, 0]} giro={Math.PI / 2} />
          <Muro x0={-18.5} n={1} /><Muro x0={3.7} n={2} />
          {!hoy && [-8.6, 8.6].map((a) => <Fuerte key={a} n="tower_round" p={[a, 0, 0]} e={[0.6, 0.8, 0.6]} />)}
          {!hoy && [[-10, 9.75, 2.6, -0.35], [-7.2, 9.75, 2.7, 0.3], [7.2, 9.75, 2.7, -0.3], [10, 9.75, 2.6, 0.35]].map(([a, y, c, g], i) => <React.Fragment key={i}><Modelo k="canon" filtro={/barrel|frame|wheel|pusher/} p={[a, y, c]} r={[0, g, 0]} e={1.35} /></React.Fragment>)}
          {li === 445 && <><Uno mov="carga" ciclo={(u * 0.6) / ANDA} p={[0.2, 0, 6 - u * 0.6]} giro={Math.PI} tono={1} /><Uno mov="peonP" ciclo={t / 6} p={[2.9, 0, 2.2]} giro={-0.4} tono={2} /></>}
          {li === 447 && <Tiro p={[6.4, 10.9, 5]} f={u % 3.6 - 0.8} e={2.2} />}
          <Pueblo t={t} />
          {hoy && <><Malla m={monolito('#cfc4a8')} sombra={false} g={una('andador', () => caja(4.2, 0.06, 40, 0, 0, 18))} />{[[-6.5, 6], [7, 8], [-9, 14], [10, 15]].map(([a, c], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 5 + 2} escala={0.8} />)}<Uno mov="presume" ciclo={t / 5} p={[-1.0, 0.03, 4.6]} giro={0.3} tono={1} /><Uno mov="peonP" ciclo={t / 6} p={[0.9, 0.03, 3.4]} giro={2.7} tono={2} /></>}
        </>
      )}
      <Selva n={16} r0={90} r1={130} hueco={0.5} />
      {nubes}
    </>
  );
};

// ---------- 6: el palo de tinte ----------
const Tinte: React.FC<T> = ({ t, u, li, x }) => {
  const arbol = (p: P3, s: number, e = 1.15) => <ArbolBajo position={p} semilla={s} escala={e} />;
  // 451: el agua se pinta poco a poco; 457: agua clara; 458: se pinta en cuanto la voz dice el color
  if (li === 451 || li === 457 || li === 458) {
    const k = li === 451 ? suave(u, 0.8, 5) : li === 458 ? suave(u, 0, 1.1) : 0;
    return (
      <>
        <SueloReal radio={90} rep={36} color="#8a7a54" />
        <Mesa />
        <Vasija p={[0.05, 0.85, 0]} t={t} k={k} e={1.25} morado={li === 451 ? 0.75 * suave(u, 6, 8) : 0} />
        {li === 457 ? <><Troza p={[-0.55, 0.94, 0.12]} r={[0, 0.5, 0]} l={0.5} d={0.085} palido /><Troza p={[-0.62, 0.94, -0.16]} r={[0, 0.2, 0]} l={0.44} d={0.08} palido /></> : <><Troza p={[-0.58, 0.94, 0.1]} r={[0, 0.5, 0]} /><Troza p={[-0.6, 0.94, -0.16]} r={[0, 0.2, 0]} /><Troza p={[-0.58, 1.1, -0.02]} r={[0, 0.35, 0]} /></>}
        <Modelo k="hacha" p={[0.66, 0.875, 0.1]} r={[Math.PI / 2, 0, 0.5]} e={0.8} />
        {arbol([-5, 0, -6], 4)}{arbol([4.6, 0, -7.5], 9)}
        <Selva n={22} r0={13} r1={34} hueco={0.2} />
        <Motas t={t} n={20} caja={[6, 3, 4]} color="#ffe9b0" e={0.05} />
      </>
    );
  }
  if (li === 452)
    return (
      <>
        <SueloReal radio={90} rep={36} color="#857a66" />
        <Fachada p={[-3.4, 0, -7]} h={5.4} color="#d9cdb4" banda="#5c4634" /><Fachada p={[2.9, 0, -7]} h={6.2} color="#c4a07a" banda="#4c3a30" /><Fachada p={[9.2, 0, -7]} h={5} color="#b9bfb6" banda="#50443c" /><Fachada p={[-9.7, 0, -7]} h={5.8} color="#cbb58e" banda="#503a30" />
        {[-0.9, -3.2].map((z, j) => <group key={j}><Malla m={liso('#8c7850', 0.95)} g={una('cuerdaT', () => new THREE.CylinderGeometry(0.018, 0.018, 9, 8).rotateZ(Math.PI / 2))} p={[0, 2.72 + j * 0.35, z]} />{['#a3121f', '#5a1c6e', '#c23a2a', '#7a1440'].map((c, i) => <Tela key={i} p={[(i - 1.5) * 1.0 + j * 0.5, 2.7 + j * 0.35, z]} t={t} color={c} w={0.9} h={1.9 + (i % 2) * 0.25} />)}{[-4.4, 4.4].map((a) => <Malla key={a} m={madera('#7a5a3a')} g={una('posteT', () => new THREE.CylinderGeometry(0.07, 0.08, 3.2, 10).translate(0, 1.6, 0))} p={[a, 0, z]} />)}</group>)}
        <Uno mov="presume" ciclo={t / 4.5} p={[-0.62, 0, 0.6]} giro={0.2} tono={2} /><Uno mov="rivalV" ciclo={t / 6} p={[0.68, 0, 0.3]} giro={-0.35} tono={3} />
        <Modelo k="barril" p={[1.6, 0, -0.1]} /><Modelo k="barril" p={[-1.7, 0, -0.1]} />
        <Nubes t={t} n={6} altura={40} dist={150} ancho={240} opacidad={0.9} />
      </>
    );
  if (li === 453)
    return (
      <>
        <SueloReal radio={90} rep={36} color="#7d7048" />
        <Pasto n={9000} radio={11} alto={0.2} centro={[0, 0, -1]} hueco={1.2} />
        {arbol([0.95, 0, -0.15], 3, 1.3)}{arbol([-4.4, 0, -4.6], 8)}{arbol([5, 0, -5], 12)}
        <Uno mov="tala" ciclo={t / 1.9} p={[0, 0, 0.35]} giro={1.35} tono={1} /><Uno mov="tala" ciclo={t / 2 + 0.5} p={[-3.6, 0, -4.0]} giro={-0.9} tono={2} />
        {((t / 1.9 - 0.54) % 1 + 1) % 1 < 0.3 && Array.from({ length: 9 }, (_, i) => { const f = (((t / 1.9 - 0.54) % 1 + 1) % 1) * 1.9; return <mesh key={i} position={[0.75 - (0.4 + rnd(i)) * f * 1.6, 0.95 + (1 + rnd(i * 3) * 1.6) * f - 4.9 * f * f, 0.2 + (rnd(i * 5) - 0.2) * f * 2]} rotation={[f * 9 + i, f * 7, 0]} material={liso('#b0402a', 0.9)} castShadow><boxGeometry args={[0.07, 0.015, 0.035]} /></mesh>; })}
        {[[-1.7, 0.09, 0.9, 0.2], [-1.75, 0.09, 1.15, 0.12], [-1.68, 0.26, 1.02, 0.2], [2.3, 0.1, 1.2, -0.4]].map(([a, y, c, g], i) => <Troza key={i} p={[a, y, c]} r={[0, g, 0]} l={1.1} d={0.1} />)}
        <Modelo k="tocon" p={[2.2, 0.12, -1.4]} e={0.7} />
        <Selva n={24} r0={14} r1={36} hueco={0.2} />
      </>
    );
  if (li === 454)
    return (
      <>
        <SueloReal radio={120} rep={46} color="#5c5a3c" y={-0.35} />
        <Oceano t={t * 0.4} orilla={40} color="#3a4a3a" />
        {Array.from({ length: 26 }, (_, i) => { const s = i % 2 ? 1 : -1; const [a, c] = [s * (3.4 + rnd(i) * 9), 1 - i * 1.5]; return <group key={i} position={[a, 0, c]}><Malla m={madera('#6b5a44')} g={una(`raiz${i % 4}`, () => junta(Array.from({ length: 9 }, (_, j) => { const n = (j / 9) * TAU + i; const r = 0.7 + rnd(j + i) * 0.6; return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.5 + rnd(j) * 0.5, 0), V(Math.cos(n) * r * 0.6, 1.1, Math.sin(n) * r * 0.6), V(Math.cos(n) * r, -0.3, Math.sin(n) * r)]), 12, 0.04, 6); })))} /><ArbolBajo position={[0, 1.2, 0]} semilla={i} escala={0.75 + rnd(i * 3) * 0.4} /></group>; })}
        <Lancha p={[0.2, 0.06, -3.4 + 0.25 * u]} giro={0.15}><Uno mov="pirataV" ciclo={t / 5} p={[0, 0.3, 0.4]} tono={1} /><Uno mov="galan" ciclo={t / 6} p={[0, 0.3, -1.0]} giro={0.3} tono={2} /></Lancha>
        <Bruma t={t} n={16} ancho={18} z0={-20} z1={-3} y={0.5} o={0.2} color="#d4dcc0" e={7} />
        {Array.from({ length: 34 }, (_, i) => <mesh key={i} position={[Math.sin(t * (1.3 + rnd(i)) + i) * (1 + rnd(i * 3)), 1.2 + Math.sin(t * 2.1 + i * 3) * 0.5 + rnd(i * 5) * 0.8, 1.2 + Math.cos(t * 1.7 + i * 2) * 1.2]}><sphereGeometry args={[0.006, 6, 5]} /><meshBasicMaterial color="#1a1a16" /></mesh>)}
      </>
    );
  if (li === 455 || li === 456)
    return (
      <>
        <mesh position={[0, 1.6, -2.2]} receiveShadow material={cal('#d8d2c2')}><planeGeometry args={[12, 8]} /></mesh>
        <Terreno />
        <Mesa w={2.4} />
        <Modelo k="microscopio" p={[li === 455 ? 0 : 0.52, 0.85, 0]} r={[0, li === 455 ? 0.75 + 0.35 * x : 0.6, 0]} e={li === 455 ? 1.75 : 1.4} />
        {li === 455 ? (
          <>
            {/* lo que se ve en el lente: células teñidas */}
            <mesh position={[0, 2.12, -0.55]} scale={suave(u, 0.6, 1.5)}><circleGeometry args={[0.62, 64]} /><meshBasicMaterial map={celulas()} toneMapped={false} /></mesh>
            <mesh position={[0, 2.12, -0.56]} scale={suave(u, 0.6, 1.5)}><ringGeometry args={[0.6, 0.68, 64]} /><meshStandardMaterial color="#b08a40" metalness={0.8} roughness={0.35} /></mesh>
            <Vasija p={[-0.72, 0.85, 0.05]} t={t} k={1} e={0.6} morado={1} /><Troza p={[0.72, 0.94, 0.08]} r={[0, -0.4, 0]} l={0.4} d={0.075} />
          </>
        ) : (
          <>
            {[['#a3121f', 0], ['#5a1c6e', 0.085], ['#c23a2a', 0.17]].map(([c, y], i) => <Malla key={i} m={seda(c as string)} g={una('doblada', () => { const g = new THREE.BoxGeometry(0.56, 0.08, 0.42, 14, 3, 10); const a = g.attributes.position; for (let j = 0; j < a.count; j++) a.setY(j, a.getY(j) + 0.012 * Math.sin(a.getX(j) * 16) * Math.cos(a.getZ(j) * 12)); g.computeVertexNormals(); return g; })} p={[-0.62, 0.9 + +y, 0]} r={[0, 0.2, 0]} />)}
            <Troza p={[0, 0.94, 0.2]} r={[0, 0.25, 0]} /><Troza p={[-0.02, 0.94, -0.05]} r={[0, 0.1, 0]} /><Troza p={[0, 1.1, 0.08]} r={[0, 0.2, 0]} />
            <Tela p={[-1.0, 3.0, -1.7]} t={t} color="#a3121f" w={1.5} h={1.7} /><Tela p={[0.9, 3.0, -1.7]} t={t} color="#5a1c6e" w={1.5} h={1.7} />
          </>
        )}
        <pointLight color="#ffd9a0" intensity={7} distance={8} position={[1.6, 2.6, 2]} />
      </>
    );
  // 450: el árbol
  return (
    <>
      <SueloReal radio={120} rep={46} color="#8a7c50" />
      <Pasto n={12000} radio={14} alto={0.2} centro={[0, 0, -2]} hueco={0.8} />
      {arbol([0.8, 0, -3.6], 5, 1.25)}
      <pointLight color="#ffd070" intensity={16} distance={9} position={[1.6, 2.2, 1.4]} />
      {[[0.75, 0.1, 0.2, 0.3], [0.8, 0.1, 0.5, 0.2], [0.76, 0.28, 0.36, 0.3]].map(([a, y, c, g], i) => <Troza key={i} p={[a, y, c]} r={[0, g, 0]} l={0.95} d={0.1} />)}
      <Modelo k="tocon" p={[-1.6, 0.12, 0.4]} e={0.6} />
      <Uno mov="pirataV" ciclo={t / 5} p={[-0.75, 0, 0.2]} giro={2.7} tono={1} />
      <Selva n={26} r0={15} r1={40} hueco={0.3} />
      <Motas t={t} n={26} caja={[7, 4, 5]} color="#ffe28a" e={0.07} />
      <Nubes t={t} n={6} altura={40} dist={150} ancho={240} opacidad={0.85} />
    </>
  );
};
const celulas = () =>
  tex('celulas', 512, 512, (g) => {
    g.fillStyle = '#f6e4ee';
    g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
      const [x, y] = [i * 62 + (j % 2) * 31 + (rnd(i + j * 9) - 0.5) * 16, j * 58 + (rnd(i * 3 + j) - 0.5) * 16];
      g.fillStyle = `rgba(214,130,178,${0.3 + rnd(i * j + 1) * 0.25})`;
      g.strokeStyle = 'rgba(150,60,120,.6)';
      g.lineWidth = 3;
      g.beginPath();
      for (let k = 0; k <= 7; k++) { const a = (k / 7) * TAU; const r = 31 + rnd(i * 7 + j * 3 + (k % 7)) * 6; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      g.fill();
      g.stroke();
      g.fillStyle = '#45207a';
      g.beginPath();
      g.ellipse(x + 3, y - 2, 11 + rnd(i + j) * 4, 10, rnd(i) * 3, 0, TAU);
      g.fill();
    }
  });

export const Piratas: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const ok = useCarga(hayPiedra, traePiedra);
  if (!ok) return null;
  const u = t - t0;
  const q = { t, u, li, x: k01(u / Math.max(0.5, t1 - t0)) };
  if (li < 410) return <Huatulco {...q} />;
  if (li < 420) return <SantaAna {...q} />;
  if (li < 430) return <Asalto {...q} />;
  if (li < 440 || li === 441) return <Lorencillo {...q} />;
  if (li < 450) return <Muralla {...q} />;
  return <Tinte {...q} />;
};
