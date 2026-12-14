// Costa del Soconusco hace ~3,500 años (los mokaya): estero con manglar, conchero, canoa,
// milpa, olla de barro con mazorcas de cacao y la cancha de juego de pelota de Paso de la Amada.
// Sin personas ni chozas (a propósito).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { rnd } from './Naturaleza';
import { Pasto } from './Realismo';
import { Agua, PajaroReal, selvaGeo } from './Modelos';

const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const lienzo = (w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pinta(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 8;
  return t;
};

// arena y tierra de la orilla
const arenaTex = lienzo(1024, 1024, (g) => {
  g.fillStyle = '#9c8662';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26000; i++) {
    const k = rnd(i * 4.1);
    g.fillStyle = k < 0.12 ? 'rgba(230,215,180,.5)' : k < 0.2 ? 'rgba(80,95,50,.45)' : `hsla(${30 + rnd(i * 5) * 12},${22 + rnd(i * 6) * 18}%,${34 + rnd(i * 7) * 24}%,.5)`;
    g.beginPath();
    g.ellipse(rnd(i * 1.7) * 1024, rnd(i * 2.9) * 1024, 1 + rnd(i * 3) * 3.5, 1 + rnd(i * 3.3) * 2.5, rnd(i * 8) * 3, 0, Math.PI * 2);
    g.fill();
  }
}, [30, 30]);

// tierra apisonada en capas (taludes de la cancha) y barro del callejón
const tierraTex = lienzo(512, 512, (g) => {
  g.fillStyle = '#8a5f3c';
  g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 6 + rnd(y) * 14) {
    g.fillStyle = `hsla(${22 + rnd(y * 3) * 14},${30 + rnd(y * 5) * 20}%,${28 + rnd(y * 7) * 22}%,.55)`;
    g.fillRect(0, y, 512, 3 + rnd(y * 2) * 8);
  }
  for (let i = 0; i < 9000; i++) {
    const k = rnd(i * 2.3);
    g.fillStyle = k < 0.15 ? 'rgba(210,190,150,.6)' : k < 0.25 ? 'rgba(40,30,20,.5)' : `hsla(${20 + rnd(i * 5) * 15},30%,${30 + rnd(i * 7) * 25}%,.5)`;
    g.beginPath();
    g.ellipse(rnd(i * 1.1) * 512, rnd(i * 1.9) * 512, 1 + rnd(i * 3) * 3, 1 + rnd(i * 4) * 2, 0, 0, Math.PI * 2);
    g.fill();
  }
}, [0.35, 0.6]);
const barroTex = lienzo(512, 512, (g) => {
  g.fillStyle = '#b48455';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    g.fillStyle = `hsla(${25 + rnd(i * 5) * 12},${28 + rnd(i * 6) * 15}%,${45 + rnd(i * 7) * 20}%,.45)`;
    g.fillRect(rnd(i * 1.3) * 512, rnd(i * 2.7) * 512, 1 + rnd(i * 3) * 3, 1 + rnd(i * 4) * 3);
  }
}, [20, 2]);

