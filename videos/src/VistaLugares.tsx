import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion';
import { Lugar, Lugar3D, TOMAS_LUGAR, camaraLugar, useSitios } from './Lugares';
import { CamaraSerie } from './Naturaleza';

// Hoja de prueba de todas las tomas (sin el resto de la serie): npx remotion render src/VistaLugares.tsx VistaLugar carpeta --sequence
const LISTA = (Object.keys(TOMAS_LUGAR) as Lugar[]).flatMap((k) => TOMAS_LUGAR[k].map((_, toma) => ({ k, toma, ceniza: k === 'chichon' && toma === 3 ? 1 : 0, mascara: false }))).concat([{ k: 'palenque', toma: 0, ceniza: 0, mascara: true }]);
const Vista: React.FC = () => {
  const f = useCurrentFrame();
  const q = LISTA[f % LISTA.length];
  const listo = useSitios(Object.keys(TOMAS_LUGAR) as Lugar[]);
  const c = listo ? camaraLugar(q, 0.5) : null;
  if (!c) return null;
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#5f9bd0, #d8e6ee 60%)' }}>
      <ThreeCanvas width={540} height={960} gl={{ alpha: true, antialias: true }} shadows="soft">
        <hemisphereLight args={['#dfeaf5', '#3a4a2a', q.mascara ? 0.12 : 0.55]} />
        <directionalLight position={[-12, 14, 10]} intensity={q.mascara ? 0.15 : 2} color="#fff0d8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-15} shadow-camera-right={15} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-normalBias={0.05} />
        <fog attach="fog" args={['#cfdfe8', 13, 40]} />
        <CamaraSerie pos={c.pos} mira={c.mira} fov={42} w={540} h={960} tipo="vertical" />
        <Lugar3D t={4} lugar={q.k} ceniza={q.ceniza} mascara={q.mascara} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
registerRoot(() => <Composition id="VistaLugar" component={Vista} width={540} height={960} fps={30} durationInFrames={LISTA.length} />);
