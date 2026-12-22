import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd } from './Naturaleza';
import { tierraMat } from './Paisaje';
import type { Sitio } from './Lugares';

// Lo que la voz menciona en "México desde el cielo": teleférico del Cerro de la Silla, agaves de Tequila y el Chepe.
// Van más grandes que en la realidad para que se vean sobre la maqueta.

const metal = new THREE.MeshStandardMaterial({ color: '#8b9298', roughness: 0.45, metalness: 0.7 });
const concreto = new THREE.MeshStandardMaterial({ color: '#a8a298', roughness: 0.95 });
const vidrio = new THREE.MeshStandardMaterial({ color: '#16232c', roughness: 0.12, metalness: 0.4, envMapIntensity: 0.9 });
const Caja: React.FC<{ p: [number, number, number]; s: [number, number, number]; m: THREE.Material }> = ({ p, s, m }) => (
  <mesh position={p} scale={s} material={m} castShadow receiveShadow>
    <boxGeometry />
  </mesh>
);
const entre = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  const c = a.clone().add(b).multiplyScalar(0.5);
  return g.translate(c.x, c.y, c.z);
};

const TORRES: [number, number, number][] = [[0.44, 0.31, 0.7], [0.462, 0.37, 1.15], [0.485, 0.43, 1.15], [0.502, 0.485, 0.6]];
const cabina = new THREE.MeshPhysicalMaterial({ color: '#c8402c', roughness: 0.35, clearcoat: 0.7 });
export const Teleferico: React.FC<{ s: Sitio; t: number; x: number }> = ({ s, t, x }) => {
  const { cables, postes, curva } = useMemo(() => {
    const pies = TORRES.map(([u, v]) => s.punto(u, v));
    const puntas = pies.map((p, i) => p.clone().add(new THREE.Vector3(0, TORRES[i][2], 0)));
    const lado = puntas[3].clone().sub(puntas[0]).setY(0).normalize().cross(new THREE.Vector3(0, 1, 0)).multiplyScalar(0.13);
    const pts: THREE.Vector3[] = [];
    puntas.slice(1).forEach((b, i) => {
      for (let j = i ? 1 : 0; j <= 12; j++) {
        const p = puntas[i].clone().lerp(b, j / 12);
        p.y -= 0.07 * 4 * (j / 12) * (1 - j / 12);
        pts.push(p);
      }
    });
    const linea = (q: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().addScaledVector(lado, q))), 160, 0.009, 6);
    const palos = pies.flatMap((p, i) => {
      const r = 0.1;
      const esq = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => new THREE.Vector3(p.x + a, s.altura(p.x + a, p.z + b) - 0.05, p.z + b));
      const alto = esq.map((e) => puntas[i].clone().add(new THREE.Vector3((e.x - p.x) * 0.3, 0, (e.z - p.z) * 0.3)));
      const g = esq.map((e, j) => entre(e, alto[j], 0.013));
      for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) g.push(entre(esq[j].clone().lerp(alto[j], k / 4), esq[(j + 1) % 4].clone().lerp(alto[(j + 1) % 4], (k + 1) / 4), 0.007));
      g.push(entre(puntas[i].clone().addScaledVector(lado, -1.3), puntas[i].clone().addScaledVector(lado, 1.3), 0.02));
      return g;
    });
    return { cables: mergeGeometries([linea(1), linea(-1)]), postes: mergeGeometries(palos), curva: new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(lado))) };
  }, [s]);
  const b = curva.getPointAt(0.42 + 0.3 * x);
  const d = curva.getTangentAt(0.42 + 0.3 * x);
  const est = s.punto(TORRES[3][0], TORRES[3][1] + 0.012);
  return (
    <group>
      <mesh geometry={cables} material={metal} />
      <mesh geometry={postes} material={metal} castShadow />
      <group position={b} rotation={[0, Math.atan2(d.x, d.z), 0]}>
        <group rotation={[0, 0, Math.sin(t * 1.3) * 0.05]}>
          <Caja p={[0, 0.0, 0]} s={[0.03, 0.035, 0.16]} m={metal} />
          <Caja p={[0, -0.13, 0]} s={[0.016, 0.26, 0.016]} m={metal} />
          <Caja p={[0, -0.27, 0]} s={[0.26, 0.03, 0.4]} m={concreto} />
          <Caja p={[0, -0.35, 0]} s={[0.24, 0.14, 0.38]} m={vidrio} />
          <Caja p={[0, -0.46, 0]} s={[0.26, 0.12, 0.4]} m={cabina} />
          {[-0.19, -0.06, 0.06, 0.19].flatMap((z) => [-0.122, 0.122].map((a) => <Caja key={`${z}${a}`} p={[a, -0.35, z]} s={[0.014, 0.15, 0.018]} m={cabina} />))}
        </group>
      </group>
      {/* la estación que quedó arriba */}
      <group position={est}>
        <Caja p={[0, 0.1, 0]} s={[0.5, 0.4, 0.34]} m={concreto} />
        <Caja p={[0, 0.32, -0.04]} s={[0.6, 0.045, 0.5]} m={concreto} />
        <Caja p={[0, 0.16, -0.172]} s={[0.34, 0.17, 0.01]} m={vidrio} />
      </group>
    </group>
  );
};

