import React, { useMemo } from 'react';
import * as THREE from 'three';
import { rnd } from './Naturaleza';
import { hojaGeo, hojaMat } from './Racimo';

// Macetas de vivero en una mesa bajo el árbol: la semilla que brota y la planta injertada.

const barroMat = new THREE.MeshStandardMaterial({ color: '#a8552f', roughness: 0.9 });
const tierraMat = new THREE.MeshStandardMaterial({ color: '#2e1d12', roughness: 1 });
const semillaMat = new THREE.MeshStandardMaterial({ color: '#9a6e3e', roughness: 0.55 });
const secaMat = new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 1 });
const talloVerde = new THREE.MeshStandardMaterial({ color: '#6f8a3a', roughness: 0.7 });
const talloCafe = new THREE.MeshStandardMaterial({ color: '#6b4f36', roughness: 0.9 });
const cintaMat = new THREE.MeshStandardMaterial({ color: '#e9e4d2', roughness: 0.4 });
const mesaMat = new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.85 });
const macetaGeo = new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.138, 0.19], [0.155, 0.19], [0.158, 0.235], [0.138, 0.235], [0.132, 0.2], [0, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
const granoTierra = new THREE.DodecahedronGeometry(1, 0);

// crece: 0 = solo la semilla, 1 = plantita con todas sus hojas
const Planta: React.FC<{ t: number; crece: number; semilla: number; alto?: number; injerto?: number }> = ({ t, crece, semilla, alto = 0.5, injerto = 0 }) => {
  const n = 12;
  const h = alto * crece;
  const curva = (u: number) => new THREE.Vector3(Math.sin(u * 2.2 + semilla) * 0.025 * u, u * h, Math.cos(u * 1.7 + semilla) * 0.02 * u);
  const geo = useMemo(() => (h < 0.01 ? null : new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.33, 0.66, 1].map(curva)), 14, 0.005 + 0.003 * crece, 7, false)), [h]);
  if (!geo) return null;
  return (
    <group rotation={[Math.sin(t * 1.1 + semilla) * 0.015, 0, Math.sin(t * 0.8 + semilla * 2) * 0.02]}>
      <mesh geometry={geo} material={injerto ? talloCafe : talloVerde} castShadow />
      {injerto > 0 && (
        // el injerto: la yema unida al tallo y amarrada con cinta
        <group position={curva(0.36)}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[0, i * 0.013 - 0.03, 0]} rotation={[Math.PI / 2 + 0.2, 0, 0]} material={cintaMat} scale={i / 6 < injerto ? 1 : 0} castShadow>
              <torusGeometry args={[0.0105, 0.0062, 8, 20]} />
            </mesh>
          ))}
        </group>
      )}
      {Array.from({ length: n }, (_, i) => {
        const u = (injerto ? 0.5 : 0.35) + (i / (n - 1)) * (injerto ? 0.5 : 0.65);
        const sale = Math.min(1, Math.max(0, (crece - u * 0.75) / 0.25));
        if (!sale) return null;
        const p = curva(u);
        const a = i * 2.4 + semilla;
        const e = (0.135 + rnd(i + semilla) * 0.05) * sale;
        return (
          <group key={i} position={p} rotation={[0, a, 0]}>
            <mesh geometry={hojaGeo} material={hojaMat} rotation={[0.75 + rnd(i * 3) * 0.6, 0, 0.35]} scale={e} castShadow />
          </group>
        );
      })}
    </group>
  );
};

const Maceta: React.FC<{ position: [number, number, number]; children?: React.ReactNode }> = ({ position, children }) => (
  <group position={position}>
    <mesh geometry={macetaGeo} material={barroMat} castShadow receiveShadow />
    <mesh position={[0, 0.205, 0]} scale={[0.133, 0.022, 0.133]} material={tierraMat} receiveShadow>
      <sphereGeometry args={[1, 24, 12]} />
    </mesh>
    {Array.from({ length: 40 }, (_, i) => {
      const a = i * 2.4;
      const d = Math.sqrt(i / 40) * 0.12;
      return <mesh key={i} geometry={granoTierra} material={tierraMat} position={[Math.cos(a) * d, 0.224 - d * d * 0.6, Math.sin(a) * d]} scale={0.005 + rnd(i) * 0.007} />;
    })}
    <group position={[0, 0.225, 0]}>{children}</group>
  </group>
);

const Semilla: React.FC<{ position: [number, number, number]; seca?: boolean; giro?: number }> = ({ position, seca = false, giro = 0 }) => (
  <mesh position={position} rotation={[0.1, giro, 0.15]} material={seca ? secaMat : semillaMat} scale={seca ? [0.03, 0.01, 0.015] : [0.036, 0.018, 0.023]} castShadow>
    <sphereGeometry args={[1, 24, 16]} />
  </mesh>
);

// brota: la semilla fresca germina · fila: tres plantitas · injerto: la cinta se va enrollando
export const Vivero: React.FC<{ t: number; modo: 'semilla' | 'fila' | 'injerto'; avance: number }> = ({ t, modo, avance }) => (
  <group position={[4.9, 0, 3.0]}>
    {[-0.24, 0, 0.24].map((z, i) => (
      <mesh key={i} position={[0, 0.88, z]} material={mesaMat} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.05, 0.225]} />
      </mesh>
    ))}
    {[[-0.66, -0.28], [0.66, -0.28], [-0.66, 0.28], [0.66, 0.28]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.43, z]} material={mesaMat} castShadow>
        <boxGeometry args={[0.08, 0.86, 0.08]} />
      </mesh>
    ))}
    <group position={[0, 0.905, 0]}>
      {modo === 'semilla' && (
        <>
          <Maceta position={[-0.19, 0, 0]}>
            <Semilla position={[0.03, 0.012, 0.045]} giro={0.4} />
            <Planta t={t} crece={avance} semilla={1} alto={0.42} />
          </Maceta>
          {/* la que se secó: no brota */}
          <Maceta position={[0.19, 0, 0]}>
            <Semilla position={[0, 0.01, 0.03]} seca giro={-0.3} />
          </Maceta>
        </>
      )}
      {modo === 'fila' &&
        [-0.36, 0, 0.36].map((x, i) => (
          <Maceta key={i} position={[x, 0, 0]}>
            <Planta t={t} crece={0.8 + 0.2 * avance} semilla={i * 2.3 + 1} alto={0.5 + rnd(i * 3) * 0.08} />
          </Maceta>
        ))}
      {modo === 'injerto' && (
        <Maceta position={[0, 0, 0]}>
          <Planta t={t} crece={1} semilla={3} alto={0.62} injerto={Math.max(0.01, avance)} />
        </Maceta>
      )}
    </group>
  </group>
);
