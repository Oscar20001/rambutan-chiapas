import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Gente, SUELTA } from './Gente';
import { Caballo, Montura } from './Caballos';
import { Cerro, Mar, Objeto, Polvareda, QuetzalVuela, Vereda, tierraMat, alturaCerro } from './Paisaje';
import { rnd } from './Naturaleza';
import { Nubes, Pasto, SueloReal } from './Realismo';
import { ArbolCacao, ArbolSombra, Casa } from './Antiguos';
import { AguaLago, Calzada, Flota, PuebloLago, TemploLago, Tules, VolcanesAtitlan } from './Atitlan';
import { Arbol, hojaGeo } from './Racimo';
import { Modelo } from './ModelosReales';
import { CamionReal } from './Camion3D';
import { Colmenas, Floracion } from './Abejas';
import { Taller } from './Taller';
import { Vivero } from './Vivero';
import { HuertaReal, TOMAS_HUERTA } from './HuertaReal';
import { MundoMaya } from './MundoMaya';
import { TOMAS_MUNDO } from './MundoTomas';
import { TOMAS_GUERRA } from './GuerraTomas';
import { Guerreros } from './Guerreros';
import { Leyendas } from './Leyendas';
import { TOMAS_CHIAPAS } from './LeyendasTomas';
import { Frutas } from './Frutas';
import { Ciudades } from './Ciudades';
import { TOMAS_CIUDAD } from './CiudadesTomas';
import { Nunca } from './Nunca';
import { TOMAS_NUNCA } from './NuncaTomas';
import { TOMAS_FRUTAS } from './FrutasTomas';
import { Piratas } from './Piratas';
import { TOMAS_PIRATAS } from './PiratasTomas';
import { Armero, Atuendo, DiscoPlumas, EstandarteMaya, Guardia } from './EquipoMaya';

// Parte 8: el tributo del Soconusco a Tenochtitlan (Códice Mendoza), contado sin personas:
// el cacao amontonado, los cacaxtles (armazones de carga) listos, la bandera mexica en la loma,
// la hoja del códice, la lluvia de granos, plumas de quetzal, pieles de jaguar y jícaras,
// las huellas de los cargadores por el camino, la tuna agria (Xoconochco) y los barcos de 1524.
// Cada zona del mundo está en su propio lugar; la cámara de cada línea va a la suya.

const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const lienzo = (w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pinta(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const repetida = (x: THREE.Texture | null, u: number, v: number) => {
  if (!x) return null;
  const y = x.clone();
  y.wrapS = y.wrapT = THREE.RepeatWrapping;
  y.repeat.set(u, v);
  y.anisotropy = 8;
  return y;
};

// ---------- granos de cacao ----------
const granoGeo = (() => {
  const g = new THREE.SphereGeometry(1, 10, 8);
  g.scale(0.011, 0.007, 0.0055);
  return g;
})();
const granoMat = new THREE.MeshStandardMaterial({ color: '#5a2f1c', roughness: 0.55 });

const granosTex = lienzo(512, 512, (g) => {
  g.fillStyle = '#4a2616';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const x = rnd(i * 1.7) * 512;
    const y = rnd(i * 3.1 + 2) * 512;
    const r = 7 + rnd(i * 5.3) * 5;
    const tono = 60 + rnd(i * 7.7) * 50;
    g.save();
    g.translate(x, y);
    g.rotate(rnd(i * 2.9) * Math.PI);
    g.fillStyle = `rgb(${tono + 30},${tono * 0.55},${tono * 0.35})`;
    g.beginPath();
    g.ellipse(0, 0, r, r * 0.6, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(20,8,4,.6)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = 'rgba(255,220,190,.18)';
    g.beginPath();
    g.ellipse(-r * 0.3, -r * 0.2, r * 0.4, r * 0.18, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
});
if (granosTex) {
  granosTex.wrapS = granosTex.wrapT = THREE.RepeatWrapping;
  granosTex.repeat.set(3, 3);
}

/** montón de cacao: cono con textura de granos y granos sueltos alrededor */
const Monton: React.FC<{ position: [number, number, number]; r: number; alto: number; sueltos?: number; semilla?: number }> = ({ position, r, alto, sueltos = 160, semilla = 1 }) => {
  const ref = useMemo(() => {
    const m = new THREE.InstancedMesh(granoGeo, granoMat, sueltos);
    const o = new THREE.Object3D();
    for (let i = 0; i < sueltos; i++) {
      const a = rnd(i * 2.3 + semilla) * Math.PI * 2;
      const d = r * (0.95 + rnd(i * 4.1 + semilla) * 0.35);
      o.position.set(Math.cos(a) * d, 0.006, Math.sin(a) * d);
      o.rotation.set(rnd(i) * 0.4, rnd(i * 9) * 6, rnd(i * 3) * 0.4);
      o.scale.setScalar(1 + rnd(i * 7) * 0.4);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.castShadow = true;
    return m;
  }, [r, sueltos, semilla]);
  return (
    <group position={position}>
      <mesh position={[0, alto / 2, 0]} castShadow receiveShadow>
        <coneGeometry args={[r, alto, 40, 6]} />
        <meshStandardMaterial map={granosTex} color="#c08a70" roughness={0.7} bumpMap={granosTex} bumpScale={0.6} />
      </mesh>
      <primitive object={ref} />
    </group>
  );
};

// ---------- cacaxtle: armazón de madera con su carga atada ----------
const maderaMat = new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.9 });
const mecateMat = new THREE.MeshStandardMaterial({ color: '#b8a070', roughness: 1 });
const costalTex = lienzo(256, 256, (g) => {
  g.fillStyle = '#b89a6a';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(80,60,30,.35)';
  for (let i = 0; i < 256; i += 4) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i, 256);
    g.stroke();
    g.beginPath();
    g.moveTo(0, i + 2);
    g.lineTo(256, i + 2);
    g.stroke();
  }
});
const costalMat = new THREE.MeshStandardMaterial({ map: costalTex, roughness: 1 });
const Cacaxtle: React.FC<{ position: [number, number, number]; giro?: number; inclina?: number }> = ({ position, giro = 0, inclina = 0.22 }) => (
  <group position={position} rotation={[0, giro, 0]}>
    <group rotation={[-inclina, 0, 0]}>
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.65, 0]} material={maderaMat} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 1.3, 6]} />
        </mesh>
      ))}
      {[0.15, 0.55, 1.05].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} material={maderaMat} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.5, 6]} />
        </mesh>
      ))}
      {/* la carga: un fardo de cacao envuelto en manta */}
      <mesh position={[0, 0.6, -0.16]} material={costalMat} castShadow>
        <boxGeometry args={[0.42, 0.7, 0.3]} />
      </mesh>
      {[0.38, 0.8].map((y) => (
        <mesh key={y} position={[0, y, -0.16]} material={mecateMat}>
          <boxGeometry args={[0.44, 0.03, 0.32]} />
        </mesh>
      ))}
      {/* mecapal (la banda para la frente) */}
      <mesh position={[0, 1.12, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={mecateMat}>
        <torusGeometry args={[0.16, 0.012, 6, 16, Math.PI]} />
      </mesh>
    </group>
  </group>
);

// ---------- pantli: la bandera mexica de papel y plumas ----------
const banderaTex = lienzo(256, 384, (g) => {
  // pantli: bandera de papel amate con un disco rojo y borde de plumas (no franjas)
  g.fillStyle = '#e6d4a8';
  g.fillRect(0, 0, 256, 384);
  for (let i = 0; i < 400; i++) {
    g.strokeStyle = `rgba(120,90,50,${0.05 + rnd(i) * 0.08})`;
    g.beginPath();
    const x = rnd(i * 1.3) * 256;
    const y = rnd(i * 2.7) * 384;
    g.moveTo(x, y);
    g.lineTo(x + (rnd(i * 5) - 0.5) * 50, y + (rnd(i * 7) - 0.5) * 10);
    g.stroke();
  }
  g.fillStyle = '#9b1c23';
  g.beginPath();
  g.arc(128, 170, 62, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#3a2a1a';
  g.lineWidth = 6;
  g.stroke();
  g.fillStyle = '#e6d4a8';
  g.beginPath();
  g.arc(128, 170, 22, 0, Math.PI * 2);
  g.fill();
  for (let x = 8; x < 256; x += 22) {
    g.fillStyle = x % 44 < 22 ? '#1f8a5a' : '#2fb070';
    g.beginPath();
    g.ellipse(x, 372, 9, 22, 0, 0, Math.PI * 2);
    g.fill();
  }
});
// bandera española de la época (cruz de Borgoña: aspa roja sobre blanco)
const borgonaTex = lienzo(256, 384, (g) => {
  g.fillStyle = '#efe9dc';
  g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#b0182a';
  g.lineWidth = 34;
  g.lineCap = 'round';
  for (const [a, b, c, d] of [[20, 30, 236, 354], [236, 30, 20, 354]]) {
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
  }
  g.fillStyle = '#efe9dc';
  for (let i = 0; i < 12; i++) {
    const u = (i + 0.5) / 12;
    g.beginPath();
    g.arc(20 + 216 * u + (i % 2 ? 14 : -14), 30 + 324 * u, 7, 0, Math.PI * 2);
    g.arc(236 - 216 * u + (i % 2 ? 14 : -14), 30 + 324 * u, 7, 0, Math.PI * 2);
    g.fill();
  }
});
const Bandera: React.FC<{ t: number; position: [number, number, number]; alza: number; tex?: THREE.Texture | null; cae?: number; penacho?: boolean }> = ({ t, position, alza, tex = banderaTex, cae = 0, penacho = true }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(0.9, 1.3, 12, 8), []);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const base = useMemo(() => Float32Array.from(pos.array as Float32Array), [geo]);
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3] + 0.45;
    pos.setZ(i, Math.sin(x * 5 - t * 4) * 0.08 * x);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group position={position} scale={[1, alza, 1]} rotation={[0, 0, -cae * 1.1]}>
      {/* el origen queda a media asta: el palo baja hasta el suelo */}
      <mesh position={[0, 0.7, 0]} material={maderaMat} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 5, 10]} />
      </mesh>
      <mesh geometry={geo} position={[0.47, 2.5, 0]} castShadow>
        <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* penacho de plumas en la punta */}
      {penacho && [0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0, 3.3, 0]} rotation={[0, i * 1.25, 0.35]}>
          <coneGeometry args={[0.03, 0.55, 5]} />
          <meshStandardMaterial color={i % 2 ? '#1f8a5a' : '#2fb070'} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
};

// ---------- hoja del códice (papel amate) ----------
const codiceTex = lienzo(1024, 1400, (g) => {
  const grd = g.createLinearGradient(0, 0, 1024, 1400);
  grd.addColorStop(0, '#e8d3a8');
  grd.addColorStop(1, '#d6b985');
  g.fillStyle = grd;
  g.fillRect(0, 0, 1024, 1400);
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = `rgba(120,90,50,${0.04 + rnd(i) * 0.06})`;
    g.lineWidth = 1 + rnd(i * 3) * 2;
    g.beginPath();
    const x = rnd(i * 1.3) * 1024;
    const y = rnd(i * 2.7) * 1400;
    g.moveTo(x, y);
    g.lineTo(x + (rnd(i * 5) - 0.5) * 120, y + (rnd(i * 7) - 0.5) * 30);
    g.stroke();
  }
  g.strokeStyle = '#8a1c14';
  g.lineWidth = 8;
  g.strokeRect(40, 40, 944, 1320);
  const bandera = (x: number, y: number) => {
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - 70);
    g.stroke();
    g.fillStyle = '#efe6cf';
    g.fillRect(x, y - 70, 34, 34);
    g.strokeRect(x, y - 70, 34, 34);
    g.fillStyle = '#9b1c23';
    g.fillRect(x, y - 58, 34, 9);
  };
  // cargas de cacao: costal con bandera (cada bandera = 20)
  for (let i = 0; i < 10; i++) {
    const x = 110 + (i % 5) * 170;
    const y = 300 + Math.floor(i / 5) * 230;
    g.fillStyle = '#c9a874';
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 5;
    g.beginPath();
    g.roundRect(x - 50, y - 10, 100, 110, 18);
    g.fill();
    g.stroke();
    g.fillStyle = '#5a2f1c';
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.ellipse(x - 28 + (k % 3) * 28, y + 20 + Math.floor(k / 3) * 26, 10, 7, 0.4, 0, Math.PI * 2);
      g.fill();
    }
    bandera(x + 30, y - 10);
  }
  // plumas (manojos)
  for (let i = 0; i < 4; i++) {
    const x = 170 + i * 220;
    const y = 900;
    for (let k = 0; k < 5; k++) {
      g.strokeStyle = ['#1f8a5a', '#2fb070', '#1d4f8a', '#c33', '#e2b23a'][(k + i) % 5];
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(x, y + 70);
      g.quadraticCurveTo(x + (k - 2) * 18, y, x + (k - 2) * 30, y - 80);
      g.stroke();
    }
    g.fillStyle = '#3a2a1a';
    g.fillRect(x - 16, y + 62, 32, 14);
  }
  // pieles de jaguar
  for (let i = 0; i < 3; i++) {
    const x = 230 + i * 280;
    const y = 1160;
    g.fillStyle = '#d8a447';
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(x, y, 95, 62, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#2a1a0a';
    for (let k = 0; k < 14; k++) {
      g.beginPath();
      g.arc(x - 70 + rnd(k * 3 + i) * 140, y - 40 + rnd(k * 5 + i) * 80, 8, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = '#3a2a1a';
  g.font = 'bold 64px serif';
  g.fillText('XOCONOCHCO', 300, 140);
});

// ---------- tributos: plumas, pieles de jaguar y jícaras ----------
const pielTex = lienzo(512, 384, (g) => {
  g.fillStyle = '#c98f3a';
  g.fillRect(0, 0, 512, 384);
  const grd = g.createRadialGradient(256, 192, 40, 256, 192, 260);
  grd.addColorStop(0, 'rgba(255,230,170,.35)');
  grd.addColorStop(1, 'rgba(90,50,10,.35)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 70; i++) {
    const x = rnd(i * 2.1) * 512;
    const y = rnd(i * 4.3) * 384;
    const r = 12 + rnd(i * 6.1) * 10;
    g.strokeStyle = '#1e140a';
    g.lineWidth = 6;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.arc(x, y, r, k * 1.6, k * 1.6 + 1.1);
      g.stroke();
    }
    g.fillStyle = 'rgba(120,60,10,.5)';
    g.beginPath();
    g.arc(x, y, r * 0.5, 0, Math.PI * 2);
    g.fill();
  }
});
const pielGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.55, 0);
  s.bezierCurveTo(-0.6, 0.35, -0.85, 0.42, -0.8, 0.2);
  s.bezierCurveTo(-0.45, 0.32, -0.2, 0.36, 0.2, 0.34);
  s.bezierCurveTo(0.55, 0.42, 0.8, 0.45, 0.75, 0.2);
  s.bezierCurveTo(0.65, 0, 0.9, -0.1, 0.75, -0.25);
  s.bezierCurveTo(0.55, -0.42, 0.3, -0.34, 0, -0.33);
  s.bezierCurveTo(-0.4, -0.36, -0.8, -0.45, -0.78, -0.22);
  s.bezierCurveTo(-0.6, -0.12, -0.5, -0.05, -0.55, 0);
  const g = new THREE.ShapeGeometry(s, 24);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.9) / 1.8, (p.getY(i) + 0.5) / 1.0);
  g.rotateX(-Math.PI / 2);
  return g;
})();
const Piel: React.FC<{ position: [number, number, number]; giro?: number; escala?: number }> = ({ position, giro = 0, escala = 1 }) => (
  <mesh geometry={pielGeo} position={position} rotation={[0, giro, 0]} scale={escala} castShadow receiveShadow>
    <meshStandardMaterial map={pielTex} roughness={0.85} side={THREE.DoubleSide} />
  </mesh>
);

const plumaTex = lienzo(64, 512, (g) => {
  // pluma de la cola del quetzal: cinta larga verde esmeralda brillante, más azulada en la punta
  g.clearRect(0, 0, 64, 512);
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#1d9a7a');
  grd.addColorStop(0.5, '#0f8a4a');
  grd.addColorStop(1, '#0a5a3a');
  g.fillStyle = grd;
  g.beginPath();
  g.moveTo(32, 2);
  g.bezierCurveTo(58, 60, 54, 420, 36, 510);
  g.lineTo(28, 510);
  g.bezierCurveTo(10, 420, 6, 60, 32, 2);
  g.fill();
  for (let y = 10; y < 500; y += 3) {
    g.strokeStyle = `rgba(${y % 2 ? '120,255,200' : '0,40,20'},0.18)`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(32, y);
    g.lineTo(10, y - 8);
    g.moveTo(32, y);
    g.lineTo(54, y - 8);
    g.stroke();
  }
  g.strokeStyle = '#0a3020';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(32, 0);
  g.lineTo(32, 512);
  g.stroke();
});
const plumaGeo = (() => {
  const g = new THREE.PlaneGeometry(0.055, 0.9, 1, 12);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.45;
    p.setZ(i, y * y * 0.12);
  }
  g.computeVertexNormals();
  return g;
})();
const plumaMats = ['#ffffff', '#d8ffe8', '#c8f0ff', '#f0fff0'].map((c) => new THREE.MeshStandardMaterial({ color: c, map: plumaTex, alphaTest: 0.35, roughness: 0.25, metalness: 0.45, side: THREE.DoubleSide }));
const Manojo: React.FC<{ position: [number, number, number]; giro?: number; t: number }> = ({ position, giro = 0, t }) => (
  <group position={position} rotation={[0, giro, 0]}>
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} geometry={plumaGeo} material={plumaMats[i % 4]} position={[(i - 4) * 0.012, 0.035, -0.42]} rotation={[-1.5 + Math.sin(t * 1.3 + i) * 0.02, 0, -(i - 4) * 0.03]} castShadow />
    ))}
    <mesh position={[0, 0.03, 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.022, 0.022, 0.07, 8]} />
      <meshStandardMaterial color="#9b1c23" roughness={0.9} />
    </mesh>
  </group>
);

