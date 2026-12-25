import React, { useMemo } from 'react';
import * as THREE from 'three';
import { staticFile } from 'remotion';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ArbolSombra } from './Antiguos';
import { ArmaMaya, DiscoPlumas, EscudoMaya, EstandarteMaya, LanzaMaya } from './EquipoMaya';
import { Movimiento, Persona, Tropa } from './Gente';
import { Montana } from './HuertaReal';
import { Tronco, useCarga } from './ModelosReales';
import { rnd, suave } from './Naturaleza';
import { tapado } from './MundoTomas';
import { MASCARA, MascaraJade, bloque } from './Palenque';
import { Lluvia, Nubes, Pasto, SueloReal, relieveTex, sueloTex } from './Realismo';
import { Fuego, Humo, Jicaras, Penacho } from './Tributo';

// "El mundo de los mayas": la cancha de pelota, las avispas del Popol Vuh, los dientes con jade, el azul maya,
// los números y el cielo. Medidas en metros; las tomas 120 a 122 (sonrisa) van muy ampliadas.
type P3 = [number, number, number];
export const k01 = (x: number) => Math.min(1, Math.max(0, x));
const TAU = Math.PI * 2;

let piedraTex: THREE.Texture | null = null;
let cortezaTex: THREE.Texture | null = null;
export const hayPiedra = () => !!piedraTex;
export const traePiedra = async () => {
  const t = await new THREE.TextureLoader().loadAsync(staticFile('relieves/piedra.jpg'));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const c = await new THREE.TextureLoader().loadAsync(staticFile('modelos/corteza.jpg'));
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.colorSpace = THREE.SRGBColorSpace;
  c.repeat.set(1, 2);
  cortezaTex = c;
  piedraTex = t;
};
const mats: Record<string, THREE.MeshStandardMaterial> = {};
export const piedraMat = (color = '#f0eadc') => (mats[color] ??= new THREE.MeshStandardMaterial({ map: piedraTex, vertexColors: true, color, roughness: 1, envMapIntensity: 0.2 }));
export const liso = (color: string, roughness = 0.8, metalness = 0) => (mats[`${color}|${roughness}|${metalness}`] ??= new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.5, side: THREE.DoubleSide }));
const hechas: Record<string, THREE.BufferGeometry> = {};
export const una = (k: string, f: () => THREE.BufferGeometry) => (hechas[k] ??= f());
export const B = (w: number, h: number, d: number, x: number, y: number, z: number, talud = 0, tono = 1) => bloque(w, h, d, x, y, z, talud, tono, 2.6);
const lienzo = (w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pinta(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const texs: Record<string, THREE.Texture> = {};
export const tex = (k: string, w: number, h: number, p: (g: CanvasRenderingContext2D) => void) => (texs[k] ??= lienzo(w, h, p));
const roca = (relieve: boolean) => {
  const t = tex(relieve ? 'rocaB' : 'roca', 512, 512, (g) => {
    g.fillStyle = relieve ? '#999' : '#cdc1a6';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const o = rnd(i * 5.3) < 0.55;
      const grande = i < 500;
      const [x, y, R] = [rnd(i * 3.1) * 512, rnd(i * 7.7) * 512, grande ? 14 + rnd(i * 2.2) * 46 : 0.6 + rnd(i * 2.2) ** 4 * 7];
      const a = (grande ? 0.07 : 0.32) * rnd(i * 9.1);
      g.fillStyle = relieve ? `rgba(${o ? '0,0,0' : '255,255,255'},${a})` : `rgba(${o ? '92,78,54' : '250,240,214'},${a})`;
      for (const dx of [0, x < 60 ? 512 : -512]) {
        g.beginPath();
        g.ellipse(x + dx, y, R, R * (0.5 + rnd(i) * 0.6), rnd(i * 4) * 3, 0, TAU);
        g.fill();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (relieve) t.colorSpace = THREE.NoColorSpace;
  return t;
};
/** Piedra labrada de una sola pieza: estelas, altares, la cabeza de la serpiente y el aro */
export const monolito = (color = '#ffffff') => (mats[`mono${color}`] ??= new THREE.MeshStandardMaterial({ map: roca(false), bumpMap: roca(true), bumpScale: 1.6, color, roughness: 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide }));
export const madera = (color = '#c98f5c') => (mats[`mad${color}`] ??= new THREE.MeshStandardMaterial({ map: cortezaTex, color, roughness: 0.95, envMapIntensity: 0.2 }));
export const brillo = () =>
  tex('brillo', 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.18, 'rgba(255,255,255,.55)');
    r.addColorStop(0.5, 'rgba(255,255,255,.12)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
export const en = (p: P3, giro: number, escala = 1, tono = 0): Persona => ({ m: new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, giro, 0)), new THREE.Vector3().setScalar(escala)), tono });

/** El tronco del modelo termina en corte recto: va enterrado para que nunca flote */
export const ArbolBajo: React.FC<{ position: P3; semilla: number; escala?: number }> = ({ position: [x, y, z], semilla, escala = 1 }) => <ArbolSombra position={[x, y - 0.75 * escala, z]} semilla={semilla} escala={escala} />;
export const Selva: React.FC<{ n?: number; r0?: number; r1?: number; hueco?: number; centro?: P3 }> = ({ n = 34, r0 = 52, r1 = 78, hueco = 0, centro = [0, 0, 0] }) => (
  <group position={centro}>
    {Array.from({ length: n }, (_, i) => {
      const a = (i / n) * TAU + rnd(i) * 0.12;
      if (hueco && Math.abs(((a - Math.PI / 2 + Math.PI) % TAU) - Math.PI) < hueco) return null; // deja libre el lado de la cámara (+z)
      const d = r0 + rnd(i * 3) * (r1 - r0);
      return <ArbolBajo key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d]} semilla={i * 2.7 + 1} escala={1.3 + rnd(i * 5) * 0.8} />;
    })}
  </group>
);

// ---------- la cancha ----------
const cancha = () => {
  const g: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    g.push(B(9, 8, 96, s * 19.5, 0, 0, 0.3));
    g.push(B(9.4, 0.5, 96.4, s * 19.5, 8, 0, 0, 0.95));
    g.push(B(2.2, 1.15, 96, s * 14, 0, 0, 0.5, 0.95)); // banqueta de la pared
    g.push(B(2.5, 0.18, 96.2, s * 14, 1.15, 0, 0, 1.05));
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) g.push(B(0.12, 0.42 + rnd(i * 7 + j) * 0.18, 0.5, s * 12.86, 0.28, -44 + i * 11 + (j - 2) * 0.95, 0, 0.82 + rnd(i + j * 3) * 0.3)); // relieves
    // templo chico en cada extremo
    const z = s * 64;
    for (let i = 0; i < 4; i++) g.push(B(26 - i * 2.4, 1.1, 11 - i * 1.4, 0, i * 1.1, z, 0.5));
    for (let i = 0; i < 12; i++) g.push(B(7, 4.4 / 12, 5 - i * 0.36, 0, (4.4 * i) / 12, z - s * (5.4 - (i * 0.36) / 2 + 0.5), 0, i % 2 ? 1.05 : 0.86));
    for (const x of [-7, -2.4, 2.4, 7]) g.push(B(2.2, 3, 0.9, x, 4.4, z - s * 2.4));
    g.push(B(17, 3, 3, 0, 4.4, z + s * 0.6, 0, 0.2));
    g.push(B(17.4, 1.5, 6, 0, 7.4, z - s * 0.2, 0.4));
  }
  return mergeGeometries(g)!;
};
const aro = () => {
  const g = new THREE.TorusGeometry(0.6, 0.24, 36, 220);
  const p = g.attributes.position;
  // dos serpientes emplumadas enroscadas: el relieve gira alrededor del aro
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(y, x);
    const c = new THREE.Vector3(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0);
    const v = new THREE.Vector3(x, y, z).sub(c);
    const b = Math.atan2(z, Math.hypot(x, y) - 0.6);
    v.multiplyScalar(1 + 0.13 * Math.sin(a * 5 + b * 2) + 0.05 * Math.max(0, Math.sin(a * 40 + b * 5)) - 0.05 * Math.max(0, Math.cos(a * 5 + b * 2)) ** 8);
    p.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z * 0.85);
  }
  g.computeVertexNormals();
  return g;
};
const Pelota: React.FC<{ p: P3; r?: number; giro?: number }> = ({ p, r = 0.11, giro = 0 }) => (
  <mesh geometry={una('pelota', () => {
    const g = new THREE.SphereGeometry(1, 64, 48);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(q, i);
      const tira = Math.abs(Math.sin(v.x * 9 + v.y * 4)) * 0.5 + Math.abs(Math.sin(v.z * 8 - v.y * 6 + v.x * 3)) * 0.5; // tiras de hule enrolladas
      v.multiplyScalar(0.965 + 0.045 * Math.sqrt(tira));
      q.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  })} material={liso('#1d120c', 0.55)} position={p} scale={r} rotation={[giro, giro * 0.3, 0]} castShadow receiveShadow />
);
const T_JUEGO = 2.4; // segundos entre dos golpes del mismo equipo
const Juego: React.FC<{ t: number; li: number; x: number }> = ({ t, li, x }) => {
  const c = t / T_JUEGO;
  const f = c - Math.floor(c);
  const va = f >= 0.5; // de A (z+) a B (z-)
  const u = va ? (f - 0.5) * 2 : f * 2;
  const y = 0.86 + 4 * 1.76 * u * (1 - u);
  const z = (va ? 1 - 2 * u : 2 * u - 1) * 4.3;
  const listo = 0.05 + 0.05 * Math.sin(t * 2.3);
  const porAro = li === 104;
  const w = k01((x - 0.12) / 0.6);
  return (
    <group>
      <SueloReal radio={240} rep={70} color="#cfc7a6" />
      <mesh geometry={una('piso', () => bloque(25.6, 0.2, 128, 0, -0.17, 0, 0, 1, 3.4))} material={piedraMat('#d9cba8')} receiveShadow />
      <mesh geometry={una('cancha', cancha)} material={piedraMat()} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 14.3, 6.2, 0]}>
          <mesh geometry={una('aro', aro)} material={monolito('#d8c8a6')} castShadow receiveShadow />
          <mesh position={[s * 0.8, 0, 0]} material={monolito('#d8c8a6')} castShadow>
            <boxGeometry args={[0.6, 0.5, 0.32]} />
          </mesh>
        </group>
      ))}
      {!porAro && (
        <>
          <Tropa mov="pelota" lod={0} ciclo={c} gente={[en([0, 0, 4.75], Math.PI, 1, 0)]} />
          <Tropa mov="pelota" lod={0} ciclo={c + 0.5} gente={[en([0, 0, -4.75], 0, 1, 2)]} />
          <Tropa mov="pelota" lod={1} ciclo={listo} gente={[en([3.4, 0, 6.8], Math.PI + 0.3, 1, 1), en([-3.2, 0, 7.4], Math.PI - 0.3, 0.97, 3), en([-3.6, 0, -6.6], 0.3, 1.02, 1), en([3.3, 0, -7.6], -0.3, 0.98, 0)]} />
          {li !== 101 && <Pelota p={[0, y, z]} giro={t * 7} />}
        </>
      )}
      {porAro && <Pelota p={[-14.3 + 0.5 * (1 - w) ** 2, 6.2 + 1.1 * (0.25 - (w - 0.5) ** 2) - 0.27, 5.2 - 10.4 * w]} giro={-t * 6} r={0.13} />}
      {li === 101 && <Pelota p={[1.1, 0.11 + Math.abs(Math.sin(t * 3.1)) * 0.7 * Math.exp(-((t * 0.35) % 1.4)), 6.4]} giro={t * 2} />}
      {/* público sobre los muros */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Tropa mov="guardia" lod={2} ciclo={t * 0.3 + s * 0.2} gente={Array.from({ length: 16 }, (_, i) => en([s * (15.9 + rnd(i * 3 + s) * 0.7), 8.5, -30 + i * 4 + rnd(i) * 1.4], -s * (Math.PI / 2) + (rnd(i * 7) - 0.5) * 0.5, 0.95 + rnd(i * 5) * 0.1, i))} sombra />
          {[-24, -8, 8, 24].map((z2, i) => (i % 2 ? <DiscoPlumas key={z2} t={t} position={[s * 15.8, 8.5, z2]} giro={-s * 1.2} v={i === 1 ? 0 : 2} /> : <EstandarteMaya key={z2} t={t} position={[s * 15.8, 8.5, z2]} giro={-s * 1.2} v={i ? 1 : 0} />))}
        </group>
      ))}
      <Selva n={30} r0={84} r1={115} />
      <Nubes t={t} n={7} altura={42} dist={150} ancho={260} opacidad={0.85} />
    </group>
  );
};

