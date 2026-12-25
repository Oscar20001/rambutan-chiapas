import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd } from './Naturaleza';
import { NaoVictoria } from './Caballos';
import { Mar, tierraMat } from './Paisaje';
import { FloresYVelas, Tlaloc } from './EscenasMexico';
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

// el Pico de Orizaba visto desde el mar, con la nao entrando a Veracruz (la distancia está comprimida)
const NIVEL_MAR = 1.35;
export const DesdeElMar: React.FC<{ t: number; x: number }> = ({ t, x }) => (
  <group>
    <group rotation={[0, Math.PI / 2, 0]} position={[10.4, NIVEL_MAR, 0]} scale={0.22}>
      <Mar t={t} position={[0, 0, 0]} />
    </group>
    <NaoVictoria t={t} position={[16.2 - 0.9 * x, NIVEL_MAR - 0.11, 0.75]} giro={-Math.PI / 2 - 0.25} escala={0.085} />
  </group>
);
export const camaraMar = (x: number) => ({ pos: new THREE.Vector3(20.6 - 0.9 * x, NIVEL_MAR + 0.75, 2.4 - 1.2 * x), mira: new THREE.Vector3(10, NIVEL_MAR + 1.75, 0.2) });

// ofrendas del Nevado de Toluca: trece cetros ondulados, copal encendido y púas de maguey
const barro = new THREE.MeshStandardMaterial({ color: '#8a4a2c', roughness: 0.9, side: THREE.DoubleSide });
const pua = new THREE.MeshStandardMaterial({ color: '#c9b98a', roughness: 0.6 });
const brasa = new THREE.MeshStandardMaterial({ color: '#2a1208', emissive: '#ff5a14', emissiveIntensity: 1.6 });
const ceniza = new THREE.MeshStandardMaterial({ color: '#5b5550', roughness: 1 });
const petateMat = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 64; i++)
    for (let j = 0; j < 64; j++) {
      const h = (i + j) % 4 < 2;
      const l = 48 + rnd(i * 71 + j * 13) * 14;
      const gr = h ? g.createLinearGradient(0, j * 8, 0, j * 8 + 8) : g.createLinearGradient(i * 8, 0, i * 8 + 8, 0);
      gr.addColorStop(0, `hsl(40,42%,${l - 20}%)`);
      gr.addColorStop(0.5, `hsl(41,46%,${l + 6}%)`);
      gr.addColorStop(1, `hsl(40,42%,${l - 20}%)`);
      g.fillStyle = gr;
      g.fillRect(i * 8, j * 8, 8, 8);
    }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 });
};
// cetro en forma de rayo: mango recto y cuerpo quebrado, tallado en una tabla
export const cetroGeo = (() => {
  const eje = [[0, -0.27], [0, -0.06], [0.032, 0.0], [-0.03, 0.065], [0.03, 0.13], [-0.026, 0.195], [0.0, 0.29]];
  const w = [0.013, 0.014, 0.02, 0.021, 0.02, 0.017, 0.001];
  const f = new THREE.Shape();
  eje.forEach(([x, y], k) => (k ? f.lineTo(x - w[k], y - (k > 1 && k < 6 ? 0.008 : 0)) : f.moveTo(x - w[k], y)));
  for (let k = eje.length - 1; k >= 0; k--) f.lineTo(eje[k][0] + w[k], eje[k][1] + (k > 1 && k < 6 ? 0.008 : 0));
  return new THREE.ExtrudeGeometry(f, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3 }).rotateX(-Math.PI / 2);
})();
export const vetas = () => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6b4a30';
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(${i % 3 ? '34,20,12' : '150,112,76'},${0.12 + rnd(i) * 0.3})`;
    g.lineWidth = 0.6 + rnd(i * 3) * 2.2;
    const x = rnd(i * 7) * 256;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (rnd(i * 5) - 0.5) * 26, 170, x + (rnd(i * 11) - 0.5) * 26, 340, x, 512);
    g.stroke();
  }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(5, 2);
  return new THREE.MeshStandardMaterial({ map: tx, bumpMap: tx, bumpScale: 0.6, roughness: 0.85 });
};
/** `que`: 'tlaloc' pone la olla de Tláloc detrás; 'hoy' cambia los cetros por flores y velas */
export const Ofrendas: React.FC<{ s: Sitio; t: number; nube: THREE.Texture | null; piedra: THREE.Texture; que?: 'tlaloc' | 'hoy' }> = ({ s, t, nube, piedra, que }) => {
  const p = useMemo(() => {
    const q = s.punto(0.488, 0.521);
    for (const a of [-0.55, 0, 0.55]) for (const b of [-0.35, 0, 0.35]) q.y = Math.max(q.y, s.altura(q.x + a, q.z + b));
    return q;
  }, [s]);
  const petate = useMemo(petateMat, []);
  const madera = useMemo(vetas, []);
  const losa = useMemo(() => new THREE.MeshStandardMaterial({ map: piedra, bumpMap: piedra, bumpScale: 1.5, color: '#b5a48d', roughness: 1, envMapIntensity: 0.1 }), [piedra]);
  const losaGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.8, 0.9, 0.5, 64, 6);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const an = Math.atan2(a.getZ(i), a.getX(i));
      const f = 1 + 0.07 * Math.sin(an * 3 + 1) + 0.04 * Math.sin(an * 7) + 0.02 * Math.sin(an * 17 + a.getY(i) * 9);
      a.setX(i, a.getX(i) * f);
      a.setZ(i, a.getZ(i) * f * 0.72);
    }
    const uv = g.attributes.uv;
    for (let i = 0; i < a.count; i++) uv.setXY(i, a.getX(i) * 0.7 + a.getY(i) * 0.5, a.getZ(i) * 0.7 + a.getY(i) * 0.9);
    g.computeVertexNormals();
    return g;
  }, []);
  const cuenco = useMemo(() => new THREE.LatheGeometry([[0.0, 0], [0.05, 0], [0.055, 0.03], [0.1, 0.07], [0.115, 0.12], [0.105, 0.12], [0.09, 0.075], [0, 0.06]].map(([a, b]) => new THREE.Vector2(a, b)), 40), []);
  return (
    <group position={p}>
      <mesh geometry={losaGeo} material={losa} position={[0, -0.23, 0]} castShadow receiveShadow />
      <mesh position={[0, 0.028, 0.06]} material={petate} castShadow receiveShadow>
        <boxGeometry args={[1.18, 0.012, 0.62]} />
      </mesh>
      {que === 'hoy' && <FloresYVelas t={t} />}
      {que === 'tlaloc' && <Tlaloc position={[0.06, 0.01, -0.36]} alto={0.86} />}
      {que !== 'hoy' && Array.from({ length: 13 }, (_, i) => (
        <mesh key={i} geometry={cetroGeo} material={madera} position={[(i - 6) * 0.083, 0.04, 0.08 + (rnd(i * 3) - 0.5) * 0.03]} rotation={[0, (rnd(i * 7) - 0.5) * 0.12, 0]} castShadow receiveShadow />
      ))}
      <group position={[-0.36, 0.02, -0.38]}>
        <mesh geometry={cuenco} material={barro} castShadow receiveShadow />
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} material={i % 3 ? brasa : ceniza} position={[Math.cos(i * 2.4) * 0.05, 0.088 + rnd(i) * 0.012, Math.sin(i * 2.4) * 0.05]} rotation={[i, i * 2, 0]} scale={0.024}>
            <dodecahedronGeometry />
          </mesh>
        ))}
        {nube &&
          Array.from({ length: 34 }, (_, i) => {
            const l = (t / 4.2 + i / 34) % 1;
            const e = 0.07 + l * 0.34;
            return (
              <sprite key={i} position={[Math.sin(l * 6 + t * 0.6) * 0.05 * l * 2 + l * l * 0.22, 0.12 + l * 1.15, Math.cos(l * 5 + i) * 0.03 * l]} scale={[e, e * 1.25, 1]}>
                <spriteMaterial map={nube} color="#e9ecef" transparent opacity={0.6 * Math.min(1, l * 8) * (1 - l)} depthWrite={false} rotation={rnd(i * 13) * 6 + l * 1.5} />
              </sprite>
            );
          })}
      </group>
      {que !== 'hoy' && Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} material={pua} position={[(que ? 0.36 : 0.22) + rnd(i * 3) * 0.3, 0.04, -0.4 + rnd(i * 5) * 0.12]} rotation={[Math.PI / 2, 0, rnd(i * 9) * 3]} castShadow>
          <coneGeometry args={[0.008, 0.11, 8]} />
        </mesh>
      ))}
    </group>
  );
};

// el semáforo de alerta volcánica del Popocatépetl, en amarillo
const LUCES: [string, string][] = [['#4a0f0b', '#ff2a1a'], ['#ffc21a', '#ffb000'], ['#0c3a1a', '#20d060']];
export const Semaforo: React.FC<{ s: Sitio; t: number }> = ({ s, t }) => {
  const p = useMemo(() => s.punto(0.72, 0.66), [s]);
  const negro = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#1b1d1f', roughness: 0.45, clearcoat: 0.4, side: THREE.DoubleSide }), []);
  const late = 0.75 + 0.25 * Math.sin(t * 3.2);
  return (
    <group position={p} rotation={[0, Math.atan2(3, 2.3), 0]}>
      <Caja p={[0, 0.02, 0]} s={[0.34, 0.12, 0.34]} m={concreto} />
      <mesh position={[0, 0.45, 0]} material={metal} castShadow>
        <cylinderGeometry args={[0.032, 0.04, 0.9, 20]} />
      </mesh>
      <mesh position={[0, 1.26, 0]} material={negro} castShadow receiveShadow>
        <boxGeometry args={[0.36, 0.98, 0.2]} />
      </mesh>
      {LUCES.map(([c, e], i) => (
        <group key={i} position={[0, 1.56 - i * 0.3, 0.1]}>
          <mesh scale={[1, 1, 0.35]}>
            <sphereGeometry args={[0.115, 36, 24]} />
            <meshPhysicalMaterial color={c} emissive={e} emissiveIntensity={i === 1 ? 1.5 * late : 0} roughness={0.25} clearcoat={0.8} />
          </mesh>
          {/* visera */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.075]} material={negro} castShadow>
            <cylinderGeometry args={[0.133, 0.133, 0.16, 36, 1, true, Math.PI * 0.55, Math.PI * 0.9]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// la torre de San Juan Parangaricutiro, de pie entre la lava del Parícutin
export const IglesiaSanJuan: React.FC<{ s: Sitio; piedra: THREE.Texture }> = ({ s, piedra }) => {
  const p = useMemo(() => s.punto(0.46, 0.167), [s]);
  const muro = useMemo(() => {
    const t = piedra.clone();
    t.repeat.set(0.9, 0.9);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.4, color: '#c3b19a', roughness: 1, envMapIntensity: 0.1 });
  }, [piedra]);
  const hueco = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0c0a09', roughness: 1 }), []);
  const lava = useMemo(() => new THREE.MeshStandardMaterial({ map: piedra, color: '#4d4542', roughness: 1, envMapIntensity: 0.08, flatShading: true }), [piedra]);
  const rocas = useMemo(() => {
    // bloques de lava "aa": piedras quebradas, más altas lejos de la torre
    const g: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 3200; i++) {
      const a = rnd(i * 3) * 6.283;
      const d = 0.2 + Math.sqrt(rnd(i * 5)) * 2.6;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (Math.abs(x) < 0.34 && z < 0.95 && z > -0.36) continue;
      const e = (0.035 + 0.075 * Math.pow(rnd(i * 7), 2)) * (0.8 + 0.25 * d);
      const b = new THREE.IcosahedronGeometry(e, 1);
      const q = b.attributes.position;
      for (let j = 0; j < q.count; j++) {
        const k = 0.72 + 0.5 * rnd(Math.round(q.getX(j) * 900) * 3.1 + Math.round(q.getY(j) * 900) * 7.7 + Math.round(q.getZ(j) * 900) * 1.3 + i);
        q.setXYZ(j, q.getX(j) * k, q.getY(j) * k, q.getZ(j) * k);
      }
      g.push(b.translate(x, s.altura(p.x + x, p.z + z) - p.y + e * 0.2 + 0.05 * rnd(i * 11), z));
    }
    const m = mergeGeometries(g);
    m.computeVertexNormals();
    return m;
  }, [s]);
  const C: React.FC<{ q: [number, number, number]; e: [number, number, number]; m?: THREE.Material }> = ({ q, e, m = muro }) => {
    const g = useMemo(() => {
      const b = new THREE.BoxGeometry(...e);
      const u = b.attributes.uv;
      const n = b.attributes.normal;
      const a = b.attributes.position;
      for (let i = 0; i < u.count; i++) u.setXY(i, Math.abs(n.getX(i)) > 0.5 ? a.getZ(i) + q[2] : a.getX(i) + q[0], Math.abs(n.getY(i)) > 0.5 ? a.getZ(i) : a.getY(i) + q[1]);
      return b;
    }, []);
    return <mesh geometry={g} position={q} material={m} castShadow receiveShadow />;
  };
  const arco = (x: number, y: number, z: number, w: number, h: number, giro = 0) => (
    <group position={[x, y, z]} rotation={[0, giro, 0]}>
      <mesh material={hueco}>
        <boxGeometry args={[w, h, 0.012]} />
      </mesh>
      <mesh material={hueco} position={[0, h / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[w / 2, w / 2, 0.012, 28]} />
      </mesh>
    </group>
  );
  return (
    <group position={p}>
      <mesh geometry={rocas} material={lava} castShadow receiveShadow />
      {/* fachada y torre miran al norte, hacia la cámara */}
      <C q={[0, 0.32, -0.12]} e={[0.62, 0.7, 0.14]} />
      <C q={[0, 0.69, -0.12]} e={[0.68, 0.035, 0.19]} />
      {arco(0, 0.18, -0.194, 0.17, 0.34)}
      {arco(0, 0.54, -0.194, 0.09, 0.1)}
      {[-0.17, 0.17].map((x) => <C key={x} q={[x, 0.34, -0.2]} e={[0.035, 0.66, 0.03]} />)}
      <C q={[-0.44, 0.42, -0.1]} e={[0.3, 0.9, 0.3]} />
      <C q={[-0.44, 0.88, -0.1]} e={[0.35, 0.035, 0.35]} />
      <C q={[-0.44, 1.04, -0.1]} e={[0.26, 0.3, 0.26]} />
      <C q={[-0.44, 1.2, -0.1]} e={[0.31, 0.03, 0.31]} />
      <C q={[-0.44, 1.29, -0.1]} e={[0.19, 0.17, 0.19]} />
      <C q={[-0.44, 1.385, -0.1]} e={[0.23, 0.025, 0.23]} />
      <mesh position={[-0.44, 1.44, -0.1]} rotation={[0, Math.PI / 4, 0]} material={muro} castShadow>
        <coneGeometry args={[0.12, 0.12, 4]} />
      </mesh>
      {arco(-0.44, 1.03, -0.235, 0.09, 0.13)}
      {arco(-0.575, 1.03, -0.1, 0.09, 0.13, Math.PI / 2)}
      {arco(-0.305, 1.03, -0.1, 0.09, 0.13, Math.PI / 2)}
      {arco(-0.44, 1.28, -0.2, 0.06, 0.07)}
      {arco(-0.44, 0.62, -0.254, 0.06, 0.09)}
      {/* la otra torre quedó a medias */}
      <C q={[0.42, 0.3, -0.1]} e={[0.26, 0.6, 0.28]} />
      <C q={[0.38, 0.63, -0.1]} e={[0.16, 0.1, 0.24]} />
    </group>
  );
};