const jicaraGeo = (() => {
  const g = new THREE.SphereGeometry(0.1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  return g;
})();
const jicaraMat = new THREE.MeshStandardMaterial({ color: '#7a3a1e', roughness: 0.45, side: THREE.DoubleSide });
export const Jicaras: React.FC<{ position: [number, number, number]; n?: number }> = ({ position, n = 5 }) => (
  <group position={position}>
    {Array.from({ length: n }, (_, i) => (
      <mesh key={i} geometry={jicaraGeo} material={jicaraMat} position={[0, 0.1 + i * 0.035, 0]} castShadow />
    ))}
  </group>
);

// ---------- lluvia de granos (línea de los 5 millones) ----------
const LluviaGranos: React.FC<{ t: number; centro: [number, number, number]; n?: number }> = ({ t, centro, n = 900 }) => {
  const m = useMemo(() => {
    const im = new THREE.InstancedMesh(granoGeo, granoMat, n);
    im.castShadow = true;
    im.frustumCulled = false;
    return im;
  }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < n; i++) {
    const nace = rnd(i * 1.9) * 6;
    const vida = t - nace;
    const a = rnd(i * 3.3) * Math.PI * 2;
    const d = rnd(i * 5.7) * 0.06;
    if (vida < 0) {
      o.position.set(0, -10, 0);
    } else {
      const y = 1.4 - 4.9 * vida * vida;
      const suelo = 0.01 + Math.max(0, 0.16 - Math.hypot(Math.cos(a) * (d + vida * 0.1), Math.sin(a) * (d + vida * 0.1)) * 0.5);
      const caido = y < suelo;
      const r = caido ? d * 2 + rnd(i * 8.1) * 0.22 : d;
      o.position.set(Math.cos(a) * r, caido ? 0.012 + Math.max(0, 0.13 - r * 0.55) : y, Math.sin(a) * r);
      o.rotation.set(caido ? rnd(i) * 0.4 : vida * 9 + i, rnd(i * 2) * 6, caido ? 0 : vida * 7);
    }
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
  return (
    <group position={centro}>
      <primitive object={m} />
    </group>
  );
};

// ---------- huellas hundidas en la tierra ----------
/** huella con la orilla suave, el fondo oscuro y el borde levantado que agarra la luz */
type Pisada = 'caite' | 'bota' | 'casco';
const huellaTex = (tipo: Pisada) =>
  lienzo(128, 256, (g) => {
    const bota = tipo === 'bota';
    const dentro = (x: number, y: number) => {
      const u = (x / 128) * 2 - 1;
      const v = 1 - (y / 256) * 2; // v = 1 en la punta
      const d = bota
        ? Math.min(Math.hypot((u - 0.03) / 0.5, (v - 0.3) / 0.58) - 1, Math.max(Math.abs(u) / 0.36, Math.abs(v + 0.62) / 0.24) - 1)
        : tipo === 'casco'
        ? Math.max(Math.abs(Math.hypot(u / 0.62, (v - 0.05) / 0.68) - 1) / 0.24 - 1, v < -0.35 ? (0.34 - Math.abs(u)) * 4 : -1, (-0.62 - v) * 6) * 0.35
        : Math.abs(u) / (0.4 + 0.14 * Math.sin((v + 0.15) * 1.6)) - Math.sqrt(Math.max(0, 1 - Math.abs(v / 0.88) ** 5));
      const e = Math.min(1, Math.max(0, 0.5 - (d + (rnd(x * 1.9 + y * 5.3) - 0.5) * 0.1) * 2.2));
      return e * e * (3 - 2 * e);
    };
    const im = g.createImageData(128, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 128; x++) {
        const h = dentro(x, y);
        const luz = dentro(x - 4, y - 5) - dentro(x + 4, y + 5); // rasante, desde arriba a la izquierda
        const i = (y * 128 + x) * 4;
        const claro = luz > 0.05;
        const c = claro ? [222, 190, 140] : [58, 38, 22];
        const suela = bota && Math.floor(y / 14) % 2 ? 0.82 : 1;
        im.data[i] = c[0];
        im.data[i + 1] = c[1];
        im.data[i + 2] = c[2];
        im.data[i + 3] = 255 * Math.min(0.85, claro ? luz * 0.75 : h * 0.42 * suela + Math.max(0, -luz) * 0.6);
      }
    g.putImageData(im, 0, 0);
  });
const huellaMat = (tipo: Pisada) => new THREE.MeshStandardMaterial({ map: huellaTex(tipo), transparent: true, depthWrite: false, roughness: 1, envMapIntensity: 0.2, polygonOffset: true, polygonOffsetFactor: -2 });
const [caiteMat, botaMat] = [huellaMat('caite'), huellaMat('bota')];
const pisada = (ancho: number, largo: number) => new THREE.PlaneGeometry(ancho, largo).rotateX(-Math.PI / 2); // la punta mira a -z

// ---------- camino con huellas ----------
const CAMINO = new THREE.CatmullRomCurve3([P(-20, 0, -6), P(-26, 0, -18), P(-22, 0, -32), P(-30, 0, -48), P(-26, 0, -66), P(-34, 0, -86), P(-30, 0, -110)]);
const CAMINO_LARGO = CAMINO.getLength();
const huellaGeo = pisada(0.24, 0.42).rotateY(Math.PI); // el camino avanza hacia +z local
const Huellas: React.FC<{ t: number; avance: number }> = ({ avance }) => {
  const n = 560;
  const m = useMemo(() => {
    const im = new THREE.InstancedMesh(huellaGeo, caiteMat, n);
    im.renderOrder = 1; // encima de la tierra, que también es transparente
    im.receiveShadow = true;
    im.frustumCulled = false;
    return im;
  }, []);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const p = CAMINO.getPointAt(Math.min(1, u * 0.6));
    const tg = CAMINO.getTangentAt(Math.min(1, u * 0.6));
    const lado = i % 2 ? 1 : -1;
    const fila = ((i >> 1) % 3) - 1;
    const nx = -tg.z;
    const nz = tg.x;
    const vis = u < avance ? 1 : 0;
    o.position.set(p.x + nx * (lado * 0.1 + fila * 0.45) + (rnd(i) - 0.5) * 0.08, 0.02, p.z + nz * (lado * 0.1 + fila * 0.45));
    o.rotation.set(0, Math.atan2(tg.x, tg.z), 0);
    o.scale.setScalar(vis * (0.9 + rnd(i * 3) * 0.25));
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
  return <primitive object={m} />;
};
const caminoGeo = (() => {
  const pts = CAMINO.getSpacedPoints(160);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const L = CAMINO.getLength();
  pts.forEach((p, i) => {
    const tg = CAMINO.getTangentAt(i / 160);
    const nx = -tg.z * 2.3;
    const nz = tg.x * 2.3;
    uv.push(-2.3, (i / 160 - 0.5) * L, 2.3, (i / 160 - 0.5) * L);
    pos.push(p.x - nx, 0.008, p.z - nz, p.x + nx, 0.008, p.z + nz);
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
})();
const caminoMat = tierraMat(4.6, CAMINO.getLength(), '#c49a6c', true);

// montañas lejanas (la sierra) y la ciudad sobre el lago, en la bruma
const sierraGeo = (() => {
  // cordillera continua (no conos): ruido suave por capas, más alta al fondo, con color de selva
  const g = new THREE.PlaneGeometry(420, 160, 210, 80);
  g.rotateX(-Math.PI / 2);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const col: number[] = [];
  const c = new THREE.Color();
  const ruido = (x: number, z: number) =>
    Math.sin(x * 0.021 + 1.3) * 0.5 + Math.sin(x * 0.047 + z * 0.03 + 2.1) * 0.3 + Math.sin(x * 0.11 + z * 0.09) * 0.12 + Math.sin(x * 0.27 - z * 0.21) * 0.05;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const fondo = Math.min(1, Math.max(0, (80 - z) / 160)); // 0 al frente, 1 al fondo
    const h = Math.max(0, (ruido(x, z) * 0.5 + 0.55) * (8 + fondo * 60) * Math.min(1, fondo * 3));
    p.setY(i, h);
    const alto = h / 60;
    c.setHSL(0.3 - alto * 0.04, 0.5 - alto * 0.15, 0.07 + alto * 0.07 + rnd(i) * 0.015);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
// copas de árboles y barrancas pintadas sobre la sierra: de lejos ya no se ve lisa
const conBosque = (sh: THREE.WebGLProgramParametersWithUniforms) => {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position;');
  sh.fragmentShader = sh.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
varying vec3 vB;
float hB(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 9758.5453); }
float nB(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hB(i), hB(i+vec2(1.0,0.0)), f.x), mix(hB(i+vec2(0.0,1.0)), hB(i+vec2(1.0,1.0)), f.x), f.y); }`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
{ vec2 q = vec2(vB.x, vB.y * 1.3 - vB.z * 0.6);
  float copa = nB(q * 1.5) * 0.55 + nB(q * 3.4) * 0.45;
  float barranca = 1.0 - abs(2.0 * nB(vec2(vB.x * 0.11, vB.y * 0.05 + 3.0)) - 1.0);
  diffuseColor.rgb *= (0.35 + 1.25 * copa) * mix(1.12, 0.55, smoothstep(0.7, 1.0, barranca)); }`,
    );
};
const Sierra: React.FC = () => (
  <mesh geometry={sierraGeo} position={[-30, -0.5, -200]} receiveShadow>
    <meshStandardMaterial vertexColors roughness={1} envMapIntensity={0.15} onBeforeCompile={conBosque} customProgramCacheKey={() => 'bosque'} />
  </mesh>
);

// nopal con tunas agrias (xoconochtli)
const Nopal: React.FC<{ position: [number, number, number]; semilla?: number; escala?: number }> = ({ position, semilla = 1, escala = 1 }) => {
  const pencas = useMemo(() => {
    const out: { p: [number, number, number]; r: [number, number, number]; s: number }[] = [];
    const crece = (p: THREE.Vector3, ang: number, nivel: number, s: number) => {
      out.push({ p: [p.x, p.y, p.z], r: [0, (rnd(out.length * 5 + semilla) - 0.5) * 0.8, -p.x * 1.4 + (rnd(out.length * 3 + semilla) - 0.5) * 0.3], s });
      if (nivel > 2) return;
      const hijos = 2;
      for (let i = 0; i < hijos; i++) {
        const a = ang + (i - 0.5) * 1.2 + (rnd(out.length + semilla * 5) - 0.5) * 0.6;
        const q = p.clone().add(new THREE.Vector3((i - 0.5) * 0.3 * s, 0.4 * s, Math.cos(a) * 0.08 * s));
        crece(q, a, nivel + 1, s * 0.85);
      }
    };
    crece(new THREE.Vector3(0, 0.25, 0), semilla, 0, 1);
    return out;
  }, [semilla]);
  return (
    <group position={position} scale={escala}>
      {pencas.map((q, i) => (
        <group key={i} position={q.p} rotation={q.r} scale={q.s}>
          <mesh scale={[0.2, 0.28, 0.04]} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#4c6b3a" roughness={0.9} envMapIntensity={0.2} />
          </mesh>
          {i > 3 &&
            [0, 1, 2].map((k) => (
              <mesh key={k} position={[(k - 1) * 0.12, 0.27 - Math.abs(k - 1) * 0.04, 0]} scale={[0.045, 0.06, 0.045]} castShadow>
                <sphereGeometry args={[1, 12, 10]} />
                <meshStandardMaterial color={k === 1 ? '#c7372a' : '#d88a2a'} roughness={0.5} />
              </mesh>
            ))}
        </group>
      ))}
    </group>
  );
};

// barco de 1524 (silueta de nao con velas)
// la selva del Soconusco alrededor del árbol de rambután (modelos reales; la cámara entra por +x +z)
const PLANTAS = ['helechoA', 'helechoB', 'calateaA', 'arbustoA', 'pachiraC', 'helechoA', 'arbustoB', 'calateaB', 'pachiraD', 'helechoB'];
const Sotobosque: React.FC = () => (
  <group>
    {Array.from({ length: 34 }, (_, i) => {
      const a = Math.PI * (0.95 + rnd(i * 3.7) * 0.95);
      const d = 1.6 + rnd(i * 5.3) * 5.5;
      const tipo = PLANTAS[i % PLANTAS.length];
      const e = tipo.startsWith('pachira') ? 1.3 : tipo.startsWith('arbusto') ? 0.9 : 1.7;
      return <Modelo key={i} tipo={tipo} position={[4.5 + Math.cos(a) * d, 0, 0.5 + Math.sin(a) * d]} giro={i * 2.1} escala={e * (0.8 + rnd(i) * 0.5)} />;
    })}
    {[[2.6, -0.6, 0.5], [6.6, -1.4, 0.6], [3.4, 2.0, 0.28], [6.2, 1.2, 0.25]].map(([x, z, e], i) => (
      <Modelo key={`p${i}`} tipo={`piedra${'ABC'[i % 3]}`} position={[x, 0, z]} giro={i * 1.7} escala={e} />
    ))}
    {Array.from({ length: 6 }, (_, i) => (
      <ArbolSombra key={`a${i}`} position={[-7.5 + i * 3.4 + rnd(i) * 1.5, 0, -7 - rnd(i * 3) * 7]} semilla={i * 1.7 + 0.4} escala={0.95 + rnd(i * 7) * 0.5} />
    ))}
  </group>
);

const Nao: React.FC<{ position: [number, number, number]; t: number; escala?: number }> = ({ position, t, escala = 1 }) => (
  <group position={[position[0], position[1] + Math.sin(t * 1.1 + position[0]) * 0.15, position[2]]} rotation={[Math.sin(t * 0.9) * 0.03, 0.4, Math.sin(t * 0.7 + 1) * 0.04]} scale={escala}>
    <mesh position={[0, 0.6, 0]} castShadow>
      <boxGeometry args={[6, 1.4, 1.8]} />
      <meshStandardMaterial color="#2a1a12" roughness={0.8} />
    </mesh>
    <mesh position={[-2.6, 1.6, 0]}>
      <boxGeometry args={[1.6, 1, 1.7]} />
      <meshStandardMaterial color="#2a1a12" roughness={0.8} />
    </mesh>
    {[-1.4, 0.4, 2].map((x, i) => (
      <group key={i} position={[x, 0, 0]}>
        <mesh position={[0, 3.6, 0]}>
          <cylinderGeometry args={[0.07, 0.09, 6, 6]} />
          <meshStandardMaterial color="#2a1a12" />
        </mesh>
        <mesh position={[0, 3.6 + (i === 1 ? 0.6 : 0), 0.05]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.6, i === 1 ? 3 : 2.3, 4, 4]} />
          <meshStandardMaterial color="#e6dcc4" roughness={0.9} side={THREE.DoubleSide} emissive="#3a2010" emissiveIntensity={0.3} />
        </mesh>
      </group>
    ))}
  </group>
);


// ---------- parte 9: la ruta de Alvarado (sin personas) ----------
// huellas de herradura al galope por el camino
const herraduraGeo = pisada(0.2, 0.24).rotateY(Math.PI); // la punta mira a +z
const herraduraMat = huellaMat('casco');
const Herraduras: React.FC<{ avance: number }> = ({ avance }) => {
  const n = 360;
  const m = useMemo(() => {
    const im = new THREE.InstancedMesh(herraduraGeo, herraduraMat, n);
    im.renderOrder = 1; // encima de la tierra, que también es transparente
    im.frustumCulled = false;
    return im;
  }, []);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const u = i / n;
    // al galope: grupos de 4 cascos y un salto
    const zancada = Math.floor(i / 4);
    const uu = Math.min(1, (zancada * 4 + (i % 4) * 0.35) / n) * 0.6;
    const p = CAMINO.getPointAt(uu);
    const tg = CAMINO.getTangentAt(uu);
    const lado = (i % 2 ? 1 : -1) * 0.16 + ((zancada % 3) - 1) * 0.5;
    o.position.set(p.x - tg.z * lado, 0.021, p.z + tg.x * lado);
    o.rotation.set(0, Math.atan2(tg.x, tg.z), 0);
    o.scale.setScalar(u < avance ? 1 : 0);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
  return <primitive object={m} />;
};

const bronce = new THREE.MeshStandardMaterial({ color: '#8a6a3a', roughness: 0.35, metalness: 0.85 });
const hierro = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6, metalness: 0.6 });
/** cañón de bronce (tipo falconete) sobre su cureña de madera */
const Canon: React.FC<{ position: [number, number, number]; giro?: number }> = ({ position, giro = 0 }) => (
  <group position={position} rotation={[0, giro, 0]}>
    <mesh position={[0, 0.5, 0.1]} rotation={[Math.PI / 2 - 0.08, 0, 0]} material={bronce} castShadow>
      <cylinderGeometry args={[0.07, 0.11, 1.5, 18]} />
    </mesh>
    {[-0.55, 0.05, 0.62].map((z) => (
      <mesh key={z} position={[0, 0.5 + z * 0.08, z + 0.1]} rotation={[Math.PI / 2, 0, 0]} material={bronce}>
        <torusGeometry args={[0.1 - z * 0.02, 0.018, 8, 18]} />
      </mesh>
    ))}
    <mesh position={[0, 0.32, -0.1]} material={maderaMat} castShadow>
      <boxGeometry args={[0.32, 0.18, 1.3]} />
    </mesh>
    {[-0.24, 0.24].map((x) => (
      <group key={x} position={[x, 0.32, 0.25]}>
        <mesh rotation={[0, 0, Math.PI / 2]} material={maderaMat} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.07, 18]} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]} material={hierro}>
          <torusGeometry args={[0.32, 0.02, 6, 24]} />
        </mesh>
      </group>
    ))}
  </group>
);

/** chimalli: escudo redondo con plumas, caído en el pasto */
const chimalliTex = lienzo(512, 512, (g) => {
  // tejido de carrizo en anillos, con una greca pintada y el uso de los años
  g.fillStyle = '#b89a62';
  g.fillRect(0, 0, 512, 512);
  g.lineWidth = 5;
  for (let r = 6; r < 256; r += 6) {
    const pintado = r > 60 && r < 84 ? ['#7a2417', '#8c2c1c'] : r > 150 && r < 174 ? ['#1c4a55', '#235a66'] : ['#b8995f', '#9c7c46'];
    for (let k = 0; k < 90; k++) {
      const a = (k / 90) * Math.PI * 2;
      g.strokeStyle = pintado[(k + r / 6) % 2 | 0];
      g.globalAlpha = 0.75 + 0.25 * rnd(k * 3 + r);
      g.beginPath();
      g.arc(256, 256, r, a, a + 0.075);
      g.stroke();
    }
  }
  g.globalAlpha = 0.85;
  g.fillStyle = '#e0d2ae';
  for (let k = 0; k < 12; k++) {
    g.save();
    g.translate(256, 256);
    g.rotate((k / 12) * Math.PI * 2);
    [[-22, 92, 44, 12], [-22, 92, 12, 44], [-2, 112, 12, 24], [-2, 124, 26, 12]].forEach(([x, y, w, h]) => g.fillRect(x, y, w, h));
    g.restore();
  }
  g.globalAlpha = 1;
  for (let k = 0; k < 500; k++) {
    g.fillStyle = `rgba(40,24,10,${0.05 + rnd(k) * 0.12})`;
    g.beginPath();
    g.arc(rnd(k * 1.7) * 512, rnd(k * 2.9) * 512, 2 + rnd(k * 4.3) * 9, 0, 7);
    g.fill();
  }
});
const PLUMAS = ['#1c6b45', '#2a8a5c', '#174f3a', '#9a241c'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, side: THREE.DoubleSide }));
/** humo que sube, en capas suaves */
const humoTex = lienzo(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, 'rgba(255,255,255,.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});
export const Humo: React.FC<{ t: number; position: [number, number, number]; n?: number; color?: string }> = ({ t, position, n = 18, color = '#4a423c' }) => (
  <group position={position}>
    {Array.from({ length: n }, (_, i) => {
      const f = ((t * 0.12 + i / n) % 1);
      return (
        <sprite key={i} position={[Math.sin(i * 2.3 + t * 0.3) * 0.6 + f * 1.5, f * 7, Math.cos(i * 1.7) * 0.6]} scale={1.5 + f * 4}>
          <spriteMaterial map={humoTex} color={color} transparent opacity={0.85 * Math.sin(f * Math.PI)} depthWrite={false} fog={false} />
        </sprite>
      );
    })}
  </group>
);

/** antorchas lejanas en el llano (el ejército quiché de noche) y el volcán de cono perfecto */
const Antorchas: React.FC<{ t: number; centro: [number, number, number] }> = ({ t, centro }) => (
  <group position={centro}>
    {Array.from({ length: 140 }, (_, i) => {
      const x = (rnd(i * 1.3) - 0.5) * 90;
      const z = -(20 + rnd(i * 2.9) * 50);
      const fl = 0.75 + Math.sin(t * 9 + i * 3.1) * 0.25;
      return (
        <mesh key={i} position={[x, 1.5 + rnd(i) * 0.4, z]} scale={fl}>
          <sphereGeometry args={[0.22, 8, 6]} />
          <meshBasicMaterial color={i % 3 ? '#ffb347' : '#ff7a2a'} toneMapped={false} />
        </mesh>
      );
    })}
    <pointLight position={[0, 4, -40]} color="#ff9a40" intensity={60} distance={70} />
    <mesh position={[8, 18, -120]}>
      <coneGeometry args={[34, 40, 48]} />
      <meshStandardMaterial color="#1a1620" roughness={1} />
    </mesh>
  </group>
);

/** puesto de vigilancia mexica: plataforma de troncos con techo de palma y su bandera */
const Puesto: React.FC<{ t: number; position: [number, number, number] }> = ({ t, position }) => (
  <group position={position}>
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
      <mesh key={i} position={[x, 1.6, z]} material={maderaMat} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 3.2, 8]} />
      </mesh>
    ))}
    <mesh position={[0, 2.2, 0]} material={maderaMat} castShadow receiveShadow>
      <boxGeometry args={[2.5, 0.15, 2.5]} />
    </mesh>
    <mesh position={[0, 3.6, 0]} castShadow>
      <coneGeometry args={[2.1, 1.3, 4]} />
      <meshStandardMaterial color="#b89a5e" roughness={1} />
    </mesh>
    <Bandera t={t} position={[1.1, 2.3, 1.1]} alza={0.7} />
  </group>
);

// petate: estera tejida de palma
const petateTex = lienzo(512, 512, (g) => {
  g.fillStyle = '#b89a5e';
  g.fillRect(0, 0, 512, 512);
  const c = 32;
  for (let y = 0; y < 512; y += c)
    for (let x = 0; x < 512; x += c) {
      const h = ((x / c + y / c) % 2) === 0;
      const grd = h ? g.createLinearGradient(x, y, x, y + c) : g.createLinearGradient(x, y, x + c, y);
      grd.addColorStop(0, '#9a7c44');
      grd.addColorStop(0.5, '#d2b77a');
      grd.addColorStop(1, '#8a6c3a');
      g.fillStyle = grd;
      g.fillRect(x + 1, y + 1, c - 2, c - 2);
      g.strokeStyle = 'rgba(80,55,25,.35)';
      for (let k = 6; k < c; k += 6) {
        g.beginPath();
        if (h) { g.moveTo(x + k, y + 2); g.lineTo(x + k, y + c - 2); } else { g.moveTo(x + 2, y + k); g.lineTo(x + c - 2, y + k); }
        g.stroke();
      }
    }
});
if (petateTex) {
  petateTex.wrapS = petateTex.wrapT = THREE.RepeatWrapping;
  petateTex.repeat.set(10, 7.5);
}
/** mercancías del mercado: jitomates, mazorcas y chiles (lo que se compraba con cacao) */
const Mercancias: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={`j${i}`} position={[(i % 4) * 0.075 - 0.1, 0.035 + Math.floor(i / 4) * 0.05, Math.floor(i / 4) * 0.03 + (i % 2) * 0.02]} scale={[1, 0.82, 1]} castShadow>
        <sphereGeometry args={[0.04, 16, 12]} />
        <meshStandardMaterial color="#c8281e" roughness={0.35} />
      </mesh>
    ))}
    {[0, 1, 2].map((i) => (
      <mesh key={`m${i}`} position={[0.35 + i * 0.07, 0.03, 0.02 + i * 0.02]} rotation={[Math.PI / 2, 0, 0.3 - i * 0.2]} castShadow>
        <capsuleGeometry args={[0.028, 0.16, 6, 12]} />
        <meshStandardMaterial color={i === 1 ? '#7a2a6a' : '#e8b830'} roughness={0.6} />
      </mesh>
    ))}
    {[0, 1, 2, 3].map((i) => (
      <mesh key={`c${i}`} position={[-0.3 + i * 0.03, 0.015, 0.06 + i * 0.025]} rotation={[Math.PI / 2, 0, 1.2 + i * 0.3]} castShadow>
        <coneGeometry args={[0.014, 0.09, 8]} />
        <meshStandardMaterial color="#2f7a2a" roughness={0.4} />
      </mesh>
    ))}
  </group>
);


// ---------- parte 10: la leyenda de Tecún Umán (sin personas: el quetzal, el penacho, las huellas) ----------
/** quetzal macho (Pharomachrus mocinno): cuerpo esmeralda iridiscente, cresta redondeada, pecho rojo carmesí,
 *  cobertoras doradas que caen sobre las alas, cola blanca por debajo y dos plumas larguísimas que caen hacia atrás.
 *  aleteo 0 = posado (erguido, alas plegadas, patas sujetando); aleteo 1 = en vuelo (cuerpo horizontal, plumas detrás).
 *  rojo 0 → 1 = el pecho se tiñe de rojo */
