import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Persona, Tropa } from './Gente';
import { DiscoPlumas, EscudoMaya, EstandarteMaya } from './EquipoMaya';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { staticFile } from 'remotion';
import { Casa } from './Antiguos';
import { sitio } from './Lugares';
import { Modelo, useCarga } from './ModelosReales';
import { bloque } from './Palenque';
import { rnd } from './Naturaleza';

// Lago de Atitlán a escala humana: el relieve real con sus volcanes al fondo, agua con oleaje, canoas de un solo tronco,
// templo de piedra con techo de palma, calzada de piedra y tules. Usa el lugar 'atitlan' (el episodio lo carga en `lugares`).

const ESCALA = 20; // cuánto crece la maqueta del relieve
const AQUI = [0.42, 0.2]; // punto del lago (u, v) donde queda la isla
/** El relieve real mirando al sur: el lago queda bajo el agua de la escena y los volcanes al fondo (-z). */
export const VolcanesAtitlan: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const s = sitio('atitlan');
  if (!s) return null;
  const p = s.punto(AQUI[0], AQUI[1]);
  return (
    <group position={position} rotation={[0, Math.PI, 0]} scale={ESCALA}>
      <mesh geometry={s.geo} position={[-p.x, -p.y - 0.03, -p.z]}>
        <meshStandardMaterial map={s.tex} color="#e4dfd6" roughness={1} envMapIntensity={0.15} onBeforeCompile={s.detalle} customProgramCacheKey={() => 'detalle-atitlan-lago'} />
      </mesh>
    </group>
  );
};

const reloj = { value: 0 };
/** Agua de lago: azul profundo, oleaje corto y brillo del cielo; `orilla` es la z donde empieza la tierra firme. */
export const AguaLago: React.FC<{ t: number; position: [number, number, number]; ancho: number; fondo: number }> = ({ t, position, ancho, fondo }) => {
  reloj.value = t;
  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.14, metalness: 0, envMapIntensity: 0.9, clearcoat: 0.3, clearcoatRoughness: 0.2 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = reloj;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = position.xy;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec2 vA; uniform float uT;
float ha(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ra(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(ha(i), ha(i+vec2(1,0)), f.x), mix(ha(i+vec2(0,1)), ha(i+vec2(1,1)), f.x), f.y); }
float rizo(vec2 p){ return 0.16 * sin(p.y * 0.8 + p.x * 0.25 + uT * 0.9 + 2.0 * ra(p * 0.15)) + 0.38 * ra(p * 0.75 + vec2(uT * 0.3, uT * 0.22)) + 0.2 * ra(p * 1.9 - vec2(uT * 0.45, uT * 0.3)) + 0.08 * ra(p * 4.6 + vec2(uT * 0.6, 0.0)); }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
float dA = ${(fondo / 2).toFixed(1)} + vA.y;
float hA = smoothstep(0.0, 26.0, dA + 3.0 * ra(vA * 0.2));
vec3 cA = mix(vec3(0.09, 0.30, 0.31), vec3(0.018, 0.105, 0.19), hA) * (0.82 + 0.4 * ra(vA * 0.06 + uT * 0.02));
float eA = smoothstep(1.1, 0.1, dA + 0.7 * ra(vec2(vA.x * 0.7, uT * 0.4))) * (0.35 + 0.5 * ra(vA * 3.0 + uT * 0.3));
diffuseColor.rgb = mix(cA, vec3(0.86, 0.92, 0.92), clamp(eA, 0.0, 0.8));`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
{ float e = 0.12; float lejos = 1.0 / (1.0 + 0.025 * length(vViewPosition));
  float a0 = rizo(vA); vec2 gA = vec2(rizo(vA + vec2(e, 0.0)) - a0, rizo(vA + vec2(0.0, e)) - a0) / e;
  normal = normalize((viewMatrix * vec4(normalize(vec3(-gA.x * 0.5 * lejos, 1.0, gA.y * 0.5 * lejos)), 0.0)).xyz); }`,
        );
    };
    return m;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[position[0], position[1], position[2] - fondo / 2]} material={mat} receiveShadow>
      <planeGeometry args={[ancho, fondo]} />
    </mesh>
  );
};

