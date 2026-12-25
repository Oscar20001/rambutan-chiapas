import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rnd } from './Naturaleza';
import { Objeto } from './Paisaje';
import type { Sitio } from './Lugares';

// Cómo nace un cráter y qué tan grande es: el corte del subsuelo donde el magma toca el agua,
// los siete cráteres que se encienden uno por uno y las medidas de El Elegante.
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const suave = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };

const lienzo = (w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pinta(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const magma = lienzo(512, 512, (g) => {
  g.fillStyle = '#ff6a10';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2200; i++) {
    const r = 3 + rnd(i * 3) * 20;
    g.fillStyle = `rgba(${['255,214,90', '255,150,30', '190,40,6', '110,16,4', '255,240,170'][i % 5]},${0.08 + rnd(i * 5) * 0.25})`;
    g.beginPath();
    g.ellipse(rnd(i * 7) * 512, rnd(i * 11) * 512, r * 0.7, r * 1.5, rnd(i * 13) - 0.5, 0, 7);
    g.fill();
  }
});
if (magma) magma.wrapS = magma.wrapT = THREE.RepeatWrapping;
const brillo = lienzo(256, 256, (g) => {
  const d = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 256, 256);
});

// roca y tierra de verdad (la textura «piedra» es de bloques labrados y aquí parecía un muro)
const tierra = lienzo(1024, 1024, (g) => {
  g.fillStyle = '#9d9d9d';
  g.fillRect(0, 0, 1024, 1024);
  const repite = (x: number, y: number, r: number, f: (a: number, b: number) => void) => {
    for (const a of [-1024, 0, 1024]) for (const b of [-1024, 0, 1024]) if (x + a > -r && x + a < 1024 + r && y + b > -r && y + b < 1024 + r) f(x + a, y + b);
  };
  for (let i = 0; i < 90; i++) {
    const y = rnd(i * 3) * 1024;
    g.fillStyle = `rgba(${i % 2 ? '60,60,60' : '225,225,225'},${0.05 + rnd(i * 5) * 0.12})`;
    const h = 4 + rnd(i * 7) * 34;
    for (const b of [-1024, 0, 1024]) {
      g.beginPath();
      g.moveTo(0, y + b);
      for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + b + 9 * Math.sin((x / 1024) * Math.PI * 2 * (1 + (i % 3)) + i));
      for (let x = 1024; x >= 0; x -= 32) g.lineTo(x, y + b + h + 9 * Math.sin((x / 1024) * Math.PI * 2 * (1 + (i % 3)) + i + 0.5));
      g.fill();
    }
  }
  for (let i = 0; i < 9000; i++) {
    const r = 1 + rnd(i * 3) ** 4 * 17;
    const v = 70 + Math.floor(rnd(i * 5) * 150);
    repite(rnd(i * 7) * 1024, rnd(i * 11) * 1024, 40, (x, y) => {
      if (r > 5) {
        g.fillStyle = 'rgba(25,25,25,0.4)';
        g.beginPath();
        g.ellipse(x + r * 0.18, y + r * 0.25, r * 1.25, r * 0.85, rnd(i) * 3, 0, 7);
        g.fill();
      }
      g.fillStyle = `rgba(${v},${v},${v},${r > 5 ? 0.85 : 0.5})`;
      g.beginPath();
      g.ellipse(x, y, r * 1.2, r * 0.8, rnd(i) * 3, 0, 7);
      g.fill();
    });
  }
  g.strokeStyle = 'rgba(30,30,30,0.4)';
  for (let i = 0; i < 46; i++) {
    let x = rnd(i * 13) * 1024;
    let y = rnd(i * 17) * 1024;
    g.lineWidth = 1 + rnd(i) * 2;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { x += (rnd(i * 19 + k) - 0.5) * 60; y += 8 + rnd(i * 23 + k) * 26; g.lineTo(x, y); }
    g.stroke();
  }
});
if (tierra) tierra.wrapS = tierra.wrapT = THREE.RepeatWrapping;
const conTierra = (rep: number) => {
  if (!tierra) return null;
  const p = tierra.clone();
  p.needsUpdate = true;
  p.repeat.set(rep, rep);
  return p;
};

