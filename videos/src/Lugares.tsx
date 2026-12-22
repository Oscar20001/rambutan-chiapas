import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { continueRender, delayRender, staticFile } from 'remotion';
import { rnd } from './Naturaleza';
import { CiudadPalenque, CiudadYaxchilan, MASCARA, MascaraJade } from './Palenque';

// Lugares reales de Chiapas en 3D: relieve de AWS Terrain Tiles con la foto de satélite Sentinel-2 encima
// (voz_local/relieves.py y voz_local/satelite.py). Crédito: contiene datos modificados de Copernicus Sentinel.

export type Lugar = 'chichon' | 'sumidero' | 'palenque' | 'aguaazul' | 'montebello' | 'yaxchilan' | 'tacana';
type Dato = { n: number; km: number; min: number; max: number; alt: string; rio?: number[][] };
export type Sitio = { geo: THREE.BufferGeometry; tex: THREE.Texture; altura: (x: number, z: number) => number; punto: (u: number, v: number) => THREE.Vector3; rio: THREE.BufferGeometry | null; km: number };

export const LADO = 24; // unidades por lado de cada maqueta
const EXAG: Record<Lugar, number> = { chichon: 1.5, sumidero: 1.35, palenque: 1.6, aguaazul: 1.6, montebello: 2, yaxchilan: 2, tacana: 1.15 };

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
  return { geo, tex, altura, punto, rio, km: d.km };
};

const listos: Partial<Record<Lugar, Sitio>> = {};
const enCamino: Partial<Record<Lugar, Promise<Sitio>>> = {};
let datos: Promise<Record<Lugar, Dato>> | null = null;
const trae = (k: Lugar) =>
  (enCamino[k] ??= (async () => {
    datos ??= fetch(staticFile('relieves/lugares.json')).then((r) => r.json());
    const [d, tex] = await Promise.all([datos, new THREE.TextureLoader().loadAsync(staticFile(`relieves/${k}.jpg`))]);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    if (k === 'palenque' || k === 'yaxchilan') await traePiedra();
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
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 46; i++) {
    const a = rnd(i) * Math.PI * 2;
    const r = Math.sqrt(rnd(i * 3 + 1)) * 72;
    const s = 22 + rnd(i * 7 + 2) * 34;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r * 0.55;
    const q = g.createRadialGradient(x, y, 0, x, y, s);
    q.addColorStop(0, 'rgba(255,255,255,0.32)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(c);
})();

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

export const Lugar3D: React.FC<{ t: number; lugar: Lugar; nubes?: number; ceniza?: number; vapor?: number; mascara?: boolean }> = ({ t, lugar, nubes = 0.7, ceniza = 0, vapor = 0, mascara = false }) => {
  const s = sitio(lugar);
  const bruma = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (rnd(i * 1.7) - 0.5) * LADO * 1.15, z: (rnd(i * 2.9 + 3) - 0.5) * LADO * 1.15, y: 3.4 + rnd(i * 4.1) * 1.2, s: 2 + rnd(i * 5.3) * 2.6 })), []);
  const plaza = useMemo(() => (s && lugar === 'palenque' ? s.punto(0.5, 0.5) : s && lugar === 'yaxchilan' ? s.punto(0.47, 0.56) : null), [s, lugar]);
  if (!s) return null;
  return (
    <group>
      <mesh geometry={s.geo} castShadow receiveShadow>
        <meshStandardMaterial map={s.tex} color="#e4dfd6" roughness={1} envMapIntensity={0.1} />
      </mesh>
      {s.rio && (
        <mesh geometry={s.rio} receiveShadow>
          <meshPhysicalMaterial color={lugar === 'sumidero' ? '#2f6a55' : '#8a7a58'} roughness={0.16 + Math.sin(t * 1.3) * 0.02} metalness={0} clearcoat={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
      {lugar === 'palenque' && piedra && pasto && <CiudadPalenque piedra={piedra} pasto={pasto} p={plaza!} altura={s.altura} />}
      {lugar === 'yaxchilan' && piedra && <CiudadYaxchilan piedra={piedra} p={plaza!} altura={s.altura} />}
      {lugar === 'palenque' && piedra && mascara && <MascaraJade t={t} piedra={piedra} />}
      {lugar === 'chichon' && vapor > 0 && <Ceniza t={t * 0.6} desde={s.punto(0.482, 0.495).add(new THREE.Vector3(0, 0.05, 0))} o={vapor * 0.22} />}
      {lugar === 'chichon' && <Ceniza t={t} desde={s.punto(0.482, 0.495)} o={ceniza} />}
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
export type Parada = { k: Lugar; toma: number; ceniza?: number; vapor?: number; giro?: number; noche?: boolean; mascara?: boolean };
// dron: gira alrededor del punto y se acerca despacio mientras dura la línea (x va de 0 a 1)
export const camaraLugar = (q: Parada, x: number) => {
  const s = sitio(q.k);
  if (!s) return null;
  if (q.mascara) {
    const b = (q.giro ?? 1) * (x - 0.5) * 0.7;
    const r = 6.3 - 0.9 * x;
    return { pos: new THREE.Vector3(Math.sin(b) * r, 0.25, Math.cos(b) * r).add(MASCARA), mira: MASCARA.clone().add(new THREE.Vector3(0, -0.15, 0)) };
  }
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
  tacana: [[0.5, 0.47, -1.4, -4, 4, 13.5], [0.5, 0.47, -0.3, 3, 2.4, 5], [0.5, 0.47, -1.6, 9, 1.5, 9], [0.48, 0.72, 0, -1, 3.4, 7]],
};
