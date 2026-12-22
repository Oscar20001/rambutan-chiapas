import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ArbolSombra } from './Antiguos';
import { Modelo } from './ModelosReales';
import { rnd } from './Naturaleza';

// Agua Azul de cerca: escalones de travertino, pozas turquesa y cortinas de agua. Escena propia centrada en el origen;
// el río baja del fondo (z negativa) hacia la cámara. agua va de 0 (cauce casi seco, 2017) a 1.

const NIVEL = [6.6, 4.3, 3.1, 2.0, 1.25, 0.5]; // altura del agua de cada poza, de arriba hacia abajo
const BORDE = [-9.5, -5.6, -2.2, 1.4, 5.2]; // z media del borde entre una poza y la siguiente
const FONDO = -21;
const FRENTE = 15;
const suave = (a: number, b: number, x: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};
const ruido = (x: number, z: number) => {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const u = suave(0, 1, x - xi);
  const v = suave(0, 1, z - zi);
  const h = (a: number, b: number) => rnd(a * 57.3 + b * 131.7 + 11);
  return (h(xi, zi) * (1 - u) + h(xi + 1, zi) * u) * (1 - v) + (h(xi, zi + 1) * (1 - u) + h(xi + 1, zi + 1) * u) * v;
};
const borde = (i: number, x: number) => BORDE[i] + 0.9 * Math.sin(x * 0.42 + i * 1.9) + 0.4 * Math.sin(x * 1.1 + i * 2.7) + 0.9 * (Math.sqrt(Math.sin(x * 1.25 + i * 2.1 + Math.sin(x * 0.7)) ** 2 + 0.05) - 0.5) + 0.45 * (ruido(x * 2.6, i * 9) - 0.5) - 0.02 * x * x;
const centro = (z: number) => 0.9 * Math.sin(z * 0.19 + 0.6);
const medio = (z: number) => 4.1 + 0.6 * Math.sin(z * 0.4) + 0.4 * Math.sin(z * 1.1 + 2) + 0.05 * Math.max(0, z);
const poza = (x: number, z: number) => {
  let i = 0;
  while (i < BORDE.length && z > borde(i, x)) i++;
  return i;
};
export const suelo = (x: number, z: number) => {
  const i = poza(x, z);
  const q = Math.abs(x - centro(z)) - medio(z); // >0: orilla
  const alBorde = i < BORDE.length ? borde(i, x) - z : 9;
  // el fondo de la poza sube hasta el dique natural del borde
  let h = NIVEL[i] - 0.5 + 0.47 * suave(0.7, 0.05, alBorde) + 0.25 * suave(-1.6, -0.1, q);
  h += 0.16 * (ruido(x * 1.4, z * 1.4) - 0.5) * suave(0.1, 0.8, alBorde);
  const loma = (NIVEL[0] - 0.42 * (z + 9.5)) * 0.62 + 1.2; // ladera pareja a los lados
  const orilla = Math.max(NIVEL[i] + 0.35, loma) + 1.5 * (ruido(x * 0.35, z * 0.35) - 0.4) + 0.2 * ruido(x * 1.7, z * 1.7) + 0.26 * Math.max(0, q - 2);
  // cerro con selva al fondo: cierra el horizonte
  const cerro = 5.5 * suave(-12.5, -20, z) * (0.75 + 0.5 * ruido(x * 0.25 + 3, 5));
  return h + (orilla - h) * suave(-0.15, 1.1, q) + cerro;
};