// ---------- canoas de un solo tronco ----------
const vetas = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8a6240';
  g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 260; i++) {
    const y = rnd(i * 3) * 128;
    g.strokeStyle = rnd(i) > 0.45 ? `rgba(45,26,14,${0.05 + rnd(i * 7) * 0.2})` : `rgba(205,160,110,${0.04 + rnd(i * 5) * 0.14})`;
    g.lineWidth = 0.6 + rnd(i * 11) * 2.4;
    g.beginPath();
    // veta de lado a lado: empieza y termina a la misma altura para que la repetición no se note
    const [a, b] = [(rnd(i * 2) - 0.5) * 9, (rnd(i * 4) - 0.5) * 9];
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + a, 340, y + b, 512, y);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
})();
// casco de 5.6 m con hueco, borde grueso y puntas levantadas; adentro lleva remos y una carga con petate
const canoaGeo = (() => {
  const L = 2.8;
  const N = 28;
  const M = 10;
  const capa = (dentro: boolean) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1;
      const q = dentro ? 0.9 : 1;
      const w = 0.4 * Math.pow(Math.max(0, 1 - Math.abs(u) ** 3.4), 0.62) * (dentro ? 0.84 : 1) + 0.015;
      const sube = 0.2 * Math.abs(u) ** 3.5;
      const hondo = (0.46 - 0.18 * Math.abs(u) ** 4) * (dentro ? 0.8 : 1);
      for (let j = 0; j <= M; j++) {
        const a = Math.PI * (j / M);
        const y = 0.42 + sube - hondo * Math.pow(Math.sin(a), 0.65);
        pos.push(u * L * q, y, Math.cos(a) * w);
        uv.push(u * 0.9, (j / M) * 1.5);
        const s = dentro ? 0.42 + 0.3 * (1 - Math.sin(a)) : 0.72 + 0.28 * (1 - Math.sin(a));
        col.push(s, s, s);
        if (i < N && j < M) {
          const k = i * (M + 1) + j;
          if (dentro) idx.push(k, k + 1, k + M + 1, k + 1, k + M + 2, k + M + 1);
          else idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2);
        }
      }
    }
    // borde entre las dos capas: se cierra repitiendo la orilla de afuera con la de adentro
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const [f, d] = [capa(false), capa(true)];
  const borde = (() => {
    const pos: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const [pf, pd] = [f.attributes.position, d.attributes.position];
    for (const j of [0, M])
      for (let i = 0; i <= N; i++) {
        const k = i * (M + 1) + j;
        const b = pos.length / 3;
        pos.push(pf.getX(k), pf.getY(k), pf.getZ(k), pd.getX(k), pd.getY(k), pd.getZ(k));
        uv.push((i / N) * 3, 0, (i / N) * 3, 0.1);
        col.push(1.15, 1.12, 1.05, 1.05, 1, 0.95);
        if (i < N) idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  })();
  const tinta = (g: THREE.BufferGeometry, c: [number, number, number]) => {
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => c).flat(), 3));
    return g;
  };
  const remo = (x: number, z: number, giro: number) => {
    const palo = new THREE.CylinderGeometry(0.018, 0.018, 1.5, 6);
    const pala = new THREE.CylinderGeometry(0.1, 0.085, 0.45, 10);
    pala.scale(1, 1, 0.16);
    pala.translate(0, -0.9, 0);
    const g = mergeGeometries([palo, pala])!;
    g.rotateZ(Math.PI / 2 - 0.16);
    g.rotateY(giro);
    g.translate(x, 0.42, z);
    return tinta(g, [1.35, 1.2, 0.95]);
  };
  const carga = new THREE.SphereGeometry(0.24, 12, 8);
  carga.scale(1.5, 0.75, 1);
  carga.translate(-1.1, 0.33, 0);
  return mergeGeometries([f, d, borde, tinta(carga, [1.5, 1.35, 0.95])])!;
})();
const canoaMat = new THREE.MeshStandardMaterial({ map: vetas, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4 });
const estela = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 900; i++) {
    const u = rnd(i * 3);
    const lado = rnd(i * 5) > 0.5 ? 1 : -1;
    const y = 64 + lado * (4 + u * 46) + (rnd(i * 7) - 0.5) * (4 + u * 12);
    g.fillStyle = `rgba(255,255,255,${0.28 * (1 - u) ** 1.3})`;
    g.beginPath();
    g.ellipse(256 - u * 250, y, 3 + rnd(i) * 7, 1 + rnd(i * 2) * 1.6, 0, 0, 7);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
})();
const estelaGeo = new THREE.PlaneGeometry(6, 2.6).rotateX(-Math.PI / 2).translate(-3.6, 0.03, 0);
const estelaMat = new THREE.MeshBasicMaterial({ map: estela, transparent: true, depthWrite: false, opacity: 0.8 });
/** Flota que avanza hacia +x: 12 filas de 25; `metros` es lo que ya recorrió. */
export const Flota: React.FC<{ t: number; position: [number, number, number]; metros: number; n?: number; ojo?: THREE.Vector3[] }> = ({ t, position, metros, n = 300, ojo }) => {
  const [cascos, aguas] = useMemo(() => [new THREE.InstancedMesh(canoaGeo, canoaMat, n), new THREE.InstancedMesh(estelaGeo, estelaMat, n)], [n]);
  const o = new THREE.Object3D();
  // remeros: por compás (4), lado (2) y detalle (3, según lo cerca que pasa la cámara: `ojo` son su inicio y su final)
  const remeros: Persona[][] = Array.from({ length: 24 }, () => []);
  const camara = ojo ? new THREE.Line3(ojo[0], ojo[1]) : null;
  const aqui = new THREE.Vector3();
  const abanderadas: { p: [number, number, number]; r: [number, number, number]; i: number }[] = [];
  for (let i = 0; i < n; i++) {
    const fila = i % 12;
    const col = Math.floor(i / 12);
    const v = 1 + (rnd(i * 9) - 0.5) * 0.18;
    o.position.set(-col * 7.6 + metros * v + (rnd(i) - 0.5) * 4.2 + (fila % 2) * 3.4, 0, -fila * 3.1 + (rnd(i * 3) - 0.5) * 1.5);
    o.rotation.set(0, (rnd(i * 5) - 0.5) * 0.14, 0);
    o.scale.setScalar(0.92 + rnd(i * 13) * 0.2);
    o.updateMatrix();
    aguas.setMatrixAt(i, o.matrix);
    o.position.y = -0.12 + Math.sin(t * 1.7 + i * 2.1) * 0.035;
    o.rotation.set(Math.sin(t * 1.3 + i * 1.7) * 0.05, o.rotation.y, Math.sin(t * 1.9 + i) * 0.018);
    o.updateMatrix();
    cascos.setMatrixAt(i, o.matrix);
    aqui.copy(o.position).add(new THREE.Vector3(...position));
    const lejos = camara ? camara.closestPointToPoint(aqui, true, new THREE.Vector3()).distanceTo(aqui) : 20;
    const lod = lejos < 6 ? 0 : lejos < 17 ? 1 : 2;
    [1.75, 0.85, -0.1, -1.95].forEach((x, j) => {
      if (lod === 2 && lejos > 45 && j === 2) return;
      const lado = (i + j) % 2;
      const m = o.matrix.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0.08, lado ? 0.05 : -0.05));
      remeros[(i % 4) * 6 + lado * 3 + lod].push({ m, tono: Math.floor(rnd(i * 4 + j) * 4) });
    });
    // una de cada cinco canoas de adelante lleva estandarte o disco de plumas
    if (i % 5 === 3 && i < 110) abanderadas.push({ p: o.position.toArray(), r: [o.rotation.x, o.rotation.y, o.rotation.z], i });
  }
  for (const m of [cascos, aguas]) {
    m.instanceMatrix.needsUpdate = true;
    m.frustumCulled = false;
  }
  cascos.castShadow = cascos.receiveShadow = true;
  aguas.renderOrder = 2;
  return (
    <group position={position}>
      <primitive object={cascos} />
      <primitive object={aguas} />
      {remeros.map((g, q) => (
        <Tropa key={q} mov="rema" lod={(q % 3) as 0 | 1 | 2} espejo={q % 6 > 2} ciclo={t / 1.9 + Math.floor(q / 6) * 0.23} gente={g} />
      ))}
      {abanderadas.map(({ p, r, i }) => (
        <group key={i} position={p} rotation={r}>
          {i % 2 ? <EstandarteMaya t={t + i} v={i % 4 === 1 ? 1 : 0} position={[-1.1, 0.1, 0]} giro={0.5} escala={0.6} /> : <DiscoPlumas t={t + i} v={(i % 3) as 0 | 1 | 2} position={[-1.1, 0.1, 0]} giro={0.5} escala={0.6} />}
          <EscudoMaya v={(i % 3) as 0 | 1 | 2} position={[0.5, 0.42, 0.42]} rotation={[-0.2, 0, 0]} escala={0.7} />
        </group>
      ))}
    </group>
  );
};

