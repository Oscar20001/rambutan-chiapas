import { Buzos, camaraBuzos } from './Buzos';
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Gente } from './Gente';
import { rnd } from './Naturaleza';
import { Objeto } from './Paisaje';
import { Lluvia } from './Realismo';
import type { Sitio } from './Lugares';

// Lo que la voz menciona en "México desde el cielo" y no se veía en el relieve: hielo, estrella, torre de lava,
// mina de cobre, mirador de Divisadero, pueblo al pie del volcán, Tláloc y la gente que sube con ofrendas.
export type CapaMexico = 'aldea' | 'estrella' | 'torre' | 'torre_fria' | 'mina' | 'mirador' | 'tlaloc' | 'subida' | 'hoy' | 'buzos' | 'astros' | 'astros_luego';

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, envMapIntensity: 0.25, ...extra });
// tablas con veta: la caja repite la textura a lo largo de cada cara
const veta = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c9b8a2';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 520; i++) {
    g.strokeStyle = `rgba(${i % 4 ? '58,38,22' : '235,222,200'},${0.08 + rnd(i) * 0.26})`;
    g.lineWidth = 0.5 + rnd(i * 3) * 2.4;
    const x = rnd(i * 7) * 512;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (rnd(i * 5) - 0.5) * 34, 170, x + (rnd(i * 11) - 0.5) * 34, 340, x + (rnd(i * 13) - 0.5) * 20, 512);
    g.stroke();
  }
  for (let i = 0; i < 5; i++) {
    g.fillStyle = 'rgba(40,24,12,0.55)';
    g.beginPath();
    g.ellipse(rnd(i * 17) * 512, rnd(i * 19) * 512, 7, 15, 0, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
})();
const madera = std('#7a5638', { map: veta, bumpMap: veta, bumpScale: 1.2 });
const maderaClara = std('#a37c55', { map: veta, bumpMap: veta, bumpScale: 1.2 });
const fierro = std('#6d6660', { metalness: 0.75, roughness: 0.42 });
const acero = std('#b9c0c5', { metalness: 0.85, roughness: 0.3, envMapIntensity: 0.8 });
const Caja: React.FC<{ p: [number, number, number]; s: [number, number, number]; m: THREE.Material; r?: [number, number, number] }> = ({ p, s, m, r }) => (
  <mesh position={p} scale={s} rotation={r} material={m} castShadow receiveShadow>
    <boxGeometry />
  </mesh>
);

