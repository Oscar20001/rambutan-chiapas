// Apertura de los videos largos: cuenta el final y luego "rebobina" el video hasta el principio.
// Una sola composición para todos: --props='{"id":"cielo2"}' lee public/apertura/<id>.json y la voz ab_<id>.
import React from 'react';
import { AbsoluteFill, CalculateMetadataFunction, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { TITULO, Tiempos } from './comun';
import { EPISODIOS, Episodio, Tacana } from './Tacana';

type Datos = { id: string; ep: number; l: number; rotulos: Episodio['rotulos'] };
export type AperturaProps = { id: string; datos: Datos | null; inicios: number[]; palabras: Tiempos['palabras'] };
export const CUADROS_REBOBINA = 45; // cuadros del video, del final al principio (public/apertura/<id>/00.jpg…)

export const metaApertura: CalculateMetadataFunction<AperturaProps> = async ({ props }) => {
  const lee = (f: string) => fetch(staticFile(f)).then((r) => r.json());
  const datos: Datos = await lee(`apertura/${props.id}.json`);
  const { inicios, fin, palabras } = await lee(`voz/ab_${props.id}/tiempos.json`);
  return { durationInFrames: Math.round((fin + 0.25) * 30), props: { ...props, datos, inicios, palabras } };
};

// repite el dato de la línea del final en las dos líneas de la apertura
const dos = <T,>(x: T[] | undefined, l: number) => (x ? [x[l], x[l]] : undefined);

export const Apertura: React.FC<AperturaProps> = ({ id, datos, inicios, palabras }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  if (!datos) return null;
  const e = EPISODIOS[datos.ep];
  const ep: Episodio = {
    ...e,
    orden: [e.orden[datos.l], e.orden[datos.l], 11],
    tomas: dos(e.tomas ?? e.orden.map((_, i) => i), datos.l),
    lugares: dos(e.lugares, datos.l),
    mundos: dos(e.mundos, datos.l),
    vuelo: dos(e.vuelo, datos.l),
    rotulos: datos.rotulos,
  };
  const corte = Math.round(inicios[1] * fps);
  if (frame < corte) return <Tacana voz="" inicios={[0, inicios[1], 900]} palabras={palabras} ep={ep} />;
  const x = (frame - corte) / Math.max(1, durationInFrames - corte - 1);
  // arranca rápido y frena al llegar al principio, como una cinta
  const n = Math.min(CUADROS_REBOBINA - 1, Math.floor((1 - (1 - x) ** 1.6) * CUADROS_REBOBINA));
  const tiembla = 1 - x;
  const entra = Math.min(1, (frame - corte) / 5);
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={{ transform: `translate(${Math.sin(frame * 2.7) * 14 * tiembla}px, ${Math.sin(frame * 1.9) * 26 * tiembla}px) scale(1.06)`, filter: `saturate(${1 - 0.35 * tiembla}) contrast(1.08)` }}>
        <Img src={staticFile(`apertura/${id}/${String(n).padStart(2, '0')}.jpg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.22) 0 2px, transparent 2px 6px)', opacity: 0.4 + 0.6 * tiembla }} />
      {[0.13, 0.47, 0.81].map((y, i) => (
        <div key={y} style={{ position: 'absolute', left: 0, right: 0, top: `${((y + frame * (0.031 + i * 0.012)) % 1.1) * 100 - 5}%`, height: 26 + i * 16, background: 'linear-gradient(180deg, transparent, rgba(255,255,255,.55), transparent)', opacity: tiembla }} />
      ))}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', fontFamily: TITULO, color: '#fff', background: 'rgba(10,8,6,.86)', border: '6px solid #ffd84d', borderRadius: 36, padding: '38px 56px 26px', transform: `scale(${0.8 + 0.2 * entra})`, opacity: entra }}>
          <div style={{ fontSize: 120, lineHeight: 1, color: '#ffd84d', letterSpacing: 6, opacity: frame % 16 < 12 ? 1 : 0.35 }}>◀◀</div>
          <div style={{ fontSize: 112, lineHeight: 1.05 }}>VOLVAMOS</div>
          <div style={{ fontSize: 112, lineHeight: 1.05 }}>AL PRINCIPIO</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