const verdeQ = new THREE.MeshStandardMaterial({ color: '#119a58', roughness: 0.38, metalness: 0.35, emissive: '#04301a', emissiveIntensity: 0.3 });
const doradoQ = new THREE.MeshStandardMaterial({ color: '#5fb83a', roughness: 0.22, metalness: 0.6, emissive: '#1a3a08', emissiveIntensity: 0.25 });
const plumaLargaGeo = (() => {
  // pluma de cola: cinta curva que nace en 0 y cae a lo largo de -y, ancha en medio y fina en la punta
  const g = new THREE.PlaneGeometry(1, 1, 1, 24);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = 0.5 - p.getY(i); // 0 base → 1 punta
    const ancho = 0.11 * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.9)) + 0.01;
    p.setX(i, p.getX(i) * ancho);
    p.setY(i, -v);
    p.setZ(i, -v * v * 0.35);
  }
  g.computeVertexNormals();
  return g;
})();
const plumaLargaMat = new THREE.MeshStandardMaterial({ map: plumaTex, alphaTest: 0.35, roughness: 0.2, metalness: 0.55, side: THREE.DoubleSide, emissive: '#03301a', emissiveIntensity: 0.3 });
export const Quetzal: React.FC<{ t: number; position: [number, number, number]; giro?: number; aleteo?: number; rojo?: number; escala?: number }> = ({ t, position, giro = 0, aleteo = 0, rojo = 1, escala = 1 }) => {
  const vuelo = aleteo > 0;
  const ala = vuelo ? Math.sin(t * 11) : 0;
  const pecho = new THREE.Color('#0d8f52').lerp(new THREE.Color('#d0122c'), rojo);
  const respira = 1 + Math.sin(t * 3) * 0.015;
  const cabeza = vuelo ? 0 : Math.sin(t * 0.9) * 0.25 + Math.sin(t * 2.3) * 0.08;
  const inclina = vuelo ? 1.15 : 0.12; // posado casi erguido; en vuelo el cuerpo va horizontal
  return (
    <group position={position} rotation={[0, giro, 0]} scale={escala}>
      <group position={[0, 0.17, 0]} rotation={[inclina, 0, 0]}>
        {/* cuerpo: dorso esmeralda */}
        <mesh scale={[0.062 * respira, 0.135, 0.068]} material={verdeQ} castShadow>
          <sphereGeometry args={[1, 28, 20]} />
        </mesh>
        {/* pecho y vientre rojos (mitad baja y frontal) */}
        <mesh position={[0, -0.035, 0.028]} scale={[0.062 * respira, 0.08, 0.058]} castShadow>
          <sphereGeometry args={[1, 24, 18]} />
          <meshStandardMaterial color={pecho} roughness={0.55} />
        </mesh>
        {/* babero verde del pecho alto */}
        <mesh position={[0, 0.05, 0.03]} scale={[0.056, 0.04, 0.04]} material={verdeQ}>
          <sphereGeometry args={[1, 18, 12]} />
        </mesh>
        {/* cabeza con cresta redondeada en cepillo, pico amarillo y ojo grande */}
        <group position={[0, 0.125, 0.02]} rotation={[-inclina * 0.8, cabeza, 0]}>
          <mesh scale={[0.045, 0.046, 0.05]} material={verdeQ} castShadow>
            <sphereGeometry args={[1, 20, 16]} />
          </mesh>
          <mesh position={[0, 0.028, 0.006]} scale={[0.022, 0.036, 0.05]} material={verdeQ}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[0, 0.03 + Math.sin((i / 8) * Math.PI) * 0.012, 0.04 - i * 0.011]} rotation={[-0.4 - i * 0.12, 0, 0]} material={verdeQ}>
              <boxGeometry args={[0.03, 0.028, 0.006]} />
            </mesh>
          ))}
          <mesh position={[0, -0.006, 0.052]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
            <coneGeometry args={[0.012, 0.03, 10]} />
            <meshStandardMaterial color="#f5c534" roughness={0.35} />
          </mesh>
          {[-1, 1].map((l) => (
            <group key={l} position={[l * 0.036, 0.008, 0.026]}>
              <mesh>
                <sphereGeometry args={[0.0095, 12, 10]} />
                <meshStandardMaterial color="#0a0a0a" roughness={0.08} />
              </mesh>
              <mesh position={[l * 0.002, 0.003, 0.007]}>
                <sphereGeometry args={[0.0025, 6, 6]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
        </group>
        {/* alas: plegadas a los lados (posado) o abiertas con primarias negras (vuelo); cobertoras doradas encima */}
        {[-1, 1].map((l) => (
          <group key={l} position={[l * 0.06, 0.03, -0.01]} rotation={vuelo ? [0, 0, l * (0.15 + ala * 0.9)] : [0.15, l * 0.12, l * 0.08]}>
            <group position={vuelo ? [l * 0.15, 0, 0] : [l * 0.008, -0.05, -0.02]} rotation={vuelo ? [0, 0, 0] : [0.15, 0, l * 1.45]}>
              <mesh scale={vuelo ? [0.17, 0.008, 0.065] : [0.06, 0.008, 0.03]} material={verdeQ} castShadow>
                <sphereGeometry args={[1, 18, 10]} />
              </mesh>
              {Array.from({ length: vuelo ? 6 : 0 }, (_, i) => (
                <mesh key={i} position={vuelo ? [l * (0.06 + i * 0.022), -0.002, -0.05 - i * 0.004] : [l * (0.035 + i * 0.008), -0.003, -0.035 - i * 0.005]} rotation={[0, l * (vuelo ? -0.1 + i * 0.16 : 0.2 + i * 0.12), 0]}>
                  <boxGeometry args={[0.016, 0.004, vuelo ? 0.1 : 0.05]} />
                  <meshStandardMaterial color="#14201a" roughness={0.45} />
                </mesh>
              ))}
              {Array.from({ length: 5 }, (_, i) => (
                <mesh key={'c' + i} position={vuelo ? [l * (0.02 + i * 0.022), 0.006, -0.02 - i * 0.006] : [l * (0.0 + i * 0.016), 0.006, -0.012 - i * 0.008]} rotation={[0.1, l * 0.3, 0]} scale={[0.02, 0.005, vuelo ? 0.05 : 0.075]} material={doradoQ}>
                  <sphereGeometry args={[1, 10, 6]} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
        {/* capa de cobertoras largas que cae sobre las alas y los lados del pecho rojo (rasgo típico del quetzal) */}
        {!vuelo && [-1, 1].map((l) => Array.from({ length: 4 }, (_, i) => (
          <mesh key={`${l}k${i}`} position={[l * (0.056 - i * 0.003), 0.0 - i * 0.03, -0.012 - i * 0.008]} rotation={[0.12 + i * 0.04, 0, l * (0.08 + i * 0.03)]} scale={[0.02, 0.07, 0.008]} material={doradoQ} castShadow>
            <sphereGeometry args={[1, 12, 8]} />
          </mesh>
        )))}
        {/* cola: plumas blancas por debajo y las dos larguísimas verdes */}
        <group position={[0, -0.1, -0.035]}>
          <mesh rotation={[0.5, 0, 0]} position={[0, -0.03, -0.01]} scale={[0.03, 0.055, 0.01]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#f4f4f0" roughness={0.6} />
          </mesh>
          {[-1, 1].map((l) => (
            <mesh key={l} geometry={plumaLargaGeo} material={plumaLargaMat} position={[l * 0.008, 0, 0]}
              rotation={[(aleteo > 0 ? 0.25 : 0.42) + Math.sin(t * 1.7 + l) * 0.04 * (1 + aleteo * 4), 0, l * 0.04 + Math.sin(t * 1.1 + l * 2) * 0.03]} scale={[1, 0.95, 1]} castShadow />
          ))}
        </group>
      </group>
      {/* patas sujetando la percha (solo posado) */}
      {!vuelo && [-1, 1].map((l) => (
        <group key={l} position={[l * 0.022, 0.06, 0.02]}>
          <mesh position={[0, 0.0, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.04, 6]} />
            <meshStandardMaterial color="#6b5a3a" roughness={0.7} />
          </mesh>
          {[-0.5, 0, 0.5].map((a, i) => (
            <mesh key={i} position={[Math.sin(a) * 0.012, -0.02, Math.cos(a) * 0.012]} rotation={[Math.PI / 2, 0, a]}>
              <cylinderGeometry args={[0.003, 0.002, 0.024, 5]} />
              <meshStandardMaterial color="#6b5a3a" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** penacho de plumas de quetzal sobre su base de madera */
export const Penacho: React.FC<{ t: number; position: [number, number, number]; giro?: number }> = ({ t, position, giro = 0 }) => (
  <group position={position} rotation={[0, giro, 0]}>
    <mesh position={[0, 0.45, 0]} material={maderaMat} castShadow>
      <cylinderGeometry args={[0.04, 0.06, 0.9, 8]} />
    </mesh>
    <mesh position={[0, 0.95, 0]} castShadow>
      <cylinderGeometry args={[0.16, 0.14, 0.12, 20]} />
      <meshStandardMaterial color="#c8a030" roughness={0.35} metalness={0.6} />
    </mesh>
    {Array.from({ length: 27 }, (_, i) => {
      const a = (i / 26 - 0.5) * 2.9;
      return (
        <group key={i} position={[Math.sin(a) * 0.1, 1.0, -0.05 - (i % 2) * 0.02]} rotation={[-0.2 + Math.sin(t * 1.4 + i) * 0.02, 0, -a * 0.75]}>
          <mesh geometry={plumaGeo} material={plumaMats[i % 4]} position={[0, 0.5, 0]} scale={[1.3, 1.1, 1]} castShadow />
        </group>
      );
    })}
    {Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8 - 0.5) * 2.2;
      return (
        <mesh key={`r${i}`} position={[Math.sin(a) * 0.17, 1.12 + Math.cos(a) * 0.08, 0.04]} rotation={[0, 0, -a * 0.8]} castShadow>
          <coneGeometry args={[0.03, 0.26, 6]} />
          <meshStandardMaterial color={i % 2 ? '#c8102e' : '#1d4f8a'} roughness={0.5} />
        </mesh>
      );
    })}
  </group>
);

/** volcán de cono casi perfecto (Santa María), con barrancas, selva abajo y roca arriba */
const volcanGeo = (() => {
  const g = new THREE.ConeGeometry(40, 44, 96, 24, true);
  g.translate(0, 22, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const col: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const barranca = 1 - Math.pow(Math.abs(Math.sin(a * 11 + y * 0.05)), 6) * 0.08 * (1 - y / 44);
    const ens = 1 + (1 - y / 44) * 0.35; // falda más ancha abajo
    p.setXYZ(i, (x / (r || 1)) * r * barranca * ens, y, (z / (r || 1)) * r * barranca * ens);
    const h = y / 44;
    if (h < 0.55) c.setHSL(0.28, 0.45, 0.14 + h * 0.08 + rnd(i) * 0.02);
    else c.setHSL(0.08, 0.12, 0.22 + (h - 0.55) * 0.3 + rnd(i) * 0.03);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();

/** huellas de sandalia (caites) */
const caiteGeo = pisada(0.15, 0.3).rotateY(Math.PI);
const Caites: React.FC<{ centro: [number, number, number] }> = ({ centro }) => (
  <group position={centro}>
    {Array.from({ length: 26 }, (_, i) => (
      <mesh key={i} geometry={caiteGeo} material={caiteMat} renderOrder={1} position={[(i % 2 ? 0.12 : -0.12) + Math.sin(i * 0.4) * 0.3, 0.022, -i * 0.38]} rotation={[0, Math.PI + Math.sin(i * 0.4) * 0.2, 0]} />
    ))}
  </group>
);

// ---------- parte 11: Q'umarkaj, la capital quiché sobre su meseta (sin personas) ----------
const mesetaGeo = (() => {
  // meseta de roca con bordes irregulares y barrancos que la cortan; la cima es plana (plaza)
  const g = new THREE.CylinderGeometry(24, 31, 9, 96, 6, false);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const col: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const r = Math.hypot(x, z);
    const corte = Math.pow(Math.max(0, Math.sin(a * 5 + 0.7)), 8) * 5; // barrancos
    const s = r > 0.1 ? (r - corte * (0.5 - y / 18) + Math.sin(a * 13) * 0.8 + Math.sin(a * 31 + y) * 0.35) / r : 1;
    p.setX(i, x * s);
    p.setZ(i, z * s);
    const roca = 0.5 - y / 9;
    const verde = rnd(i * 7) < 0.55 && y < 3.5;
    if (verde) c.setHSL(0.27 + rnd(i) * 0.04, 0.38, 0.1 + rnd(i * 3) * 0.04);
    else c.setHSL(0.06 + rnd(i) * 0.02, 0.3, 0.12 + roca * 0.06 + rnd(i * 3) * 0.04);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();

/** una rama de pino: vara y manojos de agujas largas, con transparencia */
const ramaPinoTex = lienzo(512, 256, (g) => {
  g.lineCap = 'round';
  const punto = (u: number) => [20 + u * 440, 128 + Math.sin(u * 3) * 14] as const;
  g.strokeStyle = '#4a3422';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(...punto(0));
  for (let u = 0; u <= 1; u += 0.1) g.lineTo(...punto(u));
  g.stroke();
  for (let i = 0; i < 1500; i++) {
    const u = 0.12 + 0.88 * Math.sqrt(rnd(i * 1.3));
    const [x, y] = punto(u);
    const lado = rnd(i * 2.1) < 0.5 ? -1 : 1;
    const a = lado * (0.25 + rnd(i * 3.7) * 1.15);
    const l = (52 + 55 * rnd(i * 5.9)) * (0.6 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 0.85)));
    const v = rnd(i * 7.3);
    g.strokeStyle = `rgb(${42 + v * 62},${78 + v * 66},${34 + v * 30})`;
    g.lineWidth = 1.6 + rnd(i) * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.55, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.8);
    g.stroke();
  }
});
const pinoGeos = (() => {
  const p: number[] = [];
  const n: number[] = [];
  const uv: number[] = [];
  const c: number[] = [];
  const o = new THREE.Object3D();
  const v = new THREE.Vector3();
  for (let i = 0; i < 74; i++) {
    const h = i / 74; // de abajo hacia la punta
    const y = 1.7 + h * 4.4;
    const largo = (1.75 * Math.pow(1 - h, 0.72) + 0.3) * (0.75 + rnd(i * 3.1) * 0.45);
    const a = i * 2.4;
    for (const giro of [0.35, -1.15]) {
      o.position.set(0, y, 0);
      o.rotation.set(0, a, 0);
      o.rotateZ(-0.1 + h * 0.75 + (rnd(i * 5) - 0.5) * 0.3);
      o.rotateX(giro);
      o.updateMatrix();
      const an = largo * 0.36;
      const q = [[0, -an], [largo, -an], [largo, an], [0, -an], [largo, an], [0, an]];
      for (const [x, w] of q) {
        v.set(x, -0.16 * largo * (x / largo) ** 2, w).applyMatrix4(o.matrix);
        p.push(v.x, v.y, v.z);
        const m = Math.hypot(v.x, v.z) || 1; // normales hacia afuera: la copa se sombrea como un volumen
        n.push((v.x / m) * 0.75, 0.6, (v.z / m) * 0.75);
        uv.push(x / largo, w > 0 ? 1 : 0);
        const luz = 0.5 + 0.5 * Math.min(1, x / largo + 0.15) + 0.12 * h;
        c.push(luz, luz, luz);
      }
    }
  }
  const copa = new THREE.BufferGeometry();
  copa.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  copa.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  copa.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  copa.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return [new THREE.CylinderGeometry(0.03, 0.17, 6, 8).translate(0, 3, 0), copa];
})();
const pinoMat = new THREE.MeshStandardMaterial({ map: ramaPinoTex, vertexColors: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.4 });
/** bosque de pinos (instanciado): tronco y ramas con agujas */
const Pinos: React.FC<{ puntos: [number, number, number, number][] }> = ({ puntos }) => {
  const refs = [React.useRef<THREE.InstancedMesh>(null), React.useRef<THREE.InstancedMesh>(null)];
  const geos = pinoGeos;
  const mats = [maderaMat, pinoMat];
  React.useLayoutEffect(() => {
    const o = new THREE.Object3D();
    refs.forEach((r) => {
      if (!r.current) return;
      puntos.forEach(([x, y, z, s], i) => {
        o.position.set(x, y, z);
        o.rotation.set(0, rnd(i) * 6, (rnd(i * 2) - 0.5) * 0.08);
        o.scale.setScalar(s);
        o.updateMatrix();
        r.current!.setMatrixAt(i, o.matrix);
      });
      r.current.instanceMatrix.needsUpdate = true;
    });
  }, [puntos]);
  return (
    <group>
      {geos.map((g, j) => (
        <instancedMesh key={j} ref={refs[j]} args={[g, mats[j], puntos.length]} castShadow frustumCulled={false} />
      ))}
    </group>
  );
};

// estuco viejo: manchas de lluvia, desgaste y hiladas de piedra que se asoman
const conEstuco = (m: THREE.MeshStandardMaterial) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;\nvarying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = (modelMatrix * vec4(position, 1.0)).xyz;\nvF = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vE; varying vec3 vF;
float hE(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nE(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hE(i), hE(i+vec2(1.0,0.0)), f.x), mix(hE(i+vec2(0.0,1.0)), hE(i+vec2(1.0,1.0)), f.x), f.y); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{ vec3 w = abs(vF);
  vec2 q = w.y > 0.6 ? vE.xz : (w.x > w.z ? vE.zy : vE.xy);
  float mancha = nE(q * 0.9) * 0.5 + nE(q * 2.7) * 0.3 + nE(q * 9.0) * 0.2;
  float chorreo = w.y > 0.6 ? 0.0 : smoothstep(0.45, 0.8, nE(vec2(q.x * 3.2, q.y * 0.35)));
  float gasto = smoothstep(0.52, 0.66, nE(q * 1.4 + 7.0) * 0.6 + nE(q * 5.0) * 0.4);
  vec2 h = vec2(q.x * 1.7 + 0.5 * mod(floor(q.y * 3.4), 2.0), q.y * 3.4);
  vec2 j = abs(fract(h) - 0.5);
  float junta = smoothstep(0.42, 0.49, max(j.x * 0.98, j.y));
  vec3 piedra = vec3(0.34, 0.30, 0.24) * (0.75 + 0.5 * hE(floor(h))) * (1.0 - 0.6 * junta) * (0.7 + 0.6 * nE(q * 14.0));
  diffuseColor.rgb *= (0.62 + 0.55 * mancha) * (1.0 - 0.38 * chorreo);
  diffuseColor.rgb = mix(diffuseColor.rgb, piedra, gasto * 0.85); }`,
      );
  };
  m.customProgramCacheKey = () => 'estuco';
  return m;
};
const estucoMat = conEstuco(new THREE.MeshStandardMaterial({ color: '#e2d3bc', roughness: 0.95, envMapIntensity: 0.3 }));
const rojoMat = conEstuco(new THREE.MeshStandardMaterial({ color: '#a03a26', roughness: 0.9, envMapIntensity: 0.3 }));
const ruinaMat = new THREE.MeshStandardMaterial({ color: '#8a8476', roughness: 1 });
const musgoMat = new THREE.MeshStandardMaterial({ color: '#5a6a3a', roughness: 1 });
const quemadoMat = new THREE.MeshStandardMaterial({ color: '#2a2420', roughness: 1 });

/** pirámide escalonada con escalinata y templo arriba (ruina: más baja, gris, con musgo) */
// techo de palma: hebras que bajan, en capas
const palmaMat = new THREE.MeshStandardMaterial({
  map: repetida(
    lienzo(512, 256, (g) => {
      g.fillStyle = '#6e5630';
      g.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 5200; i++) {
        const v = rnd(i * 3.3);
        g.strokeStyle = `rgba(${90 + v * 110},${70 + v * 90},${36 + v * 50},0.75)`;
        g.lineWidth = 1 + rnd(i) * 1.6;
        const [x, y, l] = [rnd(i * 1.7) * 512, rnd(i * 2.9) * 256 - 30, 30 + rnd(i * 5.1) * 60];
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rnd(i * 7) - 0.5) * 12, y + l);
        g.stroke();
      }
    }),
    4,
    1,
  ),
  roughness: 1,
  envMapIntensity: 0.3,
  side: THREE.DoubleSide,
});
export const Templo: React.FC<{ position: [number, number, number]; base?: number; pisos?: number; giro?: number; redondo?: boolean; ruina?: boolean; quemado?: number }> = ({ position, base = 8, pisos = 4, giro = 0, redondo = false, ruina = false, quemado = 0 }) => {
  const alto = ruina ? 0.55 : 1.4;
  const m = ruina ? ruinaMat : quemado > 0.5 ? quemadoMat : estucoMat;
  const n = ruina ? Math.max(2, pisos - 2) : pisos;
  return (
    <group position={position} rotation={[0, giro, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const s = base * (1 - i * 0.18);
        return redondo ? (
          <mesh key={i} position={[0, alto * (i + 0.5), 0]} material={i === n - 1 && ruina ? musgoMat : m} castShadow receiveShadow>
            <cylinderGeometry args={[s / 2 - 0.3, s / 2, alto, 28]} />
          </mesh>
        ) : (
          <mesh key={i} position={[0, alto * (i + 0.5), 0]} material={i === n - 1 && ruina ? musgoMat : m} castShadow receiveShadow>
            <boxGeometry args={[s, alto, s]} />
          </mesh>
        );
      })}
      {/* escalinata */}
      {ruina ? (
        <mesh position={[0, (alto * n) / 2, base / 2 - 0.2]} rotation={[Math.atan2(alto * n, base * 0.45), 0, 0]} material={ruinaMat} castShadow>
          <boxGeometry args={[base * 0.22, 0.25, Math.hypot(alto * n, base * 0.45)]} />
        </mesh>
      ) : (
        <>
          {/* peldaños de verdad, con una alfarda a cada lado */}
          {Array.from({ length: n * 5 }, (_, i) => {
            const h = (alto * n * (i + 1)) / (n * 5);
            const z = base / 2 + 0.12 + base * 0.09 * (1 - (h - alto * 0.2) / alto); // sigue la línea de las orillas de cada cuerpo
            return (
              <mesh key={i} position={[0, h - alto * 0.1, z - 0.5]} material={quemado > 0.5 ? quemadoMat : estucoMat} castShadow receiveShadow>
                <boxGeometry args={[base * 0.2, alto * 0.2, 1]} />
              </mesh>
            );
          })}
          {[-1, 1].map((l) => (
            <mesh key={l} position={[l * base * 0.12, (alto * n) / 2, base / 2 + 0.05 + base * 0.09 * (1 - n / 2)]} rotation={[Math.atan2(alto, base * 0.09), 0, 0]} material={quemado > 0.5 ? quemadoMat : rojoMat} castShadow receiveShadow>
              <boxGeometry args={[base * 0.045, 0.45, n * Math.hypot(alto, base * 0.09)]} />
            </mesh>
          ))}
          {/* cornisa roja en el borde de cada cuerpo */}
          {!redondo &&
            Array.from({ length: n }, (_, i) => (
              <mesh key={`c${i}`} position={[0, alto * (i + 1) - 0.09, 0]} material={quemado > 0.5 ? quemadoMat : rojoMat} castShadow>
                <boxGeometry args={[base * (1 - i * 0.18) + 0.12, 0.17, base * (1 - i * 0.18) + 0.12]} />
              </mesh>
            ))}
        </>
      )}
      {!ruina && (
        <group position={[0, alto * n, 0]}>
          <mesh position={[0, 0.9, 0]} material={quemado > 0.5 ? quemadoMat : rojoMat} castShadow>
            <boxGeometry args={[base * 0.32, 1.8, base * 0.28]} />
          </mesh>
          <mesh position={[0, 0.6, base * 0.141]}>
            <planeGeometry args={[0.6, 1.2]} />
            <meshBasicMaterial color="#120a06" />
          </mesh>
          {/* marco de la puerta y friso del templo */}
          {[-0.37, 0.37].map((x) => (
            <mesh key={x} position={[x, 0.62, base * 0.143]} material={quemado > 0.5 ? quemadoMat : estucoMat} castShadow>
              <boxGeometry args={[0.15, 1.24, 0.14]} />
            </mesh>
          ))}
          <mesh position={[0, 1.3, base * 0.143]} material={quemado > 0.5 ? quemadoMat : estucoMat} castShadow>
            <boxGeometry args={[0.98, 0.16, 0.18]} />
          </mesh>
          <mesh position={[0, 1.6, 0]} material={quemado > 0.5 ? quemadoMat : estucoMat} castShadow>
            <boxGeometry args={[base * 0.335, 0.14, base * 0.295]} />
          </mesh>
          {quemado < 0.5 && (
            <group position={[0, 1.66, 0]}>
              {[0, 1, 2, 3].map((i) => (
                <mesh key={i} position={[0, 0.42 + i * 0.44, 0]} rotation={[0, Math.PI / 4, 0]} material={palmaMat} castShadow>
                  <cylinderGeometry args={[base * (0.2 - i * 0.055), base * (0.275 - i * 0.055), 0.62, 4, 1, i < 3]} />
                </mesh>
              ))}
              <mesh position={[0, 2.06, 0]} material={palmaMat} castShadow>
                <boxGeometry args={[base * 0.075, 0.16, base * 0.06]} />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
};

const llamaTex = lienzo(64, 128, (g) => {
  const gr = g.createRadialGradient(32, 92, 2, 32, 80, 50);
  gr.addColorStop(0, 'rgba(255,250,210,1)');
  gr.addColorStop(0.3, 'rgba(255,190,70,0.95)');
  gr.addColorStop(0.65, 'rgba(240,90,20,0.6)');
  gr.addColorStop(1, 'rgba(120,20,0,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(32, 2);
  g.bezierCurveTo(60, 50, 64, 100, 32, 126);
  g.bezierCurveTo(0, 100, 4, 50, 32, 2);
  g.fill();
});
/** fuego: llamas que suben y parpadean, con su luz */
export const Fuego: React.FC<{ t: number; position: [number, number, number]; escala?: number; n?: number; luz?: number }> = ({ t, position, escala = 1, n = 9, luz = 25 }) => (
  <group position={position} scale={escala}>
    {Array.from({ length: n }, (_, i) => {
      const f = (t * 1.6 + i / n) % 1;
      const x = Math.sin(i * 2.4) * 0.5;
      const z = Math.cos(i * 1.9) * 0.5;
      return (
        <sprite key={i} position={[x * (1 - f * 0.5), 0.6 + f * 1.4, z * (1 - f * 0.5)]} scale={[0.9 * (1 - f * 0.6), 1.8 * (1 - f * 0.4), 1]}>
          <spriteMaterial map={llamaTex} transparent opacity={Math.sin(f * Math.PI) * 0.95} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
        </sprite>
      );
    })}
    <pointLight position={[0, 1.4, 0]} color="#ff8a30" intensity={luz * (0.85 + Math.sin(t * 13) * 0.15)} distance={18 * escala} />
  </group>
);

const cartaTex = lienzo(512, 680, (g) => {
  g.fillStyle = '#e9dcb8';
  g.fillRect(0, 0, 512, 680);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(120,90,40,${rnd(i) * 0.06})`;
    g.fillRect(rnd(i * 2) * 512, rnd(i * 3) * 680, 30, 30);
  }
  g.strokeStyle = '#3a2410';
  g.lineWidth = 2.2;
  for (let l = 0; l < 22; l++) {
    const y = 70 + l * 26;
    g.beginPath();
    let x = 50 + (l === 0 ? 60 : 0);
    g.moveTo(x, y);
    while (x < 460 - rnd(l) * 60) {
      const w = 8 + rnd(x * 0.3 + l) * 26;
      for (let s = 0; s < w; s += 3) g.lineTo(x + s, y + Math.sin((x + s) * 0.9 + l) * 3.5);
      x += w + 7;
      g.moveTo(x, y);
    }
    g.stroke();
  }
  g.font = 'italic 34px serif';
  g.fillStyle = '#3a2410';
  g.fillText('1524', 380, 640);
});

export const CAPITAL = P(-110, 0, -70);
const pinosCapital: [number, number, number, number][] = (() => {
  const r: [number, number, number, number][] = [];
  for (let i = 0; i < 260; i++) {
    const a = rnd(i * 1.7) * Math.PI * 2;
    const d = 33 + rnd(i * 2.3) * 40;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (z > 20 && Math.abs(x) < 9) continue; // la calzada y el llano del campamento
    if (z > 38 && z < 90 && Math.abs(x) < 32) continue;
    r.push([CAPITAL.x + x, 0, CAPITAL.z + z, 0.9 + rnd(i * 5) * 0.8]);
  }
  return r;
})();
const pinosRuina: [number, number, number, number][] = Array.from({ length: 22 }, (_, i) => {
  const a = rnd(i * 4.1) * Math.PI * 2;
  const d = 6 + rnd(i * 6.7) * 15;
  return [CAPITAL.x + Math.cos(a) * d, 9, CAPITAL.z + Math.sin(a) * d, 0.7 + rnd(i) * 0.5] as [number, number, number, number];
});

const oroMat = new THREE.MeshStandardMaterial({ color: '#ffc838', roughness: 0.3, metalness: 0.45, emissive: '#5a3a00', emissiveIntensity: 0.35 });
/** hojas de oro apiladas sobre un petate (aparecen una a una) */
const HojasOro: React.FC<{ position: [number, number, number]; n: number }> = ({ position, n }) => (
  <group position={position}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
      <planeGeometry args={[2.2, 1.6]} />
      <meshStandardMaterial map={petateTex} roughness={1} />
    </mesh>
    {Array.from({ length: Math.floor(n) }, (_, i) => {
      const pila = i % 5;
      return (
        <mesh key={i} material={oroMat} position={[(pila - 2) * 0.38 + (rnd(i) - 0.5) * 0.04, 0.02 + Math.floor(i / 5) * 0.012, (rnd(i * 3) - 0.5) * 0.06]} rotation={[0, (rnd(i * 7) - 0.5) * 0.3, 0]} castShadow>
          <boxGeometry args={[0.3, 0.008, 0.3]} />
        </mesh>
      );
    })}
  </group>
);

const Capital: React.FC<{ t: number; li: number; t0: number; t1: number; iximche?: boolean }> = ({ t, li, t0, t1, iximche = false }) => {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const X = CAPITAL.x;
  const Z = CAPITAL.z;
  const ruina = li === 8;
  const arde = iximche ? (li === 7 ? k(t0 + 3.5, t0 + 6) : 0) : li === 10 ? k(t0 + 0.6, t0 + 2.6) : li === 0 || li === 6 ? (li === 0 ? 1 : k(t0 + 6.5, t1 - 0.5)) : 0;
  const H = 9; // altura de la meseta
  const templos: [number, number, number, number, boolean][] = iximche
    ? [
        [-6, -8, 6.5, 0, false], // templos 2 y 3 de la plaza A
        [6, -8, 6.5, 0, false],
        [12, 8, 5, -0.4, false],
      ]
    : [
        [0, -6, 9, 0, false], // templo de Tohil
        [-11, 2, 6, 0.4, true], // templo redondo de Q'ukumatz
        [10, -1, 5.5, -0.3, false],
        [5, 9, 4.5, 0.2, false],
      ];
  return (
    <group>
      <mesh geometry={mesetaGeo} position={[X, H / 2 - 0.05, Z]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      {/* la plaza encalada en la cima */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[X, H + 0.02, Z]} receiveShadow>
        <circleGeometry args={[23, 64]} />
        {ruina ? <meshStandardMaterial color="#7a8a50" roughness={1} /> : <primitive object={estucoMat} attach="material" />}
      </mesh>
      {ruina && <Pasto n={9000} radio={22} alto={0.35} centro={[X, H, Z]} hueco={0} />}
      {/* la única entrada: una calzada angosta que sube desde el llano */}
      <mesh position={[X, H / 2 - 0.2, Z + 32.5]} rotation={[Math.atan2(H, 14), 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.4, 0.6, Math.hypot(H, 14) + 1]} />
        <meshStandardMaterial color="#6e5a44" roughness={1} />
      </mesh>
      {templos.map(([x, z, b, g, red], i) => (
        <Templo key={i} position={[X + x, H, Z + z]} base={b} pisos={i === 0 ? 5 : 4} giro={g} redondo={red} ruina={ruina} quemado={li === 6 || li === 10 ? arde : li === 0 ? 0.2 : 0} />
      ))}
      {/* juego de pelota y palacios bajos */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[X - 3 + s * 2.2, H + (ruina ? 0.3 : 0.6), Z + 5]} material={ruina ? ruinaMat : estucoMat} castShadow receiveShadow>
          <boxGeometry args={[1.6, ruina ? 0.6 : 1.2, 9]} />
        </mesh>
      ))}
      {iximche &&
        [-1, 1].map((s) => (
          <mesh key={`j2${s}`} position={[X + 8 + s * 2.2, H + (ruina ? 0.3 : 0.6), Z - 14]} rotation={[0, Math.PI / 2, 0]} material={ruina ? ruinaMat : estucoMat} castShadow receiveShadow>
            <boxGeometry args={[1.6, ruina ? 0.6 : 1.2, 8]} />
          </mesh>
        ))}
      {iximche && (
        <mesh position={[X, H - 0.4, Z + 12]} rotation={[0, 0.1, 0]}>
          <boxGeometry args={[46, 1, 2.2]} />
          <meshStandardMaterial color="#2a2018" roughness={1} />
        </mesh>
      )}
      {iximche && <ArbolSombra position={[X - 16, H, Z + 6]} semilla={7.7} escala={1.6} />}
      {[[-10, -10, 7], [12, 10, 6], [-14, 12, 5], [14, -12, 6]].map(([x, z, w], i) => (
        <mesh key={i} position={[X + x, H + (ruina ? 0.25 : 0.7), Z + z]} material={ruina ? ruinaMat : estucoMat} castShadow receiveShadow>
          <boxGeometry args={[w, ruina ? 0.5 : 1.4, 3]} />
        </mesh>
      ))}
      <Pinos puntos={pinosCapital} />
      {ruina && <Pinos puntos={pinosRuina} />}

      {/* la ciudad en llamas */}
      {arde > 0 && (
        <group>
          {templos.map(([x, z, b], i) => (
            <group key={i}>
              <Fuego t={t + i} position={[X + x, H + 1.4 * 4.5, Z + z]} escala={(1.6 + b * 0.12) * arde} luz={li === 0 ? 30 : 40} />
              <Humo t={t + i * 2} position={[X + x, H + 7, Z + z]} n={14} color="#2a2420" />
            </group>
          ))}
          {[[-10, -10], [12, 10], [-14, 12], [14, -12], [-3, 5]].map(([x, z], i) => (
            <Fuego key={`p${i}`} t={t + i * 0.7} position={[X + x, H + 1.2, Z + z]} escala={1.4 * arde} n={7} luz={14} />
          ))}
        </group>
      )}

      {/* los dos señores (sin personas): dos penachos sobre pieles de jaguar, frente al fuego */}
      {!iximche && (li === 0 || li === 6) && (
        <group position={[X + 3, 0, Z + 68]}>
          <Piel position={[-0.7, 0.03, 0]} giro={0.15} escala={1.2} />
          <Piel position={[0.9, 0.03, 0.1]} giro={-0.2} escala={1.2} />
          <Penacho t={t} position={[-0.7, 0, -0.3]} giro={0.1} />
          <Penacho t={t + 0.5} position={[0.9, 0, -0.2]} giro={-0.15} />
          {li === 6 && <Jicaras position={[0.1, 0, 0.9]} n={6} />}
          {li === 6 && <Fuego t={t} position={[0.1, 0, 2.6]} escala={0.6 * k(t0 + 3.5, t0 + 5)} n={6} luz={10} />}
          {li === 0 && <Fuego t={t} position={[0.1, 0, 2.6]} escala={0.6} n={6} luz={10} />}
        </group>
      )}
      {/* los mensajeros: huellas de caites que bajan por la calzada */}
      {!iximche && li === 2 && <Caites centro={[X + 0.2, 0, Z + 69]} />}
      {iximche && (li === 0 || li === 6) && <HojasOro position={[X + 3, 0, Z + 68]} n={li === 0 ? Math.min(60, (t - t0) * 14) : 60} />}
      {iximche && li === 6 && <Caites centro={[X - 0.5, 0, Z + 64]} />}
      {iximche && li === 4 && (
        <group position={[X - 9, 0, Z + 70]}>
          <Bandera t={t} position={[0, 1.6, 0]} alza={1} tex={borgonaTex} penacho={false} />
          <Bandera t={t + 1} position={[2.2, 1.75, 0.3]} alza={Math.max(0.02, k(t0 + 1, t0 + 3))} />
          {[[3.5, 1.5, 0.3], [4.6, 0.6, -0.4], [1.2, 2.2, 0.8]].map(([x, z, g], i) => (
            <Guardia key={i} v={i} position={[x, 0, z]} giro={g} />
          ))}
        </group>
      )}
      {iximche && li === 5 && <Bandera t={t} position={[X, H + 1.6, Z + 4]} alza={Math.max(0.02, k(t0 + 1, t0 + 3.5))} tex={borgonaTex} penacho={false} />}
      {iximche && li === 9 &&
        [[-40, 0, 1], [5, 25, 1.1], [50, 5, 0.9]].map(([x, z, e], i) => (
          <mesh key={i} geometry={volcanGeo} position={[X + x, -1, Z + 230 + z]} scale={e}>
            <meshStandardMaterial vertexColors roughness={1} />
          </mesh>
        ))}
      {/* Alvarado llega a la plaza y los guerreros kaqchikeles forman a los lados */}
      {iximche && li === 5 && (
        <>
          <Caballo tipo="caballero" paso="quieto" ciclo={0} t={t} position={[X + 2.7, H, Z + 1.6]} giro={0.35} />
          <Gente mov="guardia" compases={3} ciclo={t / 3} quienes={[1, 1.9, 2.8, 3.7, 4.6, 5.5].map((x, i) => ({ p: [X + x, H, Z - 1.2 + x * 0.12], giro: 0.25 - x * 0.05, fase: (i % 3) / 3 }))} />
        </>
      )}
      {/* el campamento de Alvarado en el llano */}
      {!iximche && (li === 4 || li === 5 || li === 9) && (
        <group position={[X - 9, 0, Z + 70]}>
          <Bandera t={t} position={[0, 1.6, 0]} alza={li === 4 ? Math.max(0.02, k(t0 + 2.5, t0 + 4.5)) : 1} tex={borgonaTex} penacho={false} />
          <Canon position={[2.5, 0, 1.5]} giro={-0.5} />
          <Canon position={[4.2, 0, 0.6]} giro={-0.3} />
          <Humo t={t} position={[-2, 0, 2]} n={10} color="#8a8070" />
          <Fuego t={t} position={[-2, 0, 2]} escala={0.5} n={6} luz={8} />
          {Array.from({ length: 24 }, (_, i) => (
            <mesh key={i} geometry={herraduraGeo} material={herraduraMat} renderOrder={1} position={[9 - i * 0.42, 0.022, 2.5 + Math.sin(i * 0.5) * 0.3 + (i % 2) * 0.18]} rotation={[0, -Math.PI / 2, 0]} />
          ))}
        </group>
      )}
      {/* la trampa que denunció: leña apilada en la entrada */}
      {!iximche && li === 5 &&
        Array.from({ length: 6 }, (_, j) => (
          <group key={j} position={[X + (j % 2 ? 1.9 : -1.9), H, Z + 22 - Math.floor(j / 2) * 2.2]}>
            {Array.from({ length: 9 }, (_, i) => (
              <mesh key={i} position={[(i % 3 - 1) * 0.22, 0.12 + Math.floor(i / 3) * 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={maderaMat} castShadow>
                <cylinderGeometry args={[0.1, 0.1, 1.4, 6]} />
              </mesh>
            ))}
          </group>
        ))}
      {/* la carta de fray Bartolomé de las Casas */}
      {!iximche && li === 7 && (
        <group position={[X + 20, 0, Z + 62]}>
          <mesh position={[0, 0.4, 0]} material={maderaMat} castShadow receiveShadow>
            <boxGeometry args={[2.4, 0.8, 1.4]} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0.08]} position={[-0.2, 0.81, 0]} receiveShadow>
            <planeGeometry args={[0.75, 1.0]} />
            <meshStandardMaterial map={cartaTex} roughness={0.95} />
          </mesh>
          <mesh position={[0.6, 0.88, -0.3]}>
            <cylinderGeometry args={[0.07, 0.08, 0.14, 16]} />
            <meshStandardMaterial color="#1a1a22" roughness={0.3} metalness={0.4} />
          </mesh>
          <mesh position={[0.45, 0.95, -0.15]} rotation={[0.2, 0, 0.9]}>
            <coneGeometry args={[0.035, 0.5, 6]} />
            <meshStandardMaterial color="#f2efe6" roughness={0.8} />
          </mesh>
          <mesh position={[-0.9, 0.95, -0.4]}>
            <cylinderGeometry args={[0.04, 0.04, 0.3, 10]} />
            <meshStandardMaterial color="#efe6cc" roughness={0.7} />
          </mesh>
          <Fuego t={t} position={[-0.9, 0.85, -0.4]} escala={0.12} n={4} luz={4} />
        </group>
      )}
      {/* hoy: las ruinas entre pinos y, de este lado de la sierra, nuestro rambután */}
      {li === 8 && (
        <group position={[X + 6, 0, Z + 74]}>
          <Arbol position={[0, 0, 0]} escala={0.8} racimos={8} />
          <Pasto n={4000} radio={7} alto={0.3} centro={[0, 0, 0]} hueco={0} />
        </group>
      )}
      <Pasto n={12000} radio={24} alto={0.3} centro={[X + 3, 0, Z + 68]} hueco={2.6} />
    </group>
  );
};

const CX = CAPITAL.x;
const CZ = CAPITAL.z;
export const TOMAS_CAPITAL: Record<number, [number[], number[], number[], number[]]> = {
  0: [[CX + 4.5, 1.3, CZ + 77], [CX + 3.5, 1.9, CZ + 75], [CX + 3, 1.2, CZ + 68], [CX, 11, CZ]],
  1: [[CX + 50, 34, CZ + 80], [CX + 24, 24, CZ + 52], [CX, 9, CZ], [CX, 11, CZ - 4]],
  2: [[CX + 1.5, 1.4, CZ + 76], [CX + 1, 2.8, CZ + 72], [CX, 0, CZ + 66], [CX, 10, CZ + 20]],
  3: [[CX - 55, 34, CZ + 35], [CX - 34, 38, CZ + 62], [CX, 4, CZ], [CX, 6, CZ + 20]],
  4: [[CX - 4, 1.8, CZ + 80], [CX - 6, 2.6, CZ + 83], [CX - 9, 2, CZ + 70], [CX - 2, 8, CZ + 30]],
  5: [[CX, H_(1.8), CZ + 27], [CX, H_(1.8), CZ + 23], [CX, H_(1.2), CZ + 12], [CX, H_(2), CZ - 6]],
  6: [[CX + 5.5, 1.4, CZ + 74], [CX + 2, 4, CZ + 84], [CX + 1.5, 1.2, CZ + 68], [CX, 11, CZ]],
  10: [[CX + 8, 3, CZ + 70], [CX + 3, 5, CZ + 80], [CX, 9, CZ + 10], [CX, 11, CZ]],
  7: [[CX + 20.3, 2.0, CZ + 63.2], [CX + 20.1, 1.5, CZ + 62.6], [CX + 19.9, 0.8, CZ + 62], [CX + 19.8, 0.8, CZ + 62]],
  8: [[CX + 34, 32, CZ + 62], [CX + 9, 2.2, CZ + 80], [CX, 9, CZ], [CX + 6, 2.4, CZ + 74]],
  9: [[CX - 4, 1.8, CZ + 80], [CX - 2, 3, CZ + 84], [CX - 9, 1.8, CZ + 70], [CX - 4, 8, CZ + 10]],
};
export const TOMAS_IXIMCHE: Record<number, [number[], number[], number[], number[]]> = {
  0: [[CX + 3.9, 1.3, CZ + 70.2], [CX + 3.4, 0.9, CZ + 69.6], [CX + 3, 0.05, CZ + 68], [CX + 3, 0.1, CZ + 67.8]],
  1: [[CX + 50, 34, CZ + 80], [CX + 24, 24, CZ + 52], [CX, 9, CZ], [CX, 11, CZ - 4]],
  2: [[CX - 30, H_(3), CZ + 26], [CX - 35, H_(7), CZ + 30], [CX - 16, H_(4), CZ + 6], [CX - 10, H_(3), CZ - 2]],
  3: [[CX + 26, H_(24), CZ + 30], [CX - 22, H_(22), CZ + 28], [CX, H_(0), CZ + 2], [CX - 2, H_(0), CZ - 6]],
  4: [[CX - 4, 1.8, CZ + 80], [CX - 6, 2.6, CZ + 83], [CX - 7, 2, CZ + 70], [CX - 4, 6, CZ + 40]],
  5: [[CX + 4.2, H_(1.7), CZ + 12], [CX + 3.6, H_(1.5), CZ + 9], [CX + 1.9, H_(1.9), CZ + 3], [CX + 2, H_(1.9), CZ + 3]],
  6: [[CX + 4.2, 1.6, CZ + 71.5], [CX + 3, 2.6, CZ + 73], [CX + 3, 0.05, CZ + 68], [CX - 0.5, 0.2, CZ + 62]],
  7: [[CX + 30, 6, CZ + 85], [CX + 14, 8, CZ + 70], [CX, 10, CZ], [CX, 12, CZ]],
  8: [[CX + 34, 32, CZ + 62], [CX + 9, 2.2, CZ + 80], [CX, 9, CZ], [CX + 6, 2.4, CZ + 74]],
  9: [[CX, 4, CZ + 115], [CX + 4, 6, CZ + 125], [CX, 3, CZ + 230], [CX + 5, 12, CZ + 240]],
};
function H_(y: number) {
  return 9 + y;
}

// ---------- parte 13: el lago de Atitlán (sin personas: canoas, islas, calzada, huellas) ----------
export const LAGO = P(150, 0, -40);
/** ondas en el agua (los que se lanzaron a nadar) */
const Ondas: React.FC<{ t: number; centro: [number, number, number]; n?: number }> = ({ t, centro, n = 8 }) => (
  <group position={centro}>
    {Array.from({ length: n }, (_, i) => {
      const f = (t * 0.5 + i / n) % 1;
      return (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(rnd(i) - 0.5) * 6, 0.1, (rnd(i * 3) - 0.5) * 4]} scale={0.3 + f * 2.2}>
          <ringGeometry args={[0.9, 1, 32]} />
          <meshBasicMaterial color="#e8f4f4" transparent opacity={(1 - f) * 0.7} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);
const Lago: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const X = LAGO.x;
  const Z = LAGO.z;
  const u = t - t0;
  // un pulso que sube y baja suave (el caballo se para de manos)
  const pulso = (a: number, b: number) => Math.sin(Math.PI * k(t0 + a, t0 + b)) ** 0.7;
  return (
    <group>
      <VolcanesAtitlan position={[X, 0, Z + 10]} />
      <AguaLago t={t} position={[X, 0.08, Z + 42.6]} ancho={600} fondo={420} />
      {/* la isla poblada y la otra isla, adonde escaparon nadando */}
      <Cerro position={[X, 0, Z + 14]} radio={9.5} cima={1.5} arboles={4} matas={26} />
      <TemploLago position={[X, 1.1, Z + 13.5]} />
      <Casa position={[X - 5.4, 0.62, Z + 15.5]} giro={0.5} escala={0.62} />
      <Casa position={[X + 5.4, 0.62, Z + 15]} giro={-0.5} escala={0.62} />
      <Cerro position={[X - 27, 0, Z - 5]} radio={8} cima={1.8} arboles={7} matas={24} />
      <Casa position={[X - 25, 1.25, Z - 3]} giro={0.7} escala={0.62} />
      <Calzada position={[X, 0.3, Z + 33]} largo={20} />
      <Tules puntos={tulesLago} t={t} />
      {/* tierra firme: playa, pasto y el pueblo de la orilla */}
      <Vereda position={[X, 0.016, Z + 44]} ancho={4.5} largo={150} giro={Math.PI / 2} color="#c9b58e" />
      <Pasto n={11000} radio={15} alto={0.3} centro={[X, 0, Z + 60]} hueco={0} />
      {(li === 7 || li === 8) && <PuebloLago position={[X + 27, 0, Z + 53]} giro={-0.69} />}
      {([[-16, 60, 1.1], [-23, 53, 1.3], [52, 60, 1.2], [-13, 70, 1.2], [44, 52, 1.4], [-33, 50, 1.2]] as number[][]).map(([x, z, e], i) => (
        <ArbolSombra key={i} position={[X + x, 0, Z + z]} semilla={i * 3.3 + 1} escala={e} />
      ))}
      {li === 0 && <Flota t={t} position={[X + 14, 0.08, Z - 17]} metros={u * 1.5} ojo={ojoLago(0)} />}
      {li === 6 && <Flota t={t} position={[X - 40, 0.08, Z - 22]} metros={u * 1.5} ojo={ojoLago(6)} />}
      {/* la columna de Alvarado llega por la orilla */}
      {li === 2 &&
        ([['caballero', 0, 0], ['caballo', -2.9, 1.5], ['caballero', -3.5, -1], ['caballero', -6.6, 0.6]] as [Montura, number, number][]).map(([tipo, dx, dz], i) => (
          <Caballo key={i} tipo={tipo} paso="paso" ciclo={(u * 1.35) / 1.6 + i * 0.37} t={t + i} position={[X - 5 + dx + u * 1.35, 0, Z + 48 + dz]} giro={Math.PI / 2} />
        ))}
      {(li === 2 || li === 9) && <Bandera t={t} position={[X + 4.5, 1.6, Z + 46.5]} alza={li === 2 ? Math.max(0.02, k(t0 + 1, t0 + 3)) : 1} tex={borgonaTex} penacho={false} />}
      {li === 5 && <Bandera t={t} position={[X + 2.5, 2.4, Z + 19]} alza={Math.max(0.02, k(t0 + 0.6, t0 + 2.4))} tex={borgonaTex} penacho={false} />}
      {/* la pelea en la orilla: escudos de la isla y flechas que cruzan el agua */}
      {/* estandartes y discos de plumas de los tz'utujiles, de pie junto al templo y en la orilla */}
      {li !== 2 && li !== 4 && li !== 9 && ([[-3.7, 19.2, 0.12], [3.7, 19.2, -0.12]] as number[][]).map(([x, z, g], i) => <EstandarteMaya key={`e${i}`} t={t} v={i ? 1 : 0} position={[X + x, 0.55, Z + z]} giro={g} />)}
      {(li === 3 || li === 5 || li === 0) && ([[-6, 18, 0.3], [6, 18, -0.3]] as number[][]).map(([x, z, g], i) => <DiscoPlumas key={`d${i}`} t={t + i} v={i ? 2 : 0} position={[X + x, 0.4, Z + z]} giro={g} />)}
      {(li === 7 || li === 8) && (
        <group position={[X + 27, 0, Z + 53]} rotation={[0, -0.69, 0]}>
          {[-3.1, 3.1].map((x, i) => <EstandarteMaya key={x} t={t + i} v={i ? 1 : 0} position={[x, 0, 8.5]} />)}
          {[-4.7, 4.7].map((x, i) => <DiscoPlumas key={x} t={t + i} v={i ? 2 : 1} position={[x, 0, 7]} />)}
          <Armero t={t} position={[-1.2, 0, 11.5]} giro={0.15} />
        </group>
      )}
      {/* los arqueros tz'utujiles tiran desde la orilla: cada flecha sale de un arco en el momento en que suelta */}
      {li === 3 &&
        ARQUEROS_LAGO.map(([x, z, fase], i) => {
          const pie = new THREE.Vector3(X + x, alturaCerro(x, z - 14, 9.5, 1.5), Z + z);
          const giro = -0.42 - x * 0.02;
          const c = u / TIRO + fase - SUELTA;
          const f = ((c - Math.floor(c)) * TIRO) / 1.15;
          const tiro = Math.floor(c);
          const b = new THREE.Vector3(X + x - 8.5 + (rnd(i * 3 + tiro) - 0.5) * 3, 0.1, Z + 39 + rnd(i * 5 + tiro * 2) * 5);
          return (
            <React.Fragment key={i}>
              <Gente mov="flecha" compases={1} ciclo={u / TIRO + fase} quienes={[{ p: [pie.x, pie.y, pie.z], giro }]} />
              {f < 1 && <Flecha a={pie.clone().add(new THREE.Vector3(Math.sin(giro) * 0.75, 1.42, Math.cos(giro) * 0.75))} b={b} u={f} escala={1.15} />}
            </React.Fragment>
          );
        })}
      {/* los que pelearon en la orilla se repliegan por la calzada */}
      {li === 3 && <Gente mov="marcha" ciclo={(u * 1.7) / 1.35} quienes={[0, 1, 2, 3, 4].map((i) => ({ p: [X + (i % 2 ? 0.3 : -0.3), 0.3, Z + 41 - i * 1.7 - u * 1.7], giro: Math.PI }))} />}
      {/* la guardia de la isla, y los guerreros kaqchikeles que marchan con Alvarado */}
      {[0, 1, 3, 4, 5].includes(li) && <Gente mov="guardia" compases={2} ciclo={t / 3} quienes={(li === 5 ? [[-3.4, 21.6], [-1.3, 22], [1.3, 22], [3.4, 21.6], [-1.9, 18.7], [1.9, 18.7]] : [[-1.9, 18.7], [1.9, 18.7], [-1.2, 21.8], [1.2, 21.8]]).map(([x, z]) => ({ p: [X + x, alturaCerro(x, z - 14, 9.5, 1.5), Z + z], giro: x * 0.06 }))} />}
      {(li === 2 || li === 9) && (
        <Gente
          mov="marcha"
          ciclo={(u * 1.35) / 1.35}
          quienes={Array.from({ length: li === 2 ? 15 : 8 }, (_, i) => {
            const s = li === 2 ? 1 : -1;
            const f = Math.floor(i / 3);
            const x = li === 2 ? (i < 6 ? -10 + i * 1.7 : -10.5 - (f - 2) * 1.6) : 8 + f * 1.6;
            const z = li === 2 && i < 6 ? 45.2 + rnd(i) * 0.25 : 47 + (i % 3) * 1.1 + rnd(i) * 0.3;
            return { p: [X + x + s * u * 1.35, 0.01, Z + z], giro: (s * Math.PI) / 2 };
          })}
        />
      )}
      {/* los caballos no caben: uno se para de manos en la entrada de la calzada */}
      {li === 4 && (
        <>
          <Caballo tipo="caballero" paso="quieto" ciclo={0} alza={0.85 * Math.max(pulso(0.2, 2.2), 0.7 * pulso(2.4, 3.9))} t={t} position={[X, 0.02, Z + 45.2]} giro={Math.PI} />
          <Caballo tipo="caballo" paso="quieto" ciclo={0} t={t + 2} position={[X - 2.7, 0, Z + 46.6]} giro={2.5} />
          <Caites centro={[X + 0.1, 0.34, Z + 42]} />
        </>
      )}
      {/* se lanzan al agua: salpicaduras que avanzan de una isla a la otra */}
      {li === 5 &&
        Array.from({ length: 9 }, (_, i) => {
          const f = k(t0 + 2.2 + i * 0.22, t1 + 1.5 + i * 0.3);
          const [x, z] = [X - 8.5 - f * 10 + (rnd(i) - 0.5) * 3, Z + 10 - f * 9 + (rnd(i * 3) - 0.5) * 5];
          return f > 0 ? (
            <React.Fragment key={i}>
              <Ondas t={t + i * 0.7} centro={[x, 0.02, z]} n={2} />
              <Gente mov="nada" compases={1} ciclo={t / 1.5 + rnd(i * 9)} quienes={[{ p: [x, 0.1, z], giro: -Math.PI + Math.atan2(10, 9) }]} />
            </React.Fragment>
          ) : null;
        })}
      {li === 7 && <Humo t={t} position={[X + 22, 0, Z + 57]} n={9} color="#b4aca0" />}
      {(li === 1 || li === 8) &&
        [0, 1].map((i) => {
          const a = t * 0.3 + i * 2.6;
          const R = 9 + i * 3;
          return <QuetzalVuela key={i} t={t + i * 0.37} position={[X + Math.cos(a) * R, 6 + i, Z + 48 + Math.sin(a) * 6]} rumbo={Math.atan2(-Math.sin(a) * R, Math.cos(a) * 6)} escala={1.6} />;
        })}
      {li === 8 && <Arbol position={[X + 6, 0, Z + 52]} escala={0.8} racimos={14} frente />}
      {li === 9 &&
        ([['caballero', 0, 0], ['caballero', 3.1, -1.1], ['caballo', 5.8, 0.4]] as [Montura, number, number][]).map(([tipo, dx, dz], i) => (
          <Caballo key={i} tipo={tipo} paso="paso" ciclo={(u * 1.35) / 1.6 + i * 0.37} t={t + i} position={[X + 0.5 + dx - u * 1.35, 0, Z + 48.5 + dz]} giro={-Math.PI / 2} />
        ))}
      <Nubes t={t} n={6} altura={44} dist={130} ancho={220} opacidad={0.75} tam={1.1} />
    </group>
  );
};
/** arqueros de la orilla: x, z y en qué momento del tiro empieza cada uno */
const ARQUEROS_LAGO = [[-4.6, 21.2, 0.1], [-2.5, 22.2, 0.62], [1.7, 22.6, 0.34], [2.9, 22, 0.85], [4.3, 21.3, 0.48], [5.6, 20.4, 0]];
const TIRO = 2.6; // segundos entre una flecha y la siguiente
const ojoLago = (li: number) => [0, 1].map((i) => new THREE.Vector3(...(TOMAS_LAGO[li][i] as [number, number, number])));
const tulesLago: [number, number][] = Array.from({ length: 150 }, (_, i) => {
  const q = i % 3;
  const a = rnd(i * 3) * Math.PI * 2;
  if (q === 0) return [LAGO.x + Math.cos(a) * (9.4 + rnd(i) * 0.8), LAGO.z + 14 + Math.sin(a) * (9.4 + rnd(i) * 0.8)];
  if (q === 1) return [LAGO.x + (rnd(i) > 0.5 ? 1 : -1) * (1.5 + rnd(i * 7) * 0.7), LAGO.z + 24 + rnd(i * 5) * 17];
  return [LAGO.x + (rnd(i) > 0.5 ? 1 : -1) * (4 + rnd(i * 7) * 30), LAGO.z + 41.6 + rnd(i * 5) * 0.9];
}).filter(([x, z]) => Math.abs(x - LAGO.x) > 1.4 || z < LAGO.z + 22 ? !(Math.abs(x - LAGO.x) < 2 && z > LAGO.z + 20 && z < LAGO.z + 26) : false) as [number, number][];
const LX = LAGO.x;
const LZ = LAGO.z;
export const TOMAS_LAGO: Record<number, [number[], number[], number[], number[]]> = {
  0: [[LX + 7, 1.9, LZ - 9], [LX + 1, 3.6, LZ - 10], [LX - 7, 1.6, LZ - 34], [LX - 9, 4.6, LZ - 42]],
  1: [[LX + 10, 14, LZ + 66], [LX - 4, 8, LZ + 54], [LX - 4, 4, LZ - 10], [LX - 8, 6, LZ - 30]],
  2: [[LX + 4.5, 1.5, LZ + 55], [LX + 5.5, 1.9, LZ + 54], [LX - 3, 1.7, LZ + 46], [LX + 1.5, 1.9, LZ + 44]],
  3: [[LX + 6, 2.6, LZ + 45], [LX + 5.4, 1.7, LZ + 31.5], [LX, 2.2, LZ + 18], [LX + 1.6, 1.7, LZ + 18]],
  4: [[LX + 4.6, 1.5, LZ + 52], [LX + 4.2, 2, LZ + 51], [LX - 0.6, 1.7, LZ + 44.6], [LX - 0.3, 1.5, LZ + 41]],
  5: [[LX + 7, 4, LZ + 34], [LX - 9, 5.4, LZ + 27], [LX, 2.4, LZ + 14], [LX - 18.5, 0.4, LZ + 2]],
  6: [[LX - 2, 3, LZ + 6], [LX - 8, 4.2, LZ + 2], [LX - 34, 1, LZ - 24], [LX - 34, 1.5, LZ - 32]],
  7: [[LX + 5, 2.4, LZ + 78], [LX + 9, 4, LZ + 74], [LX + 26, 3, LZ + 53], [LX + 28, 4, LZ + 50]],
  8: [[LX + 26, 26, LZ + 84], [LX + 9, 2.2, LZ + 58], [LX - 6, 6, LZ - 30], [LX + 6, 2.4, LZ + 52]],
  9: [[LX + 5, 1.6, LZ + 55.5], [LX + 4.4, 2.3, LZ + 56.5], [LX - 2, 1.6, LZ + 48], [LX - 5, 2.4, LZ + 44]],
};

// ---------- parte 14: los pipiles en la costa de Acajutla (sin personas) ----------
export const COSTA_P = P(-100, 0, 46);
/** algodón acolchado: rombos cosidos que se hunden en la costura; [color, relieve] */
const acolchado = (relieve: boolean) =>
  lienzo(512, 512, (g) => {
    const im = g.createImageData(512, 512);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const a = Math.abs(((((x + y) / 64) % 1) + 1) % 1 - 0.5) * 2;
        const b = Math.abs(((((x - y) / 64) % 1) + 1) % 1 - 0.5) * 2;
        const c = 1 - Math.max(a, b) ** 6; // 1 en el centro del cojín, 0 en la costura
        const hilo = 0.03 * Math.sin(x * 1.6) + 0.03 * Math.sin(y * 1.6) + (rnd(x * 1.3 + y * 7.7) - 0.5) * 0.06;
        const mugre = 0.1 * Math.sin(x * 0.0245 + 2 * Math.sin(y * 0.0123)) ** 2;
        const v = relieve ? 255 * (0.25 + 0.7 * c + hilo) : 255 * (0.66 + 0.24 * c + hilo - mugre);
        const i = (y * 512 + x) * 4;
        im.data[i] = v;
        im.data[i + 1] = relieve ? v : v * 0.93;
        im.data[i + 2] = relieve ? v : v * 0.78;
        im.data[i + 3] = 255;
      }
    g.putImageData(im, 0, 0);
  });
const [acolchadoTex, acolchadoRel] = [acolchado(false), acolchado(true)];
const telaMat = new THREE.MeshStandardMaterial({ map: repetida(acolchadoTex, 3, 1.5), bumpMap: repetida(acolchadoRel, 3, 1.5), bumpScale: 5, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.35 });
const mangaMat = new THREE.MeshStandardMaterial({ map: repetida(acolchadoTex, 1.5, 0.5), bumpMap: repetida(acolchadoRel, 1.5, 0.5), bumpScale: 5, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.35 });
const ribeteMat = new THREE.MeshStandardMaterial({ color: '#7c2a1c', roughness: 0.95, envMapIntensity: 0.3 });
// perfil del peto: falda abierta, cintura, pecho, hombros que caen y cuello
const PERFIL = [[0.37, 0], [0.345, 0.12], [0.31, 0.27], [0.3, 0.36], [0.325, 0.5], [0.345, 0.62], [0.335, 0.7], [0.285, 0.765], [0.2, 0.81], [0.125, 0.835], [0.12, 0.88]];
const petoGeo = (() => {
  const g = new THREE.LatheGeometry(new THREE.SplineCurve(PERFIL.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(36), 48);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const cae = Math.max(0, 1 - y / 0.35); // la falda hace pliegues suaves
    p.setXYZ(i, x * (1 + 0.05 * cae * Math.sin(a * 5 + 1)), y, z * 0.6 * (1 + 0.09 * cae * Math.sin(a * 5 + 1)));
  }
  g.computeVertexNormals();
  return g;
})();
const elipse = (r: number, y: number, grueso: number) => (
  <mesh position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.6, 1]} material={ribeteMat} castShadow>
    <torusGeometry args={[r, grueso, 8, 48]} />
  </mesh>
);
/** armadura de algodón acolchado (ichcahuipilli) en su soporte de palos, con su lanza larga */
const Armadura: React.FC<{ t: number; v: 0 | 1 | 2; position: [number, number, number]; giro?: number; caida?: number }> = ({ t, v, position, giro = 0, caida = 0 }) => (
  <group position={position} rotation={[0, giro, 0]}>
    <group rotation={[-caida * 1.45, 0, 0]} position={[0, 0, caida * 0.2]}>
      <Atuendo t={t} v={v} capa={v !== 2} />
      <mesh position={[0, 0.74, 0]} material={maderaMat} castShadow>
        <cylinderGeometry args={[0.03, 0.045, 1.48, 8]} />
      </mesh>
      <mesh position={[0, 1.22, 0]} rotation={[0, 0, Math.PI / 2]} material={maderaMat} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 1.02, 8]} />
      </mesh>
      <group position={[0, 0.5, 0]}>
        <mesh geometry={petoGeo} material={telaMat} castShadow receiveShadow />
        {elipse(0.372, 0.005, 0.016)}
        {elipse(0.122, 0.88, 0.014)}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.36, 0.63, 0]} rotation={[0, 0, s * 0.62]}>
            <mesh material={mangaMat} scale={[1, 1, 0.8]} castShadow receiveShadow>
              <cylinderGeometry args={[0.115, 0.145, 0.27, 24, 1, true]} />
            </mesh>
            <mesh position={[0, -0.135, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]} material={ribeteMat}>
              <torusGeometry args={[0.145, 0.012, 8, 32]} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[0.62, 1.2, 0.1]} rotation={[0.05, 0, -0.08]} material={maderaMat} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 3.6, 8]} />
      </mesh>
      <mesh position={[0.62 - 0.14, 3.05, 0.19]} rotation={[0.05, 0, -0.08]} scale={[1, 1, 0.3]} castShadow>
        <coneGeometry args={[0.055, 0.34, 6]} />
        <meshStandardMaterial color="#1a1a1e" roughness={0.18} metalness={0.2} />
      </mesh>
    </group>
  </group>
);
/** una flecha que vuela de a hacia b mientras u va de 0 a 1 */
export const Flecha: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; u: number; escala?: number }> = ({ a, b, u, escala = 3.2 }) => {
  const p = a.clone().lerp(b, u);
  p.y += Math.sin(u * Math.PI) * 1.2;
  const dir = b.clone().sub(a).normalize();
  const giro = Math.atan2(dir.x, dir.z);
  const caida = -Math.cos(u * Math.PI) * 0.35;
  return (
    <group position={p} rotation={[caida, giro, 0]} scale={escala}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={maderaMat}>
        <cylinderGeometry args={[0.012, 0.012, 0.9, 5]} />
      </mesh>
      <mesh position={[0, 0, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.03, 0.12, 4]} />
        <meshStandardMaterial color="#202024" roughness={0.4} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0, -0.4]} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
          <planeGeometry args={[0.07, 0.16]} />
          <meshStandardMaterial color={i ? '#2a6a4a' : '#c8302a'} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};
const botaGeo = pisada(0.26, 0.52);
const arrastreGeo = pisada(0.1, 0.5);
const arrastreMat = new THREE.MeshStandardMaterial({
  map: lienzo(64, 256, (g) => {
    const im = g.createImageData(64, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 64; x++) {
        const u = Math.abs(x / 32 - 1);
        const i = (y * 64 + x) * 4;
        [im.data[i], im.data[i + 1], im.data[i + 2]] = [58, 38, 22];
        im.data[i + 3] = 255 * 0.4 * Math.max(0, 1 - u * 1.3) * Math.sin((Math.PI * y) / 256) * (0.6 + 0.4 * rnd(x * 5.1));
      }
    g.putImageData(im, 0, 0);
  }),
  transparent: true,
  depthWrite: false,
  roughness: 1,
  polygonOffset: true,
  polygonOffsetFactor: -2,
});
/** huellas de bota de un hombre que cojea: un paso largo y uno corto, y la marca arrastrada */
const HuellasCojo: React.FC<{ centro: [number, number, number]; n: number }> = ({ centro, n }) => (
  <group position={centro}>
    {Array.from({ length: Math.floor(n) }, (_, i) => {
      const z = -Math.floor(i / 2) * 1.05 - (i % 2) * 0.32;
      return (
        <group key={i} position={[(i % 2 ? 0.16 : -0.16), 0.021, z]}>
          <mesh geometry={botaGeo} material={botaMat} renderOrder={1} scale={[i % 2 ? 1 : -1, 1, 1]} rotation={[0, (i % 2 ? -0.12 : 0.1) + (rnd(i * 3) - 0.5) * 0.12, 0]} receiveShadow />
          {i % 2 === 1 && <mesh geometry={arrastreGeo} material={arrastreMat} renderOrder={1} position={[0.01, -0.001, 0.36]} rotation={[0, (rnd(i) - 0.5) * 0.2, 0]} receiveShadow />}
        </group>
      );
    })}
  </group>
);

const TIRO_P = 3.4; // segundos por tiro del arquero pipil
const Pipiles: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const X = COSTA_P.x;
  const Z = COSTA_P.z;
  // el arquero en el cerro (0) o al pie, junto al cacaotal (6 y 7), y el muslo de Alvarado, a caballo
  const arquero = li === 0 ? new THREE.Vector3(X - 10.4, alturaCerro(1.6, 3.6, 13, 6.6), Z - 12.4) : new THREE.Vector3(X + 6.5, 0, Z - 5);
  const jinete: [number, number, number] = li === 0 ? [X + 1.5, 0, Z + 6] : [X + 3.2, 0, Z + 2.6];
  const blanco = new THREE.Vector3(jinete[0] + (li === 0 ? -0.32 : 0.32), 1.3, jinete[2] + 0.1);
  const haciaBlanco = Math.atan2(blanco.x - arquero.x, blanco.z - arquero.z);
  const arco = arquero.clone().add(new THREE.Vector3(Math.sin(haciaBlanco) * 0.75, 1.42, Math.cos(haciaBlanco) * 0.75));
  const suelta = t0 + (li === 0 ? 1 : 1.5);
  const VUELO = li === 0 ? 1.7 : 0.9;
  const vuela = li === 0 || li === 6 ? (t - suelta) / VUELO : li === 7 ? ((((t - suelta) / TIRO_P) % 1) * TIRO_P) / VUELO : -1;
  return (
    <group>
      <Cerro position={[X - 12, 0, Z - 16]} radio={13} cima={6.6} matas={li === 0 ? 0 : 40} arboles={li === 0 ? 0 : 7} />
      {/* pasto a los dos lados de una vereda de arena: ahí caen la flecha y quedan las huellas */}
      <Pasto n={7000} radio={12} alto={0.3} centro={[X - 11.7, 0, Z]} hueco={0} />
      <Pasto n={7000} radio={12} alto={0.3} centro={[X + 14.9, 0, Z]} hueco={0} />
      <Vereda position={[X + 1.6, 0.014, Z + 3]} ancho={4} largo={36} color="#d8c09a" />
      {/* la playa y el mar de Acajutla */}
      <Vereda position={[X, 0.018, Z + 24.5]} ancho={13} largo={170} giro={Math.PI / 2} color="#e6d2ac" />
      <Mar t={t} position={[X, 0.05, Z + 26.5]} />
      {/* cacaotal */}
      {Array.from({ length: 18 }, (_, i) => (
        <ArbolCacao key={i} position={[X + 10 + (i % 6) * 2.6 + rnd(i) * 0.8, 0, Z - 12 + Math.floor(i / 6) * 2.8 + rnd(i * 2) * 0.8]} semilla={i * 2.1} escala={0.95 + rnd(i * 5) * 0.3} />
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <ArbolSombra key={`s${i}`} position={[X - 30 + i * 7, 0, Z - 30 - rnd(i) * 8]} semilla={i * 1.9} escala={1.2 + rnd(i) * 0.4} />
      ))}
      {/* guerreros pipiles con su armadura de algodón: en el cerro, bajando (4) y tropezando por el peso (5) */}
      {li !== 8 &&
        [0, 1, 2].map((g) => {
          const baja = li === 4 ? k(t0 + 3, t1 - 0.3) : li === 5 ? 1 : 0;
          const anda = li === 5 ? (t - t0) * 0.35 : 0;
          const quienes = Array.from({ length: 9 }, (_, i) => i)
            .filter((i) => i % 3 === g)
            .map((i) => {
              const x = -16 + (i % 3) * 2.2 + rnd(i) * 0.6 + baja * 8 + anda * 0.66;
              const z = -12 + Math.floor(i / 3) * 1.6 + baja * 9 + anda * 0.75;
              // con el peso del algodón se van de lado, y dos ya no se levantan
              const cae = li === 5 ? ([1, 5].includes(i) ? 1.38 * k(t0 + 0.5 + i * 0.25, t0 + 1.2 + i * 0.25) ** 2 : 0.2 + 0.1 * Math.sin(t * 2.4 + i * 2)) : 0;
              return { p: [X + x, Math.max(0, alturaCerro(x + 12, z + 16, 13, 6.6)) + (cae > 1 ? 0.16 : 0), Z + z] as [number, number, number], giro: li === 3 ? 0.35 + rnd(i) * 0.4 : 0.73, fase: 0, cae };
            });
          const corre = li === 5 || (baja > 0 && baja < 1);
          return <Gente key={g} mov={corre ? 'marcha' : 'guardia'} compases={1} lod={li === 3 ? 0 : 1} ciclo={(corre ? (li === 5 ? t / 1.5 : (baja * 12) / 1.7) : t / 3) + g * 0.31} quienes={quienes} />;
        })}
      {li === 2 && <Gente mov="guardia" compases={2} ciclo={t / 3} quienes={[{ p: [X + 12.2, 0, Z - 7.1], giro: -0.7, fase: 0 }, { p: [X + 9.6, 0, Z - 8], giro: -0.3, fase: 0.5 }]} />}
      {/* el arquero: suelta la flecha que alcanza a Alvarado (0 y 6); la tradición lo llama Atonal (7) */}
      {(li === 0 || li === 6 || li === 7) && <Gente mov="flecha" compases={1} lod={li === 7 ? 0 : 1} ciclo={(t - suelta) / TIRO_P + SUELTA} quienes={[{ p: [arquero.x, arquero.y, arquero.z], giro: haciaBlanco, escala: 1 }]} />}
      {(li === 0 || li === 6) && <Caballo tipo="caballero" paso="quieto" ciclo={0} alza={0.45 * Math.sin(Math.PI * k(suelta + VUELO, suelta + VUELO + 1.6))} t={t} position={jinete} giro={Math.PI} />}
      {/* sus estandartes y discos de plumas, clavados en el cerro y al pie */}
      {((li === 3 ? [[-19, -14.6, 3.6, 0.6], [-14.6, -15.6, 5.6, 0.6]] : [[-15.5, -8.6, 2.9, 0.5], [-11.5, -8.2, 3.0, 0.5]]) as number[][]).map(([x, z, y, g], i) => <EstandarteMaya key={`e${i}`} t={t} v={i ? 1 : 0} position={[X + x, y, Z + z]} giro={g} />)}
      {li !== 3 && li !== 0 && ([[-9.5, -1.6, 0.6], [-3.6, -4.4, 0.4]] as number[][]).map(([x, z, g], i) => <DiscoPlumas key={`d${i}`} t={t + i} v={i ? 2 : 0} position={[X + x, 0, Z + z]} giro={g} />)}
      {/* la retirada fingida: herraduras que se alejan y regresan */}
      {(li === 4 || li === 1) &&
        Array.from({ length: 36 }, (_, i) => (
          <mesh key={i} geometry={herraduraGeo} material={herraduraMat} renderOrder={1} position={[X + 3 + (i < 18 ? 0 : 1.4) + (i % 2) * 0.18, 0.022, Z + 12 - (i < 18 ? i : 35 - i) * 0.5]} rotation={[0, i < 18 ? Math.PI : 0, 0]} />
        ))}
      {/* la caballería de Alvarado: llega al paso, finge la retirada al galope y vuelve */}
      {li === 1 &&
        ([['caballero', 0, 0], ['caballo', 2.9, 1.7], ['caballero', 3.4, -0.9], ['caballero', 6.3, 0.9]] as [Montura, number, number][]).map(([tipo, dx, dz], i) => {
          const u = t - t0;
          return <Caballo key={i} tipo={tipo} paso="paso" ciclo={(u * 1.35) / 1.6 + i * 0.37} t={t + i} position={[X + 11 + dx - u * 1.35, 0, Z + 15.5 + dz]} giro={-Math.PI / 2} />;
        })}
      {li === 4 &&
        ([['caballero', 0, 0], ['caballero', 1.5, -2.6], ['caballero', -0.3, -5]] as [Montura, number, number][]).map(([tipo, dx, dz], i) => {
          const u = t - t0 - i * 0.12;
          const ida = -5 + 4.6 * Math.min(u, 3.4);
          const vuelta = Math.max(0, u - 4.5) * 4.8;
          const g = k(t0 + 3.4 + i * 0.12, t0 + 4.5 + i * 0.12);
          const recorrido = 4.6 * Math.min(u, 3.4) + 1.6 * g + vuelta;
          return <Caballo key={i} tipo={tipo} paso="galope" ciclo={recorrido / 3.2 + i * 0.41} t={t + i} position={[X + 1.6 + dx + Math.sin(g * Math.PI) * 0.8, 0, Z + ida + dz - vuelta]} giro={g * g * (3 - 2 * g) * Math.PI} />;
        })}
      {li === 9 && <Caballo tipo="caballo" paso="quieto" ciclo={0} t={t} position={[X + 4.2, 0, Z + 13.4]} giro={0.9} />}
      {(li === 1 || li === 9) && <Bandera t={t} position={[X + 6, 1.6, Z + 14]} alza={li === 1 ? Math.max(0.02, k(t0 + 1.5, t0 + 3.5)) : 1} tex={borgonaTex} penacho={false} />}
      {vuela >= 0 && (vuela < 1 || li !== 7) && <Flecha a={arco} b={blanco} u={Math.min(1, vuela)} escala={1.3} />}
      {li === 7 && <HuellasCojo centro={[X + 1.6, 0, Z + 5.4]} n={22} />}
      {li === 2 && <Jicaras position={[X + 9, 0, Z - 6]} n={6} />}
      {li === 8 && <Arbol position={[X + 6, 0, Z - 4]} escala={0.8} racimos={8} />}
      {(li === 1 || li === 8) &&
        [0, 1, 2].map((i) => {
          const a = t * 0.3 + i * 2.1;
          const R = 8 + i * 3;
          return <QuetzalVuela key={i} t={t + i * 0.37} position={[X + Math.cos(a) * R, 7 + i, Z + Math.sin(a) * 6]} rumbo={Math.atan2(-Math.sin(a) * R, Math.cos(a) * 6)} escala={1.6} />;
        })}
    </group>
  );
};
const PX = COSTA_P.x;
const PZ = COSTA_P.z;
export const TOMAS_PIPIL: Record<number, [number[], number[], number[], number[]]> = {
  0: [[PX - 13.2, 8.4, PZ - 17.6], [PX + 6, 2.6, PZ + 1.6], [PX - 3.5, 3.6, PZ + 0.5], [PX + 1.4, 1.35, PZ + 5.9]],
  1: [[PX - 6, 5, PZ + 1], [PX - 1, 3.2, PZ + 6], [PX + 10.5, 1.6, PZ + 16], [PX + 6.5, 1.8, PZ + 18]],
  2: [[PX + 6, 1.6, PZ - 2], [PX + 9, 1.8, PZ - 4], [PX + 12, 1.2, PZ - 9], [PX + 14, 1.4, PZ - 10]],
  3: [[PX - 9, 6.5, PZ - 5], [PX - 11, 6.2, PZ - 6.5], [PX - 14, 5, PZ - 10], [PX - 14, 5.2, PZ - 10]],
  4: [[PX + 8, 2.2, PZ + 16], [PX + 4, 3, PZ + 14], [PX + 3, 0.5, PZ + 6], [PX - 8, 3, PZ - 6]],
  5: [[PX - 1, 1.8, PZ + 4], [PX - 3, 2.2, PZ + 3], [PX - 6, 0.4, PZ - 2], [PX - 7, 0.3, PZ - 3]],
  6: [[PX + 9, 2, PZ - 10], [PX + 7.4, 1.6, PZ - 2.4], [PX + 5.4, 1.4, PZ - 1], [PX + 3.2, 1.4, PZ + 2.6]],
  7: [[PX + 3.2, 1.7, PZ + 0.8], [PX + 4.4, 1.4, PZ - 1.4], [PX + 6.4, 1.35, PZ - 5], [PX + 6.4, 1.45, PZ - 5]],
  8: [[PX + 4, 3, PZ + 6], [PX + 9, 2.2, PZ + 1], [PX + 12, 1, PZ - 8], [PX + 6, 2.4, PZ - 4]],
  9: [[PX + 10, 2.4, PZ + 20], [PX + 8, 2.8, PZ + 22], [PX + 6, 2, PZ + 14], [PX - 12, 6, PZ - 16]],
};

