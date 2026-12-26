import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Animal, PASO_ANIMAL, Punto } from './animajs/Animal';
import { Casa as Choza } from './Antiguos';
import { Movimiento, Tropa } from './Gente';
import { Agua } from './Modelos';
import { useCarga } from './ModelosReales';
import { ArbolBajo, B, Selva, brillo, en, hayPiedra, k01, liso, madera, monolito, piedraMat, tex, traePiedra, una } from './MundoMaya';
import { rnd, suave } from './Naturaleza';
import { Nubes, Pasto, SueloReal } from './Realismo';
import { Fuego } from './Tributo';

// "Leyendas de Chiapas": el Sombrerón, la Tisigua, la carreta de San Pascual, la cueva de Mactumatzá, el Cadejo y la Xtabay. En metros; tomas 300 a 357
type P3 = [number, number, number];
type T = { t: number; u: number; li: number; x: number };
export const TAU = Math.PI * 2;
const ANDA = 0.96; // metros por ciclo de las clips que caminan (hace3.py)
export const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
export const Malla: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; p?: P3; r?: P3; s?: number | P3; sombra?: boolean }> = ({ g, m, p, r, s, sombra = true }) => <mesh geometry={g} material={m} position={p} rotation={r} scale={s} castShadow={sombra} receiveShadow />;
export const caja = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const junta = (g: THREE.BufferGeometry[]) => mergeGeometries(g.map((q) => (q.index ? q.toNonIndexed() : q)))!;
/** resplandor suave que siempre mira a la cámara */
export const Halo: React.FC<{ p: P3; e: number; color?: string; o?: number }> = ({ p, e, color = '#ffb45c', o = 0.55 }) => (
  <sprite position={p} scale={e}><spriteMaterial map={brillo()} color={color} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>
);
export const luzMat = (color: string, k = 1.6) => (una2[`${color}${k}`] ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, side: THREE.DoubleSide }));
const una2: Record<string, THREE.MeshBasicMaterial> = {};
/** neblina: velos horizontales que se cruzan despacio */
export const Bruma: React.FC<{ t: number; n?: number; ancho?: number; z0?: number; z1?: number; y?: number; o?: number; color?: string; e?: number }> = ({ t, n = 14, ancho = 14, z0 = -10, z1 = 2, y = 0.4, o = 0.1, color = '#aebbd8', e = 5 }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <sprite key={i} position={[((rnd(i * 3) + t * (0.008 + rnd(i) * 0.012)) % 1) * ancho - ancho / 2, y + rnd(i * 7) * 0.5, z0 + rnd(i * 5) * (z1 - z0)]} scale={[e * (1 + rnd(i * 9)), e * 0.32, 1]}>
        <spriteMaterial map={velo()} color={color} transparent opacity={o * (0.6 + 0.4 * Math.sin(t * 0.5 + i * 2))} depthWrite={false} />
      </sprite>
    ))}
  </>
);
export const velo = () =>
  tex('velo', 128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,.9)');
    r.addColorStop(0.45, 'rgba(255,255,255,.35)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
const lunaTex = () =>
  tex('lunaL', 256, 256, (g) => {
    g.fillStyle = '#fff7dd';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) {
      g.fillStyle = `rgba(150,150,160,${0.1 + rnd(i) * 0.16})`;
      g.beginPath();
      g.arc(rnd(i * 3) * 256, rnd(i * 5) * 256, 5 + rnd(i * 7) ** 2 * 34, 0, TAU);
      g.fill();
    }
  });
export const LunaLlena: React.FC<{ p?: P3; r?: number }> = ({ p = [-9, 22, -70], r = 4.2 }) => (
  <group position={p}>
    <mesh><sphereGeometry args={[r, 40, 28]} /><meshBasicMaterial map={lunaTex()} fog={false} toneMapped={false} /></mesh>
    <Halo p={[0, 0, 0.5]} e={r * 7} color="#b9cbff" o={0.4} />
  </group>
);
/** partículas que suben despacio: polvo, luciérnagas o brasas */
export const Motas: React.FC<{ t: number; n?: number; caja?: P3; p?: P3; color?: string; e?: number; sube?: number }> = ({ t, n = 26, caja: [a, b, c] = [8, 3, 6], p = [0, 0, 0], color = '#d8ff8a', e = 0.09, sube = 0.05 }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => (
      <sprite key={i} position={[(rnd(i) - 0.5) * a + Math.sin(t * 0.7 + i) * 0.3, ((rnd(i * 3) + t * sube * (0.5 + rnd(i * 13))) % 1) * b, (rnd(i * 5) - 0.5) * c]} scale={e * (0.6 + rnd(i * 7))}>
        <spriteMaterial map={brillo()} color={color} transparent opacity={0.5 + 0.5 * Math.sin(t * 2.2 + i * 4)} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </sprite>
    ))}
  </group>
);

// ---------- la calle antigua ----------
const empedrado = (rel: boolean) =>
  tex(rel ? 'empB' : 'emp', 1024, 1024, (g) => {
    g.fillStyle = rel ? '#222' : '#4c463e';
    g.fillRect(0, 0, 1024, 1024);
    for (let f = 0; f < 18; f++)
      for (let c = 0; c < 15; c++) {
        const i = f * 15 + c;
        const [x, y] = [(c + (f % 2) * 0.5 + (rnd(i) - 0.5) * 0.28) * 68.3, (f + 0.5 + (rnd(i * 3) - 0.5) * 0.25) * 56.9];
        const [a, b, r] = [25 + rnd(i * 5) * 9, 21 + rnd(i * 7) * 7, rnd(i * 9) * 3];
        for (const dx of [0, 1024, -1024]) {
          const q = g.createRadialGradient(x + dx - 7, y - 7, 2, x + dx, y, a);
          const v = 92 + rnd(i * 11) * 52;
          q.addColorStop(0, rel ? '#fff' : `rgb(${v + 34},${v + 26},${v + 12})`);
          q.addColorStop(0.7, rel ? '#c4c4c4' : `rgb(${v},${v - 7},${v - 20})`);
          q.addColorStop(1, rel ? '#444' : `rgb(${v * 0.55},${v * 0.52},${v * 0.46})`);
          g.fillStyle = q;
          g.beginPath();
          g.ellipse(x + dx, y, a, b, r, 0, TAU);
          g.fill();
        }
      }
  });
