import React, { useMemo } from 'react';
import * as THREE from 'three';
import { rnd } from './Naturaleza';
import { Rambutan } from './Anuncio3D';

// Mesa bajo el árbol con lo que sale del rambután: semillas, velas y jabón (de la grasa de la semilla)
// y seda teñida (negra con la cáscara, verde con los brotes tiernos).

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
const maderaTex = lienzo(1024, 512, (g) => {
  for (let k = 0; k < 4; k++) {
    g.fillStyle = `hsl(${26 + rnd(k) * 6} 38% ${27 + rnd(k * 3) * 8}%)`;
    g.fillRect(0, k * 128, 1024, 128);
    for (let i = 0; i < 70; i++) {
      const y = k * 128 + rnd(i + k * 91) * 128;
      g.strokeStyle = `rgba(${rnd(i * 3 + k) < 0.6 ? '30,16,8' : '210,160,110'},${0.06 + rnd(i * 7) * 0.16})`;
      g.lineWidth = 0.6 + rnd(i * 5) * 2;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(340, y + (rnd(i) - 0.5) * 16, 680, y + (rnd(i * 2) - 0.5) * 16, 1024, y);
      g.stroke();
    }
    g.fillStyle = 'rgba(12,6,3,0.9)';
    g.fillRect(0, k * 128, 1024, 4);
  }
});
const maderaMat = new THREE.MeshStandardMaterial({ map: maderaTex, roughness: 0.8 });
const semillaMat = new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: 0.55 });
const mechaMat = new THREE.MeshStandardMaterial({ color: '#241a12' });
const flamaMat = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.95, toneMapped: false });
const halo = lienzo(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,205,110,0.75)');
  r.addColorStop(0.35, 'rgba(255,150,50,0.22)');
  r.addColorStop(1, 'rgba(255,120,20,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
});
const flamaGeo = new THREE.LatheGeometry([[0, 0], [0.011, 0.012], [0.013, 0.024], [0.008, 0.045], [0, 0.07]].map(([x, y]) => new THREE.Vector2(x, y)), 14);

const Vela: React.FC<{ t: number; position: [number, number, number]; alto: number; r?: number; i: number }> = ({ t, position, alto, r = 0.045, i }) => {
  const perfil = useMemo(
    () => new THREE.LatheGeometry([[0, 0], [r, 0], [r, alto - 0.012], [r * 0.93, alto], [r * 0.6, alto - 0.008], [0, alto - 0.012]].map(([x, y]) => new THREE.Vector2(x, y)), 28),
    [alto, r],
  );
  const s = 1 + Math.sin(t * 9 + i * 2) * 0.08 + Math.sin(t * 23 + i) * 0.04;
  return (
    <group position={position}>
      <mesh geometry={perfil} castShadow receiveShadow>
        <meshStandardMaterial color="#f3e6c4" roughness={0.5} emissive="#ff9a3a" emissiveIntensity={0.14} />
      </mesh>
      <mesh position={[0, alto + 0.005, 0]} material={mechaMat}>
        <cylinderGeometry args={[0.003, 0.003, 0.035, 6]} />
      </mesh>
      <mesh geometry={flamaGeo} material={flamaMat} position={[Math.sin(t * 5 + i) * 0.002, alto + 0.012, 0]} scale={[1, s, 1]} />
      <sprite position={[0, alto + 0.045, 0]} scale={0.34 * s}>
        <spriteMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
};

// barra de jabón con las orillas redondas
const jabonGeo = (() => {
  const f = new THREE.Shape();
  const [w, h, r] = [0.085, 0.05, 0.018];
  f.moveTo(-w + r, -h);
  f.lineTo(w - r, -h);
  f.quadraticCurveTo(w, -h, w, -h + r);
  f.lineTo(w, h - r);
  f.quadraticCurveTo(w, h, w - r, h);
  f.lineTo(-w + r, h);
  f.quadraticCurveTo(-w, h, -w, h - r);
  f.lineTo(-w, -h + r);
  f.quadraticCurveTo(-w, -h, -w + r, -h);
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 4 });
  g.rotateX(-Math.PI / 2);
  return g;
})();

