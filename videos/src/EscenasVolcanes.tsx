import { CAMARA_CIENCIA, Corte, Medida, Siete, camaraCiencia } from './Ciencia';
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { staticFile } from 'remotion';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as clonaEsqueleto } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd } from './Naturaleza';
import { Objeto } from './Paisaje';
import { Lluvia } from './Realismo';
import { Interprete, Leyenda, camaraLeyenda } from './Leyenda';
import type { Sitio } from './Lugares';

// Lo que la voz cuenta en "Volcanes de México" y el relieve de hoy no enseña: la milpa donde nació el Parícutin, la lava
// que baja, la silueta de la mujer dormida, la falda azul de Matlalcueye, los astronautas en El Pinacate y el lago que se secó.
export type CapaVolcan = 'milpa' | 'crece' | 'lava' | 'mujer' | 'falda' | 'lluvia' | 'astronautas' | 'lago' | 'tunel' | 'leyenda' | 'interprete' | 'corte' | 'siete' | 'siete_ya' | 'ancho' | 'hondo';
export const CAPAS_VOLCAN: string[] = ['milpa', 'crece', 'lava', 'mujer', 'falda', 'lluvia', 'astronautas', 'lago', 'tunel', 'leyenda', 'interprete', 'corte', 'siete', 'siete_ya', 'ancho', 'hondo'];

