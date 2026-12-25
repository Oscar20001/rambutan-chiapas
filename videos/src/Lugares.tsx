import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { CapaTacana, DetalleTacana } from './DetallesTacana';
import { continueRender, delayRender, staticFile } from 'remotion';
import { rnd } from './Naturaleza';
import { CiudadPalenque, CiudadYaxchilan, MASCARA, MascaraJade } from './Palenque';
import { Pieza, PiezaMaya, Quetzal, TemploCruz, camaraPieza, traePieza } from './Piezas';
import { Cascadas, camaraCascada } from './Cascadas';
import { Agaves, Chepe, DesdeElMar, IglesiaSanJuan, Ofrendas, Semaforo, Teleferico, camaraChepe, camaraMar } from './DetallesMexico';
import { traeObjeto } from './Paisaje';
import { CapaMexico, EscenaMexico, Hielo, camaraMexico } from './EscenasMexico';
import { CAPAS_VOLCAN, CapaVolcan, EscenaVolcan, camaraVolcan, traeVolcanes } from './EscenasVolcanes';

// Lugares reales de Chiapas en 3D: relieve de AWS Terrain Tiles con la foto de satélite Sentinel-2 encima
// (voz_local/relieves.py y voz_local/satelite.py). Crédito: contiene datos modificados de Copernicus Sentinel.

export type Lugar = 'chichon' | 'sumidero' | 'palenque' | 'aguaazul' | 'montebello' | 'yaxchilan' | 'tacana' | 'almolonga' | 'silla' | 'popo' | 'orizaba' | 'tequila' | 'barrancas' | 'nevado' | 'paricutin' | 'izta' | 'colima' | 'malinche' | 'pinacate' | 'luminarias' | 'atitlan';
type Dato = { n: number; km: number; min: number; max: number; alt: string; rio?: number[][] };
export type Sitio = { geo: THREE.BufferGeometry; tex: THREE.Texture; altura: (x: number, z: number) => number; punto: (u: number, v: number) => THREE.Vector3; rio: THREE.BufferGeometry | null; cauce: THREE.CatmullRomCurve3 | null; km: number; detalle: (sh: THREE.WebGLProgramParametersWithUniforms) => void };

export const LADO = 24; // unidades por lado de cada maqueta
const EXAG: Record<Lugar, number> = { chichon: 1.5, sumidero: 1.35, palenque: 1.6, aguaazul: 1.6, montebello: 2, yaxchilan: 2, tacana: 1.15, almolonga: 1.2, silla: 1.5, popo: 1.2, orizaba: 1.2, tequila: 1.4, barrancas: 1.3, nevado: 1.4, paricutin: 1.7, izta: 1.7, colima: 1.2, malinche: 1.35, pinacate: 2.4, luminarias: 2.4, atitlan: 1.5 };

const arma = (d: Dato, k: Lugar, tex: THREE.Texture): Sitio => {
  const { n } = d;
  const b = atob(d.alt);
  const a = new Uint16Array(n * n);
  for (let i = 0; i < n * n; i++) a[i] = b.charCodeAt(i * 2) | (b.charCodeAt(i * 2 + 1) << 8);
  if (k === 'palenque') {
    // la plaza de la ciudad es plana: el relieve se nivela alrededor de los templos
    const nivel = a[Math.round(n * 0.5) * n + Math.round(n * 0.5)];
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const q = Math.hypot((c / (n - 1) - 0.57) * LADO * 0.85, (r / (n - 1) - 0.57) * LADO);
        const m = Math.min(1, Math.max(0, (q - 4.6) / 2.6));
        a[r * n + c] = nivel + (a[r * n + c] - nivel) * m * m * (3 - 2 * m);
      }
  }
  const porMetro = (LADO / (d.km * 1000)) * EXAG[k];
  const alto = (m: number) => (m - d.min) * porMetro;
  const altura = (x: number, z: number) => {
    const fx = Math.min(n - 1.001, Math.max(0, (x / LADO + 0.5) * (n - 1)));
    const fz = Math.min(n - 1.001, Math.max(0, (z / LADO + 0.5) * (n - 1)));
    const c = Math.floor(fx);
    const r = Math.floor(fz);
    const u = fx - c;
    const v = fz - r;
    return alto(a[r * n + c] * (1 - u) * (1 - v) + a[r * n + c + 1] * u * (1 - v) + a[(r + 1) * n + c] * (1 - u) * v + a[(r + 1) * n + c + 1] * u * v);
  };
  const geo = new THREE.PlaneGeometry(LADO, LADO, n - 1, n - 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, alto(a[i]));
  geo.computeVertexNormals();
  const punto = (u: number, v: number) => {
    const x = (u - 0.5) * LADO;
    const z = (v - 0.5) * LADO;
    return new THREE.Vector3(x, altura(x, z), z);
  };
  let rio: THREE.BufferGeometry | null = null;
  if (d.rio) {
    // cinta de agua al nivel real; las paredes del relieve dibujan la orilla
    const c = d.rio.map(([u, v, m]) => new THREE.Vector3((u - 0.5) * LADO, alto(m), (v - 0.5) * LADO));
    const ancho = ((k === 'sumidero' ? 330 : 260) / (d.km * 1000)) * LADO * 0.5;
    const ver: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    c.forEach((p, i) => {
      const s = c[Math.min(c.length - 1, i + 1)].clone().sub(c[Math.max(0, i - 1)]).setY(0).normalize();
      ver.push(p.x - s.z * ancho, p.y, p.z + s.x * ancho, p.x + s.z * ancho, p.y, p.z - s.x * ancho);
      uv.push(0, i * 0.12, 1, i * 0.12);
      if (i) idx.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    });
    rio = new THREE.BufferGeometry();
    rio.setAttribute('position', new THREE.Float32BufferAttribute(ver, 3));
    rio.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    rio.setIndex(idx);
    rio.computeVertexNormals();
  }
  const cauce = d.rio ? new THREE.CatmullRomCurve3(d.rio.map(([u, v, m]) => new THREE.Vector3((u - 0.5) * LADO, alto(m), (v - 0.5) * LADO))) : null;
  return { geo, tex, altura, punto, rio, cauce, km: d.km, detalle: conDetalle(k) };
};