// ---------- piedra: templo y calzada ----------
let piedra: THREE.Texture | null = null;
const traePiedra = () =>
  new THREE.TextureLoader().loadAsync(staticFile('relieves/piedra.jpg')).then((x) => {
    x.colorSpace = THREE.SRGBColorSpace;
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.anisotropy = 8;
    piedra = x;
  });
const temploGeo = (() => {
  const g: THREE.BufferGeometry[] = [bloque(2.5, 0.8, 2.5, 0, -0.8, 0)];
  for (let i = 0; i < 4; i++) g.push(bloque(2.2 - i * 0.26, 0.24, 2.2 - i * 0.26, 0, i * 0.24, 0, 0.07));
  // dos escaleras gemelas con alfardas, como en las tierras altas
  const E = 26;
  for (const x of [-0.3, 0.3])
    for (let i = 0; i < E; i++) {
      const zf = 1.5 - (0.8 * i) / E;
      g.push(bloque(0.44, 0.96 / E, zf - 0.4, x, (0.96 * i) / E, (zf + 0.4) / 2, 0, i % 2 ? 1.08 : 0.84));
    }
  for (const x of [-0.58, 0, 0.58]) for (let i = 0; i < 9; i++) g.push(bloque(0.12, 0.96 / 9 + 0.03, 1.13 - (0.8 * i) / 9, x, (0.96 * i) / 9, (1.93 - (0.8 * i) / 9) / 2, 0, 0.95));
  // cuarto de arriba con tres puertas
  g.push(bloque(1.05, 0.06, 0.8, 0, 0.96, -0.12));
  g.push(bloque(0.9, 0.4, 0.5, 0, 1.02, -0.18, 0, 0.14));
  for (const x of [-0.43, -0.15, 0.15, 0.43]) g.push(bloque(0.11, 0.4, 0.08, x, 1.02, 0.12));
  for (const s of [-1, 1]) g.push(bloque(0.06, 0.4, 0.62, s * 0.46, 1.02, -0.14));
  g.push(bloque(0.98, 0.4, 0.06, 0, 1.02, -0.45));
  g.push(bloque(1.02, 0.09, 0.68, 0, 1.42, -0.14));
  return mergeGeometries(g)!;
})();
const palmaTex = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6b5230';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const x = rnd(i) * 512;
    const y = Math.floor(rnd(i * 3) * 12) * 43 + rnd(i * 5) * 20;
    const v = 70 + rnd(i * 7) * 110;
    g.strokeStyle = `rgba(${v + 30},${v},${v * 0.55},0.55)`;
    g.lineWidth = 0.8 + rnd(i * 11);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd(i * 13) - 0.5) * 8, y + 34);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  t.anisotropy = 8;
  return t;
})();
const palmaMat = new THREE.MeshStandardMaterial({ map: palmaTex, bumpMap: palmaTex, bumpScale: 3, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.2 });
/** Templo de piedra encalada con techo de palma; mide unos 8 m de base (escala 1). */
export const TemploLago: React.FC<{ position: [number, number, number]; giro?: number; escala?: number }> = ({ position, giro = 0, escala = 1 }) => {
  const ok = useCarga(() => !!piedra, traePiedra);
  return (
    <group position={position} rotation={[0, giro, 0]} scale={3.5 * escala}>
      <mesh geometry={temploGeo} castShadow receiveShadow>
        <meshStandardMaterial key={ok ? 'a' : 'b'} map={piedra} bumpMap={piedra} bumpScale={2} vertexColors color="#fff4df" roughness={0.95} envMapIntensity={0.3} />
      </mesh>
      {/* franja roja del templo y techo alto de palma */}
      <mesh position={[0, 1.465, 0.205]}>
        <boxGeometry args={[1.03, 0.06, 0.012]} />
        <meshStandardMaterial color="#8c2a1c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.86, -0.14]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1]} material={palmaMat} castShadow>
        <cylinderGeometry args={[0.1, 0.9, 0.8, 4, 6, true]} />
      </mesh>
      <mesh position={[0, 2.27, -0.14]} material={palmaMat} castShadow>
        <boxGeometry args={[0.24, 0.07, 0.12]} />
      </mesh>
    </group>
  );
};
/** Pueblo de la orilla: templos y casas de palma alrededor de una plaza. */
export const PuebloLago: React.FC<{ position: [number, number, number]; giro?: number }> = ({ position, giro = 0 }) => (
  <group position={position} rotation={[0, giro, 0]}>
    <TemploLago position={[0, 0, 0]} escala={1.25} />
    {([[-10, 5, 0.7, 0.8], [-13.5, -2, 0.9, 0.75], [10, 4, -0.8, 0.8], [13.5, -3, -0.6, 0.85], [-9, 13, 1.1, 0.75], [11, 12, -1.2, 0.8]] as number[][]).map(([x, z, g, e], i) => (
      <Casa key={i} position={[x, 0, z]} giro={g} escala={e} />
    ))}
  </group>
);

