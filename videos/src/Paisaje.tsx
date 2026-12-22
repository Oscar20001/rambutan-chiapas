import React, { useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { staticFile } from 'remotion';
import { Modelo, useCarga } from './ModelosReales';
import { ArbolSombra } from './Antiguos';
import { rnd } from './Naturaleza';

// Terreno, mar y polvo con más detalle para las escenas de la conquista, y objetos sueltos descargados.
const lienzo = (n: number, pinta: (g: CanvasRenderingContext2D) => void) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  pinta(c.getContext('2d')!);
  const x = new THREE.CanvasTexture(c);
  x.colorSpace = THREE.SRGBColorSpace;
  return x;
};
let pasto: THREE.Texture | null = null;
const traePasto = () =>
  new THREE.TextureLoader().loadAsync(staticFile('relieves/pasto.jpg')).then((x) => {
    x.colorSpace = THREE.SRGBColorSpace;
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.anisotropy = 8;
    pasto = x;
  });

const PLANTAS = ['arbustoA', 'helechoB', 'arbustoB', 'calateaA', 'helechoA'];
/** Cerro con relieve irregular, pasto real, matas y árboles en la cima. `altura` = cima; la base queda bajo el suelo. */
export const Cerro: React.FC<{ position: [number, number, number]; radio?: number; cima?: number; arboles?: number; matas?: number }> = ({ position, radio = 12, cima = 7, arboles = 7, matas = 40 }) => {
  const ok = useCarga(() => !!pasto, traePasto);
  const h = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    const f = Math.max(-0.4, Math.cos(Math.min(1.25, r / radio) * Math.PI * 0.5));
    return cima * f * (0.96 + 0.05 * Math.sin(x * 0.55 + 1) * Math.cos(z * 0.48)) + 0.16 * Math.sin(x * 1.7 + z * 0.9) * Math.sin(z * 1.9);
  };
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(radio * 2.5, radio * 2.5, 110, 110);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const uv = g.attributes.uv;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      p.setY(i, h(x, z));
      uv.setXY(i, x / 2.6, z / 2.6);
      const m = 0.85 + 0.25 * Math.sin(x * 0.7 + Math.sin(z * 0.9)) * Math.sin(z * 0.6 + 2);
      c.set([m * 1.02, m, m * 0.88], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={position}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial key={ok ? 'a' : 'b'} map={pasto} vertexColors color="#a9bf7c" roughness={1} envMapIntensity={0.15} />
      </mesh>
      {Array.from({ length: matas }, (_, i) => {
        const a = rnd(i * 2.7) * 6.28;
        const r = radio * (0.25 + 0.8 * Math.sqrt(rnd(i * 5.1)));
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        return <Modelo key={i} tipo={PLANTAS[i % 5]} position={[x, h(x, z) - 0.05, z]} giro={i * 1.7} escala={0.9 + rnd(i * 3) * 0.9} />;
      })}
      {Array.from({ length: arboles }, (_, i) => {
        const a = Math.PI * (1.05 + (0.9 * i) / arboles) + rnd(i) * 0.2;
        const r = radio * (0.35 + 0.35 * rnd(i * 7));
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        return <ArbolSombra key={`a${i}`} position={[x, h(x, z) - 0.1, z]} semilla={i * 2.3 + 1} escala={0.55 + rnd(i * 9) * 0.35} />;
      })}
    </group>
  );
};

