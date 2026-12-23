import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rnd } from './Naturaleza';
import type { Sitio } from './Lugares';

// Lo que la voz menciona del volcán Tacaná (relieve de 12 × 12 km): la frontera que pasa por la cima,
// la erupción de vapor de 1986 en el flanco noroeste, los pueblos de noche y los ríos que bajan.
export type CapaTacana = 'frontera' | 'erupcion' | 'pueblos' | 'rios';

const CIMA: [number, number] = [0.5, 0.47];

const bandera = (franjas: string[], centro: string) => {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 112;
  const x = c.getContext('2d')!;
  franjas.forEach((f, i) => {
    x.fillStyle = f;
    x.fillRect(i * 64, 0, 64, 112);
  });
  x.fillStyle = centro;
  x.beginPath();
  x.arc(96, 56, 14, 0, 7);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let banderas: [THREE.Texture, THREE.Texture] | null = null;

const Bandera: React.FC<{ p: THREE.Vector3; tex: THREE.Texture; t: number }> = ({ p, tex, t }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(1.15, 0.67, 16, 4), []);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i) / 1.15 + 0.5;
    a.setZ(i, Math.sin(u * 7 - t * 5) * 0.07 * u);
  }
  a.needsUpdate = true;
  g.computeVertexNormals();
  return (
    <group position={p} scale={0.62}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.03, 1.7, 8]} />
        <meshStandardMaterial color="#d9dde0" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh geometry={g} position={[0.6, 1.3, 0]} castShadow>
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
};

// la línea fronteriza real: un plano que pasa por la cima y baja hacia el sur-sureste (rumbo a Talquián)
const Frontera: React.FC<{ s: Sitio; t: number; x: number }> = ({ s, t, x }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const n = 150;
  const cima = s.punto(...CIMA);
  useLayoutEffect(() => {
    const m = ref.current!;
    const o = new THREE.Object3D();
    const dir = new THREE.Vector2(2.4, 5).normalize();
    const p = (d: number) => new THREE.Vector3(cima.x + dir.x * d, s.altura(cima.x + dir.x * d, cima.z + dir.y * d) + 0.07, cima.z + dir.y * d);
    for (let i = 0; i < n; i++) {
      const d = -7 + (i / n) * 19;
      const a = p(d);
      const b = p(d + 0.08);
      o.position.copy(a);
      o.lookAt(b);
      o.scale.setScalar(Math.abs(d) < 19 * Math.min(1, x * 3 + 0.05) ? 1 : 0.0001);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [s, x]);
  if (!banderas) banderas = [bandera(['#0a6b45', '#f7f5ef', '#c51f30'], '#7a5a34'), bandera(['#4a97d2', '#f7f5ef', '#4a97d2'], '#3f8a4c')];
  const pie = (dx: number, dz: number) => new THREE.Vector3(cima.x + dx, s.altura(cima.x + dx, cima.z + dz) - 0.03, cima.z + dz);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
        <boxGeometry args={[0.06, 0.03, 0.085]} />
        <meshBasicMaterial color="#ffe14a" toneMapped={false} />
      </instancedMesh>
      <Bandera p={pie(-0.98, 0.55)} tex={banderas[0]} t={t} />
      <Bandera p={pie(0.42, 0.5)} tex={banderas[1]} t={t + 1.3} />
    </group>
  );
};

// 1986: explosión pequeña de vapor en el flanco noroeste, a unos 3,800 m
const Erupcion: React.FC<{ s: Sitio; t: number; x: number; nube: THREE.Texture | null }> = ({ s, t, x, nube }) => {
  const p = s.punto(0.476, 0.452);
  const o = Math.min(1, x * 5);
  return !nube ? null : (
    <group>
      {Array.from({ length: 70 }, (_, i) => {
        const l = (t / 4.5 + i / 70) % 1;
        const a = rnd(i * 3) * 6.283;
        const abre = 0.04 + l * l * 0.75;
        const e = (0.22 + l * 1.25) * (0.8 + rnd(i * 5) * 0.5);
        return (
          <sprite key={i} position={[p.x + Math.cos(a) * abre + l * l * 1.1, p.y + 0.05 + l * 3.1 * o, p.z + Math.sin(a) * abre]} scale={[e, e, 1]}>
            <spriteMaterial map={nube} color={i % 4 === 0 ? '#a9a39b' : i % 3 ? '#f1efea' : '#cfcac2'} transparent opacity={0.85 * o * Math.min(1, l * 10) * (1 - l * l)} depthWrite={false} rotation={rnd(i * 13) * 6 + l} />
          </sprite>
        );
      })}
    </group>
  );
};

const brillo = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};
let foco: THREE.Texture | null = null;