// ---------- el corte ----------
const ESC_CORTE = 0.3;
const CONTACTO = 0.56; // parte de la frase en que el magma toca el agua
const W = 3.1;
const FONDO = -8;
const onda = (x: number, k: number) => 0.09 * Math.sin(x * 1.7 + k * 2.1) + 0.05 * Math.sin(x * 4.3 + k);
// medio ancho del cráter y de su conducto a cada profundidad
const medio = (y: number) => (y > -1.9 ? 0.55 + (1.35 - 0.55) * suave((y + 1.9) / 1.9) : y > -2.5 ? 0.24 + 0.31 * suave((y + 2.5) / 0.6) : 0.24);
const CAPAS: { de: number; a: number; color: string }[] = [
  { de: 0, a: -0.9, color: '#c79a66' },
  { de: -0.9, a: -2.3, color: '#9a6242' },
  { de: -2.3, a: -3.9, color: '#8d8a80' },
];
const AGUA = [-3.9, -5.1];
const forma = (p: [number, number][]) => new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a, b)));
const franja = (y0: number, y1: number, k: number, lado: -1 | 0 | 1) => {
  // lado 0: tapón del centro; ±1: la roca a cada lado del cráter
  const n = 14;
  const p: [number, number][] = [];
  const arriba = (x: number) => (y0 === 0 ? 0.03 * Math.sin(x * 3) : y0 + onda(x, k));
  const abajo = (x: number) => y1 + onda(x, k + 1);
  if (lado === 0) {
    for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; p.push([medio(y), y]); }
    for (let i = n; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / n; p.push([-medio(y), y]); }
    return forma(p);
  }
  for (let i = 0; i <= n; i++) { const x = lado * (W + (medio(y0) - W) * (i / n)); p.push([x, arriba(x)]); }
  for (let i = 1; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; p.push([lado * medio(y), y]); }
  for (let i = 0; i <= n; i++) { const x = lado * (medio(y1) + (W - medio(y1)) * (i / n)); p.push([x, abajo(x)]); }
  return forma(p);
};
const entera = (y0: number, y1: number, k: number) => {
  const p: [number, number][] = [];
  for (let i = 0; i <= 30; i++) { const x = -W + (2 * W * i) / 30; p.push([x, y0 + onda(x, k)]); }
  for (let i = 30; i >= 0; i--) { const x = -W + (2 * W * i) / 30; p.push([x, y1 === FONDO ? FONDO : y1 + onda(x, k + 1)]); }
  return forma(p);
};
const saca = (s: THREE.Shape, d: number) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -d);
const letrero = (texto: string, color: string) => lienzo(768, 220, (g) => {
  g.font = "700 170px 'Bebas Neue', 'Arial Narrow', Arial, sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 26;
  g.strokeStyle = 'rgba(20,12,8,0.9)';
  g.strokeText(texto, 384, 116);
  g.fillStyle = color;
  g.fillText(texto, 384, 116);
});

