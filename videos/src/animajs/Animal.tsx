import React, { useMemo } from 'react';
import * as THREE from 'three';
import { staticFile } from 'remotion';
import { useCarga } from '../ModelosReales';
import { loadAnimalPack, makeAnimalGroup, makeAnimalMotion, makeAnimalView, makeSurface, Modelo, Pose } from './animajs';

// Animales de animaJS (MIT): el paso sale de estudios de animales reales. Aquí el animal se queda en `p` y la escena lo hace avanzar.
type P3 = [number, number, number];
type Pack = 'predators' | 'equines';
const packs: Partial<Record<Pack, Map<string, Modelo>>> = {};
/** metros por segundo que hay que avanzarlo para que las patas no resbalen */
export const PASO_ANIMAL = { predators: 1.24, equines: 1.59 };
export type Punto = (hueso: number, q: P3) => P3;
type Q = { pack: Pack; k: string; act: string; s: number; p: P3; giro?: number; escala?: number; tinte?: P3; semilla?: number; puesto?: (punto: Punto) => React.ReactNode };

export const Animal: React.FC<Q> = (q) => {
  const ok = useCarga(() => !!packs[q.pack], async () => { packs[q.pack] = await loadAnimalPack(staticFile('modelos/animales'), q.pack); });
  return ok ? <Vivo {...q} /> : null;
};
const Vivo: React.FC<Q> = ({ pack, k, act, s, p, giro = 0, escala = 1, tinte = [1, 1, 1], semilla = 3, puesto }) => {
  const [dentro, mueve, grupo, vista, ojo] = useMemo(() => {
    const model = packs[pack]!.get(k)!;
    const g = new THREE.Group();
    g.matrixAutoUpdate = false;
    return [g, makeAnimalMotion({ model, activity: act, ground: makeSurface(), seed: semilla }), makeAnimalGroup(g, model, 1), makeAnimalView({ nearSpans: 60, maxDistance: 90 }), new THREE.PerspectiveCamera(50, 1, 0.01, 60)] as const;
  }, [pack, k, act, semilla]);
  const pose = mueve({ seconds: s }) as Pose & { forward: THREE.Vector3; up: THREE.Vector3; across: THREE.Vector3; skin: THREE.Matrix4[] };
  ojo.position.copy(pose.position).add(new THREE.Vector3(3, 1.5, 3));
  ojo.lookAt(pose.position);
  ojo.updateMatrixWorld();
  vista.update(ojo);
  grupo.reset(vista);
  grupo.place(pose);
  grupo.finish();
  const f = new THREE.Vector3(pose.forward.x, 0, pose.forward.z).normalize();
  const suelo = new THREE.Matrix4().makeBasis(new THREE.Vector3(f.z, 0, -f.x), new THREE.Vector3(0, 1, 0), f).setPosition(pose.position.x, 0, pose.position.z).invert();
  dentro.matrix.copy(suelo);
  dentro.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (!m.userData.mio) {
      const a = m.material as THREE.MeshStandardMaterial;
      const b = a.clone();
      b.onBeforeCompile = a.onBeforeCompile;
      b.customProgramCacheKey = a.customProgramCacheKey;
      m.userData.mio = a.color.clone();
      m.material = b;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
    }
    (m.material as THREE.MeshStandardMaterial).color.copy(m.userData.mio).multiply(new THREE.Color(...tinte));
  });
  const cuerpo = suelo.clone().multiply(new THREE.Matrix4().makeBasis(pose.forward, pose.up, pose.across).setPosition(pose.position));
  return (
    <group position={p} rotation={[0, giro, 0]} scale={escala}>
      <primitive object={dentro} />
      {puesto?.((h, q) => new THREE.Vector3(...q).applyMatrix4(pose.skin[h]).applyMatrix4(cuerpo).toArray() as P3)}
    </group>
  );
};