// arena o tierra con orillas irregulares que se pierden en el pasto
const arena = lienzo(512, (g) => {
  g.clearRect(0, 0, 512, 512);
  const im = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++)
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      const w = (2 * Math.PI * y) / 512; // se repite a lo largo
      const orilla = 0.12 + 0.05 * Math.sin(w * 3 + 1) + 0.035 * Math.sin(w * 7) + 0.02 * Math.sin(w * 17 + 2);
      const orilla2 = 0.12 + 0.05 * Math.sin(w * 2 + 4) + 0.035 * Math.sin(w * 9 + 1) + 0.02 * Math.sin(w * 19);
      const u = x / 512;
      const a = Math.min(1, Math.max(0, Math.min((u - orilla) / 0.12, (1 - u - orilla2) / 0.12)));
      const huella = 0.06 * Math.exp(-(((u - 0.36) / 0.06) ** 2)) + 0.06 * Math.exp(-(((u - 0.64) / 0.06) ** 2));
      const n = 0.86 + 0.16 * rnd(x * 1.37 + y * 7.91) + 0.06 * Math.sin(x * 0.09 + 3 * Math.sin(w * 4)) - huella;
      im.data[i] = 214 * n;
      im.data[i + 1] = 188 * n;
      im.data[i + 2] = 148 * n;
      im.data[i + 3] = 255 * a * (0.75 + 0.25 * rnd(x * 3.1 + y * 1.7));
    }
  g.putImageData(im, 0, 0);
});
export const Vereda: React.FC<{ position: [number, number, number]; ancho: number; largo: number; color?: string; giro?: number }> = ({ position, ancho, largo, color = '#ffffff', giro = 0 }) => {
  const map = useMemo(() => {
    const x = arena?.clone() ?? null;
    if (x) {
      x.wrapT = THREE.RepeatWrapping;
      x.repeat.set(1, largo / (ancho * 1.6));
      x.anisotropy = 8;
    }
    return x;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, giro]} position={position} receiveShadow>
      <planeGeometry args={[ancho, largo]} />
      <meshStandardMaterial map={map} color={color} transparent depthWrite={false} roughness={1} envMapIntensity={0.1} polygonOffset polygonOffsetFactor={-1} />
    </mesh>
  );
};

/** Mar abierto: turquesa en la orilla, azul al fondo, oleaje y espuma. La orilla está en z = position[2]. */
const reloj = { value: 0 };
export const Mar: React.FC<{ t: number; position: [number, number, number] }> = ({ t, position }) => {
  reloj.value = t;
  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ roughness: 0.16, metalness: 0, envMapIntensity: 0.9, clearcoat: 0.3, clearcoatRoughness: 0.2 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = reloj;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = vec3(position.x, 0.0, 75.0 - position.y);');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vM; uniform float uT;
float hz(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hz(i), hz(i+vec2(1,0)), f.x), mix(hz(i+vec2(0,1)), hz(i+vec2(1,1)), f.x), f.y); }
float olas(vec2 p){
  float v = 0.34 * sin(p.y * 0.55 + uT * 0.9 + 1.6 * rz(p * 0.07)) + 0.2 * sin(p.y * 1.1 - p.x * 0.35 + uT * 1.3);
  v += 0.35 * rz(p * 0.6 + vec2(uT * 0.25, uT * 0.4)) + 0.16 * rz(p * 1.7 - vec2(uT * 0.5, uT * 0.3)) + 0.07 * rz(p * 4.3 + vec2(uT * 0.7, 0.0));
  return v;
}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
float dO = vM.z;
float hondo = smoothstep(0.0, 34.0, dO + 4.0 * rz(vM.xz * 0.12));
vec3 cM = mix(vec3(0.16, 0.50, 0.48), vec3(0.02, 0.13, 0.22), hondo);
float cresta = olas(vM.xz);
cM += vec3(0.05, 0.10, 0.10) * smoothstep(0.55, 1.0, cresta) * (1.0 - 0.6 * hondo);
float rompe = 0.0;
for (int i = 0; i < 3; i++) {
  float f = fract(uT * 0.11 + float(i) / 3.0);
  float z0 = 9.0 * (1.0 - f) + 1.3 * rz(vec2(vM.x * 0.22 + float(i) * 9.0, uT * 0.12));
  float an = 0.35 + 1.1 * f;
  rompe += smoothstep(an, 0.0, abs(dO - z0)) * smoothstep(0.0, 0.25, f) * (0.45 + 0.75 * rz(vM.xz * vec2(1.6, 3.2) + uT * 0.4));
}
rompe += smoothstep(1.4, 0.2, dO + 0.8 * rz(vec2(vM.x * 0.5, uT * 0.35))) * (0.5 + 0.6 * rz(vM.xz * 3.0 + uT * 0.3));
cM = mix(cM, vec3(0.93, 0.96, 0.95), clamp(rompe, 0.0, 0.95));
diffuseColor.rgb = cM;`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
{ float e = 0.12; float lejos = 1.0 / (1.0 + 0.02 * length(vViewPosition));
  vec2 gO = vec2(olas(vM.xz + vec2(e, 0.0)) - olas(vM.xz), olas(vM.xz + vec2(0.0, e)) - olas(vM.xz)) / e;
  normal = normalize((viewMatrix * vec4(normalize(vec3(-gO.x * 0.55 * lejos, 1.0, -gO.y * 0.55 * lejos)), 0.0)).xyz); }`,
        );
    };
    return m;
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[position[0], position[1], position[2] + 75]} material={mat} receiveShadow>
      <planeGeometry args={[320, 150]} />
    </mesh>
  );
};