// ---------- el hule ----------
const Hule: React.FC<{ t: number; x: number }> = ({ t, x }) => {
  const guia = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => new THREE.Vector3(Math.cos(i * 0.62 + 2.6) * 0.44, 0.05 + i * 0.13, Math.sin(i * 0.62 + 2.6) * 0.44))), 160, 0.013, 7), []);
  const flor = useMemo(() => new THREE.LatheGeometry([[0.006, 0], [0.008, 0.05], [0.02, 0.075], [0.055, 0.088], [0.062, 0.084]].map(([a, b]) => new THREE.Vector2(a, b)), 20), []);
  const hoja = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.09, 0.03, 0.09, 0.09, 0, 0.17);
    s.bezierCurveTo(-0.09, 0.09, -0.09, 0.03, 0, 0);
    return new THREE.ShapeGeometry(s, 10);
  }, []);
  return (
    <group>
      <SueloReal radio={160} rep={50} color="#a9b08a" />
      <Pasto n={9000} radio={9} alto={0.22} hueco={0.7} />
      <Tronco alto={6} arriba={0.3} abajo={0.42} />
      {/* cortes en la corteza: sale la leche blanca y baja a la jícara */}
      {[1.62, 1.44, 1.26].map((y, i) => (
        <group key={y}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.075, y + 0.03, 0.395 + i * 0.004]} rotation={[0, s * 0.19, s * 0.42]} material={liso('#f4efe2', 0.25)}>
              <boxGeometry args={[0.17, 0.016, 0.02]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 1.24, 0.412]} material={liso('#f6f2e6', 0.2)}>
        <capsuleGeometry args={[0.009, 0.8, 4, 10]} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const f = (t * 0.7 + i / 3) % 1;
        return (
          <mesh key={i} position={[0, 0.86 - f * f * 0.22, 0.44]} scale={[1, 1.4, 1]} material={liso('#f8f4ea', 0.15)}>
            <sphereGeometry args={[0.014, 14, 10]} />
          </mesh>
        );
      })}
      <group position={[0, 0.52, 0.5]}>
        <mesh material={liso('#7a4a24', 0.6)} castShadow receiveShadow>
          <sphereGeometry args={[0.14, 32, 18, 0, TAU, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        <mesh position={[0, -0.05 + 0.03 * x, 0]} rotation={[-Math.PI / 2, 0, 0]} material={liso('#f6f2e6', 0.18)}>
          <circleGeometry args={[0.129, 32]} />
        </mesh>
        <mesh position={[0, -0.33, 0]} material={monolito('#b5a88c')} castShadow receiveShadow>
          <cylinderGeometry args={[0.13, 0.17, 0.4, 36]} />
        </mesh>
      </group>
      <mesh geometry={guia} material={liso('#54702c', 0.9)} castShadow />
      {Array.from({ length: 24 }, (_, i) => {
        const j = i * 1.02 + 0.8;
        const a = j * 0.62 + 2.6;
        const p: P3 = [Math.cos(a) * 0.46, 0.05 + j * 0.13, Math.sin(a) * 0.46];
        return (
          <group key={i} position={p} rotation={[0, Math.PI / 2 - a, 0]}>
            {i % 3 === 1 ? (
              <mesh geometry={flor} material={liso('#fbf8f0', 0.5)} rotation={[1.25, 0, rnd(i) - 0.5]} castShadow />
            ) : (
              <mesh geometry={hoja} material={liso(i % 2 ? '#4d7a30' : '#5f8c3a', 0.7)} rotation={[-0.6 + rnd(i) * 0.4, 0, Math.PI + (rnd(i * 3) - 0.5) * 1.4]} scale={1.1} castShadow />
            )}
          </group>
        );
      })}
      <mesh position={[0.62, 0.1, 0.75]} material={monolito('#b5a88c')} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.36, 40]} />
      </mesh>
      <Pelota p={[0.62, 0.41, 0.75]} r={0.135} giro={t * 0.4} />
      {Array.from({ length: 14 }, (_, i) => (
        <ArbolBajo key={i} position={[(rnd(i) - 0.5) * 34, 0, -7 - rnd(i * 3) * 18]} semilla={i * 1.9} escala={1 + rnd(i * 7) * 0.5} />
      ))}
    </group>
  );
};