const OBJETOS: Partial<Record<Lugar, string[]>> = { tequila: ['roca'], barrancas: ['roca', 'malaquita', 'cobre', 'vagoneta', 'farol'], nevado: ['tlaloc', 'velas'], pinacate: ['roca'] };
const VOLCANES: Lugar[] = ['paricutin', 'izta', 'colima', 'malinche', 'pinacate', 'luminarias'];
// boca de cada volcán: de ahí sale la columna cuando la voz habla de una erupción
const BOCA: Partial<Record<Lugar, [number, number]>> = { paricutin: [0.442, 0.55], colima: [0.49, 0.68], pinacate: [0.49, 0.53] };
const listos: Partial<Record<Lugar, Sitio>> = {};
const enCamino: Partial<Record<Lugar, Promise<Sitio>>> = {};
let datos: Promise<Record<Lugar, Dato>> | null = null;
const trae = (k: Lugar) =>
  (enCamino[k] ??= (async () => {
    datos ??= fetch(staticFile('relieves/lugares.json')).then((r) => r.json());
    const [d, tex] = await Promise.all([datos, new THREE.TextureLoader().loadAsync(staticFile(`relieves/${k}.jpg`))]);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    if (k === 'palenque') await Promise.all([traePiedra(), traePieza('pakal'), traePieza('cruz')]);
    if (k === 'yaxchilan') await Promise.all([traePiedra(), traePieza('dintel24'), traePieza('jaguar'), traePieza('dintel25')]);
    if (k === 'tacana') await traePieza('quetzal');
    await Promise.all((OBJETOS[k] ?? []).map((o) => traeObjeto(`mexico/${o}`)));
    if (k === 'pinacate') await Promise.all(['luna', 'saguaro'].map((o) => traeObjeto(`volcanes/${o}`)));
    if (k === 'nevado') await traeObjeto('volcanes/luna');
    if (k === 'pinacate' || k === 'paricutin') await traeVolcanes();
    if (k === 'nevado' || k === 'barrancas' || VOLCANES.includes(k)) await traePiedra();
    return (listos[k] = arma(d[k], k, tex));
  })());