// penca de agave: hoja gruesa, acanalada y terminada en espina
const agaveGeo = (() => {
  const hojas: THREE.BufferGeometry[] = [];
  const N = 46;
  for (let i = 0; i < N; i++) {
    const f = i / N; // 0 = centro, 1 = afuera
    const g = new THREE.PlaneGeometry(1, 1, 4, 8);
    const p = g.attributes.position;
    const col: number[] = [];
    const largo = 0.8 + 0.25 * rnd(i * 3 + 1);
    const sube = 1.42 - f * 1.15 + (rnd(i * 7) - 0.5) * 0.12;
    for (let j = 0; j < p.count; j++) {
      const a = p.getX(j) * 2;
      const l = p.getY(j) + 0.5;
      const w = 0.062 * (0.75 + 0.8 * l) * Math.pow(1 - l, 0.55) + 0.001;
      const e = sube - 0.12 * l * l;
      const hondo = a * a * 0.03 * (1 - l * 0.6);
      p.setXYZ(j, a * w, Math.sin(e) * largo * l + hondo * Math.cos(e), Math.cos(e) * largo * l + 0.05 - hondo * Math.sin(e));
      const luz = (0.42 + 0.5 * l + 0.1 * rnd(i * 5)) * (1 - 0.12 * Math.abs(a));
      const c = l > 0.97 ? [0.2, 0.09, 0.05] : [0.3 * luz, 0.5 * luz, 0.49 * luz];
      col.push(...c);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.rotateY(i * 2.39996);
    hojas.push(g);
  }
  const g = mergeGeometries(hojas);
  g.computeVertexNormals();
  return g;
})();
const agaveMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.35 });
const CAMPO: [number, number] = [0.83, 0.17];
const ESC = 0.13;
export const Agaves: React.FC<{ s: Sitio }> = ({ s }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const c = useMemo(() => s.punto(...CAMPO), [s]);
  const ang = useMemo(() => Math.atan2((0.5 - CAMPO[0]) * 1, (0.48 - CAMPO[1]) * 1), []);
  const suelo = useMemo(() => {
    const g = new THREE.PlaneGeometry(74, 74, 90, 90);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, (s.altura(c.x + p.getX(i) * ESC, c.z - p.getY(i) * ESC) - c.y) / ESC + 0.12);
    g.computeVertexNormals();
    return g;
  }, [s]);
  const tierra = useMemo(() => tierraMat(74, 74, '#9a6f56'), []);
  const n = 31 * 45;
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = ((i % 31) - 15) * 0.31 + (rnd(i * 3) - 0.5) * 0.04;
      const b = (Math.floor(i / 31) - 22) * 0.21 + (rnd(i * 5) - 0.5) * 0.05;
      const x = c.x + a * Math.cos(ang) + b * Math.sin(ang);
      const z = c.z - a * Math.sin(ang) + b * Math.cos(ang);
      o.position.set(x, s.altura(x, z) + 0.012, z);
      o.rotation.set((rnd(i) - 0.5) * 0.12, rnd(i * 11) * 6.28, (rnd(i * 2) - 0.5) * 0.12);
      o.scale.setScalar(0.155 * (0.8 + 0.4 * rnd(i * 9)));
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [s]);
  return (
    <group>
      <mesh geometry={suelo} material={tierra} position={c} scale={ESC} rotation={[-Math.PI / 2, 0, 0]} receiveShadow />
      <instancedMesh ref={ref} args={[agaveGeo, agaveMat, n]} castShadow receiveShadow />
    </group>
  );
};