// ---------- parte 15: el final (sin personas: el camino de Nochistlán, el casco caído, el escritorio de Cervantes) ----------
export const FINAL = P(70, 0, -90);
const papelMat = (tex: THREE.Texture | null) => new THREE.MeshStandardMaterial({ map: tex, color: tex ? '#ffffff' : '#e9dcc0', roughness: 0.95, side: THREE.DoubleSide });
// la petición de 1590 y la respuesta al margen
const peticionTex = lienzo(900, 1200, (g) => {
  g.fillStyle = '#e8d9b8';
  g.fillRect(0, 0, 900, 1200);
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(120,90,50,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * 900, Math.random() * 1200, 3 + Math.random() * 10, 2 + Math.random() * 6);
  }
  g.fillStyle = '#2a1c10';
  g.font = 'italic 46px Georgia, serif';
  g.fillText('Señor:', 90, 150);
  g.font = 'italic 36px Georgia, serif';
  const l = ['Miguel de Cervantes Saavedra', 'pide y suplica a Vuestra Majestad', 'le haga merced de un oficio', 'en las Indias…', '', '…o la gobernación de la', 'provincia de Soconusco', 'en Guatemala…', '', 'Madrid, 1590'];
  l.forEach((s, i) => g.fillText(s, 110, 240 + i * 62));
  g.strokeStyle = '#8a1c14';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(100, 590);
  g.lineTo(640, 590);
  g.moveTo(100, 650);
  g.lineTo(560, 650);
  g.stroke();
  g.save();
  g.translate(560, 1010);
  g.rotate(-0.12);
  g.fillStyle = '#8a1c14';
  g.font = 'italic 34px Georgia, serif';
  g.fillText('Busque por acá en qué', -200, 0);
  g.fillText('se le haga merced.', -170, 44);
  g.restore();
});
const tapaTex = lienzo(700, 1000, (g) => {
  g.fillStyle = '#5a2e18';
  g.fillRect(0, 0, 700, 1000);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    g.fillRect(Math.random() * 700, Math.random() * 1000, 2 + Math.random() * 8, 1 + Math.random() * 4);
  }
  g.strokeStyle = '#c9a050';
  g.lineWidth = 8;
  g.strokeRect(40, 40, 620, 920);
  g.fillStyle = '#e6c36a';
  g.textAlign = 'center';
  g.font = 'bold 50px Georgia, serif';
  g.fillText('EL INGENIOSO', 350, 300);
  g.fillText('HIDALGO', 350, 370);
  g.font = 'bold 74px Georgia, serif';
  g.fillText('DON', 350, 500);
  g.fillText('QUIXOTE', 350, 590);
  g.font = 'bold 44px Georgia, serif';
  g.fillText('DE LA MANCHA', 350, 690);
  g.font = 'italic 36px Georgia, serif';
  g.fillText('1605', 350, 860);
});
const paginaTex = lienzo(600, 860, (g) => {
  g.fillStyle = '#efe3c6';
  g.fillRect(0, 0, 600, 860);
  g.fillStyle = '#3a2a1a';
  g.font = 'bold 44px Georgia, serif';
  g.fillText('En un lugar de la Mancha,', 40, 120);
  g.font = '28px Georgia, serif';
  for (let i = 0; i < 18; i++) {
    g.fillStyle = 'rgba(58,42,26,0.55)';
    g.fillRect(40, 180 + i * 36, 480 - (i % 5) * 30, 12);
  }
});
const madera = new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: 0.7 });
const adobe = new THREE.MeshStandardMaterial({ color: '#b89a74', roughness: 1 });
const acero = new THREE.MeshStandardMaterial({ color: '#9aa0a6', roughness: 0.3, metalness: 0.9 });