const mats: Record<string, THREE.MeshStandardMaterial> = {};
const conRep = (m: THREE.Texture, a: number, b: number, srgb = true) => {
  const c = m.clone();
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  c.repeat.set(a, b);
  c.anisotropy = 8;
  c.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  c.needsUpdate = true;
  return c;
};
const empMat = () => (mats.emp ??= new THREE.MeshStandardMaterial({ map: conRep(empedrado(false), 2.6, 14), bumpMap: conRep(empedrado(true), 2.6, 14, false), bumpScale: 3, roughness: 0.62, envMapIntensity: 0.6 }));
/** muro encalado con manchas de humedad */
export const cal = (color: string) =>
  (mats[`cal${color}`] ??= new THREE.MeshStandardMaterial({
    map: tex(`cal${color}`, 512, 512, (g) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(${rnd(i) < 0.6 ? '70,52,36' : '255,250,235'},${0.02 + rnd(i * 3) * 0.05})`;
        g.beginPath();
        g.ellipse(rnd(i * 5) * 512, rnd(i * 7) * 512, 8 + rnd(i * 9) * 60, 5 + rnd(i * 11) * 34, rnd(i) * 3, 0, TAU);
        g.fill();
      }
      for (let i = 0; i < 26; i++) {
        const x = rnd(i * 31) * 512;
        const q = g.createLinearGradient(0, 0, 0, 90 + rnd(i) * 160);
        q.addColorStop(0, 'rgba(50,40,32,.22)');
        q.addColorStop(1, 'rgba(50,40,32,0)');
        g.fillStyle = q;
        g.fillRect(x, 0, 3 + rnd(i * 3) * 9, 260);
      }
    }),
    roughness: 0.95,
    envMapIntensity: 0.3,
  }));
/** techo de teja: canales de barro encimadas */
const tejado = (w: number) =>
  una(`teja${w}`, () => {
    const g: THREE.BufferGeometry[] = [];
    const col: number[] = [];
    const n = Math.round(w / 0.23);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 7; j++)
        for (const inv of [0, 1]) {
          const q = new THREE.CylinderGeometry(0.105, 0.122, 0.52, 9, 1, true, inv ? Math.PI : 0, Math.PI).rotateZ(Math.PI).rotateY(0);
          q.rotateX(-Math.PI / 2 + 0.38);
          q.translate((i - (n - 1) / 2 + (inv ? 0.5 : 0)) * 0.23 + (rnd(i * 7 + j) - 0.5) * 0.02, j * 0.155 + (inv ? 0.0 : 0.055) + rnd(i + j * 3) * 0.012, 0.55 - j * 0.41);
          const k = 0.72 + rnd(i * 5 + j * 11 + inv) * 0.42;
          for (let v = 0; v < q.toNonIndexed().attributes.position.count; v++) col.push(0.62 * k, 0.27 * k, 0.15 * k);
          g.push(q);
        }
    const m = junta(g);
    m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return m;
  });
const tejaMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4 });
const puertaGeo = () =>
  una('puertaL', () => {
    const g: THREE.BufferGeometry[] = [caja(1.24, 0.16, 0.12, 0, 0.35, 0.05), caja(1.24, 0.16, 0.12, 0, 1.15, 0.05), caja(1.24, 0.16, 0.12, 0, 1.95, 0.05)];
    for (let i = 0; i < 7; i++) g.push(caja(0.168, 2.26, 0.07 + (i % 2) * 0.012, (i - 3) * 0.178, 1.13, 0));
    return junta(g);
  });
const marcoGeo = (w: number, h: number) => una(`marco${w}${h}`, () => junta([caja(0.2, h, 0.16, -w / 2 - 0.1, h / 2), caja(0.2, h, 0.16, w / 2 + 0.1, h / 2), caja(w + 0.56, 0.24, 0.2, 0, h + 0.12)]));
const rejaGeo = () => una('reja', () => junta([...Array.from({ length: 7 }, (_, i) => new THREE.CylinderGeometry(0.012, 0.012, 1.4, 6).translate((i - 3) * 0.15, 0.7, 0.14)), caja(1.05, 0.03, 0.03, 0, 0.35, 0.14), caja(1.05, 0.03, 0.03, 0, 1.05, 0.14)]));
const herraje = liso('#1e1c1c', 0.5, 0.6);
export const Farol: React.FC<{ p: P3; t: number; luz?: number; e?: number; brazo?: boolean }> = ({ p, t, luz = 6, e = 1, brazo = true }) => {
  const f = 0.88 + 0.08 * Math.sin(t * 9 + p[0]) + 0.04 * Math.sin(t * 23);
  return (
    <group position={p} scale={e}>
      {brazo && <Malla g={una('brazoF', () => junta([new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.1, -0.5), V(0, 0.36, -0.35), V(0, 0.4, -0.08), V(0, 0.28, 0)]), 20, 0.018, 8), caja(0.1, 0.4, 0.04, 0, 0.12, -0.5)]))} m={herraje} />}
      <Malla g={una('farolC', () => junta([new THREE.ConeGeometry(0.17, 0.14, 4).rotateY(Math.PI / 4).translate(0, 0.21, 0), caja(0.2, 0.03, 0.2, 0, -0.17), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => caja(0.018, 0.32, 0.018, a * 0.095, 0, b * 0.095)))]))} m={herraje} />
      <mesh material={luzMat('#ffb050', 1.5 * f)}><cylinderGeometry args={[0.05, 0.06, 0.22, 10]} /></mesh>
      <Halo p={[0, 0, 0.05]} e={1.5 * f} o={0.7} />
      {luz > 0 && <pointLight color="#ffa24a" intensity={luz * f * 2.2} distance={11} decay={1.7} position={[0, 0, 0.25]} />}
    </group>
  );
};
/** fachada que mira a +z: puerta a la izquierda, ventana a la derecha */
export const Fachada: React.FC<{ p: P3; giro?: number; w?: number; h?: number; color?: string; banda?: string; luz?: boolean; puerta?: string; ventana?: 'abierta' | 'cerrada' }> = ({ p, giro = 0, w = 6, h = 3.5, color = '#e6dcc4', banda = '#8f3a2a', luz = false, puerta = '#8d6a48', ventana = 'abierta' }) => (
  <group position={p} rotation={[0, giro, 0]}>
    <Malla g={una(`muroL${w}${h}`, () => caja(w, h, 4, 0, h / 2, -2))} m={cal(color)} />
    <Malla g={una(`zocalo${w}`, () => caja(w + 0.02, 0.85, 0.06, 0, 0.425, 0.02))} m={cal(banda)} />
    <Malla g={una(`banqueta${w}`, () => caja(w, 0.16, 0.95, 0, 0.08, 0.5))} m={monolito('#b5a890')} />
    <group position={[-w * 0.24, 0.16, 0.05]}>
      <Malla g={marcoGeo(1.26, 2.3)} m={monolito('#d8c8a6')} />
      <Malla g={puertaGeo()} m={madera(puerta)} p={[0, 0, 0.02]} />
      <mesh position={[0.45, 1.1, 0.12]} material={herraje} rotation={[0, 0, 0]}><torusGeometry args={[0.055, 0.012, 8, 20]} /></mesh>
    </group>
    <group position={[w * 0.24, 1.12, 0.05]}>
      <Malla g={marcoGeo(1.1, 1.4)} m={monolito('#d8c8a6')} />
      <Malla g={una('alfeizar', () => caja(1.6, 0.12, 0.3, 0, -0.06, 0.05))} m={monolito('#d8c8a6')} />
      <mesh position={[0, 0.7, 0.02]} material={luz ? luzMat('#ff9c3c', 0.95) : liso('#0c0d12', 0.3)}><planeGeometry args={[1.1, 1.4]} /></mesh>
      {ventana === 'cerrada' ? [-1, 1].map((s) => <Malla key={s} g={una('postigo', () => junta([...Array.from({ length: 4 }, (_, i) => caja(0.128, 1.36, 0.05, (i - 1.5) * 0.134, 0.7)), caja(0.52, 0.1, 0.04, 0, 0.3, 0.04), caja(0.52, 0.1, 0.04, 0, 1.1, 0.04)]))} m={madera(puerta)} p={[s * 0.275, 0, 0.06]} />) : null}
      {ventana === 'abierta' && <Malla g={rejaGeo()} m={herraje} />}
      {luz && <Halo p={[0, 0.7, 0.3]} e={2.6} o={0.35} />}
    </group>
    {Array.from({ length: Math.round(w / 0.7) }, (_, i) => <Malla key={i} g={una('vigaL', () => caja(0.12, 0.14, 0.9, 0, 0, 0.2))} m={madera('#7a5638')} p={[(i + 0.5) * 0.7 - w / 2, h - 0.1, 0]} />)}
    <Malla g={tejado(w)} m={tejaMat} p={[0, h + 0.03, 0.1]} />
    <Malla g={una(`cumbre${w}`, () => new THREE.CylinderGeometry(0.13, 0.13, w, 10).rotateZ(Math.PI / 2))} m={liso('#8a3f26', 0.9)} p={[0, h + 1.12, -2.05]} />
    <Malla g={una(`atrasL${w}`, () => new THREE.BufferGeometry().setFromPoints([V(-w / 2, h, -4.4), V(w / 2, h, -4.4), V(0, h + 1.1, -2.05), V(-w / 2, h, -4.4), V(-w / 2, h + 1.1, -2.05), V(-w / 2, h, 0)]))} m={cal(color)} />
  </group>
);
const PINTAS = [['#e8dfc8', '#8f3a2a'], ['#c9a05c', '#7a3420'], ['#a9b8b0', '#3e5a62'], ['#d8b49c', '#7c3a34'], ['#e9e2d2', '#36586a'], ['#c98f6c', '#5a3020']];
export const Iglesia: React.FC<{ p: P3; t: number; abierta?: number }> = ({ p, t, abierta = 0 }) => {
  const blanco = cal('#f0ead8');
  return (
    <group position={p}>
      <Malla g={una('igl', () => junta([caja(9, 7.6, 12, 0, 3.8, -6), caja(9.6, 0.35, 0.6, 0, 7.5, 0.1), caja(9.6, 0.25, 0.5, 0, 4.7, 0.08), ...[-4.4, -2.1, 2.1, 4.4].map((x) => caja(0.55, 7.6, 0.5, x, 3.8, 0.12))]))} m={blanco} />
      <Malla g={una('front', () => new THREE.ExtrudeGeometry(new THREE.Shape([[-4.6, 0], [-3.4, 0.5], [-2.5, 1.6], [-1.3, 2.1], [0, 2.7], [1.3, 2.1], [2.5, 1.6], [3.4, 0.5], [4.6, 0]].map(([a, b]) => new THREE.Vector2(a, b))), { depth: 0.6, bevelEnabled: false }))} m={blanco} p={[0, 7.6, -0.4]} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 5.9, 0, -1.2]}>
          <Malla g={una('torre', () => junta([caja(3, 9.4, 3, 0, 4.7, 0), caja(3.4, 0.35, 3.4, 0, 9.4, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => caja(0.7, 2.4, 0.7, a * 1.1, 10.7, b * 1.1))), caja(3.3, 0.35, 3.3, 0, 12, 0)]))} m={blanco} />
          <Malla g={una('cupula', () => new THREE.SphereGeometry(1.5, 28, 14, 0, TAU, 0, Math.PI / 2))} m={cal('#8f3a2a')} p={[0, 12.1, 0]} />
          <Malla g={una('campana', () => new THREE.LatheGeometry([[0, 0.8], [0.2, 0.78], [0.32, 0.5], [0.38, 0.2], [0.52, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 24))} m={liso('#8a6a30', 0.35, 0.8)} p={[0, 10.2, 0]} r={[0, 0, 0.12 * Math.sin(t * 1.6 + s)]} />
          <Malla g={una('cruzT', () => junta([caja(0.09, 1.1, 0.09, 0, 0.55), caja(0.6, 0.09, 0.09, 0, 0.75)]))} m={herraje} p={[0, 13.5, 0]} />
        </group>
      ))}
      <Malla g={una('cruzI', () => junta([caja(0.14, 1.5, 0.14, 0, 0.75), caja(0.9, 0.14, 0.14, 0, 1.0)]))} m={herraje} p={[0, 10.2, -0.1]} />
      {/* portada con arco */}
      <Malla g={una('arcoP', () => { const s = new THREE.Shape([[-1.9, 0], [-1.9, 2.8]].map(([a, b]) => new THREE.Vector2(a, b))); s.absarc(0, 2.8, 1.9, Math.PI, 0, true); s.lineTo(1.9, 0); s.lineTo(1.45, 0); s.lineTo(1.45, 2.8); s.absarc(0, 2.8, 1.45, 0, Math.PI, false); s.lineTo(-1.45, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 24 }); })} m={monolito('#cdbb95')} p={[0, 0, 0.05]} />
      <mesh position={[0, 0, 0.06]} material={abierta ? luzMat('#ffb056', 0.7) : liso('#120d0a', 0.9)} geometry={una('huecoP', () => { const s = new THREE.Shape([[-1.45, 0], [-1.45, 2.8]].map(([a, b]) => new THREE.Vector2(a, b))); s.absarc(0, 2.8, 1.45, Math.PI, 0, true); s.lineTo(1.45, 0); return new THREE.ShapeGeometry(s, 24); })} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.42, 0, 0.12]} rotation={[0, s * abierta * 1.9, 0]}>
          <Malla g={una('hojaP', () => junta([...Array.from({ length: 6 }, (_, i) => caja(0.22, 3.6, 0.09, 0.12 + i * 0.235, 1.8)), caja(1.4, 0.14, 0.05, 0.7, 0.6, 0.07), caja(1.4, 0.14, 0.05, 0.7, 2.6, 0.07)]))} m={madera('#80562f')} s={[-s, 1, 1]} />
        </group>
      ))}
      <Malla g={una('rosa', () => new THREE.TorusGeometry(0.85, 0.14, 12, 40))} m={monolito('#cdbb95')} p={[0, 6.1, 0.1]} />
      <mesh position={[0, 6.1, 0.08]} material={luzMat('#ffb35c', 0.8)}><circleGeometry args={[0.8, 32]} /></mesh>
      {abierta > 0 && <pointLight color="#ffb060" intensity={26 * abierta} distance={14} position={[0, 2, 1.6]} />}
    </group>
  );
};
export const Calle: React.FC<{ t: number; luces?: boolean; cerradas?: boolean; iglesia?: boolean }> = ({ t, luces = true, cerradas = false, iglesia = true }) => (
  <>
    <SueloReal radio={120} rep={40} color="#7d745c" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -14]} receiveShadow material={empMat()}><planeGeometry args={[9, 54]} /></mesh>
    {Array.from({ length: 6 }, (_, i) => [-1, 1].map((s) => {
      const [c, b] = PINTAS[(i * 2 + (s > 0 ? 3 : 0)) % 6];
      return <Fachada key={`${i}${s}`} p={[s * 3.7, 0, 4.5 - i * 6]} giro={-s * Math.PI / 2} h={3.2 + rnd(i * 3 + s) * 0.9} color={c} banda={b} luz={luces && !cerradas && (i * 3 + (s > 0 ? 1 : 0)) % 4 === 1} ventana={cerradas || (i + (s > 0 ? 1 : 0)) % 2 ? 'cerrada' : 'abierta'} puerta={['#8d6a48', '#5f7a72', '#6d4a34'][(i + (s > 0 ? 2 : 0)) % 3]} />;
    }))}
    {luces && [[-1, 1.5], [1, -4.5], [-1, -10.5], [1, -16.5]].map(([s, z], i) => <group key={i} position={[s * 3.68, 2.75, z]} rotation={[0, -s * Math.PI / 2, 0]}><Farol p={[0, 0, 0.55]} t={t + i} luz={i < 3 ? 7 : 0} /></group>)}
    {iglesia && <Iglesia p={[0, 0, -36]} t={t} />}
    <Cerros />
    <LunaLlena />
    <Bruma t={t} z0={-26} z1={-3} ancho={9} y={0.3} />
  </>
);
export const Cerros: React.FC<{ color?: string; z?: number }> = ({ color = '#33465a', z = -95 }) => (
  <>
    {[[-46, 30, 21], [8, 42, 27], [58, 34, 19]].map(([x, r, h], i) => (
      <Malla key={i} sombra={false} g={una(`cerroL${i}`, () => { const g = new THREE.ConeGeometry(1, 1, 60, 16, true); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const [a, b, c] = [p.getX(j), p.getY(j) + 0.5, p.getZ(j)]; const f = 1 + 0.16 * Math.sin(Math.atan2(c, a) * 5 + i * 2) + 0.07 * Math.sin(Math.atan2(c, a) * 13 + b * 9); p.setXYZ(j, a * f * 1.2, b ** 1.25, c * f); } g.computeVertexNormals(); return g; })} m={liso(color, 1)} p={[x, -1, z - i * 6]} s={[r, h, r * 0.7]} />
    ))}
  </>
);
const huella = () => una('huella', () => new THREE.ShapeGeometry(new THREE.Shape([[-0.03, -0.15], [0.03, -0.15], [0.036, -0.08], [0.028, -0.055], [-0.028, -0.055], [-0.036, -0.08]].map(([a, b]) => new THREE.Vector2(a, b)))));
const suela = () => una('suela', () => new THREE.CircleGeometry(1, 20).scale(0.046, 0.088, 1).translate(0, 0.055, 0));
/** pisadas mojadas de bota que aparecen solas, una por una */
const Pisadas: React.FC<{ u: number; z0: number; n?: number; ritmo?: number }> = ({ u, z0, n = 14, ritmo = 0.55 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const k = suave(u, i * ritmo, i * ritmo + 0.12);
      return k > 0 && [huella(), suela()].map((g, j) => (
        <mesh key={`${i}${j}`} geometry={g} position={[(i % 2 ? 1 : -1) * 0.13, 0.05, z0 + i * 0.52]} rotation={[-Math.PI / 2, 0, Math.PI + (i % 2 ? -0.12 : 0.12)]} scale={1.5}>
          <meshStandardMaterial color="#0b0d14" roughness={0.12} metalness={0.3} transparent opacity={0.88 * k} polygonOffset polygonOffsetFactor={-4} />
        </mesh>
      ));
    })}
  </>
);
export const Uno: React.FC<{ mov: Movimiento; ciclo: number; p: P3; giro?: number; e?: number; tono?: number }> = ({ mov, ciclo, p, giro = 0, e = 1, tono = 0 }) => <Tropa mov={mov} lod={0} ciclo={ciclo} gente={[en(p, giro, e, tono)]} />;

// ---------- trenza de crin, con listón ----------
const trenza = () =>
  una('trenza', () => {
    const g: THREE.BufferGeometry[] = [];
    for (let s = 0; s < 3; s++)
      g.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 50 }, (_, i) => { const a = (i / 49) * TAU * 3.2 + (s * TAU) / 3; const k = 1 - (i / 49) * 0.35; return V(Math.sin(a) * 0.075 * k, -i / 49, Math.sin(a * 2) * 0.04 * k); })), 110, 0.052, 8));
    g.push(new THREE.SphereGeometry(0.06, 10, 8).scale(1, 2.2, 1).translate(0, -1.08, 0));
    return junta(g);
  });
const Trenza: React.FC<{ p: P3; largo: number; e?: number; r?: P3 }> = ({ p, largo, e = 1, r }) => (
  <group position={p} rotation={r} scale={[e * largo, largo, e * largo]}>
    <Malla g={trenza()} m={liso('#1b1412', 0.55)} />
    <Malla g={una('liston', () => junta([new THREE.TorusGeometry(0.07, 0.03, 8, 20).rotateX(Math.PI / 2), new THREE.SphereGeometry(0.07, 10, 8).scale(1.5, 0.8, 0.5).translate(0.1, 0, 0.05), new THREE.SphereGeometry(0.07, 10, 8).scale(1.5, 0.8, 0.5).translate(-0.1, 0, 0.05)]))} m={liso('#d0202c', 0.5)} p={[0, -0.98, 0]} />
  </group>
);
const conTrenzas = (punto: Punto) => (
  <>
    {Array.from({ length: 8 }, (_, i) => { const k = i / 7; return [1, -1].map((s) => <Trenza key={`${i}${s}`} p={punto(3, [0.56 + k * 0.5, 0.47 + k * 0.47, s * 0.1])} largo={0.46 - k * 0.14} e={1.25} r={[-s * 0.3, 0, 0]} />); })}
    <Trenza p={punto(10, [-0.96, 0.3, 0])} largo={0.98} e={0.85} />
  </>
);
const Establo: React.FC<T> = ({ t, li }) => (
  <>
    <SueloReal radio={60} rep={26} color="#8c7450" />
    <Malla g={una('establo', () => { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 26; i++) g.push(caja(0.36, 3.4, 0.08, (i - 12.5) * 0.38, 1.7, -2.3 + rnd(i) * 0.03)); for (const x of [-4.4, -2.2, 2.2, 4.4]) g.push(caja(0.24, 3.6, 0.24, x, 1.8, 1.5), caja(0.24, 3.6, 0.24, x, 1.8, -2.1)); g.push(caja(9, 0.14, 0.12, 0, 1.2, -1.15), caja(9, 0.14, 0.12, 0, 0.7, -1.15)); g.push(caja(9.6, 0.26, 0.26, 0, 3.5, 1.5)); return junta(g); })} m={madera('#a27a50')} />
    <Malla g={una('techoE', () => caja(11, 0.12, 6.4, 0, 0, 0))} m={madera('#6b4c30')} p={[0, 3.95, -0.3]} r={[0.08, 0, 0]} />
    <Pasto n={5000} radio={5} alto={0.12} centro={[0, 0, 0]} tono={0.7} hueco={0} />
    <Animal pack="equines" k="horse" act="idle" s={t * 0.8} p={[-0.1, 0, 0]} giro={1.15} semilla={3} puesto={li === 308 ? conTrenzas : undefined} />
    <Animal pack="equines" k="grey-horse" act="idle" s={t * 0.8 + 5} p={[0.9, 0, -1.75]} giro={-0.35} semilla={4} puesto={li === 308 ? conTrenzas : undefined} />
    <group position={[0, 3.0, 1.2]}><Farol p={[0, 0, 0]} t={t} luz={9} brazo={false} e={1.3} /></group>
    <pointLight color="#ffb068" intensity={16} distance={12} position={[2.2, 2.6, 3.4]} />
    {/* sombra del visitante en la pared: solo cuando todavía es pregunta */}
    <Motas t={t} n={18} caja={[8, 3, 4]} color="#ffd9a0" e={0.05} />
    <Cerros />
  </>
);

// ---------- 1 · el Sombrerón ----------
const Sombreron: React.FC<T> = (q) => {
  const { t, u, li, x } = q;
  if (li === 306 && x > 0.47) return <Establo key="trenzas" {...q} li={308} />; // «al otro día, los caballos amanecen con trenzas»
  if (li === 307 || li === 308) return <Establo {...q} />;
  if (li === 305) return (
    <>
      <SueloReal radio={200} rep={70} color="#a8a26c" />
      <Pasto n={26000} radio={16} alto={0.34} centro={[0, 0, -4]} />
      <Uno mov="peonP" ciclo={t / 5.5} p={[0, 0, 0]} giro={0.1} />
      <Selva n={26} r0={34} r1={70} hueco={0.4} />
      <Cerros color="#8d8a86" />
      <Bruma t={t} n={20} ancho={36} z0={-26} z1={-3} y={0.5} o={0.3} color="#ffe9d0" e={12} />
      <Nubes t={t} n={6} altura={36} dist={130} ancho={200} opacidad={0.8} />
    </>
  );
  if (li === 306) {
    const v = PASO_ANIMAL.equines * u;
    const giro = Math.PI * 0.96;
    const p: P3 = [Math.sin(giro) * v - 0.7, 0, Math.cos(giro) * v + 1.4];
    return (
      <>
        <Calle t={t} />
        <Animal pack="equines" k="horse" act="walk" s={t} p={p} giro={giro} tinte={[0.022, 0.024, 0.03]} puesto={(pt) => { const a = pt(2, [0.02, 0.36, 0]); return <group position={[0, a[1] - 0.86, a[2]]}><Uno mov="charroJ" ciclo={t / 1.15} p={[0, 0, 0]} /></group>; }} />
      </>
    );
  }
  return (
    <>
      <Calle t={t} />
      {li === 300 && <Pisadas u={u} z0={-4.4} />}
      {li === 301 && (
        <>
          <Uno mov="charroM" ciclo={(u * 0.8) / ANDA} p={[0, 0, -7.5 + u * 0.8]} />
          <Halo p={[0, 1.6, -11]} e={9} color="#9fb6ff" o={0.42} />
          <pointLight color="#a9bcff" intensity={60} distance={16} position={[0, 3, -10.5]} />
        </>
      )}
      {li === 302 && <><Uno mov="charroV" ciclo={t / 4.4} p={[0, 0, 0]} giro={0.12} e={1.08} /><pointLight color="#ff9a48" intensity={9} distance={7} position={[2.2, 2.0, 1.6]} /><pointLight color="#8fa8ff" intensity={14} distance={9} position={[-1.8, 2.9, -2.2]} /></>}
      {li === 303 && <><Uno mov="charroV" ciclo={t / 4.4} p={[0.4, 0, -5]} e={1.05} /><pointLight color="#ffb060" intensity={14} distance={8} position={[0.4, 3.4, -3.6]} /></>}
      {li === 304 && (
        <>
          <Uno mov="charroO" ciclo={t / 4} p={[0, 0, 0]} giro={-0.25} e={1.05} />
          <Halo p={[-0.24, 1.26, 0.62]} e={0.7 + 0.1 * Math.sin(t * 5)} color="#ffd060" o={0.6} />
          <pointLight color="#ffb040" intensity={0.8} distance={2.4} position={[-0.24, 1.5, 0.7]} />
          <pointLight color="#8fa8ff" intensity={14} distance={9} position={[1.8, 2.9, -2.2]} />
          <Motas t={t} n={16} caja={[0.7, 0.6, 0.5]} p={[-0.24, 1.2, 0.6]} color="#ffdf80" e={0.05} sube={0.25} />
        </>
      )}
    </>
  );
};

// ---------- 2 · la Tisigua ----------
const orilla = () => {
  const g = new THREE.PlaneGeometry(90, 26, 120, 40).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const borde = Math.sin(x * 0.35) * 0.7 + Math.sin(x * 0.9 + 1) * 0.3;
    p.setY(i, -0.85 * suave(-z, 10.4 + borde, 12.6 + borde) + (rnd(i * 1.7) - 0.5) * 0.04);
  }
  g.computeVertexNormals();
  return g;
};
/** el río corre de lado a lado, detrás de z = -2.5 */
export const Rio: React.FC<{ t: number; dia?: boolean }> = ({ t, dia }) => (
  <>
    <Malla g={una('orillaL', orilla)} m={liso(dia ? '#8b8a58' : '#5f6a4c', 1)} p={[0, 0, 9]} />
    <Pasto n={15000} radio={9} alto={0.3} centro={[0, 0, 6]} hueco={0} />
    <Agua t={t} tam={150} color={dia ? '#4f7f74' : '#2a5f86'} position={[0, -0.42, -60]} />
    <Malla g={una('orillaL', orilla)} m={liso(dia ? '#7d8450' : '#47583f', 1)} p={[0, 0.1, -27]} r={[0, Math.PI, 0]} />
    {Array.from({ length: 11 }, (_, i) => <ArbolBajo key={i} position={[(i - 5) * 6.2 + rnd(i) * 3, 0, -19 - rnd(i * 3) * 8]} semilla={i * 3 + 1} escala={1.5 + rnd(i * 5) * 0.7} />)}
    {[[-5.8, 1.6, 1.25], [6.4, 0.6, 1.3], [-9, 6, 1.4], [10, 5, 1.3]].map(([a, c, e], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 5 + 2} escala={e} />)}
    {Array.from({ length: 22 }, (_, i) => <Malla key={i} g={una(`canto${i % 4}`, () => { const g = new THREE.IcosahedronGeometry(1, 3); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const v = V(p.getX(j), p.getY(j), p.getZ(j)); v.multiplyScalar(1 + 0.18 * Math.sin(v.x * 3 + i) * Math.sin(v.y * 4 + v.z * 3)); p.setXYZ(j, v.x, v.y * 0.62, v.z); } g.computeVertexNormals(); return g; })} m={monolito('#a7a394')} p={[(rnd(i * 3) - 0.5) * 17, -0.28 + rnd(i * 7) * 0.1, -2.6 - rnd(i) * 1.6]} r={[0, rnd(i) * 6, 0]} s={0.2 + rnd(i * 9) ** 2 * 0.55} />)}
    {!dia && <LunaLlena p={[1.5, 21, -66]} r={3.8} />}
    {!dia && Array.from({ length: 16 }, (_, i) => <mesh key={i} position={[0.9 + Math.sin(t * 1.3 + i * 2) * 0.35, -0.33, -7 - i * 1.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.6 + i * 0.09 + 0.4 * Math.sin(t * 2 + i), 0.16]} /><meshBasicMaterial color="#e8edff" transparent opacity={0.34} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}
    {!dia && <Bruma t={t} n={16} ancho={26} z0={-14} z1={-3} y={0.1} o={0.16} e={8} />}
    {!dia && <Motas t={t} n={22} caja={[14, 2.6, 9]} p={[0, 0.3, 1]} />}
    <Cerros color={dia ? '#3b5a44' : undefined} />
  </>
);
const Pozo: React.FC<{ p: P3 }> = ({ p }) => (
  <group position={p}>
    <Malla g={una('pozo', () => { const g: THREE.BufferGeometry[] = []; for (let f = 0; f < 5; f++) for (let i = 0; i < 16; i++) { const a = ((i + (f % 2) / 2) / 16) * TAU; g.push(new THREE.BoxGeometry(0.33, 0.19, 0.24 + rnd(i + f) * 0.05).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * 0.86, 0.1 + f * 0.2, Math.sin(a) * 0.86)); } return junta(g); })} m={monolito('#c2b69a')} />
    <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.8, 32]} /><meshStandardMaterial color="#0c2230" roughness={0.05} metalness={0.4} /></mesh>
    <Malla g={una('pozoM', () => junta([caja(0.13, 2.3, 0.13, -1.05, 1.15), caja(0.13, 2.3, 0.13, 1.05, 1.15), new THREE.CylinderGeometry(0.08, 0.08, 2.3, 12).rotateZ(Math.PI / 2).translate(0, 2.0, 0)]))} m={madera('#8c6844')} />
    <Malla g={una('pozoS', () => junta([new THREE.CylinderGeometry(0.012, 0.012, 0.75, 6).translate(0, 1.62, 0), new THREE.TorusGeometry(0.09, 0.012, 6, 30).rotateY(Math.PI / 2).translate(0.04, 2.0, 0), new THREE.TorusGeometry(0.09, 0.012, 6, 30).rotateY(Math.PI / 2).translate(-0.04, 2.0, 0)]))} m={liso('#b99a64', 0.95)} />
    <Malla g={una('cubeta', () => new THREE.CylinderGeometry(0.17, 0.13, 0.28, 18, 1, true).translate(0, 1.12, 0))} m={madera('#a87c4c')} />
    <Malla g={tejado(2.8)} m={tejaMat} p={[0, 2.35, 0.1]} s={[1, 1, 0.55]} />
    <Malla g={una('pozoT', () => caja(2.7, 0.04, 1.5, 0, 0, 0))} m={madera('#8a6440')} p={[0, 2.62, -0.3]} r={[0.6, 0, 0]} />
  </group>
);
const Blanca: React.FC<{ p: P3; giro?: number; t: number; mov?: Movimiento; halo?: number }> = ({ p, giro = Math.PI, t, mov = 'sola', halo = 0.3 }) => (
  <>
    <Uno mov={mov} ciclo={t / (mov === 'peina' ? 5 : 5.5)} p={p} giro={giro} tono={2} />
    {halo > 0 && <Halo p={[p[0], p[1] + 1.1, p[2] - 0.5]} e={3.6} color="#cfdcff" o={halo} />}
    {halo > 0 && <pointLight color="#c8d6ff" intensity={9} distance={7} position={[p[0] + 1.3, p[1] + 2.2, p[2] + 1.8]} />}
  </>
);
const Tisigua: React.FC<T> = ({ t, u, li }) => {
  if (li === 315) return (
    <>
      <SueloReal radio={120} rep={50} color="#8b8c56" />
      <Pasto n={30000} radio={10} alto={0.55} centro={[0, 0, -1]} hueco={0.7} />
      <Uno mov="peonP" ciclo={t / 5.5} p={[0, 0, 0]} giro={0.15} />
      {Array.from({ length: 16 }, (_, i) => <ArbolBajo key={i} position={[(i % 2 ? 1 : -1) * (2.7 + rnd(i) * 7), 0, 1.4 - rnd(i * 3) * 13]} semilla={i * 3 + 1} escala={0.8 + rnd(i * 5) * 0.7} />)}
      <Bruma t={t} n={18} ancho={22} z0={-13} z1={-1} y={0.6} o={0.32} color="#ffeccf" e={9} />
    </>
  );
  if (li === 314) {
    const d = u * 0.62;
    return (
      <>
        <Rio t={t} />
        <Blanca p={[-0.5, 0.02, -0.6 - d * 0.55]} t={t} giro={Math.PI * 0.95} />
        <Uno mov="peonM" ciclo={d / ANDA} p={[0.7, 0, 2.2 - d]} giro={Math.PI * 0.94} />
        <pointLight color="#ffa24a" intensity={8} distance={6} position={[1.1, 1.0, 1.7 - d]} />
      </>
    );
  }
  if (li === 316) return (
    <>
      <Rio t={t} />
      {/* sabinos viejos en la orilla */}
      {[[-2.7, -1.5, 1.15], [3.0, -1.9, 1.25]].map(([a, c, e], i) => <TroncoViejo key={i} p={[a, -0.3, c]} e={e} s={i} />)}
      <Blanca p={[0.2, -0.05, -2.2]} t={t} />
    </>
  );
  return (
    <>
      <Rio t={t} />
      {li === 312 && <Pozo p={[0, 0, 0]} />}
      {li === 311 && <Blanca p={[0, 0, 0]} t={t} />}
      {li === 313 && <Blanca p={[0, 0, 0]} t={t} halo={0.4} />}
      {li === 310 && <Ondas u={u} p={[-0.8, -0.3, -5.2]} />}
    </>
  );
};
/** ondas en el agua, como si alguien la hubiera tocado */
const Ondas: React.FC<{ u: number; p: P3 }> = ({ u, p }) => (
  <group position={p} rotation={[-Math.PI / 2, 0, 0]}>
    {[0, 1, 2, 3].map((i) => { const k = ((u * 0.42 + i / 4) % 1); return <mesh key={i} scale={0.2 + k * 2.6}><ringGeometry args={[0.93, 1, 64]} /><meshBasicMaterial color="#dfe8ff" transparent opacity={0.65 * (1 - k)} depthWrite={false} /></mesh>; })}
  </group>
);
const troncoGeo = (s: number, h: number, r: number, aletas: number, sale: number) => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 96, 40, true).translate(0, 0.5, 0);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [a, y] = [Math.atan2(p.getZ(i), p.getX(i)), p.getY(i)];
    const raiz = Math.exp(-y * h * 0.62) * sale * Math.max(0, Math.cos(a * aletas + s)) ** 3;
    const R = r * (1 - 0.28 * y) * (1 + 0.05 * Math.sin(a * 9 + y * 6 + s) + 0.03 * Math.sin(a * 21 - y * 11)) + raiz + 0.3 * r * Math.max(0, y - 0.86) * 7;
    p.setXYZ(i, Math.cos(a) * R + 0.12 * Math.sin(y * 3 + s), y * h, Math.sin(a) * R);
    uv.setXY(i, (a / TAU) * 5, (y * h) / 2.2);
  }
  g.computeVertexNormals();
  return g;
};
const TroncoViejo: React.FC<{ p: P3; e?: number; s: number }> = ({ p, e = 1, s }) => (
  <group position={p} scale={e}>
    <Malla g={una(`sabino${s}`, () => troncoGeo(s * 2 + 1, 5.2, 0.62, 7, 0.7))} m={madera('#a58c72')} />
    {[[-1.2, 0.4], [1.3, -0.2], [0.1, -1.0], [0, 0.9]].map(([a, c], i) => <ArbolBajo key={i} position={[a, 4.2 + i * 0.35, c]} semilla={i * 2 + s + 1} escala={0.85} />)}
  </group>
);

// ---------- 3 · la carreta de San Pascual ----------
const ruedaGeo = () =>
  una('ruedaC', () => {
    const g: THREE.BufferGeometry[] = [new THREE.TorusGeometry(0.72, 0.075, 10, 56), new THREE.CylinderGeometry(0.13, 0.13, 0.34, 18).rotateX(Math.PI / 2)];
    for (let i = 0; i < 10; i++) g.push(new THREE.CylinderGeometry(0.03, 0.04, 0.68, 8).translate(0, 0.36, 0).rotateZ((i / 10) * TAU));
    return junta(g);
  });
/** el frente mira a +z; `d` son los metros rodados */
const Carreta: React.FC<{ t: number; d: number; p: P3 }> = ({ t, d, p }) => (
  <group position={p}>
    <group position={[0, 0.02 * Math.abs(Math.sin(d * 4)), 0]} rotation={[0.012 * Math.sin(d * 5), 0, 0.018 * Math.sin(d * 3.3)]}>
      {[-1, 1].map((s) => <group key={s} position={[s * 0.86, 0.795, 0]} rotation={[0, Math.PI / 2, 0]}><group rotation={[0, 0, -d / 0.795]}><Malla g={ruedaGeo()} m={madera('#93704e')} /></group></group>)}
      <Malla g={una('cajaC', () => { const g: THREE.BufferGeometry[] = [caja(0.1, 0.1, 1.7, 0, 0.8, 0).rotateY(Math.PI / 2)]; for (let i = 0; i < 7; i++) g.push(caja(0.18, 0.06, 2.3, (i - 3) * 0.19, 0.95, -0.1)); for (const s of [-1, 1]) { g.push(caja(0.07, 0.09, 4.0, s * 0.42, 0.88, 0.7), caja(0.06, 0.08, 2.3, s * 0.67, 1.52, -0.1), caja(0.05, 0.07, 2.3, s * 0.67, 1.24, -0.1)); for (let i = 0; i < 6; i++) g.push(caja(0.05, 0.62, 0.05, s * 0.67, 1.24, -1.18 + i * 0.44)); } for (let i = 0; i < 4; i++) g.push(caja(0.05, 0.62, 0.05, -0.5 + i * 0.33, 1.24, -1.22)); g.push(caja(1.4, 0.08, 0.06, 0, 1.52, -1.22), caja(1.1, 0.08, 0.08, 0, 0.92, 2.6)); return junta(g); })} m={madera('#a98660')} />
      {[-1, 1].map((s) => <group key={s} position={[s * 0.67, 1.9, 1.0]}><Farol p={[0, 0, 0]} t={t + s} luz={s > 0 ? 5 : 0} brazo={false} e={0.9} /></group>)}
      <Malla g={una('postesF', () => junta([caja(0.04, 0.6, 0.04, -0.67, 1.75, 1.0), caja(0.04, 0.6, 0.04, 0.67, 1.75, 1.0)]))} m={herraje} />
      {/* flores blancas y velas para el alma */}
      {Array.from({ length: 46 }, (_, i) => <Malla key={i} g={una('florC', florBlanca)} m={liso(i % 3 ? '#f6f1e4' : '#f0b030', 0.8)} p={[(rnd(i) - 0.5) * 1.1, 1.02 + rnd(i * 3) * 0.12, -1.0 + rnd(i * 5) * 1.8]} r={[rnd(i) - 0.5, rnd(i * 7) * 6, rnd(i * 9) - 0.5]} s={0.09 + rnd(i * 11) * 0.05} />)}
    </group>
  </group>
);
const florBlanca = () => {
  const g: THREE.BufferGeometry[] = [new THREE.SphereGeometry(0.22, 10, 8)];
  for (let i = 0; i < 6; i++) g.push(new THREE.SphereGeometry(0.5, 10, 6).scale(0.55, 0.14, 1).translate(0, 0, 0.62).rotateX(-0.35).rotateY((i / 6) * TAU));
  return junta(g);
};
const Cortejo: React.FC<{ t: number; d: number; p: P3; quieto?: boolean }> = ({ t, d, p, quieto }) => (
  <group position={p}>
    <Uno mov="guia" ciclo={quieto ? 0.06 : d / (0.72 * 1)} p={[0, 0, 0]} />
    <Carreta t={t} d={d} p={[-0.22, 0, -4.0]} />
  </group>
);
const Carretas: React.FC<T> = ({ t, u, li }) => {
  if (li === 324) return <Frio t={t} u={u} />;
  if (li === 320 || li === 326) return (
    <>
      <SueloReal radio={60} rep={26} color="#6d6654" />
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.03, 4]} receiveShadow material={empMat()}><planeGeometry args={[9, 54]} /></mesh>
      {[-6, 0, 6].map((a, i) => <Fachada key={a} p={[a, 0, 0]} h={3.5 + (i % 2) * 0.35} color={PINTAS[[2, 0, 3][i]][0]} banda={PINTAS[[2, 0, 3][i]][1]} luz={li === 320 && i === 1} ventana={li === 326 ? 'cerrada' : 'abierta'} puerta={['#5f7a72', '#8d6a48', '#6d4a34'][i]} />)}
      <Farol p={[0, 2.9, 0.62]} t={t} luz={10} />
      <Bruma t={t} n={16} ancho={14} z0={0.8} z1={4} y={0.2} o={0.14} e={4} />
      <LunaLlena p={[-10, 24, -60]} />
    </>
  );
  if (li === 322) {
    const d = u * 0.5;
    return (
      <>
        <SueloReal radio={120} rep={40} color="#6d6654" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 8]} receiveShadow material={empMat()}><planeGeometry args={[30, 54]} /></mesh>
        <Iglesia p={[0, 0, -4]} t={t} abierta={suave(u, 0.2, 1.8)} />
        <Cortejo t={t} d={d} p={[0, 0, 0.6 + d]} />
        {[-1, 1].map((s) => <group key={s} position={[s * 8.6, 0, 1]} rotation={[0, -s * 0.5, 0]}><Fachada p={[s * 3, 0, 0]} color={PINTAS[s > 0 ? 1 : 3][0]} banda={PINTAS[s > 0 ? 1 : 3][1]} ventana="cerrada" /></group>)}
        <Bruma t={t} n={20} ancho={20} z0={-3} z1={5} y={0.2} o={0.16} e={5} />
        <LunaLlena p={[14, 30, -70]} />
        <Cerros />
      </>
    );
  }
  if (li === 325) return (
    <>
      <SueloReal radio={60} rep={26} color="#6d6654" />
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.03, 2]} receiveShadow material={empMat()}><planeGeometry args={[9, 54]} /></mesh>
      {[-6, 0, 6].map((a, i) => <Fachada key={a} p={[a, 0, -2.2]} color={PINTAS[[4, 1, 0][i]][0]} banda={PINTAS[[4, 1, 0][i]][1]} luz={i === 1} ventana={i === 1 ? 'abierta' : 'cerrada'} />)}
      <group rotation={[0, Math.PI / 2, 0]} position={[1.75, 0, 0.6]}><Cortejo t={t} d={0} p={[0, 0, 0]} quieto /></group>
      {/* el alma sale de la casa y sube a la carreta */}
      {(() => { const k = suave(u, 0.6, 4.2); const p: P3 = [-1.44 + (-1.7 + 1.44) * k, 1.3 + Math.sin(k * Math.PI) * 1.1 + 0.3 * k, -1.7 + 2.1 * k]; return <><Halo p={p} e={1.5 + 0.15 * Math.sin(t * 4)} color="#d6f0ff" o={0.95} /><Halo p={p} e={0.5} color="#ffffff" o={1} /><pointLight color="#cfeaff" intensity={9} distance={6} position={p} /><Motas t={t} n={14} caja={[0.8, 0.9, 0.6]} p={[p[0], p[1] - 0.4, p[2]]} color="#d6f0ff" e={0.07} sube={0.3} /></>; })()}
      <Bruma t={t} n={16} ancho={14} z0={-1} z1={4} y={0.2} o={0.13} e={4} />
      <LunaLlena p={[-10, 24, -60]} />
    </>
  );
  // 321 y 323: el cortejo por la calle
  const d = u * 0.46;
  return (
    <>
      <Calle t={t} cerradas />
      <Cortejo t={t} d={d} p={[0, 0, (li === 323 ? -1.4 : 0.6) + d]} />
      <Halo p={[0, 1.7, -9]} e={8} color="#9fc4ff" o={0.35} />
      <pointLight color="#a9c8ff" intensity={li === 323 ? 10 : 18} distance={8} position={[1.6, 2.4, (li === 323 ? 0.8 : 2.8) + d]} />
      <Bruma t={t} n={18} ancho={6} z0={-6} z1={2} y={0.1} o={0.16} e={3.4} />
    </>
  );
};
const escarcha = () =>
  tex('escarcha', 512, 512, (g) => {
    const rama = (x: number, y: number, a: number, l: number, n: number) => {
      const [X, Y] = [x + Math.cos(a) * l, y + Math.sin(a) * l];
      g.lineWidth = n * 0.55;
      g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
      if (n > 1) for (let i = 1; i < 6; i++) for (const s of [-1, 1]) rama(x + ((X - x) * i) / 6, y + ((Y - y) * i) / 6, a + s * 1.02, l * 0.36 * (1 - i / 9), n - 1);
    };
    g.strokeStyle = 'rgba(235,246,255,.85)';
    for (let i = 0; i < 17; i++) rama((i + rnd(i)) * 31, 512, -Math.PI / 2 + (rnd(i * 3) - 0.5) * 1.1, 190 + rnd(i * 5) * 260, 4);
    const q = g.createLinearGradient(0, 512, 0, 120);
    q.addColorStop(0, 'rgba(225,240,255,.75)');
    q.addColorStop(1, 'rgba(225,240,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 512);
  });
/** dentro de la casa: el frío entra por debajo de la puerta */
const Frio: React.FC<{ t: number; u: number }> = ({ t, u }) => {
  const k = suave(u, 0.6, 4.6);
  const vela = 1 - 0.55 * k + 0.12 * Math.sin(t * 13) * (0.4 + k);
  return (
    <>
      <Malla g={una('cuartoP', () => junta([caja(3.4, 3.4, 0.2, -2.42, 1.7, -0.1), caja(3.4, 3.4, 0.2, 2.42, 1.7, -0.1), caja(1.5, 1.0, 0.2, 0, 2.92, -0.1), caja(0.2, 3.4, 7, -3.2, 1.7, 3), caja(0.2, 3.4, 7, 3.2, 1.7, 3)]))} m={cal('#d9c6a2')} />
      <Malla g={una('pisoP', () => { const g: THREE.BufferGeometry[] = []; for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) g.push(caja(0.385, 0.05, 0.385, (i - 8.5) * 0.4, -0.025 + rnd(i * 7 + j) * 0.006, j * 0.4)); return junta(g); })} m={monolito('#b0603c')} />
      <Malla g={marcoGeo(1.26, 2.3)} m={madera('#8a6440')} p={[0, 0, 0.02]} />
      <Malla g={puertaGeo()} m={madera('#a87d52')} p={[0, 0.07, -0.02]} />
      <Malla g={una('tranca', () => junta([caja(1.9, 0.13, 0.09, 0, 1.45, 0.16)]))} m={madera('#6f4c2e')} />
      <mesh position={[0, 0.03, -0.12]} material={luzMat('#a9d0ff', 1.4)}><planeGeometry args={[1.26, 0.12]} /></mesh>
      <mesh position={[0, 0.62 * k, 0.085]} scale={[1, Math.max(0.01, k), 1]}><planeGeometry args={[1.26, 1.24]} /><meshBasicMaterial map={escarcha()} transparent opacity={0.85 * k} depthWrite={false} toneMapped={false} /></mesh>
      <mesh position={[0, 0.012, 0.1 + 0.95 * k]} rotation={[-Math.PI / 2, 0, Math.PI]} scale={[1, Math.max(0.01, k), 1]}><planeGeometry args={[2.2, 1.9]} /><meshBasicMaterial map={escarcha()} transparent opacity={0.8 * k} depthWrite={false} toneMapped={false} /></mesh>
      <Bruma t={t * 3} n={20} ancho={3.4} z0={0.15} z1={0.5 + 2.2 * k} y={0.02} o={0.1 + 0.3 * k} e={1.3} color="#dbeaff" />
      <pointLight color="#8fc0ff" intensity={7 + 7 * k} distance={5} position={[0, 0.25, 0.5]} />
      {/* vela sobre un banco */}
      <group position={[1.35, 0, 0.75]}>
        <Malla g={una('banco', () => junta([caja(0.75, 0.07, 0.5, 0, 0.62), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => caja(0.06, 0.6, 0.06, a * 0.3, 0.3, b * 0.18)))]))} m={madera('#a07a50')} />
        <Malla g={una('velaL', () => new THREE.CylinderGeometry(0.045, 0.05, 0.3, 18).translate(0, 0.8, 0))} m={liso('#f0e6c8', 0.5)} />
        <mesh position={[0.02 * Math.sin(t * 9) - 0.03 * k, 1.02, 0]} scale={[0.024, 0.07 * vela, 0.024]} material={luzMat('#ffc060', 2)}><sphereGeometry args={[1, 14, 12]} /></mesh>
        <Halo p={[0, 1.02, 0]} e={1.1 * vela} o={0.8} />
        <pointLight color="#ffa850" intensity={9 * vela} distance={7} position={[-0.1, 1.25, 0.25]} castShadow={false} />
      </group>
    </>
  );
};

// ---------- 4 · la cueva de Mactumatzá ----------
const penaGeo = (hueco: boolean) => {
  const g = new THREE.PlaneGeometry(34, 17, 220, 120);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const n = (x: number, y: number) => Math.sin(x * 0.7 + Math.sin(y * 0.9)) * 0.7 + Math.sin(x * 1.9 + y * 1.3) * 0.32 + Math.sin(x * 4.3 - y * 3.1) * 0.12 + Math.abs(Math.sin(y * 2.2 + Math.sin(x * 0.8))) * 0.4;
  const boca = new Set<number>();
  for (let i = 0; i < p.count; i++) {
    let [x, y] = [p.getX(i), p.getY(i) + 7.6];
    let z = n(x, y) - y * 0.28 - (x * x) * 0.008;
    if (hueco) {
      // boca de la cueva: arco de 3.4 m de ancho y 3.5 de alto
      const d = Math.hypot(x / 1.7, Math.max(0, y - 1.7) / 1.85);
      const dentro = y < 1.7 ? Math.abs(x) / 1.7 : d;
      if (dentro < 1) { if (dentro < 0.93) boca.add(i); const k = 1 / Math.max(dentro, 0.05); x = y < 1.7 ? Math.sign(x || 1) * 1.7 : x * k; if (y >= 1.7) y = 1.7 + (y - 1.7) * k; z -= 2.2 * (1 - dentro); }
      else z += 0.55 * Math.exp(-((dentro - 1) ** 2) * 14);
    }
    p.setXYZ(i, x, y, z);
    uv.setXY(i, x / 5, y / 5);
  }
  if (hueco) {
    const t = Array.from(g.index!.array);
    g.setIndex(t.filter((_, i) => { const b = i - (i % 3); return !(boca.has(t[b]) && boca.has(t[b + 1]) && boca.has(t[b + 2])); }));
  }
  g.computeVertexNormals();
  return g;
};
const Pena: React.FC<{ hueco?: boolean; dia?: boolean }> = ({ hueco = true, dia }) => (
  <>
    <SueloReal radio={90} rep={36} color={dia ? '#93945e' : '#6b7050'} />
    <Pasto n={14000} radio={hueco ? 7 : 9} alto={0.2} centro={[0, 0, hueco ? 8.4 : 5]} hueco={0} />
    <Malla g={una(`pena${hueco}`, () => penaGeo(hueco))} m={monolito(dia ? '#d2c6ac' : '#b9b4a8')} p={[0, 0, 0]} />
    {[[-7.3, 0.6, 1.2], [7.5, 0.8, 1.3], [-9.6, 3, 1.4], [10, 2.6, 1.4]].map(([a, c, e], i) => <ArbolBajo key={i} position={[a, 0, c]} semilla={i * 3 + 2} escala={e} />)}
    {[-7, -3.4, 0.4, 3.8, 7.6].map((a, i) => <ArbolBajo key={i} position={[a, 7.6 + rnd(i) * 1.6, hueco ? -7.5 : -4.6]} semilla={i * 5 + 1} escala={0.9} />)}
  </>
);
const Mactumatza: React.FC<T> = ({ t, u, li }) => {
  if (li === 331) return (
    <>
      <SueloReal radio={260} rep={90} color="#a39a68" />
      <Malla g={una('cerroM', () => { const g = new THREE.PlaneGeometry(130, 60, 240, 110).rotateX(-Math.PI / 2); const p = g.attributes.position; const c: number[] = []; for (let i = 0; i < p.count; i++) { const [x, z] = [p.getX(i), p.getZ(i)]; const d = Math.hypot(x / 52, z / 24); const y = 22 * Math.max(0, 1 - d) ** 0.75 * (1 + 0.1 * Math.sin(x * 0.22) + 0.05 * Math.sin(x * 0.7 + z * 0.4)) + (rnd(i * 1.3) - 0.5) * 0.3; p.setY(i, y); const k = rnd(i * 2.1); const risco = y > 15 && y < 18.5; c.push(...(risco ? [0.3, 0.25, 0.17] : [0.05 + k * 0.04, 0.09 + k * 0.05, 0.03 + k * 0.02])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; })} m={(mats.cerroM ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))} p={[0, -0.3, -26]} />
      {Array.from({ length: 150 }, (_, i) => { const [x, z] = [(rnd(i) - 0.5) * 84, -16 - rnd(i * 3) * 18]; const d = Math.hypot(x / 52, (z + 26) / 24); const y = 22 * Math.max(0, 1 - d) ** 0.75; return y < 15 && <ArbolBajo key={i} position={[x, y - 0.3, z]} semilla={i} escala={0.5 + rnd(i * 5) * 0.3} />; })}
      {Array.from({ length: 34 }, (_, i) => <Fachada key={i} p={[(i % 12 - 5.5) * 6.6 + rnd(i) * 1.5, 0, 6 + Math.floor(i / 12) * 7]} giro={(rnd(i * 3) - 0.5) * 0.3} color={PINTAS[i % 6][0]} banda={PINTAS[i % 6][1]} luz={i % 3 === 0} />)}
      {Array.from({ length: 14 }, (_, i) => <ArbolBajo key={i} position={[(rnd(i * 7) - 0.5) * 70, 0, 4 + rnd(i * 9) * 16]} semilla={i * 2 + 1} escala={0.9} />)}
      <Nubes t={t} n={8} altura={48} dist={150} ancho={230} opacidad={0.85} />
    </>
  );
  if (li === 332) return (
    <>
      <Pena hueco={false} dia />
      {/* enredaderas que tapan la peña */}
      {Array.from({ length: 24 }, (_, i) => <ArbolBajo key={i} position={[(rnd(i) - 0.5) * 11, -0.2 + rnd(i * 3) * 0.2, 1.6 + rnd(i * 5) * 1.0]} semilla={i * 3} escala={0.28 + rnd(i * 7) * 0.2} />)}
      <Nubes t={t} n={6} altura={40} dist={130} ancho={200} opacidad={0.85} />
    </>
  );
  if (li === 334 || li === 335) return <Adentro t={t} li={li} />;
  // 330 abierta; 333 se abre; 336 se cierra
  const abre = li === 333 ? suave(u, 0.9, 2.8) : li === 336 ? 1 - 0.72 * suave(u, 1.2, 5.5) : 1;
  const luz = abre * (0.92 + 0.08 * Math.sin(t * 7));
  return (
    <>
      <Pena />
      <Malla g={una('fondoCueva', () => { const g = new THREE.SphereGeometry(1, 70, 40); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); v.multiplyScalar(1 + 0.07 * Math.sin(v.x * 7 + v.y * 5) + 0.05 * Math.sin(v.y * 11 - v.z * 6)); p.setXYZ(i, v.x, v.y, v.z); } const ix = Array.from(g.index!.array); g.setIndex(ix.filter((_, i) => { const b = i - (i % 3); return [0, 1, 2].every((k) => p.getZ(ix[b + k]) < 0.72); })); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 4); g.computeVertexNormals(); return g; })} m={monolito('#8f6f4e')} p={[0, 1.4, -5.2]} s={[5.2, 4.3, 5.4]} />
      <Malla g={una('pisoCueva', () => { const g = new THREE.PlaneGeometry(9, 12, 20, 20).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 5); return g; })} m={monolito('#9c8161')} p={[0, 0.03, -4.1]} />
      {[-1, 1].map((s) => <Fuego key={s} t={t + s} position={[s * 1.75, 0.3, -6.4]} escala={0.6} n={8} luz={0} />)}
      <pointLight color="#ff9a3c" intensity={30 * luz} distance={11} decay={1.7} position={[0, 1.4, -6.2]} />
      <pointLight color="#ffb866" intensity={11 * luz} distance={7} decay={1.7} position={[0.5, 2.9, -2.6]} />
      {abre > 0.4 && li !== 336 && <><Papel t={t} a={[-1.75, 2.95, -2.1]} b={[1.75, 2.95, -2.1]} /><Papel t={t + 2} a={[-2.3, 3.2, -3.9]} b={[2.3, 3.2, -3.9]} n={14} /></>}
      {li !== 336 && <group position={[0, 0.03, -3.4]} scale={[0.74, 0.95, 0.9]}><Mesa /></group>}
      {/* las dos hojas de piedra */}
      {[-1, 1].map((s) => <Malla key={s} g={una('hojaM', () => { const g = new THREE.BoxGeometry(2.0, 4.0, 0.7, 14, 22, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.12 * Math.sin(p.getX(i) * 4 + p.getY(i) * 2.4) + 0.06 * Math.sin(p.getY(i) * 7)); g.computeVertexNormals(); return g; })} m={monolito('#aaa394')} p={[s * (0.98 + 1.75 * abre), 1.85, -1.15]} />)}
      <Halo p={[0, 1.8, -0.2]} e={6 * abre} o={0.14 * luz} />
      <pointLight color="#ffa844" intensity={13 * luz} distance={14} decay={1.6} position={[0, 2.2, 1.6]} />
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[(i - 2) * 0.5, 1.5, 1.8]} rotation={[-0.5, (i - 2) * 0.24, 0]}><planeGeometry args={[0.35 + rnd(i) * 0.4, 6]} /><meshBasicMaterial map={velo()} color="#ffc878" transparent opacity={0.07 * luz} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh>)}
      <Motas t={t} n={30} caja={[5, 3.6, 5]} p={[0, 0.2, 2]} color="#ffd28a" e={0.08} sube={0.08} />
      {li !== 336 && abre > 0.45 && ([[-1.15, -3.75, 'peonF', 0.1, 0.45], [-0.35, -4.15, 'presume', 0.35, 0.15], [0.45, -4.0, 'peonF', 0.62, -0.25], [1.2, -3.7, 'presume', 0.8, -0.5], [-1.32, -2.05, 'peonP', 0.2, 1.1]] as [number, number, Movimiento, number, number][]).map(([a, c, m, f, g], i) => <Uno key={i} mov={m} ciclo={t / (2.9 + i * 0.27) + f} p={[a, 0.03, c]} giro={g} tono={i + 1} />)}
      {li === 336 && <><Uno mov="peonM" ciclo={(u * 0.9) / ANDA} p={[0.1, 0, -0.9 + u * 0.9]} giro={0} /></>}
      <LunaLlena p={[-12, 27, -40]} r={2.6} />
    </>
  );
};
const PLATOS = ['#e0b040', '#c0402c', '#6a9a3c', '#d88a3a', '#7a3a24', '#f0e2b8'];
/** mesa con comida (4.2 m de largo, centro en z 0.5) */
const Mesa: React.FC = () => (
  <>
        <Malla g={una('mesaL', () => junta([caja(4.2, 0.09, 1.25, 0, 0.82), ...[-1.8, 0, 1.8].flatMap((a) => [-0.45, 0.45].map((b) => caja(0.12, 0.8, 0.12, a, 0.4, b)))]))} m={madera('#a77a4c')} p={[0, 0, 0.5]} />
        <Malla g={una('mantel', () => caja(4.24, 0.012, 0.6, 0, 0.872))} m={liso('#e9dfc6', 0.95)} p={[0, 0, 0.5]} />
        <Malla g={una('mantelB', () => junta([caja(4.25, 0.014, 0.05, 0, 0.873, 0.24), caja(4.25, 0.014, 0.05, 0, 0.873, -0.24)]))} m={liso('#b3322a', 0.9)} p={[0, 0, 0.5]} />
        {Array.from({ length: 12 }, (_, i) => {
          const [a, c] = [-1.85 + (i % 6) * 0.74, i < 6 ? 0.78 : 0.24];
          return (
            <group key={i} position={[a, 0.88, c]}>
              <Malla g={una('platoL', () => new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.2, 0.05], [0.235, 0.085], [0.22, 0.085], [0.12, 0.025], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 32))} m={liso('#9a5230', 0.6)} />
              {i % 4 === 1 ? Array.from({ length: 5 }, (_, j) => <Malla key={j} g={una('tortilla', () => new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24))} m={liso('#e8cf92', 0.9)} p={[rnd(j) * 0.02, 0.04 + j * 0.013, rnd(j * 3) * 0.02]} />)
                : i % 4 === 3 ? Array.from({ length: 4 }, (_, j) => <Malla key={j} g={una('tamal', () => new THREE.CapsuleGeometry(0.036, 0.14, 6, 12).rotateZ(Math.PI / 2))} m={liso('#7f9440', 0.85)} p={[(j % 2) * 0.04 - 0.02, 0.06 + Math.floor(j / 2) * 0.055, (j % 2) * 0.09 - 0.045]} r={[0, 0.3 * (j - 1.5), 0]} />)
                : Array.from({ length: 15 }, (_, j) => <Malla key={j} g={una('frutaL', () => new THREE.SphereGeometry(0.05, 14, 10))} m={liso(PLATOS[(i * 2 + (j % 2)) % 6], 0.5)} p={[Math.cos(j * 2.4) * 0.03 * Math.sqrt(j), 0.07 + (15 - j) * 0.006, Math.sin(j * 2.4) * 0.03 * Math.sqrt(j)]} />)}
            </group>
          );
        })}
        {[-1.5, 0.1, 1.55].map((a, i) => <Malla key={i} g={una('jarro', () => new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.15, 0.09], [0.14, 0.2], [0.08, 0.28], [0.095, 0.34], [0.08, 0.34], [0.065, 0.28], [0, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 28))} m={liso(['#8c3f22', '#3f6a5c', '#8c3f22'][i], 0.45)} p={[a, 0.88, 0.5]} />)}
  </>
);
/** papel picado: una tira colgada de a hasta b */
const Papel: React.FC<{ a: P3; b: P3; t: number; n?: number; cae?: number }> = ({ a, b, t, n = 11, cae = 0.28 }) => {
  const pt = (k: number) => V(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - cae * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k);
  const giro = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  return (
    <>
      <Malla g={una(`hilo${a}${b}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => pt(i / 8))), 40, 0.006, 6))} m={liso('#e9dfc6', 0.9)} />
      {Array.from({ length: n }, (_, i) => { const c = pt((i + 0.5) / n); return (
        <group key={i} position={c} rotation={[0.12 * Math.sin(t * 1.7 + i * 1.3 + a[2]), giro, 0]}>
          <Malla g={una('papelito', () => { const f = new THREE.Shape(); f.moveTo(-0.11, 0); f.lineTo(0.11, 0); f.lineTo(0.11, -0.2); for (let k = 0; k < 4; k++) { const x = 0.11 - k * 0.055; f.quadraticCurveTo(x - 0.0275, -0.27, x - 0.055, -0.2); } f.closePath(); const h = (x: number, y: number, r: number, k: number) => { const q = new THREE.Path(); for (let j = 0; j < k; j++) { const w = (j / k) * TAU; q[j ? 'lineTo' : 'moveTo'](x + Math.cos(w) * r, y + Math.sin(w) * r); } q.closePath(); f.holes.push(q); }; h(0, -0.1, 0.034, 6); for (const [x, y] of [[-0.07, -0.05], [0.07, -0.05], [-0.07, -0.15], [0.07, -0.15]]) h(x, y, 0.016, 4); return new THREE.ShapeGeometry(f); })} m={papelMat(['#e0336c', '#f2b01e', '#1f9e8a', '#7a3fb0', '#e8622a'][i % 5])} />
        </group>); })}
    </>
  );
};
const papelMat = (c: string) => (mats[`papel${c}`] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.12 }));
const Adentro: React.FC<{ t: number; li: number }> = ({ t, li }) => (
  <>
    <Malla g={una('domo', () => { const g = new THREE.SphereGeometry(8, 110, 60, 0, TAU, 0, Math.PI * 0.56); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const k = 1 + 0.07 * Math.sin(v.x * 1.7 + v.y) + 0.05 * Math.sin(v.z * 2.3 - v.y * 1.9) + 0.025 * Math.sin(v.x * 5 + v.z * 4); p.setXYZ(i, v.x * k * 1.1, v.y * k * 0.72, v.z * k); } const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 5); g.computeVertexNormals(); return g; })} m={monolito('#c9a47c')} />
    <Malla g={una('pisoC', () => { const g = new THREE.CircleGeometry(9.5, 60).rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6); return g; })} m={monolito('#a98862')} />
    {Array.from({ length: 30 }, (_, i) => { const a = rnd(i) * TAU; const d = 2.4 + rnd(i * 3) * 4.6; const h = 0.5 + rnd(i * 5) * 1.3; return <Malla key={i} g={una('estal', () => new THREE.ConeGeometry(0.16, 1, 14, 6).rotateX(Math.PI).translate(0, -0.5, 0))} m={monolito('#c9a47c')} p={[Math.cos(a) * d, 5.75 * Math.sqrt(Math.max(0.05, 1 - (d / 9) ** 2)), Math.sin(a) * d - 1]} s={[1 + h * 0.5, h, 1 + h * 0.5]} />; })}
    {[-1, 1].map((s) => <group key={s} position={[s * 3.5, 0, -2.4]}><Fuego t={t + s} position={[0, 0.35, 0]} escala={0.6} n={8} luz={26} /><Malla g={una('lenos', () => junta([0, 1, 2].map((i) => new THREE.CylinderGeometry(0.07, 0.08, 1.0, 10).rotateZ(Math.PI / 2).rotateY((i * Math.PI) / 3).translate(0, 0.12 + i * 0.05, 0))))} m={madera('#7a5434')} /></group>)}
    <pointLight color="#ffb060" intensity={34} distance={14} position={[0.6, 3.4, 3.2]} />
    <Motas t={t} n={26} caja={[8, 4, 6]} color="#ffcf80" e={0.06} />
    {li === 334 ? (
      <>
        <Mesa />
        <Papel t={t} a={[-3.2, 3.0, 0.2]} b={[3.2, 3.0, 0.2]} n={18} cae={0.4} /><Papel t={t + 3} a={[-3.6, 3.3, -2.2]} b={[3.6, 3.3, -2.2]} n={20} cae={0.45} />
        {([[-1.7, 'peonF', 0.15], [-0.6, 'presume', 0.05], [0.55, 'peonF', -0.1], [1.65, 'cura', 0]] as [number, string, number][]).map(([a, m, g], i) => <Uno key={i} mov={m === 'cura' ? 'peonF' : (m as Movimiento)} ciclo={t / 3 + i * 0.29} p={[a, 0, -0.75]} giro={g} tono={i} />)}
      </>
    ) : (
      <>
        {/* cofre, monedas y jade: nada de esto se puede sacar */}
        <Malla g={una('cofre', () => junta([caja(1.3, 0.55, 0.07, 0, 0.3, 0.36), caja(1.3, 0.55, 0.07, 0, 0.3, -0.36), caja(0.07, 0.55, 0.72, -0.62, 0.3), caja(0.07, 0.55, 0.72, 0.62, 0.3), caja(1.3, 0.06, 0.72, 0, 0.05)]))} m={madera('#9a6a3c')} />
        <Malla g={una('tapaC', () => junta([new THREE.CylinderGeometry(0.4, 0.4, 1.32, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), caja(1.3, 0.03, 0.78)]))} m={madera('#9a6a3c')} p={[0, 0.72, -0.5]} r={[-1.15, 0, 0]} />
        <Malla g={una('fleje', () => junta([-0.45, 0.45].flatMap((x) => [caja(0.07, 0.57, 0.09, x, 0.3, 0.365), caja(0.07, 0.02, 0.76, x, 0.58)]).concat([caja(0.16, 0.2, 0.05, 0, 0.45, 0.41)])))} m={liso('#a8812e', 0.35, 0.85)} />
        <Monedas />
        {Array.from({ length: 16 }, (_, i) => <Malla key={i} g={una('jadeC', () => new THREE.SphereGeometry(0.055, 16, 12))} m={liso(i % 3 ? '#2c9a68' : '#d8323a', 0.18, 0.1)} p={[(rnd(i) - 0.5) * 1.0, 0.6 + rnd(i * 5) * 0.07, (rnd(i * 3) - 0.5) * 0.5]} />)}
        {[[-1.15, 0.35], [1.2, 0.2]].map(([a, c], i) => <Malla key={i} g={una('jarroO', () => new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.22, 0.16], [0.21, 0.34], [0.12, 0.46], [0.15, 0.54], [0.13, 0.54], [0.1, 0.46], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 32))} m={liso('#e2ab3a', 0.25, 0.9)} p={[a, 0, c]} />)}
        <Halo p={[0, 0.75, 0.1]} e={2.4 + 0.15 * Math.sin(t * 3)} color="#ffd050" o={0.45} />
        <pointLight color="#ffd070" intensity={8} distance={5} position={[0, 1.5, 1.2]} />
        <Uno mov="peonP" ciclo={t / 6} p={[-0.55, 0, -1.9]} giro={0.3} />
      </>
    )}
  </>
);
const Monedas: React.FC = () => {
  const m = useMemo(() => {
    const o = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 18), liso('#f0b63c', 0.25, 0.9), 520);
    const M = new THREE.Matrix4();
    for (let i = 0; i < 520; i++) {
      const fuera = i > 340;
      const p = fuera ? V((rnd(i) - 0.5) * 2.6, 0.012 + rnd(i * 9) * 0.02, 0.5 + rnd(i * 3) * 0.6) : V((rnd(i) - 0.5) * 1.14, 0.44 + rnd(i * 9) * 0.12 + 0.1 * Math.cos((rnd(i) - 0.5) * 3), (rnd(i * 3) - 0.5) * 0.62);
      o.setMatrixAt(i, M.compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd(i * 5) - 0.5) * (fuera ? 0.2 : 1.5), 0, (rnd(i * 7) - 0.5) * (fuera ? 0.2 : 1.5))), V(1, 1, 1)));
    }
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    return o;
  }, []);
  return <primitive object={m} />;
};

