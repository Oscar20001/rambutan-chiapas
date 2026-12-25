import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rnd } from './Naturaleza';
import { Caballo } from './Caballos';
import { florGeo, florMat } from './EscenasMexico';
import { suelto } from './EscenasVolcanes';
import { Gente } from './Gente';
import type { Sitio } from './Lugares';

// Escenas con gente de "Volcanes de México": la princesa Iztaccíhuatl y su guerrero, y la intérprete entre dos pueblos.
export const ESC = 0.1; // unidades por metro
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const suave = (x: number) => { const q = Math.min(1, Math.max(0, x)); return q * q * (3 - 2 * q); };
// lugar de cada escena: u, v y hacia dónde mira (la montaña queda atrás)
const DONDE: Record<string, [number, number, number]> = { izta: [0.07, 0.35, -Math.PI / 2], malinche: [0.31, 0.72, -0.75] };
const base = (s: Sitio, k: string) => {
  const [u, v, g] = DONDE[k];
  const p = s.punto(u, v);
  for (let a = 0; a < 12; a++) for (const r of [0.15, 0.3]) p.y = Math.max(p.y, s.altura(p.x + Math.cos(a / 1.91) * r, p.z + Math.sin(a / 1.91) * r));
  return { p, g };
};

/** suelo de cerca: plano donde está la gente y pegado al relieve en la orilla */
const Suelo: React.FC<{ s: Sitio; k: string; claro: string; oscuro: string }> = ({ s, k, claro, oscuro }) => {
  const [geo, mat] = useMemo(() => {
    const { p, g } = base(s, k);
    const o = new THREE.CircleGeometry(26, 120, 0, 6.2832).rotateX(-Math.PI / 2);
    const r = new THREE.RingGeometry(0.01, 26, 140, 90).rotateX(-Math.PI / 2);
    o.dispose();
    const a = r.attributes.position;
    const [c, q] = [Math.cos(g), Math.sin(g)];
    for (let i = 0; i < a.count; i++) {
      const [x, z] = [a.getX(i), a.getZ(i)];
      const d = Math.hypot(x, z);
      const h = (s.altura(p.x + (x * c + z * q) * ESC, p.z + (-x * q + z * c) * ESC) - p.y) / ESC;
      const w = suave((d - 4.5) / 9);
      const bache = 0.05 * Math.sin(x * 1.3 + 1) * Math.cos(z * 1.1) + 0.02 * Math.sin(x * 4.1 + z * 3.3);
      a.setY(i, (h + 0.18 - 0.6 * suave((d - 20) / 6)) * w + bache * suave((d - 1.2) / 2));
    }
    r.computeVertexNormals();
    return [r, suelto(oscuro, claro, `leyenda-${k}`)];
  }, [s, k, claro, oscuro]);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};

const Flores: React.FC<{ n: number; donde: (i: number) => [number, number, number, number]; color?: string }> = ({ n, donde, color }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(() => {
    if (!color) return florMat;
    const m = florMat.clone();
    m.vertexColors = false;
    m.color.set(color);
    return m;
  }, [color]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const [x, y, z, e] = donde(i);
      o.position.set(x, y, z);
      o.rotation.set((rnd(i) - 0.5) * 0.9, i * 2, (rnd(i * 2) - 0.5) * 0.9);
      o.scale.setScalar(e);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [n, donde]);
  return <instancedMesh ref={ref} args={[florGeo, mat, n]} castShadow receiveShadow frustumCulled={false} />;
};
const alrededor = (i: number): [number, number, number, number] => {
  const a = (i / 230) * 6.2832 * 3;
  const r = 1 + rnd(i * 3) * 0.32;
  return [Math.cos(a) * 1.22 * r, 0.07 + 0.1 * (1.32 - r), Math.sin(a) * 0.66 * r, 0.075 + rnd(i * 13) * 0.05];
};
const encima = (i: number): [number, number, number, number] => {
  const l = i % 2 ? 1 : -1;
  return [-0.98 + (i / 70) * 1.95, 0.485 + rnd(i * 3) * 0.02, l * (0.36 + rnd(i * 5) * 0.09), 0.055 + rnd(i * 7) * 0.03];
};