// barro rojo pulido con bandas pintadas (estilo de las ollas tempranas de la costa)
const ollaTex = lienzo(1024, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#8a3a1e');
  gr.addColorStop(1, '#6a2a14');
  g.fillStyle = gr;
  g.fillRect(0, 0, 1024, 512);
  // banda crema con grecas y acanaladuras
  g.fillStyle = '#d9b98a';
  g.fillRect(0, 150, 1024, 70);
  g.strokeStyle = '#5a2010';
  g.lineWidth = 8;
  // ondas continuas (no letras) con puntos
  g.beginPath();
  for (let x = 0; x <= 1024; x += 4) {
    const y = 185 + Math.sin((x / 1024) * Math.PI * 2 * 12) * 20;
    if (x === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  g.fillStyle = '#5a2010';
  for (let k = 0; k < 24; k++) {
    g.beginPath();
    g.arc((k + 0.5) * (1024 / 24), 185 + (k % 2 ? 22 : -22) * 0.0 + (k % 2 ? 18 : -18), 5, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(40,10,4,.55)';
  g.lineWidth = 5;
  for (let x = 0; x < 1024; x += 24) {
    g.beginPath();
    g.moveTo(x, 260);
    g.lineTo(x + 6, 420);
    g.stroke();
  }
  // brillo de bruñido y desgaste
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = `rgba(${rnd(i) > 0.5 ? '255,220,190' : '30,10,4'},${0.03 + rnd(i * 2) * 0.06})`;
    g.fillRect(rnd(i * 3) * 1024, rnd(i * 4) * 512, 2 + rnd(i * 5) * 8, 1 + rnd(i * 6) * 3);
  }
});

const ollaGeo = (() => {
  // tecomate: olla globular sin cuello
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI / 2 + (i / 40) * Math.PI * 0.86;
    pts.push(new THREE.Vector2(Math.cos(a) * 0.28 * (1 + 0.06 * Math.sin(a * 2)), 0.26 + Math.sin(a) * 0.25));
  }
  pts.push(new THREE.Vector2(0.105, 0.5));
  pts.push(new THREE.Vector2(0.095, 0.47));
  return new THREE.LatheGeometry(pts, 64);
})();

// mazorca de cacao: elipsoide con 10 costillas
const cacaoGeo = (() => {
  const g = new THREE.SphereGeometry(0.09, 40, 24);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = P(p.getX(i), p.getY(i), p.getZ(i));
    const a = Math.atan2(v.z, v.x);
    const r = 1 + 0.07 * Math.cos(a * 10);
    const y = v.y / 0.09;
    const punta = 1 - 0.35 * Math.max(0, y) ** 2;
    p.setXYZ(i, v.x * r * punta, v.y * 2.3, v.z * r * punta);
  }
  g.computeVertexNormals();
  return g;
})();

// mangle: raíces en arco y copa densa
const Mangle: React.FC<{ position: [number, number, number]; s: number; sem: number }> = ({ position, s, sem }) => (
  <group position={position} scale={s} rotation={[0, sem * 6, 0]}>
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + sem;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.55, 0.55, Math.sin(a) * 0.55]} rotation={[0, -a, 0.9]}>
          <torusGeometry args={[0.6, 0.05, 6, 12, Math.PI * 0.8]} />
          <meshStandardMaterial color="#5a4a3a" roughness={0.9} />
        </mesh>
      );
    })}
    <mesh position={[0, 1.6, 0]}>
      <cylinderGeometry args={[0.12, 0.18, 2.2, 8]} />
      <meshStandardMaterial color="#5e4c3a" roughness={0.9} />
    </mesh>
    {Array.from({ length: 6 }, (_, j) => (
      <mesh key={j} position={[Math.cos(j * 2.4 + sem) * 0.9, 2.9 + Math.sin(j * 1.7) * 0.35, Math.sin(j * 2.4 + sem) * 0.9]}>
        <icosahedronGeometry args={[0.95 + rnd(sem * 9 + j) * 0.4, 1]} />
        <meshStandardMaterial color={`hsl(${110 + rnd(j + sem) * 18}, 38%, ${20 + rnd(j * 2 + sem) * 10}%)`} roughness={0.85} flatShading />
      </mesh>
    ))}
  </group>
);

