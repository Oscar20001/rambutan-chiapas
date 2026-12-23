import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Tronco } from './ModelosReales';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Rambutan, piezasFruta } from './Anuncio3D';
import { conViento, relojViento } from './Realismo';

// Racimo colgando de su ramita con hojas, y árbol de rambután con varios racimos.
// Hecho a partir de fotos de referencia: hojas elípticas verde oscuro y brillantes, ramitas cafés, frutas apretadas.

const rnd = (s: number) => {
  const x = Math.sin(s * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
};

// hoja elíptica con punta, doblada en la nervadura
export const hojaGeo = (() => {
  const f = new THREE.Shape();
  f.moveTo(0, 0);
  f.bezierCurveTo(0.32, 0.25, 0.36, 0.95, 0, 1.45);
  f.bezierCurveTo(-0.36, 0.95, -0.32, 0.25, 0, 0);
  const g = new THREE.ShapeGeometry(f, 6);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    pos.setZ(i, Math.abs(x) * 0.35 - Math.pow(y / 1.45, 2) * 0.25);
  }
  g.computeVertexNormals();
  return g;
})();
// nervaduras y tono desigual de la hoja (antes era un verde liso que brillaba como metal)
const hojaTex = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#d4dcc8';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${rnd(i) < 0.5 ? '90,110,60' : '250,255,225'},0.07)`;
    g.beginPath();
    g.arc(rnd(i * 2.1) * 256, rnd(i * 3.3) * 256, 3 + rnd(i * 4.7) * 12, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(255,255,215,0.75)';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(128, 0);
  g.lineTo(128, 256);
  g.stroke();
  g.lineWidth = 2.5;
  for (let y = 10; y < 256; y += 22)
    for (const l of [-1, 1]) {
      g.beginPath();
      g.moveTo(128, y);
      g.quadraticCurveTo(128 + l * 60, y - 14, 128 + l * 120, y - 44);
      g.stroke();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  // la forma usa sus coordenadas como UV: x de -0.29 a 0.29, y de 0 a 1.45
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.7, 0.69);
  t.offset.set(0.5, 0);
  t.anisotropy = 4;
  return t;
})();
export const hojaMat = conViento(new THREE.MeshStandardMaterial({ color: '#4f8a3a', map: hojaTex, roughness: 0.5, side: THREE.DoubleSide }), 0.05, 'hoja', 2.2);
const ramaMat = new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.85 });

const Tallo: React.FC<{ de: THREE.Vector3; a: THREE.Vector3; r?: number }> = ({ de, a, r = 0.025 }) => {
  const geo = useMemo(() => {
    const medio = de.clone().lerp(a, 0.5).add(new THREE.Vector3(0, 0.08, 0));
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(de, medio, a), 8, r, 5, false);
  }, [de, a, r]);
  return <mesh geometry={geo} material={ramaMat} />;
};

// posiciones de las frutas en un racimo colgante (en forma de cono invertido)
const lugaresRacimo = (n: number, semilla: number) => {
  const l: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const capa = Math.floor(i / 5);
    const a = (i % 5) * 1.257 + capa * 0.6 + rnd(i + semilla) * 0.4;
    const r = 0.55 - capa * 0.12 + rnd(i * 2 + semilla) * 0.12;
    l.push(new THREE.Vector3(Math.cos(a) * r, -0.9 - capa * 0.42 + rnd(i * 3 + semilla) * 0.15, Math.sin(a) * r));
  }
  return l;
};

export const Racimo: React.FC<{ n?: number; semilla?: number; pelos?: number; position?: [number, number, number]; rotation?: [number, number, number]; escala?: number; hojas?: boolean }> = ({
  n = 13,
  semilla = 1,
  pelos = 260,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  escala = 1,
  hojas = true,
}) => {
  const lugares = useMemo(() => lugaresRacimo(n, semilla), [n, semilla]);
  const nudo = new THREE.Vector3(0, -0.35, 0);
  return (
    <group position={position} rotation={rotation} scale={escala}>
      {/* ramita principal */}
      <Tallo de={new THREE.Vector3(0, 1.3, 0)} a={nudo} r={0.05} />
      {lugares.map((p, i) => (
        <group key={i}>
          <Tallo de={nudo} a={p.clone().add(new THREE.Vector3(0, 0.3, 0))} r={0.02} />
          <Rambutan semilla={semilla * 31 + i} pelos={pelos} escala={0.3} position={[p.x, p.y, p.z]} rotation={[rnd(i) * 3, rnd(i * 5) * 3, 0]} />
        </group>
      ))}
      {hojas &&
        [-1, 1].map((lado) => (
          <mesh key={lado} geometry={hojaGeo} material={hojaMat} position={[lado * 0.08, 0.2, 0.05]} rotation={[0.3, lado * 0.4, lado * -1.05]} scale={0.95} />
        ))}
    </group>
  );
};