const humo = lienzo(128, (g) => {
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [64 + (rnd(i) - 0.5) * 52, 64 + (rnd(i * 3) - 0.5) * 52, 18 + rnd(i * 5) * 20];
    const q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(255,255,255,0.16)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 128, 128);
  }
});
/** Polvo suave que se levanta y se dispersa; fuerza de 0 a 1 */
export const Polvareda: React.FC<{ centro: [number, number, number]; fuerza: number; t: number; n?: number; abre?: number; color?: string }> = ({ centro, fuerza, t, n = 22, abre = 1.6, color = '#cdb08a' }) =>
  fuerza > 0 ? (
    <group position={centro}>
      {Array.from({ length: n }, (_, i) => {
        const a = rnd(i) * 6.28;
        const r = 0.2 + (0.4 + 0.6 * fuerza) * abre * rnd(i * 3);
        const s = 0.7 + rnd(i * 5) * 1.3 * (0.6 + 0.6 * fuerza);
        return (
          <sprite key={i} position={[Math.cos(a) * r, 0.15 + rnd(i * 7) * 0.9 * fuerza + 0.05 * Math.sin(t + i), Math.sin(a) * r]} scale={[s, s * 0.8, 1]}>
            <spriteMaterial map={humo} color={color} transparent opacity={0.55 * fuerza} depthWrite={false} rotation={i + t * 0.15} />
          </sprite>
        );
      })}
    </group>
  ) : null;

// ---------- objetos sueltos ----------
const objetos: Record<string, THREE.Group> = {};
/** Objeto de public/modelos centrado; su lado más largo mide `largo` metros. */
export const Objeto: React.FC<{ k: string; largo: number; position: [number, number, number]; rot?: [number, number, number] }> = ({ k, largo, position, rot = [0, 0, 0] }) => {
  const ok = useCarga(
    () => !!objetos[k],
    () =>
      new GLTFLoader().loadAsync(staticFile(`modelos/${k}.glb`)).then(({ scene }) => {
        const b = new THREE.Box3().setFromObject(scene);
        const d = b.getSize(new THREE.Vector3());
        scene.position.sub(b.getCenter(new THREE.Vector3()));
        scene.traverse((m) => {
          if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
        });
        const g = new THREE.Group();
        g.add(scene);
        g.scale.setScalar(1 / Math.max(d.x, d.y, d.z));
        objetos[k] = g;
      }),
  );
  const o = useMemo(() => (ok ? objetos[k].clone() : null), [ok, k]);
  return o ? (
    <group position={position} rotation={rot} scale={largo}>
      <primitive object={o} />
    </group>
  ) : null;
};

let ave: { o: THREE.Object3D; clip: THREE.AnimationClip; e: number } | null = null;
/** Quetzal volando (modelo con aleteo); avanza hacia `rumbo`. */
export const QuetzalVuela: React.FC<{ t: number; position: [number, number, number]; rumbo: number; escala?: number }> = ({ t, position, rumbo, escala = 1 }) => {
  const ok = useCarga(
    () => !!ave,
    () =>
      new GLTFLoader().loadAsync(staticFile('modelos/mayas/quetzal.glb')).then((g) => {
        ave = { o: g.scene, clip: g.animations[0], e: 1 / 11 };
      }),
  );
  const v = useMemo(() => {
    if (!ok) return null;
    const o = SkeletonUtils.clone(ave!.o);
    o.traverse((m) => {
      m.frustumCulled = false;
    });
    const m = new THREE.AnimationMixer(o);
    m.clipAction(ave!.clip).play();
    return { o, m };
  }, [ok]);
  if (!v) return null;
  v.m.setTime((t * 1.3) % 1);
  return (
    <group position={[position[0], position[1] + Math.sin(t * 8.2) * 0.04, position[2]]} rotation={[0, rumbo, 0.12]} scale={escala * ave!.e}>
      <primitive object={v.o} />
    </group>
  );
};
