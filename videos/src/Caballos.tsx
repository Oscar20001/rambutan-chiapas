import React, { useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { staticFile } from 'remotion';
import { useCarga } from './ModelosReales';

// Caballo ensillado y caballero con armadura (modelos quietos; créditos en public/modelos/conquista/CREDITOS.md).
// El movimiento se calcula aquí: patas, rodillas, cuello y cola se doblan según el paso.
export type Montura = 'caballo' | 'caballero';
type Pieza = { geo: THREE.BufferGeometry; mat: THREE.Material };
const listos: Partial<Record<Montura | 'nao', Pieza[]>> = {};
const trae = (k: Montura | 'nao') =>
  new GLTFLoader().loadAsync(staticFile(`modelos/conquista/${k}.glb`)).then((g) => {
    const ps: Pieza[] = [];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.envMapIntensity = 0.5;
      ps.push({ geo, mat });
    });
    listos[k] = ps;
  });
// medidas de cada modelo en metros (mira hacia +z, pezuñas en y = 0)
const M = {
  caballo: { cadera: 1.02, sube: 0.95, baja: 0.72, rodilla: 0.5, delante: [0, 0.6], zd: 0.2, detras: -0.5, zt: -0.88, brio: 1 },
  caballero: { cadera: 0.98, sube: 0.84, baja: 0.62, rodilla: 0.46, delante: [0.05, 1], zd: 0.45, detras: -0.25, zt: -0.78, brio: 0.7 },
};
const s01 = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export type Paso = 'quieto' | 'paso' | 'galope';
const FASES = { quieto: [0, 0, 0, 0], paso: [0.25, 0.75, 0, 0.5], galope: [0.5, 0.6, 0, 0.12] }; // delantera izq, der, trasera izq, der

/** ciclo: zancadas recorridas (paso ≈ 1.7 m, galope ≈ 4 m por zancada); alza: 0 a 1, se para de manos */
export const Caballo: React.FC<{ tipo: Montura; ciclo: number; paso: Paso; alza?: number; t: number; position: [number, number, number]; giro?: number }> = ({ tipo, ciclo, paso, alza = 0, t, position, giro = 0 }) => {
  const ok = useCarga(() => !!listos[tipo], () => trae(tipo));
  const piezas = useMemo(() => (ok ? listos[tipo]!.map(({ geo, mat }) => ({ base: geo, geo: geo.clone(), mat })) : []), [ok, tipo]);
  const m = M[tipo];
  const A = (paso === 'galope' ? 0.62 : paso === 'paso' ? 0.3 : 0) * m.brio;
  const K = (paso === 'galope' ? 1.25 : paso === 'paso' ? 0.75 : 0) * m.brio;
  const patas = FASES[paso].map((f, i) => {
    const w = 2 * Math.PI * (ciclo + f);
    const manos = i < 2 ? alza : 0;
    return [A * Math.sin(w) * (1 - manos) + manos * (0.75 + 0.12 * Math.sin(t * 7 + i * 2)), -K * Math.max(0, Math.cos(w)) * (i < 2 ? 1 : 0.7) * (1 - manos) - manos * (1.5 + 0.25 * Math.sin(t * 9 + i * 3))];
  });
  const cuello = paso === 'quieto' ? 0.035 * Math.sin(t * 0.9) : (paso === 'paso' ? 0.045 : 0.09) * Math.sin(4 * Math.PI * ciclo * (paso === 'paso' ? 1 : 0.5) + 0.6);
  const cola = 0.05 * Math.sin(t * 2.3) + (paso === 'galope' ? 0.03 * Math.sin(t * 11) : 0);
  for (const { base, geo } of piezas) {
    const p = base.attributes.position;
    const n = base.attributes.normal;
    const q = geo.attributes.position;
    const r = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      let [ny, nz] = [n.getY(i), n.getZ(i)];
      const gira = (py: number, pz: number, a: number) => {
        const c = Math.cos(a);
        const s = Math.sin(a);
        const dy = y - py;
        const dz = z - pz;
        y = py + dy * c + dz * s;
        z = pz + dz * c - dy * s;
        const v = ny * c + nz * s;
        nz = nz * c - ny * s;
        ny = v;
      };
      const del = z > m.delante[0] && z < m.delante[1];
      const tras = z < m.detras;
      if (y < m.sube && (del || tras)) {
        // el caballero viene esculpido a medio paso: sus patas no quedan repartidas a los lados de x = 0
        const una = tipo === 'caballo' ? x < 0 : del ? x < 0.06 || z > 0.52 : x < -0.12;
        const [a1, a2] = patas[(del ? 0 : 2) + (una ? 0 : 1)];
        const w1 = s01(m.sube, m.baja, y);
        const w2 = s01(m.rodilla + 0.07, m.rodilla - 0.07, y);
        if (w2 > 0) gira(m.rodilla, tipo === 'caballo' ? (del ? m.zd : -1.05) : z, a2 * w2);
        gira(m.cadera, del ? m.zd : m.zt, a1 * w1);
      } else if (z > 0.45 && y > 1.15) gira(1.3, 0.5, cuello * s01(0.45, 0.8, z));
      else if (tipo === 'caballo' && z < -1 && Math.abs(x) < 0.08 && y < 1.45) x += cola * (1.45 - y) * 2.2;
      q.setXYZ(i, x, y, z);
      r.setXYZ(i, n.getX(i), ny, nz);
    }
    q.needsUpdate = r.needsUpdate = true;
  }
  const w = 2 * Math.PI * ciclo;
  const bote = paso === 'galope' ? 0.09 * (0.5 + 0.5 * Math.sin(w + 1.2)) : paso === 'paso' ? 0.018 * Math.sin(2 * w) : 0.004 * Math.sin(t * 1.6);
  const cabeceo = (paso === 'galope' ? 0.075 * Math.sin(w + 0.4) : 0) - alza * 0.72;
  const pie = -0.95; // se levanta apoyado en las patas traseras
  return (
    <group position={[position[0], position[1] + bote, position[2]]} rotation={[0, giro, 0]}>
      <group position={[0, 0, pie]} rotation={[cabeceo, 0, 0]}>
        <group position={[0, 0, -pie]}>
          {piezas.map((q, i) => (
            <mesh key={i} geometry={q.geo} material={q.mat} castShadow receiveShadow frustumCulled={false} />
          ))}
        </group>
      </group>
    </group>
  );
};

/** La nao Victoria (1519), meciéndose en el mar. Mide 20 m de largo y su proa mira hacia +z. */
export const NaoVictoria: React.FC<{ t: number; position: [number, number, number]; giro?: number; escala?: number }> = ({ t, position, giro = 0, escala = 1 }) => {
  const ok = useCarga(() => !!listos.nao, () => trae('nao'));
  return ok ? (
    <group position={[position[0], position[1] + Math.sin(t * 0.8) * 0.18 * escala, position[2]]} rotation={[Math.sin(t * 0.7) * 0.025, giro, Math.sin(t * 0.55 + 1) * 0.04]} scale={escala}>
      {listos.nao!.map((q, i) => (
        <mesh key={i} geometry={q.geo} material={q.mat} castShadow frustumCulled={false} />
      ))}
    </group>
  ) : null;
};
