import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Abeja, Panicula, rnd } from './Naturaleza';
import { hojaGeo, hojaMat } from './Racimo';

// Las flores del rambután y sus abejas nativas sin aguijón (Scaptotrigona mexicana: chica y oscura).
// Todo va en las coordenadas del grupo del árbol (el árbol está en [4.5, 0, 0.5]).

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const ramaMat = new THREE.MeshStandardMaterial({ color: '#6b4f36', roughness: 0.9 });
const tablaMat = new THREE.MeshStandardMaterial({ color: '#a9753f', roughness: 0.85 });
const tablaOscuraMat = new THREE.MeshStandardMaterial({ color: '#7a4f2a', roughness: 0.9 });
const ceraMat = new THREE.MeshStandardMaterial({ color: '#5a3a1c', roughness: 0.6 });

// la rama florida: tres panículas que salen de una ramita con hojas
const BROTES: { p: [number, number, number]; r: [number, number, number]; e: number }[] = [
  { p: [4.95, 2.02, 2.95], r: [0.1, 0.4, -0.08], e: 0.34 },
  { p: [4.55, 1.96, 2.8], r: [0.05, 2.1, 0.28], e: 0.28 },
  { p: [5.32, 1.94, 2.78], r: [0.05, 4.0, -0.34], e: 0.27 },
];

const RamaFlorida: React.FC<{ t: number; florecer: number }> = ({ t, florecer }) => {
  const ramas = useMemo(() => {
    const tubo = (pts: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, r, 6, false);
    const nudo = V(4.9, 1.86, 2.6);
    return [tubo([V(4.6, 2.3, 1.2), V(4.8, 1.98, 1.9), nudo], 0.022), ...BROTES.map((b) => tubo([nudo, V((nudo.x + b.p[0]) / 2, 1.85, (nudo.z + b.p[2]) / 2), V(...b.p)], 0.011))];
  }, []);
  return (
    <group rotation={[0, 0, Math.sin(t * 0.9) * 0.004]}>
      {ramas.map((g, i) => (
        <mesh key={i} geometry={g} material={ramaMat} castShadow />
      ))}
      {BROTES.map((b, i) => (
        <Panicula key={i} t={t} florecer={florecer} position={b.p} rotation={b.r} escala={b.e} />
      ))}
      {Array.from({ length: 16 }, (_, i) => {
        const a = i * 2.4;
        const b = BROTES[i % 3].p;
        return (
          <mesh key={i} geometry={hojaGeo} material={hojaMat} castShadow
            position={[b[0] + Math.cos(a) * 0.03, b[1] - 0.08 - rnd(i) * 0.08, b[2] + Math.sin(a) * 0.03 - 0.03]}
            rotation={[Math.sin(a) * 1.35, a * 0.3, -Math.cos(a) * 1.35]} scale={0.15 + rnd(i * 3) * 0.09} />
        );
      })}
    </group>
  );
};

// cada abeja ronda una flor: llega, se queda un rato casi quieta y se va a otra
const RondaFlores: React.FC<{ t: number; n: number }> = ({ t, n }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const sitio = (paso: number) => {
        const b = BROTES[(i + paso) % 3];
        const a = (i * 2.1 + paso * 2.4) % 6.28;
        const y = 0.15 + rnd(i * 7 + paso) * 0.38;
        return V(b.p[0] + Math.cos(a) * 0.14, b.p[1] + y, b.p[2] + Math.abs(Math.sin(a)) * 0.14 + 0.04);
      };
      const T = t * 0.42 + i * 0.37 + 5;
      const paso = Math.floor(T);
      const f = T - paso;
      const u = f < 0.55 ? 0 : (f - 0.55) / 0.45; // más de la mitad del tiempo en la flor
      const s = u * u * (3 - 2 * u);
      const p = sitio(paso).lerp(sitio(paso + 1), s);
      const lejos = Math.sin(u * Math.PI);
      p.add(V(Math.sin(t * 5 + i) * 0.012, lejos * 0.12 + Math.sin(t * 7 + i * 2) * 0.01, lejos * 0.16));
      const b = BROTES[(i + paso + (u > 0.5 ? 1 : 0)) % 3];
      const mira = u > 0.05 && u < 0.95 ? sitio(paso + 1) : V(b.p[0], p.y, b.p[2]);
      return <Abeja key={i} position={p} mira={mira} t={t + i * 0.13} escala={0.15} oscura />;
    })}
  </>
);