// luces de pueblos en las faldas (lugares inventados: no señalan casas reales)
const Pueblos: React.FC<{ s: Sitio; t: number; x: number; popo?: boolean }> = ({ s, t, x, popo }) => {
  foco ??= brillo();
  const luces = useMemo(() => {
    const r: { p: THREE.Vector3; e: number; f: number }[] = [];
    for (let c = 0; r.length < (popo ? 1500 : 900) && c < 400; c++) {
      const u = popo ? 0.08 + rnd(c * 7.3) * 0.84 : 0.2 + rnd(c * 7.3) * 0.62;
      const v = popo ? 0.63 + rnd(c * 3.1 + 5) * 0.27 : 0.56 + rnd(c * 3.1 + 5) * 0.32;
      if (Math.hypot(u - CIMA[0], v - CIMA[1]) < 0.14) continue;
      for (let i = 0; i < 9 + rnd(c * 9) * 16; i++) {
        const q = s.punto(u + (rnd(c * 31 + i * 1.7) - 0.5) * 0.045, v + (rnd(c * 17 + i * 2.3) - 0.5) * 0.035);
        q.y += 0.05;
        r.push({ p: q, e: 0.08 + rnd(i * 5 + c) * 0.1, f: rnd(i * 11 + c * 3) });
      }
    }
    return r;
  }, [s]);
  return (
    <group>
      {luces.map((q, i) => (
        <sprite key={i} position={q.p} scale={[q.e * 2, q.e * 2, 1]}>
          <spriteMaterial map={foco!} color={i % 5 ? '#ffc56a' : '#fff0c8'} blending={THREE.AdditiveBlending} transparent depthWrite={false} toneMapped={false} fog={false} opacity={Math.min(1, Math.max(0, x * 4 - q.f * 1.6)) * (0.85 + 0.15 * Math.sin(t * 3 + i))} />
        </sprite>
      ))}
    </group>
  );
};

// el agua baja por donde el relieve real la lleva: desde cada punto se sigue la pendiente más fuerte
const cauces = (s: Sitio) => {
  const r: THREE.CatmullRomCurve3[] = [];
  const c = s.punto(...CIMA);
  for (let k = 0; k < 11; k++) {
    const a = 0.05 + (k / 10) * 3.05; // solo la mitad sur, la que mira al Soconusco
    let x = c.x + Math.cos(a) * 2.6;
    let z = c.z + Math.sin(a) * 2.6;
    let dx = Math.cos(a);
    let dz = Math.sin(a);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 330 && Math.abs(x) < 11.8 && Math.abs(z) < 11.8; i++) {
      pts.push(new THREE.Vector3(x, s.altura(x, z) + 0.02, z));
      // pendiente media (no la de cada piedra) y siempre un poco hacia la costa, al sur: así ningún cauce se atora
      const h = 0.3;
      const gx = s.altura(x - h, z) - s.altura(x + h, z);
      const gz = s.altura(x, z - h) - s.altura(x, z + h) + 0.12;
      const g = Math.hypot(gx, gz) || 1;
      dx = dx * 0.72 + (gx / g) * 0.28;
      dz = dz * 0.72 + (gz / g) * 0.28;
      const d = Math.hypot(dx, dz) || 1;
      x += (dx / d) * 0.075;
      z += (dz / d) * 0.075;
    }
    if (pts.length > 40) r.push(new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 3 === 0)));
  }
  return r;
};
const Rios: React.FC<{ s: Sitio; t: number; x: number }> = ({ s, t, x }) => {
  const rios = useMemo(() => cauces(s).map((c) => ({ c, g: new THREE.TubeGeometry(c, 220, 0.026, 6) })), [s]);
  return (
    <group>
      {rios.map(({ c, g }, i) => {
        g.setDrawRange(0, Math.floor(220 * Math.min(1, x * 2.2 + 0.08)) * 36);
        return (
          <group key={i}>
            <mesh geometry={g}>
              <meshStandardMaterial color="#2f9fdc" emissive="#0f6fb4" emissiveIntensity={0.7} roughness={0.2} />
            </mesh>
            {Array.from({ length: 9 }, (_, j) => {
              const l = (t * 0.09 + j / 9 + i * 0.13) % 1;
              return l > x * 2.2 ? null : (
                <mesh key={j} position={c.getPoint(l)} scale={[1, 0.6, 1]}>
                  <sphereGeometry args={[0.038, 8, 6]} />
                  <meshBasicMaterial color="#f2fcff" />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

export const DetalleTacana: React.FC<{ capa: CapaTacana; s: Sitio; t: number; x: number; nube: THREE.Texture | null; popo?: boolean }> = ({ capa, ...p }) =>
  capa === 'frontera' ? <Frontera {...p} /> : capa === 'erupcion' ? <Erupcion {...p} /> : capa === 'pueblos' ? <Pueblos {...p} /> : <Rios {...p} />;