/** escritorio con vela, tintero, pluma, la carta y el libro (que se abre en la línea 9) */
const Escritorio: React.FC<{ t: number; li: number; t0: number }> = ({ t, li, t0 }) => {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const abre = li === 9 ? k(t0 + 2.5, t0 + 4.5) : li > 9 ? 1 : 0;
  const llama = 1 + Math.sin(t * 13) * 0.06 + Math.sin(t * 7.3) * 0.05;
  return (
    <group>
      {/* el cuarto: piso, dos muros y una ventana con luz de luna */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#6a4a30" roughness={1} />
      </mesh>
      <mesh position={[0, 1.6, -1.4]} material={adobe} receiveShadow>
        <boxGeometry args={[8, 3.2, 0.2]} />
      </mesh>
      <mesh position={[-2.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} material={adobe} receiveShadow>
        <boxGeometry args={[8, 3.2, 0.2]} />
      </mesh>
      <mesh position={[0.9, 1.9, -1.29]}>
        <planeGeometry args={[0.8, 1.0]} />
        <meshBasicMaterial color="#1c2a48" />
      </mesh>
      {/* la mesa */}
      <mesh position={[0, 0.78, -0.4]} material={madera} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.06, 1.0]} />
      </mesh>
      {[[-0.82, -0.85], [0.82, -0.85], [-0.82, 0.05], [0.82, 0.05]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.38, z]} material={madera} castShadow>
          <boxGeometry args={[0.07, 0.76, 0.07]} />
        </mesh>
      ))}
      {/* la carta */}
      <mesh rotation={[-Math.PI / 2, 0, 0.12]} position={[-0.25, 0.815, -0.3]} material={papelMat(peticionTex)} receiveShadow castShadow>
        <planeGeometry args={[0.42, 0.56]} />
      </mesh>
      {/* sello de lacre */}
      <mesh position={[-0.12, 0.818, -0.08]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.008, 20]} />
        <meshStandardMaterial color="#9b1c14" roughness={0.4} />
      </mesh>
      {/* el libro: tapa que gira sobre el lomo */}
      <group position={[0.35, 0.812, -0.35]} rotation={[0, -0.25, 0]}>
        <mesh position={[0.17, 0.02, 0]} castShadow>
          <boxGeometry args={[0.34, 0.04, 0.48]} />
          <meshStandardMaterial color="#efe3c6" roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.17, 0.0415, 0]}>
          <planeGeometry args={[0.32, 0.46]} />
          <meshStandardMaterial map={paginaTex} roughness={0.9} />
        </mesh>
        <group position={[0, 0.045, 0]} rotation={[0, 0, abre * Math.PI * 0.97]}>
          <mesh position={[0.175, 0.004, 0]} castShadow>
            <boxGeometry args={[0.35, 0.008, 0.49]} />
            <meshStandardMaterial color="#5a2e18" roughness={0.8} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.175, 0.0085, 0]}>
            <planeGeometry args={[0.34, 0.48]} />
            <meshStandardMaterial map={tapaTex} roughness={0.8} />
          </mesh>
        </group>
      </group>
      {/* tintero y pluma */}
      <mesh position={[0.05, 0.84, -0.72]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.07, 16]} />
        <meshStandardMaterial color="#14161c" roughness={0.2} metalness={0.3} />
      </mesh>
      <group position={[0.06, 0.88, -0.72]} rotation={[0.35, 0.4, -0.5]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.004, 0.002, 0.3, 6]} />
          <meshStandardMaterial color="#e8e0d0" />
        </mesh>
        <mesh position={[0.018, 0.2, 0]} scale={[0.035, 0.12, 0.004]} castShadow>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#f2ece0" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* granos de cacao sobre la mesa: por eso la quería */}
      {Array.from({ length: 34 }, (_, i) => (
        <mesh key={i} geometry={granoGeo} material={granoMat} position={[-0.7 + rnd(i * 3) * 0.32, 0.818, -0.75 + rnd(i * 7) * 0.4]} rotation={[0, rnd(i) * 6, 0]} castShadow />
      ))}
      <Monton position={[-0.58, 0.81, -0.62]} r={0.12} alto={0.07} sueltos={20} semilla={21} />
      {/* la vela */}
      <mesh position={[0.72, 0.87, -0.7]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.14, 14]} />
        <meshStandardMaterial color="#efe6cf" roughness={0.6} />
      </mesh>
      <mesh position={[0.72, 0.965, -0.7]} scale={[0.012, 0.03 * llama, 0.012]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color="#ffd27a" />
      </mesh>
      <pointLight position={[0.72, 1.02, -0.7]} intensity={2.2 * llama} distance={4} decay={1.6} color="#ffb860" castShadow />
    </group>
  );
};

