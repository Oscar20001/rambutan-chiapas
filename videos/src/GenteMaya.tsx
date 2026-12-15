import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useThree } from '@react-three/fiber';
import { continueRender, delayRender, staticFile } from 'remotion';

// Gente del antiguo Soconusco con movimiento real (captura de movimiento).
// Cuerpos y animaciones: Quaternius "Universal Animation Library" 1 y 2 (CC0), en public/modelos/.
// Encima se les pone la ropa: taparrabo y banda en los hombres; enredo (falda) y huipil en las mujeres;
// cabello negro, y la ropa se dobla con el cuerpo porque va pegada al mismo esqueleto.

export type Accion =
  | 'Walk_Loop' | 'Walk_Carry_Loop' | 'Counter_Give' | 'Counter_Show' | 'Idle_Talking_Loop' | 'Idle_Loop'
  | 'Idle_LookAround_Loop' | 'PickUp_Kneeling' | 'Sitting_Talking_Loop' | 'GroundSit_Idle_Loop' | 'Fixing_Kneeling'
  | 'Dance_Loop' | 'Interact' | 'Drink' | 'Celebration' | 'Farm_Harvest' | 'Farm_PickingTree' | 'Farm_PlantSeed'
  | 'Farm_ScatteringSeeds' | 'Yes' | 'Consume' | 'Mining_Loop' | 'Idle_FoldArms_Loop' | 'Fish_Cast_Idle_Loop'
  | 'TreeChopping_Loop' | 'Bandage_Loop';

type Lib = { hombre: THREE.Object3D; mujer: THREE.Object3D; clips: Map<string, THREE.AnimationClip>; alto: { h: number; m: number } };
let lib: Lib | null = null;
let promesa: Promise<Lib> | null = null;

const altura = (o: THREE.Object3D) => {
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o);
  return b.max.y - b.min.y;
};

const cargar = () => {
  if (!promesa) {
    const l = new GLTFLoader();
    const g = (f: string) => l.loadAsync(staticFile(`modelos/${f}`));
    promesa = Promise.all([g('gente-a.glb'), g('gente-b.glb'), g('mujer.glb')]).then(([a, b, m]) => {
      const clips = new Map<string, THREE.AnimationClip>();
      for (const c of [...a.animations, ...b.animations]) clips.set(c.name, c);
      lib = { hombre: a.scene, mujer: m.scene, clips, alto: { h: altura(a.scene), m: altura(m.scene) } };
      return lib;
    });
  }
  return promesa;
};

/** Carga los modelos una vez; el render de Remotion espera a que estén listos. */
export const useGente = (alListo?: () => void) => {
  const [ver, listo] = useState(lib ? 1 : 0);
  const [espera] = useState(() => delayRender('modelos de gente maya'));
  useEffect(() => {
    if (!lib) {
      cargar()
        .then(() => listo(1))
        .catch((e) => {
          console.error('GenteMaya: no cargó', e);
          continueRender(espera);
        });
      return;
    }
    // deja que el cuadro con la gente se dibuje antes de soltar el render
    const a = requestAnimationFrame(() => {
      alListo?.();
      requestAnimationFrame(() => continueRender(espera));
    });
    return () => cancelAnimationFrame(a);
  }, [ver, espera]);
  return ver ? lib : null;
};

const PIELES = ['#8a5a3c', '#7a4d32', '#946446', '#6e452c'];
export const TELAS_MAYA = ['#a8322a', '#1f4e8c', '#d0942a', '#3f6e3a', '#7a2f5a', '#e9e0c8'];
const ALGODON = '#ece3cc';
const PELO = '#120d0b';

const sstep = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

type Peso = [string, number][];
type Anillo = { c: THREE.Vector3; rx: number; rz: number; pesos: (u: number) => Peso };