const RUIDO = `
float hv(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float nv(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hv(i), hv(i+vec2(1,0)), f.x), mix(hv(i+vec2(0,1)), hv(i+vec2(1,1)), f.x), f.y); }`;
// suelo sin textura repetida: terrones, grano y relieve calculados en el sombreador (unidades: metros)
export const suelto = (a: string, b: string, clave: string, extra = '') => {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.ta = { value: new THREE.Color(a) };
    sh.uniforms.tb = { value: new THREE.Color(b) };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float esc;\nvarying vec3 vC;\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = position;\nvM = position * esc;');
    sh.uniforms.esc = (m.userData.esc ??= { value: 1 });
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vC;
varying vec3 vM;
uniform vec3 ta;
uniform vec3 tb;${RUIDO}
float te(vec3 p, float f){ return (nv(p.xz * f + p.y * f * 0.9) + nv(vec2(p.x * 0.7 - p.z * 0.7 + p.y * 0.6, p.x * 0.7 + p.z * 0.7 - p.y * 0.9) * f * 1.13 + 40.0)) * 0.5; }
float altoT(vec3 p){ return te(p, 0.35) * 0.9 + te(p, 1.7) * 0.42 + te(p, 6.3) * 0.17 + te(p, 21.0) * 0.06; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hT = altoT(vM);
        diffuseColor.rgb = mix(ta, tb, smoothstep(0.45, 1.1, hT)) * (0.72 + 0.5 * te(vM, 11.0));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
          float hx = dFdx(hT), hy = dFdy(hT);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float dt = dot(sx, r1);
          normal = normalize(abs(dt) * normal - sign(dt) * (hx * r1 + hy * r2) * 0.07);
        }`)
      .replace('#include <emissivemap_fragment>', extra);
  };
  m.customProgramCacheKey = () => `suelto-${clave}`;
  return m;
};
const chispa = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const h = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  h.addColorStop(0, 'rgba(255,240,200,1)');
  h.addColorStop(0.18, 'rgba(255,170,60,0.95)');
  h.addColorStop(0.45, 'rgba(255,70,10,0.35)');
  h.addColorStop(1, 'rgba(255,30,0,0)');
  g.fillStyle = h;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const suave = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };

// ---------- carga ----------
let astro: { scene: THREE.Object3D; anim: THREE.AnimationClip } | null = null;
let mata: { geo: THREE.BufferGeometry; mat: THREE.Material }[] | null = null;
let carga: Promise<unknown> | null = null;
export const traeVolcanes = () =>
  (carga ??= Promise.all([
    new GLTFLoader().loadAsync(staticFile('modelos/volcanes/astronauta.glb')).then((g) => { astro = { scene: g.scene, anim: g.animations[0] }; }),
    new GLTFLoader().loadAsync(staticFile('modelos/volcanes/maiz.glb')).then((g) => {
      // la planta entera (42 piezas) en una malla por material, de 1 unidad de alto y con el pie en el suelo
      g.scene.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(g.scene);
      const c = b.getCenter(new THREE.Vector3());
      const e = 1 / (b.max.y - b.min.y);
      const M = new THREE.Matrix4().makeScale(e, e, e).multiply(new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z));
      const por = new Map<THREE.Material, THREE.BufferGeometry[]>();
      g.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const q = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld).applyMatrix4(M);
        const r = new THREE.BufferGeometry();
        for (const a of ['position', 'normal', 'uv']) if (q.attributes[a]) r.setAttribute(a, q.attributes[a]);
        r.setIndex(q.index);
        por.set(o.material as THREE.Material, [...(por.get(o.material as THREE.Material) ?? []), r]);
      });
      mata = [...por].map(([m, gs]) => {
        const mat = m.clone() as THREE.MeshStandardMaterial;
        if (mat.transparent) Object.assign(mat, { transparent: false, alphaTest: 0.45 });
        Object.assign(mat, { side: THREE.DoubleSide, envMapIntensity: 0.3, metalness: 0 });
        return { geo: mergeGeometries(gs)!, mat };
      });
    }),
  ]));

// ---------- la milpa de 1943: matas de maíz, la grieta que humea y el cono que crece ----------
const MILPA: [number, number] = [0.7, 0.6];
const GIRO_MILPA = -2.356; // la cámara mira al sureste, lejos del volcán de hoy
const ESC_MILPA = 0.1; // unidades por metro
const conoGeo = (() => {
  // cono de escoria de 1 de alto y 1.7 de radio, con cráter y surcos
  const g = new THREE.CylinderGeometry(0.2, 1.7, 1, 160, 60, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const h = p.getY(i) + 0.5;
    const r = Math.hypot(p.getX(i), p.getZ(i));
    const s = 1 + (0.045 * Math.sin(a * 9 + h * 2) + 0.03 * Math.sin(a * 23 + 1)) * (1 - h * 0.5) + (rnd(Math.round(a * 50) * 7 + Math.round(h * 60)) - 0.5) * 0.035;
    p.setXYZ(i, Math.cos(a) * r * s, h * (1 + 0.05 * Math.sin(a * 2 + 1) * h) - 0.02, Math.sin(a) * r * s);
  }
  g.computeVertexNormals();
  return g;
})();
const Milpa: React.FC<{ s: Sitio; t: number; x: number; nube: THREE.Texture | null; crece: boolean }> = ({ s, t, x, nube, crece }) => {
  const p = useMemo(() => s.punto(...MILPA), [s]);
  const Z = crece ? -62 : 0; // el cono, detrás de la milpa
  // de coordenadas locales (metros) a la altura del terreno, también en metros
  const suelo = useMemo(() => {
    const c = Math.cos(GIRO_MILPA);
    const q = Math.sin(GIRO_MILPA);
    return (a: number, b: number) => (s.altura(p.x + (a * c + b * q) * ESC_MILPA, p.z + (-a * q + b * c) * ESC_MILPA) - p.y) / ESC_MILPA;
  }, [s, p]);
  const { campo, matas } = useMemo(() => {
    const r = new THREE.PlaneGeometry(100, 100, 400, 160).rotateX(-Math.PI / 2);
    const v = r.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const a = v.getX(i);
      const b = v.getZ(i);
      const borde = suave((50 - Math.max(Math.abs(a), Math.abs(b))) / 5);
      v.setY(i, suelo(a, b) - 0.4 + borde * (0.55 + 0.13 * Math.sin(a * 5.2) + (rnd(i) - 0.5) * 0.05)); // surcos
    }
    r.computeVertexNormals();
    const L: THREE.Matrix4[] = [];
    const o = new THREE.Object3D();
    for (let f = -26; f <= 26; f++)
      for (let c = -26; c <= 26; c++) {
        const k = f * 71 + c * 13 + 3000;
        const a = c * 1.21 + (rnd(k) - 0.5) * 0.25;
        const b = f * 1.05 + (rnd(k * 3) - 0.5) * 0.4;
        const claro = crece ? 0 : 3.4;
        if (crece && (b < -14 || b > 21 || (Math.abs(a) < 2.4 && b > -4))) continue;
        if (Math.hypot(a, b) < claro || (!crece && Math.abs(a) < 2.1 && b > 0) || rnd(k * 5) < (crece ? 0.42 : 0.1) || (!crece && (Math.hypot(a, b) > 15 || b > 9))) continue;
        o.position.set(a, suelo(a, b) + 0.1, b);
        o.rotation.set((rnd(k * 7) - 0.5) * 0.14, k * 2.4, (rnd(k * 9) - 0.5) * 0.14);
        o.scale.setScalar(2.1 + rnd(k * 11) * 0.6);
        o.updateMatrix();
        L.push(o.matrix.clone());
      }
    const matas = mata!.map(({ geo, mat }) => {
      const m = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach((q, i) => m.setMatrixAt(i, q));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      return m;
    });
    return { campo: r, matas };
  }, [s, suelo, crece]);
  const barro = useMemo(() => suelto('#2e1c11', '#7a5233', 'barro'), []);
  const escoria = useMemo(() => suelto('#17120f', '#4a3d36', 'escoria', `
        float av = atan(vC.z, vC.x);
        float raya = 1.0 - abs(nv(vec2(av * 4.0 + nv(vM.xz * 0.8) * 0.5, vC.y * 1.3)) * 2.0 - 1.0);
        float hilo = pow(raya, 14.0) * smoothstep(0.35, 0.95, vC.y + te(vM, 1.7) * 0.25);
        float boca = smoothstep(0.9, 1.02, vC.y + te(vM, 1.7) * 0.06);
        totalEmissiveRadiance += vec3(1.9, 0.34, 0.03) * max(hilo, boca * (0.35 + 0.6 * te(vM, 3.0)));`), []);
  const alto = crece ? 3 + 28 * suave(x * 1.08) : 0.25 + 1.5 * suave((x - 0.3) / 0.7);
  escoria.userData.esc = escoria.userData.esc ?? { value: 1 };
  escoria.userData.esc.value = alto;
  const boca = suelo(0, Z) + alto;
  const e = crece ? 1 : 0.16; // tamaño del humo y de las bombas
  return (
    <group position={p} rotation={[0, GIRO_MILPA, 0]} scale={ESC_MILPA}>
      <mesh geometry={campo} material={barro} receiveShadow />
      {matas.map((m, i) => <primitive key={i} object={m} />)}
      <mesh geometry={conoGeo} material={escoria} position={[0, suelo(0, Z) - 0.03 * alto, Z]} scale={alto} castShadow receiveShadow />
      {/* luz del fuego: ilumina las matas cercanas */}
      <pointLight position={[0, boca + 0.4 * alto, Z + 0.2 * alto]} color="#ff7a2a" intensity={(crece ? 9 : 1.1) * (1 + 0.2 * Math.sin(t * 13) + 0.12 * Math.sin(t * 31))} distance={crece ? 5 : 0.9} decay={1.5} />
      {nube && Array.from({ length: 80 }, (_, i) => {
        const l = (t / (crece ? 6 : 4.5) + i / 80) % 1;
        const a = rnd(i * 3) * 6.283;
        const ab = (0.8 + l * l * 16) * e;
        const q = (4 + l * 19) * (0.8 + rnd(i * 5) * 0.5) * e;
        return (
          <sprite key={i} position={[Math.cos(a) * ab + l * l * 12 * e, boca + l * 42 * e, Z + Math.sin(a) * ab]} scale={[q, q, 1]}>
            <spriteMaterial map={nube} color={l < 0.1 ? '#f0a060' : crece ? (i % 3 ? '#6a625d' : '#8b837b') : i % 3 ? '#b9b2ab' : '#d8d3cd'} transparent opacity={Math.min(1, l * 9) * (1 - l * l) * (crece ? 0.95 : 0.6)} depthWrite={false} rotation={rnd(i * 13) * 6 + l} />
          </sprite>
        );
      })}
      {/* piedras encendidas que salen por la boca */}
      {Array.from({ length: crece ? 70 : 26 }, (_, i) => {
        const d = 1.5 + rnd(i * 3) * 0.9;
        const l = ((t + i * 0.37) % d) / d;
        const a = rnd(i * 7 + Math.floor((t + i * 0.37) / d)) * 6.283;
        const v = (6 + rnd(i * 5) * 9) * e;
        const f = Math.max(0, 1 - l * 0.8);
        const tm = (0.5 + rnd(i * 11) * 1.1) * (crece ? 1 : 0.13);
        return (
          <sprite key={`b${i}`} position={[Math.cos(a) * v * l, boca + 4 * (12 + rnd(i * 9) * 12) * e * l * (0.85 - l), Z + Math.sin(a) * v * l]} scale={[tm, tm, 1]}>
            <spriteMaterial map={chispa!} color={new THREE.Color(1.6, 0.5 + 0.7 * f, 0.4 + 0.5 * f)} transparent opacity={0.25 + 0.75 * f} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
};

// ---------- ríos de lava sobre el relieve real ----------
type Ruta = { pts: [number, number][]; ancho: number };
const RUTAS: Record<string, Ruta[]> = {
  paricutin: [{ pts: [[0.442, 0.55], [0.462, 0.49], [0.43, 0.4], [0.4, 0.31], [0.43, 0.23], [0.47, 0.17]], ancho: 0.034 }, { pts: [[0.45, 0.56], [0.51, 0.47], [0.57, 0.37], [0.6, 0.27]], ancho: 0.03 }],
  colima: [{ pts: [[0.49, 0.68], [0.465, 0.725], [0.44, 0.78], [0.41, 0.84]], ancho: 0.009 }, { pts: [[0.49, 0.68], [0.505, 0.74], [0.51, 0.8], [0.5, 0.87]], ancho: 0.008 }, { pts: [[0.49, 0.68], [0.45, 0.695], [0.4, 0.72]], ancho: 0.007 }],
};
const Lava: React.FC<{ s: Sitio; t: number; x: number; lugar: string }> = ({ s, t, x, lugar }) => {
  const u = useMemo(() => ({ reloj: { value: 0 }, llega: { value: 0 } }), []);
  const o = useMemo(() => {
    const g = s.geo.clone();
    const p = g.attributes.position;
    const m = new Float32Array(p.count * 2);
    const R = RUTAS[lugar] ?? [];
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) / 24 + 0.5;
      const b = p.getZ(i) / 24 + 0.5;
      let mejor = 0;
      let lejos = 0;
      for (const { pts, ancho } of R) {
        let total = 0;
        const largos = pts.slice(1).map((q, j) => Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1]));
        const suma = largos.reduce((c, d) => c + d, 0);
        largos.forEach((l, j) => {
          const [c, d] = pts[j];
          const [e, f] = pts[j + 1];
          const k = Math.min(1, Math.max(0, ((a - c) * (e - c) + (b - d) * (f - d)) / (l * l)));
          const q = (total + k * l) / suma;
          const w = 1 - Math.hypot(a - c - (e - c) * k, b - d - (f - d) * k) / (ancho * (0.55 + 1.1 * q));
          if (w > mejor) { mejor = w; lejos = q; }
          total += l;
        });
      }
      m[i * 2] = mejor;
      m[i * 2 + 1] = lejos;
      p.setY(i, p.getY(i) + 0.006 + 0.05 * Math.min(1, mejor * 2));
    }
    g.setAttribute('cauce', new THREE.BufferAttribute(m, 2));
    const mat = new THREE.MeshStandardMaterial({ color: '#241c1a', transparent: true, depthWrite: false, roughness: 0.95, envMapIntensity: 0.05, polygonOffset: true, polygonOffsetFactor: -2 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cauce;\nvarying vec2 vK;\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = cauce;\nvL = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec2 vK;\nvarying vec3 vL;\nuniform float reloj;\nuniform float llega;${RUIDO}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float bo = nv(vL.xz * 6.0) * 0.6 + nv(vL.xz * 15.0) * 0.4;
          float hay = smoothstep(0.0, 0.08, vK.x) * smoothstep(0.12, 0.3, vK.x + (bo - 0.5) * 0.55) * smoothstep(0.0, 0.035, llega - vK.y + (bo - 0.5) * 0.06);
          if (hay < 0.01) discard;
          diffuseColor.a = hay;`)
        .replace('#include <emissivemap_fragment>', `
          vec2 qv = vL.xz * 5.0 + vec2(nv(vL.xz * 3.0 + reloj * 0.10), nv(vL.zx * 3.0 - reloj * 0.12)) * 1.6;
          float g1 = 1.0 - abs(nv(qv * 1.7) * 2.0 - 1.0);
          float g2 = 1.0 - abs(nv(qv * 4.6 + 9.0) * 2.0 - 1.0);
          float gr = pow(g1, 9.0) * 0.75 + pow(g2, 12.0) * 0.4;
          float frente = smoothstep(0.12, 0.0, llega - vK.y);
          float viva = clamp(gr + smoothstep(0.55, 1.0, vK.x) * 0.38 * (0.4 + g1 * 0.6) + frente * 0.22 - vK.y * 0.12, 0.0, 1.0);
          totalEmissiveRadiance += mix(vec3(0.7, 0.03, 0.0), vec3(1.9, 0.55, 0.06), viva) * viva * 1.15;`);
    };
    mat.customProgramCacheKey = () => 'lava-relieve';
    const o = new THREE.Mesh(g, mat);
    o.receiveShadow = true;
    return o;
  }, [s, lugar]);
  u.reloj.value = t;
  u.llega.value = 0.18 + 1.0 * Math.min(1, x * 1.1);
  const b = useMemo(() => s.punto(...((RUTAS[lugar] ?? RUTAS.colima)[0].pts[0])), [s, lugar]);
  return (
    <group>
      <primitive object={o} />
      <pointLight position={[b.x, b.y + 0.35, b.z]} color="#ff6a20" intensity={7 * (1 + 0.15 * Math.sin(t * 9))} distance={4} decay={1.7} />
      {Array.from({ length: 60 }, (_, i) => {
        const d = 1.4 + rnd(i * 3);
        const l = ((t + i * 0.31) % d) / d;
        const a = rnd(i * 7 + Math.floor((t + i * 0.31) / d)) * 6.283;
        const v = 0.25 + rnd(i * 5) * 0.6;
        const f = Math.max(0, 1 - l * 0.85);
        const tm = 0.04 + rnd(i * 11) * 0.06;
        return (
          <sprite key={i} position={[b.x + Math.cos(a) * v * l, b.y + 4 * (0.5 + rnd(i * 9) * 0.7) * l * (0.9 - l), b.z + Math.sin(a) * v * l]} scale={[tm, tm, 1]}>
            <spriteMaterial map={chispa!} transparent opacity={0.25 + 0.75 * f} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
        );
      })}
    </group>
  );
};