// ---------- la fortaleza de las avispas ----------
const FZ = -14;
const alt = (x: number, z: number) => 8 * (1 - suave((Math.hypot(x, z - FZ) - 14) / 26, 0, 1)) + 0.15 * Math.sin(x * 0.7) * Math.cos(z * 0.6);
const cerro = () => {
  const g = new THREE.PlaneGeometry(220, 220, 180, 180).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, alt(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
};
const avispa = () => {
  const pinta = (g: THREE.BufferGeometry, f: (z: number) => string) => {
    const n = g.toNonIndexed();
    const p = n.attributes.position;
    const c: number[] = [];
    for (let i = 0; i < p.count; i++) new THREE.Color(f(p.getZ(i))).toArray(c, i * 3);
    n.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    n.deleteAttribute('uv');
    return n;
  };
  const raya = (z: number) => (z < -0.92 ? '#160c04' : Math.sin(z * 17) > -0.1 ? '#f2a818' : '#1a0f06');
  const ala = (s: number) => {
    const h = new THREE.Shape();
    h.moveTo(0, 0);
    h.bezierCurveTo(0.3, 0.16, 0.95, 0.2, 1.0, 0.02);
    h.bezierCurveTo(0.9, -0.14, 0.3, -0.08, 0, 0);
    return new THREE.ShapeGeometry(h, 8).rotateX(-Math.PI / 2).rotateY(s > 0 ? 0.35 : Math.PI - 0.35).rotateZ(s * 0.35).translate(s * 0.08, 0.14, 0.05);
  };
  const cuerpo = mergeGeometries([
    pinta(new THREE.SphereGeometry(1, 22, 16).scale(0.17, 0.17, 0.36).translate(0, -0.03, -0.62), raya),
    pinta(new THREE.SphereGeometry(1, 14, 10).scale(0.05, 0.05, 0.12).translate(0, 0.02, -0.26), () => '#1a0f06'),
    pinta(new THREE.SphereGeometry(1, 18, 12).scale(0.15, 0.15, 0.2), () => '#24160a'),
    pinta(new THREE.SphereGeometry(1, 16, 12).scale(0.13, 0.12, 0.1).translate(0, -0.01, 0.26), (z) => (z > 0.3 ? '#e09a18' : '#1a0f06')),
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => pinta(new THREE.CylinderGeometry(0.012, 0.008, 0.34, 5).rotateZ(s * 0.6).translate(s * 0.17, -0.2, -0.1 + i * 0.1), () => '#c07a14'))),
    ...[-1, 1].map((s) => pinta(new THREE.CylinderGeometry(0.01, 0.006, 0.24, 5).rotateX(1.1).rotateY(s * 0.35).translate(s * 0.07, 0.08, 0.42), () => '#1a0f06')),
  ])!;
  return [cuerpo, mergeGeometries([ala(1), ala(-1)])!];
};
let avispaGeos: THREE.BufferGeometry[] | null = null;
/** Enjambre: `donde(i)` da el punto y la escala; miran hacia donde avanzan */
const Enjambre: React.FC<{ t: number; n: number; donde: (i: number, t: number) => [THREE.Vector3, number] }> = ({ t, n, donde }) => {
  const [a, b] = useMemo(() => {
    avispaGeos ??= avispa();
    const m1 = new THREE.InstancedMesh(avispaGeos[0], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, envMapIntensity: 0.7 }), n);
    const m2 = new THREE.InstancedMesh(avispaGeos[1], new THREE.MeshStandardMaterial({ color: '#fff0cc', transparent: true, opacity: 0.45, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }), n);
    m1.frustumCulled = m2.frustumCulled = false;
    m1.castShadow = true;
    return [m1, m2];
  }, [n]);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const [p, e] = donde(i, t);
    const [q] = donde(i, t + 0.06);
    o.position.copy(p);
    o.scale.setScalar(Math.max(1e-4, e));
    o.lookAt(q);
    o.updateMatrix();
    a.setMatrixAt(i, o.matrix);
    o.scale.y *= 0.5 + 0.9 * Math.abs(Math.sin(t * 71 + i)); // aleteo
    o.updateMatrix();
    b.setMatrixAt(i, o.matrix);
  }
  a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
  return (
    <>
      <primitive object={a} />
      <primitive object={b} />
    </>
  );
};
const calabaza = () => {
  const g = new THREE.LatheGeometry([[0, 0], [0.12, 0.004], [0.24, 0.05], [0.31, 0.15], [0.3, 0.27], [0.22, 0.37], [0.13, 0.43], [0.1, 0.47], [0.105, 0.52]].map(([a, b]) => new THREE.Vector2(a, b)), 48);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.025 * Math.cos(a * 9) * Math.min(1, p.getY(i) * 6);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
};
const Calabaza: React.FC<{ t: number; p: P3; abre: number; i: number }> = ({ t, p, abre, i }) => {
  const tiembla = (1 - abre) * 0.012;
  return (
    <group position={p}>
      <mesh position={[0, -0.75, 0]} material={madera('#a87848')} castShadow>
        <cylinderGeometry args={[0.11, 0.14, 1.5, 12]} />
      </mesh>
      <mesh position={[0, 0.0, 0]} material={madera('#c08c58')} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.32, 0.07, 40]} />
      </mesh>
      <group position={[Math.sin(t * 47 + i) * tiembla, 0.035, Math.cos(t * 53 + i * 2) * tiembla]}>
        <mesh geometry={una('calabaza', calabaza)} material={liso('#c98a34', 0.42)} castShadow receiveShadow />
        <mesh position={[0, 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} material={liso('#140a04', 1)}>
          <circleGeometry args={[0.1, 24]} />
        </mesh>
        {[0.4, 0.425, 0.45].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={liso('#8a2a1c', 0.9)}>
            <torusGeometry args={[0.152 - (y - 0.4) * 0.8, 0.012, 8, 32]} />
          </mesh>
        ))}
        {/* la tapa salta */}
        <group position={[abre * 0.42, 0.53 + 0.6 * abre * (1 - abre) * 2.4 - abre * 0.46, abre * 0.2]} rotation={[abre * 2.2, 0, -abre * 1.9]}>
          <mesh material={liso('#b87a2a', 0.45)} castShadow>
            <sphereGeometry args={[0.115, 28, 12, 0, TAU, 0, Math.PI / 2]} />
          </mesh>
          <mesh position={[0.01, 0.14, 0]} rotation={[0, 0, -0.25]} material={liso('#5a4a20', 0.9)} castShadow>
            <cylinderGeometry args={[0.014, 0.026, 0.12, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
/** Guerrero de madera: cabeza tallada, tocado, escudo y lanza de verdad */
const Muneco: React.FC<{ t: number; p: P3; giro: number; i: number }> = ({ t, p, giro, i }) => {
  const m = madera(i % 2 ? '#d09a66' : '#b9804e');
  return (
    <group position={p} rotation={[0, giro, 0]}>
      <mesh position={[0, 0.75, 0]} material={m} castShadow receiveShadow>
        <cylinderGeometry args={[0.23, 0.17, 1.1, 14]} />
      </mesh>
      {[0.42, 0.68, 0.94].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={liso(y > 0.6 ? '#9a2c1e' : '#d8c9a2', 0.95)} castShadow>
          <torusGeometry args={[0.2 + (y - 0.4) * 0.06, 0.028, 8, 28]} />
        </mesh>
      ))}
      <mesh position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]} material={m} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.84, 10]} />
      </mesh>
      <mesh position={[0, 1.36, 0]} material={m} castShadow>
        <cylinderGeometry args={[0.07, 0.08, 0.16, 12]} />
      </mesh>
      <group position={[0, 1.58, 0]}>
        <mesh scale={[0.15, 0.19, 0.16]} material={m} castShadow receiveShadow>
          <sphereGeometry args={[1, 26, 20]} />
        </mesh>
        <mesh position={[0, -0.01, 0.165]} rotation={[-0.25, 0, 0]} material={m} castShadow>
          <coneGeometry args={[0.035, 0.12, 4]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.058, 0.035, 0.143]} scale={[0.03, 0.017, 0.012]} material={liso('#160c06', 0.9)}>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        ))}
        <mesh position={[0, -0.09, 0.137]} material={liso('#200f08', 0.9)}>
          <boxGeometry args={[0.085, 0.017, 0.02]} />
        </mesh>
        {Array.from({ length: 11 }, (_, j) => {
          const a = (j - 5) * 0.24;
          return (
            <mesh key={j} position={[Math.sin(a) * 0.28, 0.1 + Math.cos(a) * 0.28, -0.03]} rotation={[-0.12, 0, -a + Math.sin(t * 1.4 + j) * 0.02]} scale={[0.035, 0.2 + 0.03 * Math.cos(a), 0.008]} material={liso(j % 3 === 1 ? '#b8371f' : '#1f7a4c', 0.6)} castShadow>
              <sphereGeometry args={[1, 10, 12]} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.105, 0]} rotation={[Math.PI / 2, 0, 0]} material={liso('#d8b04a', 0.5)} castShadow>
          <torusGeometry args={[0.142, 0.027, 10, 30]} />
        </mesh>
      </group>
      <EscudoMaya position={[0.34, 1.02, 0.2]} v={(i % 3) as 0 | 1 | 2} escala={0.95} />
      <LanzaMaya position={[-0.43, 0.1, 0.05]} rotation={[0.02, 0, 0.03]} />
    </group>
  );
};
const PUESTOS = [-0.98, -0.34, 0.34, 0.98].map((a): P3 => [Math.sin(a) * 14.1, 1.45, FZ + Math.cos(a) * 14.1]);
const Fuerte: React.FC<{ t: number; u: number; li: number }> = ({ t, u, li }) => {
  const troncos = useMemo(() => {
    const n = 118;
    const g = mergeGeometries([new THREE.CylinderGeometry(0.16, 0.19, 3, 16).toNonIndexed().translate(0, 1.5, 0), new THREE.ConeGeometry(0.16, 0.42, 16).toNonIndexed().translate(0, 3.21, 0)])!;
    const m = new THREE.InstancedMesh(g, madera(), n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = -2.05 + (4.1 * i) / (n - 1);
      const x = Math.sin(a) * 13;
      const z = FZ + Math.cos(a) * 13;
      o.position.set(x, alt(x, z) - 0.2, z);
      o.rotation.set((rnd(i) - 0.5) * 0.06, i, (rnd(i * 3) - 0.5) * 0.06);
      o.scale.set(1, 0.72 + rnd(i * 5) * 0.09, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color().setHSL(0.08, 0.32, 0.62 + rnd(i * 7) * 0.3));
    }
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, []);
  const suelo = useMemo(() => new THREE.MeshStandardMaterial({ map: sueloTex(46), bumpMap: relieveTex(46), bumpScale: 0.6, roughness: 0.97, color: '#b9b384' }), []);
  const zacate = useMemo(() => {
    // matas de pasto y piedras sobre la ladera
    const b = new THREE.BufferGeometry();
    const v: number[] = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const [x, z] = [Math.cos(a) * 0.05 * (i % 3), Math.sin(a) * 0.05 * (i % 3)];
      const [dx, dz] = [Math.cos(a) * (0.1 + 0.02 * i), Math.sin(a) * (0.1 + 0.02 * i)];
      v.push(x - dz * 0.12, 0, z + dx * 0.12, x + dz * 0.12, 0, z - dx * 0.12, x + dx, 0.34 + 0.05 * (i % 4), z + dz);
    }
    b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.InstancedMesh(b, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), 7000);
    const p = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), monolito('#b9b2a0'), 90);
    const o = new THREE.Object3D();
    for (let i = 0; i < 7000; i++) {
      const [x, z] = [(rnd(i * 1.7) - 0.5) * 44, -8 + rnd(i * 2.9) * 48];
      o.position.set(x, alt(x, z) - 0.02, z);
      o.rotation.set(0, i, 0);
      o.scale.setScalar(Math.hypot(x, z - FZ) < 13.6 ? 0 : 0.6 + rnd(i * 4.1) * 0.9);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color().setHSL(0.2 + rnd(i * 5) * 0.08, 0.45, 0.07 + rnd(i * 7) * 0.1));
    }
    for (let i = 0; i < 90; i++) {
      const [x, z] = [(rnd(i * 11.3) - 0.5) * 46, 2 + rnd(i * 13.7) * 36];
      o.position.set(x, alt(x, z), z);
      o.rotation.set(i, i * 2, 0);
      o.scale.set(0.12 + rnd(i * 3) * 0.3, 0.1 + rnd(i * 5) * 0.16, 0.14 + rnd(i * 7) * 0.26);
      o.updateMatrix();
      p.setMatrixAt(i, o.matrix);
    }
    m.receiveShadow = p.receiveShadow = p.castShadow = true;
    m.frustumCulled = p.frustumCulled = false;
    return [m, p];
  }, []);
  const abre = li >= 114 ? suave(u, 0.5, 1.1) : 0;
  const huyen = li === 115;
  const marchan = li === 111 || li === 112 || li === 113 || li === 114 || li === 110;
  const filas = li === 112 ? 9 : 5;
  const zona = (i: number): P3 => {
    const f = Math.floor(i / 7);
    const x = ((i % 7) - 3) * 2.15 + (rnd(i * 3) - 0.5) * 0.9;
    const v = huyen ? 2.3 * u : 1.15 * u;
    const z = huyen ? 5 + f * 2.3 + rnd(i * 5) * 1.2 + v : (li === 112 ? 13 : 16) + f * 2.4 + rnd(i * 5) * 0.8 - v;
    return [x * (huyen ? 1 + 0.03 * u : 1), alt(x, z), z];
  };
  const todos = marchan || huyen ? Array.from({ length: filas * 7 }, (_, i) => i) : [];
  const mov: Movimiento = huyen ? 'huye' : 'marcha';
  const rapidez = huyen ? 1.5 : 0.8;
  return (
    <group>
      <mesh geometry={una('cerro', cerro)} material={suelo} receiveShadow />
      <primitive object={troncos} />
      <primitive object={zacate[0]} />
      <primitive object={zacate[1]} />
      {[1.9, 0.75].map((y) => (
        <mesh key={y} position={[0, 8 + y, FZ]} rotation={[Math.PI / 2, 0, -Math.PI * 0.15]} material={liso('#a98a55', 1)} castShadow>
          <torusGeometry args={[13.2, 0.045, 8, 120, Math.PI * 1.3]} />
        </mesh>
      ))}
      {PUESTOS.map((p, i) => (
        <Calabaza key={i} i={i} t={t} p={[p[0], alt(p[0], p[2]) + p[1], p[2]]} abre={abre} />
      ))}
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i - 5) * 0.185 + 0.03;
        return <Muneco key={i} t={t} i={i} giro={a} p={[Math.sin(a) * 12.1, 9.35, FZ + Math.cos(a) * 12.1]} />;
      })}
      {[-0.75, 0.75].map((a) => (
        <EstandarteMaya key={a} t={t} position={[Math.sin(a) * 11.6, 8.2, FZ + Math.cos(a) * 11.6]} giro={a} v={a > 0 ? 1 : 0} escala={1.15} />
      ))}
      <group position={[0, 8, FZ - 3]}>
        <mesh geometry={una('templo fuerte', () => mergeGeometries([0, 1, 2, 3].map((i) => B(9 - i * 1.7, 1.3, 8 - i * 1.5, 0, i * 1.3, 0, 0.35)).concat([B(3, 2.1, 2.4, 0, 5.2, 0), B(3.3, 0.5, 2.7, 0, 7.3, 0, 0.4)]))!)} material={piedraMat()} castShadow receiveShadow />
      </group>
      {[0, 1, 2, 3].map((k) => (
        <Tropa key={k} mov={mov} lod={1} ciclo={t * rapidez + k / 4} gente={todos.filter((i) => i % 4 === k).map((i) => en(zona(i), huyen ? (rnd(i) - 0.5) * 0.7 : Math.PI + (rnd(i) - 0.5) * 0.12, 0.96 + rnd(i * 9) * 0.08, i % 4))} />
      ))}
      {li === 110 && <Enjambre t={t} n={5} donde={(i, T) => { const a = T * (1.7 + i * 0.3) + i * 1.9; const q = PUESTOS[2]; return [new THREE.Vector3(q[0] + Math.cos(a) * (0.42 + 0.05 * i), 8 + q[1] + 0.35 + 0.16 * Math.sin(a * 1.7 + i), q[2] + Math.sin(a) * 0.42), 0.055]; }} />}
      {li === 114 && (
        <Enjambre
          t={u}
          n={900}
          donde={(i, T) => {
            const q = PUESTOS[i % 4];
            const nace = 0.65 + rnd(i * 1.3) * 4.5;
            const e = Math.max(0, T - nace);
            const a = rnd(i * 3.7) * TAU + e * (1.6 + rnd(i) * 1.5);
            const r = 0.03 + 0.55 * e + 0.12 * e * e * rnd(i * 7);
            return [new THREE.Vector3(q[0] + Math.cos(a) * r, 8 + q[1] + 0.5 + 1.0 * e - 0.1 * e * e + 0.12 * Math.sin(T * 9 + i), q[2] + Math.sin(a) * r + 0.35 * e * e), T > nace ? 0.06 + 0.02 * rnd(i * 5) : 0];
          }}
        />
      )}
      {huyen && (
        <Enjambre
          t={t}
          n={1100}
          donde={(i, T) => {
            const p = zona(i % (filas * 7));
            const a = T * (3 + rnd(i) * 3) + i * 2.4;
            const r = 0.32 + rnd(i * 3) * 1.5;
            return [new THREE.Vector3(p[0] + Math.cos(a) * r, p[1] + 1.55 + (rnd(i * 5) - 0.35) * 1.9 + 0.15 * Math.sin(T * 7 + i), p[2] + Math.sin(a * 1.1) * r), 0.055 + rnd(i * 11) * 0.025];
          }}
        />
      )}
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * TAU + rnd(i) * 0.2;
        const d = 40 + rnd(i * 3) * 22;
        const [x, z] = [Math.cos(a) * d, FZ + Math.sin(a) * d];
        return Math.abs(x) < 17 && z > 0 ? null : <ArbolBajo key={i} position={[x, alt(x, z), z]} semilla={i * 1.7} escala={1.3 + rnd(i * 5) * 0.8} />;
      })}
      <Nubes t={t} n={8} altura={38} dist={130} ancho={240} opacidad={0.85} />
    </group>
  );
};

// ---------- la sonrisa de jade (muy ampliada) ----------
const abierta = (x: number, y: number, m = 0) => y < 0.135 + 0.17 * x * x + m && y > -0.3 + 0.52 * x * x - m;
const boca = () => {
  const g = new THREE.PlaneGeometry(4.4, 3.4, 440, 340);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const fuera = new Uint8Array(p.count);
  const piel = new THREE.Color('#9a6038');
  const labio = new THREE.Color('#8a3f33');
  const c = new THREE.Color();
  // los puntos junto a la orilla se pegan a ella, para que el labio quede liso
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)];
    const [a, b] = [0.135 + 0.17 * x * x, -0.3 + 0.52 * x * x];
    if (a - b < 0.006) continue;
    if (Math.abs(y - a) <= 0.0051) p.setY(i, a);
    else if (Math.abs(y - b) <= 0.0051) p.setY(i, b);
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const yu = 0.135 + 0.17 * x * x;
    const yl = -0.3 + 0.52 * x * x;
    const ancho = Math.sqrt(k01(1 - (x / 1.1) ** 2));
    const arriba = y > (yu + yl) / 2;
    const d = arriba ? y - yu : yl - y; // distancia a la orilla de la boca
    const G = (arriba ? 0.2 - 0.05 * Math.exp(-((x / 0.13) ** 2)) : 0.27) * (0.25 + 0.75 * ancho);
    const enLabio = k01(1 - Math.abs(d / G - 0.45) / 0.6) * suave(1.13 - Math.abs(x), 0, 0.12);
    let z = 0.5 - 0.17 * x * x - 0.05 * y * y;
    z += (arriba ? 0.13 : 0.17) * Math.sqrt(k01(1 - (d / G - 0.45) ** 2 / 0.36)) * suave(1.13 - Math.abs(x), 0, 0.3);
    z -= 0.16 * Math.exp(-((d / 0.05) ** 2)) * (d < 0.1 ? 1 : 0);
    z += 0.06 * Math.exp(-(((Math.abs(x) - 1.32) / 0.16) ** 2) - ((y - 0.25) / 0.6) ** 2); // cachete que sube al sonreír
    z -= 0.09 * Math.exp(-(((Math.abs(x) - 1.12 - 0.12 * (y - 0.1)) / 0.045) ** 2) - ((y - 0.12) / 0.4) ** 2);
    if (arriba) z -= 0.05 * Math.exp(-((x / 0.1) ** 2)) * suave(d, G, G + 0.2);
    z += 0.24 * Math.exp(-((x / 0.42) ** 2) - ((y - 1.32) / 0.32) ** 2); // base de la nariz
    z += 0.2 * Math.exp(-((x / 0.5) ** 2) - ((y + 1.22) / 0.34) ** 2); // mentón
    z += 0.006 * Math.sin(x * 95 + Math.sin(y * 30)) * enLabio; // surcos del labio
    z += 0.0016 * (rnd(i * 1.7) - 0.5) * (1 - enLabio);
    p.setZ(i, z);
    fuera[i] = abierta(x, y, -1e-4) ? 1 : 0;
    c.copy(piel).lerp(labio, suave(enLabio, 0.05, 0.45)).multiplyScalar(0.93 + 0.1 * rnd(Math.floor(x * 26) * 7 + Math.floor(y * 26)) * 0.6);
    if (d > 0 && d < 0.06) c.multiplyScalar(0.55 + 7.5 * d);
    c.toArray(col, i * 3);
  }
  const ix = g.index!.array;
  const bien: number[] = [];
  for (let i = 0; i < ix.length; i += 3) if (!fuera[ix[i]] || !fuera[ix[i + 1]] || !fuera[ix[i + 2]]) bien.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex(bien);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