const Fuego: React.FC<{ t: number; p: [number, number, number]; nube: THREE.Texture | null }> = ({ t, p, nube }) => (
  <group position={p}>
    {Array.from({ length: 16 }, (_, i) => {
      const l = (t * 1.5 + i / 16) % 1;
      const e = 0.2 * (1 - l) + 0.03;
      return (
        <sprite key={i} position={[Math.sin(t * 7 + i * 2.1) * 0.03 * l, l * 0.4, Math.cos(t * 6 + i) * 0.02]} scale={[e, e * 1.5, 1]}>
          <spriteMaterial map={nube} color={l < 0.3 ? '#fff0a8' : l < 0.65 ? '#ff9a2a' : '#e2430e'} transparent opacity={0.8 * (1 - l)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
        </sprite>
      );
    })}
    {/* el humo de la antorcha, que hoy es el del Popocatépetl */}
    {Array.from({ length: 26 }, (_, i) => {
      const l = (t / 5 + i / 26) % 1;
      const e = 0.16 + l * 1.1;
      return (
        <sprite key={`h${i}`} position={[l * l * 0.9 + Math.sin(l * 6 + t * 0.5) * 0.08 * l, 0.36 + l * 3, -0.1 - l * 0.4]} scale={[e, e * 1.15, 1]}>
          <spriteMaterial map={nube} color="#cfc6bd" transparent opacity={0.34 * Math.min(1, l * 7) * (1 - l)} depthWrite={false} rotation={rnd(i * 13) * 6 + l} />
        </sprite>
      );
    })}
    <pointLight position={[0, 0.2, 0.12]} color="#ff9b3d" intensity={0.12 * (1 + 0.14 * Math.sin(t * 13) + 0.08 * Math.sin(t * 23))} distance={0.7} decay={1.5} />
  </group>
);

export const Leyenda: React.FC<{ s: Sitio; t: number; nube: THREE.Texture | null }> = ({ s, t, nube }) => {
  const { p, g } = useMemo(() => base(s, 'izta'), [s]);
  const losa = useMemo(() => {
    const r = new THREE.BoxGeometry(2.25, 0.42, 1, 60, 12, 30);
    const a = r.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)];
      const f = 1 + 0.022 * Math.sin(x * 9 + y * 7) + 0.016 * Math.sin(z * 13 + x * 5) - 0.05 * Math.max(0, y / 0.21) ** 6;
      a.setXYZ(i, x * f, y, z * f);
    }
    r.computeVertexNormals();
    const m = suelto('#6a6761', '#b3ada2', 'losa-leyenda');
    m.userData.esc = { value: 5 };
    return { r, m };
  }, []);
  return (
    <group position={p} rotation={[0, g, 0]} scale={ESC}>
      <Suelo s={s} k="izta" claro="#eef2f4" oscuro="#7d766a" />
      <group rotation={[0, 0.3, 0]}>
        <mesh geometry={losa.r} material={losa.m} position={[0, 0.21, 0]} castShadow receiveShadow />
        <group position={[0.02, 0.44, 0]} rotation={[0, Math.PI / 2, 0]}>
          <Gente mov="princesa" compases={1} lod={0} ciclo={t / 5} quienes={[{ p: [0, 0, 0], giro: 0, fase: 0, escala: 0.92 }]} />
        </group>
        <Flores n={230} donde={alrededor} />
        <Flores n={70} donde={encima} color="#f7f3ea" />
      </group>
      <Gente mov="arrodilla" compases={1} lod={0} ciclo={t / 4.5} quienes={[{ p: [0.42, 0.02, -1.12], giro: -0.28, fase: 0 }]} />
      <Fuego t={t} p={[0.42 - 0.44, 1.52, -0.72]} nube={nube} />
    </group>
  );
};

export const Interprete: React.FC<{ s: Sitio; t: number }> = ({ s, t }) => {
  const { p, g } = useMemo(() => base(s, 'malinche'), [s]);
  return (
    <group position={p} rotation={[0, g, 0]} scale={ESC}>
      <Suelo s={s} k="malinche" claro="#8c8a4e" oscuro="#4d4a28" />
      <Gente mov="interprete" compases={1} lod={0} ciclo={t / 4.2} quienes={[{ p: [0, 0.02, 0.75], giro: 0, fase: 0, escala: 0.93 }]} />
      <Caballo tipo="caballero" ciclo={0} paso="quieto" t={t} position={[-1.55, 0, -1.0]} giro={0.62} />
      <Caballo tipo="caballero" ciclo={0.3} paso="quieto" t={t + 3} position={[-3.2, 0, -3.4]} giro={0.5} />
      <Gente
        mov="guardia"
        compases={3}
        lod={0}
        ciclo={t / 3.4}
        quienes={[{ p: [1.35, 0.02, -0.55], giro: -0.55 }, { p: [2.05, 0.02, -1.7], giro: -0.5 }, { p: [1.05, 0.02, -2.2], giro: -0.35 }, { p: [2.9, 0.02, -2.9], giro: -0.45 }, { p: [1.8, 0.02, -3.6], giro: -0.3 }].map((q, i) => ({ ...q, p: q.p as [number, number, number], fase: rnd(i * 5) }))}
      />
    </group>
  );
};

export const camaraLeyenda = (capa: string, s: Sitio, x: number, giro = 1) => {
  const { p, g } = base(s, capa === 'leyenda' ? 'izta' : 'malinche');
  const R = new THREE.Matrix4().makeRotationY(g);
  const de = (a: number, c: number, d: number) => V(a, c, d).multiplyScalar(ESC).applyMatrix4(R).add(p);
  const e = suave(x);
  const c = capa === 'leyenda' ? { pos: de(giro * (1.5 - 1.6 * e), 1.75 + 0.25 * e, 6.6 - 1.5 * e), mira: de(0.05, 1.15, -0.4) } : { pos: de(giro * (1.3 - 1.7 * e), 1.7 + 0.1 * e, 7.2 - 1.5 * e), mira: de(0, 1.5, -0.4) };
  c.pos.y = Math.max(c.pos.y, s.altura(c.pos.x, c.pos.z) + 0.1);
  return c;
};