// ---------- 5 · el Cadejo ----------
const Brasas: React.FC<{ punto: Punto; t: number; e?: number; color?: string }> = ({ punto, t, e = 1, color = '#ff4a12' }) => (
  <>
    {[-1, 1].map((s) => {
      const p = punto(4, [0.692, 0.156, s * 0.071]);
      return (
        <group key={s} position={p}>
          <mesh material={luzMat(color, 2.4)}><sphereGeometry args={[0.0125, 14, 12]} /></mesh>
          <Halo p={[0, 0, 0]} e={(0.24 + 0.03 * Math.sin(t * 6)) * e} color={color} o={0.95} />
        </group>
      );
    })}
  </>
);
const NEGRO: P3 = [0.09, 0.09, 0.1];
const BLANCO: P3 = [3.0, 3.0, 3.1];
const Perro: React.FC<{ t: number; negro?: boolean; act?: string; s?: number; p: P3; giro?: number; e?: number; ojos?: number; mas?: (punto: Punto) => React.ReactNode }> = ({ t, negro, act = 'walk', s = t, p, giro = 0, e = 1.28, ojos = 1, mas }) => (
  <Animal pack="predators" k="wolf" act={act} s={s} p={p} giro={giro} escala={e} tinte={negro ? NEGRO : BLANCO} semilla={negro ? 3 : 5} puesto={(pt) => <>{ojos > 0 && <Brasas punto={pt} t={t} e={ojos} color={negro ? '#ff4a12' : '#8fd8ff'} />}{mas?.(pt)}</>} />
);
const eslabon = () => una('eslabon', () => new THREE.TorusGeometry(0.036, 0.0105, 8, 18).scale(1, 1.55, 1).rotateX(Math.PI / 2));
/** cadena por una lista de puntos */
const Cadena: React.FC<{ a: THREE.Vector3[]; n: number }> = ({ a, n }) => {
  const c = new THREE.CatmullRomCurve3(a);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const [p, d] = [c.getPointAt(i / (n - 1)), c.getTangentAt(i / (n - 1))];
        const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), i % 2 ? Math.PI / 2 : 0));
        return <mesh key={i} geometry={eslabon()} material={liso('#8b8f98', 0.32, 0.85)} position={p} quaternion={q} castShadow />;
      })}
    </>
  );
};
const Camino: React.FC<{ t: number; casa?: boolean }> = ({ t, casa }) => (
  <>
    <SueloReal radio={90} rep={36} color="#5d6446" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -14]} receiveShadow geometry={una('vereda', () => { const g = new THREE.PlaneGeometry(3.4, 60, 20, 160); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + 0.12 * Math.sin(p.getY(i) * 1.3) * Math.sign(p.getX(i))) + 0.3 * Math.sin(p.getY(i) * 0.25)); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.2, uv.getY(i) * 20); return g; })} material={monolito('#a08a68')} />
    {[-1, 1].map((s) => <Pasto key={s} n={11000} radio={7.5} alto={0.42} centro={[s * 8.6, 0, -2]} hueco={0} />)}
    {Array.from({ length: 30 }, (_, i) => { const s = i % 2 ? 1 : -1; return <ArbolBajo key={i} position={[s * (4.0 + rnd(i) * 5), 0, 3 - i * 1.15]} semilla={i * 3 + 1} escala={0.95 + rnd(i * 5) * 0.6} />; })}
    {casa && <Fachada p={[0, 0, -13]} w={6} color="#e8dfc8" luz />}
    {casa && <pointLight color="#ffa850" intensity={24} distance={13} position={[0, 2, -10]} />}
    <LunaLlena p={[4, 23, -60]} />
    <Bruma t={t} n={18} ancho={12} z0={-16} z1={-1} y={0.3} o={0.15} e={6} />
    <Motas t={t} n={20} caja={[10, 2.4, 8]} p={[0, 0.3, -2]} />
  </>
);
const Cadejo: React.FC<T> = ({ t, u, li }) => {
  const dp = 0.78 * u;
  const dv = PASO_ANIMAL.predators * 1.28; // el perro va más grande, avanza más
  if (li === 340) return (
    <>
      <Camino t={t} />
      <Uno mov="peonM" ciclo={dp / ANDA} p={[0.4, 0, -3.4 + dp]} />
      <pointLight color="#ffa24a" intensity={9} distance={7} position={[0, 1.1, -2.7 + dp]} />
      <Perro t={t} negro s={(t * 0.78) / dv} p={[-0.7, 0, -6.4 + dp]} ojos={2} />
    </>
  );
  if (li === 341) return <><Camino t={t} /><Perro t={t} negro act="sit" p={[0, 0, 0]} giro={0.12} ojos={1.25} /><pointLight color="#9fb4ff" intensity={13} distance={7} position={[1.5, 1.9, 1.4]} /><pointLight color="#ff5a20" intensity={1.6} distance={2} position={[0, 0.95, 1.2]} /></>;
  if (li === 342) return <><Camino t={t} /><Perro t={t} negro p={[-2.0 + 0.62 * u, 0, -0.3]} s={(t * 0.62) / dv} giro={Math.PI / 2 - 0.25} /><pointLight color="#9fb4ff" intensity={15} distance={9} position={[1, 2.4, 2.4]} /></>;
  if (li === 343 || li === 346) return (
    <>
      <Camino t={t} />
      <Perro t={t} negro act="sit" p={[li === 346 ? -1.05 : -0.5, 0, 0]} giro={li === 346 ? 1.1 : 0.2} />
      <Perro t={t} act="sit" p={[li === 346 ? 1.05 : 0.5, 0, 0]} giro={li === 346 ? -1.1 : -0.2} ojos={0.8} />
      <pointLight color="#b8c6ff" intensity={16} distance={9} position={[0.6, 2.4, 2.6]} />
      {li === 346 && <Uno mov="peonP" ciclo={t / 6} p={[0, 0, -2.4]} />}
    </>
  );
  if (li === 344) {
    const z = -1.2 + 0.62 * u;
    return (
      <>
        <Camino t={t} />
        <Perro t={t} negro p={[0, 0, z]} s={(t * 0.62) / dv} mas={(pt) => {
          const c = V(...pt(3, [0.4, -0.1, 0]));
          const cuello = Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; const R = 0.15; return V(...pt(3, [0.43 - 0.55 * R * Math.cos(a), 0.05 + 0.84 * R * Math.cos(a), R * 0.86 * Math.sin(a)])); });
          return <><Cadena a={cuello} n={20} /><Cadena a={[c.clone().add(V(0.06, -0.08, 0)), V(0.2, 0.16, c.z - 0.25), V(0.26, 0.02, c.z - 0.7), V(0.2 + 0.05 * Math.sin(t * 2), 0.015, c.z - 1.3), V(0.34 + 0.07 * Math.sin(t * 1.6), 0.015, c.z - 2.0), V(0.2, 0.015, c.z - 2.6)]} n={48} /></>;
        }} />
        <pointLight color="#b8c6ff" intensity={15} distance={8} position={[-1.4, 2.2, z + 2.2]} />
      </>
    );
  }
  if (li === 345) return (
    <>
      <Camino t={t} casa />
      <Uno mov="peonM" ciclo={dp / ANDA} p={[-0.4, 0, 1.2 - dp]} giro={Math.PI} />
      <pointLight color="#ffa24a" intensity={9} distance={7} position={[0, 1.1, 0.6 - dp]} />
      <Perro t={t} s={(t * 0.78) / dv} p={[0.6, 0, 1.1 - dp]} giro={Math.PI} ojos={0} />
    </>
  );
  if (li === 347) return <><Camino t={t} /><Perro t={t} p={[0, 0, -2.4 + 0.62 * u]} s={(t * 0.62) / dv} ojos={0.8} /><pointLight color="#b8c6ff" intensity={14} distance={9} position={[1.4, 2.4, 1.6]} /></>;
  // 348: solo la cadena que se arrastra hacia el monte
  return (
    <>
      <Camino t={t} />
      <Cadena a={Array.from({ length: 12 }, (_, i) => { const x = 1.5 - i * 0.24 - 0.3 * u; return V(x, 0.03 + 0.012 * Math.sin(i * 2 + t * 5), -0.2 + 0.16 * Math.sin(i * 0.9 + 0.8) - i * 0.05); })} n={66} />
      <pointLight color="#b8c6ff" intensity={14} distance={7} position={[0.9, 1.8, 1.6]} />
      <Bruma t={t} n={10} ancho={5} z0={-1.4} z1={0.6} y={0.05} o={0.18} e={2.2} />
    </>
  );
};