// milpa: matas de maíz que se mecen
const Milpa: React.FC<{ t: number; centro: [number, number, number]; n?: number }> = ({ t, centro, n = 70 }) => (
  <group position={centro}>
    {Array.from({ length: n }, (_, i) => {
      const x = (i % 10) * 0.9 + (rnd(i) - 0.5) * 0.3;
      const z = Math.floor(i / 10) * 0.9 + (rnd(i * 2) - 0.5) * 0.3;
      const alto = 1.7 + rnd(i * 3) * 0.6;
      const mece = Math.sin(t * 1.4 + x * 0.6 + z * 0.3) * 0.05;
      return (
        <group key={i} position={[x, 0, z]} rotation={[mece, rnd(i * 4) * 6, mece * 0.6]}>
          <mesh position={[0, alto / 2, 0]}>
            <cylinderGeometry args={[0.02, 0.03, alto, 5]} />
            <meshStandardMaterial color="#7a9a4a" roughness={0.8} />
          </mesh>
          {Array.from({ length: 6 }, (_, j) => (
            <mesh key={j} position={[0, 0.35 + j * (alto / 7), 0]} rotation={[0, j * 2.2, 0.9 + rnd(i + j) * 0.3]}>
              <planeGeometry args={[0.07, 0.75]} />
              <meshStandardMaterial color={`hsl(${82 + rnd(i * j) * 14}, 45%, ${30 + rnd(j) * 10}%)`} side={THREE.DoubleSide} roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, alto + 0.08, 0]}>
            <coneGeometry args={[0.03, 0.22, 5]} />
            <meshStandardMaterial color="#d8c27a" roughness={0.8} />
          </mesh>
        </group>
      );
    })}
  </group>
);

const taludMat = new THREE.MeshStandardMaterial({ color: '#d8b48c', roughness: 1, map: tierraTex });
// cancha de juego de pelota: dos montículos alargados de tierra, con banqueta hacia el callejón (~80 x 8 m)
const banquetaMat = new THREE.MeshStandardMaterial({ color: '#e6cfa6', roughness: 0.9, map: barroTex });
const Monticulo: React.FC<{ z: number; lado: 1 | -1 }> = ({ z, lado }) => {
  const geo = useMemo(() => {
    // perfil: talud exterior, corona, talud interior y una banqueta baja junto al callejón
    const s = new THREE.Shape();
    s.moveTo(-2.8, 0);
    s.lineTo(-1.3, 2.1);
    s.lineTo(1.0, 2.1);
    s.lineTo(1.9, 0.75);
    s.lineTo(2.7, 0.7);
    s.lineTo(2.8, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 80, bevelEnabled: false });
    g.translate(0, 0, -40);
    g.rotateY(Math.PI / 2);
    return g;
  }, []);
  const piedras = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: -39 + rnd(i * 7 + z) * 78, d: 2.9 + rnd(i * 3 + z) * 0.5, s: 0.08 + rnd(i * 5 + z) * 0.14, r: rnd(i * 11) * 3 })), [z]);
  return (
    <group position={[0, 0, z]} scale={[1, 1, -lado]}>
      <mesh geometry={geo} castShadow receiveShadow material={taludMat} />
      {/* banqueta enlucida junto al callejón */}
      <mesh position={[0, 0.715, -2.3]} receiveShadow castShadow material={banquetaMat}>
        <boxGeometry args={[80, 0.06, 0.82]} />
      </mesh>
      <mesh position={[0, 2.11, 0.15]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 2.3]} />
        <meshStandardMaterial color="#6f8f45" roughness={1} map={arenaTex ?? undefined} />
      </mesh>
      {/* piedras de río sueltas al pie del talud */}
      {piedras.map((p, i) => (
        <mesh key={i} position={[p.x, p.s * 0.4, -p.d]} rotation={[p.r, p.r * 2, 0]} scale={[1, 0.6, 0.8]} castShadow receiveShadow>
          <icosahedronGeometry args={[p.s, 0]} />
          <meshStandardMaterial color={`hsl(30, 8%, ${42 + rnd(i * 13) * 20}%)`} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
};

// polvo que levanta la pelota en cada bote
const Polvo: React.FC<{ x: number; z: number; edad: number }> = ({ x, z, edad }) => {
  if (edad < 0 || edad > 0.9) return null;
  const v = edad / 0.9;
  return (
    <group position={[x, 0.05, z]}>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + i;
        const r = 0.12 + v * (0.35 + rnd(i) * 0.3);
        return (
          <mesh key={i} position={[Math.cos(a) * r, 0.05 + v * 0.25 * (0.5 + rnd(i * 2)), Math.sin(a) * r]}>
            <sphereGeometry args={[0.09 + v * 0.22, 8, 6]} />
            <meshStandardMaterial color="#d9c4a0" transparent opacity={0.45 * (1 - v)} depthWrite={false} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
};

export const CANCHA_Z = 20;
export const OLLA: [number, number, number] = [-14, 0.32, 4];

// selva baja de la costa al fondo (no en el estero ni donde pasan las cámaras)
const selvaCosta = selvaGeo({ centro: [0, 12], rMin: 48, rMax: 90, n: 700, semilla: 7, libre: (x, z) => z < -6 })
export const Costa3D: React.FC<{ t: number; aves?: number }> = ({ t, aves = 3 }) => {
  const mangles = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: -40 + i * 3.2 + (rnd(i) - 0.5) * 2, z: -9 - rnd(i * 2) * 4, s: 0.9 + rnd(i * 3) * 0.7, sem: rnd(i * 5) })), []);
  // pelota de hule que rebota por el callejón
  // viene hacia la cámara de la primera toma (x de +30 a -30, 5 m/s)
  const fase = ((t * 5 + 22) % 60) / 60;
  const bxDe = (f: number) => 30 - f * 60;
  const bx = bxDe(fase);
  const by = 0.16 + Math.abs(Math.sin(fase * Math.PI * 9)) * 1.1 * (1 - fase * 0.5);
  const bote = Math.floor(fase * 9) / 9;
  const edadBote = (fase - bote) * 12;
  const arbolesCancha = useMemo(() => Array.from({ length: 30 }, (_, i) => ({ x: -42 + (i % 15) * 6 + rnd(i * 9) * 3, z: CANCHA_Z + (i < 15 ? -9 - rnd(i) * 2 : 15 + rnd(i) * 5), s: 1.1 + rnd(i * 4) * 0.8, sem: rnd(i * 6) })), []);
  return (
    <group>
      {/* suelo y estero */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[120, 64]} />
        <meshStandardMaterial map={arenaTex} color="#8fa860" roughness={1} />
      </mesh>
      <Agua t={t} tam={120} position={[0, 0.05, -70]} color="#2f6a68" />
      <mesh geometry={selvaCosta} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.9} flatShading />
      </mesh>
      <Pasto n={16000} radio={18} alto={0.35} ancho={1} centro={[24, 0, 4]} hueco={0} />
      <Pasto n={9000} radio={14} alto={0.3} ancho={1} centro={[-26, 0, 6]} hueco={0} />
      <Pasto n={9000} radio={8} alto={0.32} ancho={1} centro={[17, 0, 8]} hueco={0} />
      {mangles.map((m, i) => (
        <Mangle key={i} position={[m.x, 0, m.z]} s={m.s} sem={m.sem} />
      ))}
      {/* conchero: montón de conchas de almeja */}
      {Array.from({ length: 140 }, (_, i) => {
        const a = i * 2.4;
        const r = Math.sqrt(i / 140) * 1.3;
        return (
          <mesh key={`c${i}`} position={[-6 + Math.cos(a) * r, 0.05 + (1.3 - r) * 0.35 + rnd(i) * 0.05, -5 + Math.sin(a) * r]} rotation={[rnd(i * 2) * 3, rnd(i * 3) * 3, 0]} scale={[1, 0.35, 0.8]}>
            <sphereGeometry args={[0.07, 10, 6]} />
            <meshStandardMaterial color={`hsl(35, 20%, ${78 + rnd(i * 4) * 15}%)`} roughness={0.6} />
          </mesh>
        );
      })}
      {/* canoa de un tronco en la orilla */}
      <mesh position={[3.5, 0.18, -7]} rotation={[0, 0.4, Math.PI]} scale={[0.5, 0.35, 3.2]} castShadow>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6a4a2e" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <Milpa t={t} centro={[10, 0, 2]} />
      {/* olla de barro sobre una laja, con mazorcas de cacao */}
      <mesh position={[OLLA[0], 0.03, OLLA[2]]} receiveShadow castShadow>
        <cylinderGeometry args={[0.9, 0.95, 0.06, 24]} />
        <meshStandardMaterial color="#6e685c" roughness={0.95} />
      </mesh>
      <mesh geometry={ollaGeo} position={[OLLA[0], 0.06, OLLA[2]]} castShadow>
        <meshPhysicalMaterial map={ollaTex} roughness={0.35} clearcoat={0.5} clearcoatRoughness={0.4} />
      </mesh>
      {[
        [0.45, 0.25, 0.3, 1.4],
        [-0.35, 0.3, 0.42, 1.2],
        [0.15, -0.45, 0.6, 1.5],
      ].map(([dx, dz, giro, inc], i) => (
        <mesh key={i} geometry={cacaoGeo} position={[OLLA[0] + dx, 0.14, OLLA[2] + dz]} rotation={[0, giro, inc]} castShadow>
          <meshStandardMaterial color={['#c8781e', '#a8401c', '#d8a020'][i]} roughness={0.55} />
        </mesh>
      ))}
      {/* cancha de Paso de la Amada */}
      {/* piso del callejón: barro apisonado */}
      <mesh position={[0, 0.012, CANCHA_Z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 8]} />
        <meshStandardMaterial map={barroTex} color="#f0d8b0" roughness={0.95} />
      </mesh>
      <Monticulo z={CANCHA_Z - 6.6} lado={-1} />
      <Monticulo z={CANCHA_Z + 6.6} lado={1} />
      {[-34, -22, -10, 2, 14, 26].flatMap((x, i) => [-11, 11].map((dz) => (
        <Pasto key={`pc${i}${dz}`} n={900} radio={3.2} alto={0.3} ancho={1} centro={[x + rnd(i) * 3, 0, CANCHA_Z + dz]} hueco={0} />
      )))}
      {arbolesCancha.map((m, i) => (
        <Mangle key={`ac${i}`} position={[m.x, 0, m.z]} s={m.s} sem={m.sem} />
      ))}
      <mesh position={[bx, by, CANCHA_Z]} rotation={[0, 0, t * 6]} castShadow>
        <sphereGeometry args={[0.16, 24, 16]} />
        <meshStandardMaterial color="#1e1a16" roughness={0.45} />
      </mesh>
      <Polvo x={bxDe(bote)} z={CANCHA_Z} edad={edadBote} />
      {Array.from({ length: aves }, (_, i) => {
        const a = t * (0.15 + i * 0.03) + i * 2.1;
        const r = 14 + i * 3;
        return <PajaroReal key={`ave${i}`} t={t} fase={i * 1.7} escala={2} position={P(Math.cos(a) * r, 13 + i * 1.5, Math.sin(a) * r - 26)} rumbo={P(-Math.sin(a), 0, Math.cos(a))} />;
      })}
    </group>
  );
};