const tierra = new THREE.MeshStandardMaterial({ color: '#8d7650', roughness: 1, envMapIntensity: 0.15 });
/** Calzada angosta: relleno de tierra entre dos hileras de piedra; corre a lo largo de z. */
export const Calzada: React.FC<{ position: [number, number, number]; largo: number }> = ({ position, largo }) => {
  const ok = useCarga(() => !!piedra, traePiedra);
  const piso = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.7, largo, 14, Math.round(largo * 6));
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, 0.035 * Math.sin(p.getX(i) * 5 + p.getZ(i) * 1.3) * Math.sin(p.getZ(i) * 2.7) + 0.02 * (rnd(i) - 0.5) - 0.05 * Math.abs(p.getX(i)));
    g.computeVertexNormals();
    return g;
  }, [largo]);
  const muro = useMemo(() => mergeGeometries([-1, 1].map((s) => bloque(0.3, 0.6, largo, s * 0.82, -0.55, 0)))!, [largo]);
  return (
    <group position={position}>
      <mesh geometry={piso} material={tierra} receiveShadow />
      <mesh geometry={muro} castShadow receiveShadow>
        <meshStandardMaterial key={ok ? 'a' : 'b'} map={piedra} vertexColors color="#c9bda6" roughness={1} envMapIntensity={0.2} />
      </mesh>
      {Array.from({ length: Math.round(largo * 3.2) }, (_, i) => (
        <Modelo key={i} tipo={['piedraA', 'piedraB', 'piedraC'][i % 3]} position={[(i % 2 ? 1 : -1) * (0.86 + rnd(i * 3) * 0.3), -0.16 + rnd(i * 5) * 0.14, -largo / 2 + (i / (largo * 3.2)) * largo]} giro={i * 2.3} escala={0.2 + rnd(i * 7) * 0.2} />
      ))}
    </group>
  );
};

