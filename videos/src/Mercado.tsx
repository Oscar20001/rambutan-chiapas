import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill, Easing, useCurrentFrame, useVideoConfig } from 'remotion';
import { Estudio } from './RambutanAbre';
import { CamaraSerie, FondoCielo, cieloEntre, rnd } from './Naturaleza';
import { LuzSol, Nubes, Pasto, SueloReal, Viento } from './Realismo';
import { ArbolCacao, ArbolSombra, Canasto, Casa, Fogon } from './Antiguos';
import { Maya } from './GenteMaya';
import { useFormato } from './marca';

// Mercado del antiguo Soconusco: gente caminando con su carga e intercambiando cacao, sal, ollas y plumas.
// Prueba de la biblioteca de gente animada (GenteMaya).

const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const Petate: React.FC<{ position: [number, number, number]; giro?: number }> = ({ position, giro = 0 }) => (
  <mesh position={[position[0], 0.012, position[2]]} rotation={[-Math.PI / 2, 0, giro]} receiveShadow>
    <planeGeometry args={[1.5, 1.1]} />
    <meshStandardMaterial color="#c8a866" roughness={1} />
  </mesh>
);

const Montón: React.FC<{ position: [number, number, number]; color: string; r?: number; alto?: number }> = ({ position, color, r = 0.25, alto = 0.16 }) => (
  <mesh position={[position[0], 0.01, position[2]]} castShadow receiveShadow>
    <coneGeometry args={[r, alto, 18]} />
    <meshStandardMaterial color={color} roughness={0.9} />
  </mesh>
);

const Olla: React.FC<{ position: [number, number, number]; escala?: number; color?: string }> = ({ position, escala = 1, color = '#9a4a2a' }) => {
  const g = React.useMemo(() => {
    const pts = [
      [0.0, 0], [0.09, 0.0], [0.16, 0.06], [0.18, 0.13], [0.15, 0.21], [0.09, 0.26], [0.1, 0.3], [0.12, 0.31],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 24);
  }, []);
  return (
    <mesh geometry={g} position={position} scale={[escala, escala, escala]} castShadow>
      <meshStandardMaterial color={color} roughness={0.75} side={THREE.DoubleSide} />
    </mesh>
  );
};

const Plumas: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[i * 0.06 - 0.12, 0.02, 0]} rotation={[-Math.PI / 2, 0, (i - 2) * 0.18]}>
        <planeGeometry args={[0.07, 0.5]} />
        <meshStandardMaterial color={i % 2 ? '#1f8a5a' : '#2aa36a'} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

// un puesto: petate con su mercancía y el vendedor sentado
const PUESTOS: { x: number; z: number; g: number; cosas: 'cacao' | 'sal' | 'ollas' | 'plumas' | 'maiz' }[] = [
  { x: -3.2, z: 0, g: 0.3, cosas: 'cacao' },
  { x: 3.2, z: 0.4, g: -0.3, cosas: 'sal' },
  { x: -2.6, z: -4, g: 0.1, cosas: 'ollas' },
  { x: 2.8, z: -4.2, g: -0.2, cosas: 'plumas' },
  { x: 0, z: -7.5, g: 0, cosas: 'maiz' },
];

const Mercancia: React.FC<{ cosas: string; x: number; z: number }> = ({ cosas, x, z }) => {
  if (cosas === 'cacao')
    return (
      <>
        <Montón position={[x - 0.3, 0, z]} color="#5e321e" />
        <Montón position={[x + 0.25, 0, z + 0.1]} color="#6a3a22" r={0.2} />
        <Canasto position={[x + 0.1, 0, z - 0.35]} lleno={0.8} contenido="#6a3a22" escala={0.6} />
      </>
    );
  if (cosas === 'sal')
    return (
      <>
        <Montón position={[x - 0.25, 0, z]} color="#f2efe6" r={0.28} alto={0.2} />
        <Montón position={[x + 0.3, 0, z + 0.05]} color="#e8e4d8" r={0.2} />
      </>
    );
  if (cosas === 'ollas')
    return (
      <>
        <Olla position={[x - 0.35, 0.01, z]} />
        <Olla position={[x + 0.05, 0.01, z + 0.1]} escala={0.8} color="#b0623a" />
        <Olla position={[x + 0.4, 0.01, z - 0.1]} escala={1.15} color="#7e3a22" />
      </>
    );
  if (cosas === 'plumas') return <Plumas position={[x, 0, z]} />;
  return <Canasto position={[x, 0, z]} lleno={0.9} contenido="#e0c060" escala={0.8} />;
};

export const DURA_MERCADO = 14;