const diente = () => {
  // superelipsoide aplanado: cara casi plana, orillas redondas, más angosto junto a la encía
  const g = new THREE.SphereGeometry(1, 40, 32);
  const p = g.attributes.position;
  const s = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [s(p.getX(i), 0.45), s(p.getY(i), 0.5), s(p.getZ(i), 0.55)];
    p.setXYZ(i, x * (1 - 0.16 * suave(y, 0, 1)), y, z * (1 - 0.12 * x * x) + 0.05 * Math.cos(x * 4.4) * (1 - y) * 0.4);
  }
  g.computeVertexNormals();
  return g;
};
const esmalte = () => (mats.esmalte ??= new THREE.MeshPhysicalMaterial({ color: '#e9dfc6', roughness: 0.26, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.6 }));
const jade = () => (mats.jade ??= new THREE.MeshPhysicalMaterial({ color: '#16814f', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1, emissive: '#05301c', emissiveIntensity: 0.5 }));
const Dientes: React.FC<{ jades?: (i: number) => number; hueco?: number }> = ({ jades = () => 1, hueco = 0 }) => {
  const g = una('diente', diente);
  const d = (x: number) => 0.33 - 0.36 * x * x;
  const sup = [[0.118, 0.115, 0.2], [0.335, 0.1, 0.178], [0.53, 0.1, 0.19], [0.715, 0.09, 0.165], [0.87, 0.075, 0.145]];
  return (
    <group>
      <mesh position={[0, 0, -0.42]}>
        <planeGeometry args={[2.6, 1.6]} />
        <meshBasicMaterial color="#160605" />
      </mesh>
      <mesh position={[0, 0.27, 0.02]} scale={[1.05, 0.2, 0.26]} material={liso('#a84a46', 0.35)}>
        <sphereGeometry args={[1, 40, 20]} />
      </mesh>
      {sup.flatMap(([x, w, h], i) =>
        [-1, 1].map((s) => (
          <group key={`${i}${s}`} position={[s * x, 0.15 - h * 0.72 + 0.12 * x * x, d(x)]} rotation={[-0.06, s * x * 0.62, 0]}>
            <mesh geometry={g} material={esmalte()} scale={[w, h, 0.085]} castShadow receiveShadow />
            {i < 3 && (
              <group position={[0, -h * 0.14, 0.084]} rotation={[Math.PI / 2, 0, 0]}>
                {(hueco > 0 && s > 0 && i === 0 ? hueco : 1) > 0.02 && (
                  <mesh material={liso('#3a2a18', 1)}>
                    <cylinderGeometry args={[0.044, 0.044, 0.012, 32]} />
                  </mesh>
                )}
                {jades(i * 2 + (s > 0 ? 1 : 0)) > 0.99 && (
                  <mesh position={[0, 0.009, 0]} material={jade()} castShadow>
                    <cylinderGeometry args={[0.034, 0.04, 0.018, 32]} />
                  </mesh>
                )}
              </group>
            )}
          </group>
        )),
      )}
      {[0, 1, 2, 3, 4].flatMap((i) =>
        [-1, 1].map((s) => {
          const x = 0.082 + i * 0.165;
          return <mesh key={`b${i}${s}`} geometry={g} material={esmalte()} position={[s * x, -0.33 + 0.2 * x * x, d(x) - 0.09]} rotation={[0.1, s * x * 0.62, Math.PI]} scale={[0.078, 0.13, 0.07]} castShadow receiveShadow />;
        }),
      )}
    </group>
  );
};
const Sonrisa: React.FC<{ t: number; li: number; x: number }> = ({ t, li, x }) => {
  // la 123 es la pregunta del acertijo: solo huecos, para no enseñar de qué color era la piedra
  const vacio = li === 123;
  const gira = li === 121 || vacio;
  const pone = li === 122 ? suave(x, 0.15, 0.55) : 1;
  const [cx, cy] = [0.118, 0.15 - 0.2 * 0.72 - 0.028];
  return (
    <group>
      <mesh geometry={una('boca', boca)} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.52} clearcoat={0.12} clearcoatRoughness={0.5} envMapIntensity={0.45} side={THREE.DoubleSide} />
      </mesh>
      <Dientes jades={(i) => (vacio ? 0 : gira ? (i === 1 ? 0 : 1) : i === 1 ? pone : 1)} hueco={gira ? suave(x, 0.2, 0.75) : 0} />
      {gira && (
        <group position={[cx, cy, 0.43]} rotation={[0, 0.06, 0]}>
          {/* taladro: varita que gira con un cordel, con polvo de cuarzo en la punta */}
          <group rotation={[0, 0, t * 26]}>
            <mesh position={[0, 0, 0.62]} rotation={[Math.PI / 2, 0, 0]} material={liso('#7a4c26', 0.7)} castShadow>
              <cylinderGeometry args={[0.034, 0.026, 1.2, 8]} />
            </mesh>
            <mesh position={[0.03, 0, 0.62]} material={liso('#d8c9a2', 0.8)}>
              <boxGeometry args={[0.012, 0.014, 1.18]} />
            </mesh>
            <mesh position={[0, 0, 0.03]} rotation={[-Math.PI / 2, 0, 0]} material={liso('#2a3a34', 0.3)} castShadow>
              <coneGeometry args={[0.026, 0.06, 12]} />
            </mesh>
          </group>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, 0, 0.5 + i * 0.022]} material={liso('#c9b48a', 0.95)}>
              <torusGeometry args={[0.042, 0.009, 8, 24]} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.55, s * 0.02, 0.53]} rotation={[0, 0, Math.PI / 2 + s * 0.03]} material={liso('#c9b48a', 0.95)}>
              <cylinderGeometry args={[0.009, 0.009, 1.05, 8]} />
            </mesh>
          ))}
          {Array.from({ length: 26 }, (_, i) => {
            const f = (t * 1.5 + rnd(i)) % 1;
            const a = rnd(i * 3) * TAU;
            return (
              <mesh key={i} position={[Math.cos(a) * f * 0.16, Math.sin(a) * f * 0.12 - f * f * 0.16, 0.02 + f * 0.07]} material={liso('#f4ecd8', 0.9)}>
                <sphereGeometry args={[0.005 * (1 - f * 0.6), 6, 5]} />
              </mesh>
            );
          })}
        </group>
      )}
      {li === 122 && pone < 0.995 && (
        <mesh position={[cx + (1 - pone) * 0.5, cy + (1 - pone) * 0.18, 0.425 + (1 - pone) * 0.75]} rotation={[Math.PI / 2 + (1 - pone) * 1.6, 0, (1 - pone) * 2.5]} material={jade()} castShadow>
          <cylinderGeometry args={[0.036, 0.04, 0.022, 32]} />
        </mesh>
      )}
      <pointLight position={[1.4 * Math.sin(t * 0.9), 0.7, 2.6]} intensity={3.4} color="#fff0d8" distance={8} />
    </group>
  );
};

// ---------- el azul maya ----------
const AZUL = '#2f8fb0';
const mural = () =>
  tex('mural', 2048, 1024, (g) => {
    g.fillStyle = AZUL;
    g.fillRect(0, 0, 2048, 1024);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${rnd(i) > 0.5 ? '190,230,235' : '10,60,90'},${rnd(i * 2) * 0.09})`;
      g.beginPath();
      g.ellipse(rnd(i * 3) * 2048, rnd(i * 5) * 1024, 20 + rnd(i * 7) * 90, 10 + rnd(i * 9) * 50, rnd(i) * 3, 0, TAU);
      g.fill();
    }
    const [rojo, crema, negro, ocre] = ['#a23a22', '#ead9b0', '#1c1410', '#cf9a3a'];
    for (const y of [0, 930]) {
      g.fillStyle = rojo;
      g.fillRect(0, y, 2048, 94);
      g.fillStyle = crema;
      for (let x = 0; x < 2048; x += 64) {
        g.beginPath(); // greca escalonada
        g.moveTo(x, y + 80);
        for (let s = 0; s < 4; s++) {
          g.lineTo(x + s * 14, y + 80 - s * 17);
          g.lineTo(x + (s + 1) * 14, y + 80 - s * 17);
        }
        g.lineTo(x + 56, y + 80);
        g.fill();
      }
    }
    // procesión: cuerpos de perfil con tocado de plumas y abanico
    for (let i = 0; i < 7; i++) {
      const x = 150 + i * 290;
      const y = 860;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      const trazo = (c: string, w: number, ps: number[][]) => {
        for (const [col, an] of [[negro, w + 9], [c, w]] as [string, number][]) {
          g.strokeStyle = col;
          g.lineWidth = an;
          g.beginPath();
          ps.forEach(([a, b], j) => (j ? g.lineTo(x + a, y - b) : g.moveTo(x + a, y - b)));
          g.stroke();
        }
      };
      for (let j = 0; j < 9; j++) {
        const a = -1.9 + j * 0.24;
        trazo(j % 2 ? '#1f7a55' : ocre, 17, [[-6 + Math.sin(a) * 40, 500 + Math.cos(a) * 34], [-20 + Math.sin(a) * 165, 500 + Math.cos(a) * 150]]);
      }
      const piel = i % 2 ? '#8a4a2a' : '#a55f36';
      trazo(piel, 34, [[-20, 210], [-46, 105], [-40, 10], [0, 8]]);
      trazo(piel, 34, [[8, 210], [44, 110], [30, 10], [70, 8]]);
      trazo(piel, 74, [[-6, 235], [-2, 380]]);
      trazo(i % 2 ? crema : rojo, 86, [[-8, 200], [-6, 250]]);
      trazo(piel, 26, [[4, 375], [60, 320], [104, 392]]);
      trazo(piel, 26, [[-10, 375], [-54, 300], [-6, 262]]);
      trazo(piel, 62, [[4, 448], [10, 470]]);
      trazo(piel, 16, [[36, 456], [48, 446]]);
      trazo(rojo, 22, [[-28, 500], [40, 498]]);
      trazo('#2f9a6a', 20, [[-34, 392], [32, 392]]);
      g.fillStyle = negro;
      g.beginPath();
      g.ellipse(x + 26, y - 470, 7, 4, 0, 0, TAU);
      g.fill();
      trazo(ocre, 9, [[104, 300], [104, 560]]);
      for (let j = 0; j < 7; j++) trazo(j % 2 ? rojo : crema, 13, [[104, 555], [104 + Math.sin(-1.2 + j * 0.4) * 62, 560 + Math.cos(-1.2 + j * 0.4) * 62]]);
    }
    // desgaste de los siglos: solo faltan pedacitos
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(214,200,170,${0.3 + rnd(i * 4) * 0.6})`;
      g.beginPath();
      g.ellipse(rnd(i * 13) * 2048, rnd(i * 17) * 1024, 2 + rnd(i * 19) ** 3 * 26, 2 + rnd(i * 23) ** 3 * 16, rnd(i) * 3, 0, TAU);
      g.fill();
    }
  });