// colmena de madera sobre un banquito, con su entrada de cera en forma de tubito
const Colmena: React.FC<{ t: number; position: [number, number, number]; giro: number; abejas?: number }> = ({ t, position, giro, abejas = 7 }) => (
  <group position={position} rotation={[0, giro, 0]}>
    {[[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.14], [0.2, 0.14]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.4, z]} material={tablaOscuraMat} castShadow>
        <boxGeometry args={[0.05, 0.8, 0.05]} />
      </mesh>
    ))}
    <mesh position={[0, 0.82, 0]} material={tablaOscuraMat} castShadow receiveShadow>
      <boxGeometry args={[0.6, 0.04, 0.44]} />
    </mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.92 + i * 0.155, 0]} material={tablaMat} castShadow receiveShadow>
        <boxGeometry args={[0.44 - (i % 2) * 0.006, 0.15, 0.32]} />
      </mesh>
    ))}
    <mesh position={[0, 1.33, 0.01]} rotation={[0.08, 0, 0]} material={tablaOscuraMat} castShadow>
      <boxGeometry args={[0.56, 0.035, 0.46]} />
    </mesh>
    <mesh position={[0, 0.94, 0.2]} rotation={[1.25, 0, 0]} material={ceraMat}>
      <cylinderGeometry args={[0.03, 0.018, 0.1, 14, 1, true]} />
    </mesh>
    {Array.from({ length: abejas }, (_, i) => {
      const f = (t * 0.3 + i / abejas) % 1; // salen y entran en fila
      const ida = i % 2 === 0 ? f : 1 - f;
      const d = ida * 1.3;
      const lado = Math.sin(i * 2.7) * 0.75;
      const en = (x: number) => V(lado * x * x + Math.sin(t * 4 + i) * 0.02 * x, 0.97 + x * 0.42 + Math.sin(t * 5 + i * 2) * 0.025 * x, 0.26 + x);
      return <Abeja key={i} position={en(d)} mira={en(d + (i % 2 === 0 ? 0.1 : -0.1))} t={t + i * 0.17} escala={0.17} oscura />;
    })}
  </group>
);

export const Floracion: React.FC<{ t: number; florecer: number }> = ({ t, florecer }) => (
  <>
    <RamaFlorida t={t} florecer={florecer} />
    <RondaFlores t={t} n={9} />
    {/* una abeja en primer plano, para verla bien */}
    <Abeja t={t} oscura escala={0.3} position={V(5.02 + Math.sin(t * 0.9) * 0.07, 2.27 + Math.sin(t * 1.7) * 0.03, 3.5)} mira={V(4.2 + Math.sin(t * 0.9) * 0.1, 2.33, 3.2)} />
  </>
);

export const Colmenas: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Colmena t={t} position={[5.5, 0, 3.0]} giro={0.25} />
    <Colmena t={t + 1.7} position={[4.45, 0, 2.0]} giro={0.15} abejas={5} />
  </>
);

// bolsita de tela de gasa que tapa una panícula: se ve la flor adentro, y ningún insecto entra
const bolsaGeo = new THREE.LatheGeometry(
  [[0.012, -0.02], [0.03, 0.0], [0.09, 0.07], [0.15, 0.2], [0.16, 0.34], [0.13, 0.48], [0.06, 0.57], [0.0, 0.59]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
const gasaTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6a6a6a';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 64; i += 8) {
    g.fillRect(i, 0, 3, 64);
    g.fillRect(0, i, 64, 3);
  }
  const x = new THREE.CanvasTexture(c);
  x.wrapS = x.wrapT = THREE.RepeatWrapping;
  x.repeat.set(9, 7);
  return x;
})();
const bolsaMat = new THREE.MeshStandardMaterial({ color: '#fffdf4', alphaMap: gasaTex, transparent: true, opacity: 0.72, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false });
const cordelMat = new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.8 });

// el experimento: de un lado las flores tapadas (las abejas llegan y no pueden entrar), del otro las flores libres
export const Experimento: React.FC<{ t: number; va: number }> = ({ t, va }) => {
  const baja = Math.min(1, va / 0.3);
  const cae = (1 - baja) * (1 - baja) * 0.9;
  return (
    <>
      <group position={[-5.42, 0, -2.9]}>
        <RamaFlorida t={t} florecer={1} />
        {BROTES.map((b, i) => (
          <group key={i} position={[b.p[0], b.p[1] + cae, b.p[2]]} rotation={[0, 0, b.r[2] * 0.6]} scale={(b.e / 0.34) * 1.05}>
            <mesh geometry={bolsaGeo} material={bolsaMat} />
            <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={cordelMat}>
              <torusGeometry args={[0.032, 0.009, 8, 20]} />
            </mesh>
          </group>
        ))}
        {[0, 1].map((i) => {
          const a = t * 0.9 + i * 3.1;
          const p = V(4.95 + Math.cos(a) * 0.42, 2.3 + Math.sin(t * 2.3 + i) * 0.07, 3.0 + Math.abs(Math.sin(a)) * 0.35);
          return <Abeja key={i} position={p} mira={V(4.95, 2.3, 2.95)} t={t + i} escala={0.15} oscura />;
        })}
      </group>
      <group position={[-4.42, 0, -2.9]}>
        <RamaFlorida t={t + 1.3} florecer={1} />
        <RondaFlores t={t} n={8} />
      </group>
    </>
  );
};