// ---------- la silueta de la mujer dormida: una línea de luz sobre la cresta, de la cabeza a los pies ----------
const rotulo = (texto: string) => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d')!;
  g.font = "118px 'Bebas Neue', Arial, sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 16;
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(20,14,10,0.85)';
  g.strokeText(texto, 256, 84);
  g.fillStyle = '#ffe9a8';
  g.fillText(texto, 256, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const Mujer: React.FC<{ s: Sitio; x: number; t: number }> = ({ s, x, t }) => {
  const { hilo, halo, letras } = useMemo(() => {
    const R: THREE.Vector3[] = [];
    for (let v = 0.135; v <= 0.372; v += 0.0035) {
      let m = new THREE.Vector3(0, -9, 0);
      for (let q = 0.36; q < 0.6; q += 0.003) { const p = s.punto(q, v); if (p.y > m.y) m = p; }
      R.push(m);
    }
    // la cresta salta de un pico a otro: se suaviza de lado y se deja la altura real
    const S = R.map((p, i) => {
      const w = R.slice(Math.max(0, i - 3), i + 4);
      const h = R.slice(Math.max(0, i - 1), i + 2);
      return new THREE.Vector3(w.reduce((a, b) => a + b.x, 0) / w.length - 0.12, h.reduce((a, b) => a + b.y, 0) / h.length + 0.07, p.z);
    });
    const c = new THREE.CatmullRomCurve3(S);
    const en = (v: number) => { const z = (v - 0.5) * 24; return S.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)).clone(); };
    return {
      hilo: new THREE.TubeGeometry(c, 500, 0.02, 10),
      halo: new THREE.TubeGeometry(c, 500, 0.07, 10),
      letras: ([['LA CABEZA', 0.182, 0.3], ['EL PECHO', 0.24, 0.45], ['LOS PIES', 0.354, 0.75]] as const).map(([w, v, k]) => ({ map: rotulo(w), p: en(v).add(new THREE.Vector3(0, v < 0.2 ? 0.42 : v < 0.3 ? 0.95 : 0.42, v < 0.2 ? -0.05 : v > 0.3 ? -0.15 : 0)), k })),
    };
  }, [s]);
  const n = Math.floor((500 * 60 * suave(0.06 + x * 1.5)) / 6) * 6;
  hilo.setDrawRange(0, n);
  halo.setDrawRange(0, n);
  const late = 0.85 + 0.15 * Math.sin(t * 3);
  return (
    <group>
      <mesh geometry={hilo}><meshBasicMaterial color={new THREE.Color(1.5, 1.05, 0.35)} toneMapped={false} fog={false} /></mesh>
      <mesh geometry={halo}><meshBasicMaterial color="#ffc860" transparent opacity={0.3 * late} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} /></mesh>
      {letras.map(({ map, p, k }, i) => {
        const a = suave((x - k * 0.62) / 0.08);
        return a > 0 ? (
          <sprite key={i} position={p} scale={[1.75 * (0.8 + 0.2 * a), 0.55 * (0.8 + 0.2 * a), 1]}>
            <spriteMaterial map={map} transparent opacity={a} depthTest={false} fog={false} toneMapped={false} />
          </sprite>
        ) : null;
      })}
    </group>
  );
};