const vasija = (perfil: number[][]) => new THREE.LatheGeometry(perfil.map(([a, b]) => new THREE.Vector2(a, b)), 56);
export const Vasija: React.FC<{ p: P3; e?: number; v?: number; azul?: boolean }> = ({ p, e = 1, v = 0, azul = true }) => (
  <group position={p} scale={e} rotation={[0, v * 2.1, 0]}>
    <mesh geometry={una(`vasija${v}`, () => vasija(v === 0 ? [[0, 0], [0.16, 0.0], [0.2, 0.03], [0.28, 0.2], [0.27, 0.36], [0.17, 0.48], [0.14, 0.54], [0.19, 0.6], [0.175, 0.6], [0.125, 0.54], [0.15, 0.46]] : v === 1 ? [[0, 0], [0.14, 0], [0.145, 0.02], [0.15, 0.5], [0.16, 0.52], [0.14, 0.52], [0.135, 0.06], [0, 0.05]] : [[0, 0.02], [0.13, 0.03], [0.27, 0.12], [0.33, 0.22], [0.315, 0.22], [0.25, 0.14], [0.12, 0.06], [0, 0.05]]))} material={liso(azul ? AZUL : '#a5532c', 0.55)} castShadow receiveShadow />
    {v < 2 &&
      [0.12, 0.34].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={liso(i ? '#ead9b0' : '#a23a22', 0.7)}>
          <torusGeometry args={[v ? 0.149 : 0.275 - i * 0.004 - (i ? 0 : 0.035), 0.012, 10, 56]} />
        </mesh>
      ))}
  </group>
);
const Muro: React.FC<{ t: number; llueve: boolean }> = ({ t, llueve }) => (
  <group>
    <SueloReal radio={160} rep={50} color="#b9b08a" />
    <mesh position={[0, 1.95, -0.1]} receiveShadow>
      <planeGeometry args={[7.2, 3.6]} />
      <meshStandardMaterial map={mural()} roughness={llueve ? 0.35 : 0.85} envMapIntensity={0.4} />
    </mesh>
    <mesh geometry={una('marco', () => mergeGeometries([B(9, 0.35, 1.6, 0, 0, -0.4), B(0.9, 4.2, 0.8, -4.05, 0, -0.25), B(0.9, 4.2, 0.8, 4.05, 0, -0.25), B(9.4, 0.7, 1.2, 0, 3.75, -0.3, 0.15), B(9.4, 4.6, 0.6, 0, 0, -0.45), B(10.4, 0.18, 4.4, 0, 0, 1.6)])!)} material={piedraMat()} castShadow receiveShadow />
    <Vasija p={[-1.75, 0.18, 1.05]} e={1.35} />
    <Vasija p={[-1.05, 0.18, 1.45]} e={1.2} v={1} />
    <Vasija p={[1.65, 0.18, 1.1]} e={1.3} v={2} />
    {!llueve && <Tropa mov="escriba" lod={0} ciclo={t / 3.2} gente={[en([0.55, 0.18, 0.62], 0.25, 1, 1)]} />}
    {llueve && <Lluvia t={t} fuerza={1} centro={new THREE.Vector3(0, 0, 2.5)} radio={7} alto={7} />}
    {[-1, 1].map((s) => [0, 1, 2].map((i) => <ArbolBajo key={`${s}${i}`} position={[s * (7.5 + i * 3.2), 0, -3 - i * 2.4]} semilla={i * 3 + s + 5} escala={1.1 + i * 0.2} />))}
  </group>
);
const anil = () => {
  // arbusto de añil: ramas con hojitas pareadas
  const g: THREE.BufferGeometry[] = [];
  const hoja = new THREE.SphereGeometry(1, 7, 5).scale(0.013, 0.003, 0.022).toNonIndexed();
  for (let r = 0; r < 34; r++) {
    const a = r * 2.4;
    const inc = 0.15 + rnd(r) * 0.75;
    const L = 0.55 + rnd(r * 3) * 0.35;
    for (let i = 3; i < 15; i++) {
      const u = i / 15;
      const c = new THREE.Vector3(Math.sin(inc) * u * L, Math.cos(inc) * u * L - 0.12 * u * u, 0);
      for (const s of [-1, 1]) g.push(hoja.clone().rotateY(s * 0.4).translate(0, 0, s * 0.026).rotateZ(-inc * u).translate(c.x, c.y, 0).rotateY(a));
    }
    g.push(new THREE.CylinderGeometry(0.002, 0.005, L, 5).toNonIndexed().translate(0, L / 2, 0).rotateZ(-inc * 0.92).rotateY(a));
  }
  return mergeGeometries(g)!;
};
const mesaBaja = () => mergeGeometries([B(3.4, 0.16, 1.7, 0, 0.62, 0), B(0.5, 0.62, 1.2, -1.2, 0, 0), B(0.5, 0.62, 1.2, 1.2, 0, 0)])!;
const discoJade = () => new THREE.CylinderGeometry(0.034, 0.04, 0.02, 32);
const trozoJade = () => new THREE.DodecahedronGeometry(1, 0);
/** Artesano de cerca con sus piedras: jade en bruto, discos ya pulidos (125) y el cemento en su jícara (126) */
const TallerJade: React.FC<{ t: number; li: number }> = ({ t, li }) => (
  <group>
    <SueloReal radio={160} rep={50} color="#a9a684" />
    <Pasto n={7000} radio={9} alto={0.2} hueco={2.4} />
    <mesh geometry={una('mesaBaja', mesaBaja)} material={piedraMat('#d8d0bf')} castShadow receiveShadow />
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={`t${i}`} geometry={una('trozoJade', trozoJade)} material={liso('#2f7d57', 0.55)} position={[-0.78 + (i % 3) * 0.17 + rnd(i) * 0.05, 0.82 + (i > 6 ? 0.08 : 0), -0.1 + Math.floor((i % 7) / 3) * 0.19]} rotation={[i * 1.3, i * 2.1, i]} scale={[0.075 + rnd(i * 3) * 0.03, 0.045 + rnd(i * 5) * 0.03, 0.06]} castShadow receiveShadow />
    ))}
    {Array.from({ length: li === 125 ? 15 : 6 }, (_, i) => (
      <mesh key={`d${i}`} geometry={una('discoJade', discoJade)} material={jade()} position={[-0.22 + (i % 5) * 0.13, 0.79, 0.34 + Math.floor(i / 5) * 0.13]} castShadow receiveShadow />
    ))}
    {li === 126 && (
      <>
        <Vasija p={[0.3, 0.78, 0.1]} e={0.72} v={2} azul={false} />
        <mesh position={[0.3, 0.905, 0.1]} scale={[1, 0.3, 1]} castShadow>
          <sphereGeometry args={[0.185, 32, 12, 0, TAU, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#b98a45" roughness={0.35} clearcoat={0.5} />
        </mesh>
        <group position={[0.36, 1.0, 0.12]} rotation={[0.15, 0, 0.75]}>
          <mesh position={[0, 0.12, 0]} material={liso('#77716a', 0.85)} castShadow>
            <capsuleGeometry args={[0.032, 0.22, 6, 14]} />
          </mesh>
        </group>
        <group position={[0.92, 0.78, 0.2]}>
          <mesh geometry={una('anil', anil)} material={liso('#5b8a4a', 0.75)} castShadow />
          <mesh material={liso('#9a5a34', 0.9)} castShadow>
            <cylinderGeometry args={[0.13, 0.1, 0.16, 24]} />
          </mesh>
        </group>
      </>
    )}
    <Tropa mov="escriba" lod={0} ciclo={t / 3.2} gente={[en([0.15, 0.62, -1.0], 0.05, 1.05, 1)]} />
    <mesh position={[0.15, 0.47, -1.05]} material={piedraMat('#c9c0ac')} castShadow receiveShadow geometry={una('banco', () => B(1.3, 0.6, 0.9, 0, -0.45, 0))} />
    <Selva n={30} r0={20} r1={38} />
    {Array.from({ length: 9 }, (_, i) => (
      <ArbolBajo key={i} position={[(i - 4) * 5 + rnd(i) * 2, 0, -10 - rnd(i * 3) * 9]} semilla={i * 2.3} escala={1.1 + rnd(i * 7) * 0.4} />
    ))}
  </group>
);
const Pigmento: React.FC<{ t: number; li: number; x: number }> = ({ t, li, x }) => {
  const fuego = li === 133;
  const c = new THREE.Color('#6f7f74').lerp(new THREE.Color('#1583b4'), suave(x, 0.15, 0.7));
  return (
    <group>
      <SueloReal radio={160} rep={50} color="#a9a684" />
      <Pasto n={7000} radio={9} alto={0.2} hueco={2.2} />
      {!fuego && (
        <>
          <mesh geometry={una('mesaBaja', mesaBaja)} material={piedraMat('#d8d0bf')} castShadow receiveShadow />
          <group position={[-0.72, 0.78, -0.12]}>
            <mesh geometry={una('anil', anil)} material={liso('#5b8a4a', 0.75)} castShadow />
            <mesh position={[0, 0.0, 0]} material={liso('#9a5a34', 0.9)} castShadow>
              <cylinderGeometry args={[0.13, 0.1, 0.16, 24]} />
            </mesh>
          </group>
          {Array.from({ length: 13 }, (_, i) => (
            <mesh key={i} position={[0.62 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.82 + (i < 5 ? 0.09 : 0), -0.05 + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i)]} rotation={[i, i * 2, 0]} scale={0.065 + rnd(i) * 0.03} material={liso('#e9e4d4', 1)} castShadow receiveShadow>
              <dodecahedronGeometry args={[1, 0]} />
            </mesh>
          ))}
          <Vasija p={[0, 0.78, 0.34]} e={0.72} v={2} azul={false} />
          <mesh position={[0, 0.905, 0.34]} scale={[1, 0.35, 1]} material={liso('#1583b4', 0.95)} castShadow>
            <sphereGeometry args={[0.185, 32, 12, 0, TAU, 0, Math.PI / 2]} />
          </mesh>
          <group position={[0.06, 1.0, 0.36]} rotation={[0.35 * Math.cos(t * 3), 0, 0.5 + 0.2 * Math.sin(t * 3)]}>
            <mesh position={[0, 0.12, 0]} material={liso('#77716a', 0.85)} castShadow>
              <capsuleGeometry args={[0.032, 0.22, 6, 14]} />
            </mesh>
          </group>
        </>
      )}
      {fuego && (
        <>
          <Fuego t={t} position={[0, 0.02, 0]} escala={0.26} n={16} luz={5} />
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 0.9) * 0.28, 0.07, Math.sin(i * 0.9) * 0.28]} rotation={[Math.PI / 2 - 0.25, 0, -i * 0.9 + Math.PI / 2]} material={madera('#7a5236')} castShadow>
              <cylinderGeometry args={[0.05, 0.06, 0.8, 9]} />
            </mesh>
          ))}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[Math.cos(i * 2.09 + 0.5) * 0.44, 0.24, Math.sin(i * 2.09 + 0.5) * 0.44]} scale={[0.15, 0.27, 0.15]} material={monolito('#a59c8a')} castShadow receiveShadow>
              <sphereGeometry args={[1, 28, 20]} />
            </mesh>
          ))}
          <Vasija p={[0, 0.46, 0]} e={1.45} v={2} azul={false} />
          <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.41, 48]} />
            <meshPhysicalMaterial color={c} roughness={0.28} clearcoat={0.6} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => {
            const f = (t * 0.9 + rnd(i * 5)) % 1;
            return (
              <mesh key={i} position={[Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.72, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i)]} scale={0.035 * Math.sin(f * Math.PI)}>
                <sphereGeometry args={[1, 14, 10]} />
                <meshPhysicalMaterial color={c} roughness={0.2} clearcoat={0.8} />
              </mesh>
            );
          })}
          <Humo t={t} position={[0, 0.8, 0]} n={8} color="#c8c4bc" />
        </>
      )}
      {Array.from({ length: 9 }, (_, i) => (
        <ArbolBajo key={i} position={[(i - 4) * 5 + rnd(i) * 2, 0, -10 - rnd(i * 3) * 9]} semilla={i * 2.3} escala={1.1 + rnd(i * 7) * 0.4} />
      ))}
    </group>
  );
};
const pozo = () => {
  const g = new THREE.CylinderGeometry(15, 14, 13, 90, 26, true).translate(0, -6.5, 0);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const y = p.getY(i);
    const k = 1 + 0.03 * Math.sin(y * 3.1 + Math.sin(a * 5) * 1.2) + 0.05 * Math.sin(a * 7 + y * 0.4) + 0.02 * rnd(i % 91 === 90 ? i - 90 : i);
    p.setX(i, p.getX(i) * (y > -0.05 ? 1.02 : k));
    p.setZ(i, p.getZ(i) * (y > -0.05 ? 1.02 : k));
    uv.setXY(i, uv.getX(i) * 30, uv.getY(i) * 4.5);
  }
  g.computeVertexNormals();
  return g;
};
const Cenote: React.FC<{ t: number }> = ({ t }) => {
  const [suelo, agua] = useMemo(() => {
    const a = new THREE.RingGeometry(15, 170, 90, 8);
    const w = new THREE.CircleGeometry(16, 64);
    return [a, w];
  }, []);
  const mSuelo = useMemo(() => {
    const uvs = suelo.attributes.uv;
    const p = suelo.attributes.position;
    for (let i = 0; i < p.count; i++) uvs.setXY(i, p.getX(i) / 8, p.getY(i) / 8);
    return new THREE.MeshStandardMaterial({ map: sueloTex(1), roughness: 1, color: '#a8ad80' });
  }, [suelo]);
  const ondas = agua.attributes.position;
  void ondas;
  return (
    <group>
      <mesh geometry={suelo} material={mSuelo} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      <mesh geometry={una('pozo', pozo)} receiveShadow>
        <meshStandardMaterial map={piedraTex} color="#e6dcc4" roughness={1} side={THREE.BackSide} envMapIntensity={0.2} />
      </mesh>
      <mesh geometry={agua} rotation={[-Math.PI / 2, 0, 0]} position={[0, -10.4, 0]}>
        <meshPhysicalMaterial color="#0f6a68" roughness={0.08} metalness={0.1} envMapIntensity={1.2} clearcoat={1} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const f = (t * 0.22 + i / 6) % 1;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, -10.36, 0]} scale={0.5 + f * 9}>
            <ringGeometry args={[0.96, 1, 60]} />
            <meshBasicMaterial color="#bfe8dc" transparent opacity={0.35 * (1 - f)} depthWrite={false} />
          </mesh>
        );
      })}
      {/* raíces que cuelgan */}
      {Array.from({ length: 46 }, (_, i) => {
        const a = Math.PI * (1.02 + 0.96 * rnd(i * 3));
        const L = 2 + rnd(i * 5) * 7;
        return (
          <mesh key={i} position={[Math.cos(a) * 14.5, 0.1 - L / 2, Math.sin(a) * 14.5]} material={liso(i % 3 ? '#5a6a34' : '#6b5232', 1)}>
            <cylinderGeometry args={[0.035, 0.012, L, 5]} />
          </mesh>
        );
      })}
      <mesh geometry={una('altar', () => mergeGeometries([B(7, 0.35, 3.4, 0, 0, 17.6), B(5.4, 0.35, 2.6, 0, 0.35, 17.6)])!)} material={piedraMat()} castShadow receiveShadow />
      {[-1.9, -1.1, 1.1, 1.9].map((x, i) => (
        <Vasija key={x} p={[x, 0.7, 16.9 + (i % 2) * 0.3]} e={1.35} v={i % 3} />
      ))}
      <Humo t={t} position={[-1.1, 1.4, 17.2]} n={9} color="#e0dcd2" />
      <Tropa mov="observa" lod={0} ciclo={t / 5} gente={[en([0, 0.7, 17.5], Math.PI, 1, 1)]} />
      <Tropa mov="guardia" lod={1} ciclo={t * 0.3} gente={[en([-3.6, 0, 18.4], Math.PI - 0.5, 1, 0), en([3.6, 0, 18.4], Math.PI + 0.5, 1, 2)]} />
      {Array.from({ length: 24 }, (_, i) => {
        const a = Math.PI * (0.98 + 1.04 * (i / 23));
        const d = 19 + rnd(i * 3) * 12;
        return <ArbolBajo key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d]} semilla={i * 1.3} escala={1.2 + rnd(i * 5) * 0.7} />;
      })}
      <Nubes t={t} n={6} altura={36} dist={130} ancho={220} opacidad={0.8} />
    </group>
  );
};