const baseCorte = (s: Sitio) => s.punto(0.5, 0.5).add(V(0, 9, 0));
export const Corte: React.FC<{ s: Sitio; t: number; x: number; lugar: string; nube: THREE.Texture | null }> = ({ s, t, x, lugar, nube }) => {
  const b = useMemo(() => baseCorte(s), [s]);
  const { capas, tapones, agua, basalto, dique, mAgua, mBasalto, mMagma, mRoca, letAgua, letMagma } = useMemo(() => {
    const roca = (color: string, rep = 0.22) => {
      const map = conTierra(rep);
      return new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(1.8), roughness: 1, envMapIntensity: 0.25, map, bumpMap: map, bumpScale: 2.5 });
    };
    const suelo = lugar === 'luminarias' ? '#8c8a4c' : CAPAS[0].color;
    const mats = CAPAS.map((c, i) => roca(i ? c.color : suelo));
    const puntos: [number, number][] = [];
    for (let i = 0; i <= 26; i++) { const q = i / 26; puntos.push([0.95 - 0.68 * q ** 0.6 + 0.09 * Math.sin(q * 17), q * 3.35]); }
    for (let i = 26; i >= 0; i--) { const q = i / 26; puntos.push([-(0.95 - 0.68 * q ** 0.6) + 0.09 * Math.sin(q * 13 + 1), q * 3.35]); }
    return {
      capas: CAPAS.flatMap((c, i) => ([-1, 1] as const).map((l) => ({ g: saca(franja(c.de, c.a, i, l), 2.6), m: mats[i] }))),
      tapones: CAPAS.map((c, i) => ({ g: saca(franja(c.de, c.a, i, 0), 2.6), m: mats[i] })),
      agua: saca(entera(AGUA[0], AGUA[1], 3), 2.55),
      basalto: saca(entera(AGUA[1], FONDO, 4), 2.6),
      dique: saca(forma(puntos), 0.5),
      mAgua: new THREE.MeshStandardMaterial({ color: '#2f8fd0', roughness: 0.25, emissive: '#0c4a78', emissiveIntensity: 0.55, map: conTierra(0.3) }),
      mBasalto: roca('#4a4038'),
      mMagma: new THREE.MeshBasicMaterial({ map: magma, toneMapped: false }),
      mRoca: roca('#7a6a5c', 1),
      letAgua: letrero('AGUA', '#8fd8ff'),
      letMagma: letrero('MAGMA', '#ffc04d'),
    };
  }, [lugar]);
  if (magma) { magma.repeat.set(0.45, 0.35); magma.offset.set(0.02 * Math.sin(t), -t * 0.09); }
  const tau = (x - CONTACTO) * 6; // segundos desde que se tocan
  const sube = suave(x / CONTACTO);
  const estalla = tau > 0.35;
  const te = tau - 0.35;
  const piedras = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < 110; i++) {
      const de = rnd(i * 3) * 0.35;
      const q = te - de;
      const a = (rnd(i * 5) - 0.5) * 3.4;
      const v = 6.5 + rnd(i * 7) * 7.5;
      const y = -1.2 + v * q - 4.6 * q * q;
      const e = q > 0 && y > -9 ? 0.05 + rnd(i * 11) ** 2 * 0.2 : 0;
      o.position.set(a * Math.max(0, q) * 0.95 + (rnd(i * 13) - 0.5) * 0.6, y, -1.1 + (rnd(i * 17) - 0.35) * 2.6 * Math.max(0, q));
      o.rotation.set(q * 5 * rnd(i), q * 4, i);
      o.scale.setScalar(e);
      o.updateMatrix();
      piedras.current!.setMatrixAt(i, o.matrix);
    }
    piedras.current!.instanceMatrix.needsUpdate = true;
  });
  const hierve = suave((x - CONTACTO + 0.1) / 0.12);
  return (
    <group position={b} scale={ESC_CORTE}>
      {capas.map(({ g, m }, i) => <mesh key={i} geometry={g} material={m} castShadow receiveShadow />)}
      {!estalla && tapones.map(({ g, m }, i) => <mesh key={i} geometry={g} material={m} position={[0, tau > 0 ? 0.05 * Math.sin(t * 60) * (tau / 0.35) + 0.12 * (tau / 0.35) : 0, 0]} castShadow receiveShadow />)}
      {/* pared del fondo del cráter, encendida por el conducto */}
      <mesh position={[0, -2, -2.62]}><planeGeometry args={[2 * W, 4]} /><primitive object={mRoca} attach="material" /></mesh>
      <mesh geometry={agua} material={mAgua} receiveShadow />
      <mesh geometry={basalto} material={mBasalto} receiveShadow />
      <mesh geometry={dique} material={mMagma} position={[0, FONDO + 0.02, 0.12]} scale={[0.85 + 0.3 * sube, 0.14 + 0.98 * sube, 1]} />
      {estalla && <mesh position={[0, -3.2, -0.6]}><planeGeometry args={[0.44, 2.7]} /><primitive object={mMagma} attach="material" /></mesh>}
      <pointLight position={[0, FONDO + 0.6 + 3.2 * sube, 1.4]} color="#ff7a20" intensity={9 + 3 * Math.sin(t * 7)} distance={4.2 * ESC_CORTE * 4} decay={1.5} />
      {tau > 0 && <pointLight position={[0, -2.5, 1.6]} color="#ffb060" intensity={60 * Math.exp(-te * te * 3)} distance={6} decay={1.2} />}
      {brillo && <sprite position={[0, AGUA[1] + 0.35, 0.5]} scale={[2.6 * hierve, 2.6 * hierve, 1]}><spriteMaterial map={brillo} color="#ff9a3c" blending={THREE.AdditiveBlending} transparent opacity={0.8} depthWrite={false} toneMapped={false} fog={false} /></sprite>}
      {/* burbujas de vapor donde el agua empieza a hervir */}
      {hierve > 0 && brillo && Array.from({ length: 26 }, (_, i) => {
        const f = (t * (0.7 + rnd(i) * 0.6) + rnd(i * 3)) % 1;
        return (
          <sprite key={i} position={[(rnd(i * 5) - 0.5) * 2.4, AGUA[1] + 0.2 + f * 1.05, 0.12]} scale={0.2 * hierve * (0.4 + f)}>
            <spriteMaterial map={brillo} color="#e8f6ff" transparent opacity={0.85 * (1 - f)} depthWrite={false} />
          </sprite>
        );
      })}
      {estalla && nube && Array.from({ length: 64 }, (_, i) => {
        const q = te - (i / 64) * 1.7;
        if (q <= 0) return null;
        const alto = -1.6 + 6.2 * (1 - Math.exp(-q * 1.5)) + q * 0.9;
        const abre = 0.35 + Math.max(0, alto) * 0.42;
        const c = Math.min(1, q * 1.4);
        return (
          <sprite key={i} position={[(rnd(i * 3) - 0.5) * 2 * abre, alto + (rnd(i * 7) - 0.5) * 1.2, -1.2 + (rnd(i * 5) - 0.5) * abre + i * 0.004]} scale={[(1.1 + 2.4 * c) * (0.8 + rnd(i) * 0.5), (0.9 + 2.0 * c) * (0.8 + rnd(i) * 0.5), 1]}>
            <spriteMaterial map={nube} rotation={rnd(i * 9) * 6 + q * 0.25} color={new THREE.Color('#ff9a50').lerp(new THREE.Color(i % 3 ? '#e9e4de' : '#a99a8e'), Math.min(1, q * 2.6))} transparent opacity={Math.min(1, q * 6) * 0.9} depthWrite={false} />
          </sprite>
        );
      })}
      <instancedMesh ref={piedras} args={[undefined, undefined, 110]} material={mRoca} frustumCulled={false} castShadow><dodecahedronGeometry args={[1, 0]} /></instancedMesh>
      {lugar === 'pinacate' && ([[-2.4, -1.2, 1.7], [2.35, -1.9, 1.35], [1.95, -0.5, 0.8]] as const).map(([a, c, e], i) => <Objeto key={i} k="volcanes/saguaro" largo={e} position={[a, e * 0.47, c]} rot={[0, i * 2.1, 0]} />)}
      {letAgua && <sprite position={[-2.05, -4.5, 0.4]} scale={[1.75, 0.5, 1]}><spriteMaterial map={letAgua} transparent depthWrite={false} toneMapped={false} fog={false} /></sprite>}
      {letMagma && <sprite position={[1.95, -7.1, 0.4]} scale={[1.95, 0.56, 1]}><spriteMaterial map={letMagma} transparent depthWrite={false} toneMapped={false} fog={false} /></sprite>}
    </group>
  );
};