// Tubo de anillos pegado al esqueleto: cada vértice sigue a los huesos que le tocan.
const tubo = (m: THREE.SkinnedMesh, der: THREE.Vector3, fre: THREE.Vector3, anillos: Anillo[], seg = 20, mat: THREE.Material, cerrarAbajo = false) => {
  const huesos = m.skeleton.bones.map((b) => b.name);
  const pos: number[] = [];
  const idx: number[] = [];
  const si: number[] = [];
  const sw: number[] = [];
  for (const a of anillos) {
    for (let s = 0; s <= seg; s++) {
      const ang = (s / seg) * Math.PI * 2;
      const u = Math.cos(ang);
      const p = a.c.clone().addScaledVector(der, u * a.rx).addScaledVector(fre, Math.sin(ang) * a.rz);
      pos.push(p.x, p.y, p.z);
      const w = a.pesos(u).filter(([, x]) => x > 0.001).slice(0, 4);
      const tot = w.reduce((q, [, x]) => q + x, 0) || 1;
      for (let k = 0; k < 4; k++) {
        si.push(w[k] ? Math.max(0, huesos.indexOf(w[k][0])) : 0);
        sw.push(w[k] ? w[k][1] / tot : 0);
      }
    }
  }
  const fila = seg + 1;
  for (let r = 0; r < anillos.length - 1; r++)
    for (let s = 0; s < seg; s++) {
      const a = r * fila + s;
      idx.push(a, a + fila, a + 1, a + 1, a + fila, a + fila + 1);
    }
  void cerrarAbajo;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  // de coordenadas del modelo a las del mesh original
  g.applyMatrix4(m.matrixWorld.clone().invert());
  g.computeVertexNormals();
  const s = new THREE.SkinnedMesh(g, mat);
  s.bind(m.skeleton, m.bindMatrix);
  s.castShadow = true;
  s.receiveShadow = true;
  s.frustumCulled = false;
  m.parent!.add(s);
  s.position.copy(m.position);
  s.quaternion.copy(m.quaternion);
  s.scale.copy(m.scale);
  return s;
};

const telaMat = (color: string, rugoso = 0.95) => new THREE.MeshStandardMaterial({ color, roughness: rugoso, side: THREE.DoubleSide });