// ---------- los números ----------
const caracol = () => {
  // concha del cero: media almendra con estrías
  const g = new THREE.SphereGeometry(1, 64, 32, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(y, x + 1.05);
    const e = 0.07 * Math.sin(a * 15) * z;
    p.setXYZ(i, x * 0.62, y * 0.34 * (1 - 0.28 * x) * (1 - 0.3 * Math.max(0, Math.abs(x) - 0.75)), z * 0.16 + e * 0.5);
  }
  g.computeVertexNormals();
  return g;
};
/** Número maya del 0 al 19: puntos arriba, rayas abajo; el cero es la concha. Ocupa como 1.3 × 1 */
const Numero: React.FC<{ n: number; p: P3; e?: number; m: THREE.Material; crece?: number }> = ({ n, p, e = 1, m, crece = 1 }) => {
  const rayas = Math.floor(n / 5);
  const puntos = n % 5;
  const filas = rayas + (puntos ? 1 : 0);
  const y0 = (-(filas - 1) * 0.29) / 2;
  if (crece <= 0.01) return null;
  return (
    <group position={p} scale={[e * crece, e * crece, e]}>
      {n === 0 && <mesh geometry={una('caracol', caracol)} material={m} castShadow receiveShadow />}
      {Array.from({ length: rayas }, (_, i) => (
        <mesh key={i} position={[0, y0 + i * 0.29, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.75]} material={m} castShadow receiveShadow>
          <capsuleGeometry args={[0.1, 1.0, 10, 24]} />
        </mesh>
      ))}
      {Array.from({ length: puntos }, (_, i) => (
        <mesh key={`p${i}`} position={[(i - (puntos - 1) / 2) * 0.31, y0 + rayas * 0.29, 0]} scale={[1, 1, 0.75]} material={m} castShadow receiveShadow>
          <sphereGeometry args={[0.115, 26, 20]} />
        </mesh>
      ))}
    </group>
  );
};
const rojoPintura = () => liso('#b23a20', 0.6);
/** Losa con la parte de arriba redondeada, canto biselado y marco labrado */
const losa = (w: number, h: number) => {
  const f = (d: number, inv = false) => {
    const S = inv ? new THREE.Path() : new THREE.Shape();
    const [a, r] = [w / 2 - d, Math.min(0.5, w * 0.22)];
    S.moveTo(-a, d);
    S.lineTo(a, d);
    S.lineTo(a, h - r);
    S.quadraticCurveTo(a, h - d, a - r, h - d);
    S.lineTo(-a + r, h - d);
    S.quadraticCurveTo(-a, h - d, -a, h - r);
    S.closePath();
    return S;
  };
  const cuerpo = new THREE.ExtrudeGeometry(f(0.03) as THREE.Shape, { depth: 0.26, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -0.13);
  const m = f(0.05) as THREE.Shape;
  m.holes.push(f(0.14, true));
  const marco = new THREE.ExtrudeGeometry(m, { depth: 0.03, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, 0.15);
  const g = mergeGeometries([cuerpo, marco])!;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.6, uv.getY(i) * 0.6);
  return g;
};
const Losa: React.FC<{ p: P3; w: number; h: number; children?: React.ReactNode; giro?: number }> = ({ p, w, h, children, giro = 0 }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <mesh geometry={una(`losa${w}|${h}`, () => losa(w, h))} material={monolito('#f2e8d2')} castShadow receiveShadow />
    <group position={[0, h / 2, 0.16]}>{children}</group>
  </group>
);
const Numeros: React.FC<{ t: number; li: number; u: number; x: number }> = ({ t, li, u, x }) => {
  const m = rojoPintura();
  return (
    <group>
      <SueloReal radio={180} rep={54} color="#b7b48c" />
      <Pasto n={9000} radio={11} alto={0.24} hueco={2.6} />
      <mesh geometry={una('tarima', () => mergeGeometries([B(9, 0.3, 4.4, 0, 0, 0), B(8, 0.3, 3.4, 0, 0.3, -0.2)])!)} material={piedraMat()} castShadow receiveShadow />
      {li === 140 && (
        <Losa p={[0, 0.6, -0.3]} w={1.9} h={3.5}>
          {[1, 5, 0].map((n, i) => (
            <Numero key={n} n={n} p={[0, 0.98 - i * 0.98, 0]} e={n ? 1.15 : 1.05} m={m} crece={suave(u, 0.2 + i * 0.35, 0.6 + i * 0.35)} />
          ))}
        </Losa>
      )}
      {(li === 145 || li === 146 || li === 147) && (
        <Losa p={[0, 0.6, -0.3]} w={2.1} h={1.9}>
          <Numero n={li === 145 ? 1 : li === 146 ? 5 : 0} p={[0, 0, 0]} e={li === 145 ? 1.9 : 1.25} m={m} crece={li === 145 ? 1 : suave(u, 0.2, 0.7)} />
        </Losa>
      )}
      {li === 141 && (
        <Losa p={[0, 0.6, -0.4]} w={4.5} h={4.6}>
          {Array.from({ length: 20 }, (_, n) => (
            <Numero key={n} n={n} p={[((n % 4) - 1.5) * 1.05, 1.75 - Math.floor(n / 4) * 0.87, 0]} e={0.62} m={m} crece={suave(x * 24, n, n + 1.4)} />
          ))}
        </Losa>
      )}
      {li === 142 && (
        <>
          <Losa p={[0, 0.6, -0.3]} w={1.7} h={4.7}>
            {[7, 16, 3, 2, 13].map((n, i) => (
              <Numero key={i} n={n} p={[0, 1.75 - i * 0.86, 0]} e={0.62} m={monolito('#c9b68e')} />
            ))}
          </Losa>
          <Tropa mov="observa" lod={0} ciclo={t / 5} gente={[en([-1.2, 0.3, 0.9], 2.6, 0.95, 1)]} />
        </>
      )}
      {li === 143 && (
        <>
          <Montana p={[-0.95, 0.6, 0.35]} n={330} r={1.05} />
          <Losa p={[0.98, 0.6, -0.1]} w={1.5} h={1.5} giro={-0.18}>
            <Numero n={5} p={[0, 0, 0]} e={1.08} m={m} crece={suave(u, 0.3, 0.8)} />
          </Losa>
        </>
      )}
      <Selva n={26} r0={16} r1={34} hueco={0.9} />
      <Nubes t={t} n={6} altura={36} dist={130} ancho={220} opacidad={0.8} />
    </group>
  );
};

// ---------- la pirámide de Kukulcán ----------
const Z0 = 33;
const Z1 = 11.4;
const AL = 24;
const castillo = () => {
  const g: THREE.BufferGeometry[] = [];
  const h = AL / 9;
  for (let i = 0; i < 9; i++) {
    const w = 55.3 - i * 4;
    g.push(B(w, h, w, 0, i * h, 0, 1.3));
    for (const s of [0, 1, 2, 3])
      for (let j = 0; j < 9 - i; j++)
        for (const l of [-1, 1]) {
          const q = B(1.5, h * 0.52, 0.16, l * (6.8 + j * 2.35), i * h + h * 0.3, w / 2 - 0.32, 0, 1.08);
          g.push(q.rotateY((s * Math.PI) / 2)); // tableros
        }
  }
  for (let s = 0; s < 4; s++) {
    for (let i = 0; i < 91; i++) {
      const z = Z0 - ((Z0 - Z1) * i) / 91;
      g.push(B(8.8, AL / 91, 1.4, 0, (AL * i) / 91, z - 0.7, 0, i % 2 ? 1.06 : 0.84).rotateY((s * Math.PI) / 2));
    }
    for (const l of [-1, 1]) {
      const a = new THREE.Shape();
      a.moveTo(Z0 + 1.2, 0);
      a.lineTo(Z1 - 0.4, AL + 1.0);
      a.lineTo(Z1 - 0.4, AL - 5);
      a.lineTo(Z0 - 6, 0);
      const e = new THREE.ExtrudeGeometry(a, { depth: 1.1, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(l * 4.95 + 0.55, 0, 0).toNonIndexed();
      const n = e.attributes.position.count;
      const [uv, c] = [[] as number[], [] as number[]];
      for (let i = 0; i < n; i++) {
        const [P, N] = [e.attributes.position, e.attributes.normal];
        const lado = Math.abs(N.getX(i)) > 0.5;
        uv.push((lado ? P.getZ(i) : P.getX(i)) / 2.6, (lado ? P.getY(i) : Math.hypot(P.getY(i), P.getZ(i) - Z0)) / 2.6);
        c.push(1, 0.985, 0.95);
      }
      e.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      e.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.push(e.rotateY((s * Math.PI) / 2));
    }
  }
  g.push(B(14, 5.6, 12, 0, AL, 0, 0.2));
  g.push(B(14.6, 0.5, 12.6, 0, AL + 3.7, 0));
  g.push(B(14.8, 0.6, 12.8, 0, AL + 5.6, 0));
  for (let i = 0; i < 7; i++) g.push(B(0.9, 1.1, 0.3, (i - 3) * 2, AL + 6.2, 6, 0.3));
  return mergeGeometries(g.map((q) => (q.index ? q.toNonIndexed() : q)))!;
};
const bulto = (w: number, h: number, d: number, x: number, y: number, z: number, e = 0.5, rx = 0) => {
  // bloque de orillas redondas, como piedra labrada
  const g = new THREE.SphereGeometry(1, 40, 28);
  const p = g.attributes.position;
  const s = (v: number) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (s(p.getX(i)) * w) / 2, (s(p.getY(i)) * h) / 2, (s(p.getZ(i)) * d) / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.2, uv.getY(i) * 1.2);
  g.computeVertexNormals();
  return g.rotateX(rx).translate(x, y, z);
};
const cabezaSerpiente = () => {
  const g: THREE.BufferGeometry[] = [
    bulto(1.32, 0.5, 2.5, 0, 0.27, 0.25, 0.45, -0.05), // mandíbula
    bulto(1.4, 1.75, 1.3, 0, 0.88, -0.75, 0.45), // cuello
    bulto(1.36, 0.72, 2.0, 0, 1.32, 0.05, 0.5, 0.06), // cráneo
    bulto(1.08, 0.5, 1.1, 0, 1.2, 1.05, 0.55, 0.16), // hocico
    bulto(0.5, 0.42, 0.5, 0, 1.5, 1.32, 0.8), // nariz
    bulto(0.4, 0.09, 1.6, 0, 0.6, 1.0, 0.5, 0.05), // lengua
    bulto(0.16, 0.07, 0.55, 0.12, 0.62, 1.95, 0.7, 0.1),
    bulto(0.16, 0.07, 0.55, -0.12, 0.62, 1.95, 0.7, 0.1),
  ];
  for (const s of [-1, 1]) {
    g.push(bulto(0.34, 0.2, 0.9, s * 0.56, 1.66, 0.1, 0.7, 0.1)); // ceja
    g.push(bulto(0.18, 0.34, 0.34, s * 0.4, 1.36, 1.5, 0.9));
    for (let i = 0; i < 6; i++) {
      const k = i === 0 ? 1.6 : 1;
      g.push(new THREE.ConeGeometry(0.075, 0.26 * k, 14).rotateX(Math.PI).translate(s * 0.47, 0.95 - 0.13 * (k - 1), 1.42 - i * 0.24));
      g.push(new THREE.ConeGeometry(0.065, 0.2 * k, 14).translate(s * 0.5, 0.58, 1.3 - i * 0.22));
    }
    for (let f = 0; f < 3; f++) for (let i = 0; i < 6; i++) g.push(bulto(0.14, 0.24, 0.62, s * (0.68 + f * 0.035), 0.22 + i * 0.28, -0.72 - f * 0.28, 0.75, 0.12)); // plumas
  }
  return mergeGeometries(g)!;
};
export const Serpiente: React.FC<{ p: P3; giro?: number; e?: number }> = ({ p, giro = 0, e = 1 }) => (
  <group position={p} rotation={[0, giro, 0]} scale={e}>
    <mesh geometry={una('cabeza', cabezaSerpiente)} material={monolito('#eadfc6')} castShadow receiveShadow />
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.66, 1.44, 0.2]}>
        <mesh scale={[0.09, 0.17, 0.19]} material={monolito('#fff6e0')} castShadow>
          <sphereGeometry args={[1, 24, 18]} />
        </mesh>
        <mesh position={[s * 0.055, 0, 0.02]} scale={[0.05, 0.085, 0.095]} material={liso('#1c1712', 0.35)}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
      </group>
    ))}
  </group>
);
const Castillo: React.FC<{ sombra?: number; claro?: string }> = ({ sombra = 0, claro = '#f0eadc' }) => {
  const luz = useMemo(() => {
    // siete triángulos de luz: el cuerpo de la serpiente que baja por la alfarda
    const v: number[] = [];
    const L = (f: number): [number, number] => [Z0 + 0.9 - (Z0 - Z1 + 1.3) * f, AL * f + 0.55];
    for (let i = 0; i < 7; i++) {
      const [z1, y1] = L(0.07 + (i + 0.02) * 0.128);
      const [z2, y2] = L(0.07 + (i + 0.98) * 0.128);
      const [zm, ym] = [(z1 + z2) / 2 - 0.95, (y1 + y2) / 2 - 1.75];
      v.push(-5.54, y1, z1, -5.54, y2, z2, -5.54, ym, zm);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, []);
  luz.setDrawRange(0, 0);
  const n = Math.floor(sombra * 7.001) * 3;
  const m = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd99a', transparent: true, opacity: 0.92, side: THREE.DoubleSide, toneMapped: false }), []);
  luz.setDrawRange(21 - n, n); // baja desde arriba
  return (
    <group>
      <mesh geometry={una('castillo', castillo)} material={piedraMat(claro)} castShadow receiveShadow />
      {[-1, 1].map((s) => (
        <Serpiente key={s} p={[s * 4.95, 0, Z0 + 2.3]} e={1.15} />
      ))}
      {sombra > 0 && <mesh geometry={luz} material={m} />}
    </group>
  );
};
const Kukulcan: React.FC<{ t: number; li: number; x: number }> = ({ t, li, x }) => (
  <group>
    <SueloReal radio={320} rep={95} color="#c4c09a" />
    <Castillo sombra={li === 160 ? suave(x, 0.1, 0.8) : li === 162 ? 1 : 0} claro={li === 160 || li === 162 ? '#b9a78e' : '#f0eadc'} />
    <Tropa mov="guardia" lod={2} ciclo={t * 0.3} gente={Array.from({ length: 26 }, (_, i) => en([(li === 160 ? -10 : i % 2 ? 8 : -8) - rnd(i * 3) * 9 * (li === 160 || i % 2 === 0 ? 1 : -1), 0, 38 + rnd(i * 5) * 12], Math.PI + (rnd(i) - 0.5), 1, i))} />
    <Tropa mov="observa" lod={1} ciclo={t / 5} gente={li === 160 ? [en([-13.4, 0, 43], 2.6, 1.02, 1), en([-15.2, 0, 41.6], 2.4, 0.98, 2)] : [en([2.6, 0, 40], Math.PI, 1, 1)]} />
    {li !== 162 && [-1, 1].map((s) => <EstandarteMaya key={s} t={t} position={[s * 7.4, 0, Z0 + 4]} v={s > 0 ? 1 : 0} giro={0} escala={1.3} />)}
    <Selva n={34} r0={70} r1={100} />
    <Nubes t={t} n={8} altura={48} dist={170} ancho={280} opacidad={0.8} />
  </group>
);

// ---------- el cielo ----------
const torre = () => {
  const g: THREE.BufferGeometry[] = [];
  g.push(B(52, 5, 40, 0, 0, 0, 1.2), B(20, 4, 20, 0, 5, 0, 0.8));
  for (let i = 0; i < 20; i++) g.push(B(10, 9 / 20, 1.2, 0, (9 * i) / 20, 28 - i * 0.92, 0, i % 2 ? 1.05 : 0.86));
  const aro = (r: number, h: number, y: number, huecos: number) => {
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const libre = huecos && i % (n / huecos) === 0;
      g.push(B(((TAU * r) / n) * 1.06, libre ? h * 0.32 : h, 0.9, 0, libre ? h * 0.68 : 0, r, 0, 0.94 + 0.1 * rnd(i)).rotateY(a).translate(0, y, 0));
    }
  };
  aro(5.6, 4.6, 9, 4);
  aro(6.0, 0.6, 13.6, 0);
  aro(5.2, 1.6, 14.2, 0);
  aro(5.6, 0.45, 15.8, 0);
  aro(3.1, 3.2, 16.2, 5);
  aro(3.3, 0.4, 19.4, 0);
  g.push(new THREE.CylinderGeometry(5.3, 5.3, 0.3, 40).toNonIndexed().translate(0, 14.2, 0), new THREE.CylinderGeometry(3.2, 3.2, 0.3, 40).toNonIndexed().translate(0, 19.6, 0));
  for (const q of g.slice(-2)) q.setAttribute('color', new THREE.Float32BufferAttribute(new Array(q.attributes.position.count * 3).fill(0.9), 3));
  return mergeGeometries(g)!;
};
const lunaTex = () =>
  tex('luna', 512, 512, (g) => {
    g.fillStyle = '#d8d4c8';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 240; i++) {
      const o = rnd(i * 5) < 0.35;
      g.fillStyle = o ? `rgba(110,108,104,${0.1 + rnd(i) * 0.25})` : `rgba(250,248,240,${rnd(i) * 0.25})`;
      const r = o ? 14 + rnd(i * 3) * 58 : 2 + rnd(i * 3) * 11;
      g.beginPath();
      g.arc(rnd(i * 7) * 512, rnd(i * 11) * 512, r, 0, TAU);
      g.fill();
    }
  });