// ---------- los siete cráteres de Valle de Santiago, en su lugar real (u, v, radio) ----------
const SIETE: [number, number, number][] = [[0.2, 0.14, 0.05], [0.23, 0.275, 0.062], [0.16, 0.645, 0.06], [0.405, 0.64, 0.045], [0.475, 0.735, 0.042], [0.51, 0.92, 0.075], [0.61, 0.635, 0.032]];
const cifras = Array.from({ length: 7 }, (_, i) => lienzo(256, 256, (g) => {
  g.fillStyle = '#ffd84d';
  g.strokeStyle = '#3a1c10';
  g.lineWidth = 16;
  g.beginPath();
  g.arc(128, 128, 110, 0, 7);
  g.fill();
  g.stroke();
  g.fillStyle = '#3a1c10';
  g.font = "700 170px 'Bebas Neue', 'Arial Narrow', Arial, sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(i + 1), 128, 138);
}));
export const Siete: React.FC<{ s: Sitio; t: number; x: number; fin: number }> = ({ s, t, x, fin }) => {
  const anillos = useMemo(() => SIETE.map(([u, v, r]) => {
    const p = Array.from({ length: 48 }, (_, i) => {
      const a = (i / 48) * Math.PI * 2;
      const q = s.punto(u + Math.cos(a) * r, v + Math.sin(a) * r);
      return q.setY(q.y + 0.09);
    });
    return { g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 120, 0.055, 8, true), c: s.punto(u, v).setY(Math.max(...p.map((q) => q.y))) };
  }), [s]);
  return (
    <group>
      {anillos.map(({ g, c }, i) => {
        const e = (x - (fin * i) / 7) / 0.07;
        if (e <= 0) return null;
        const salta = Math.min(1, e);
        const k = salta < 1 ? 1.25 * Math.sin(salta * Math.PI * 0.62) : 1 + 0.17 * Math.exp(-(e - 1) * 0.8) * Math.cos((e - 1) * 1.6);
        return (
          <group key={i}>
            <mesh geometry={g}><meshBasicMaterial color={new THREE.Color('#ffc233').multiplyScalar(1.1 + 0.9 * Math.exp(-e * 0.5))} toneMapped={false} fog={false} /></mesh>
            {brillo && <sprite position={c} scale={2.2 * Math.exp(-e * 0.35) + 0.001}><spriteMaterial map={brillo} color="#ffcf6a" blending={THREE.AdditiveBlending} transparent depthWrite={false} toneMapped={false} fog={false} /></sprite>}
            <sprite position={[c.x, c.y + 0.95 + 0.05 * Math.sin(t * 2 + i), c.z]} scale={1.05 * k} renderOrder={5}><spriteMaterial map={cifras[i]} transparent depthTest={false} toneMapped={false} fog={false} /></sprite>
          </group>
        );
      })}
    </group>
  );
};

