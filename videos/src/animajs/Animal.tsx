import React, { useMemo } from 'react';
import * as THREE from 'three';
import { staticFile } from 'remotion';
import { useCarga } from '../ModelosReales';
import { loadAnimalPack, makeAnimalGroup, makeAnimalMotion, makeAnimalView, makeSurface, Modelo, Pose } from './animajs';

// Animales de animaJS (MIT): el paso sale de estudios de animales reales. Aquí el animal se queda en `p` y la escena lo hace avanzar.
type P3 = [number, number, number];
type Pack = 'predators' | 'equines' | 'perezoso';
const packs: Partial<Record<Pack, Map<string, Modelo>>> = {};
/** metros por segundo que hay que avanzarlo para que las patas no resbalen */
export const PASO_ANIMAL = { predators: 1.24, equines: 1.59, perezoso: 1.24 };
export type Punto = (hueso: number, q: P3) => P3;
type Q = { pack: Pack; k: string; act: string; s: number; p: P3; giro?: number; escala?: number; tinte?: P3; semilla?: number; puesto?: (punto: Punto) => React.ReactNode };

export const Animal: React.FC<Q> = (q) => {
  const ok = useCarga(() => !!packs[q.pack], async () => { packs[q.pack] = await (q.pack === 'perezoso' ? loadAnimalPack(staticFile('modelos/perezoso'), 'predators') : loadAnimalPack(staticFile('modelos/animales'), q.pack)); });
  return ok ? <Vivo {...q} /> : null;
};
/** pelo largo por capas: copias de la piel, cada una un poco más afuera, recortadas en mechones que cuelgan */
const CAPAS = 16;
const melena = (m: THREE.SkinnedMesh) => {
  if ((m.geometry.getAttribute('position')?.count ?? 0) < 1500 || !m.geometry.getAttribute('color')) return;
  for (let i = 1; i <= CAPAS; i++) {
    const k = i / CAPAS;
    const b = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide });
    b.color.copy((m.material as THREE.MeshStandardMaterial).color);
    b.customProgramCacheKey = () => 'melena';
    b.onBeforeCompile = (h) => {
      h.uniforms.uK = { value: k };
      h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; uniform float uK;').replace('#include <begin_vertex>', `vec3 transformed = position; vB = position;
        float largo = 0.085 * (1. - 0.8 * smoothstep(.62, .95, position.x)) * smoothstep(-.86, -.55, position.y);
        transformed += normal * largo * uK * (1. - .25 * uK); transformed.y -= largo * .9 * uK * uK; transformed.x -= largo * .35 * uK * uK;`);
      h.fragmentShader = h.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vB; uniform float uK;
        float azar(vec3 q) { return fract(sin(dot(q, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`).replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vB * vec3(62., 30., 62.) + .35 * sin(vB.yzx * 21.);
        vec3 c = floor(q); float r = azar(c);
        vec3 d = fract(q) - .5 - .22 * (vec3(azar(c + 3.), azar(c + 7.), azar(c + 11.)) - .5);
        if (r < uK * .82 - .1 || length(d) > .62 * (1. - uK * .72) || dot(diffuseColor.rgb, vec3(.333)) < .012) discard;
        diffuseColor.rgb *= mix(.5, 1.3, uK) * (.8 + .4 * azar(c + 5.));`);
    };
    const s = new THREE.SkinnedMesh(m.geometry, b);
    s.bindMode = m.bindMode;
    s.bind(m.skeleton, m.bindMatrix);
    s.userData.melena = m;
    s.frustumCulled = false;
    s.receiveShadow = true;
    m.parent!.add(s);
  }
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
  // la librería mide su lugar en el mundo al empezar: sin soltarlo de la escena, desde el segundo cuadro el animal sale descolocado
  const padre = dentro.parent;
  dentro.parent = null;
  dentro.matrix.identity();
  grupo.reset(vista);
  dentro.parent = padre;
  grupo.place(pose);
  grupo.finish();
  const f = new THREE.Vector3(pose.forward.x, 0, pose.forward.z).normalize();
  const suelo = new THREE.Matrix4().makeBasis(new THREE.Vector3(f.z, 0, -f.x), new THREE.Vector3(0, 1, 0), f).setPosition(pose.position.x, 0, pose.position.z).invert();
  dentro.matrix.copy(suelo);
  dentro.matrixWorldNeedsUpdate = true;
  const nuevas: THREE.SkinnedMesh[] = [];
  dentro.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.userData.melena) return;
    if (!m.userData.mio) {
      const a = m.material as THREE.MeshStandardMaterial;
      const b = a.clone();
      b.onBeforeCompile = a.onBeforeCompile;
      b.customProgramCacheKey = a.customProgramCacheKey;
      m.userData.mio = a.color.clone();
      m.material = b;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      if (pack === 'perezoso' && (m as THREE.SkinnedMesh).isSkinnedMesh) nuevas.push(m as THREE.SkinnedMesh);
    }
    (m.material as THREE.MeshStandardMaterial).color.copy(m.userData.mio).multiply(new THREE.Color(...tinte));
  });
  nuevas.forEach(melena);
  dentro.traverse((o) => {
    const m = o.userData.melena as THREE.Mesh | undefined;
    if (!m) return;
    o.visible = m.visible;
    o.matrixAutoUpdate = m.matrixAutoUpdate;
    o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); o.matrix.copy(m.matrix);
    ((o as THREE.Mesh).material as THREE.MeshStandardMaterial).color.copy((m.material as THREE.MeshStandardMaterial).color);
  });
  const cuerpo = suelo.clone().multiply(new THREE.Matrix4().makeBasis(pose.forward, pose.up, pose.across).setPosition(pose.position));
  return (
    <group position={p} rotation={[0, giro, 0]} scale={escala}>
      <primitive object={dentro} />
      {puesto?.((h, q) => new THREE.Vector3(...q).applyMatrix4(pose.skin[h]).applyMatrix4(cuerpo).toArray() as P3)}
    </group>
  );
};
