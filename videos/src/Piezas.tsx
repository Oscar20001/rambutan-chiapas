import React, { useMemo } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { staticFile } from 'remotion';
import { CiudadYaxchilan, MASCARA } from './Palenque';
import { Modelo, useCarga } from './ModelosReales';
import { rnd } from './Naturaleza';

// Escaneos reales de piezas mayas (autores y licencias en public/modelos/mayas/CREDITOS.md), de cerca y con luz rasante de antorcha.
export type Pieza = 'dintel24' | 'dintel25' | 'pakal' | 'jaguar';
type Archivo = Pieza | 'cruz' | 'quetzal';
const ALTO: Record<Pieza, number> = { dintel24: 3.5, dintel25: 3.5, pakal: 2.9, jaguar: 1.5 };
// estuco viejo: manchas y tierra acumulada donde la superficie mira hacia abajo
const estuco = (g: THREE.BufferGeometry) => {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  g.computeBoundingBox();
  const f = 1 / (g.boundingBox!.max.y - g.boundingBox!.min.y);
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f];
    const m = Math.sin(x * 23 + Math.sin(y * 17) * 2) * Math.sin(y * 19 + Math.sin(z * 21) * 2) * 0.5 + Math.sin(x * 71 + z * 53) * Math.sin(y * 67 + x * 31) * 0.25;
    const s = 0.78 + 0.16 * m + 0.14 * n.getY(i);
    col.set([0.66 * s, 0.5 * s * (1 - 0.05 * m), 0.33 * s * (1 - 0.12 * m)], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
};
const listas: Partial<Record<Archivo, THREE.Group>> = {};
const mezclas: Partial<Record<Archivo, THREE.AnimationMixer>> = {};
export const traePieza = async (k: Archivo) => {
  if (listas[k]) return;
  const gltf = await new GLTFLoader().loadAsync(staticFile(`modelos/mayas/${k}.glb`));
  const o = gltf.scene;
  if (gltf.animations.length) {
    mezclas[k] = new THREE.AnimationMixer(o);
    mezclas[k]!.clipAction(gltf.animations[0]).play();
    mezclas[k]!.setTime(0);
    o.updateMatrixWorld(true);
  }
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals();
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    if (k === 'pakal') estuco(m.geometry);
    if (k === 'jaguar') mat.envMapIntensity = 0.1;
    else if (k !== 'quetzal') m.material = new THREE.MeshStandardMaterial({ map: mat.map, normalMap: mat.normalMap ?? null, vertexColors: k === 'pakal', roughness: 0.92, envMapIntensity: 0.12, side: THREE.DoubleSide });
  });
  const caja = new THREE.Box3().setFromObject(o, true);
  const c = caja.getCenter(new THREE.Vector3());
  const alto = caja.max.y - caja.min.y;
  const g = new THREE.Group();
  // piezas: centradas; templo: apoyado en el suelo. Todas con alto 1
  o.position.sub(k === 'cruz' || k === 'jaguar' ? new THREE.Vector3(c.x, caja.min.y, c.z) : c);
  g.add(o);
  g.scale.setScalar(1 / alto);
  listas[k] = g;
};
export const TemploCruz: React.FC<{ position: [number, number, number]; giro: number; alto: number }> = ({ position, giro, alto }) =>
  listas.cruz ? (
    <group position={position} rotation={[0, giro, 0]} scale={alto}>
      <primitive object={listas.cruz} />
    </group>
  ) : null;

const suave = (x: number) => x * x * (3 - 2 * x);
/** Cámara de cada pieza: empieza en un detalle y se abre, o rodea el rostro; arranca y frena suave. */
export const camaraPieza = (pieza: Pieza, x: number, giro = 1) => {
  const e = suave(Math.min(1, Math.max(0, giro > 0 ? x : 1 - x)));
  const v = (a: number, b: number) => a + (b - a) * e;
  if (pieza === 'jaguar') return { pos: new THREE.Vector3(v(2.9, 0.7), v(0.75, 1.25), v(4.6, 5.6)), mira: new THREE.Vector3(v(0.35, 0), v(0.95, 1.1), 0) };
  if (pieza === 'pakal') {
    const b = v(-1.15, 0.12);
    const r = v(5.2, 5.8);
    return { pos: new THREE.Vector3(Math.sin(b) * r, 0.1, Math.cos(b) * r).add(MASCARA), mira: MASCARA.clone().add(new THREE.Vector3(0, -0.42, 0)) };
  }
  const y = pieza === 'dintel24' ? 0.75 : 1.05;
  return { pos: new THREE.Vector3(v(-1.7, 0.5), v(y, -0.1), v(3.3, 7.3)).add(MASCARA), mira: MASCARA.clone().add(new THREE.Vector3(v(-0.35, 0), v(y, -0.25), 0)) };
};

const MOTAS = Array.from({ length: 70 }, (_, i) => ({ x: (rnd(i * 1.3) - 0.5) * 5, y: rnd(i * 2.7) * 5, z: 0.7 + rnd(i * 3.9) * 2.6, v: 0.04 + rnd(i * 5.1) * 0.1, f: rnd(i * 7.7) * 6 }));
const Polvo: React.FC<{ t: number }> = ({ t }) => (
  <>
    {MOTAS.map((m, i) => (
      <mesh key={i} position={[m.x + Math.sin(t * 0.5 + m.f) * 0.2, ((m.y + t * m.v) % 5) - 2.5, m.z]}>
        <sphereGeometry args={[0.007 + 0.006 * rnd(i), 6, 5]} />
        <meshBasicMaterial color="#ffd9a0" transparent opacity={0.35 + 0.25 * Math.sin(t * 1.7 + m.f)} depthWrite={false} />
      </mesh>
    ))}
  </>
);