/** Clona un cuerpo y lo viste. */
const vestir = (base: THREE.Object3D, mujer: boolean, piel: number, ropa: number) => {
  const o = SkeletonUtils.clone(base);
  o.updateMatrixWorld(true);
  const pielMat = new THREE.MeshStandardMaterial({ color: PIELES[piel % PIELES.length], roughness: 0.62 });
  let m: THREE.SkinnedMesh | null = null;
  o.traverse((x) => {
    const sm = x as THREE.SkinnedMesh;
    if (sm.isSkinnedMesh) {
      if (!m) m = sm;
      sm.material = pielMat;
      sm.castShadow = true;
      sm.receiveShadow = true;
      sm.frustumCulled = false;
    }
  });
  const mesh = m as unknown as THREE.SkinnedMesh;
  // puntos del cuerpo en reposo, para que la ropa se ajuste a la forma real
  const puntos: number[] = [];
  o.traverse((x) => {
    const sm = x as THREE.SkinnedMesh;
    if (!sm.isSkinnedMesh) return;
    const a = sm.geometry.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(sm.matrixWorld);
      puntos.push(v.x, v.y, v.z);
    }
  });
  /** corte del cuerpo a una altura: centro y radios de la elipse que lo envuelve */
  const corte = (y: number, anchoMax = 0.26, holgura = 1.0) => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (let i = 0; i < puntos.length; i += 3) {
      if (Math.abs(puntos[i + 1] - y) > 0.025 || Math.abs(puntos[i]) > anchoMax) continue;
      x0 = Math.min(x0, puntos[i]); x1 = Math.max(x1, puntos[i]);
      z0 = Math.min(z0, puntos[i + 2]); z1 = Math.max(z1, puntos[i + 2]);
    }
    if (x0 > x1) return { cx: 0, cz: 0, rx: 0.12, rz: 0.1 };
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: ((x1 - x0) / 2) * 1.2 * holgura + 0.012, rz: ((z1 - z0) / 2) * 1.2 * holgura + 0.012 };
  };
  const anillo = (y: number, pesos: (u: number) => Peso, anchoMax?: number, holgura?: number, extra = 0): Anillo => {
    const c = corte(y, anchoMax, holgura);
    return { c: new THREE.Vector3(c.cx, y, c.cz), rx: c.rx + extra, rz: c.rz + extra * 0.8, pesos };
  };
  const B = (n: string) => o.getObjectByName(n)!;
  const W = (n: string) => B(n).getWorldPosition(new THREE.Vector3());
  const pelvis = W('pelvis');
  const muI = W('thigh_l');
  const muD = W('thigh_r');
  const rodI = W('calf_l');
  const rodD = W('calf_r');
  const pieI = W('foot_l');
  const pieD = W('foot_r');
  const sp1 = W('spine_01');
  const sp2 = W('spine_02');
  const sp3 = W('spine_03');
  const cuello = W('neck_01');
  const cabeza = W('Head');
  const hI = W('upperarm_l');
  const hD = W('upperarm_r');
  const caja = new THREE.Box3().setFromObject(mesh);
  const tope = caja.max.y;
  const arriba = new THREE.Vector3(0, 1, 0);
  const der = muI.clone().sub(muD).setY(0).normalize();
  const fre = new THREE.Vector3().crossVectors(der, arriba).normalize();
  // ¿hacia dónde ve? la punta del pie va al frente
  if (W('ball_l').sub(pieI).dot(fre) < 0) fre.negate();
  const media = muI.distanceTo(muD) / 2; // media anchura de cadera (articulaciones)
  const mezclaPiernas = (u: number, k: number): Peso => {
    const l = sstep(-0.45, 0.45, u);
    return [['pelvis', 1 - k], ['thigh_l', k * l], ['thigh_r', k * (1 - l)]];
  };
  const tela = TELAS_MAYA[ropa % TELAS_MAYA.length];
  const tela2 = TELAS_MAYA[(ropa + 2) % TELAS_MAYA.length];
  const en = (a: THREE.Vector3, b: THREE.Vector3, k: number) => a.clone().lerp(b, k);

  if (mujer) {
    // enredo: falda larga hasta media pierna, con caída
    const yCint = en(pelvis, sp1, 0.5).y;
    const yRod = (rodI.y + rodD.y) / 2;
    const yBajo = yRod - (yRod - (pieI.y + pieD.y) / 2) * 0.55;
    const anillos: Anillo[] = [];
    const N = 8;
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      const y = yCint + (yBajo - yCint) * k;
      const pk = Math.max(0, (k - 0.12) / 0.88);
      const yc = Math.max(y, yRod + 0.05);
      anillos.push(anillo(y, (u) => mezclaPiernas(u, i < 2 ? i * 0.3 : Math.min(0.97, 0.5 + pk * 0.5)), 0.3, 1.12, 0.03 + k * 0.08));
      anillos[i].rz += 0.03 + k * 0.05;
      anillos[i].c.y = y;
      void yc;
    }
    tubo(mesh, der, fre, anillos, 28, telaMat(tela));
    // faja
    tubo(mesh, der, fre, [yCint - 0.02, yCint + 0.035].map((y, i) => anillo(y, () => [['pelvis', 1 - i * 0.5], ['spine_01', i * 0.5]] as Peso, 0.3, 1.0, 0.012)), 28, telaMat(tela2));
    // huipil: de la cadera a los hombros, blanco con franja de color
    const brazo = (u: number, k: number): Peso => {
      const q = sstep(0.55, 0.95, Math.abs(u)) * k;
      return [['spine_03', 1 - q], [u > 0 ? 'upperarm_l' : 'upperarm_r', q]];
    };
    const hom = en(hI, hD, 0.5);
    const ys: [number, (u: number) => Peso, number][] = [
      [yCint + 0.02, () => [['pelvis', 0.6], ['spine_01', 0.4]], 0.2],
      [sp1.y, () => [['spine_01', 1]], 0.2],
      [sp2.y, () => [['spine_02', 1]], 0.2],
      [(sp2.y + sp3.y) / 2, () => [['spine_02', 0.5], ['spine_03', 0.5]], 0.2],
      [sp3.y, (u) => brazo(u, 0.2), 0.2],
      [en(sp3, hom, 0.6).y, (u) => brazo(u, 0.6), 0.19],
    ];
    const pisos = ys.map(([y, p, am]) => anillo(y, p, am, 1.04, 0.012));
    // cuello
    const cc = corte(en(hom, cuello, 0.85).y, 0.12);
    pisos.push({ c: new THREE.Vector3(cc.cx, en(hom, cuello, 0.85).y, cc.cz), rx: cc.rx * 1.1, rz: cc.rz * 1.1, pesos: () => [['neck_01', 0.4], ['spine_03', 0.6]] });
    tubo(mesh, der, fre, pisos, 28, telaMat(ALGODON, 0.9));
    const yF = sp2.y + (sp3.y - sp2.y) * 0.55;
    tubo(mesh, der, fre, [yF, yF + 0.04].map((y) => anillo(y, () => [['spine_02', 0.45], ['spine_03', 0.55]] as Peso, 0.2, 1.04, 0.02)), 28, telaMat(tela));
  } else {
    // taparrabo: banda en la cintura y dos lienzos (frente y atrás)
    const cint = en(pelvis, sp1, 0.35);
    tubo(mesh, der, fre, [-0.025, 0.025].map((d) => anillo(cint.y + d, () => [['pelvis', 1]] as Peso, 0.3, 1.0, 0.006)), 24, telaMat(ALGODON, 0.9));
    const fit = corte(cint.y, 0.3);
    const rod = en(rodI, rodD, 0.5);
    for (const lado of [1, -1]) {
      const base = new THREE.Vector3(fit.cx, cint.y, fit.cz + lado * fit.rz * 0.98);
      const yf = en(pelvis, rod, lado > 0 ? 0.72 : 0.55).y;
      const ff = corte(yf, 0.3);
      const fin = new THREE.Vector3(fit.cx, yf, ff.cz + lado * (ff.rz * 0.75 + 0.03));
      const anillos: Anillo[] = [0, 0.33, 0.66, 1].map((k) => ({
        c: en(base, fin, k),
        rx: media * (1.05 - k * 0.25),
        rz: media * 0.05,
        pesos: (u: number) => mezclaPiernas(u * 0.3, k * 0.75),
      }));
      tubo(mesh, der, fre, anillos, 8, telaMat(lado > 0 ? tela : ALGODON));
    }
  }

  // cabello (rígido, va con la cabeza)
  const altoCab = tope - cabeza.y;
  const cab = B('Head');
  const peloMat = new THREE.MeshStandardMaterial({ color: PELO, roughness: 0.55 });
  const centro = cabeza.clone().addScaledVector(arriba, altoCab * 0.52).addScaledVector(fre, -altoCab * 0.04);
  const r = altoCab * 0.52;
  const casco = new THREE.Mesh(new THREE.SphereGeometry(r * 1.03, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), peloMat);
  casco.position.copy(centro);
  casco.lookAt(centro.clone().add(fre));
  casco.rotateX(-0.35);
  casco.castShadow = true;
  o.add(casco);
  cab.attach(casco);
  const nuca = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 20, 12), peloMat);
  nuca.scale.set(1, mujer ? 0.95 : 0.75, 0.8);
  nuca.position.copy(centro.clone().addScaledVector(fre, -r * 0.28).addScaledVector(arriba, -r * 0.12));
  o.add(nuca);
  cab.attach(nuca);
  // cara: ojos y cejas para que no se vea maniquí
  const ojoMat = new THREE.MeshStandardMaterial({ color: '#1a1210', roughness: 0.3 });
  const blanco = new THREE.MeshStandardMaterial({ color: '#efe8dc', roughness: 0.4 });
  for (const l of [1, -1]) {
    const p = centro.clone().addScaledVector(der, l * r * 0.36).addScaledVector(arriba, -r * 0.18).addScaledVector(fre, r * 0.9);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 12, 8), blanco);
    bl.scale.set(1.2, 0.75, 0.5);
    bl.position.copy(p);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 10, 8), ojoMat);
    pu.position.copy(p.clone().addScaledVector(fre, r * 0.06));
    const ce = new THREE.Mesh(new THREE.BoxGeometry(r * 0.36, r * 0.06, r * 0.06), peloMat);
    ce.position.copy(p.clone().addScaledVector(arriba, r * 0.2).addScaledVector(fre, r * 0.02));
    for (const x of [bl, pu, ce]) {
      o.add(x);
      cab.attach(x);
    }
  }
  if (mujer) {
    // trenza larga con listón
    const tr = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.2, r * 2.1, 4, 10), peloMat);
    tr.position.copy(centro.clone().addScaledVector(fre, -r * 0.95).addScaledVector(arriba, -r * 1.55));
    tr.castShadow = true;
    o.add(tr);
    B('neck_01').attach(tr);
    const lis = new THREE.Mesh(new THREE.TorusGeometry(r * 0.24, r * 0.07, 8, 16), telaMat(tela));
    lis.position.copy(centro.clone().addScaledVector(fre, -r * 0.9).addScaledVector(arriba, -r * 0.35));
    lis.lookAt(lis.position.clone().add(arriba));
    o.add(lis);
    cab.attach(lis);
  } else {
    // banda en la frente
    const banda = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.08, 8, 32), telaMat(tela));
    banda.position.copy(centro.clone().addScaledVector(arriba, -r * 0.05));
    banda.lookAt(banda.position.clone().add(arriba));
    o.add(banda);
    cab.attach(banda);
  }
  return o;
};