let geos: { tierra: THREE.BufferGeometry; agua: THREE.BufferGeometry; caidas: THREE.BufferGeometry; piedras: THREE.BufferGeometry } | null = null;
const crea = () => {
  // terreno
  const NX = 460;
  const NZ = 640;
  const W = 34;
  const L = FRENTE - FONDO;
  const tierra = new THREE.PlaneGeometry(W, L, NX, NZ);
  tierra.rotateX(-Math.PI / 2);
  tierra.translate(0, 0, (FRENTE + FONDO) / 2);
  const p = tierra.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const cal = new THREE.Color('#c9b182');
  const calO = new THREE.Color('#8d7750');
  const musgo = new THREE.Color('#56702c');
  const hoja = new THREE.Color('#34501f');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    p.setY(i, suelo(x, z));
    const q = Math.abs(x - centro(z)) - medio(z);
    const n = ruido(x * 0.9 + 4, z * 0.9);
    c.copy(cal).lerp(calO, ruido(x * 2.3, z * 2.3) * 0.8);
    c.lerp(musgo, suave(0.62, 0.85, n) * 0.75);
    c.lerp(hoja, Math.max(suave(0.1, 1.1, q + (n - 0.5)), suave(-12, -13.5, z)));
    c.toArray(col, i * 3);
  }
  tierra.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tierra.computeVertexNormals();

  // agua de las pozas: una lámina por nivel, cortada en el borde de cada escalón
  const ver: number[] = [];
  const dat: number[] = []; // x: distancia al pie de la cascada de arriba, y: distancia al borde de abajo, z: distancia a la orilla
  const idx: number[] = [];
  const A = 150;
  for (let i = 0; i < NIVEL.length; i++) {
    const M = 26;
    const b0 = ver.length / 3;
    for (let a = 0; a <= A; a++) {
      const x = -10 + (20 * a) / A;
      const z0 = i ? borde(i - 1, x) + 0.02 : FONDO;
      const z1 = i < BORDE.length ? borde(i, x) + 0.05 : FRENTE;
      for (let m = 0; m <= M; m++) {
        const z = z0 + ((z1 - z0) * m) / M;
        ver.push(x, NIVEL[i], z);
        dat.push(i ? z - z0 : 9, i < BORDE.length ? z1 - z : 9, medio(z) - Math.abs(x - centro(z)));
        if (a && m) {
          const v = b0 + a * (M + 1) + m;
          idx.push(v - M - 2, v - M - 1, v - 1, v - 1, v - M - 1, v);
        }
      }
    }
  }
  const agua = new THREE.BufferGeometry();
  agua.setAttribute('position', new THREE.Float32BufferAttribute(ver, 3));
  agua.setAttribute('dato', new THREE.Float32BufferAttribute(dat, 3));
  agua.setIndex(idx);
  agua.computeVertexNormals();

  // cortinas: caen del borde con un poco de vuelo
  const cv: number[] = [];
  const cu: number[] = [];
  const ci: number[] = [];
  const cf: number[] = [];
  for (let i = 0; i < BORDE.length; i++) {
    const alto = NIVEL[i] - NIVEL[i + 1];
    const M = 14;
    const N = 260;
    const b0 = cv.length / 3;
    for (let a = 0; a <= N; a++) {
      const x = -7 + (14 * a) / N;
      const z0 = borde(i, x);
      const dentro = medio(z0) - Math.abs(x - centro(z0));
      const vuelo = 0.18 + 0.22 * ruido(x * 2.2, i * 5);
      for (let m = 0; m <= M; m++) {
        const v = m / M;
        const y = m === 0 ? NIVEL[i] + 0.012 : NIVEL[i] - alto * v ** 1.35;
        cv.push(x + 0.05 * (ruido(x * 5, m) - 0.5), y, z0 - 0.12 + vuelo * Math.sqrt(v) * (0.7 + alto * 0.35) + 0.05);
        cu.push(x * 0.55 + i * 0.37, v * alto);
        cf.push(v, suave(0.05, 0.8, dentro), ruido(x * 1.25 + i * 7, i * 3.1));
        if (a && m) {
          const k = b0 + a * (M + 1) + m;
          ci.push(k - M - 2, k - 1, k - M - 1, k - 1, k, k - M - 1);
        }
      }
    }
  }
  const caidas = new THREE.BufferGeometry();
  caidas.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3));
  caidas.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2));
  caidas.setAttribute('dato', new THREE.Float32BufferAttribute(cf, 3));
  caidas.setIndex(ci);
  caidas.computeVertexNormals();
  return { tierra, agua, caidas, piedras: creaPiedras() };
};