/** el morión (casco) de la época, con su cresta */
const morionGeo = (() => {
  const pts = [[0, 0.17], [0.06, 0.168], [0.11, 0.15], [0.145, 0.11], [0.16, 0.06], [0.165, 0.01], [0.2, -0.004], [0.25, 0.012], [0.28, 0.04]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(pts, 40);
  g.scale(1, 1, 1.35);
  return g;
})();
const crestaGeo = (() => {
  const g = new THREE.CircleGeometry(0.16, 24, 0, Math.PI);
  g.scale(1.2, 0.55, 1);
  g.rotateY(Math.PI / 2);
  return g;
})();
const Morion: React.FC<{ position: [number, number, number]; rot?: [number, number, number] }> = ({ position, rot = [0, 0, 0] }) => (
  <group position={position} rotation={rot}>
    <mesh geometry={morionGeo} castShadow>
      <meshStandardMaterial color="#a8aeb4" roughness={0.28} metalness={0.9} side={THREE.DoubleSide} />
    </mesh>
    <mesh geometry={crestaGeo} position={[0, 0.16, 0]} castShadow>
      <meshStandardMaterial color="#a8aeb4" roughness={0.28} metalness={0.9} side={THREE.DoubleSide} />
    </mesh>
  </group>
);
const Espada: React.FC<{ position: [number, number, number]; giro?: number }> = ({ position, giro = 0 }) => (
  <group position={position} rotation={[0, giro, 0]}>
    <mesh position={[0, 0.012, 0.45]} material={acero} castShadow>
      <boxGeometry args={[0.03, 0.008, 0.9]} />
    </mesh>
    <mesh position={[0, 0.02, -0.02]} material={hierro} castShadow>
      <boxGeometry args={[0.22, 0.02, 0.025]} />
    </mesh>
    <mesh position={[0, 0.02, -0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.016, 0.016, 0.17, 8]} />
      <meshStandardMaterial color="#3a2418" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.02, -0.22]} material={hierro}>
      <sphereGeometry args={[0.025, 10, 8]} />
    </mesh>
  </group>
);

