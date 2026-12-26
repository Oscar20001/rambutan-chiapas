import React, { useMemo } from 'react';
import * as THREE from 'three';
import { staticFile } from 'remotion';
import { useCarga } from './ModelosReales';
import { rnd } from './Naturaleza';

// Gente maya animada. Cuerpo de MakeHuman (CC0) vestido y movido por voz_local/gente (hace.py + lod.cjs): el archivo trae
// cada movimiento ya deformado, cuadro por cuadro, así que aquí solo se mezclan dos cuadros y se repiten las copias.

export type Movimiento = 'colon' | 'oficial' | 'pizca' | 'enfermo' | 'general' | 'rema' | 'flecha' | 'marcha' | 'guardia' | 'nada' | 'carga' | 'pelota' | 'observa' | 'escriba' | 'vierte' | 'huye' | 'princesa' | 'interprete' | 'arrodilla' | 'aguilaV' | 'aguilaA' | 'aguilaM' | 'jaguarV' | 'jaguarA' | 'jaguarM' | 'heroeA' | 'heroeV' | 'toca' | 'sopla' | 'cautivo' | 'calma' | 'charroV' | 'charroM' | 'charroO' | 'charroJ' | 'peonF' | 'peonM' | 'peonP' | 'guia' | 'sola' | 'peina' | 'cura' | 'presume' | 'pirataV' | 'pirataA' | 'pirataM' | 'pirataC' | 'tala' | 'capitan' | 'galan' | 'dueloA' | 'dueloB' | 'dispara' | 'duerme' | 'rivalV' | 'catrin' | 'catrinP' | 'nino' | 'cano' | 'cueva' | 'cuevaO' | 'marimbero' | 'soldado' | 'viajero' | 'rielero' | 'padre' | 'africano';
// el segundo archivo (gente2) solo se baja en los videos que lo usan
const EN2: Movimiento[] = ['pelota', 'observa', 'escriba', 'vierte', 'huye'];
const EN7: Movimiento[] = ['heroeV', 'toca', 'sopla', 'cautivo', 'calma'];
const EN8: Movimiento[] = ['charroV', 'charroM', 'charroO', 'charroJ', 'peonF', 'peonM', 'peonP', 'guia']; // gente8 y 9 (hace3.py): personajes de leyenda
const EN9: Movimiento[] = ['sola', 'peina', 'cura', 'presume', 'pizca'];
const EN10: Movimiento[] = ['pirataV', 'pirataA', 'pirataM', 'pirataC', 'tala']; // gente10 y 11 (hace4.py): piratas y defensores
const EN11: Movimiento[] = ['capitan', 'galan', 'dueloA', 'dueloB', 'dispara', 'duerme', 'rivalV'];
const EN12: Movimiento[] = ['catrin', 'catrinP']; // gente12 y 13 (hace4.py): señores elegantes; el niño y el ingeniero
const EN13: Movimiento[] = ['nino', 'cano'];
const EN14: Movimiento[] = ['cueva', 'cuevaO']; // gente14 (hace2.py): gente de hace once mil años, con taparrabo
const EN15: Movimiento[] = ['marimbero']; // gente15 (hace4.py)
const EN16: Movimiento[] = ['soldado', 'viajero', 'rielero', 'enfermo']; // gente16 (hace4.py)
const EN17: Movimiento[] = ['padre', 'africano']; // gente17 (hace4.py)
const EN18: Movimiento[] = ['general']; // gente18 (hace4.py): general de 1866
const EN19: Movimiento[] = ['oficial']; // gente19 (hace4.py): funcionario del rey en 1785
const EN20: Movimiento[] = ['colon']; // gente20 (hace4.py): navegante de 1493
const juego = (m: Movimiento) => (EN20.includes(m) ? 19 : EN19.includes(m) ? 18 : EN18.includes(m) ? 17 : EN12.includes(m) ? 11 : EN17.includes(m) ? 16 : EN16.includes(m) ? 15 : EN15.includes(m) ? 14 : EN14.includes(m) ? 13 : EN13.includes(m) ? 12 : EN10.includes(m) ? 9 : EN11.includes(m) ? 10 : EN8.includes(m) ? 7 : EN9.includes(m) ? 8 : EN7.includes(m) ? 6 : m.startsWith('aguila') ? 4 : m.startsWith('jaguar') || m === 'heroeA' ? 5 : m === 'arrodilla' ? 3 : m === 'princesa' || m === 'interprete' ? 2 : EN2.includes(m) ? 1 : 0); // gente3: cuerpo de mujer; gente4: el guerrero de rodillas; gente5 y 6: guerreros águila y jaguar con macuahuitl (V en guardia, A ataca, M marcha); gente7: el héroe quieto, el tambor y el caracol
type Trozo = [number, number]; // desplazamiento en bytes y cantidad
type Clip = { N: number; nr: number; p: Trozo; n: Trozo; rp: Trozo; rn: Trozo; rc: Trozo; ru: Trozo; ri: Trozo; lod: Trozo[] };
type Datos = { cuerpo: { n: number; uv: Trozo; i: Trozo; lod: Trozo[] }; clips: Record<Movimiento, Clip> };
const juegos: ({ datos: Datos; bin: ArrayBuffer } | null)[] = Array.from({ length: 20 }, () => null);
const pielMat = new THREE.MeshStandardMaterial({ color: '#ad8058', roughness: 0.68, envMapIntensity: 0.5 });
// costuras del algodón acolchado, en rombos; el resto de la ropa cae en el blanco del centro
const acolchado = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 128, 128);
  for (const [w, color] of [[16, '#e6e0d4'], [9, '#c2b8a4'], [4, '#7d7260']] as [number, string][]) {
    g.strokeStyle = color;
    g.lineWidth = w;
    for (const [a, b, d, e] of [[-20, -20, 148, 148], [-20, 148, 148, -20]]) {
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(d, e);
      g.stroke();
    }
  }
  const x = new THREE.CanvasTexture(c);
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.offset.set(0.5, 0);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 8;
  return x;
})();
const ropaMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: acolchado, roughness: 0.78, side: THREE.DoubleSide, envMapIntensity: 0.5 });
const trae = async (j: number) => {
  const f = j ? `gente${j + 1}` : 'gente';
  const [m, b, tex] = await Promise.all([
    fetch(staticFile(`modelos/gente/${f}.json`)).then((r) => r.json()),
    fetch(staticFile(`modelos/gente/${f}.bin`)).then((r) => r.arrayBuffer()),
    new THREE.TextureLoader().loadAsync(staticFile('modelos/gente/piel.jpg')),
  ]);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  pielMat.map = tex;
  juegos[j] = { datos: m, bin: b };
};