// tela de seda que cae por la orilla de la mesa, con pliegues
const telaGeo = (semilla: number) => {
  const g = new THREE.PlaneGeometry(0.34, 1.0, 40, 70);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const v = 0.5 - p.getY(i); // 0 arriba de la mesa, 1 la punta que cuelga
    const cu = Math.max(0, v - 0.5);
    // pliegues desiguales, casi lisos sobre la mesa y más hondos al caer
    const plie = (Math.sin(x * 31 + semilla * 3 + Math.sin(x * 11 + semilla) * 1.6 + cu * 2.5) * 0.6 + Math.sin(x * 57 + semilla * 5 - cu * 3) * 0.25 + Math.sin(x * 13 + semilla) * 0.5) * (0.004 + cu * 0.055);
    const mesa = 0.5;
    if (v < mesa) p.setXYZ(i, x, 0.012 + Math.abs(plie) * 0.8, v - mesa);
    else {
      const c = v - mesa;
      p.setXYZ(i, x * (1 - c * 0.25), 0.012 - c - 0.0 + Math.min(c, 0.02), 0.02 * Math.min(1, c * 12) + plie * 1.3 + 0.012);
    }
  }
  g.computeVertexNormals();
  return g;
};
const Tela: React.FC<{ color: string; brillo: string; position: [number, number, number]; semilla: number }> = ({ color, brillo, position, semilla }) => {
  const g = useMemo(() => telaGeo(semilla), [semilla]);
  return (
    <mesh geometry={g} position={position} castShadow receiveShadow>
      <meshPhysicalMaterial color={color} roughness={0.45} sheen={0.35} sheenColor={brillo} sheenRoughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
};

export const Taller: React.FC<{ t: number; telas?: boolean; amarilla?: boolean; verde?: number }> = ({ t, telas = false, amarilla = true, verde = 0 }) => (
  <group position={[4.9, 0, 3.0]}>
    <mesh position={[0, 0.88, 0]} material={maderaMat} castShadow receiveShadow>
      <boxGeometry args={[1.5, 0.06, 0.75]} />
    </mesh>
    {[[-0.66, -0.3], [0.66, -0.3], [-0.66, 0.3], [0.66, 0.3]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.43, z]} material={maderaMat} castShadow>
        <boxGeometry args={[0.08, 0.86, 0.08]} />
      </mesh>
    ))}
    <group position={[0, 0.91, 0]}>
      {[[-0.12, 0.27, -0.16], [0.0, 0.2, -0.05], [0.13, 0.31, -0.18], [0.12, 0.14, 0.02]].map(([x, a, z], i) => (
        <Vela key={i} i={i} t={t} position={[x, 0, z]} alto={a} r={i === 3 ? 0.055 : 0.045} />
      ))}
      <pointLight position={[0, 0.42, 0.05]} color="#ffb060" intensity={0.45 + Math.sin(t * 11) * 0.08} distance={2.2} decay={2} />
      {!telas && (
        <>
          {/* semillas peladas y un montoncito de frutas */}
          {Array.from({ length: 26 }, (_, i) => {
            const a = i * 2.4;
            const d = Math.sqrt(i) * 0.03;
            return (
              <mesh key={i} material={semillaMat} position={[-0.4 + Math.cos(a) * d, 0.012 + (i < 8 ? 0.02 : 0), 0.12 + Math.sin(a) * d * 0.8]} rotation={[0, a, 0.1]} scale={[0.024, 0.011, 0.015]} castShadow>
                <sphereGeometry args={[1, 16, 12]} />
              </mesh>
            );
          })}
          {[[-0.48, -0.16, 0], [-0.36, -0.2, 0], [-0.42, -0.08, 0], [-0.42, -0.15, 1]].map(([x, z, arriba], i) => (
            <Rambutan key={i} semilla={i + 5} pelos={260} escala={0.05} position={[x, 0.055 + arriba * 0.075, z]} rotation={[rnd(i) * 3, i, 0]} />
          ))}
          {[[0.3, 0.0, 0.16, 0.2], [0.31, 0.052, 0.15, -0.25], [0.46, 0.0, 0.02, 1.1], [0.1, 0.0, 0.25, -0.3]].map(([x, y, z, g], i) => (
            <mesh key={i} geometry={jabonGeo} position={[x, 0.009 + y, z]} rotation={[0, g, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial color={['#efe2bd', '#e7d3a4', '#f3ead0', '#e9d7ac'][i]} roughness={0.42} clearcoat={0.25} />
            </mesh>
          ))}
        </>
      )}
      {telas && (
        <>
          <Tela color="#0b0a0c" brillo="#8a86a0" position={[amarilla ? -0.22 : 0, 0, 0.385]} semilla={1} />
          {/* primero amarilla de cúrcuma; los brotes tiernos la vuelven verde */}
          {amarilla && <Tela color={`#${new THREE.Color('#d9a010').lerp(new THREE.Color('#2f7a34'), verde).getHexString()}`} brillo="#c9f0a0" position={[0.22, 0, 0.385]} semilla={4} />}
        </>
      )}
    </group>
  </group>
);