/** se para de manos dos veces y sale huyendo */
const CaballoEspantado: React.FC<{ t: number }> = ({ t }) => {
  const onda = (a: number, b: number, c: number, d: number) => {
    const u = t < b ? (t - a) / (b - a) : 1 - (t - c) / (d - c);
    const q = Math.min(1, Math.max(0, u));
    return q * q * (3 - 2 * q);
  };
  const alza = Math.max(onda(0.15, 0.95, 1.7, 2.3), 0.7 * onda(2.35, 2.9, 3.1, 3.6));
  const h = Math.max(0, t - 3.6);
  const d = 1.2 * h * h + 1.2 * h;
  return <Caballo tipo="caballo" paso={h > 0 ? 'galope' : 'quieto'} ciclo={d / 3} alza={alza} t={t} position={[0.2 - d * 0.93, 0, -2.6 - d * 0.36]} giro={-1.94} />;
};

/** el camino de Nochistlán: el galope, el caballo que se espanta (cascos revueltos y polvo), el casco y la espada en el suelo */
const Nochistlan: React.FC<{ t: number; li: number; t0: number }> = ({ t, li, t0 }) => {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  // 5: el galope llega; 6: se espanta (cascos revueltos, polvo, cae el casco); 7: quietud
  const avance = li === 5 ? k(t0 + 0.5, t0 + 7) : li > 5 ? 1 : 0;
  const caos = li === 6 ? k(t0 + 0.3, t0 + 2.2) : li > 6 ? 1 : 0;
  const cae = li === 6 ? k(t0 + 1.4, t0 + 2.4) : li > 6 ? 1 : 0;
  const polvo = li === 6 ? k(t0 + 0.6, t0 + 1.8) * (1 - k(t0 + 3.5, t0 + 8)) : 0;
  const n = 120;
  const m = useMemo(() => {
    const im = new THREE.InstancedMesh(herraduraGeo, herraduraMat, n + 40);
    im.renderOrder = 1; // encima de la tierra, que también es transparente
    im.frustumCulled = false;
    return im;
  }, []);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const z = 14 - i * 0.22 - Math.floor(i / 4) * 0.25;
    const x = (i % 2 ? 0.16 : -0.16) + Math.sin(i * 0.2) * 0.2;
    o.position.set(x, 0.021, z);
    o.rotation.set(0, Math.PI, 0);
    o.scale.setScalar(i / n < avance && z > -2 ? 1 : 0);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  }
  // cascos revueltos donde se espantó
  for (let j = 0; j < 40; j++) {
    o.position.set((rnd(j * 3) - 0.5) * 2.2, 0.022, -2 + (rnd(j * 5) - 0.5) * 2);
    o.rotation.set(0, rnd(j * 11) * 6.28, 0);
    o.scale.setScalar(j / 40 < caos ? 1 : 0);
    o.updateMatrix();
    m.setMatrixAt(n + j, o.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
  const caida = 1 - (1 - cae) * (1 - cae);
  return (
    <group>
      <Vereda position={[0, 0.013, 2]} ancho={4.6} largo={40} color="#d0ab7c" />
      <primitive object={m} />
      {li === 5 &&
        ([['caballero', 0.1, 0], ['caballero', -0.8, 3]] as [Montura, number, number][]).map(([tipo, x, dz], i) => {
          const d = Math.max(0, t - t0) * 3.6;
          return <Caballo key={i} tipo={tipo} paso="galope" ciclo={d / 3 + i * 0.4} t={t + i} position={[x, 0, 9.5 + dz - d]} giro={Math.PI} />;
        })}
      {li === 6 && <CaballoEspantado t={t - t0} />}
      {li === 7 && <Caballo tipo="caballo" paso="quieto" ciclo={0} t={t} position={[-1.4, 0, -7.5]} giro={2.3} />}
      <group visible={li >= 6}>
        <Objeto k="conquista/casco" largo={0.42} position={[0.9 - caida * 0.3, 0.1 + (1 - caida) * 1.3, -1.6 + caida * 0.5]} rot={[cae * 0.9, cae * 0.8, cae * 1.1]} />
      </group>
      <group visible={cae > 0.5}>
        <Objeto k="conquista/espada" largo={1.15} position={[-0.35, 0.05, -1.5]} rot={[0, 0.9, 0]} />
      </group>
      <Polvareda centro={[0, 0, -2.6]} fuerza={polvo} t={t} />
      {/* mezquites y nopales al fondo del llano */}
      {[[-7, -15, 0.7], [8, -17, 0.8], [-15, -22, 1], [16, -25, 1.1], [2.5, -30, 1]].map(([x, z, e], i) => (
        <ArbolSombra key={`m${i}`} position={[x, 0, z]} semilla={i * 3.7 + 2} escala={e} />
      ))}
      {[[-7.5, -11, 1.5], [6.4, -9, 1.3], [9, -13, 1.6]].map(([x, z, e], i) => (
        <Nopal key={`n${i}`} position={[x, 0, z]} semilla={i * 5 + 1} escala={e} />
      ))}
      {li === 5 && <Polvareda centro={[-0.3, 0, 11.5 - Math.max(0, t - t0) * 3.6]} fuerza={0.55} t={t} n={14} abre={1.1} />}
      <Pasto n={4000} radio={6} alto={0.4} centro={[-6, 0, 3]} hueco={0} tono={0.6} />
      <Pasto n={4000} radio={6} alto={0.4} centro={[6.5, 0, 3]} hueco={0} tono={0.6} />
      <Pasto n={2500} radio={5} alto={0.35} centro={[0, 0, -9]} hueco={0} tono={0.6} />
    </group>
  );
};

const Final: React.FC<{ t: number; li: number; t0: number }> = ({ t, li, t0 }) => (
  <group position={[FINAL.x, 0, FINAL.z]}>
    <group position={[-30, 0, 0]}>
      <Escritorio t={t} li={li} t0={t0} />
    </group>
    <Nochistlan t={t} li={li} t0={t0} />
  </group>
);
const FX = FINAL.x;
const FZ = FINAL.z;
const EX = FX - 30;
export const TOMAS_FINAL: Record<number, [number[], number[], number[], number[]]> = {
  0: [[EX + 1.3, 1.7, FZ + 1.6], [EX + 0.6, 1.35, FZ + 0.6], [EX, 0.85, FZ - 0.45], [EX - 0.15, 0.82, FZ - 0.35]],
  5: [[FX + 1.6, 1.2, FZ + 15], [FX + 1.0, 1.0, FZ + 6], [FX, 0.3, FZ + 8], [FX, 0.2, FZ - 2]],
  6: [[FX + 3.0, 1.5, FZ + 4.4], [FX + 2.5, 1.3, FZ + 3.0], [FX - 0.1, 1.15, FZ - 2.4], [FX + 0.1, 0.65, FZ - 2]],
  7: [[FX + 2.6, 1.3, FZ + 0.8], [FX + 2.0, 0.85, FZ - 0.3], [FX + 0.6, 0.1, FZ - 1.1], [FX + 0.6, 0.12, FZ - 1.1]],
  8: [[EX - 0.9, 1.3, FZ + 0.3], [EX - 0.4, 1.1, FZ - 0.1], [EX - 0.55, 0.8, FZ - 0.6], [EX - 0.3, 0.8, FZ - 0.4]],
  9: [[EX + 0.55, 1.55, FZ + 0.6], [EX + 0.4, 1.3, FZ + 0.25], [EX + 0.3, 0.82, FZ - 0.38], [EX + 0.3, 0.82, FZ - 0.38]],
};

// ---------- el mundo completo ----------
export const ZONAS = {
  canones: P(14, 0, -12),
  puesto: P(3, 0, -6),
  batalla: P(26, 0, -26),
  llano: P(90, 0, 0),
  monton: P(0, 0, 0),
  bandera: P(7, 0, -7),
  mesa: P(40, 0, 0),
  nopal: P(-40, 0, 10),
  mar: P(0, 0, 70),
};

export const Tributo3D: React.FC<{ t: number; li: number; t0: number; t1: number; ruta?: boolean; leyenda?: boolean; capital?: boolean; iximche?: boolean; lago?: boolean; pipil?: boolean; final?: boolean }> = ({ t, li, t0, t1, ruta = false, leyenda = false, capital = false, iximche = false, lago = false, pipil = false, final = false }) => {
  const k = (a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const M = ZONAS.mesa;
  // en las tomas del rambután (7 y 9) solo se dibuja lo que la cámara puede ver
  const enRambutan = !ruta && !leyenda && !capital && !lago && !pipil && !final && (li === 7 || li >= 9);
  const W0 = (a: number) => a + 1.2; // el galope empieza cuando la voz lo dice (aprox.)
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 700) return <Ciudades key={li} t={t} li={li} t0={t0} t1={t1} />;
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 600) return <Nunca key={li} t={t} li={li} t0={t0} t1={t1} />;
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 500) return <Frutas key={li} t={t} li={li} t0={t0} t1={t1} />;
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 400) return <Piratas key={li} t={t} li={li} t0={t0} t1={t1} />;
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 300) return <Leyendas key={li} t={t} li={li} t0={t0} t1={t1} />;
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 200) return <Guerreros key={li} t={t} li={li} t0={t0} t1={t1} />;
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 100) return <MundoMaya key={li} t={t} li={li} t0={t0} t1={t1} />;
  if (!ruta && !leyenda && !capital && !lago && !pipil && !final && li >= 20) return <HuertaReal key={li} t={t} li={li} t0={t0} t1={t1} />;
  // el lago trae su propio paisaje: nada de lo demás queda a la vista
  if (lago)
    return (
      <group>
        <SueloReal radio={330} rep={90} color="#c8c0a0" />
        <Lago t={t} li={li} t0={t0} t1={t1} />
      </group>
    );
  return (
    <group>
      <SueloReal radio={220} rep={60} color="#c8c0a0" />
      <group visible={!enRambutan}>
      <Pasto n={22000} radio={30} alto={0.35} centro={[0, 0, 0]} hueco={5} />
      <Pasto n={6000} radio={10} alto={0.3} centro={[-42, 0, -30]} hueco={0} />
      <Pasto n={6000} radio={9} alto={0.3} centro={[-10, 0, -28]} hueco={0} />
      <Pasto n={5000} radio={8} alto={0.3} centro={[-40, 2, -10]} hueco={0} />
      {/* el cacaotal bajo sombra */}
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2 + rnd(i) * 0.3;
        const d = 9 + rnd(i * 3) * 12;
        return <ArbolCacao key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d + 2]} semilla={i * 1.7} escala={0.95 + rnd(i * 5) * 0.3} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.2;
        const d = 22 + rnd(i * 7) * 10;
        if (Math.cos(a) * d < -10 && Math.sin(a) * d < 4) return null; // deja libre el camino
        return <ArbolSombra key={i} position={[Math.cos(a) * d, 0, Math.sin(a) * d]} semilla={i * 3.1} escala={1.1 + rnd(i) * 0.4} />;
      })}
      {/* las montañas de cacao y las cargas listas */}
      <Monton position={[0, 0, 0]} r={1.5} alto={1.25} sueltos={260} />
      <Monton position={[-2.6, 0, 1.4]} r={1.0} alto={0.8} sueltos={140} semilla={4} />
      <Monton position={[2.4, 0, 1.8]} r={0.9} alto={0.7} sueltos={120} semilla={8} />
      {Array.from({ length: 8 }, (_, i) => (
        <Cacaxtle key={i} position={[-3.5 + i * 1.0, 0, -2.4 - (i % 2) * 0.3]} giro={Math.PI + (rnd(i) - 0.5) * 0.3} />
      ))}
      </group>
      {/* la bandera mexica en la loma */}
      <mesh position={[ZONAS.bandera.x, -1.2, ZONAS.bandera.z]} receiveShadow>
        <sphereGeometry args={[3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6a7a3a" roughness={1} />
      </mesh>
      {final && <Final t={t} li={li} t0={t0} />}
      {pipil && <Pipiles t={t} li={li} t0={t0} t1={t1} />}
      {capital && <Capital t={t} li={li} t0={t0} t1={t1} iximche={iximche} />}
      {leyenda && (() => {
        const Lx = ZONAS.llano.x;
        const Lz = ZONAS.llano.z;
        // el quetzal baja y se posa sobre el escudo (líneas 0 y 6); el pecho se vuelve rojo al posarse
        const baja = li === 0 || li === 6;
        const u = baja ? k(t0 + (li === 0 ? 0.4 : 2.5), t0 + (li === 0 ? 4.0 : 6.5)) : 1;
        const suelo: [number, number, number] = [Lx, 0.2, Lz - 3];
        const cerca = li < 2 || li > 5; // con los jinetes en cuadro, los estandartes se hacen a un lado
        const de = li === 6 ? new THREE.Vector3(Lx + 3, 3.5, Lz - 6.5) : new THREE.Vector3(Lx - 3, 3.5, Lz - 6);
        const pq = de.clone().lerp(new THREE.Vector3(...suelo), 1 - (1 - u) * (1 - u));
        const rojo = baja ? k(t0 + (li === 0 ? 5.0 : 7.0), t0 + (li === 0 ? 7.5 : 9.5)) : li > 6 || li === 1 ? 1 : 0;
        return (
          <group>
            <Pasto n={7000} radio={9} alto={0.3} centro={[Lx - 10.2, 0, Lz - 6]} hueco={0} />
            <Pasto n={7000} radio={9} alto={0.3} centro={[Lx + 10.2, 0, Lz - 6]} hueco={0} />
            {/* la vereda de tierra donde quedan las huellas */}
            <Vereda position={[Lx, 0.014, Lz - 12]} ancho={4.4} largo={44} color="#c9a67c" />
            {[[-8, -17, 0.8], [9, -15, 0.7], [-14, -26, 1], [15, -28, 1.1], [-5, -34, 1]].map(([x, z, e], i) => (
              <ArbolSombra key={`q${i}`} position={[Lx + x, 0, Lz + z]} semilla={i * 2.9 + 3} escala={e} />
            ))}
            <mesh geometry={volcanGeo} position={[Lx + 8, -1, Lz - 120]}>
              <meshStandardMaterial vertexColors color="#9fae8c" roughness={1} envMapIntensity={0.1} onBeforeCompile={conBosque} customProgramCacheKey={() => 'bosque'} />
            </mesh>
            {/* los estandartes y las armas del pueblo quiché, siempre de pie */}
            {li !== 8 && li !== 9 && (
              <>
                {[-1, 1].map((l) => (
                  <React.Fragment key={l}>
                    <EstandarteMaya t={t + l} v={l > 0 ? 1 : 0} position={[Lx + l * (cerca ? 1.75 : 3.6), 0, Lz - (cerca ? 6.6 : 11)]} giro={-l * 0.2} escala={0.9} />
                    <DiscoPlumas t={t + l * 2} v={l > 0 ? 2 : 0} position={[Lx + l * (cerca ? 2.7 : 4.4), 0, Lz - (cerca ? 8.6 : 13)]} giro={-l * 0.2} />
                    <Gente mov="guardia" compases={2} ciclo={t / 3} quienes={[0, 1, 2].map((i) => ({ p: [Lx + l * ((cerca ? 2.3 : 3.2) + i * 0.75), 0, Lz - (cerca ? 6.9 : 9.5) + i * 0.7 + rnd(i + l) * 0.3], giro: -l * (cerca ? 0.35 : 0.9), fase: ((i + (l > 0 ? 1 : 0)) % 2) / 2 }))} />
                  </React.Fragment>
                ))}
              </>
            )}
            {(li === 0 || li >= 5) && li !== 8 && li !== 9 && (
              <group position={[suelo[0], 0, suelo[2] - 0.1]} rotation={[0, 0, li === 5 ? Math.sin((t - t0 - 1.5) * 9) * 0.07 * Math.exp(-Math.max(0, t - t0 - 1.5) * 1.6) * (t > t0 + 1.5 ? 1 : 0) : 0]}>
                <Guardia position={[0, 0, 0]} />
              </group>
            )}
            {(li === 0 || li === 6) && (() => {
              // baja en espiral y llega al escudo justo cuando termina la frase
              const v = k(t0 + 0.2, t1);
              const donde = (x: number) => {
                const q = 1 - x * x * (3 - 2 * x);
                return new THREE.Vector3(suelo[0] + 1.25 * q * Math.sin(1 + x * 6), 1.74 + 1.4 * q, suelo[2] + 0.28 - 2.88 * q);
              };
              const p = donde(v);
              const d = donde(Math.min(1, v + 0.02)).sub(donde(Math.max(0, v - 0.02)));
              return (
                <>
                  <QuetzalVuela t={t} position={[p.x, p.y, p.z]} rumbo={Math.atan2(d.x, d.z + 0.02)} escala={1.1} />
                  <pointLight position={[suelo[0], 1.9, suelo[2] + 0.5]} color="#ff3a20" intensity={3 * v * v} distance={3} />
                </>
              );
            })()}
            {/* los caballos que los quichés nunca habían visto */}
            {li === 2 &&
              ([['caballero', 0.3, 0], ['caballero', -0.9, -3.2], ['caballo', 0.8, -5.4], ['caballero', -0.3, -8]] as [Montura, number, number][]).map(([tipo, dx, dz], i) => {
                const u = (t - t0) * 1.3;
                return <Caballo key={i} tipo={tipo} paso="paso" ciclo={u / 1.6 + i * 0.33} t={t + i} position={[Lx + dx, 0, Lz - 17 + dz + u]} />;
              })}
            {li === 3 && <Caballo tipo="caballero" paso="quieto" ciclo={0} t={t} position={[Lx + 0.2, 0, Lz - 6.5]} giro={0.5 - 0.25 * k(t0, t1)} />}
            {li === 4 && <Caballo tipo="caballo" paso="quieto" ciclo={0} alza={k(t0 + 1.2, t0 + 2) * (1 - k(t0 + 3.6, t0 + 4.4))} t={t} position={[Lx - 0.4, 0, Lz - 6]} giro={0.9} />}
            {li === 4 && <Polvareda centro={[Lx - 0.4, 0, Lz - 6]} fuerza={k(t0 + 1.2, t0 + 2.2) * (1 - k(t0 + 4, t0 + 7))} t={t} />}
            {li === 5 && (() => {
              const d = (t - t0) * 4.4;
              return <Caballo tipo="caballero" paso="galope" ciclo={d / 3.2} t={t} position={[Lx - 1.1, 0, Lz - 20 + d]} />;
            })()}
            {/* Tecún Umán: se presenta (1 y 7), frente al jinete (3), y con los suyos contra el caballo (4) */}
            {(li === 1 || li === 7) && <Gente mov="guardia" compases={1} lod={0} ciclo={t / 3} quienes={[{ p: [Lx + 1.4, 0, Lz - 4.5], giro: 0.55, escala: 1.06 }]} />}
            {li === 3 && <Gente mov="guardia" compases={1} lod={0} ciclo={t / 3} quienes={[{ p: [Lx + 1.35, 0, Lz - 5], giro: -2.55, escala: 1.06 }]} />}
            {li === 4 && <Gente mov="marcha" compases={3} ciclo={(Math.min(t - t0, 2.6) * 1.2) / 1.35} quienes={[[1.1, -8], [-2.5, -5.4], [-3.2, -6.7]].map(([x, z], i) => { const d = Math.min(t - t0, 2.6) * 0.42; return { p: [Lx + x - d * (x + 0.4) * 0.35, 0, Lz + z - d * (z + 6) * 0.35] as [number, number, number], giro: Math.atan2(-0.4 - x, -6 - z), fase: i / 3 }; })} />}
            {(li === 2 || li === 3 || li === 4) && (
              <>
                <Bandera t={t} position={[Lx - 4, 1.6, Lz - 14]} alza={1} tex={borgonaTex} penacho={false} />
                <Caites centro={[Lx + 0.6, 0, Lz - 1]} />
                {Array.from({ length: 30 }, (_, i) => (
                  <mesh key={i} geometry={herraduraGeo} material={herraduraMat} renderOrder={1} position={[Lx - 0.6 + (i % 2) * 0.18 + Math.sin(i * 0.3) * 0.2, 0.022, Lz - 1 - i * 0.45]} rotation={[0, Math.PI, 0]} />
                ))}
              </>
            )}
            {li === 4 && <Humo t={t} position={[Lx + 3, 0, Lz - 22]} n={8} color="#a08a68" />}
            {li === 5 && (
              <mesh position={[Lx + 0.4, 0.9, Lz - 3.4]} rotation={[0.35, 0, -0.25]} material={maderaMat} castShadow>
                <cylinderGeometry args={[0.025, 0.025, 2.2, 6]} />
              </mesh>
            )}
            {li === 9 && <Antorchas t={t} centro={[Lx, 0, Lz]} />}
          </group>
        );
      })()}
      {ruta ? (
        <>
          <Bandera t={t} position={[ZONAS.bandera.x + 1.3, 1.6, ZONAS.bandera.z + 0.4]} alza={li === 1 ? Math.max(0.02, k(t0 + 0.6, t0 + 2.2)) : 1} tex={borgonaTex} penacho={false} />
          <Herraduras avance={li === 0 ? k(W0(t0), t1 - 0.3) : li === 2 ? 1 : li > 2 ? 1 : 0} />
          {[0, 1, 2, 3].map((i) => (
            <Canon key={i} position={[ZONAS.canones.x + i * 1.6, 0, ZONAS.canones.z + (i % 2) * 0.4]} giro={0.15 * (i - 1.5)} />
          ))}
          {Array.from({ length: 9 }, (_, i) => {
            const p = CAMINO.getPointAt(0.1 + i * 0.05);
            return <Bandera key={`a${i}`} t={t + i} position={[p.x + (i % 2 ? 2.2 : -2.2), 1.75, p.z]} alza={li === 3 ? Math.max(0.02, k(t0 + 0.4 + i * 0.35, t0 + 1.2 + i * 0.35)) : li > 3 ? 1 : 0.02} />;
          })}
          <Puesto t={t} position={[ZONAS.puesto.x, 0, ZONAS.puesto.z]} />
          {li === 6 && (
            <>
              <Humo t={t} position={[ZONAS.batalla.x - 2, 0, ZONAS.batalla.z - 12]} />
              <Humo t={t + 3} position={[ZONAS.batalla.x + 4, 0, ZONAS.batalla.z - 16]} n={12} />
              <Pasto n={7000} radio={12} alto={0.25} centro={[ZONAS.batalla.x, 0, ZONAS.batalla.z - 4]} hueco={0} />
              {[[0, 0, 0.4], [-1.6, -2.5, 1.8], [1.4, -4.2, -0.7], [-0.6, -6.5, 2.6]].map(([x, z, g], i) => (
                <Guardia key={i} v={i} position={[ZONAS.batalla.x + x, 0, ZONAS.batalla.z + z]} giro={g} />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <mesh key={i} position={[ZONAS.batalla.x + (rnd(i * 3) - 0.5) * 4, 0.04, ZONAS.batalla.z - 1 - i * 0.8]} rotation={[Math.PI / 2, 0, rnd(i * 7) * 3]} material={maderaMat} castShadow>
                  <cylinderGeometry args={[0.02, 0.02, 2, 6]} />
                </mesh>
              ))}
            </>
          )}
          <group position={[ZONAS.nopal.x + 1.5, 0, ZONAS.nopal.z + 6]} rotation={[0, 0.35, 0]}>
            <CamionReal cajas={72} giroRuedas={li === 7 ? (t - t0) * 2 : 0} luces={false} />
          </group>
          {li === 8 && <Antorchas t={t} centro={[ZONAS.llano.x, 0, ZONAS.llano.z]} />}
        </>
      ) : (
        <Bandera t={t} position={[ZONAS.bandera.x, 1.75, ZONAS.bandera.z]} alza={li === 1 ? Math.max(0.02, k(t0 + 0.3, t0 + 1.6)) : 1} cae={li === 8 ? k(t0 + 2.5, t0 + 5) * 0.55 : 0} />
      )}
      {!ruta && li === 8 && <Bandera t={t + 1.3} position={[ZONAS.bandera.x + 1.3, 1.6, ZONAS.bandera.z + 0.4]} alza={Math.max(0.02, k(t0 + 1.2, t0 + 3.2))} tex={borgonaTex} penacho={false} />}

      {/* la mesa del tributo: petate grande con el códice y lo que se pagaba */}
      <group position={[M.x, 0, M.z]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[8, 6]} />
          <meshStandardMaterial map={petateTex} roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0.05]} position={[-2, 0.02, -1]} receiveShadow castShadow>
          <planeGeometry args={[1.0, 1.37]} />
          <meshStandardMaterial map={codiceTex} roughness={0.95} />
        </mesh>
        <Monton position={[1.2, 0, -1.1]} r={0.35} alto={0.26} sueltos={90} semilla={11} />
        <LluviaGranos t={li === 3 ? t - t0 : li > 3 ? 20 : 0} centro={[1.2, 0, -1.1]} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Manojo key={i} t={t} position={[-0.45 + (i % 2) * 0.12, 0.02 + i * 0.012, 0.95 + i * 0.11]} giro={Math.PI / 2 + (rnd(i) - 0.5) * 0.25} />
        ))}
        <Piel position={[0.75, 0.025, 1.2]} giro={0.2} />
        <Piel position={[0.95, 0.045, 1.35]} giro={-0.3} escala={0.95} />
        <Piel position={[0.65, 0.065, 1.05]} giro={0.6} escala={0.9} />
        <Jicaras position={[1.9, 0, 1.2]} n={6} />
        <Jicaras position={[2.2, 0, 1.35]} n={4} />
        <Jicaras position={[2.1, 0, 0.95]} n={5} />
        {/* granos como monedas (el cacao era dinero) y lo que se compraba */}
        <Mercancias position={[-0.42, 0, -0.22]} />
        {Array.from({ length: 40 }, (_, i) => {
          const sale = li === 5 ? Math.min(1, Math.max(0, (t - t0 - 0.4 - i * 0.12) / 0.25)) : li > 5 ? 1 : 0;
          return <mesh key={i} geometry={granoGeo} material={granoMat} position={[-0.6 + (i % 10) * 0.03, 0.007 + (1 - sale) * 0.05, Math.floor(i / 10) * 0.035]} rotation={[0, 0.2 + rnd(i) * 0.4, 0]} scale={sale} castShadow />;
        })}
      </group>

      {/* el camino de los cargadores */}
      <mesh geometry={caminoGeo} material={caminoMat} receiveShadow />
      <group visible={!enRambutan}>
      <Huellas t={t} avance={li === 6 ? k(t0, t1 - 0.5) : li > 6 ? 1 : 0} />
      {Array.from({ length: 16 }, (_, i) => {
        const p = CAMINO.getPointAt(0.1 + i * 0.05);
        const lado = i % 2 ? 1 : -1;
        return <ArbolSombra key={`c${i}`} position={[p.x + lado * (7 + rnd(i * 3) * 5), 0, p.z + (rnd(i * 5) - 0.5) * 3]} semilla={i * 2.3 + 1} escala={0.9 + rnd(i) * 0.5} />;
      })}
      </group>
      {/* la gente se va con su carga a la espalda, sostenida de la frente con el mecapal */}
      {li === 6 && !ruta && !leyenda && !capital && !pipil && !final && (
        <Gente
          mov="carga"
          compases={3}
          ciclo={((t - t0) * 1.9) / 1.25}
          quienes={Array.from({ length: 9 }, (_, i) => {
            const d = Math.min(1, (7.3 + i * 2.2 + rnd(i) * 0.8 + (t - t0) * 1.9) / CAMINO_LARGO);
            const p = CAMINO.getPointAt(d);
            const g = CAMINO.getTangentAt(d);
            const l = (i % 2 ? 0.5 : -0.5) + (rnd(i * 3) - 0.5) * 0.3;
            return { p: [p.x + g.z * l, 0.02, p.z - g.x * l] as [number, number, number], giro: Math.atan2(g.x, g.z), fase: rnd(i * 5) };
          })}
        />
      )}
      {!ruta && [0.08, 0.2, 0.33].map((u, i) => {
        const p = CAMINO.getPointAt(u);
        return <Cacaxtle key={i} position={[p.x + 1.8, 0, p.z]} giro={1.2 + i} inclina={0.5} />;
      })}
      <Sierra />

      {/* la tuna agria: Xoconochco */}
      <group position={[ZONAS.nopal.x, 0, ZONAS.nopal.z]}>
        {(ruta || leyenda) && (
          <>
            <Nopal position={[0, 0, 0]} semilla={1} escala={1.6} />
            <Nopal position={[1.6, 0, -1]} semilla={4} escala={1.2} />
            <Nopal position={[-1.4, 0, -0.6]} semilla={7} escala={1.3} />
          </>
        )}
        <group visible={enRambutan}>
          <Sotobosque />
          <Pasto n={9000} radio={9} alto={0.22} centro={[4.5, 0, 0.5]} hueco={0.5} />
        </group>
        {enRambutan && li === 10 && <Floracion t={t} florecer={0.45 + 0.55 * k(t0, t0 + 2.5)} />}
        {enRambutan && li === 11 && <Colmenas t={t} />}
        {enRambutan && li >= 16 && <Vivero t={t} modo={li === 16 ? 'semilla' : li === 17 ? 'fila' : 'injerto'} avance={k(t0 + 0.6, Math.max(t0 + 2.5, t1 - 0.8))} />}
        {enRambutan && li >= 12 && li < 16 && <Taller t={t} telas={li >= 14} amarilla={li === 15} verde={li === 15 ? k(t1 - 2.2, t1 - 0.6) : 0} />}
        {/* en flor todavía no hay fruta */}
        <Arbol position={[4.5, 0, 0.5]} escala={0.7} racimos={ruta || leyenda ? 7 : li === 10 && enRambutan ? 0 : 22} frente />
      </group>

      {/* el mar y los barcos de 1524 */}
      {/* la costa de los pipiles trae su propio mar, más cerca */}
      {!pipil && (
        <>
          <Vereda position={[0, 0.018, ZONAS.mar.z - 3]} ancho={13} largo={300} giro={Math.PI / 2} color="#e6d2ac" />
          <Mar t={t} position={[0, 0.05, ZONAS.mar.z - 1]} />
        </>
      )}
      <Nubes t={t} n={8} altura={30} dist={120} ancho={260} opacidad={0.7} tam={0.9} />
    </group>
  );
};

