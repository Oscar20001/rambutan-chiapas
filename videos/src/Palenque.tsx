import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ArbolSombra } from './Antiguos';
import { DiscoPlumas, EstandarteMaya, Guardia } from './EquipoMaya';
import { rnd } from './Naturaleza';

// Palenque: Templo de las Inscripciones (nueve cuerpos, cinco puertas), el Palacio con su torre y la máscara de jade de Pakal.
// Piedra: Poly Haven sandstone_blocks_05 (CC0).

const TEJA = 0.34; // unidades de mundo que cubre una repetición de la piedra
// bloque con talud (arriba más angosto), piedra a escala del mundo y sombra suave hacia la base
export const bloque = (w: number, h: number, d: number, x: number, y: number, z: number, talud = 0, tono = 1, teja = TEJA) => {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv: number[] = [];
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const arriba = p.getY(i) > 0;
    const px = p.getX(i) * (arriba ? 1 - talud / w : 1) + x;
    const pz = p.getZ(i) * (arriba ? 1 - talud / d : 1) + z;
    const py = p.getY(i) + h / 2 + y;
    p.setXYZ(i, px, py, pz);
    const nx = Math.abs(n.getX(i));
    const ny = Math.abs(n.getY(i));
    uv.push((nx > 0.5 ? pz : px) / teja, (ny > 0.5 ? pz : py) / teja);
    const s = tono * (ny > 0.5 ? 0.92 : arriba ? 1 : 0.62);
    col.push(s, s * 0.985, s * 0.95);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
// galería con puertas: pilares, dintel, techo inclinado y fondo oscuro
const galeria = (w: number, h: number, d: number, x: number, y: number, z: number, puertas: number) => {
  const g: THREE.BufferGeometry[] = [];
  const paso = w / puertas;
  const pil = paso * 0.46;
  for (let i = 0; i <= puertas; i++) g.push(bloque(i % puertas ? pil : pil * 0.75, h * 0.62, 0.09, x - w / 2 + i * paso + (i === 0 ? pil * 0.37 : i === puertas ? -pil * 0.37 : 0), y, z + d / 2 - 0.045));
  g.push(bloque(w, h * 0.62, d - 0.16, x, y, z - 0.08, 0, 0.13)); // interior en sombra
  g.push(bloque(w, h * 0.62, 0.05, x, y, z - d / 2 + 0.01));
  for (const s of [-1, 1]) g.push(bloque(0.06, h * 0.62, d - 0.02, x + s * (w / 2 - 0.02), y, z));
  g.push(bloque(w + 0.09, h * 0.07, d + 0.09, x, y + h * 0.62, z));
  g.push(bloque(w + 0.04, h * 0.31, d + 0.04, x, y + h * 0.69, z, 0.24));
  return g;
};
const piramide = () => {
  const g: THREE.BufferGeometry[] = [];
  const N = 9;
  const hp = 0.17;
  g.push(bloque(3.6, 0.9, 2.7, 0, -0.9, 0));
  for (let i = 0; i < N; i++) {
    const f = 1 - i * 0.068;
    g.push(bloque(3.3 * f, hp, 2.3 * f, 0, i * hp, -i * 0.012, 0.09));
  }
  // escalinata al frente, con alfardas
  const alto = N * hp;
  const z0 = 1.5;
  const z1 = (2.3 * (1 - 8 * 0.068)) / 2 - 0.1;
  const E = 40;
  for (let i = 0; i < E; i++) {
    const zf = z0 - ((z0 - z1) * i) / E;
    g.push(bloque(0.86, alto / E, zf + 0.35, 0, (alto * i) / E, (zf - 0.35) / 2, 0, i % 2 ? 1.05 : 0.86));
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const zf = z0 + 0.03 - ((z0 - z1) * i) / 12;
      g.push(bloque(0.13, alto / 12 + 0.035, zf + 0.35, s * 0.49, (alto * i) / 12, (zf - 0.35) / 2, 0, 0.9));
    }
  g.push(...galeria(1.42, 0.52, 0.6, 0, alto, -0.1, 5));
  return mergeGeometries(g)!;
};
const palacio = () => {
  const g: THREE.BufferGeometry[] = [];
  g.push(bloque(3.3, 0.9, 2.5, 0, -0.9, 0));
  for (let i = 0; i < 3; i++) g.push(bloque(3.1 - i * 0.14, 0.15, 2.3 - i * 0.14, 0, i * 0.15, 0, 0.07));
  for (let i = 0; i < 12; i++) g.push(bloque(1.5, 0.45 / 12, 0.5 - i * 0.035, 0, (0.45 * i) / 12, 1.12 + (0.5 - i * 0.035) / 2 - 0.1, 0, i % 2 ? 1.05 : 0.86));
  g.push(...galeria(2.6, 0.42, 0.42, 0, 0.45, 0.8, 9));
  g.push(...galeria(2.4, 0.42, 0.42, 0, 0.45, -0.75, 8));
  for (let k = 0; k < 4; k++) g.push(...galeria(0.52 - k * 0.03, 0.3, 0.52 - k * 0.03, 0.35, 0.45 + k * 0.3, 0.12, 1));
  g.push(bloque(0.5, 0.17, 0.5, 0.35, 1.65, 0.12, 0.4));
  return mergeGeometries(g)!;
};

// pasto de la plaza: disco que se desvanece en la orilla para fundirse con la foto de satélite
const pastoGeo = (() => {
  const g = new THREE.RingGeometry(0, 6.2, 64, 24);
  const q = g.attributes.position;
  const c: number[] = [];
  const uv: number[] = [];
  for (let i = 0; i < q.count; i++) {
    const r = Math.hypot(q.getX(i), q.getY(i)) + 0.5 * Math.sin(Math.atan2(q.getY(i), q.getX(i)) * 7);
    const m = 0.8 + 0.2 * Math.sin(q.getX(i) * 1.7) * Math.cos(q.getY(i) * 2.1);
    c.push(m, m, m, Math.min(1, Math.max(0, (5.4 - r) / 1.6)));
    uv.push(q.getX(i) / 0.8, q.getY(i) / 0.8);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
})();
// Yaxchilán, Edificio 33: terrazas, tres puertas y la crestería alta con nichos
const edificio33 = () => {
  const g: THREE.BufferGeometry[] = [];
  g.push(bloque(2.9, 0.9, 2, 0, -0.9, 0));
  for (let i = 0; i < 5; i++) g.push(bloque(2.7 - i * 0.24, 0.14, 1.8 - i * 0.2, 0, i * 0.14, -i * 0.05, 0.08));
  for (let i = 0; i < 18; i++) {
    const zf = 1.25 - (0.8 * i) / 18;
    g.push(bloque(0.8, 0.7 / 18, zf + 0.2, 0, (0.7 * i) / 18, (zf - 0.2) / 2, 0, i % 2 ? 1.05 : 0.86));
  }
  g.push(...galeria(1.5, 0.5, 0.5, 0, 0.7, -0.2, 3));
  for (let f = 0; f < 4; f++) {
    const y = 1.19 + f * 0.15;
    g.push(bloque(1.25 - f * 0.05, 0.035, 0.16, 0, y, -0.2, 0, 0.95));
    for (let i = 0; i < 8; i++) g.push(bloque(0.085, 0.115, 0.14, (i - 3.5) * (0.165 - f * 0.007), y + 0.035, -0.2, 0, 0.9));
    g.push(bloque(1.2 - f * 0.05, 0.115, 0.04, 0, y + 0.035, -0.24, 0, 0.35));
  }
  g.push(bloque(1.08, 0.05, 0.17, 0, 1.79, -0.2, 0, 0.95));
  return mergeGeometries(g)!;
};
let geoY: THREE.BufferGeometry | null = null;
export const CiudadYaxchilan: React.FC<{ piedra: THREE.Texture; p: THREE.Vector3; altura: (x: number, z: number) => number }> = ({ piedra, p, altura }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: piedra, vertexColors: true, color: '#dcd9c6', roughness: 1, envMapIntensity: 0.15 }), [piedra]);
  geoY ??= edificio33();
  const arboles = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => {
        const a = rnd(i * 2.9 + 4) * Math.PI * 2;
        const r = 1.7 + rnd(i * 4.7 + 2) * 2.4;
        return { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, s: 0.12 + rnd(i * 3.7) * 0.08, i };
      }).filter((q) => !(Math.abs(q.x - p.x) < (q.z > p.z + 0.6 ? 2.3 : 1.4) && q.z > p.z - 1.1)),
    [p],
  );
  return (
    <group>
      <mesh geometry={geoY} material={mat} position={[p.x, p.y + 0.05, p.z]} castShadow receiveShadow />
      {arboles.map((q) => (
        <ArbolSombra key={q.i} position={[q.x, altura(q.x, q.z), q.z]} semilla={q.i} escala={q.s} />
      ))}
    </group>
  );
};