// piedra de los templos (solo Palenque la usa)
let piedra: THREE.Texture | null = null;
let pasto: THREE.Texture | null = null;
const traePiedra = async () => {
  const [p, q] = await Promise.all(['piedra', 'pasto'].map((f) => new THREE.TextureLoader().loadAsync(staticFile(`relieves/${f}.jpg`))));
  for (const x of [p, q]) {
    x.colorSpace = THREE.SRGBColorSpace;
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.anisotropy = 8;
  }
  piedra = p;
  pasto = q;
};
const nubeTex = (() => {
  if (typeof document === 'undefined') return null;
  const n = 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const im = g.createImageData(n, n);
  const red = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
    const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
    const h = (a: number, b: number) => rnd(a * 57 + b * 131 + 7);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let f = 0;
      for (let o = 0; o < 5; o++) f += red((x / n) * 5 * 2 ** o + o * 9, (y / n) * 5 * 2 ** o) / 2 ** (o + 1);
      const q = Math.hypot((x / n - 0.5) * 2, (y / n - 0.5) * 2.5);
      const a = Math.min(1, Math.max(0, (f - 0.24 - q * q * 0.5) * 3.2));
      const luz = 255 - 40 * Math.min(1, Math.max(0, y / n - 0.35)) * 2 * (1 - f * 0.6);
      im.data.set([luz, luz, Math.min(255, luz + 6), a * 255], (y * n + x) * 4);
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

// la foto de satélite tiene 10 m por píxel: de cerca se ve borrosa. Este dosel de copas (repetido sobre la selva)
// y un grano de roca (en lo demás) le devuelven el detalle; las copas se desvanecen solas a lo lejos por los mipmaps.
const dosel = (() => {
  if (typeof document === 'undefined') return null;
  const n = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3c3c3c';
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) {
    const r = 11 + rnd(i * 3 + 1) ** 2 * 20;
    const x0 = rnd(i * 7 + 2) * n;
    const y0 = rnd(i * 11 + 5) * n;
    const l = 105 + rnd(i * 13 + 3) * 100;
    for (const dx of [-n, 0, n])
      for (const dy of [-n, 0, n]) {
        const x = x0 + dx;
        const y = y0 + dy;
        if (x < -40 || y < -40 || x > n + 40 || y > n + 40) continue;
        // copa irregular: varios racimos de hojas con luz arriba a la izquierda y sombra al otro lado
        g.fillStyle = 'rgba(18,18,18,0.45)';
        g.beginPath();
        g.arc(x + r * 0.3, y + r * 0.35, r * 1.02, 0, 7);
        g.fill();
        for (let k = 0; k < 9; k++) {
          const a = rnd(i * 17 + k * 5) * 6.28;
          const q = k ? rnd(i * 19 + k) * r * 0.62 : 0;
          const rr = k ? r * (0.3 + rnd(i + k * 23) * 0.28) : r * 0.8;
          const v = Math.round(l * (1 - 0.32 * ((Math.cos(a) + Math.sin(a)) * q) / r) * (0.86 + rnd(i * 29 + k) * 0.28));
          g.fillStyle = `rgb(${v},${v},${v})`;
          g.beginPath();
          g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, rr, 0, 7);
          g.fill();
        }
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
})();
const conDetalle = (lugar: Lugar) => (sh: THREE.WebGLProgramParametersWithUniforms) => {
  sh.uniforms.dosel = { value: dosel };
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl;\nvarying vec3 vNl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = position;\nvNl = normal;');
  sh.fragmentShader = sh.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      uniform sampler2D dosel;
      varying vec3 vPl;
      varying vec3 vNl;
      // la textura se proyecta por las tres caras: en los acantilados no se estira
      float caras(vec3 e, vec3 w) {
        return texture2D(dosel, vPl.zy * e.zy).r * w.x + texture2D(dosel, vPl.xz * e.xz).r * w.y + texture2D(dosel, vPl.xy * e.xy).r * w.z;
      }`,
    )
    .replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      {
        vec3 c0 = diffuseColor.rgb;
        vec3 w = pow(abs(normalize(vNl)), vec3(4.0));
        w /= w.x + w.y + w.z;
        float br = c0.b / max(c0.r, 0.004);
        float selva = smoothstep(1.02, 1.32, c0.g / max(c0.r, 0.004)) * smoothstep(1.0, 1.25, c0.g / max(c0.b, 0.004));
        float clara = smoothstep(0.98, 1.12, br) * smoothstep(0.12, 0.3, c0.b);
        float agua = max(clara, smoothstep(1.5, 2.1, br)) * smoothstep(0.75, 0.95, w.y);
        float d1 = caras(vec3(1.67), w);
        float d2 = caras(vec3(0.31), w);
        float d3 = caras(vec3(0.5, 2.6, 0.5), w);
        float copa = mix(1.0, d1 * 2.1 + 0.1, 0.85) * mix(1.0, d2 * 1.5 + 0.35, 0.35);
        float pared = 1.0 - smoothstep(0.35, 0.8, w.y);
        float roca = mix(1.0, d1 * 1.5 + 0.35, 0.3) * mix(1.0, d3 * 2.0 + 0.1, 0.75 * pared);
        diffuseColor.rgb *= mix(mix(roca, copa, selva), 1.0, agua);
        ${lugar === 'chichon' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.4, 0.4) * (0.55 + 0.7 * c0.g), clara * 0.8);' : ''}
        ${lugar === 'aguaazul' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.42, 0.44) * (0.5 + 0.9 * c0.g), smoothstep(1.0, 1.14, br) * smoothstep(0.1, 0.25, c0.b) * 0.8);' : ''}
      }`,
    );
};

// agua del río: tono según la hondura (uv.x cruza el cauce), vetas que avanzan y oleaje que rompe el brillo del sol
const relojRio = { value: 0 };
const conCorriente = (lugar: Lugar) => (sh: THREE.WebGLProgramParametersWithUniforms) => {
  sh.uniforms.relojRio = relojRio;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRio;\nvarying vec2 vCauce;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRio = position;\nvCauce = uv;');
  const [hondo, claro] = lugar === 'sumidero' ? ['0.018, 0.105, 0.075', '0.06, 0.22, 0.15'] : ['0.014, 0.115, 0.080', '0.075, 0.20, 0.115'];
  sh.fragmentShader = sh.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      uniform float relojRio;
      varying vec3 vRio;
      varying vec2 vCauce;
      float hr(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nr(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hr(i), hr(i + vec2(1, 0)), f.x), mix(hr(i + vec2(0, 1)), hr(i + vec2(1, 1)), f.x), f.y); }
      float olas(vec2 p) { return 0.5 * nr(p + relojRio * 0.7) + 0.3 * nr(p * 2.3 - relojRio * 0.9) + 0.2 * nr(p * 5.1 + relojRio * 1.3); }`,
    )
    .replace(
      '#include <map_fragment>',
      `{
        float orilla = smoothstep(0.0, 0.32, min(vCauce.x, 1.0 - vCauce.x));
        float veta = nr(vec2(vCauce.x * 9.0, vCauce.y * 3.0 - relojRio * 0.35)) * 0.6 + nr(vec2(vCauce.x * 22.0, vCauce.y * 7.0 - relojRio * 0.6)) * 0.4;
        diffuseColor.rgb = mix(vec3(${claro}), vec3(${hondo}), orilla * (0.55 + 0.45 * veta)) * (0.8 + 0.4 * olas(vRio.xz * 5.0));
      }`,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `{
        vec2 q = vRio.xz * 9.0;
        float e = 0.1;
        float a0 = olas(q);
        vec3 g = vec3(olas(q + vec2(e, 0.0)) - a0, 0.0, olas(q + vec2(0.0, e)) - a0) / e;
        normal = normalize(normal - (viewMatrix * vec4(g * 0.2, 0.0)).xyz);
      }`,
    );
};

// columna de ceniza de El Chichón (1982): bolas de humo que suben, se abren y se van con el viento
const Ceniza: React.FC<{ t: number; desde: THREE.Vector3; o: number }> = ({ t, desde, o }) =>
  o <= 0 || !nubeTex ? null : (
    <group>
      {Array.from({ length: 90 }, (_, i) => {
        const l = (t / 7 + i / 90) % 1;
        const a = rnd(i * 3) * Math.PI * 2;
        const abre = 0.12 + l * l * 2.6;
        const s = (0.7 + l * 3.6) * (0.8 + rnd(i * 5) * 0.5);
        return (
          <sprite key={i} position={[desde.x + Math.cos(a) * abre + l * l * 1.8, desde.y + l * 8 * o, desde.z + Math.sin(a) * abre]} scale={[s, s, 1]}>
            <spriteMaterial map={nubeTex} color={l < 0.12 ? '#c98a5a' : i % 3 ? '#6d655f' : '#8d857d'} transparent opacity={o * Math.min(1, l * 9) * (1 - l * l)} depthWrite={false} rotation={rnd(i * 13) * 6 + l} />
          </sprite>
        );
      })}
    </group>
  );

// lancha de motor con toldo, como las que llevan a Yaxchilán; x (0 a 1) es su avance durante la línea
const U_LANCHA = (x: number) => 0.18 + 0.11 * x;
const casco = (() => {
  const g = new THREE.BoxGeometry(1, 0.13, 0.24, 24, 3, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 0.5; // 0 popa, 1 proa
    const f = x < 0.45 ? 1 : 1 - ((x - 0.45) / 0.55) ** 2.2 * 0.96;
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i), y + (x > 0.6 ? ((x - 0.6) / 0.4) ** 2 * 0.09 : 0), p.getZ(i) * f * (y > 0 ? 1 : 0.72));
  }
  g.computeVertexNormals();
  return g;
})();
const Lancha: React.FC<{ cauce: THREE.CatmullRomCurve3; x: number; t: number }> = ({ cauce, x, t }) => {
  const p = cauce.getPointAt(U_LANCHA(x));
  const d = cauce.getTangentAt(U_LANCHA(x));
  return (
    <group position={[p.x, p.y + 0.05 + Math.sin(t * 5) * 0.006, p.z]} rotation={[0, Math.atan2(-d.z, d.x), 0]} scale={0.5}>
      <group rotation={[Math.sin(t * 3) * 0.03, 0, 0.035]} scale={[1.7, 0.85, 1]}>
      <mesh geometry={casco} castShadow>
        <meshStandardMaterial color="#f2efe6" roughness={0.45} />
      </mesh>
      <mesh position={[-0.08, 0.055, 0]}>
        <boxGeometry args={[0.78, 0.03, 0.19]} />
        <meshStandardMaterial color="#6b4a2c" roughness={0.9} />
      </mesh>
      <mesh position={[0.02, -0.005, 0]} scale={[0.86, 1, 1.03]}>
        <boxGeometry args={[0.9, 0.03, 0.235]} />
        <meshStandardMaterial color="#1f6fb0" roughness={0.5} />
      </mesh>
      {[-0.36, 0.16].flatMap((a) => [-0.095, 0.095].map((b) => (
        <mesh key={`${a}${b}`} position={[a, 0.15, b]}>
          <cylinderGeometry args={[0.006, 0.006, 0.2, 6]} />
          <meshStandardMaterial color="#d8d8d8" />
        </mesh>
      )))}
      {/* toldo curvo de palma */}
      <mesh position={[-0.1, 0.16, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.165, 0.165, 0.62, 24, 1, true, Math.PI * 0.22, Math.PI * 0.56]} />
        <meshStandardMaterial color="#b89a5e" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {[-0.28, -0.12, 0.04, 0.2].map((a) => (
        <mesh key={a} position={[a, 0.095, 0]}>
          <boxGeometry args={[0.05, 0.014, 0.2]} />
          <meshStandardMaterial color="#8a6238" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[-0.52, 0.09, 0]} scale={[0.7, 1, 1]}>
        <capsuleGeometry args={[0.032, 0.05, 6, 14]} />
        <meshStandardMaterial color="#22252a" roughness={0.35} />
      </mesh>
      </group>
      {/* estela de espuma */}
      {Array.from({ length: 34 }, (_, i) => {
        const l = (i + ((t * 9) % 1)) / 34;
        return [-1, 1].map((s) => (
          <mesh key={`${i}${s}`} position={[-0.85 - l * 2.4, -0.05, s * (0.05 + l * 0.42)]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.3 + l * 0.4, 0.2 + l * 0.34]} />
            <meshBasicMaterial map={nubeTex} color="#f4fbf8" transparent opacity={0.8 * (1 - l)} depthWrite={false} />
          </mesh>
        ));
      })}
    </group>
  );
};

export const Lugar3D: React.FC<{ t: number; lugar: Lugar; nubes?: number; ceniza?: number; vapor?: number; mascara?: boolean; lancha?: number; cascada?: number; pieza?: Pieza; avance?: number; ave?: { pos: THREE.Vector3; mira: THREE.Vector3 } | null; detalle?: boolean; gala?: boolean; capa?: CapaTacana | CapaMexico | CapaVolcan }> = ({ capa, gala, t, lugar, nubes = 0.7, ceniza = 0, vapor = 0, mascara = false, lancha = -1, cascada = -1, pieza, avance = 0.5, ave, detalle = false }) => {
  const s = sitio(lugar);
  if (capa === 'mirador' || capa === 'mina' || capa === 'buzos' || capa === 'corte' || capa === 'siete' || capa === 'siete_ya' || capa === 'leyenda' || capa === 'interprete' || capa === 'milpa' || capa === 'crece' || capa === 'tunel' || capa === 'astronautas') nubes = 0; // de cerca, una nube tapa la escena
  const bruma = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (rnd(i * 1.7) - 0.5) * LADO * 1.15, z: (rnd(i * 2.9 + 3) - 0.5) * LADO * 1.15, y: 3.4 + rnd(i * 4.1) * 1.2, s: 2 + rnd(i * 5.3) * 2.6 })), []);
  const plaza = useMemo(() => (s && lugar === 'palenque' ? s.punto(0.5, 0.5) : s && lugar === 'yaxchilan' ? s.punto(0.47, 0.56) : null), [s, lugar]);
  if (!s) return null;
  relojRio.value = t;
  if (cascada >= 0) return <Cascadas t={t} agua={cascada} nube={nubeTex} />;
  if (pieza && piedra && pasto) return <PiezaMaya t={t} pieza={pieza} x={avance} fondo={piedra} pasto={pasto} />;
  return (
    <group>
      <mesh geometry={s.geo} castShadow receiveShadow>
        <meshStandardMaterial key={lugar} map={s.tex} color="#e4dfd6" roughness={1} envMapIntensity={0.1} onBeforeCompile={conDetalle(lugar)} customProgramCacheKey={() => `detalle-${lugar}`} />
      </mesh>
      {s.rio && (
        <mesh geometry={s.rio} receiveShadow>
<meshPhysicalMaterial key={`rio-${lugar}`} color="#ffffff" roughness={0.3} metalness={0} clearcoat={0.35} clearcoatRoughness={0.25} envMapIntensity={0.32} side={THREE.DoubleSide} onBeforeCompile={conCorriente(lugar)} customProgramCacheKey={() => `rio-${lugar}`} />
        </mesh>
      )}
      {lugar === 'palenque' && piedra && pasto && <CiudadPalenque piedra={piedra} pasto={pasto} p={plaza!} altura={s.altura} t={t} gala={gala} />}
      {lugar === 'palenque' && <TemploCruz position={[plaza!.x + 1.9, s.altura(plaza!.x + 1.9, plaza!.z - 2.6) - 0.05, plaza!.z - 2.6]} giro={0} alto={1.15} />}
      {ave && <Quetzal t={t} x={avance} pos={ave.pos} mira={ave.mira} />}
      {lancha >= 0 && s.cauce && <Lancha cauce={s.cauce} x={lancha} t={t} />}
      {lugar === 'yaxchilan' && piedra && <CiudadYaxchilan piedra={piedra} p={plaza!} altura={s.altura} />}
      {lugar === 'palenque' && piedra && mascara && <MascaraJade t={t} piedra={piedra} />}
      {lugar === 'chichon' && vapor > 0 && <Ceniza t={t * 0.6} desde={s.punto(0.482, 0.495).add(new THREE.Vector3(0, 0.05, 0))} o={vapor * 0.22} />}
      {lugar === 'chichon' && <Ceniza t={t} desde={s.punto(0.482, 0.495)} o={ceniza} />}
      {capa && (lugar === 'tacana' || capa === 'pueblos') && <DetalleTacana capa={capa as CapaTacana} popo={lugar === 'popo'} s={s} t={t} x={avance} nube={nubeTex} />}
      {capa && CAPAS_VOLCAN.includes(capa) && <EscenaVolcan capa={capa as CapaVolcan} lugar={lugar} s={s} t={t} x={avance} nube={nubeTex} />}
      {ceniza > 0 && BOCA[lugar] && <Ceniza t={t} desde={s.punto(...BOCA[lugar]!)} o={ceniza} />}
      {capa && lugar !== 'tacana' && capa !== 'pueblos' && !CAPAS_VOLCAN.includes(capa) && <EscenaMexico capa={capa as CapaMexico} s={s} t={t} x={avance} nube={nubeTex} piedra={piedra} />}
      {lugar === 'orizaba' && !detalle && <Hielo s={s} />}
      {detalle && lugar === 'silla' && <Teleferico s={s} t={t} x={avance} />}
      {detalle && lugar === 'tequila' && <Agaves s={s} />}
      {detalle && lugar === 'barrancas' && <Chepe s={s} x={avance} />}
      {detalle && lugar === 'popo' && <Semaforo s={s} t={t} />}
      {lugar === 'izta' && <Ceniza t={t * 0.7} desde={s.punto(0.527, 0.845)} o={0.2} />}
      {lugar === 'colima' && <Ceniza t={t * 0.6} desde={s.punto(0.49, 0.68)} o={0.16} />}
      {detalle && lugar === 'paricutin' && <IglesiaSanJuan s={s} piedra={piedra!} />}
      {detalle && lugar === 'orizaba' && <DesdeElMar t={t} x={avance} />}
      {detalle && lugar === 'nevado' && piedra && <Ofrendas s={s} t={t} nube={nubeTex} piedra={piedra} que={capa === 'tlaloc' || capa === 'hoy' ? capa : undefined} />}
      {/* la fumarola del Popocatépetl, siempre encendida */}
      {lugar === 'popo' && <Ceniza t={t * 0.7} desde={s.punto(0.541, 0.487)} o={0.3 + 0.55 * ceniza} />}
      {nubeTex &&
        bruma.map((q, i) => (
          <sprite key={i} position={[((q.x + t * 0.12 + LADO * 0.6) % (LADO * 1.2)) - LADO * 0.6, q.y, q.z]} scale={[q.s * 1.5, q.s * 0.8, 1]}>
            <spriteMaterial map={nubeTex} transparent opacity={nubes * 0.75 * Math.min(1, Math.max(0, (Math.hypot(((q.x + t * 0.12 + LADO * 0.6) % (LADO * 1.2)) - LADO * 0.6, q.z) - 6.5) / 3))} depthWrite={false} />
          </sprite>
        ))}
    </group>
  );
};

// carga los lugares del video antes de montar la escena (así ningún corte sale vacío); true cuando ya están
export const useSitios = (ks: Lugar[]) => {
  const clave = ks.join();
  const [listo, avisa] = useState(ks.every((k) => listos[k]));
  useEffect(() => {
    if (listo) return;
    const e = delayRender(`relieves ${clave}`);
    Promise.all(ks.map(trae)).then(() => {
      avisa(true);
      setTimeout(() => continueRender(e), 80);
    });
  }, [clave]);
  return listo;
};
export const sitio = (k: Lugar) => listos[k] ?? null;

// parada de cada línea: lugar, número de toma y extras de la escena
export type Parada = { k: Lugar; toma: number; ceniza?: number; vapor?: number; giro?: number; noche?: boolean; tarde?: boolean; mascara?: boolean; pieza?: Pieza; quetzal?: boolean; lancha?: boolean; cascada?: number; agua?: [number, number]; detalle?: boolean; gala?: boolean; capa?: CapaTacana | CapaMexico | CapaVolcan };
// dron: gira alrededor del punto y se acerca despacio mientras dura la línea (x va de 0 a 1)
export const camaraLugar = (q: Parada, x: number) => {
  const s = sitio(q.k);
  if (!s) return null;
  if (q.cascada !== undefined) return camaraCascada(q.cascada, x, q.giro);
  if (q.pieza) return camaraPieza(q.pieza, x, q.giro);
  if (q.mascara) {
    const b = (q.giro ?? 1) * (x - 0.5) * 0.7;
    const r = 6.3 - 0.9 * x;
    return { pos: new THREE.Vector3(Math.sin(b) * r, 0.25, Math.cos(b) * r).add(MASCARA), mira: MASCARA.clone().add(new THREE.Vector3(0, -0.15, 0)) };
  }
  if (q.lancha && s.cauce) {
    // la cámara acompaña a la lancha por el río
    const b = s.cauce.getPointAt(U_LANCHA(x));
    const d = s.cauce.getTangentAt(U_LANCHA(x));
    const pos = new THREE.Vector3(b.x - d.x * 1.9 + d.z * 0.9, b.y + 0.95, b.z - d.z * 1.9 - d.x * 0.9);
    pos.y = Math.max(pos.y, s.altura(pos.x, pos.z) + 0.35);
    return { pos, mira: b.clone().add(new THREE.Vector3(d.x * 0.5, 0.25, d.z * 0.5)) };
  }
  const propia = camaraVolcan(q.capa, s, x, q.giro);
  if (propia) return propia;
  if (q.capa === 'mina' || q.capa === 'mirador' || q.capa === 'buzos') return camaraMexico(q.capa, s, x, q.giro);
  if (q.detalle && q.k === 'barrancas') return camaraChepe(s, x);
  if (q.detalle && q.k === 'orizaba') return camaraMar(x);
  const [u, v, h, dx, dy, dz] = TOMAS_LUGAR[q.k][q.toma];
  const mira = s.punto(u, v);
  mira.y += h;
  const a = ((q.giro ?? 1) * (x - 0.5) * 34 * Math.PI) / 180;
  const cerca = 1.14 - 0.24 * x;
  const pos = new THREE.Vector3((dx * Math.cos(a) - dz * Math.sin(a)) * cerca, dy * cerca, (dx * Math.sin(a) + dz * Math.cos(a)) * cerca).add(mira);
  pos.y = Math.max(pos.y, s.altura(pos.x, pos.z) + 0.5);
  return { pos, mira };
};

// paradas de cámara por lugar: [u, v, altura extra de la mira, desplazamiento de la cámara x, y, z]
export const TOMAS_LUGAR: Record<Lugar, number[][]> = {
  chichon: [[0.482, 0.495, 0, -4.5, 4.6, 7.5], [0.482, 0.495, 0.6, 6, 4.2, 9], [0.482, 0.495, -0.2, 1.4, 4.2, 4.4], [0.482, 0.495, 0.6, -7, 3.2, 8]],
  sumidero: [[0.5, 0.42, 0, 1, 12, 11], [0.4, 0.25, 0, 0.4, 4.6, 6], [0.5, 0.49, 0, 5.4, 4.6, 5.4], [0.62, 0.62, 0, 1.6, 4.4, 5.6]],
  palenque: [[0.5, 0.45, 0, -3, 8, 11], [0.42, 0.52, 0.2, -3, 4, 7], [0.5, 0.62, 0.3, 4, 3.4, 7], [0.5, 0.5, 0.9, 1.2, 1.1, 5.4], [0.5, 0.5, 1.2, -0.9, 0.7, 3.6], [0.57, 0.5, 0.6, 1.5, 3.2, 7.5]],
  aguaazul: [[0.42, 0.32, 0, 0.5, 9, 9.5], [0.4, 0.28, 0, -2.2, 4.4, 5.6], [0.47, 0.5, 0, 2, 3.6, 4.6], [0.66, 0.38, 0, 2, 4.2, 5]],
  montebello: [[0.6, 0.6, 0, 0, 10, 11], [0.52, 0.56, 0, -2.6, 4.2, 5.6], [0.68, 0.8, 0, -3, 4.6, 6], [0.8, 0.55, 0, 2.4, 4, 5]],
  yaxchilan: [[0.46, 0.62, 0, 0, 11, 11], [0.4, 0.66, 0, -3.6, 5, 7], [0.48, 0.55, 0, 1, 6, 8.5], [0.47, 0.56, 0.8, 1.2, 1.3, 4.8], [0.47, 0.56, 1.1, -1, 0.7, 3.3]],
  silla: [[0.5, 0.5, -1, 0, 0.6, -12], [0.5, 0.5, -1, -10, 1, -7], [0.5, 0.5, -1, 10, 1, -7], [0.478, 0.415, 1.0, 1.9, 0.3, -2.3], [0.5, 0.485, 0.2, -2.2, 0.9, -2.6]],
  popo: [[0.5, 0.5, -1.2, -6, 3.6, 12], [0.53, 0.5, 0, 3, 3, 4.6], [0.5, 0.5, -1.4, 11, 2, 6], [0.72, 0.66, 1.35, 3.1, 0.35, 2.4], [0.53, 0.82, 0.32, 0.5, 1.0, 5], [0.53, 0.495, -0.1, -2.2, 2.4, 1.5]],
  orizaba: [[0.5, 0.5, -1.2, -6, 3.4, 12], [0.5, 0.5, 0, 3, 2.8, 4.6], [0.5, 0.5, -1.4, 10, 2, -7], [0.481, 0.498, -0.15, 1.2, 2, 1.9], [0.481, 0.498, -0.4, -2.2, 0.9, -4.2], [0.481, 0.498, 0.5, -1.5, 0.4, 8.5]],
  tequila: [[0.5, 0.48, -0.8, -5, 4, 11], [0.5, 0.48, 0, 3, 3.2, 5], [0.75, 0.2, 0, 4, 4, -7], [0.78, 0.22, 0.75, 2.2, 0.12, -1.85], [0.498, 0.498, 0.42, 1.2, 0.75, 2.3], [0.6, 0.4, 0.2, 7.5, 2.2, -8.5]],
  barrancas: [[0.6, 0.6, 0, -2, 8, 11], [0.62, 0.45, 0, -3, 3.8, 6], [0.55, 0.72, 0, 4, 4, 6], [0.52, 0.5, 0, 0.5, 15, 5], [0.7, 0.4, 0, 6, 5, -6]],
  nevado: [[0.5, 0.49, -0.4, -4, 4.6, 11], [0.49, 0.485, 0, 1.5, 3.6, 4.6], [0.5, 0.49, -0.8, 9, 2.4, 6], [0.488, 0.515, 0.12, 0.4, 1.7, 2.3], [0.488, 0.508, 0.72, 0.2, 0.55, 2.7], [0.508, 0.519, 0.14, 0.55, 0.45, 1.15], [0.488, 0.521, 0.2, -0.35, 1.05, 1.35], [0.514, 0.492, 0.1, 0.8, 3.5, 5]],
  paricutin: [[0.435, 0.565, -0.2, -3.5, 3.4, 8.5], [0.435, 0.565, 0, 2.2, 2.6, 3.6], [0.435, 0.565, -0.2, 7.5, 2.2, -4.5], [0.452, 0.167, 0.66, 1.1, 0.5, -3.5], [0.47, 0.4, 0, -2.6, 4.6, -8.2]],
  izta: [[0.474, 0.235, -0.9, -10.5, 1.3, 0], [0.48, 0.24, 0, -4, 2.2, -3], [0.51, 0.55, 0.9, -1.6, 2.6, -12.5], [0.474, 0.24, 0.2, -6.4, 1.5, 3.4], [0.474, 0.26, -0.7, -16.2, 2.9, 0]],
  colima: [[0.5, 0.6, -0.8, -10, 3, 8], [0.49, 0.68, 0, 2.6, 2.8, 4.2], [0.515, 0.55, 0.6, 3.4, 2.2, 11], [0.49, 0.67, -0.35, -5.2, 2.6, 7.2]],
  malinche: [[0.5, 0.5, -1.2, -5, 3, 11.5], [0.5, 0.5, 0, 3.4, 2.4, -5], [0.5, 0.5, -1.4, -11, 1.6, -5]],
  pinacate: [[0.49, 0.53, 0, -1.6, 4.4, 6], [0.49, 0.53, -0.1, 1.6, 1.9, 3], [0.49, 0.53, 0, 5.2, 2.6, -3.6], [0.49, 0.5, 0.2, -5.5, 2.4, 9.5]],
  luminarias: [[0.4, 0.7, 0, 0.4, 13.5, 9.5], [0.226, 0.28, 0, 1.8, 2.8, 3.8], [0.21, 0.22, 0, -3.6, 3, -4.6], [0.45, 0.78, 0, -2.4, 4.6, 6.2], [0.155, 0.65, 0, 2.6, 2.6, 4], [0.226, 0.28, 0, 1.8, 2.8, 3.8], [0.226, 0.28, 0, -2.4, 3.2, -2.6]],
  almolonga: [[0.55, 0.74, -2.2, -3.5, 2.6, -13]],
  // norte arriba: la cámara mira al sur, con San Pedro a la derecha y Tolimán y Atitlán al centro
  atitlan: [[0.45, 0.6, -0.4, 2.5, 7, -17], [0.5, 0.6, 0, -6, 3, -7]],
  tacana: [[0.5, 0.47, -1.4, -4, 4, 13.5], [0.5, 0.47, -0.3, 3, 2.4, 5], [0.5, 0.47, -1.6, 9, 1.5, 9], [0.48, 0.72, 0, -1, 3.4, 7], [0.49, 0.46, -0.1, -5.6, 1.7, -3.4], [0.5, 0.66, -0.4, 2, 5.6, 9.5], [0.5, 0.6, -0.4, -2.5, 6, 12]],
};