// cámaras de cada línea: [desde, hasta, mira desde, mira hasta]
const M = ZONAS.mesa;
const caminoP = (u: number, y: number, lado = 0) => {
  const p = CAMINO.getPointAt(u);
  return [p.x + lado, y, p.z];
};
const C = ZONAS.canones;
const B = ZONAS.bandera;
export const TOMAS_RUTA: Record<number, [number[], number[], number[], number[]]> = {
  0: [caminoP(0.0, 0.45, 0.5), caminoP(0.1, 0.8, 0.8), caminoP(0.04, 0, 0), caminoP(0.3, 0.4, 0)],
  1: [[6.0, 1.2, -1.0], [7.0, 1.7, -3.2], [8.3, 2.6, -6.6], [8.3, 2.9, -6.6]],
  2: [[C.x - 1.5, 2.0, C.z + 3.4], [C.x + 6.2, 2.0, C.z + 3.4], [C.x - 0.5, 0.3, C.z], [C.x + 5.3, 0.3, C.z]],
  3: [caminoP(0.1, 1.6, 2.6), caminoP(0.3, 2.4, 2.6), caminoP(0.18, 1.2, 0), caminoP(0.5, 1.6, 0)],
  4: [[ZONAS.puesto.x - 3.5, 1.8, ZONAS.puesto.z + 7.5], [ZONAS.puesto.x - 2.5, 3.0, ZONAS.puesto.z + 6.8], [ZONAS.puesto.x, 2.2, ZONAS.puesto.z], [ZONAS.puesto.x, 3, ZONAS.puesto.z]],
  6: [[ZONAS.batalla.x + 0.4, 1.1, ZONAS.batalla.z + 2.4], [ZONAS.batalla.x + 0.2, 1.3, ZONAS.batalla.z - 1.5], [ZONAS.batalla.x, 0.0, ZONAS.batalla.z - 3], [ZONAS.batalla.x, 0.8, ZONAS.batalla.z - 12]],
  7: [[ZONAS.nopal.x + 15, 2.0, ZONAS.nopal.z + 17], [ZONAS.nopal.x + 12, 2.8, ZONAS.nopal.z + 14], [ZONAS.nopal.x + 2, 1.5, ZONAS.nopal.z + 5], [ZONAS.nopal.x + 4, 2.4, ZONAS.nopal.z + 1]],
  8: [[ZONAS.llano.x, 3, ZONAS.llano.z + 6], [ZONAS.llano.x, 3.6, ZONAS.llano.z], [ZONAS.llano.x, 3, ZONAS.llano.z - 60], [ZONAS.llano.x + 4, 6, ZONAS.llano.z - 80]],
};
const LL = ZONAS.llano;
export const TOMAS_LEYENDA: Record<number, [number[], number[], number[], number[]]> = {
  0: [[LL.x + 0.9, 1.3, LL.z + 1.4], [LL.x + 0.6, 1.5, LL.z - 0.1], [LL.x, 2.0, LL.z - 5], [LL.x, 1.6, LL.z - 3]],
  1: [[LL.x + 3.6, 1.3, LL.z - 1.2], [LL.x + 3.2, 1.5, LL.z - 2.0], [LL.x + 1.4, 1.2, LL.z - 4.5], [LL.x + 1.4, 1.35, LL.z - 4.5]],
  2: [[LL.x + 1.9, 1.3, LL.z - 2], [LL.x + 1.5, 1.7, LL.z - 3], [LL.x, 1.5, LL.z - 14], [LL.x, 1.4, LL.z - 9]],
  3: [[LL.x + 2.4, 0.9, LL.z - 2.2], [LL.x + 1.2, 1.5, LL.z - 2.9], [LL.x + 0.2, 1.1, LL.z - 6.5], [LL.x + 0.2, 1.75, LL.z - 6.3]],
  4: [[LL.x + 2.8, 1.2, LL.z - 1.6], [LL.x + 2.2, 1.5, LL.z - 2.4], [LL.x - 0.4, 1.3, LL.z - 6], [LL.x - 0.4, 1.1, LL.z - 6]],
  5: [[LL.x + 1.7, 0.8, LL.z - 0.6], [LL.x + 1.5, 1.1, LL.z - 1], [LL.x - 1, 1.4, LL.z - 14], [LL.x - 0.8, 1.1, LL.z - 4]],
  6: [[LL.x - 0.9, 1.3, LL.z + 1.4], [LL.x - 0.5, 1.5, LL.z - 0.2], [LL.x, 2.0, LL.z - 5], [LL.x, 1.6, LL.z - 3]],
  7: [[LL.x + 3.4, 1.3, LL.z - 1.5], [LL.x + 3.2, 1.5, LL.z - 2.6], [LL.x + 1, 0.8, LL.z - 4], [LL.x + 1.2, 1.2, LL.z - 4.4]],
  8: [[ZONAS.nopal.x + 0.6, 1.4, ZONAS.nopal.z + 3.2], [ZONAS.nopal.x + 5.6, 2.2, ZONAS.nopal.z + 5.0], [ZONAS.nopal.x, 1.4, ZONAS.nopal.z], [ZONAS.nopal.x + 4.9, 2.6, ZONAS.nopal.z + 1.8]],
  9: [[LL.x, 3, LL.z + 6], [LL.x, 3.6, LL.z], [LL.x, 3, LL.z - 60], [LL.x + 4, 6, LL.z - 80]],
};
export const TOMAS_TRIBUTO: Record<number, [number[], number[], number[], number[]]> = {
  ...TOMAS_HUERTA,
  ...TOMAS_MUNDO,
  ...TOMAS_GUERRA,
  ...TOMAS_CHIAPAS,
  ...TOMAS_PIRATAS,
  ...TOMAS_FRUTAS,
  ...TOMAS_NUNCA,
  ...TOMAS_CIUDAD,
  0: [[1.2, 0.7, 3.6], [2.2, 2.6, 6.5], [0, 0.6, 0], [-4, 1.8, -12]],
  1: [[4.6, 1.0, -0.2], [5.4, 1.4, -2.0], [7, 2.4, -7], [7, 2.9, -7]],
  2: [[M.x - 2, 1.5, -0.3], [M.x - 2, 1.05, -0.55], [M.x - 2, 0, -1.05], [M.x - 2, 0, -1.0]],
  3: [[M.x + 2.3, 0.75, 0.2], [M.x + 1.9, 0.6, -0.1], [M.x + 1.2, 0.2, -1.1], [M.x + 1.2, 0.15, -1.1]],
  4: [[M.x - 1.6, 0.9, 2.7], [M.x + 2.4, 0.9, 2.9], [M.x - 1.1, 0.1, 1.25], [M.x + 2.4, 0.15, 1.15]],
  5: [[M.x - 0.3, 0.2, 0.36], [M.x - 0.44, 0.15, 0.3], [M.x - 0.46, 0.0, 0.03], [M.x - 0.47, 0.0, 0.0]],
  6: [caminoP(0.0, 0.9, 0.8), caminoP(0.2, 1.8, 1.2), caminoP(0.05, 0, 0), caminoP(0.55, 3, 0)],
  7: [[ZONAS.nopal.x + 0.6, 1.4, ZONAS.nopal.z + 3.2], [ZONAS.nopal.x + 5.6, 2.2, ZONAS.nopal.z + 5.0], [ZONAS.nopal.x, 1.4, ZONAS.nopal.z], [ZONAS.nopal.x + 4.9, 2.6, ZONAS.nopal.z + 1.8]],
  8: [[4.0, 1.0, 0.8], [5.2, 1.3, -0.6], [7.4, 2.3, -7], [7.8, 2.4, -7]],
  // 9: solo el árbol de rambután con sus racimos (sin el nopal), acercándose y rodeándolo
  9: [[ZONAS.nopal.x + 6.2, 1.5, ZONAS.nopal.z + 5.2], [ZONAS.nopal.x + 5.6, 2.0, ZONAS.nopal.z + 4.0], [ZONAS.nopal.x + 4.5, 2.3, ZONAS.nopal.z + 0.5], [ZONAS.nopal.x + 4.0, 2.4, ZONAS.nopal.z + 0.8]],
  // 10: la rama en flor con las abejas, de cerca · 11: las colmenas bajo el árbol
  10: [[ZONAS.nopal.x + 5.5, 2.3, ZONAS.nopal.z + 4.7], [ZONAS.nopal.x + 4.9, 2.35, ZONAS.nopal.z + 4.2], [ZONAS.nopal.x + 4.95, 2.22, ZONAS.nopal.z + 2.9], [ZONAS.nopal.x + 4.93, 2.25, ZONAS.nopal.z + 2.9]],
  // 12: la mesa con velas y jabón · 13: las semillas, de cerca · 14: la seda teñida de negro · 15: la amarilla que se vuelve verde
  12: [[ZONAS.nopal.x + 5.5, 1.75, ZONAS.nopal.z + 5.3], [ZONAS.nopal.x + 5.2, 1.6, ZONAS.nopal.z + 4.7], [ZONAS.nopal.x + 4.92, 1.18, ZONAS.nopal.z + 3.0], [ZONAS.nopal.x + 4.95, 1.12, ZONAS.nopal.z + 3.0]],
  13: [[ZONAS.nopal.x + 4.75, 1.45, ZONAS.nopal.z + 4.3], [ZONAS.nopal.x + 4.6, 1.3, ZONAS.nopal.z + 3.9], [ZONAS.nopal.x + 4.58, 1.0, ZONAS.nopal.z + 3.0], [ZONAS.nopal.x + 4.55, 0.97, ZONAS.nopal.z + 3.0]],
  14: [[ZONAS.nopal.x + 5.6, 1.5, ZONAS.nopal.z + 5.8], [ZONAS.nopal.x + 5.1, 1.35, ZONAS.nopal.z + 5.2], [ZONAS.nopal.x + 4.92, 0.95, ZONAS.nopal.z + 3.0], [ZONAS.nopal.x + 4.92, 0.92, ZONAS.nopal.z + 3.0]],
  15: [[ZONAS.nopal.x + 5.1, 1.35, ZONAS.nopal.z + 5.2], [ZONAS.nopal.x + 5.3, 1.3, ZONAS.nopal.z + 4.7], [ZONAS.nopal.x + 4.92, 0.92, ZONAS.nopal.z + 3.0], [ZONAS.nopal.x + 5.08, 0.9, ZONAS.nopal.z + 3.0]],
  // vivero · 16: la semilla fresca brota y la seca no · 17: tres plantitas · 18: el injerto, de cerca
  16: [[ZONAS.nopal.x + 5.2, 1.75, ZONAS.nopal.z + 4.5], [ZONAS.nopal.x + 5.0, 1.65, ZONAS.nopal.z + 4.2], [ZONAS.nopal.x + 4.9, 1.2, ZONAS.nopal.z + 3.0], [ZONAS.nopal.x + 4.9, 1.28, ZONAS.nopal.z + 3.0]],
  17: [[ZONAS.nopal.x + 5.6, 1.6, ZONAS.nopal.z + 5.2], [ZONAS.nopal.x + 4.6, 1.6, ZONAS.nopal.z + 5.0], [ZONAS.nopal.x + 4.92, 1.32, ZONAS.nopal.z + 3.0], [ZONAS.nopal.x + 4.88, 1.32, ZONAS.nopal.z + 3.0]],
  18: [[ZONAS.nopal.x + 5.3, 1.6, ZONAS.nopal.z + 4.3], [ZONAS.nopal.x + 5.1, 1.55, ZONAS.nopal.z + 3.95], [ZONAS.nopal.x + 4.9, 1.4, ZONAS.nopal.z + 3.0], [ZONAS.nopal.x + 4.9, 1.38, ZONAS.nopal.z + 3.0]],
  11: [[ZONAS.nopal.x + 6.6, 1.5, ZONAS.nopal.z + 6.6], [ZONAS.nopal.x + 5.8, 1.45, ZONAS.nopal.z + 5.6], [ZONAS.nopal.x + 5.0, 1.4, ZONAS.nopal.z + 2.6], [ZONAS.nopal.x + 5.2, 1.3, ZONAS.nopal.z + 2.8]],
};