// ---------- la falda azul de Matlalcueye: pliegues de tela que bajan por las laderas ----------
const Falda: React.FC<{ s: Sitio; x: number; t: number }> = ({ s, x, t }) => {
  const u = useMemo(() => ({ baja: { value: 0 }, reloj: { value: 0 } }), []);
  const o = useMemo(() => {
    const g = s.geo.clone();
    const p = g.attributes.position;
    let cima = 0;
    for (let i = 0; i < p.count; i++) cima = Math.max(cima, p.getY(i));
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.02);
    const mat = new THREE.MeshPhysicalMaterial({ color: '#1f6fae', transparent: true, depthWrite: false, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#8fd0ff'), sheenRoughness: 0.4, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -2 });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u, { cima: { value: cima } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vF;\nuniform float baja;\nuniform float reloj;\nuniform float cima;${RUIDO}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float af = atan(vF.z, vF.x);
          float hf = (cima - vF.y) / cima;              // 0 en la cima, 1 en el llano
          float on = 0.018 * sin(af * 26.0 + reloj * 1.4) + 0.02 * sin(af * 7.0);
          float cint = smoothstep(0.2, 0.3, hf + (nv(vF.xz * 1.8) - 0.5) * 0.09);
          float orla = 0.26 + 0.34 * baja + on;
          float tela = cint * (1.0 - smoothstep(orla - 0.012, orla, hf));
          if (tela < 0.01) discard;
          float plie = 0.5 + 0.5 * sin(af * 54.0 + 3.0 * nv(vec2(af * 5.0, hf * 7.0)) + reloj * 0.5);
          float franja = smoothstep(0.014, 0.008, abs(hf - orla + 0.045));
          vec3 azul = mix(vec3(0.004, 0.045, 0.16), vec3(0.03, 0.27, 0.56), plie * plie);
          azul = mix(azul, vec3(0.35, 0.68, 0.82), franja * 0.35);
          azul = mix(azul, vec3(0.75, 0.62, 0.2), smoothstep(0.014, 0.008, abs(hf - orla + 0.012)));
          diffuseColor.rgb = azul;
          diffuseColor.a = tela * 0.8;`);
    };
    mat.customProgramCacheKey = () => 'falda-azul';
    const o = new THREE.Mesh(g, mat);
    o.receiveShadow = true;
    return o;
  }, [s]);
  u.baja.value = suave(x * 1.7);
  u.reloj.value = t;
  return <primitive object={o} />;
};
const Aguacero: React.FC<{ s: Sitio; t: number; x: number; nube: THREE.Texture | null }> = ({ s, t, x, nube }) => {
  const p = useMemo(() => s.punto(0.5, 0.5), [s]);
  const f = suave(0.25 + x * 1.6);
  return (
    <group>
      <group position={[0, 0, 0]} scale={0.34}><Lluvia t={t} fuerza={f} radio={26} alto={22} n={9000} /></group>
      {nube && Array.from({ length: 46 }, (_, i) => {
        const a = rnd(i * 3) * 6.283;
        const r = Math.sqrt(rnd(i * 5)) * 6.5;
        const e = 3 + rnd(i * 7) * 3;
        return (
          <sprite key={i} position={[p.x + Math.cos(a) * r + Math.sin(t * 0.1 + i) * 0.4, p.y + 0.7 + rnd(i * 9) * 0.9, p.z + Math.sin(a) * r]} scale={[e * 1.6, e * 0.75, 1]}>
            <spriteMaterial map={nube} color={i % 3 ? '#77828c' : '#9aa4ac'} transparent opacity={0.55 * f} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

// ---------- El Pinacate: astronautas que practican al borde de El Elegante, con la Luna al fondo ----------
const ESC_AST = 0.15; // unidades por metro de la escena cercana
const BORDE: [number, number] = [0.487, 0.628];
const Astronauta: React.FC<{ t: number; p: [number, number, number]; giro: number; fase: number }> = ({ t, p, giro, fase }) => {
  const [o, mezcla] = useMemo(() => {
    const o = clonaEsqueleto(astro!.scene);
    o.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      const q = m.material as THREE.MeshStandardMaterial;
      q.roughness = q.name === 'material_2' ? 0.85 : 0.7;
      q.envMapIntensity = 0.6;
    });
    const mezcla = new THREE.AnimationMixer(o);
    mezcla.clipAction(astro!.anim).play();
    return [o, mezcla];
  }, []);
  mezcla.setTime((t + fase) % astro!.anim.duration);
  return <group position={p} rotation={[0, giro, 0]} scale={0.6}><primitive object={o} /></group>;
};
const Astronautas: React.FC<{ s: Sitio; t: number }> = ({ s, t }) => {
  const b = useMemo(() => s.punto(...BORDE), [s]);
  const h = (a: number, c: number) => (s.altura(b.x + a * ESC_AST, b.z + c * ESC_AST) - b.y) / ESC_AST;
  const rocas = useMemo(() => Array.from({ length: 90 }, (_, i) => {
    const a = (rnd(i * 3) - 0.5) * 26;
    const c = (rnd(i * 5) - 0.62) * 13;
    return { a, c, e: 0.12 + rnd(i * 7) ** 3 * 0.9, i };
  }), []);
  const oscura = (m: THREE.MeshStandardMaterial) => m.color.set('#9a7f6d');
  return (
    <group position={b} scale={ESC_AST}>
      {[[-1.5, -0.6, 0], [0.7, -1.7, 0.9], [2.7, -0.2, 1.9]].map(([a, c, f], i) => {
        const q = a + (t * 0.32) % 6 - 1.6;
        return <Astronauta key={i} t={t} p={[q, h(q, c), c]} giro={Math.PI / 2 + (i - 1) * 0.18} fase={f} />;
      })}
      {rocas.map(({ a, c, e, i }) => <Objeto key={i} k="mexico/roca" largo={e} position={[a, h(a, c) + e * 0.18, c]} rot={[i, i * 2, i * 3]} pinta={oscura} />)}
      {([[-6.4, -3.2, 5.2], [6.3, -2.6, 4.4], [-4.3, 1.6, 3.4]] as const).map(([a, c, e], i) => <Objeto key={`s${i}`} k="volcanes/saguaro" largo={e} position={[a, h(a, c) + e * 0.47, c]} rot={[0, i * 2.1, 0]} />)}
    </group>
  );
};
const lunaPinta = (m: THREE.MeshStandardMaterial) => {
  m.emissiveMap = m.map;
  m.emissive.set('#fff6e4');
  m.emissiveIntensity = 0.95;
  m.color.set('#000000');
  m.fog = false;
};
export const Luna: React.FC<{ p: [number, number, number]; d: number }> = ({ p, d }) => <Objeto k="volcanes/luna" largo={d} position={p} rot={[0, 0, 0]} pinta={lunaPinta} />;

// ---------- Rincón de Parangueo: el lago que había y el túnel por donde se entra ----------
const PARANGUEO: [number, number] = [0.226, 0.28];
const Lago: React.FC<{ s: Sitio; t: number; x: number }> = ({ s, t, x }) => {
  const c = useMemo(() => s.punto(...PARANGUEO), [s]);
  const m = useMemo(() => {
    const u = { reloj: { value: 0 } };
    const q = new THREE.MeshPhysicalMaterial({ color: '#0f5450', roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.2, transparent: true, opacity: 0.93 });
    q.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vA;\nuniform float reloj;${RUIDO}
        float ov(vec2 p){ return 0.6 * nv(p + reloj * 0.6) + 0.4 * nv(p * 2.3 - reloj * 0.8); }`).replace('#include <normal_fragment_maps>', `
        vec2 qa = vA.xy * 26.0; float a0 = ov(qa);
        normal = normalize(normal - (viewMatrix * vec4(vec3(ov(qa + vec2(0.1, 0.0)) - a0, 0.0, a0 - ov(qa + vec2(0.0, 0.1))) * 0.45, 0.0)).xyz);`);
    };
    q.customProgramCacheKey = () => 'lago-parangueo';
    return { q, u };
  }, []);
  m.u.reloj.value = t;
  const y = c.y + 0.34 * (1 - suave((x - 0.28) / 0.62)) - 0.03;
  return <mesh position={[c.x, y, c.z]} rotation={[-Math.PI / 2, 0, 0]} material={m.q} receiveShadow><circleGeometry args={[1.36, 96]} /></mesh>;
};
// túnel de unos 400 m que atraviesa la pared del cráter
const LARGO_TUNEL = 1.9;
const RADIO_TUNEL = 0.13;
const ejeTunel = (s: Sitio) => {
  const c = s.punto(...PARANGUEO);
  const d = new THREE.Vector3(0.94, 0, 0.34).normalize(); // del cráter hacia afuera
  // la boca interior queda donde la pared empieza a subir
  let r = 0.9;
  while (r < 2.4 && s.altura(c.x + d.x * r, c.z + d.z * r) < c.y + 0.22) r += 0.02;
  const boca = new THREE.Vector3(c.x + d.x * (r - 0.12), c.y + 0.25, c.z + d.z * (r - 0.12));
  return { boca, d, c };
};
const Tunel: React.FC<{ s: Sitio; t: number }> = ({ s, t }) => {
  const { boca, d } = useMemo(() => ejeTunel(s), [s]);
  const { geo, mat } = useMemo(() => {
    const g = new THREE.CylinderGeometry(RADIO_TUNEL, RADIO_TUNEL, LARGO_TUNEL, 72, 260, true).rotateX(Math.PI / 2).translate(0, 0, LARGO_TUNEL / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getY(i), p.getX(i));
      const z = p.getZ(i);
      const r = RADIO_TUNEL * (1 + 0.09 * Math.sin(a * 5 + z * 23) + 0.07 * Math.sin(a * 9 - z * 41) + (rnd(Math.round((a + 3.15) * 11.4) * 13 + Math.round(z * 137) * 7) - 0.5) * 0.12);
      p.setXY(i, Math.cos(a) * r, Math.max(-RADIO_TUNEL * (0.62 + 0.03 * Math.sin(z * 60 + a * 3)), Math.sin(a) * r)); // piso plano
    }
    g.computeVertexNormals();
    const mat = suelto('#3a2a1e', '#a08468', 'tunel');
    mat.side = THREE.BackSide;
    mat.userData.esc = { value: 26 };
    return { geo: g, mat };
  }, []);
  return (
    <group position={boca} rotation={[0, Math.atan2(d.x, d.z), 0]}>
      <mesh geometry={geo} material={mat} receiveShadow />
      <mesh position={[0, 0, LARGO_TUNEL]} rotation={[0, Math.PI, 0]}><circleGeometry args={[RADIO_TUNEL * 1.2, 24]} /><meshBasicMaterial color="#040302" /></mesh>
      {[0.35, 0.8, 1.25, 1.7].map((z, i) => <pointLight key={z} position={[0.05, RADIO_TUNEL * 0.6, z]} color="#ffb060" intensity={0.02 * (1 + 0.12 * Math.sin(t * 11 + i * 2))} distance={0.6} decay={1.6} />)}
      <pointLight position={[0, 0.02, -0.02]} color="#eaf4ff" intensity={0.05} distance={0.7} decay={1.4} />
    </group>
  );
};