const RUIDO = `
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
  }
  float f2(vec2 p) { return 0.5 * n2(p) + 0.3 * n2(p * 2.1 + 3.0) + 0.2 * n2(p * 4.3 + 7.0); }
`;
type Prog = THREE.WebGLProgramParametersWithUniforms;
const conVar = (sh: Prog, u: Record<string, THREE.IUniform>) => {
  Object.assign(sh.uniforms, u);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 dato;\nvarying vec3 vD;\nvarying vec3 vP;\nvarying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = dato;\nvP = position;\nvU = uv;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform float reloj;\nuniform float caudal;\nvarying vec3 vD;\nvarying vec3 vP;\nvarying vec2 vU;\n${RUIDO}`);
};

const ARBOLES = [
  ...Array.from({ length: 44 }, (_, i) => {
    const z = -14 + rnd(i * 3.1) * 23;
    const x = centro(z) + (i % 2 ? 1 : -1) * (medio(z) + 1.7 + rnd(i * 5.7) * 6.5);
    return { i, x, z, s: 0.34 + rnd(i * 7.9) * 0.34 };
  }),
  ...Array.from({ length: 60 }, (_, i) => ({ i: i + 60, x: -11 + rnd(i * 6.7) * 22, z: -13.8 - rnd(i * 2.3) * 6.5, s: 0.36 + rnd(i * 4.9) * 0.3 })), // monte del fondo
];
const MATAS = Array.from({ length: 150 }, (_, i) => {
  const s = i % 2 ? 1 : -1;
  const z = -13 + rnd(i * 4.3 + 1) * 26;
  const x = centro(z) + s * (medio(z) + 0.35 + rnd(i * 6.1) ** 2 * 3);
  const tipos = ['helechoA', 'helechoB', 'arbustoA', 'helechoC', 'calateaA', 'arbustoB', 'helechoD', 'calateaB'];
  return { i, x, z, tipo: tipos[i % 8], s: 0.55 + rnd(i * 9.7) * 0.7 };
});
const PIEDRAS = Array.from({ length: 40 }, (_, i) => {
  const k = i % BORDE.length;
  const x = -4.6 + rnd(i * 3.7 + 2) * 9.2;
  const z = borde(k, x) + 0.35 + rnd(i * 8.3) ** 2 * 1.1;
  return { x, y: NIVEL[k + 1] - 0.04, z, s: 0.14 + rnd(i * 2.9) ** 2 * 0.42, i };
}).filter((q) => Math.abs(q.x - centro(q.z)) < medio(q.z) - 0.1);
// una sola malla con todas las piedras redondeadas por el mineral
const creaPiedras = () => {
  const partes = PIEDRAS.map((q) => {
    const e = new THREE.IcosahedronGeometry(1, 5);
    e.deleteAttribute('uv');
    e.deleteAttribute('normal');
    const g = mergeVertices(e);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const f = 0.8 + 0.5 * ruido(x * 1.3 + q.i * 3, z * 1.3 + y * 1.1) + 0.12 * ruido(x * 5 + q.i, z * 5 + y * 4);
      p.setXYZ(i, q.x + x * f * q.s * 1.25, q.y + y * f * q.s * 0.8, q.z + z * f * q.s);
      c.set('#a8906a').lerp(new THREE.Color('#4d6128'), suave(0.2, 0.8, y + ruido(x * 3, z * 3) * 0.6 - 0.2) * 0.8).toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  });
  for (const [k, q] of TRONCOS.entries()) {
    const g = new THREE.CylinderGeometry(0.09, 0.16, q.l, 26, 60);
    g.deleteAttribute('uv');
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const f = 0.8 + 0.55 * ruido(y * 3 + k * 7, Math.atan2(z, x) * 1.2 + 9) + (Math.abs(((y * 1.3 + k) % 1.0) - 0.5) < 0.07 ? 0.14 : 0);
      p.setXYZ(i, x * f + 0.09 * Math.sin(y * 1.9 + k), y, z * f + 0.06 * Math.sin(y * 2.7));
      new THREE.Color('#b59b6c').lerp(new THREE.Color('#5d4a30'), suave(0.45, 0.8, ruido(y * 2.2, k * 5 + x * 6)) * 0.8).toArray(col, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...q.r)), new THREE.Vector3(1, 1, 1)));
    g.computeVertexNormals();
    partes.push(g);
  }
  return mergeGeometries(partes);
};
// troncos caídos, ya forrados de mineral
const TRONCOS: { p: [number, number, number]; r: [number, number, number]; l: number }[] = [
  { p: [-2.0, 2.06, 0.1], r: [0.1, 0.5, 1.45], l: 3.4 },
  { p: [2.4, 1.28, 3.6], r: [-0.08, -0.7, 1.5], l: 2.8 },
  { p: [0.6, 0.62, 8.2], r: [0.06, 0.25, 1.52], l: 3.8 },
];

export const Cascadas: React.FC<{ t: number; agua: number; nube: THREE.Texture | null }> = ({ t, agua, nube }) => {
  geos ??= crea();
  const u = useMemo(() => ({ reloj: { value: 0 }, caudal: { value: 1 } }), []);
  u.reloj.value = t;
  u.caudal.value = agua;
  const mats = useMemo(() => {
    const tierra = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.15 });
    tierra.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\nvarying vec3 vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;\nvNl = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;\nvarying vec3 vNl;\n${RUIDO}`).replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec3 w = pow(abs(normalize(vNl)), vec3(4.0));
          w /= w.x + w.y + w.z;
          float r = f2(vP.zy * vec2(1.9, 2.6)) * w.x + f2(vP.xz * 1.9) * w.y + f2(vP.xy * vec2(1.9, 2.6)) * w.z;
          float fino = f2(vP.zy * 9.0) * w.x + f2(vP.xz * 9.0) * w.y + f2(vP.xy * 9.0) * w.z;
          fino = 0.55 * fino + 0.45 * (f2(vP.zy * 27.0) * w.x + f2(vP.xz * 27.0) * w.y + f2(vP.xy * 27.0) * w.z);
          fino = smoothstep(0.18, 0.82, fino);
          float g = f2(vP.zy * 2.6) * w.x + f2(vP.xz * 2.6 + 5.0) * w.y + f2(vP.xy * 2.6) * w.z;
          // chorreado del mineral en las paredes
          float chorro = mix(1.0, 0.4 + 1.0 * n2(vec2(vP.x * 6.0 + vP.z * 3.0, vP.y * 0.7)), 1.0 - w.y);
          diffuseColor.rgb *= (0.35 + 1.0 * r) * (0.38 + 1.15 * fino) * (0.65 + 0.7 * g) * chorro * 1.25;
        }`,
      ).replace(
        '#include <normal_fragment_maps>',
        `{
          // relieve fino: porosidad de la piedra y hojarasca
          vec3 q = vP * 7.0;
          vec3 w = pow(abs(normalize(vNl)), vec3(4.0));
          w /= w.x + w.y + w.z;
          float e = 0.12;
          #define ALTO(p) ((f2((p).zy) + 0.6 * f2((p).zy * 2.7)) * w.x + (f2((p).xz) + 0.6 * f2((p).xz * 2.7)) * w.y + (f2((p).xy) + 0.6 * f2((p).xy * 2.7)) * w.z)
          float a0 = ALTO(q);
          vec3 d = vec3(ALTO(q + vec3(e, 0.0, 0.0)), ALTO(q + vec3(0.0, e, 0.0)), ALTO(q + vec3(0.0, 0.0, e))) - a0;
          normal = normalize(normal - (viewMatrix * vec4(d / e * 0.22, 0.0)).xyz);
        }`,
      );
    };
    const poza = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, clearcoat: 0.5, transparent: true, envMapIntensity: 0.55 });
    poza.defines = { ...poza.defines, USE_UV: '' };
    poza.onBeforeCompile = (sh) => {
      conVar(sh, u);
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          `{
            float pie = vD.x, bor = vD.y, ori = vD.z;
            vec2 q = vP.xz;
            float hondo = smoothstep(0.0, 1.6, ori) * smoothstep(0.0, 0.9, bor);
            vec3 claro = vec3(0.20, 0.66, 0.62), azul = vec3(0.01, 0.33, 0.40);
            vec3 c = mix(claro, azul, hondo * (0.65 + 0.35 * f2(q * 0.5)));
            float ondas = f2(vec2(q.x * 2.6, q.y * 2.0 - reloj * 0.8)) - 0.5;
            c *= 1.0 + 0.45 * ondas;
            float esp = f2(vec2(q.x * 3.2, q.y * 2.4 - reloj * 1.5));
            float espuma = smoothstep(1.25, 0.0, pie) * smoothstep(0.28, 0.6, esp + 0.35 * smoothstep(0.6, 0.0, pie));
            espuma += 0.75 * smoothstep(0.3, 0.0, bor) * smoothstep(0.35, 0.6, esp);
            espuma += 0.4 * smoothstep(3.6, 0.8, pie) * smoothstep(0.62, 0.72, esp);
            vec3 seca = vec3(0.20, 0.26, 0.17);
            c = mix(seca * (0.8 + 0.5 * ondas), c, smoothstep(0.1, 0.8, caudal));
            c = mix(c, vec3(0.93, 0.98, 0.97), clamp(espuma, 0.0, 1.0) * smoothstep(0.25, 0.9, caudal));
            diffuseColor.rgb = c;
            diffuseColor.a = 0.9 * smoothstep(-0.5, 0.1, ori) * mix(smoothstep(0.2, 0.45, bor), 1.0, smoothstep(0.2, 0.7, caudal));
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `{
            vec2 q = vP.xz * vec2(3.4, 2.6) - vec2(0.0, reloj * 0.9);
            float e = 0.08;
            float a0 = f2(q);
            vec3 g = vec3(f2(q + vec2(e, 0.0)) - a0, 0.0, f2(q + vec2(0.0, e)) - a0) / e;
            normal = normalize(normal - (viewMatrix * vec4(g * 0.16, 0.0)).xyz);
          }`,
        );
    };
    const cortina = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, transparent: true, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.4, emissive: '#bfe6e6', emissiveIntensity: 0.05 });
    cortina.defines = { ...cortina.defines, USE_UV: '' };
    cortina.onBeforeCompile = (sh) => {
      conVar(sh, u);
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <map_fragment>',
        `{
          float v = vD.x;
          float baja = vU.y * 0.32 - reloj * 1.15;
          float hilos = 0.5 * n2(vec2(vU.x * 26.0, baja * 1.4)) + 0.32 * n2(vec2(vU.x * 60.0 + 9.0, baja * 2.3)) + 0.18 * n2(vec2(vU.x * 130.0, baja * 4.0));
          float corte = mix(1.15, 0.33, caudal);          // con poca agua solo quedan hilos
          float zona = smoothstep(corte, corte + 0.16, vD.z + 0.12 * n2(vec2(vU.x * 9.0, 1.0)));
          float a = zona * vD.y * (0.30 + 0.85 * smoothstep(0.33, 0.62, hilos + 0.12 * v)) * smoothstep(0.0, 0.08, v + 0.05);
          vec3 c = mix(vec3(0.20, 0.56, 0.58), vec3(0.86, 0.93, 0.93), smoothstep(0.33, 0.80, hilos + 0.2 * v));
          diffuseColor = vec4(c, clamp(a, 0.0, 0.97));
        }`,
      );
    };
    return { tierra, poza, cortina };
  }, [u]);
  const bruma = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const k = i % BORDE.length;
        const x = -3.6 + rnd(i * 5.1) * 7.2;
        return { x, z: borde(k, x) + 0.5, y: NIVEL[k + 1], h: NIVEL[k] - NIVEL[k + 1], f: rnd(i * 8.7), s: 0.8 + rnd(i * 3.3) };
      }),
    [],
  );
  return (
    <group>
      <mesh geometry={geos.tierra} material={mats.tierra} castShadow receiveShadow />
      <mesh geometry={geos.agua} material={mats.poza} position={[0, -0.22 * (1 - agua), 0]} receiveShadow />
      <mesh geometry={geos.caidas} material={mats.cortina} renderOrder={2} />
      <mesh geometry={geos.piedras} material={mats.tierra} castShadow receiveShadow />
      {MATAS.map((q) => (
        <Modelo key={q.i} tipo={q.tipo} position={[q.x, suelo(q.x, q.z) - 0.05, q.z]} giro={q.i * 2.1} escala={q.s} />
      ))}
      {ARBOLES.map((q) => (
        <ArbolSombra key={q.i} position={[q.x, suelo(q.x, q.z), q.z]} semilla={q.i} escala={q.s} />
      ))}
      {nube &&
        bruma.map((q, i) => {
          const l = (t * 0.22 + q.f) % 1;
          return (
            <sprite key={i} position={[q.x + l * 0.5, q.y + 0.1 + l * (0.5 + q.h * 0.4), q.z + l * 0.4]} scale={[q.s * (1 + l), q.s * 0.6 * (1 + l), 1]} renderOrder={3}>
              <spriteMaterial map={nube} transparent opacity={0.2 * agua * Math.sin(l * Math.PI) * Math.min(1, q.h)} depthWrite={false} />
            </sprite>
          );
        })}
    </group>
  );
};
// [cámara inicio, cámara fin, mira inicio, mira fin]
const TOMAS_CASCADA: number[][][] = [
  [[1.5, 5.2, 14], [0.4, 4.6, 10.6], [0, 2.6, -3], [0, 2.9, -3.5]], // de frente, avanzando
  [[-4.6, 3.6, 5.6], [-2.2, 4.1, 3.6], [0.6, 2.8, -3.5], [1.2, 3.4, -5.5]], // de lado, a ras de las pozas
  [[4.8, 9.6, 9.5], [2.2, 8.2, 5.5], [-0.6, 2, -1.5], [-0.4, 3, -4.5]], // dron sobre las pozas
  [[2.6, 1.9, 8.8], [1.2, 2.2, 6.4], [-0.6, 1.9, 0.5], [-0.8, 2.3, -1]], // cerca del agua que cae
];
export const camaraCascada = (toma: number, x: number, giro = 1) => {
  const [a, b, c, d] = TOMAS_CASCADA[toma];
  const f = (p: number[], q: number[]) => new THREE.Vector3((p[0] + (q[0] - p[0]) * x) * giro, p[1] + (q[1] - p[1]) * x, p[2] + (q[2] - p[2]) * x);
  const pos = f(a, b);
  pos.y = Math.max(pos.y, suelo(pos.x, pos.z) + 0.6);
  return { pos, mira: f(c, d) };
};