/** Malla de un movimiento con solo los vértices que usa su nivel de detalle */
type Malla = { geo: THREE.BufferGeometry; usa: Uint32Array; p: Int16Array; n: Int8Array; total: number; N: number };
const malla = (mov: Movimiento, lod: number, ropa: boolean): Malla => {
  const { datos: d, bin } = juegos[juego(mov)]!;
  const c = d.clips[mov];
  const total = ropa ? c.nr : d.cuerpo.n;
  const [io, il] = lod ? (ropa ? c.lod : d.cuerpo.lod)[lod - 1] : ropa ? c.ri : d.cuerpo.i;
  const idx = new Uint32Array(bin, io, il);
  const nuevo = new Int32Array(total).fill(-1);
  const usa: number[] = [];
  const i2 = Uint32Array.from(idx, (v) => {
    if (nuevo[v] < 0) nuevo[v] = usa.push(v) - 1;
    return nuevo[v];
  });
  const geo = new THREE.BufferGeometry();
  geo.setIndex(new THREE.BufferAttribute(i2, 1));
  for (const k of ['position', 'normal']) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(usa.length * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const saca = (de: ArrayLike<number>, n: number, k: number) => {
    const o = new Float32Array(usa.length * n);
    usa.forEach((v, i) => {
      for (let j = 0; j < n; j++) o[i * n + j] = de[v * n + j] * k;
    });
    return new THREE.BufferAttribute(o, n);
  };
  if (ropa) {
    geo.setAttribute('uv', saca(new Float32Array(bin, c.ru[0], c.ru[1]), 2, 1));
    geo.setAttribute('color', saca(new Uint8Array(bin, c.rc[0], c.rc[1]), 3, 1 / 255));
  } else geo.setAttribute('uv', saca(new Uint16Array(bin, d.cuerpo.uv[0], d.cuerpo.uv[1]), 2, 1 / 65535));
  const [p, n] = ropa ? [c.rp, c.rn] : [c.p, c.n];
  return { geo, usa: Uint32Array.from(usa), p: new Int16Array(bin, p[0], p[1]), n: new Int8Array(bin, n[0], n[1]), total, N: c.N };
};
const posa = (m: Malla, ciclo: number) => {
  const f = (ciclo - Math.floor(ciclo)) * m.N;
  const a = Math.floor(f) % m.N;
  const b = (a + 1) % m.N;
  const w = f - Math.floor(f);
  const [P, Q] = [m.geo.attributes.position, m.geo.attributes.normal];
  const [pa, na] = [P.array as Float32Array, Q.array as Float32Array];
  for (let i = 0, k = 0; i < m.usa.length; i++)
    for (let j = 0; j < 3; j++, k++) {
      const [u, v] = [(a * m.total + m.usa[i]) * 3 + j, (b * m.total + m.usa[i]) * 3 + j];
      pa[k] = (m.p[u] + (m.p[v] - m.p[u]) * w) * 1e-4;
      na[k] = (m.n[u] + (m.n[v] - m.n[u]) * w) / 127;
    }
  P.needsUpdate = Q.needsUpdate = true;
};

export type Persona = { m: THREE.Matrix4; tono?: number };
/** Copias que se mueven al mismo compás. `espejo` cambia la mano (los remeros del otro lado). */
// la clave vuelve a cargar cuando el movimiento cambia a uno que vive en otro archivo
export const Tropa: React.FC<{ mov: Movimiento; ciclo: number; gente: Persona[]; lod?: 0 | 1 | 2; espejo?: boolean; sombra?: boolean }> = (q) => <TropaCarga key={juego(q.mov)} {...q} />;
const TropaCarga: React.FC<{ mov: Movimiento; ciclo: number; gente: Persona[]; lod?: 0 | 1 | 2; espejo?: boolean; sombra?: boolean }> = (q) => {
  const ok = useCarga(() => !!juegos[juego(q.mov)], () => trae(juego(q.mov)));
  return ok && q.gente.length ? <TropaLista {...q} /> : null;
};
const S = new THREE.Matrix4().makeScale(-1, 1, 1);
// el Sombrerón no enseña la cara y el que guía la carreta es puro hueso
const tonoFijo = (m: Movimiento) => (m.startsWith('charro') ? '#060505' : m === 'guia' ? '#e0d2ae' : m === 'nino' ? '#7a5036' : m === 'africano' ? '#6a4632' : null);
const TONOS_EU = ['#e6b48c', '#d9a37a', '#cf9468', '#efc29c'];
// tono 4 a 7: piel clara para cualquier personaje, con la ropa en otro color
const ROPAS = ['#ffffff', '#c9d2e2', '#e6d3b0', '#bfcab8'];
const TONOS = ['#ad8058', '#9d7049', '#b98c66', '#916643'];
const TropaLista: React.FC<{ mov: Movimiento; ciclo: number; gente: Persona[]; lod?: 0 | 1 | 2; espejo?: boolean; sombra?: boolean }> = ({ mov, ciclo, gente, lod = 0, espejo, sombra = lod < 2 }) => {
  const n = gente.length;
  const [mallas, inst] = useMemo(() => {
    const ms = [malla(mov, lod, false), malla(mov, lod, true)];
    return [ms, ms.map((m, i) => new THREE.InstancedMesh(m.geo, i ? ropaMat : pielMat, n))];
  }, [mov, lod, n]);
  mallas.forEach((m) => posa(m, ciclo));
  const c = new THREE.Color();
  const base = new THREE.Color(TONOS[0]);
  gente.forEach(({ m, tono = 0 }, i) => {
    const M = espejo ? S.clone().multiply(m).multiply(S) : m;
    inst.forEach((o) => o.setMatrixAt(i, M));
    c.set((tono > 3 ? null : tonoFijo(mov)) ?? (tono > 3 || (juego(mov) > 8 && juego(mov) < 12) || juego(mov) >= 17 ? TONOS_EU : TONOS)[tono % 4]);
    if (gente.some((q) => (q.tono ?? 0) > 3)) inst[1].setColorAt(i, new THREE.Color(ROPAS[tono > 3 ? tono % 4 : 0]));
    inst[0].setColorAt(i, c.setRGB(c.r / base.r, c.g / base.g, c.b / base.b));
  });
  for (const o of inst) {
    o.instanceMatrix.needsUpdate = true;
    if (o.instanceColor) o.instanceColor.needsUpdate = true;
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = sombra;
  }
  return (
    <group scale={[espejo ? -1 : 1, 1, 1]}>
      {inst.map((o, i) => (
        <primitive key={`${mov}${lod}${n}${i}`} object={o} />
      ))}
    </group>
  );
};

const donde = (p: [number, number, number], giro: number, escala = 1, cae = 0) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(cae, giro, 0, 'YXZ')), new THREE.Vector3().setScalar(escala));
/** `cae` inclina el cuerpo hacia delante desde los pies. Varias personas con el mismo movimiento, cada una con su desfase (pocas y cercanas: cada desfase es una malla aparte) */
export const Gente: React.FC<{ mov: Movimiento; ciclo: number; lod?: 0 | 1 | 2; compases?: number; quienes: { p: [number, number, number]; giro: number; fase?: number; escala?: number; cae?: number }[] }> = ({ mov, ciclo, lod = 1, compases = 4, quienes }) => (
  <>
    {Array.from({ length: compases }, (_, k) => (
      <Tropa key={k} mov={mov} lod={lod} ciclo={ciclo + k / compases} gente={quienes.filter((q, i) => Math.floor((q.fase ?? rnd(i * 7.3 + 1)) * compases) % compases === k).map((q, i) => ({ m: donde(q.p, q.giro, q.escala ?? 0.96 + rnd(i * 3 + k) * 0.08, q.cae), tono: Math.floor(rnd(i * 5 + k * 2) * 4) }))} />
    ))}
  </>
);
/** Cuándo suelta la cuerda y desde dónde sale la flecha dentro del ciclo de `flecha` (mano a 1.45 m, blanco hacia +z) */
export const SUELTA = 0.55;