export const EscenaVolcan: React.FC<{ capa: CapaVolcan; lugar: string; s: Sitio; t: number; x: number; nube: THREE.Texture | null }> = ({ capa, lugar, s, t, x, nube }) => {
  if (capa === 'corte') return <Corte s={s} t={t} x={x} lugar={lugar} nube={nube} />;
  if (capa === 'siete' || capa === 'siete_ya') return <Siete s={s} t={t} x={x} fin={capa === 'siete' ? 0.62 : 0.3} />;
  if (capa === 'ancho' || capa === 'hondo') return <Medida s={s} x={x} cual={capa} />;
  if (capa === 'milpa' || capa === 'crece') return <Milpa key={capa} s={s} t={t} x={x} nube={nube} crece={capa === 'crece'} />;
  if (capa === 'lava') return <Lava s={s} t={t} x={x} lugar={lugar} />;
  if (capa === 'mujer') return <Mujer s={s} x={x} t={t} />;
  if (capa === 'falda') return <Falda s={s} x={x} t={t} />;
  if (capa === 'lluvia') return <Aguacero s={s} t={t} x={x} nube={nube} />;
  if (capa === 'lago') return <Lago s={s} t={t} x={x} />;
  if (capa === 'leyenda') return <Leyenda s={s} t={t} nube={nube} />;
  if (capa === 'interprete') return <Interprete s={s} t={t} />;
  if (capa === 'tunel') return <Tunel s={s} t={t} />;
  const b = s.punto(...BORDE);
  return (
    <group>
      <Astronautas s={s} t={t} />
      <Luna p={[b.x + 1.1, b.y + 3.7, b.z - 17]} d={3.3} />
    </group>
  );
};