// ---------- hielo del Pico de Orizaba: el mismo relieve, solo arriba de unos 5,000 m (más abajo en la cara norte) ----------
export const Hielo: React.FC<{ s: Sitio }> = ({ s }) => {
  const m = useMemo(() => {
    const g = s.geo.clone();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    let cima = 0;
    for (let i = 0; i < p.count; i++) cima = Math.max(cima, p.getY(i));
    const c = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const lado = n.getZ(i) * 0.42 + n.getX(i) * 0.12; // +z es el sur: ahí el hielo se retira
      const k = (p.getY(i) - (cima - 1.12 + lado + (rnd(i * 1.3) - 0.5) * 0.12)) / 0.22;
      c.set([1, 1, 1, Math.min(1, Math.max(0, k))], i * 4);
      p.setY(i, p.getY(i) + 0.012);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    const mat = new THREE.MeshPhysicalMaterial({ color: '#eef6fb', vertexColors: true, transparent: true, depthWrite: false, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.35, envMapIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
    // grietas y nieve en polvo: el borde se deshace y la superficie brilla distinto por partes
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec3 vH;
float hh(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float nh(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 qh = vH.xz * 9.0 + 200.0;
float fh = 0.5 * nh(qh) + 0.3 * nh(qh * 2.7) + 0.2 * nh(qh * 6.1);
diffuseColor.a = smoothstep(0.3, 0.62, vColor.a + (fh - 0.5) * 0.9);
float an = atan(vH.x + 0.45, vH.z + 0.05);
float surco = 0.6 * nh(vec2(an * 26.0, vH.y * 1.6)) + 0.4 * nh(vec2(an * 61.0, vH.y * 3.1));
float azul = smoothstep(0.45, 0.75, nh(vec2(an * 9.0, vH.y * 13.0)) * 0.6 + surco * 0.5);
diffuseColor.rgb = mix(vec3(0.97, 0.985, 1.0), vec3(0.60, 0.78, 0.90), azul * 0.75) * (0.80 + 0.28 * surco) * (0.92 + 0.12 * nh(qh * 14.0));`);
    };
    mat.customProgramCacheKey = () => 'hielo';
    const o = new THREE.Mesh(g, mat);
    o.receiveShadow = true;
    return o;
  }, [s]);
  return <primitive object={m} />;
};

// ---------- la estrella sobre la cima ----------
const rayos = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.translate(256, 256);
  const h = g.createRadialGradient(0, 0, 0, 0, 0, 250);
  h.addColorStop(0, 'rgba(255,255,255,1)');
  h.addColorStop(0.05, 'rgba(255,250,232,0.95)');
  h.addColorStop(0.16, 'rgba(200,220,255,0.3)');
  h.addColorStop(0.5, 'rgba(150,185,255,0.07)');
  h.addColorStop(1, 'rgba(120,160,255,0)');
  g.fillStyle = h;
  g.fillRect(-256, -256, 512, 512);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4);
    const l = i % 2 ? 120 : 250;
    const r = g.createLinearGradient(0, 0, l, 0);
    r.addColorStop(0, 'rgba(255,255,255,0.95)');
    r.addColorStop(1, 'rgba(210,228,255,0)');
    g.fillStyle = r;
    g.beginPath();
    g.moveTo(0, -5);
    g.lineTo(l, 0);
    g.lineTo(0, 5);
    g.fill();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const Estrella: React.FC<{ s: Sitio; t: number; x: number }> = ({ s, t, x }) => {
  const p = useMemo(() => s.punto(0.481, 0.498).add(new THREE.Vector3(0, 2.15, 0)), [s]);
  const e = (1.9 + 0.7 * Math.min(1, x * 2.4)) * (1 + 0.05 * Math.sin(t * 5.1) + 0.03 * Math.sin(t * 11.7));
  return (
    <group>
      <sprite position={p} scale={[e, e, 1]}>
        <spriteMaterial map={rayos!} blending={THREE.AdditiveBlending} transparent depthWrite={false} fog={false} toneMapped={false} rotation={Math.sin(t * 0.4) * 0.05} />
      </sprite>
      <pointLight position={p.clone().add(new THREE.Vector3(0.6, 0.2, 2))} color="#cfe0ff" intensity={26} distance={11} decay={1.6} />
    </group>
  );
};

// ---------- la torre de lava en la cima del volcán de Tequila: se ve al rojo y se enfría hasta quedar en roca ----------
// al rojo vivo por dentro: las grietas (lo oscuro de la piedra) brillan más que las caras
const calorU = { value: 0 };
const brasaLava = (sh: THREE.WebGLProgramParametersWithUniforms) => {
  sh.uniforms.calor = calorU;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float calor;').replace('#include <emissivemap_fragment>', `
    float lz = dot(texture2D(map, vMapUv).rgb, vec3(0.333));
    float gr = pow(1.0 - smoothstep(0.0, 0.075, lz), 1.3);
    float q = clamp(calor * 1.5 * gr - (1.0 - calor) * 0.35, 0.0, 1.0);
    totalEmissiveRadiance += mix(vec3(0.75, 0.05, 0.0), vec3(1.9, 0.78, 0.16), q) * q * 1.25 + vec3(0.26, 0.022, 0.0) * calor;`);
};
const Torre: React.FC<{ s: Sitio; t: number; x: number; nube: THREE.Texture | null; fria?: boolean }> = ({ s, t, x, nube, fria }) => {
  const p = useMemo(() => s.punto(0.498, 0.498), [s]);
  const calor = fria ? 0 : Math.min(1, Math.max(0, 1 - (x - 0.22) / 0.55)) ** 1.5;
  const pinta = (m: THREE.MeshStandardMaterial) => {
    m.color.set('#c2b3a6').lerp(new THREE.Color('#4a2a20'), calor);
    calorU.value = calor * (0.92 + 0.08 * Math.sin(t * 3.3));
    m.onBeforeCompile = brasaLava;
    m.customProgramCacheKey = () => 'brasa-lava';
    m.roughness = 0.95;
    m.envMapIntensity = 0.15;
  };
  const R: [number, number, number, number, number][] = [
    [0, 0.42, 0, 1.12, 0.3], [0.13, 0.3, 0.1, 0.92, 1.7], [-0.15, 0.31, 0.06, 0.94, 2.9], [0.04, 0.26, -0.16, 0.9, 4.3], [-0.03, 0.27, 0.2, 0.84, 5.4],
    [0.12, -0.02, 0.42, 0.6, 1.3], [-0.22, -0.02, 0.36, 0.62, 4.6], [0.4, 0, 0.3, 0.5, 2.7], [0.29, 0.08, 0.13, 0.62, 0.9], [-0.3, 0.09, -0.08, 0.6, 2.2], [0.02, 0.07, 0.36, 0.55, 3.5], [0.2, 0.06, -0.3, 0.56, 5],
  ];
  return (
    <group position={[p.x, p.y - 0.13, p.z]}>
      {R.map(([a, b, c, l, g], i) => (
        <Objeto key={i} k="mexico/roca" largo={l} position={[a, b, c]} rot={[(rnd(i) - 0.5) * 0.12, g, (rnd(i * 3) - 0.5) * 0.12]} pinta={pinta} />
      ))}
      {Array.from({ length: 26 }, (_, i) => {
        const a = rnd(i * 5) * 6.283;
        const d = 0.45 + rnd(i * 7) * 0.45;
        return <Objeto key={`r${i}`} k="mexico/roca" largo={0.07 + rnd(i * 3) * 0.13} position={[Math.cos(a) * d, s.altura(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d) - p.y + 0.15, Math.sin(a) * d]} rot={[1.2, a * 3, i]} pinta={pinta} />;
      })}
      {calor > 0.02 && <pointLight position={[0.3, 0.6, 1.1]} color="#ff6a20" intensity={7 * calor} distance={5} />}
      {nube && calor > 0.02 && Array.from({ length: 30 }, (_, i) => {
        const l = (t / 3.4 + i / 30) % 1;
        const a = rnd(i * 3) * 6.283;
        const e = 0.2 + l * 0.8;
        return (
          <sprite key={`v${i}`} position={[Math.cos(a) * 0.26 + l * 0.35, 0.25 + l * 1.7, Math.sin(a) * 0.26]} scale={[e, e, 1]}>
            <spriteMaterial map={nube} color={l < 0.25 ? '#e0a988' : '#d9d2cb'} transparent opacity={0.5 * calor * Math.min(1, l * 7) * (1 - l)} depthWrite={false} rotation={rnd(i * 13) * 6 + l} />
          </sprite>
        );
      })}
    </group>
  );
};

// ---------- la mina de cobre: boca con ademes de madera, vía, vagoneta cargada, farol ----------
// metros dentro del grupo; la boca mira a +z local
const ESC_MINA = 0.24;
const MINA: [number, number] = [0.295, 0.332];
const GIRO_MINA = 0.55;
const Mina: React.FC<{ s: Sitio; t: number; x: number; piedra: THREE.Texture }> = ({ s, t, x, piedra }) => {
  const p = useMemo(() => s.punto(...MINA).add(new THREE.Vector3(0, 0.12, 0)), [s]);
  const suelo = useMemo(() => {
    const m = piedra.clone();
    m.repeat.set(5, 5);
    m.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: m, bumpMap: m, bumpScale: 2, color: '#a98a68', roughness: 1, envMapIntensity: 0.1 });
  }, [piedra]);
  const negro = useMemo(() => new THREE.MeshBasicMaterial({ color: '#050403' }), []);
  const pared = useMemo(() => std('#3b2f28', { side: THREE.BackSide }), []);
  const z = -2.6 + 4.1 * Math.min(1, x * 1.15) ** 0.9;
  const roca = (m: THREE.MeshStandardMaterial) => m.color.set('#c79f80');
  const cobre = (m: THREE.MeshStandardMaterial) => {
    m.metalness = 0.35;
    m.roughness = 0.45;
    m.envMapIntensity = 0.9;
  };
  const marcos = [0.12, -1.3, -2.7, -4.1, -5.6, -7.2];
  const luz = 1 + 0.12 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23);
  return (
    <group position={p} rotation={[0, GIRO_MINA, 0]} scale={ESC_MINA}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={suelo} receiveShadow>
        <circleGeometry args={[13, 48]} />
      </mesh>
      {/* el cerro alrededor de la boca */}
      {([[-2.9, 1.5, -0.6, 5, 0.2], [2.95, 1.6, -0.7, 5.2, 2.9], [-5.6, 2, -1.6, 7, 1.2], [5.8, 2.1, -1.7, 7.4, 4.1], [-1.7, 4.4, -1.2, 5, 0.8], [1.8, 4.5, -1.3, 5.4, 3.6], [0.1, 5.2, -1.9, 5.6, 5.3], [-4, 5.4, -2.6, 7, 2.2], [4.2, 5.6, -2.7, 7.2, 0.4], [-8.6, 1.6, -1.2, 6, 3.1], [8.8, 1.7, -1.4, 6.4, 5.9], [0, 7.4, -3.4, 7, 1.5], [1.75, 3.1, -0.9, 2.6, 0.7], [-1.8, 3.2, -0.95, 2.7, 2.6], [0, 3.55, -0.8, 2.9, 4.4]] as number[][]).map(([a, b, c, l, g], i) => (
        <Objeto key={i} k="mexico/roca" largo={l} position={[a, b, c]} rot={[0, g, 0]} pinta={roca} />
      ))}
      {Array.from({ length: 34 }, (_, i) => {
        const a = (rnd(i * 3) - 0.5) * 11;
        return Math.abs(a) < 1.3 ? null : <Objeto key={`p${i}`} k={i % 5 ? 'mexico/roca' : 'mexico/malaquita'} largo={0.16 + rnd(i * 7) * 0.42} position={[a, 0.08, 0.6 + rnd(i * 5) * 5]} rot={[i, i * 2, i * 3]} pinta={i % 5 ? roca : undefined} />;
      })}
      {/* túnel */}
      <mesh position={[0, 1.2, -6]} material={pared} receiveShadow>
        <boxGeometry args={[2.7, 2.5, 12.2]} />
      </mesh>
      <mesh position={[0, 1.2, -11.9]} material={negro}>
        <planeGeometry args={[2.7, 2.5]} />
      </mesh>
      {marcos.map((q, i) => (
        <group key={i} position={[0, 0, q]}>
          <Caja p={[-1.02, 1.1, 0]} s={[0.24, 2.25, 0.26]} m={i ? madera : maderaClara} r={[0, 0, -0.03]} />
          <Caja p={[1.02, 1.1, 0]} s={[0.24, 2.25, 0.26]} m={i ? madera : maderaClara} r={[0, 0, 0.03]} />
          <Caja p={[0, 2.3, 0.02]} s={[2.75, 0.27, 0.3]} m={i ? madera : maderaClara} r={[0, 0, 0.012]} />
        </group>
      ))}
      {/* vía */}
      {[-0.42, 0.42].map((a) => <Caja key={a} p={[a, 0.1, 1.2]} s={[0.06, 0.09, 21]} m={fierro} />)}
      {Array.from({ length: 25 }, (_, i) => <Caja key={i} p={[0, 0.035, -8.9 + i * 0.68]} s={[1.25, 0.07, 0.17]} m={madera} r={[0, (rnd(i) - 0.5) * 0.08, 0]} />)}
      {/* vagoneta con mineral de cobre */}
      <group position={[0, 0.66 + 0.006 * Math.sin(t * 21), z]} rotation={[0, 0, 0.008 * Math.sin(t * 13)]}>
        <Objeto k="mexico/vagoneta" largo={1.6} position={[0, 0, 0]} rot={[0, Math.PI / 2, 0]} />
        {Array.from({ length: 15 }, (_, i) => (
          <Objeto key={i} k={i % 3 === 1 ? 'mexico/malaquita' : 'mexico/cobre'} largo={0.44 + rnd(i * 3) * 0.2} position={[(rnd(i * 5) - 0.5) * 0.52, 0.5 + rnd(i * 7) * 0.2, (i / 14 - 0.5) * 1.15]} rot={[i * 1.3, i * 2.1, i]} pinta={i % 3 === 1 ? undefined : cobre} />
        ))}
      </group>
      {/* farol colgado del marco */}
      <group position={[-0.72, 2.12, 0.3]} rotation={[0, 0, 0.06 * Math.sin(t * 1.7)]}>
        <Objeto k="mexico/farol" largo={0.62} position={[0, -0.31, 0]} />
        <pointLight position={[0.1, -0.35, 0.25]} color="#ffb45a" intensity={1.5 * luz} distance={1.6} decay={1.5} />
      </group>
      <pointLight position={[0.3, 1.7, -2.1]} color="#ff9a45" intensity={1.8 * luz} distance={1.5} decay={1.4} />
      {[-1.7, 1.9].map((a, i) => <Objeto key={a} k="mexico/cobre" largo={0.95} position={[a, 0.3, 1.9 + i * 0.5]} rot={[0.2, i * 2 + 0.4, 0]} pinta={cobre} />)}
    </group>
  );
};

// ---------- mirador de Divisadero: baranda al borde del abismo ----------
const MIRADOR: [number, number, number] = [0.251, 0.795, Math.PI / 3]; // u, v y rumbo de la vista
const ESC_MIR = 0.24;
const letrero = () => {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#14513a';
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = '#f3efe2';
  g.lineWidth = 12;
  g.strokeRect(18, 18, 988, 220);
  g.fillStyle = '#f7f3e6';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = "150px 'Bebas Neue', Arial, sans-serif";
  g.fillText('DIVISADERO', 512, 138);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const baseMirador = (s: Sitio) => {
  const p = s.punto(MIRADOR[0], MIRADOR[1]);
  // la terraza va a la altura del punto más alto que pisa
  for (let a = -0.6; a <= 0.6; a += 0.1) for (let b = -0.9; b <= 0.2; b += 0.1) p.y = Math.max(p.y, s.altura(p.x + a * Math.cos(MIRADOR[2]) + b * Math.sin(MIRADOR[2]), p.z - a * Math.sin(MIRADOR[2]) + b * Math.cos(MIRADOR[2])) + 0.05);
  return p;
};
const Mirador: React.FC<{ s: Sitio }> = ({ s }) => {
  const p = useMemo(() => baseMirador(s), [s]);
  const cartel = useMemo(() => new THREE.MeshStandardMaterial({ map: letrero(), roughness: 0.6 }), []);
  const verde = useMemo(() => std('#1f4a3a', { metalness: 0.4, roughness: 0.4, envMapIntensity: 0.6 }), []);
  return (
    <group position={p} rotation={[0, MIRADOR[2], 0]} scale={ESC_MIR}>
      {/* piso de tablones; el frente vuela sobre el vacío */}
      {Array.from({ length: 30 }, (_, i) => <Caja key={i} p={[(i - 14.5) * 0.31, 0.05 + (rnd(i) - 0.5) * 0.008, -1.4]} s={[0.29, 0.09, 6]} m={i % 3 ? maderaClara : madera} />)}
      <Caja p={[0, -0.14, 1.5]} s={[9.4, 0.28, 0.2]} m={fierro} />
      {/* baranda */}
      {Array.from({ length: 7 }, (_, i) => <Caja key={i} p={[(i - 3) * 1.5, 0.62, 1.45]} s={[0.075, 1.12, 0.075]} m={verde} />)}
      <mesh position={[0, 1.2, 1.45]} rotation={[0, 0, Math.PI / 2]} material={maderaClara} castShadow>
        <cylinderGeometry args={[0.062, 0.062, 9.4, 16]} />
      </mesh>
      {[0.3, 0.53, 0.76, 0.98].map((y) => (
        <mesh key={y} position={[0, y, 1.45]} rotation={[0, 0, Math.PI / 2]} material={acero} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 9.2, 8]} />
        </mesh>
      ))}
      {/* binoculares de mirador */}
      <group position={[0.72, 0.1, 1.05]} rotation={[0, 0.2, 0]} scale={0.92}>
        <mesh position={[0, 0.6, 0]} material={verde} castShadow>
          <cylinderGeometry args={[0.06, 0.11, 1.2, 20]} />
        </mesh>
        <group position={[0, 1.33, 0]} rotation={[0.1, 0, 0]}>
          <mesh material={acero} castShadow scale={[1, 0.86, 0.72]}>
            <sphereGeometry args={[0.24, 32, 24]} />
          </mesh>
          {[-0.1, 0.1].map((a) => (
            <group key={a} position={[a, 0, 0]}>
              <mesh position={[0, 0, 0.17]} rotation={[Math.PI / 2, 0, 0]} material={acero} castShadow>
                <cylinderGeometry args={[0.085, 0.072, 0.24, 28]} />
              </mesh>
              <mesh position={[0, 0, -0.19]} rotation={[Math.PI / 2, 0, 0]} material={fierro}>
                <cylinderGeometry args={[0.045, 0.055, 0.12, 24]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {/* letrero de la estación */}
      <group position={[-0.56, 0.08, 1.36]} scale={0.58}>
        {[-0.62, 0.62].map((a) => <Caja key={a} p={[a, 1.25, 0]} s={[0.07, 2.5, 0.07]} m={verde} />)}
        <Caja p={[0, 2.7, -0.02]} s={[1.6, 0.44, 0.04]} m={verde} />
        <mesh position={[0, 2.7, -0.045]} rotation={[0, Math.PI, 0]} material={cartel}>
          <planeGeometry args={[1.54, 0.385]} />
        </mesh>
      </group>
    </group>
  );
};

// ---------- pueblo al pie del Popocatépetl ----------
const teja = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 16; i++) {
      const l = 34 + rnd(i * 7 + j * 31) * 12;
      const r = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0);
      r.addColorStop(0, `hsl(14,52%,${l * 0.45}%)`);
      r.addColorStop(0.45, `hsl(16,56%,${l + 10}%)`);
      r.addColorStop(1, `hsl(14,52%,${l * 0.6}%)`);
      g.fillStyle = r;
      g.fillRect(i * 16, j * 32, 16, 32);
      g.fillStyle = 'rgba(30,8,4,0.5)';
      g.fillRect(i * 16, j * 32 + 28, 16, 4);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
})();
const techoGeo = (() => {
  // dos aguas con alero; la cumbrera corre a lo largo de x
  const g = new THREE.BufferGeometry();
  const [a, z, h] = [0.56, 0.6, 0.42];
  const q = (v: number[][], u: number[][]) => [0, 1, 2, 0, 2, 3].map((i) => [v[i], u[i]]);
  const cara = [
    ...q([[-a, 0, z], [a, 0, z], [a, h, 0], [-a, h, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]]),
    ...q([[a, 0, -z], [-a, 0, -z], [-a, h, 0], [a, h, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]]),
  ];
  g.setAttribute('position', new THREE.Float32BufferAttribute(cara.flatMap(([v]) => v), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(cara.flatMap(([, u]) => u), 2));
  g.computeVertexNormals();
  return g;
})();
const casaGeo = (() => {
  const c = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0).toNonIndexed();
  const f = new THREE.BufferGeometry(); // hastiales
  const h = 0.36;
  f.setAttribute('position', new THREE.Float32BufferAttribute([0.5, 0.5, 0.5, 0.5, 0.5, -0.5, 0.5, 0.5 + h, 0, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5 + h, 0], 3));
  f.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2));
  f.computeVertexNormals();
  return mergeGeometries([c, f])!;
})();
const huecoGeo = (() => {
  // puerta y ventanas al frente (+z) y atrás
  const r: THREE.BufferGeometry[] = [];
  for (const z of [0.505, -0.505]) {
    r.push(new THREE.BoxGeometry(0.17, 0.62, 0.02).translate(0, -0.19, z));
    for (const x of [-0.3, 0.3]) r.push(new THREE.BoxGeometry(0.17, 0.3, 0.02).translate(x, 0.04, z));
  }
  return mergeGeometries(r)!;
})();
const pinoGeo = (() => {
  // pino: ramas en abanico, cada una una hoja caída
  const r: THREE.BufferGeometry[] = [];
  const c = new THREE.Color();
  const pon = (g: THREE.BufferGeometry, l: number, m = 0.33, sat = 0.32) => {
    const n = g.attributes.position.count;
    c.setHSL(m, sat, l);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    r.push(g.index ? g.toNonIndexed() : g);
  };
  pon(new THREE.CylinderGeometry(0.02, 0.045, 1, 6).translate(0, 0.5, 0), 0.14, 0.07, 0.3);
  for (let i = 0; i < 90; i++) {
    const y = 0.16 + (i / 90) * 0.84;
    const l = (1.02 - y) * 0.42 + 0.03;
    const g = new THREE.ConeGeometry(0.05 + l * 0.16, l, 4, 1);
    g.scale(1, 1, 0.35).rotateX(Math.PI / 2 + 0.42).translate(0, 0, l * 0.5).rotateY(i * 2.4).translate(0, y, 0);
    pon(g, 0.09 + rnd(i * 3) * 0.08 + y * 0.05);
  }
  const g = mergeGeometries(r)!;
  g.computeVertexNormals();
  return g;
})();
const PLAZA: [number, number] = [0.53, 0.865];
const MUROS = ['#f3ead8', '#e9c46a', '#d98b5f', '#8fb7bd', '#efe6da', '#d7a1a0', '#f6f0e4', '#c7d3a5'];
const Aldea: React.FC<{ s: Sitio; piedra: THREE.Texture | null }> = ({ s }) => {
  const { muros, techos, huecos, pinos, p } = useMemo(() => {
    const p = s.punto(...PLAZA);
    const o = new THREE.Object3D();
    const C: [number, number, number, number, number, number][] = [];
    for (let f = -7; f <= 7; f++)
      for (let c = -9; c <= 9; c++) {
        const k = f * 37 + c * 11 + 500;
        if ((Math.abs(f) <= 1 && Math.abs(c) <= 1) || Math.hypot(f * 1.1, c * 0.85) > 6.6 + rnd(k) * 1.6 || rnd(k * 3) < 0.12) continue;
        const x = p.x + c * 0.36 + Math.sign(c) * 0.03 + (rnd(k * 5) - 0.5) * 0.05;
        const z = p.z + f * 0.31 + (rnd(k * 7) - 0.5) * 0.04;
        if (Math.abs(x) > 11.7 || Math.abs(z) > 11.7) continue;
        C.push([x, z, 0.19 + rnd(k * 9) * 0.07, 0.085 + rnd(k * 11) * 0.03, 0.15 + rnd(k * 13) * 0.04, k]);
      }
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => {
      const i = new THREE.InstancedMesh(g, m, n);
      i.castShadow = i.receiveShadow = true;
      i.frustumCulled = false;
      return i;
    };
    const muros = inst(casaGeo, std('#ffffff'), C.length);
    const techos = inst(techoGeo, new THREE.MeshStandardMaterial({ map: teja, side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.15 }), C.length);
    const huecos = inst(huecoGeo, std('#2a1d16'), C.length);
    const col = new THREE.Color();
    C.forEach(([x, z, a, h, l, k], i) => {
      const y = s.altura(x, z) + h / 2 - 0.004;
      o.rotation.set(0, rnd(k * 17) < 0.3 ? Math.PI / 2 : 0, 0);
      o.position.set(x, y, z);
      o.scale.set(a, h, l);
      o.updateMatrix();
      muros.setMatrixAt(i, o.matrix);
      huecos.setMatrixAt(i, o.matrix);
      muros.setColorAt(i, col.set(MUROS[Math.floor(rnd(k * 19) * MUROS.length)]));
      o.position.y = y + h / 2;
      o.scale.set(a, h, l);
      o.updateMatrix();
      techos.setMatrixAt(i, o.matrix);
      techos.setColorAt(i, col.setScalar(0.8 + rnd(k * 23) * 0.4));
    });
    // pinos y encinos: rodean el pueblo y suben por la falda
    const P: number[][] = [];
    for (let i = 0; i < 4600 && P.length < 1700; i++) {
      const x = p.x + (rnd(i * 3) - 0.5) * 11;
      const z = p.z + (rnd(i * 5) - 0.66) * 7;
      if (Math.abs(x) > 11.8 || Math.abs(z) > 11.8) continue;
      const d = Math.hypot((x - p.x) / 0.36 * 0.85, ((z - p.z) / 0.31) * 1.1);
      if (d < 8.4 && rnd(i * 7) > 0.05) continue;
      if (C.some(([a, b]) => Math.abs(a - x) < 0.13 && Math.abs(b - z) < 0.12)) continue;
      P.push([x, z, 0.15 + rnd(i * 9) * 0.13, i]);
    }
    const pinos = inst(pinoGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.12, side: THREE.DoubleSide }), P.length);
    P.forEach(([x, z, e, i], j) => {
      o.position.set(x, s.altura(x, z) - 0.01, z);
      o.rotation.set(0, i * 2.4, 0);
      o.scale.set(e * 1.1, e, e * 1.1);
      o.updateMatrix();
      pinos.setMatrixAt(j, o.matrix);
      pinos.setColorAt(j, col.setHSL(0.2 + rnd(i) * 0.1, 0.3, 0.34 + rnd(i * 2) * 0.26));
    });
    return { muros, techos, huecos, pinos, p };
  }, [s]);
  const cal = useMemo(() => std('#f2dfae'), []);
  const cantera = useMemo(() => std('#b9785a'), []);
  const hondo = useMemo(() => std('#24170f'), []);
  const azulejo = useMemo(() => std('#2f6f9f', { roughness: 0.3, envMapIntensity: 0.7 }), []);
  return (
    <group>
      {[muros, techos, huecos, pinos].map((o, i) => <primitive key={i} object={o} />)}
      {/* parroquia con dos torres y cúpula de azulejo: la fachada mira al sur, a la cámara */}
      <group position={[p.x, s.altura(p.x, p.z) - 0.02, p.z - 0.12]} scale={0.34}>
        <Caja p={[0, 0.42, -0.55]} s={[0.78, 0.86, 1.5]} m={cal} />
        <Caja p={[0, 0.5, 0.24]} s={[0.84, 1.04, 0.12]} m={cal} />
        <Caja p={[0, 1.04, 0.24]} s={[0.92, 0.05, 0.18]} m={cantera} />
        <mesh position={[0, 1.06, 0.24]} rotation={[Math.PI / 2, 0, 0]} material={cal} castShadow>
          <cylinderGeometry args={[0.24, 0.24, 0.12, 32, 1, false, Math.PI / 2, Math.PI]} />
        </mesh>
        <Caja p={[0, 0.24, 0.31]} s={[0.24, 0.46, 0.02]} m={hondo} />
        <mesh position={[0, 0.47, 0.31]} rotation={[Math.PI / 2, 0, 0]} material={hondo}>
          <cylinderGeometry args={[0.12, 0.12, 0.02, 24]} />
        </mesh>
        <mesh position={[0, 0.8, 0.31]} rotation={[Math.PI / 2, 0, 0]} material={hondo}>
          <cylinderGeometry args={[0.075, 0.075, 0.02, 24]} />
        </mesh>
        {[-0.56, 0.56].map((x) => (
          <group key={x} position={[x, 0, 0.18]}>
            <Caja p={[0, 0.62, 0]} s={[0.32, 1.28, 0.32]} m={cal} />
            <Caja p={[0, 1.27, 0]} s={[0.38, 0.05, 0.38]} m={cantera} />
            <Caja p={[0, 1.47, 0]} s={[0.27, 0.36, 0.27]} m={cal} />
            <Caja p={[0, 1.47, 0]} s={[0.11, 0.23, 0.285]} m={hondo} />
            <Caja p={[0, 1.47, 0]} s={[0.285, 0.23, 0.11]} m={hondo} />
            <Caja p={[0, 1.67, 0]} s={[0.33, 0.045, 0.33]} m={cantera} />
            <mesh position={[0, 1.69, 0]} material={azulejo} castShadow>
              <sphereGeometry args={[0.14, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            <Caja p={[0, 1.9, 0]} s={[0.018, 0.16, 0.018]} m={fierro} />
            <Caja p={[0, 1.92, 0]} s={[0.08, 0.018, 0.018]} m={fierro} />
          </group>
        ))}
        <mesh position={[0, 0.98, -0.85]} material={cal} castShadow>
          <cylinderGeometry args={[0.33, 0.33, 0.24, 32]} />
        </mesh>
        <mesh position={[0, 1.09, -0.85]} material={azulejo} castShadow>
          <sphereGeometry args={[0.33, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </group>
    </group>
  );
};

// ---------- Tláloc: olla con su rostro, como la del Templo Mayor ----------
const tlalocPinta = (m: THREE.MeshStandardMaterial) => {
  m.color.set(m.name === 'tapa_verd' ? '#2c7c93' : m.name === 'tapa_naran' ? '#a8452a' : '#e2d3ae');
  m.roughness = 0.82;
  m.metalness = 0;
  m.envMapIntensity = 0.3;
};
export const Tlaloc: React.FC<{ position: [number, number, number]; alto: number; giro?: number }> = ({ position, alto, giro = 0 }) => <Objeto k="mexico/tlaloc" largo={alto} position={[position[0], position[1] + alto / 2, position[2]]} rot={[0, -Math.PI / 2 + giro, 0]} pinta={tlalocPinta} />;

// cempasúchil: pompón de pétalos rizados
export const florGeo = (() => {
  const r: THREE.BufferGeometry[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < 64; i++) {
    const f = i / 64;
    const g = new THREE.PlaneGeometry(0.34, 0.5, 2, 2);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) p.setZ(j, Math.abs(p.getX(j)) * 0.5 + p.getY(j) ** 2 * 0.6 + (rnd(i * 9 + j) - 0.5) * 0.06);
    g.translate(0, 0.42, 0).rotateX(0.15 + f * 1.35).rotateY(i * 2.4).translate(0, 0.1 - f * 0.16, 0);
    c.setHSL(0.052 + (1 - f) * 0.018, 1, 0.3 + (1 - f) * 0.13 + rnd(i) * 0.06);
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, () => [c.r, c.g, c.b]).flat(), 3));
    r.push(g);
  }
  const g = mergeGeometries(r)!;
  g.computeVertexNormals();
  return g;
})();
export const florMat = std('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
const velasPinta = (m: THREE.MeshStandardMaterial) => {
  if (!m.name.includes('Fire')) return;
  m.color.set('#ffb040');
  m.emissive.set('#ff9a20');
  m.emissiveIntensity = 5;
  m.toneMapped = false;
};
/** Ofrenda de hoy: velas y flores de cempasúchil sobre el petate (unidades del grupo de Ofrendas) */
export const FloresYVelas: React.FC<{ t: number }> = ({ t }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const F = useMemo(() => {
    const r: [number, number, number, number][] = [];
    for (let i = 0; i < 150; i++) {
      // guirnalda alrededor del petate y dos montones
      const m = i < 90;
      const a = (i / 90) * 6.283;
      const l = i % 2 ? 1 : -1;
      const x = m ? Math.cos(a) * 0.56 : l * 0.33 + (rnd(i * 3) - 0.5) * 0.3;
      const z = m ? 0.06 + Math.sin(a) * 0.29 : 0.02 + (rnd(i * 5) - 0.5) * 0.26;
      r.push([x + (rnd(i * 7) - 0.5) * 0.03, m ? 0.05 : 0.05 + rnd(i * 11) * 0.09, z, 0.038 + rnd(i * 13) * 0.02]);
    }
    return r;
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    F.forEach(([x, y, z, e], i) => {
      o.position.set(x, y, z);
      o.rotation.set((rnd(i) - 0.5) * 0.9, i * 2, (rnd(i * 2) - 0.5) * 0.9);
      o.scale.setScalar(e);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [F]);
  return (
    <group>
      <instancedMesh ref={ref} args={[florGeo, florMat, F.length]} castShadow receiveShadow frustumCulled={false} />
      {([[0, 0.06, 0.34], [-0.16, -0.06, 0.27], [0.17, -0.05, 0.28]] as const).map(([x, z, e], i) => (
        <group key={i}>
          <Objeto k="mexico/velas" largo={e} position={[x, 0.03 + e / 2, z]} rot={[0, i * 1.9, 0]} pinta={velasPinta} />
          <pointLight position={[x, 0.08 + e, z + 0.06]} color="#ffb347" intensity={0.22 * (1 + 0.15 * Math.sin(t * 9 + i * 2))} distance={0.9} decay={1.6} />
        </group>
      ))}
    </group>
  );
};
export const LluviaLagunas: React.FC<{ s: Sitio; t: number; fuerza: number }> = ({ s, t, fuerza }) => {
  const p = useMemo(() => s.punto(0.482, 0.488), [s]);
  return (
    <group position={p} scale={0.16}>
      <Lluvia t={t} fuerza={fuerza} radio={22} alto={22} n={7000} />
    </group>
  );
};

// la gente que subía con su ofrenda a la espalda, por la orilla de la laguna
const SUBE: [number, number][] = [[0.53, 0.535], [0.52, 0.527], [0.51, 0.522], [0.502, 0.518], [0.494, 0.516]];
const Subida: React.FC<{ s: Sitio; t: number }> = ({ s, t }) => {
  const c = useMemo(() => new THREE.CatmullRomCurve3(SUBE.map(([u, v]) => s.punto(u, v).setY(0))), [s]);
  const E = 0.115;
  const L = useMemo(() => c.getLength() / E, [c]);
  return (
    <Gente
      mov="carga"
      compases={4}
      ciclo={(t * 1.15) / 1.25}
      quienes={Array.from({ length: 11 }, (_, i) => {
        const d = Math.min(0.995, Math.max(0.003, (((t * 1.15 + i * 1.75 + rnd(i) * 0.5) / L) % 1)));
        const p = c.getPointAt(d);
        const g = c.getTangentAt(d);
        const l = ((i % 2 ? 0.45 : -0.45) + (rnd(i * 3) - 0.5) * 0.3) * E;
        const x = p.x + g.z * l;
        const z = p.z - g.x * l;
        return { p: [x, s.altura(x, z) + 0.004, z] as [number, number, number], giro: Math.atan2(g.x, g.z), fase: rnd(i * 5), escala: E * (0.95 + rnd(i * 7) * 0.1) };
      })}
    />
  );
};

// ---------- las lagunas del Sol y de la Luna: cada astro sale de su laguna ----------
const pielSol = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ff9a1f';
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 5200; i++) {
    const r = 3 + rnd(i * 3) * 15;
    g.fillStyle = `rgba(${['255,226,120', '255,176,46', '232,92,14', '255,244,190'][i % 4]},${0.06 + rnd(i * 5) * 0.2})`;
    g.beginPath();
    g.ellipse(rnd(i * 7) * 1024, rnd(i * 11) * 512, r * 1.5, r * 0.7, rnd(i * 13) * 3.1, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const LAGUNA_SOL = [0.4908, 0.4847] as const;
const LAGUNA_LUNA = [0.5419, 0.5079] as const;
const lunaPropia = (m: THREE.MeshStandardMaterial) => {
  m.emissiveMap = m.map;
  m.emissive.set('#fff6e4');
  m.emissiveIntensity = 0.95;
  m.color.set('#000000');
  m.fog = false;
};
// salen: en qué parte de la frase se dice «Sol» y «Luna»
const Astros: React.FC<{ s: Sitio; t: number; x: number; salen: [number, number] }> = ({ s, t, x, salen }) => {
  const sube = (de: number) => {
    const e = Math.min(1, Math.max(0, (x - de) / 0.2));
    return 1 - (1 - e) ** 3;
  };
  const a = sube(salen[0]);
  const b = sube(salen[1]);
  const sol = s.punto(...LAGUNA_SOL).add(new THREE.Vector3(0, -0.35 + 1.0 * a + 0.02 * Math.sin(t * 1.7), 0));
  const luna = s.punto(...LAGUNA_LUNA).add(new THREE.Vector3(0, -0.25 + 0.8 * b + 0.02 * Math.sin(t * 1.5 + 2), 0));
  const r = 1 + 0.03 * Math.sin(t * 4.3);
  return (
    <group>
      <mesh position={sol} rotation={[0.2, t * 0.35, 0]} castShadow={false}>
        <sphereGeometry args={[0.3, 48, 32]} />
        <meshBasicMaterial map={pielSol} fog={false} toneMapped={false} />
      </mesh>
      <sprite position={sol} scale={[1.75 * a * r, 1.75 * a * r, 1]}>
        <spriteMaterial map={rayos!} color="#ffb347" blending={THREE.AdditiveBlending} transparent depthWrite={false} fog={false} toneMapped={false} rotation={t * 0.12} />
      </sprite>
      <pointLight position={sol.clone().add(new THREE.Vector3(0, 0.1, 0.2))} color="#ffb04a" intensity={5 * a} distance={3.2} decay={1.6} />
      <group position={luna} rotation={[0, t * 0.25, 0]}>
        <Objeto k="volcanes/luna" largo={0.44} position={[0, 0, 0]} rot={[0, 0, 0]} pinta={lunaPropia} />
      </group>
      <sprite position={luna} scale={[0.95 * b, 0.95 * b, 1]}>
        <spriteMaterial map={rayos!} color="#a9c4ff" opacity={0.55} blending={THREE.AdditiveBlending} transparent depthWrite={false} fog={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

export const EscenaMexico: React.FC<{ capa: CapaMexico; s: Sitio; t: number; x: number; nube: THREE.Texture | null; piedra: THREE.Texture | null }> = ({ capa, s, t, x, nube, piedra }) =>
  capa === 'aldea' ? <Aldea s={s} piedra={piedra} /> : capa === 'astros' || capa === 'astros_luego' ? <Astros s={s} t={t} x={x} salen={capa === 'astros' ? [0, 0.09] : [0.56, 0.78]} /> : capa === 'estrella' ? <Estrella s={s} t={t} x={x} /> : capa === 'torre' || capa === 'torre_fria' ? <Torre s={s} t={t} x={x} nube={nube} fria={capa === 'torre_fria'} /> : capa === 'mina' && piedra ? <Mina s={s} t={t} x={x} piedra={piedra} /> : capa === 'mirador' ? <Mirador s={s} /> : capa === 'subida' ? <Subida s={s} t={t} /> : capa === 'buzos' ? <Buzos s={s} t={t} x={x} piedra={piedra} /> : capa === 'tlaloc' ? <LluviaLagunas s={s} t={t} fuerza={Math.min(1, 0.35 + x)} /> : capa === 'hoy' ? <LluviaLagunas s={s} t={t} fuerza={0.45} /> : null;

/** Cámaras propias de las escenas cercanas (las demás usan TOMAS_LUGAR) */
export const camaraMexico = (capa: CapaMexico, s: Sitio, x: number, giro = 1) => {
  if (capa === 'buzos') return camaraBuzos(s, x, giro);
  if (capa === 'mina') {
    const b = s.punto(...MINA).add(new THREE.Vector3(0, 0.12, 0));
    const R = new THREE.Matrix4().makeRotationY(GIRO_MINA);
    const de = (a: number, c: number, d: number) => new THREE.Vector3(a, c, d).multiplyScalar(ESC_MINA).applyMatrix4(R).add(b);
    return { pos: de(giro * (2.5 - 1.5 * x), 1.75 + 0.15 * x, 7.4 - 1.5 * x), mira: de(-0.1, 1.45, 0) };
  }
  if (capa === 'mirador') {
    const b = baseMirador(s);
    const R = new THREE.Matrix4().makeRotationY(MIRADOR[2]);
    const de = (a: number, c: number, d: number) => new THREE.Vector3(a, c, d).multiplyScalar(ESC_MIR).applyMatrix4(R).add(b);
    const e = x * x * (3 - 2 * x);
    return { pos: de(0.1 * e, 1.7 + 0.25 * e, -3.6 + 5 * e), mira: de(giro * 0.15 * e, 1.35 - 2.9 * e, 7) };
  }
  return null;
};