// Los racimos de los árboles tupidos: cuatro racimos distintos, cada uno en una sola malla que se repite por toda la copa.
// Antes cada fruta era una malla aparte (miles por toma): llenaba la memoria y hacía lento el video.
const VARIANTES = 4;
let racimosJuntos: THREE.BufferGeometry[] | null = null;
const traeRacimos = () =>
  (racimosJuntos ??= Array.from({ length: VARIANTES }, (_, v) => {
    const semilla = v + 3;
    const limpia = (g: THREE.BufferGeometry, m?: THREE.Matrix4, color?: string) => {
      const n = g.clone();
      for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'color'].includes(k)) n.deleteAttribute(k);
      if (color) {
        const c = new THREE.Color(color);
        n.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
      }
      return m ? n.applyMatrix4(m) : n;
    };
    const tallo = (de: THREE.Vector3, a: THREE.Vector3, r: number) =>
      limpia(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(de, de.clone().lerp(a, 0.5).add(new THREE.Vector3(0, 0.08, 0)), a), 6, r, 5, false), undefined, '#7a5a3a');
    const nudo = new THREE.Vector3(0, -0.35, 0);
    const piezas = [tallo(new THREE.Vector3(0, 1.3, 0), nudo, 0.05)];
    lugaresRacimo(11, semilla).forEach((p, i) => {
      const m = new THREE.Matrix4().compose(p.clone(), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(i) * 3, rnd(i * 5) * 3, 0)), new THREE.Vector3(0.3, 0.3, 0.3));
      piezas.push(tallo(nudo, p.clone().add(new THREE.Vector3(0, 0.3, 0)), 0.02));
      piezas.push(...piezasFruta(semilla * 31 + i, 70).map((g) => limpia(g, m)));
    });
    return mergeGeometries(piezas)!;
  }));
const racimoMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 });
const Racimos: React.FC<{ lugares: THREE.Vector3[]; fase: number }> = ({ lugares, fase }) => {
  const mallas = useMemo(
    () =>
      traeRacimos().map((g, v) => {
        const m = new THREE.InstancedMesh(g, racimoMat, Math.ceil((lugares.length - v) / VARIANTES));
        m.frustumCulled = false;
        return m;
      }),
    [lugares],
  );
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Vector3(0.42, 0.42, 0.42);
  lugares.forEach((p, i) => {
    const v = relojViento.value * 1.6 + i * 1.7 + fase;
    q.setFromEuler(new THREE.Euler(Math.sin(v) * 0.06, -Math.atan2(p.z, p.x), Math.cos(v * 0.8) * 0.07));
    mallas[i % VARIANTES].setMatrixAt(Math.floor(i / VARIANTES), m4.compose(p, q, e));
  });
  for (const m of mallas) m.instanceMatrix.needsUpdate = true;
  return (
    <>
      {mallas.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
};

// árbol: tronco, ramas y copa hecha de muchas hojas, con racimos colgando por fuera
const N_HOJAS = 9000;
/** centros de la copa tupida: los primeros son los de siempre y los demás tapan los huecos de arriba y del frente */
const TUPIDA: [number, number, number][] = [[0, 4.6, 0], [-1.6, 4.0, 0.4], [1.6, 4.1, -0.3], [0.3, 5.5, -0.4], [-0.6, 4.3, 1.4], [0.9, 4.0, 1.2], [0.2, 4.2, -1.5], [-0.9, 5.1, 0.2], [0.15, 4.9, 1.05], [-1.35, 4.7, 0.8], [1.35, 4.75, 0.7], [0.8, 5.1, 0.3]];
const sombraCopa = new THREE.MeshStandardMaterial({ color: '#1d3313', roughness: 1, envMapIntensity: 0.4 });
export const Arbol: React.FC<{ position?: [number, number, number]; racimos?: number; escala?: number; frente?: boolean; tupido?: boolean }> = ({ position = [0, 0, 0], racimos = 7, escala = 1, frente = false, tupido = false }) => {
  const copa = useMemo(() => {
    const total = tupido ? 15000 : N_HOJAS;
    const m = new THREE.InstancedMesh(hojaGeo, hojaMat, total);
    const centros = tupido ? TUPIDA.map((c) => new THREE.Vector3(...c)) : [new THREE.Vector3(0, 4.6, 0), new THREE.Vector3(-1.6, 4.0, 0.4), new THREE.Vector3(1.6, 4.1, -0.3), new THREE.Vector3(0.3, 5.6, -0.4), new THREE.Vector3(-0.6, 4.3, 1.4), new THREE.Vector3(0.9, 4.0, 1.2)];
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const q2 = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < total; i++) {
      const c = centros[i % centros.length];
      const d = new THREE.Vector3(rnd(i) - 0.5, rnd(i * 2) - 0.5, rnd(i * 3) - 0.5).normalize();
      // más hojas en la orilla de la copa, algunas adentro
      const r = 0.55 + Math.pow(rnd(i * 4), 0.35) * 1.15;
      const p = c.clone().add(d.clone().multiplyScalar(r));
      // la hoja apunta hacia afuera y cuelga un poco, girada sobre su nervadura
      const afuera = d.clone().add(new THREE.Vector3(0, -0.55 - rnd(i * 5) * 0.4, 0)).normalize();
      q.setFromUnitVectors(up, afuera);
      q2.setFromAxisAngle(afuera, rnd(i * 6) * Math.PI * 2);
      q.premultiply(q2);
      const s = 0.13 + rnd(i * 8) * 0.09;
      mat.compose(p, q, new THREE.Vector3(s, s, s));
      m.setMatrixAt(i, mat);
      m.setColorAt(i, new THREE.Color().setHSL(0.26 + rnd(i * 9) * 0.06, 0.45 + rnd(i * 11) * 0.15, 0.13 + rnd(i * 10) * 0.14 + (p.y - 4) * 0.02));
    }
    return m;
  }, [tupido]);
  const lugares = useMemo(
    () =>
      Array.from({ length: racimos }, (_, i) => {
        if (tupido) {
          // en espiral por toda la copa, no en una sola fila
          const b = i * 2.39996 + 0.4;
          const y = 2.75 + 2.5 * ((i + 0.5) / racimos) + (rnd(i * 11) - 0.5) * 0.35;
          const d = (y < 4.1 ? 2.95 : 2.95 * Math.sqrt(Math.max(0.12, 1 - Math.pow((y - 4.1) / 2.35, 2)))) + rnd(i * 13) * 0.25;
          return new THREE.Vector3(Math.cos(b) * d, y, Math.sin(b) * d * 0.92);
        }
        const a = (i / racimos) * Math.PI * 2 + 0.4;
        // por fuera de la copa, colgando: que se vean rojos desde lejos
        const r = 2.55 + rnd(i * 13) * 0.45;
        return new THREE.Vector3(Math.cos(a) * r, 3.0 + rnd(i * 11) * 1.4, Math.sin(a) * r * 0.9);
      }),
    [racimos, tupido],
  );
  return (
    <group position={position} scale={escala}>
      <group position={[0, 1.7, 0]}>
        <Tronco alto={3.4} arriba={0.2} abajo={0.3} />
      </group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos(i * 1.6) * 0.6, 3.6, Math.sin(i * 1.6) * 0.6]} rotation={[Math.sin(i * 1.6) * 0.7, 0, -Math.cos(i * 1.6) * 0.7]}>
          <cylinderGeometry args={[0.07, 0.13, 1.8, 8]} />
          <meshStandardMaterial color="#5b4330" roughness={0.95} />
        </mesh>
      ))}
      <group position={[0, 2.6, 0]} rotation={[Math.sin(relojViento.value * 0.7 + position[0]) * 0.012, 0, Math.sin(relojViento.value * 0.9 + position[2]) * 0.018]}>
        <group position={[0, -2.6, 0]}>
          {tupido && TUPIDA.map((c, i) => (
            <mesh key={i} position={c} material={sombraCopa}>
              <icosahedronGeometry args={[0.55, 2]} />
            </mesh>
          ))}
          <primitive object={copa} />
          {tupido && lugares.length > 0 && <Racimos lugares={lugares} fase={position[0]} />}
          {!tupido && lugares.map((p, i) => {
            if (frente && p.x + p.z < -0.6) return null; // los de atrás los tapa la copa
            const v = relojViento.value * 1.6 + i * 1.7 + position[0];
            return <Racimo key={i} n={11} semilla={i + 3} pelos={70} escala={0.42} position={[p.x, p.y, p.z]} rotation={[Math.sin(v) * 0.06, -Math.atan2(p.z, p.x), Math.cos(v * 0.8) * 0.07]} hojas={false} />;
          })}
        </group>
      </group>
    </group>
  );
};