/** Cámaras propias de las escenas cercanas (las demás usan TOMAS_LUGAR) */
export const camaraVolcan = (capa: string | undefined, s: Sitio, x: number, giro = 1) => {
  if (capa === 'leyenda' || capa === 'interprete') return camaraLeyenda(capa, s, x, giro);
  if (capa && CAMARA_CIENCIA.includes(capa)) return camaraCiencia(capa, s, x, giro);
  const e = suave(x);
  if (capa === 'milpa' || capa === 'crece') {
    const b = s.punto(...MILPA);
    const R = new THREE.Matrix4().makeRotationY(GIRO_MILPA);
    const de = (a: number, c: number, d: number) => new THREE.Vector3(a, c, d).multiplyScalar(ESC_MILPA).applyMatrix4(R).add(b);
    const c = capa === 'milpa' ? { pos: de(giro * (2.4 - 1.6 * e), 2.1 + 0.5 * e, 11 - 3.2 * e), mira: de(0, 1.3 + 0.5 * e, 0) } : { pos: de(giro * (7 - 9 * e), 2.9 + 1.6 * e, 23 + 7 * e), mira: de(0, 3 + 8 * e, -62) };
    c.pos.y = Math.max(c.pos.y, s.altura(c.pos.x, c.pos.z) + 0.16);
    return c;
  }
  if (capa === 'astronautas') {
    const b = s.punto(...BORDE);
    const de = (a: number, c: number, d: number) => new THREE.Vector3(a, c, d).multiplyScalar(ESC_AST).add(b);
    const c = { pos: de(giro * (1.8 - 2.6 * e), 1.9 + 0.5 * e, 9 - 1.6 * e), mira: de(0.6, 2.2, -2) };
    c.pos.y = Math.max(c.pos.y, s.altura(c.pos.x, c.pos.z) + 0.12);
    return c;
  }
  if (capa === 'tunel') {
    const { boca, d, c } = ejeTunel(s);
    const q = 1.45 - 1.36 * e; // de adentro del cerro a la luz del cráter
    const pos = boca.clone().add(d.clone().multiplyScalar(q));
    pos.y += -0.005 + 0.02 * suave((0.3 - q) / 0.2);
    return { pos, mira: q > 0 ? boca.clone().add(d.clone().multiplyScalar(-1)).setY(boca.y - 0.01 + 0.13 * suave((0.42 - q) / 0.33)) : new THREE.Vector3(c.x, boca.y - 0.11, c.z).lerp(boca.clone().add(d.clone().multiplyScalar(-1)).setY(boca.y - 0.11), 1 + q * 2) };
  }
  return null;
};