/** Luna con fase (0 nueva, 0.5 llena, 1 nueva otra vez); mira a la cámara porque va muy lejos */
const Luna: React.FC<{ p: P3; r: number; fase: number }> = ({ p, r, fase }) => {
  const m = useMemo(() => {
    const s = new THREE.ShaderMaterial({
      uniforms: { map: { value: lunaTex() }, sol: { value: new THREE.Vector3() } },
      vertexShader: 'varying vec3 n; varying vec2 v; void main(){ n = normal; v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 sol; varying vec3 n; varying vec2 v; void main(){ float l = smoothstep(-0.03, 0.16, dot(normalize(n), sol)); vec3 c = texture2D(map, v * vec2(2.0, 1.0)).rgb; gl_FragColor = vec4(c * (0.05 + 1.05 * l), 1.0); }',
    });
    return s;
  }, []);
  const a = fase * TAU;
  m.uniforms.sol.value.set(Math.sin(a), 0.05, -Math.cos(a)).normalize();
  return (
    <group position={p}>
      <mesh material={m} scale={r}>
        <sphereGeometry args={[1, 48, 32]} />
      </mesh>
      <sprite scale={r * 5}>
        <spriteMaterial map={brillo()} color="#cfdcff" transparent opacity={0.35 * Math.sin(fase * Math.PI)} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </sprite>
    </group>
  );
};
const Eclipse: React.FC<{ x: number; p: P3; r: number }> = ({ x, p, r }) => {
  const k = tapado(x);
  const lejos = 1 - suave(x, 0.05, 0.5);
  return (
    <group position={p} rotation={[0.56, 0, 0]}>
      <sprite position={[0, 0, -12]} scale={r * (9 - 2 * k)}>
        <spriteMaterial map={brillo()} color={k > 0.9 ? '#e8f0ff' : '#ffe0a0'} transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </sprite>
      <sprite position={[0, 0, -12]} scale={[r * 5.2, r * 4.2, 1]} material-rotation={0.5}>
        <spriteMaterial map={brillo()} color="#dfe8ff" transparent opacity={0.8 * k} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
      </sprite>
      <mesh>
        <circleGeometry args={[r, 64]} />
        <meshBasicMaterial color="#fff4c8" toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[lejos * r * 2.6, lejos * r * 0.9, 2]}>
        <circleGeometry args={[r * 1.02, 64]} />
        <meshBasicMaterial color={k > 0.6 ? '#05060a' : '#241c18'} toneMapped={false} fog={false} transparent opacity={suave(x, 0.02, 0.14)} />
      </mesh>
    </group>
  );
};
const codice = () =>
  tex('codice', 2048, 900, (g) => {
    g.fillStyle = '#e8dcc0';
    g.fillRect(0, 0, 2048, 900);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(120,86,40,${rnd(i) * 0.05})`;
      g.fillRect(rnd(i * 3) * 2048, rnd(i * 5) * 900, 10 + rnd(i * 7) * 90, 6 + rnd(i * 9) * 40);
    }
    const [negro, rojo, azul] = ['#2a1c14', '#a8351e', '#2f8fa8'];
    const num = (n: number, x: number, y: number, c: string) => {
      g.fillStyle = c;
      const r = Math.floor(n / 5);
      for (let i = 0; i < r; i++) g.fillRect(x - 24, y - i * 13, 48, 8);
      for (let i = 0; i < n % 5; i++) {
        g.beginPath();
        g.arc(x + (i - ((n % 5) - 1) / 2) * 13, y + 4 - r * 13, 5, 0, TAU);
        g.fill();
      }
    };
    const glifo = (s: number, x: number, y: number) => {
      g.lineWidth = 3.4;
      g.strokeStyle = negro;
      g.fillStyle = rnd(s) > 0.72 ? '#d9a75a' : rnd(s * 3) > 0.8 ? azul : '#efe4ca';
      g.beginPath();
      g.roundRect(x - 27, y - 22, 54, 44, 15);
      g.fill();
      g.stroke();
      for (let j = 0; j < 3; j++) {
        const [a, b] = [x - 13 + rnd(s + j * 7) * 26, y - 9 + rnd(s * 2 + j * 5) * 18];
        g.beginPath();
        if (j === 0) g.arc(a, b, 5 + rnd(s + j) * 5, 0, TAU);
        else if (j === 1) g.arc(a, b, 8, 0.3, 2.8);
        else {
          g.moveTo(a - 9, b);
          g.lineTo(a + 9, b + 5);
        }
        g.stroke();
      }
    };
    for (let p = 0; p < 8; p++) {
      const x = p * 256;
      g.strokeStyle = 'rgba(60,36,16,.55)';
      g.lineWidth = 5;
      g.strokeRect(x + 4, 6, 248, 888);
      g.strokeStyle = rojo;
      g.lineWidth = 4;
      for (const y of [300, 600]) {
        g.beginPath();
        g.moveTo(x + 14, y);
        g.lineTo(x + 242, y);
        g.stroke();
      }
      for (let f = 0; f < 3; f++) {
        const y = f * 300;
        if ((p + f) % 3 === 1) {
          // eclipse: sol partido en blanco y negro entre dos alas, colgado de la banda del cielo
          g.fillStyle = azul;
          g.fillRect(x + 24, y + 22, 208, 24);
          const [cx, cy] = [x + 128, y + 128];
          for (const s of [-1, 1]) {
            g.fillStyle = s > 0 ? '#efe4ca' : negro;
            g.strokeStyle = negro;
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(cx + s * 32, cy - 40);
            g.quadraticCurveTo(cx + s * 98, cy - 46, cx + s * 92, cy + 34);
            g.quadraticCurveTo(cx + s * 60, cy + 8, cx + s * 32, cy + 34);
            g.fill();
            g.stroke();
          }
          g.fillStyle = '#d98a2a';
          g.beginPath();
          g.arc(cx, cy, 40, 0, TAU);
          g.fill();
          g.stroke();
          g.fillStyle = negro;
          g.beginPath();
          g.arc(cx, cy, 40, Math.PI / 2, Math.PI * 1.5);
          g.fill();
          for (let j = 0; j < 4; j++) num(1 + Math.floor(rnd(p * 7 + f * 3 + j) * 18), x + 44 + j * 57, y + 252, j % 2 ? rojo : negro);
        } else {
          for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) glifo(p * 40 + f * 11 + a * 3 + b * 17 + 1, x + 42 + a * 58, y + 46 + b * 52);
          for (let j = 0; j < 4; j++) for (let b = 0; b < 2; b++) num(Math.floor(rnd(p * 17 + f * 5 + j * 3 + b) * 19) + 1, x + 44 + j * 57, y + 182 + b * 72, (j + b) % 2 ? rojo : negro);
        }
      }
    }
  });
/** El Popol Vuh nos llegó escrito con letra corrida: libro abierto de papel viejo */
const manuscrito = () =>
  tex('manuscrito', 1536, 1024, (g) => {
    g.fillStyle = '#e6d6b2';
    g.fillRect(0, 0, 1536, 1024);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(122,84,36,${rnd(i) * 0.07})`;
      g.beginPath();
      g.arc(rnd(i * 3) * 1536, rnd(i * 5) * 1024, 4 + rnd(i * 7) * 70, 0, TAU);
      g.fill();
    }
    const s = g.createLinearGradient(640, 0, 896, 0);
    s.addColorStop(0, 'rgba(70,40,10,0)');
    s.addColorStop(0.5, 'rgba(50,28,8,.55)');
    s.addColorStop(1, 'rgba(70,40,10,0)');
    g.fillStyle = s;
    g.fillRect(640, 0, 256, 1024);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(58,34,18,.88)';
    for (const x0 of [110, 880])
      for (let f = 0; f < 17; f++) {
        let x = x0 + (f === 0 ? 120 : 0);
        const fin = x0 + 545 - (f % 6 === 5 ? 210 : rnd(f + x0) * 26);
        while (x < fin) {
          const n = 3 + Math.floor(rnd(x + f * 31) * 7);
          g.lineWidth = 3;
          g.beginPath();
          for (let i = 0; i <= n * 4; i++) {
            const a = (i / 4) * TAU;
            const alto = rnd(Math.floor(i / 4) + x) > 0.78 ? 21 : 8;
            const [px, py] = [x + i * 3 + Math.cos(a) * 3, 130 + f * 47 - Math.max(0, Math.sin(a)) * alto];
            if (i) g.lineTo(px, py);
            else g.moveTo(px, py);
          }
          g.stroke();
          x += n * 12 + 20;
        }
      }
    g.fillStyle = '#a02c1c';
    g.font = 'bold 150px serif';
    g.fillText('P', 118, 176);
  });