// ---------- 6 · la Xtabay ----------
const Ceiba: React.FC<{ p?: P3 }> = ({ p = [0, 0, 0] }) => (
  <group position={p}>
    <Malla g={una('ceibaT', () => troncoGeo(0.6, 8.4, 1.15, 5, 2.1))} m={madera('#c9bda6')} />
    {Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU + 0.3; const l = 4.4 + rnd(i) * 1.2; return <Malla key={i} g={una(`ramaC${i}`, () => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 7.6, 0), V(Math.cos(a) * l * 0.5, 8.6, Math.sin(a) * l * 0.5), V(Math.cos(a) * l, 9.4 + rnd(i * 3), Math.sin(a) * l)), 20, 0.3, 10))} m={madera('#c9bda6')} />; })}
    {Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * TAU + 0.3; const l = 4.4 + rnd(i) * 1.2; return <ArbolBajo key={i} position={[Math.cos(a) * l * 0.97, 9.75 + rnd(i * 3), Math.sin(a) * l * 0.97]} semilla={i * 3 + 1} escala={0.9} />; })}
    {[[0.5, 0.3], [-0.6, 0.2], [0, -0.7]].map(([a, c], i) => <ArbolBajo key={`c${i}`} position={[a, 8.7, c]} semilla={i * 5 + 2} escala={1.05} />)}
  </group>
);
const Tzacam: React.FC<{ p: P3; e?: number }> = ({ p, e = 1 }) => {
  const [cuerpo, espinas] = useMemo(() => {
    const dedos: [THREE.Vector3, THREE.Vector3, number][] = [[V(0, 0, 0), V(0.02, 0.86, 0), 0.105], [V(0.05, 0.3, 0), V(0.4, 0.78, 0.06), 0.075], [V(-0.05, 0.24, 0), V(-0.36, 0.64, 0.08), 0.075], [V(0, 0.12, 0.05), V(0.14, 0.44, 0.34), 0.065], [V(0, 0.4, 0), V(-0.16, 0.98, -0.16), 0.07]];
    const g: THREE.BufferGeometry[] = [];
    const col: number[] = [];
    const esp: THREE.BufferGeometry[] = [];
    dedos.forEach(([a, b, r], k) => {
      const c = new THREE.QuadraticBezierCurve3(a, V((a.x + b.x * 2) / 3, a.y + (b.y - a.y) * 0.3, (a.z + b.z * 2) / 3), b);
      const q = new THREE.TubeGeometry(c, 40, r, 40);
      const P = q.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const u = Math.floor(i / 41) / 40;
        const o = c.getPointAt(u);
        const ang = ((i % 41) / 40) * TAU;
        const f = (1 + 0.17 * Math.cos(ang * 8)) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (u - 0.86) / 0.14) ** 2));
        P.setXYZ(i, o.x + (P.getX(i) - o.x) * f, o.y + (P.getY(i) - o.y) * f, o.z + (P.getZ(i) - o.z) * f);
        const v = 0.62 + 0.38 * Math.cos(ang * 8);
        col.push(0.1 + 0.08 * v, 0.24 + 0.2 * v, 0.09 + 0.08 * v);
      }
      q.computeVertexNormals();
      g.push(q);
      const fr = c.computeFrenetFrames(14);
      for (let j = 1; j < 14; j++) for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * TAU;
        const n = fr.normals[j].clone().multiplyScalar(-Math.cos(ang)).add(fr.binormals[j].clone().multiplyScalar(Math.sin(ang)));
        const base = c.getPointAt(j / 14).add(n.clone().multiplyScalar(r * 1.12));
        for (let e2 = 0; e2 < 3; e2++) {
          const d = n.clone().add(fr.tangents[j].clone().multiplyScalar((e2 - 1) * 0.6)).add(V(rnd(s + j * 3 + e2) - 0.5, rnd(s * 5 + j) - 0.5, rnd(k + e2 * 7) - 0.5).multiplyScalar(0.4)).normalize();
          esp.push(new THREE.ConeGeometry(0.0034, 0.085, 5).translate(0, 0.042, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).translate(base.x, base.y, base.z));
        }
      }
    });
    const m = mergeGeometries(g)!;
    m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return [m, junta(esp)];
  }, []);
  return (
    <group position={p} scale={e}>
      <Malla g={cuerpo} m={(mats.tzacam ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }))} />
      <Malla g={espinas} m={liso('#f0e6c4', 0.5)} />
      <Malla g={una('florTz', () => { const g: THREE.BufferGeometry[] = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) g.push(new THREE.SphereGeometry(0.1, 12, 8).scale(0.3, 0.07, 1).translate(0, 0, 0.09).rotateX(-0.4 - j * 0.38).rotateY(((i + j * 0.5) / 10) * TAU)); return junta(g); })} m={liso('#fbf4ea', 0.6)} p={[0.02, 0.87, 0]} />
    </group>
  );
};
const Xtabay: React.FC<T> = ({ t, u, li }) => {
  if (li === 350 || li === 357) return (
    <>
      <SueloReal radio={120} rep={46} color={li === 357 ? '#a39c66' : '#5f664a'} />
      <Pasto n={16000} radio={12} alto={0.26} centro={[0, 0, 3]} hueco={2.6} />
      <Ceiba />
      {li === 350 && <><Blanca p={[2.15, 0, 1.0]} giro={0.5} t={t} mov="peina" halo={0.42} /><LunaLlena p={[-13, 24, -60]} /><Bruma t={t} n={16} ancho={16} z0={-8} z1={3} y={0.2} o={0.14} e={6} /><Motas t={t} n={26} caja={[12, 4, 8]} p={[0, 0.3, 2]} /></>}
      {li === 357 && <Nubes t={t} n={7} altura={42} dist={140} ancho={210} opacidad={0.85} />}
      <Selva n={30} r0={20} r1={46} hueco={0.5} />
    </>
  );
  if (li === 351) return (
    <>
      <SueloReal radio={90} rep={36} color="#5f664a" />
      <Pasto n={14000} radio={9} alto={0.28} centro={[0, 0, 0]} hueco={0.5} />
      <Blanca p={[0, 0, 0]} t={t} giro={Math.PI - 0.35} mov="peina" halo={0.35} />
      <Selva n={26} r0={13} r1={30} hueco={0.5} />
      <LunaLlena p={[-7, 17, -46]} r={3.4} />
      <Bruma t={t} n={14} ancho={14} z0={-9} z1={-1} y={0.3} o={0.16} e={6} />
      <Motas t={t} n={20} caja={[8, 3, 5]} p={[0, 0.3, -1]} />
    </>
  );
  if (li === 356) return (
    <>
      <SueloReal radio={60} rep={26} color="#8d8260" />
      <Pasto n={5000} radio={6} alto={0.14} centro={[0, 0, -2]} hueco={0} />
      <Tzacam p={[0, 0, 0]} />
      {[[-1.7, -1.4, 0.8], [1.8, -1.9, 0.9], [-0.9, -3, 1]].map(([a, c, e], i) => <Tzacam key={i} p={[a, 0, c]} e={e} />)}
      <LunaLlena p={[3, 9, -40]} r={3} />
      <pointLight color="#d0dcff" intensity={7} distance={5} position={[1.2, 1.7, 1.5]} />
      <pointLight color="#ffb070" intensity={2.4} distance={4} position={[-1.3, 0.8, 1.0]} />
      <Selva n={20} r0={15} r1={34} hueco={0.4} />
      <Motas t={t} n={14} caja={[4, 2, 3]} p={[0, 0.2, -0.5]} />
    </>
  );
  if (li === 355) return (
    <>
      <SueloReal radio={90} rep={36} color="#8f8c58" />
      <Pasto n={16000} radio={10} alto={0.2} centro={[0, 0, -1]} hueco={1.0} />
      <Malla g={una('tumba', () => { const g = new THREE.SphereGeometry(1, 60, 24, 0, TAU, 0, Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.1 * (rnd(i * 1.7) - 0.5))); g.computeVertexNormals(); return g; })} m={monolito('#8c6844')} s={[0.72, 0.36, 1.25]} />
      <Malla g={una('cruzTu', () => junta([caja(0.11, 1.25, 0.09, 0, 0.62), caja(0.72, 0.11, 0.09, 0, 0.88)]))} m={madera('#a9835a')} p={[0, 0, -1.25]} />
      {Array.from({ length: 64 }, (_, i) => {
        const a = i * 2.4;
        const d = Math.sqrt(i / 64);
        const [x, z] = [Math.cos(a) * d * 0.72, Math.sin(a) * d * 1.2];
        const k = suave(u, 0.2 + rnd(i) * 2.2, 1.2 + rnd(i) * 2.6);
        const y = 0.36 * Math.sqrt(Math.max(0, 1 - d * d));
        const h = 0.16 + rnd(i * 5) * 0.2;
        return (
          <group key={i} position={[x, y - 0.02, z]} rotation={[(z * 0.3), 0, -x * 0.5 + 0.05 * Math.sin(t * 1.5 + i)]} scale={Math.max(0.001, k)}>
            <Malla g={una('talloF', () => junta([new THREE.CylinderGeometry(0.006, 0.009, 1, 6).translate(0, 0.5, 0)]))} m={liso('#5f8a3c', 0.8)} s={[1, h, 1]} />
            <Malla g={una('hojaF', () => junta([-1, 1].map((s) => new THREE.SphereGeometry(0.06, 10, 6).scale(0.45, 0.08, 1).translate(0, 0, 0.055).rotateX(-0.5).rotateY(s * 1.4))))} m={liso('#4f7f34', 0.75)} p={[0, h * 0.45, 0]} />
            <Malla g={una('florC', florBlanca)} m={liso('#fffaf0', 0.7)} p={[0, h, 0]} r={[0.5, i, 0]} s={0.075 + rnd(i * 7) * 0.03} />
          </group>
        );
      })}
      <Motas t={t} n={22} caja={[2.6, 1.6, 2.6]} p={[0, 0.3, 0]} color="#fff0c0" e={0.05} sube={0.16} />
      <Selva n={24} r0={14} r1={34} hueco={0.4} />
      <Bruma t={t} n={12} ancho={20} z0={-14} z1={-4} y={0.5} o={0.26} color="#ffeccf" e={9} />
    </>
  );
  // 352 a 354: el pueblo
  return (
    <>
      <SueloReal radio={120} rep={46} color="#b8a67c" />
      {[[-4.6, -4.6, 0.5], [0.2, -8, 0], [4.9, -4.8, -0.5], [-10, -9, 0.4], [10.5, -9.5, -0.4]].map(([a, c, g], i) => <Choza key={i} position={[a, 0, c]} giro={g} />)}
      <Pasto n={9000} radio={14} alto={0.18} centro={[0, 0, -8]} hueco={5} />
      {li === 352 && <><Uno mov="sola" ciclo={t / 5} p={[-0.85, 0, 0]} giro={0.25} tono={2} /><Uno mov="presume" ciclo={t / 4.5} p={[0.85, 0, 0]} giro={-0.15} tono={2} /></>}
      {li === 354 && <><Uno mov="presume" ciclo={t / 4.5} p={[0, 0, 0]} giro={0.05} tono={2} /><Uno mov="peonP" ciclo={t / 6} p={[-2.0, 0, -3.0]} giro={0.5} /></>}
      {li === 353 && (
        <>
          <Uno mov="cura" ciclo={t / 3.6} p={[0, 0, -0.7]} giro={0} tono={2} />
          {/* el enfermo, acostado en su petate */}
          <Malla g={una('petate', () => caja(2.1, 0.05, 0.95))} m={liso('#c9a860', 0.95)} p={[0.62, 0.03, 0.22]} />
          <Malla g={una('petateR', () => junta(Array.from({ length: 14 }, (_, i) => caja(0.035, 0.012, 0.95, (i - 6.5) * 0.155, 0.058))))} m={liso('#8f6a34', 0.95)} p={[0.62, 0, 0.22]} />
          <Tropa mov="peonP" lod={0} ciclo={0.02 * Math.sin(t)} gente={[{ m: new THREE.Matrix4().makeTranslation(1.62, 0.2, 0.22).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), tono: 1 }]} />
          {[[-0.6, 0.55], [-0.75, 0.2]].map(([a, c], i) => <Malla key={i} g={una('platoL', () => new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.2, 0.05], [0.235, 0.085], [0.22, 0.085], [0.12, 0.025], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 32))} m={liso(i ? '#7a3a22' : '#9a5230', 0.6)} p={[a, 0, c]} />)}
        </>
      )}
      <Selva n={26} r0={24} r1={52} hueco={0.4} />
      <Nubes t={t} n={6} altura={40} dist={130} ancho={200} opacidad={0.85} />
    </>
  );
};

export const Leyendas: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const ok = useCarga(hayPiedra, traePiedra);
  if (!ok) return null;
  const u = t - t0;
  const q = { t, u, li, x: k01(u / Math.max(0.5, t1 - t0)) };
  if (li < 310) return <Sombreron {...q} />;
  if (li < 320) return <Tisigua {...q} />;
  if (li < 330) return <Carretas {...q} />;
  if (li < 340) return <Mactumatza {...q} />;
  if (li < 350) return <Cadejo {...q} />;
  return <Xtabay {...q} />;
};