let geoP: THREE.BufferGeometry | null = null;
let geoQ: THREE.BufferGeometry | null = null;
// plaza en el punto dado del terreno; el frente de los templos mira hacia +z
/** El templo de fiesta, como en tiempos de Pakal: estandartes y escudos junto a la escalinata, discos de plumas arriba */
const Gala: React.FC<{ t: number }> = ({ t }) => (
  <>
    {[-1, 1].map((l) => (
      <React.Fragment key={l}>
        {[0.78, 1.18, 1.58].map((x, i) => (
          <EstandarteMaya key={x} t={t + i + l} v={(i + (l > 0 ? 1 : 0)) % 2 ? 1 : 0} position={[l * x, 0.02, 1.62 + i * 0.12]} giro={-l * 0.12 * i} escala={0.17} />
        ))}
        {[0.68, 0.98, 1.38].map((x, i) => (
          <Guardia key={x} v={i} position={[l * x, 0.02, 1.95 + i * 0.12]} giro={-l * 0.15 * i} escala={0.2} />
        ))}
        <DiscoPlumas t={t + l} v={l > 0 ? 2 : 0} position={[l * 0.62, 1.55, 0.36]} escala={0.12} />
      </React.Fragment>
    ))}
  </>
);
export const CiudadPalenque: React.FC<{ piedra: THREE.Texture; pasto: THREE.Texture; p: THREE.Vector3; altura: (x: number, z: number) => number; t?: number; gala?: boolean }> = ({ piedra, pasto, p, altura, t = 0, gala }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: piedra, vertexColors: true, color: '#f4f1ea', roughness: 1, envMapIntensity: 0.15 }), [piedra]);
  geoP ??= piramide();
  geoQ ??= palacio();
  const arboles = useMemo(
    () =>
      Array.from({ length: 90 }, (_, i) => {
        const a = rnd(i * 2.3) * Math.PI * 2;
        const r = 2.6 + rnd(i * 5.7 + 1) * 5;
        return { x: p.x + 1.5 + Math.cos(a) * r * 1.2, z: p.z - 0.3 + Math.sin(a) * r, s: 0.13 + rnd(i * 3.1) * 0.09, i };
      }).filter((q) => {
        const dx = q.x - p.x;
        const dz = q.z - p.z;
        return !(dx > -2.1 && dx < 5.4 && dz > -1.5 && dz < 6.5); // plaza y vista de la cámara despejadas
      }),
    [p],
  );
  return (
    <group>
      <mesh geometry={pastoGeo} position={[p.x + 1.7, p.y + 0.03, p.z + 1.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <meshStandardMaterial map={pasto} vertexColors transparent color="#b9c98a" roughness={1} envMapIntensity={0.1} />
      </mesh>
      <mesh geometry={geoP} material={mat} position={[p.x, p.y, p.z]} castShadow receiveShadow />
      {gala && <group position={[p.x, p.y, p.z]}><Gala t={t} /></group>}
      <mesh geometry={geoQ} material={mat} position={[p.x + 3.5, altura(p.x + 3.5, p.z + 0.5) + 0.05, p.z + 0.5]} rotation={[0, -0.35, 0]} scale={0.85} castShadow receiveShadow />
      {arboles.map((q) => (
        <ArbolSombra key={q.i} position={[q.x, altura(q.x, q.z), q.z]} semilla={q.i} escala={q.s} />
      ))}
    </group>
  );
};

// ---------- máscara de jade: rostro con relieve cubierto de teselas ----------
const suave = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const gota = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
const relieveCara = (x: number, y: number) => {
  const ax = Math.abs(x);
  let h = 0.62 * Math.sqrt(Math.max(0, 1 - (x / 0.86) ** 2 - (y / 1.2) ** 4 * 0.75));
  const nariz = suave(0.62, -0.12, y) * suave(-0.27, -0.17, y);
  h += (0.1 + 0.26 * nariz) * Math.exp(-((x / (0.075 + 0.075 * nariz)) ** 2)) * (y > -0.26 && y < 0.78 ? 1 : Math.exp(-(((y < 0 ? y + 0.26 : y - 0.78) / 0.05) ** 2)));
  h += 0.1 * gota(ax, y, 0.13, -0.17, 0.07, 0.06); // aletas
  h += 0.07 * gota(ax, y, 0.34, 0.43, 0.2, 0.06); // cejas
  h -= 0.13 * gota(ax, y, 0.33, 0.22, 0.19, 0.12); // cuencas
  h += 0.08 * gota(ax, y, 0.44, -0.08, 0.17, 0.15); // pómulos
  h += 0.13 * gota(x, y, 0, -0.42, 0.24, 0.05) + 0.12 * gota(x, y, 0, -0.58, 0.2, 0.055); // labios
  h -= 0.1 * gota(x, y, 0, -0.5, 0.2, 0.022); // boca
  h += 0.09 * gota(x, y, 0, -0.86, 0.2, 0.11); // mentón
  return h;
};
const JADES = ['#1f6b4a', '#2f8a5f', '#4aa878', '#195a45', '#6bbd8e', '#2a7a63', '#3c9468', '#87c9a0'].map((c) => new THREE.Color(c));
let geoCara: THREE.BufferGeometry | null = null;
const cara = () => {
  const NX = 300;
  const NY = 400;
  const g = new THREE.PlaneGeometry(1.76, 2.4, NX, NY);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const fuera = new Uint8Array(p.count);
  const C = 0.115; // tamaño de la tesela
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    // tesela más cercana; simétrica como la original, y junta oscura entre piezas
    const X = Math.abs(x);
    let d1 = 9;
    let d2 = 9;
    let id = 0;
    const gx = Math.floor(X / C);
    const gy = Math.floor((y + 3) / C);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const k = (gx + a) * 57 + (gy + b) * 131;
        const d = Math.hypot(X - (gx + a + 0.18 + 0.64 * rnd(k)) * C, y + 3 - (gy + b + 0.18 + 0.64 * rnd(k + 0.5)) * C);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = k + (x < 0 ? 0.37 : 0);
        } else if (d < d2) d2 = d;
      }
    const junta = suave(0.002, 0.013, d2 - d1);
    fuera[i] = (x / 0.85) ** 2 + (Math.abs(y) / 1.18) ** 3 > 1 ? 1 : 0;
    p.setZ(i, relieveCara(x, y) + 0.016 * junta + 0.008 * rnd(id * 1.9));
    c.copy(JADES[Math.floor(rnd(id * 0.77) * JADES.length)]).multiplyScalar((0.75 + 0.4 * rnd(id * 2.1)) * (0.16 + 0.84 * junta));
    c.toArray(col, i * 3);
  }
  const ix = g.index!.array;
  const bien: number[] = [];
  for (let i = 0; i < ix.length; i += 3) if (!fuera[ix[i]] && !fuera[ix[i + 1]] && !fuera[ix[i + 2]]) bien.push(ix[i], ix[i + 1], ix[i + 2]);
  g.setIndex(bien);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