// tules (juncos) de la orilla, muy comunes en Atitlán
const tulGeo = (() => {
  const gs: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) {
    const h = 1 + rnd(i * 3) * 0.9;
    const g = new THREE.CylinderGeometry(0.006, 0.016, h, 4, 3);
    const p = g.attributes.position;
    const a = rnd(i * 5) * 6.28;
    const c = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++) {
      const f = p.getY(j) / h + 0.5;
      p.setXYZ(j, p.getX(j) + Math.cos(a) * f * f * 0.3 + (rnd(i) - 0.5) * 0.7, p.getY(j) + h / 2, p.getZ(j) + Math.sin(a) * f * f * 0.3 + (rnd(i * 7) - 0.5) * 0.7);
      c.set([0.25 + 0.3 * f, 0.38 + 0.22 * f, 0.13 + 0.06 * f], j * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    gs.push(g);
  }
  const g = mergeGeometries(gs)!;
  g.computeVertexNormals();
  return g;
})();
const tulMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.3 });
export const Tules: React.FC<{ puntos: [number, number][]; t: number }> = ({ puntos, t }) => {
  const m = useMemo(() => {
    const im = new THREE.InstancedMesh(tulGeo, tulMat, puntos.length);
    im.castShadow = true;
    im.frustumCulled = false;
    return im;
  }, [puntos]);
  const o = new THREE.Object3D();
  puntos.forEach(([x, z], i) => {
    o.position.set(x, -0.1, z);
    o.rotation.set(Math.sin(t * 1.1 + x) * 0.03, i * 1.9, Math.cos(t * 0.9 + z) * 0.04);
    o.scale.setScalar(0.8 + rnd(i * 3) * 0.5);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
  return <primitive object={m} />;
};