// ---------- las medidas de El Elegante: de orilla a orilla y del borde al fondo ----------
const ELEGANTE: [number, number, number] = [0.4895, 0.53, 0.075];
export const Medida: React.FC<{ s: Sitio; x: number; cual: 'ancho' | 'hondo' }> = ({ s, x, cual }) => {
  const { a, b } = useMemo(() => {
    const [u, v, r] = ELEGANTE;
    const i = s.punto(u - r, v);
    const d = s.punto(u + r, v);
    const y = Math.max(i.y, d.y) + 0.12;
    const f = s.punto(u, v);
    return cual === 'ancho' ? { a: i.setY(y), b: d.setY(y) } : { a: V(f.x, y, f.z), b: V(f.x, f.y + 0.02, f.z) };
  }, [s, cual]);
  const e = suave((x - 0.12) / 0.4);
  const fin = a.clone().lerp(b, Math.max(0.001, e));
  const largo = a.distanceTo(fin);
  const giro = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  const oro = '#ffd23f';
  return (
    <group>
      {cual === 'hondo' && (() => {
        const [u, v, r] = ELEGANTE;
        const i = s.punto(u - r, v).setY(a.y);
        const d = s.punto(u + r, v).setY(a.y);
        return <mesh position={i.clone().lerp(d, 0.5)} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, i.distanceTo(d), 8]} /><meshBasicMaterial color="#fff3c4" toneMapped={false} fog={false} transparent opacity={0.75} /></mesh>;
      })()}
      <mesh position={a.clone().lerp(fin, 0.5)} quaternion={giro}><cylinderGeometry args={[0.03, 0.03, largo, 12]} /><meshBasicMaterial color={oro} toneMapped={false} fog={false} /></mesh>
      {[{ p: a, q: new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), a.clone().sub(b).normalize()) }, { p: fin, q: giro }].map(({ p, q }, i) => (
        <mesh key={i} position={p} quaternion={q}><coneGeometry args={[0.1, 0.24, 20]} /><meshBasicMaterial color={oro} toneMapped={false} fog={false} /></mesh>
      ))}
    </group>
  );
};

export const CAMARA_CIENCIA = ['corte', 'siete', 'siete_ya', 'ancho', 'hondo'];
export const camaraCiencia = (capa: string, s: Sitio, x: number, giro = 1) => {
  if (capa === 'siete' || capa === 'siete_ya') {
    const m = s.punto(0.4, 0.56);
    return { pos: m.clone().add(V(giro * (2.2 - 3.4 * x), 29 - 2.5 * x, 15)), mira: m };
  }
  if (capa === 'ancho' || capa === 'hondo') {
    const m = s.punto(ELEGANTE[0], ELEGANTE[1]);
    return capa === 'ancho' ? { pos: m.clone().add(V(giro * (1.2 - 2 * x), 7.6 - 0.8 * x, 7.6)), mira: m.setY(m.y + 0.5) } : { pos: m.clone().add(V(giro * (1.6 - 2.4 * x), 3.9 - 0.5 * x, 5.4)), mira: m.setY(m.y + 0.6) };
  }
  const b = baseCorte(s);
  const de = (a: number, c: number, d: number) => V(a, c, d).multiplyScalar(ESC_CORTE).add(b);
  const e = suave((x - 0.15) / (CONTACTO + 0.1));
  const te = (x - CONTACTO) * 6 - 0.35;
  const temblor = te > 0 ? 0.16 * Math.exp(-te * 2.2) : 0;
  return {
    pos: de(giro * (3.2 - 4.4 * x) + temblor * Math.sin(x * 900), -3.6 + 3.4 * e + temblor * Math.cos(x * 1100), 12.5 + 6 * e),
    mira: de(0, -5.2 + 3.6 * e, 0),
  };
};