// el Chepe: vía por el borde del cañón, con viaductos donde el terreno baja
const VIA: [number, number][] = [[0.3, 0.76], [0.33, 0.7], [0.355, 0.62], [0.35, 0.54], [0.365, 0.46], [0.36, 0.38], [0.37, 0.3], [0.35, 0.22]];
const rojoTren = new THREE.MeshPhysicalMaterial({ color: '#b3271f', roughness: 0.35, clearcoat: 0.6 });
const azulTren = new THREE.MeshPhysicalMaterial({ color: '#1d3f73', roughness: 0.35, clearcoat: 0.6 });
const blanco = new THREE.MeshPhysicalMaterial({ color: '#d9d6cc', roughness: 0.4, clearcoat: 0.4 });
const balasto = new THREE.MeshStandardMaterial({ color: '#6b6158', roughness: 1 });
export const Chepe: React.FC<{ s: Sitio; x: number }> = ({ s, x }) => {
  const { curva, via, rieles, pilares } = useMemo(() => {
    const plano = new THREE.CatmullRomCurve3(VIA.map(([u, v]) => s.punto(u, v).setY(0)));
    const M = 220;
    const pts = Array.from({ length: M + 1 }, (_, i) => plano.getPointAt(i / M));
    const suelo = pts.map((p) => s.altura(p.x, p.z));
    // la vía sube y baja suave y nunca queda enterrada
    let y = suelo.map((_, i) => Math.max(...suelo.slice(Math.max(0, i - 12), i + 13)));
    for (let r = 0; r < 3; r++) y = y.map((_, i) => { const w = y.slice(Math.max(0, i - 10), i + 11); return w.reduce((a, b) => a + b, 0) / w.length; });
    pts.forEach((p, i) => p.setY(Math.max(y[i], suelo[i]) + 0.05));
    const curva = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 5 === 0));
    const cinta = (lado: number, w: number, h: number) => {
      const forma = new THREE.Shape([[-h, lado - w], [0, lado - w], [0, lado + w], [-h, lado + w]].map(([a, b]) => new THREE.Vector2(-a, b)));
      const f = curva.computeFrenetFrames(1);
      void f;
      const ver: number[] = [];
      const idx: number[] = [];
      const K = 500;
      for (let i = 0; i <= K; i++) {
        const p = curva.getPointAt(i / K);
        const d = curva.getTangentAt(i / K);
        const n = new THREE.Vector3(-d.z, 0, d.x).normalize();
        forma.getPoints().slice(0, 4).forEach((q) => ver.push(p.x + n.x * q.y, p.y - q.x, p.z + n.z * q.y));
        if (i) for (let j = 0; j < 4; j++) { const a = (i - 1) * 4 + j; const b = (i - 1) * 4 + ((j + 1) % 4); idx.push(a, b, a + 4, b, b + 4, a + 4); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(ver, 3));
      g.setIndex(idx);
      const q = g.toNonIndexed();
      q.computeVertexNormals();
      return q;
    };
    const rieles = mergeGeometries([cinta(-0.036, 0.004, -0.012), cinta(0.036, 0.004, -0.012)]);
    const pil: THREE.BufferGeometry[] = [];
    for (let i = 0; i <= 60; i++) {
      const p = curva.getPointAt(i / 60);
      const h = p.y - s.altura(p.x, p.z);
      if (h > 0.12) pil.push(entre(new THREE.Vector3(p.x, p.y - h - 0.1, p.z), p.clone().add(new THREE.Vector3(0, -0.03, 0)), 0.035));
    }
    return { curva, via: cinta(0, 0.085, 0.04), rieles, pilares: pil.length ? mergeGeometries(pil) : null };
  }, [s]);
  const L = curva.getLength();
  const cabeza = 0.42 + 0.26 * x;
  return (
    <group>
      <mesh geometry={via} receiveShadow castShadow>
        <meshStandardMaterial color="#6b6158" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={rieles}>
        <meshStandardMaterial color="#9a938a" roughness={0.35} metalness={0.8} side={THREE.DoubleSide} />
      </mesh>
      {pilares && <mesh geometry={pilares} material={concreto} castShadow receiveShadow />}
      {Array.from({ length: 6 }, (_, i) => {
        const u = Math.min(1, Math.max(0, cabeza - (i * 0.475) / L));
        const p = curva.getPointAt(u);
        const d = curva.getTangentAt(u);
        const m = i === 0 ? rojoTren : azulTren;
        return (
          <group key={i} position={[p.x, p.y + 0.012, p.z]} rotation={[-Math.asin(d.y), Math.atan2(d.x, d.z), 0, 'YXZ']}>
            <Caja p={[0, 0.02, 0]} s={[0.09, 0.03, 0.4]} m={balasto} />
            <Caja p={[0, 0.075, i === 0 ? -0.03 : 0]} s={[0.115, 0.09, i === 0 ? 0.38 : 0.44]} m={m} />
            {i === 0 && <Caja p={[0, 0.055, 0.19]} s={[0.1, 0.05, 0.07]} m={m} />}
            <Caja p={[0, 0.105, i === 0 ? -0.03 : 0]} s={[0.118, 0.03, i === 0 ? 0.34 : 0.41]} m={vidrio} />
            {i > 0 && [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].map((z) => <Caja key={z} p={[0, 0.105, z]} s={[0.12, 0.031, 0.012]} m={m} />)}
            <Caja p={[0, 0.126, i === 0 ? -0.03 : 0]} s={[0.105, 0.016, i === 0 ? 0.37 : 0.43]} m={blanco} />
            <Caja p={[0, 0.06, i === 0 ? -0.03 : 0]} s={[0.118, 0.012, i === 0 ? 0.38 : 0.44]} m={blanco} />
          </group>
        );
      })}
    </group>
  );
};
export const camaraChepe = (s: Sitio, x: number) => {
  // desde el vacío del cañón, acompañando a la máquina
  const plano = new THREE.CatmullRomCurve3(VIA.map(([u, v]) => s.punto(u, v).setY(0)));
  const b = plano.getPointAt(0.41 + 0.26 * x);
  const mira = new THREE.Vector3(b.x, s.altura(b.x, b.z) + 0.25, b.z);
  const pos = mira.clone().add(new THREE.Vector3(2.3 - 0.3 * x, 0.95, -1.7));
  pos.y = Math.max(pos.y, s.altura(pos.x, pos.z) + 0.5);
  return { pos, mira };
};