export const MASCARA = new THREE.Vector3(0, -60, 0);
const ojoForma = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 0);
  s.quadraticCurveTo(0, 0.15, 0.17, 0);
  s.quadraticCurveTo(0, -0.11, -0.17, 0);
  return s;
})();
export const MascaraJade: React.FC<{ t: number; piedra: THREE.Texture }> = ({ t, piedra }) => {
  geoCara ??= cara();
  return (
    <group position={MASCARA}>
      <mesh position={[0, 0, -2.6]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial map={piedra} color="#4a4034" roughness={1} envMapIntensity={0} />
      </mesh>
      <mesh geometry={geoCara}>
        <meshPhysicalMaterial vertexColors roughness={0.32} clearcoat={0.7} clearcoatRoughness={0.25} envMapIntensity={0.5} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.33, 0.21, relieveCara(0.33, 0.21) + 0.06]} rotation={[0, s * 0.28, 0]} scale={1.3}>
          <mesh>
            <shapeGeometry args={[ojoForma, 24]} />
            <meshPhysicalMaterial color="#efe6d2" roughness={0.35} clearcoat={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.012, 0.004]}>
            <circleGeometry args={[0.062, 32]} />
            <meshPhysicalMaterial color="#0b0a0c" roughness={0.08} clearcoat={1} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.98, -0.1, 0.05]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 0.08, 40]} />
            <meshPhysicalMaterial color="#2f8a5f" roughness={0.3} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.05]}>
            <sphereGeometry args={[0.06, 24, 16]} />
            <meshPhysicalMaterial color="#d9c9a0" roughness={0.3} clearcoat={0.8} />
          </mesh>
        </group>
      ))}
      {/* luz de antorcha dentro de la tumba */}
      <pointLight position={[-1.9, 1.2, 2.6]} intensity={26 + Math.sin(t * 9) * 2 + Math.sin(t * 23) * 1.2} color="#ffb870" distance={14} decay={2} />
      <pointLight position={[2.2, -0.6, 2.2]} intensity={5} color="#8fd8c0" distance={12} decay={2} />
    </group>
  );
};