export const MercadoMaya: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { w, h, tipo, fov } = useFormato();
  const k = Easing.inOut(Easing.cubic)(Math.min(1, t / DURA_MERCADO));
  const pos = P(-4.5 + k * 6, 1.8 - k * 0.3, 7.5 - k * 2);
  const mira = P(-0.6 + k * 0.6, 0.95, 0.2);
  const hora = cieloEntre('dia', 'atardecer', 0.25);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <FondoCielo c={hora} t={t} w={w} h={h} sol={[0.72, 0.42]} bokeh={0} />
      <ThreeCanvas width={w} height={h} style={{ position: 'absolute', inset: 0 }} gl={{ alpha: true, antialias: true }} shadows="soft">
        <Estudio />
        <Viento t={t} />
        <fog attach="fog" args={[hora.abajo, 30, 160]} />
        <CamaraSerie pos={pos} mira={mira} fov={fov} w={w} h={h} tipo={tipo} />
        <hemisphereLight args={[hora.amb, '#3a3a1e', 0.9]} />
        <LuzSol position={[14, 20, 10]} color={hora.luz} intensity={2.6} caja={14} mira={[0, 0, -3]} />
        <SueloReal radio={160} rep={50} color="#c8c0a0" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -3.5]} receiveShadow>
          <circleGeometry args={[9, 48]} />
          <meshStandardMaterial color="#9a7a55" roughness={1} />
        </mesh>
        <Pasto n={20000} radio={26} alto={0.3} centro={[0, 0, -3]} hueco={9.5} />
        {[[-12, -12, 0.6], [12, -11, -0.5], [-13, 4, 1.4], [13, 5, -1.6]].map(([x, z, g], i) => (
          <Casa key={i} position={[x, 0, z]} giro={g} escala={0.9} />
        ))}
        {[[-18, -2], [18, -4], [-8, -20], [9, -21], [0, -26], [-22, -16], [22, -15]].map(([x, z], i) => (
          <ArbolSombra key={i} position={[x, 0, z]} semilla={i * 2.3 + 1} escala={1.1 + rnd(i) * 0.3} />
        ))}
        {[[-15, 9], [-17, 12], [15, 10], [17, 13]].map(([x, z], i) => (
          <ArbolCacao key={i} position={[x, 0, z]} semilla={i * 3.1} />
        ))}
        <Fogon t={t} position={[6.5, 0, -8]} humo={0.7} />
        {PUESTOS.map((p, i) => (
          <React.Fragment key={i}>
            <Petate position={[p.x, 0, p.z]} giro={p.g} />
            <Mercancia cosas={p.cosas} x={p.x} z={p.z + 0.1} />
          </React.Fragment>
        ))}
        {/* vendedores */}
        <Maya t={t} accion="Idle_Talking_Loop" position={[-3.2, 0, -0.8]} giro={0.5} mujer piel={1} ropa={0} />
        <Maya t={t} accion="GroundSit_Idle_Loop" position={[3.2, 0, -0.35]} giro={-0.3} piel={2} ropa={3} fase={1} />
        <Maya t={t} accion="Fixing_Kneeling" position={[-2.6, 0, -4.75]} giro={0.1} piel={0} ropa={1} fase={2} />
        <Maya t={t} accion="Idle_Talking_Loop" position={[2.8, 0, -5]} giro={-0.1} piel={3} ropa={4} />
        {/* el trueque: uno da cacao, el otro enseña la sal */}
        <Maya t={t} accion="Counter_Give" position={[-0.9, 0, 1.6]} giro={Math.PI / 2} piel={0} ropa={2} />
        <Maya t={t} accion="Counter_Show" position={[0.3, 0, 1.6]} giro={-Math.PI / 2} mujer piel={2} ropa={3} fase={0.5} />
        {/* gente que llega con su carga */}
        <Maya t={t} accion="Walk_Carry_Loop" position={[-10, 0, 3]} ruta={{ a: [8, -10], vel: 1.0 }} carga="cacao" piel={1} ropa={5} />
        <Maya t={t} accion="Walk_Loop" position={[9, 0, 4]} ruta={{ a: [-7, -9], vel: 1.15 }} mujer carga="olla" enCabeza piel={3} ropa={2} fase={3} />
        <Maya t={t} accion="Walk_Loop" position={[-9, 0, -11]} ruta={{ a: [10, 2], vel: 1.1 }} piel={2} ropa={1} fase={6} />
        <Maya t={t} accion="Walk_Loop" position={[6, 0, -14]} ruta={{ a: [-3, 6], vel: 1.0 }} mujer carga="canasto" enCabeza piel={0} ropa={4} fase={2} />
        <Nubes t={t} n={8} altura={30} dist={110} ancho={220} opacidad={0.75} tam={0.9} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// prueba: dos personas de frente y de lado
export const PruebaGente: React.FC<{ accion?: string }> = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const { w, h, tipo, fov } = useFormato();
  const lado = Math.floor(t / 2) % 2 === 1;
  const acc = (['Idle_Loop', 'Walk_Loop', 'Counter_Give', 'Sitting_Talking_Loop', 'Farm_Harvest'] as const)[Math.floor(t / 4) % 5];
  return (
    <AbsoluteFill style={{ background: '#9ab' }}>
      <ThreeCanvas width={w} height={h} style={{ position: 'absolute', inset: 0 }} gl={{ antialias: true }} shadows="soft">
        <CamaraSerie pos={lado ? P(4, 1.1, 0) : P(0, 1.1, 4)} mira={P(0, 0.95, 0)} fov={fov} w={w} h={h} tipo={tipo} />
        <hemisphereLight args={['#ffffff', '#555533', 1.2]} />
        <directionalLight position={[3, 5, 4]} intensity={2} />
        <Maya t={t} accion={acc} position={[-0.5, 0, 0]} mujer piel={1} ropa={3} />
        <Maya t={t} accion={acc} position={[0.5, 0, 0]} piel={0} ropa={0} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