const Libro: React.FC<{ p: P3; e?: number }> = ({ p, e = 1 }) => {
  const g = useMemo(() => {
    const a = new THREE.PlaneGeometry(2.5, 1.66, 60, 1).rotateX(-Math.PI / 2);
    const q = a.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const u = Math.abs(q.getX(i)) / 1.25;
      q.setY(i, 0.05 + 0.15 * Math.sin(Math.min(1, u * 2.4) * Math.PI * 0.5) * (1 - 0.55 * u));
    }
    a.computeVertexNormals();
    return a;
  }, []);
  return (
    <group position={p} scale={e}>
      <mesh geometry={g} castShadow receiveShadow>
        <meshStandardMaterial map={manuscrito()} roughness={0.95} side={THREE.DoubleSide} envMapIntensity={0.25} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.63, 0.045, 0]} material={liso('#d9c69a', 1)} castShadow receiveShadow>
          <boxGeometry args={[1.23, 0.09, 1.62]} />
        </mesh>
      ))}
      <mesh position={[0, 0.012, 0]} material={liso('#5a2f18', 0.8)} castShadow receiveShadow>
        <boxGeometry args={[2.62, 0.03, 1.76]} />
      </mesh>
    </group>
  );
};
const Codice: React.FC<{ p: P3; e?: number; giro?: number }> = ({ p, e = 1, giro = 0 }) => {
  const g = useMemo(() => {
    const a = new THREE.PlaneGeometry(4, 1.76, 8, 1).rotateX(-Math.PI / 2);
    const q = a.attributes.position;
    for (let i = 0; i < q.count; i++) q.setY(i, (i % 9) % 2 ? 0.13 : 0);
    const n = a.toNonIndexed();
    n.computeVertexNormals();
    return n;
  }, []);
  return (
    <group position={p} scale={e} rotation={[0, giro, 0]}>
      <mesh geometry={g} castShadow receiveShadow>
        <meshStandardMaterial map={codice()} roughness={0.9} side={THREE.DoubleSide} envMapIntensity={0.3} />
      </mesh>
    </group>
  );
};
const Cielo: React.FC<{ t: number; li: number; x: number }> = ({ t, li, x }) => {
  if (li === 151 || li === 155 || li === 156)
    return (
      <group>
        <SueloReal radio={120} rep={40} color="#8f8a68" />
        <mesh geometry={una('mesaCodice', () => mergeGeometries([B(5.2, 0.5, 2.5, 0, 0, 0), B(6.4, 0.16, 4.6, 0, -0.1, -0.6)])!)} material={piedraMat('#cfc4ae')} castShadow receiveShadow />
        {li === 156 ? <Libro p={[0, 0.5, 0.15]} e={0.95} /> : <Codice p={[0, 0.51, 0.1]} />}
        <Tropa mov="escriba" lod={0} ciclo={t / 3.4} gente={[en([-0.2, 0.06, -2.1], 0.1, 1.05, 1)]} />
        {[-2.35, 2.35].map((q) => (
          <Fuego key={q} t={t + q} position={[q, 0.5, -0.95]} escala={0.2} n={7} luz={9} />
        ))}
        <Jicaras position={[2.0, 0.5, 0.9]} n={3} />
        <mesh geometry={una('fondoCodice', () => mergeGeometries([B(11, 5, 0.6, 0, 0, -4.4), B(1.1, 5, 1.1, -3.6, 0, -3.8), B(1.1, 5, 1.1, 3.6, 0, -3.8)])!)} material={piedraMat('#b8a88c')} receiveShadow castShadow />
      </group>
    );
  const venus = li === 153 || li === 154;
  return (
    <group>
      <SueloReal radio={320} rep={95} color={li === 150 ? '#9a946e' : '#6d7a78'} />
      {venus ? (
        <group position={[0, 0, -14]}>
          <mesh geometry={una('torre', torre)} material={piedraMat()} castShadow receiveShadow />
          {[0, 1, 2].map((i) => (
            <pointLight key={i} position={[Math.sin(i * 2) * 3, 11, 7.4]} intensity={18} distance={16} color="#ff9a3a" />
          ))}
        </group>
      ) : (
        <group position={[0, 0, -46]}>
          <Castillo />
        </group>
      )}
      {li === 150 && <Eclipse x={x} p={[4, 112, -150]} r={9.5} />}
      {li === 152 &&
        Array.from({ length: 5 }, (_, i) => {
          const a = (i - 2) * 0.092;
          return <Luna key={i} p={[Math.sin(a) * 146, 84 + 5 * Math.cos(a * 6), -120]} r={5.6} fase={k01(0.1 + 0.2 * i) * suave(x * 6, i, i + 0.8) + 0.001} />;
        })}
      {venus && (
        <group position={[-15 + 16 * x, 84 + 5 * x, -110]}>
          <sprite scale={13 + Math.sin(t * 5) * 0.7}>
            <spriteMaterial map={brillo()} color="#eaf2ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
          </sprite>
          <sprite scale={[34, 0.9, 1]}>
            <spriteMaterial map={brillo()} color="#dfeaff" transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} toneMapped={false} />
          </sprite>
        </group>
      )}
      <Tropa mov="observa" lod={0} ciclo={t / 5} gente={[en([-1.5, 0, 19.2], Math.PI - 0.1, 1, 1)]} />
      <Tropa mov="observa" lod={1} ciclo={t / 5 + 0.4} gente={[en([-3.1, 0, 17.4], Math.PI - 0.2, 0.97, 2), en([2.9, 0, 16.4], Math.PI + 0.2, 1.02, 0)]} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 4.6, 0, 13]}>
          <mesh position={[0, 0.5, 0]} material={liso('#8b7f6a', 1)} castShadow>
            <cylinderGeometry args={[0.42, 0.34, 1, 18]} />
          </mesh>
          <Fuego t={t + s} position={[0, 0.95, 0]} escala={0.62} n={10} luz={26} />
        </group>
      ))}
      <Selva n={30} r0={62} r1={95} hueco={0.6} />
    </group>
  );
};

// ---------- el chocolate y la obsidiana ----------
const Chocolate: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <SueloReal radio={160} rep={50} color="#b4a884" />
    <mesh geometry={una('patio', () => mergeGeometries([B(9, 0.12, 6, 0, 0, 0), B(9.4, 3.6, 0.6, 0, 0, -3.2), B(1, 3.6, 1, -2.7, 0, -2.6), B(1, 3.6, 1, 2.7, 0, -2.6), B(9.8, 0.6, 1.8, 0, 3.6, -2.8, 0.2)])!)} material={piedraMat()} castShadow receiveShadow />
    <Tropa mov="vierte" lod={0} ciclo={t / 2.6} gente={[en([0, 0.12, -0.5], 0.35, 1, 1)]} />
    <group position={[0, 0.12, -0.5]} rotation={[0, 0.35, 0]}>
      <mesh position={[0, 0.052, 0.62]} material={monolito('#c9bda2')} castShadow receiveShadow>
        <cylinderGeometry args={[0.185, 0.22, 0.104, 48]} />
      </mesh>
      <Vasija p={[0, 0.1, 0.62]} e={0.86} v={1} azul={false} />
      {Array.from({ length: 90 }, (_, i) => {
        const r = 0.112 * Math.sqrt((i + 0.5) / 90);
        const late = 0.8 + 0.3 * Math.sin(t * 3 + i * 1.7);
        return (
          <mesh key={i} position={[Math.cos(i * 2.4) * r, 0.545 + 0.03 * (1 - (r / 0.112) ** 2), 0.62 + Math.sin(i * 2.4) * r]} scale={(0.011 + 0.012 * rnd(i * 3)) * late} material={liso(i % 3 ? '#a8744a' : '#c89a6c', 0.25)} castShadow receiveShadow>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
        );
      })}
    </group>
    <Vasija p={[-0.95, 0.12, -0.2]} e={1.05} v={0} azul={false} />
    <Vasija p={[1.2, 0.12, -0.5]} e={1.0} v={1} />
    <Jicaras position={[-0.75, 0.12, 0.6]} n={5} />
    <Penacho t={t} position={[-2.7, 2.7, -2.05]} />
    <Penacho t={t} position={[2.7, 2.7, -2.05]} />
    {[-1, 1].map((s) => [0, 1].map((i) => <ArbolBajo key={`${s}${i}`} position={[s * (6.5 + i * 3), 0, -3 - i * 3]} semilla={i * 3 + s + 9} escala={1.1} />))}
  </group>
);
const nucleo = () => {
  const g = new THREE.IcosahedronGeometry(1, 2).toNonIndexed();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const k = 0.86 + 0.24 * Math.sin(v.x * 4.1 + v.y * 2) * Math.cos(v.z * 3.7 + v.y);
    p.setXYZ(i, v.x * k, v.y * k * 0.72, v.z * k);
  }
  g.computeVertexNormals();
  return g;
};
const Obsidiana: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <SueloReal radio={160} rep={50} color="#a9a684" />
    <Pasto n={7000} radio={9} alto={0.2} hueco={2.2} />
    <mesh geometry={una('mesaBaja', mesaBaja)} material={piedraMat('#d8d0bf')} castShadow receiveShadow />
    <group position={[0, 1.55, 0.1]} rotation={[0.1, Math.sin(t * 0.6) * 0.55, Math.PI - 0.22]}>
      <ArmaMaya tipo="macana" position={[0, 0, 0]} largo={1.35} />
    </group>
    {[-1, 1].map((s) => (
      <mesh key={s} geometry={una('nucleo', nucleo)} position={[s * 0.55, 0.93, 0.3 + s * 0.12]} rotation={[0, s + t * 0.1, 0]} scale={s > 0 ? 0.24 : 0.19} castShadow receiveShadow>
        <meshPhysicalMaterial color="#0b0c10" roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={1.6} flatShading />
      </mesh>
    ))}
    <Tropa mov="guardia" lod={1} ciclo={t * 0.3} gente={[en([-2.3, 0, -2.4], 0.25, 1, 0), en([2.3, 0, -2.4], -0.25, 1, 2)]} />
    {Array.from({ length: 9 }, (_, i) => (
      <ArbolBajo key={i} position={[(i - 4) * 5 + rnd(i) * 2, 0, -10 - rnd(i * 3) * 9]} semilla={i * 2.3} escala={1.1 + rnd(i * 7) * 0.4} />
    ))}
  </group>
);

export const MundoMaya: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const ok = useCarga(() => !!piedraTex, traePiedra);
  if (!ok) return null;
  const u = t - t0;
  const x = k01(u / Math.max(0.5, t1 - t0));
  if (li === 103) return <Hule t={t} x={x} />;
  if (li < 110) return <Juego t={t} li={li} x={x} />;
  if (li < 120) return <Fuerte t={t} u={u} li={li} />;
  if (li === 124)
    return (
      <group position={MASCARA.clone().negate()}>
        <MascaraJade t={t} piedra={piedraTex!} />
      </group>
    );
  if (li === 125 || li === 126) return <TallerJade t={t} li={li} />;
  if (li < 130) return <Sonrisa t={t} li={li} x={x} />;
  if (li < 132) return <Muro t={t} llueve={li === 131} />;
  if (li < 134) return <Pigmento t={t} li={li} x={x} />;
  if (li === 134) return <Cenote t={t} />;
  if (li < 150) return <Numeros t={t} li={li} u={u} x={x} />;
  if (li < 160) return <Cielo t={t} li={li} x={x} />;
  if (li < 170) return <Kukulcan t={t} li={li} x={x} />;
  return li === 170 || li === 172 || li === 174 ? <Chocolate t={t} /> : <Obsidiana t={t} />;
};