export type Carga = 'canasto' | 'cacao' | 'olla' | 'atado' | null;

const Cargamento: React.FC<{ tipo: Carga }> = ({ tipo }) => {
  if (tipo === 'olla')
    return (
      <mesh castShadow position={[0, 0.02, 0]}>
        <sphereGeometry args={[0.17, 18, 12]} />
        <meshStandardMaterial color="#9a4a2a" roughness={0.8} />
      </mesh>
    );
  if (tipo === 'atado')
    return (
      <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.11, 0.32, 4, 10]} />
        <meshStandardMaterial color="#c9b48a" roughness={1} />
      </mesh>
    );
  return (
    <group>
      <mesh castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.17, 18, 1, true]} />
        <meshStandardMaterial color="#b58a4a" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.07, 0]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.18, 16, 10]} />
        <meshStandardMaterial color={tipo === 'cacao' ? '#6a3a22' : '#d0a24a'} roughness={0.85} />
      </mesh>
    </group>
  );
};

/** Una persona animada. t en segundos. */
export const Maya: React.FC<{
  t: number;
  accion: Accion;
  position: [number, number, number];
  giro?: number;
  mujer?: boolean;
  piel?: number;
  ropa?: number;
  escala?: number;
  fase?: number;
  vel?: number;
  ruta?: { a: [number, number]; vel: number };
  carga?: Carga;
  enCabeza?: boolean;
}> = ({ t, accion, position, giro = 0, mujer = false, piel = 0, ropa = 0, escala = 1, fase = 0, vel = 1, ruta, carga = null, enCabeza = false }) => {
  const avanza = useThree((st) => st.advance);
  const L = useGente(() => avanza(performance.now()));
  const inst = useMemo(() => {
    if (!L) return null;
    const o = vestir(mujer ? L.mujer : L.hombre, mujer, piel, ropa);
    const mixer = new THREE.AnimationMixer(o);
    return { o, mixer, acciones: new Map<string, THREE.AnimationAction>() };
  }, [L, mujer, piel, ropa]);
  if (!L || !inst) return null;
  const clip = L.clips.get(accion);
  const tt = (t + fase) * vel;
  if (clip) {
    let a = inst.acciones.get(accion);
    if (!a) {
      a = inst.mixer.clipAction(clip);
      inst.acciones.set(accion, a);
    }
    for (const [n, b] of inst.acciones) b.enabled = n === accion;
    a.play();
    inst.mixer.setTime(tt % clip.duration);
  }
  let x = position[0];
  let z = position[2];
  let rumbo = giro;
  if (ruta) {
    const dx = ruta.a[0] - position[0];
    const dz = ruta.a[1] - position[2];
    const largo = Math.hypot(dx, dz);
    const k = ((t + fase) * ruta.vel) / largo;
    const ida = Math.floor(k) % 2 === 0;
    const f = k - Math.floor(k);
    const p = ida ? f : 1 - f;
    x += dx * p;
    z += dz * p;
    rumbo = Math.atan2(ida ? dx : -dx, ida ? dz : -dz);
  }
  const s = (1.58 * escala * (mujer ? 0.95 : 1)) / (mujer ? L.alto.m : L.alto.h);
  // dónde va la carga: entre las manos, o sobre la cabeza
  let pc: THREE.Vector3 | null = null;
  if (carga) {
    inst.o.updateMatrixWorld(true);
    const inv = inst.o.matrixWorld.clone().invert();
    const w = (n: string) => inst.o.getObjectByName(n)!.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    if (enCabeza) {
      const c = w('Head');
      pc = c.multiplyScalar(s).add(new THREE.Vector3(0, 0.33 * escala, 0));
    } else pc = w('hand_l').add(w('hand_r')).multiplyScalar(0.5 * s);
  }
  return (
    <group position={[x, position[1], z]} rotation={[0, rumbo, 0]}>
      <group scale={[s, s, s]}>
        <primitive object={inst.o} />
      </group>
      {pc && (
        <group position={pc} scale={[escala, escala, escala]}>
          <Cargamento tipo={carga} />
        </group>
      )}
    </group>
  );
};