// tomas de cámara por línea de voz: [desde, hasta, mira desde, mira hasta]
export const TOMAS_COSTA: Record<number, [number[], number[], number[], number[]]> = {
  0: [[-20, 1.4, CANCHA_Z + 3.4], [-34, 3.4, CANCHA_Z + 4.4], [-4, 0.2, CANCHA_Z - 0.6], [6, 0.2, CANCHA_Z - 0.4]],
  1: [[-12, 6, 8], [6, 4.5, 6], [-4, 0.5, -16], [2, 0.5, -16]],
  2: [[-9, 1.7, -0.5], [2, 1.7, -3.2], [-5, 0.3, -6], [10, 0.9, 2]],
  3: [[OLLA[0] - 1.4, 0.9, OLLA[2] + 1.6], [OLLA[0] + 0.6, 0.7, OLLA[2] + 1.4], [OLLA[0], 0.3, OLLA[2]], [OLLA[0], 0.3, OLLA[2]]],
  4: [[OLLA[0] + 0.9, 0.7, OLLA[2] + 0.9], [OLLA[0] + 0.45, 0.5, OLLA[2] + 0.55], [OLLA[0], 0.28, OLLA[2]], [OLLA[0] + 0.1, 0.2, OLLA[2]]],
  5: [[-24, 3.0, CANCHA_Z - 6.4], [-36, 13, CANCHA_Z + 16], [6, 0.5, CANCHA_Z], [2, 0, CANCHA_Z]],
  7: [[8, 3.2, 8], [0, 2.4, 1], [0, 1, -20], [0, 1, -22]],
};
