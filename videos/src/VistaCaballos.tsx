import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useCurrentFrame } from 'remotion';
import { Caballo, NaoVictoria } from './Caballos';

// hoja de prueba: paso, galope y manos arriba, de perfil
export const VistaCaballos: React.FC = () => {
  const t = useCurrentFrame() / 30;
  return (
    <ThreeCanvas width={1080} height={1080} shadows="soft" camera={{ position: [11, 1.6, 0], fov: 34 }} style={{ background: '#9db7c4' }}>
      <hemisphereLight args={['#dfeaf5', '#4a4a2a', 0.9]} />
      <directionalLight position={[8, 10, 5]} intensity={3} color="#fff0d8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#a08a62" /></mesh>
      <Caballo tipo="caballo" paso="galope" ciclo={t * 1.6} t={t} position={[0, 0, 1.7]} />
      <Caballo tipo="caballero" paso="galope" ciclo={t * 1.6} t={t} position={[0, 0, -1.7]} />
      <group position={[0, 2.4, 0]} scale={0.62}>
        <Caballo tipo="caballo" paso="paso" ciclo={t * 0.9} t={t} position={[0, 0, 3]} />
        <Caballo tipo="caballo" paso="quieto" ciclo={0} alza={Math.min(1, t * 1.5)} t={t} position={[0, 0, -0.4]} />
        <Caballo tipo="caballero" paso="paso" ciclo={t * 0.9} t={t} position={[0, 0, -3.2]} />
      </group>
      <NaoVictoria t={t} position={[-60, 0, 0]} giro={0.6} escala={0.7} />
    </ThreeCanvas>
  );
};