// patio cubierto por la selva, con el jaguar de la guarida (animación del modelo)
const PLANTAS = ['helechoA', 'arbustoA', 'helechoB', 'calateaA', 'helechoC', 'arbustoB', 'helechoD', 'calateaB'];
const PatioJaguar: React.FC<{ t: number; piedra: THREE.Texture; pasto: THREE.Texture }> = ({ t, piedra, pasto }) => {
  const suelo = useMemo(() => {
    const q = pasto.clone();
    q.repeat.set(7, 7);
    return q;
  }, [pasto]);
  const lugar = useMemo(() => new THREE.Vector3(0.2, 0, 0), []);
  mezclas.jaguar!.setTime((t * 0.9) % 14);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial map={suelo} color="#77855a" roughness={1} envMapIntensity={0.1} />
      </mesh>
      {/* el Edificio 33 de Yaxchilán al fondo, entre árboles */}
      <group position={[0, 0, -9]} scale={3.1}>
        <CiudadYaxchilan piedra={piedra} p={lugar} altura={() => 0} />
      </group>
      <group position={[0, 0, 0]} rotation={[0, 1.15, 0]} scale={ALTO.jaguar}>
        <primitive object={listas.jaguar!} />
      </group>
      {Array.from({ length: 46 }, (_, i) => {
        const lado = i % 2 ? 1 : -1;
        const z = -5.2 + rnd(i * 4.3) * 6.4;
        const x = lado * (1.75 + rnd(i * 2.3) * 3.4 + Math.max(0, z) * 0.35);
        return <Modelo key={i} tipo={PLANTAS[i % 8]} position={[x, 0, z]} giro={i * 1.9 + Math.sin(t * 0.9 + i) * 0.03} escala={0.9 + rnd(i * 3.3) * 0.9} />;
      })}
    </group>
  );
};

/** Quetzal que vuela junto a la cámara; el aleteo es del modelo. */
export const Quetzal: React.FC<{ t: number; x: number; pos: THREE.Vector3; mira: THREE.Vector3 }> = ({ t, x, pos, mira }) => {
  if (!listas.quetzal) return null;
  mezclas.quetzal!.setTime((t * 1.25) % 1);
  const d = mira.clone().sub(pos).normalize();
  const der = new THREE.Vector3(-d.z, 0, d.x).normalize();
  const sube = Math.sin(t * 7.8) * 0.02;
  const p = pos.clone().addScaledVector(d, 2.3 + 1.6 * x).addScaledVector(der, 0.75 - 1.15 * x);
  p.y += -0.12 + 0.5 * x + sube;
  const rumbo = d.clone().addScaledVector(der, -1.25);
  return (
    <group position={p} rotation={[0, Math.atan2(rumbo.x, rumbo.z), 0]} scale={0.6}>
      <group rotation={[-0.16, 0, 0.12]}>
        <primitive object={listas.quetzal} />
      </group>
    </group>
  );
};

export const PiezaMaya: React.FC<{ t: number; pieza: Pieza; x: number; fondo: THREE.Texture; pasto: THREE.Texture }> = ({ t, pieza, x, fondo, pasto }) => {
  const mira = useMemo(() => new THREE.Object3D(), []);
  const o = listas[pieza];
  if (!o) return null;
  if (pieza === 'jaguar') return <PatioJaguar t={t} piedra={fondo} pasto={pasto} />;
  const parpadeo = Math.sin(t * 9) * 0.04 + Math.sin(t * 23) * 0.025;
  return (
    <group position={MASCARA}>
      <mesh position={[0, 0, -2.2]} receiveShadow>
        <planeGeometry args={[44, 16]} />
        <meshStandardMaterial map={fondo} color="#5a4c3c" roughness={1} envMapIntensity={0} />
      </mesh>
      <group scale={ALTO[pieza]} rotation={[0, pieza === 'pakal' ? -1.45 : 0, 0]}>
        <primitive object={o} />
      </group>
      <primitive object={mira} />
      {/* la antorcha pasa de un lado al otro y va descubriendo el tallado */}
      <spotLight position={[-3.6 + 2.6 * x, 2.4, 2.6]} target={mira} angle={0.75} penumbra={0.8} intensity={(pieza === 'pakal' ? 34 : 95) * (1 + parpadeo)} color="#ffc684" distance={16} decay={2} castShadow shadow-mapSize={[1536, 1536]} shadow-bias={-0.0006} shadow-normalBias={0.012} />
      <Polvo t={t} />
      <pointLight position={[3, -0.8, 3]} intensity={pieza === 'pakal' ? 4 : 9} color="#9fc4d8" distance={14} decay={2} />
    </group>
  );
};

/** El jaguar del modelo, vivo (se mueve solo). Alto en metros */
export const JaguarVivo: React.FC<{ t: number; position: [number, number, number]; giro?: number; alto?: number }> = ({ t, position, giro = 0, alto = 1.2 }) => {
  const ok = useCarga(() => !!listas.jaguar, () => traePieza('jaguar'));
  if (!ok) return null;
  mezclas.jaguar!.setTime((t * 0.9) % 14);
  return (
    <group position={position} rotation={[0, giro, 0]} scale={alto}>
      <primitive object={listas.jaguar!} />
    </group>
  );
};
