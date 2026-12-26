import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { staticFile } from 'remotion';
import { Experimento, Floracion } from './Abejas';
import { Rambutan, pelitoGeo, pelitoMat, pielBaja } from './Anuncio3D';
import { CamionReal } from './Camion3D';
import { useCarga, Modelo } from './ModelosReales';
import { rnd } from './Naturaleza';
import { Polvareda, Vereda } from './Paisaje';
import { Arbol, hojaGeo, hojaMat } from './Racimo';
import { Lluvia, Nubes, Pasto, SueloReal } from './Realismo';

// La huerta de rambután: tomas 20 en adelante del mundo "tributo". Cada toma enseña lo que dice la voz:
// 20 globo de Asia a México · 21 hileras · 22 fruta que se abre · 23 fruta abierta con su semilla · 24 maduración
// 25 tamaño junto a un huevo y una regla · 26 el tráiler llega · 27 altura junto a un edificio · 28 el árbol crece
// 29 rojo, amarillo y naranja · 30 los pelitos de cerca · 31 montaña de fruta · 32 bajo la copa · 33 los primos · 34 vainilla · 35 la huerta al atardecer
// 36 globo en Tailandia · 37 fruta lista para comer · 38 fruta verde cortada · 39 madura en el árbol · 40 la semilla sola · 41 árbol sin fruta
// 42 árbol macho y árbol con fruta · 43 mermelada · 44 lichi · 45 longan · 46 guaya · 47 frutos que hacen jabón · 48 maple · 49 globo: a dónde ha volado
// 50 globo: la franja del ecuador · 51 la misma franja, sobre el Soconusco · 52 corte del mar al volcán: hasta 500 m · 53 ahí, Tuxtla Chico a 320 m
// 54 el suelo por dentro · 55 ocho de cada diez · 56 huertas hasta el horizonte · 57 el mensaje de WhatsApp
type P3 = [number, number, number];
const k01 = (x: number) => Math.min(1, Math.max(0, x));
const suave = (x: number) => x * x * (3 - 2 * x);

// ---------- globo ----------
let tierra: THREE.Texture | null = null;
let nubesT: THREE.Texture | null = null;
const traeTierra = () =>
  Promise.all(['tierra.jpg', 'tierra_nubes.png'].map((f) => new THREE.TextureLoader().loadAsync(staticFile(`relieves/${f}`)))).then(([a, b]) => {
    a.colorSpace = b.colorSpace = THREE.SRGBColorSpace;
    a.anisotropy = b.anisotropy = 8;
    tierra = a;
    nubesT = b;
  });
const R = 3;
const enGlobo = (lon: number, lat: number, r = R) => {
  const f = ((lon + 180) * Math.PI) / 180;
  const l = (lat * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(f) * Math.cos(l), Math.sin(l), Math.sin(f) * Math.cos(l)).multiplyScalar(r);
};
const ASIA = enGlobo(102, 3);
const SOCO = enGlobo(-92.2, 14.9);
const RUTA = (() => {
  const [a, b] = [ASIA.clone().normalize(), SOCO.clone().normalize()];
  const w = a.angleTo(b);
  return new THREE.CatmullRomCurve3(
    Array.from({ length: 41 }, (_, i) => {
      const u = i / 40;
      return a.clone().multiplyScalar(Math.sin((1 - u) * w) / Math.sin(w)).add(b.clone().multiplyScalar(Math.sin(u * w) / Math.sin(w))).normalize().multiplyScalar(R * (1.01 + 0.13 * Math.sin(Math.PI * u)));
    }),
  );
})();
const rutaGeo = new THREE.TubeGeometry(RUTA, 160, 0.022, 8, false);
const Pin: React.FC<{ p: THREE.Vector3; t: number; o: number; color: string }> = ({ p, t, o, color }) => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.clone().normalize());
  const f = (t * 0.8) % 1;
  return o <= 0 ? null : (
    <group position={p.clone().multiplyScalar(1.004)} quaternion={q} scale={o}>
      <mesh position={[0, 0, 0.03]}>
        <sphereGeometry args={[0.055, 20, 14]} />
        <meshBasicMaterial color={color} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.012]} scale={0.08 + f * 0.32}>
        <ringGeometry args={[0.82, 1, 40]} />
        <meshBasicMaterial color={color} transparent opacity={1 - f} fog={false} depthWrite={false} />
      </mesh>
    </group>
  );
};
/** va de 0 a 1: primero Asia de cerca y luego el viaje por el Pacífico hasta el Soconusco */
const TAILANDIA = enGlobo(101, 15);
const MALASIA = enGlobo(102, 4);
const Globo: React.FC<{ t: number; va: number; tailandia?: boolean; malasia?: boolean }> = ({ t, va, tailandia = false, malasia = false }) => {
  const ok = useCarga(() => !!tierra, traeTierra);
  const viaje = tailandia ? 0 : suave(k01((va - 0.34) / 0.56));
  const lon = tailandia ? 40 + 60 * suave(k01(va / 0.5)) : 106 + 158 * viaje;
  const cara = enGlobo(lon, 0);
  const lat = tailandia ? 12 : 5 + 6 * viaje;
  const geo = useMemo(() => {
    const g = rutaGeo.clone();
    return g;
  }, []);
  geo.setDrawRange(0, Math.floor(160 * viaje) * 8 * 6);
  const fruta = RUTA.getPointAt(Math.max(0.001, viaje));
  return ok ? (
    <group rotation={[(lat * Math.PI) / 180, 0, 0]}>
      <group rotation={[0, -Math.atan2(cara.x, cara.z), 0]}>
        <mesh>
          <sphereGeometry args={[R, 128, 80]} />
          <meshStandardMaterial map={tierra} emissive="#ffffff" emissiveMap={tierra} emissiveIntensity={0.6} roughness={0.75} fog={false} envMapIntensity={0.3} />
        </mesh>
        <mesh rotation={[0, t * 0.012, 0]}>
          <sphereGeometry args={[R * 1.008, 96, 64]} />
          <meshStandardMaterial map={nubesT} alphaMap={null} transparent opacity={0.55} depthWrite={false} fog={false} roughness={1} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh geometry={geo}>
          <meshBasicMaterial color="#ffd84d" fog={false} toneMapped={false} />
        </mesh>
        <Pin p={malasia ? MALASIA : tailandia ? TAILANDIA : ASIA} t={t} o={k01(va * 9)} color="#ffd84d" />
        <Pin p={SOCO} t={t} o={k01((viaje - 0.9) * 10)} color="#ff4055" />
        {viaje > 0.01 && viaje < 0.99 && (
          <group position={fruta.clone().multiplyScalar(1.03)} rotation={[t, t * 1.4, 0]}>
            <Rambutan semilla={4} pelos={260} escala={0.16} />
          </group>
        )}
      </group>
      {/* halo de la atmósfera */}
      <mesh scale={1.045}>
        <sphereGeometry args={[R, 64, 48]} />
        <meshBasicMaterial color="#6fb4ff" transparent opacity={0.16} side={THREE.BackSide} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  ) : null;
};

// a dónde ha volado el rambután de Chiapas: [lon, lat, momento en que sale, momento en que llega, alto del arco]
const DESTINOS = ([[139.7, 35.7, 0.22, 0.5, 0.3], [-98, 39, 0.54, 0.66, 0.12], [-79.4, 46, 0.7, 0.8, 0.14], [-90.4, 14.7, 0.86, 0.9, 0.02]] as const).map(([lon, lat, sale, llega, alto]) => {
  const fin = enGlobo(lon, lat);
  const [a, b] = [SOCO.clone().normalize(), fin.clone().normalize()];
  const w = a.angleTo(b);
  const curva = new THREE.CatmullRomCurve3(
    Array.from({ length: 41 }, (_, i) => {
      const u = i / 40;
      return a.clone().multiplyScalar(Math.sin((1 - u) * w) / Math.sin(w)).add(b.clone().multiplyScalar(Math.sin(u * w) / Math.sin(w))).normalize().multiplyScalar(R * (1.01 + alto * Math.sin(Math.PI * u)));
    }),
  );
  return { fin, sale, llega, curva, geo: new THREE.TubeGeometry(curva, 120, 0.02, 8, false) };
});
/** globo que sale del Soconusco hacia Japón, Estados Unidos, Canadá y Guatemala */
const GloboExporta: React.FC<{ t: number; va: number }> = ({ t, va }) => {
  const ok = useCarga(() => !!tierra, traeTierra);
  const lon = -92 - 70 * suave(k01((va - 0.12) / 0.26)) + 68 * suave(k01((va - 0.48) / 0.2));
  const lat = 24 + 6 * k01(va);
  const cara = enGlobo(lon, 0);
  return ok ? (
    <group rotation={[(lat * Math.PI) / 180, 0, 0]}>
      <group rotation={[0, -Math.atan2(cara.x, cara.z), 0]}>
        <mesh>
          <sphereGeometry args={[R, 128, 80]} />
          <meshStandardMaterial map={tierra} emissive="#ffffff" emissiveMap={tierra} emissiveIntensity={0.6} roughness={0.75} fog={false} envMapIntensity={0.3} />
        </mesh>
        <mesh rotation={[0, t * 0.012, 0]}>
          <sphereGeometry args={[R * 1.008, 96, 64]} />
          <meshStandardMaterial map={nubesT} transparent opacity={0.45} depthWrite={false} fog={false} roughness={1} blending={THREE.AdditiveBlending} />
        </mesh>
        <Pin p={SOCO} t={t} o={1} color="#ff4055" />
        {DESTINOS.map((d, i) => {
          const u = suave(k01((va - d.sale) / (d.llega - d.sale)));
          d.geo.setDrawRange(0, Math.floor(120 * u) * 8 * 6);
          return (
            <group key={i}>
              <mesh geometry={d.geo}>
                <meshBasicMaterial color="#ffd84d" fog={false} toneMapped={false} />
              </mesh>
              <Pin p={d.fin} t={t} o={k01((u - 0.92) * 12)} color="#ffd84d" />
              {u > 0.01 && u < 0.99 && (
                <group position={d.curva.getPointAt(u)} rotation={[t, t * 1.4, 0]}>
                  <Rambutan semilla={4} pelos={260} escala={0.16} />
                </group>
              )}
            </group>
          );
        })}
      </group>
      <mesh scale={1.045}>
        <sphereGeometry args={[R, 64, 48]} />
        <meshBasicMaterial color="#6fb4ff" transparent opacity={0.16} side={THREE.BackSide} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  ) : null;
};

// ---------- hileras de árboles ----------
const hojaLejos = (() => {
  // hoja de cuatro triángulos, doblada en la nervadura
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.28, 0.72, 0.1, 0, 0.78, 0, -0.28, 0.72, 0.1, 0, 1.45, -0.2], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0.28, 0.72, 0, 0.78, -0.28, 0.72, 0, 1.45], 2));
  g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]);
  g.computeVertexNormals();
  return g;
})();
const hojaOtono = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide });
const troncoMat = new THREE.MeshStandardMaterial({ color: '#6b5440', roughness: 1 });
const rojoMat = new THREE.MeshStandardMaterial({ color: '#c9202e', roughness: 0.6 });
const CENTROS = [[0, 4.6, 0], [-1.6, 4.0, 0.4], [1.6, 4.1, -0.3], [0.3, 5.6, -0.4], [-0.6, 4.3, 1.4], [0.9, 4.0, 1.2], [0.2, 4.2, -1.5]];
/** árboles de fondo: 1300 hojas grandes, tronco y racimos rojos por fuera; todo en tres mallas instanciadas */
const Lejanos: React.FC<{ puntos: number[][]; fruta: boolean; otono?: boolean }> = ({ puntos, fruta, otono = false }) => {
  const [h, tr, f] = useMemo(() => {
    const H = 1300;
    const F = 60;
    const hojas = new THREE.InstancedMesh(hojaLejos, otono ? hojaOtono : hojaMat, puntos.length * H);
    const troncos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.3, 4, 9), troncoMat, puntos.length);
    const frutas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.13, 1), rojoMat, puntos.length * F);
    const o = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const c = new THREE.Color();
    puntos.forEach(([x, z, e], a) => {
      o.position.set(x, 1.9 * e, z);
      o.rotation.set(0, a, 0);
      o.scale.setScalar(e);
      o.updateMatrix();
      troncos.setMatrixAt(a, o.matrix);
      for (let i = 0; i < H; i++) {
        const s = a * 911 + i;
        const q = CENTROS[i % CENTROS.length];
        const d = new THREE.Vector3(rnd(s) - 0.5, rnd(s * 2.1) - 0.5, rnd(s * 3.3) - 0.5).normalize();
        const r = 0.7 + Math.pow(rnd(s * 4.7), 0.3) * 1.05;
        o.position.set(x + (q[0] + d.x * r) * e, (q[1] + d.y * r) * e, z + (q[2] + d.z * r) * e);
        o.quaternion.setFromUnitVectors(up, d.clone().add(new THREE.Vector3(0, -0.6 - rnd(s * 5) * 0.4, 0)).normalize());
        o.scale.setScalar((0.29 + rnd(s * 8) * 0.15) * e);
        o.updateMatrix();
        hojas.setMatrixAt(i + a * H, o.matrix);
        hojas.setColorAt(i + a * H, otono ? c.setHSL(0.02 + rnd(s * 9) * 0.09, 0.85, 0.36 + rnd(s * 10) * 0.2) : c.setHSL(0.26 + rnd(s * 9) * 0.06, 0.42 + rnd(s * 11) * 0.15, 0.13 + rnd(s * 10) * 0.13 + (q[1] + d.y * r - 4) * 0.02));
      }
      for (let i = 0; i < F; i++) {
        const g = Math.floor(i / 6);
        const an = (g / 10) * 6.28 + a;
        const r = 2.45 + rnd(g * 13 + a) * 0.4;
        o.position.set(x + (Math.cos(an) * r + (rnd(i * 3 + a) - 0.5) * 0.4) * e, (3 + rnd(g * 7 + a) * 2 - (i % 6) * 0.11) * e, z + (Math.sin(an) * r + (rnd(i * 5 + a) - 0.5) * 0.4) * e);
        o.rotation.set(i, i * 2, 0);
        o.scale.setScalar(fruta ? e * (0.85 + rnd(i) * 0.4) : 0);
        o.updateMatrix();
        frutas.setMatrixAt(i + a * F, o.matrix);
      }
    });
    for (const m of [hojas, troncos, frutas]) m.frustumCulled = false;
    hojas.castShadow = hojas.receiveShadow = troncos.castShadow = true;
    return [hojas, troncos, frutas];
  }, [puntos, fruta, otono]);
  return (
    <>
      <primitive object={h} />
      <primitive object={tr} />
      <primitive object={f} />
    </>
  );
};
const hileras = (cerca: boolean) => {
  const r: number[][] = [];
  for (const x of [-5.4, 5.4, -14, 14, -22.5, 22.5])
    for (let z = 1; z > -86; z -= 8.2) {
      if (cerca && Math.abs(x) < 6 && z > -8) continue; // ahí van los árboles completos
      if (Math.abs(x) > 15 && z < -60) continue;
      r.push([x + (rnd(x + z) - 0.5) * 0.5, z, 0.9 + rnd(x * 3 + z) * 0.2]);
    }
  return r;
};
const FILAS = hileras(true);
const FONDO = Array.from({ length: 15 }, (_, i) => [-42 + i * 6 + rnd(i) * 2, -20 - rnd(i * 3) * 9, 1 + rnd(i * 5) * 0.25]);
// ---------- la sierra al fondo ----------
const sierraGeo = (() => {
  const g = new THREE.PlaneGeometry(520, 120, 260, 60);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const ruido = (x: number, z: number) => {
    let h = 0;
    for (const [f, a] of [[0.021, 1], [0.047, 0.5], [0.11, 0.22], [0.23, 0.1]]) h += (1 - Math.abs(Math.sin(x * f + Math.cos(z * f * 1.3) * 1.7 + f * 90) * Math.cos(z * f * 0.9 + Math.sin(x * f * 0.8) * 1.4))) * a;
    return h / 1.82;
  };
  const alto = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const orilla = suave(k01((60 - Math.abs(z)) / 34)); // las dos orillas bajan hasta el suelo
    const cono = 40 * Math.pow(Math.max(0, 1 - Math.hypot(x - 26, z + 14) / 74), 1.5);
    const h = orilla * (4 + 17 * Math.pow(ruido(x, z), 2.2) + cono * (0.86 + 0.14 * ruido(x * 3, z * 3)));
    p.setY(i, h - 1.2);
    alto[i] = h;
  }
  g.computeVertexNormals();
  // luz del sol y bruma de la distancia pintadas en el color, para que se vea igual en todas las tomas
  const n = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  const lejos = new THREE.Color('#6f9ab8');
  const sol = new THREE.Vector3(-0.55, 0.6, 0.6).normalize();
  for (let i = 0; i < p.count; i++) {
    const luz = Math.max(0, n.getX(i) * sol.x + n.getY(i) * sol.y + n.getZ(i) * sol.z);
    const [x, z] = [p.getX(i), p.getZ(i)];
    c.setHSL(0.3 - alto[i] * 0.0018, 0.5, (0.015 + 0.15 * luz * luz) * (0.7 + 0.6 * ruido(x * 4, z * 4))).lerp(lejos, 0.1 + 0.12 * k01(alto[i] / 42));
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
})();
const Sierra: React.FC = () => (
  <mesh geometry={sierraGeo} position={[0, 0, -165]}>
    <meshBasicMaterial vertexColors fog={false} />
  </mesh>
);
const Campo: React.FC<{ t: number; filas?: boolean; racimos?: number }> = ({ t, filas = false, racimos = 16 }) => (
  <group>
    <SueloReal radio={220} rep={60} color="#c8c0a0" />
    <Sierra />
    <Pasto n={13000} radio={17} alto={0.26} centro={[0, 0, 0]} hueco={0} />
    {filas ? (
      <>
        <Vereda position={[0, 0.02, -34]} ancho={4.2} largo={96} color="#cdb086" />
        <Lejanos puntos={FILAS} fruta />
        {[[-5.4, 1], [5.4, 1], [-5.4, -7.2], [5.4, -7.2]].map(([x, z], i) => (
          <Arbol tupido key={i} position={[x, 0, z]} escala={0.95} racimos={racimos} />
        ))}
      </>
    ) : (
      <Lejanos puntos={FONDO} fruta={racimos > 0} />
    )}
    <Nubes t={t} n={6} altura={34} dist={120} ancho={220} opacidad={0.7} tam={1} />
  </group>
);

// ---------- mesa con fruta ----------
const tablas = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9a7048';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 420; i++) {
    const y = rnd(i * 3) * 512;
    g.strokeStyle = rnd(i) > 0.4 ? `rgba(60,34,16,${0.05 + rnd(i * 7) * 0.22})` : `rgba(230,190,140,${0.04 + rnd(i * 5) * 0.14})`;
    g.lineWidth = 0.5 + rnd(i * 11) * 2.5;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(170, y + (rnd(i * 2) - 0.5) * 14, 340, y + (rnd(i * 4) - 0.5) * 14, 512, y);
    g.stroke();
  }
  for (const y of [0, 128, 256, 384]) {
    g.fillStyle = 'rgba(25,12,5,0.85)';
    g.fillRect(0, y, 512, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
})();
const mesaMat = new THREE.MeshStandardMaterial({ map: tablas, bumpMap: tablas, bumpScale: 1.5, roughness: 0.75, envMapIntensity: 0.4 });
const ALTO = 0.95;
const Mesa: React.FC<{ hojas?: boolean }> = ({ hojas = true }) => (
  <group>
    <mesh position={[0, ALTO - 0.04, 0]} material={mesaMat} castShadow receiveShadow>
      <boxGeometry args={[2.6, 0.08, 1.4]} />
    </mesh>
    {[[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]].map(([x, z], i) => (
      <mesh key={i} position={[x, ALTO / 2 - 0.04, z]} material={mesaMat} castShadow>
        <boxGeometry args={[0.1, ALTO, 0.1]} />
      </mesh>
    ))}
    {hojas &&
      [[-0.62, 0.2, 0.6], [-0.75, 0.05, 1.4], [0.66, 0.3, -0.9], [0.8, 0.12, -1.6], [-0.2, -0.45, 2.4]].map(([x, z, g], i) => (
        <mesh key={i} geometry={hojaGeo} material={hojaMat} position={[x, ALTO + 0.03, z]} rotation={[-Math.PI / 2 + 0.06, 0, g]} scale={0.24} castShadow receiveShadow />
      ))}
  </group>
);
const Entera: React.FC<{ p: P3; e?: number; s?: number; color?: string; pelos?: number }> = ({ p, e = 0.12, s = 1, color, pelos = 420 }) => (
  <Rambutan semilla={s} escala={e} pelos={pelos} color={color} position={[p[0], ALTO + p[1] + e * 1.12, p[2]]} rotation={[rnd(s) * 2, s * 1.7, rnd(s * 3)]} />
);

/** Fruta que se abre: `abre` levanta la tapa; `semilla` parte la pulpa y enseña la semilla */
const FrutaAbierta: React.FC<{ abre: number; semilla: number; p?: P3; sinTapa?: boolean }> = ({ abre, semilla, p = [0, 0, 0], sinTapa }) => (
  <Rambutan sinTapa={sinTapa} semilla={3} escala={0.25} abierto={Math.max(0.001, abre)} parte={semilla} position={[p[0], ALTO + 0.29, p[2]]} rotation={[0.12, 0.35, 0.03]} />
);

const Abierta: React.FC<{ p: P3; e: number; s: number }> = ({ p, e, s }) => <Rambutan semilla={s} escala={e} pelos={420} abierto={1} sinTapa position={[p[0], ALTO + e * 1.15, p[2]]} rotation={[0.2, s, 0]} />;

const reglaTex = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e8c98c';
  g.fillRect(0, 0, 1024, 128);
  g.fillStyle = '#2a1a10';
  g.font = 'bold 44px Arial';
  g.textAlign = 'center';
  for (let i = 0; i <= 80; i++) {
    const x = 32 + i * 12;
    g.fillRect(x - 1.5, 0, 3, i % 10 === 0 ? 56 : i % 5 === 0 ? 40 : 24);
    if (i % 10 === 0) g.fillText(String(i / 10), x, 106);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
})();

// ---------- montaña de fruta ----------
export const Montana: React.FC<{ p: P3; n?: number; r?: number }> = ({ p, n = 330, r = 1.5 }) => {
  const [a, b] = useMemo(() => {
    const H = 46;
    const piel = new THREE.InstancedMesh(pielBaja, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), n);
    const pelos = new THREE.InstancedMesh(pelitoGeo, pelitoMat, n * H);
    const o = new THREE.Object3D();
    const m = new THREE.Matrix4();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const d = Math.sqrt(i / n);
      const an = i * 2.39996 + (rnd(i * 13) - 0.5) * 0.5;
      const e = 0.092 + rnd(i) * 0.018;
      o.position.set(Math.cos(an) * d * r + (rnd(i * 17) - 0.5) * 0.07, 0.09 + 0.62 * r * (1 - d) ** 1.05 + rnd(i * 3) * 0.07, Math.sin(an) * d * r + (rnd(i * 19) - 0.5) * 0.07);
      o.rotation.set(rnd(i) * 6, rnd(i * 5) * 6, 0);
      o.scale.setScalar(e);
      o.updateMatrix();
      piel.setMatrixAt(i, o.matrix);
      piel.setColorAt(i, new THREE.Color().setHSL(0.99 + rnd(i * 7) * 0.05, 0.5, 0.8 + rnd(i * 9) * 0.18));
      for (let j = 0; j < H; j++) {
        const y = 1 - ((j + 0.5) / H) * 2;
        const s = Math.sqrt(1 - y * y);
        const v = new THREE.Vector3(Math.cos(j * 2.4) * s, y, Math.sin(j * 2.4) * s);
        m.compose(v.clone().multiplyScalar(0.98), new THREE.Quaternion().setFromUnitVectors(up, v), new THREE.Vector3(1.25, 1, 1.25)).premultiply(o.matrix);
        pelos.setMatrixAt(i * H + j, m);
      }
    }
    piel.castShadow = piel.receiveShadow = pelos.receiveShadow = true;
    piel.frustumCulled = pelos.frustumCulled = false;
    return [piel, pelos];
  }, [n, r]);
  return (
    <group position={p}>
      <mesh position={[0, 0.29 * r, 0]} castShadow receiveShadow>
        <coneGeometry args={[r * 0.98, 0.58 * r, 40]} />
        <meshStandardMaterial color="#5c0c14" roughness={1} />
      </mesh>
      <primitive object={a} />
      <primitive object={b} />
    </group>
  );
};

// ---------- edificio de cuatro pisos, para comparar la altura ----------
const Edificio: React.FC<{ p: P3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 5.9, 0]} castShadow receiveShadow>
      <boxGeometry args={[8, 11.8, 7]} />
      <meshStandardMaterial color="#d9b98a" roughness={0.95} />
    </mesh>
    {[0, 1, 2, 3].map((n) => (
      <group key={n} position={[0, n * 2.95, 3.5]}>
        <mesh position={[0, 2.9, 0.06]} castShadow>
          <boxGeometry args={[8.2, 0.16, 0.3]} />
          <meshStandardMaterial color="#f2e6cf" roughness={0.9} />
        </mesh>
        {[-2.6, 0, 2.6].map((x) =>
          n === 0 && x === 0 ? (
            <mesh key={x} position={[x, 1.15, 0.03]}>
              <boxGeometry args={[1.2, 2.3, 0.08]} />
              <meshStandardMaterial color="#5a3420" roughness={0.7} />
            </mesh>
          ) : (
            <group key={x} position={[x, 1.55, 0]}>
              <mesh position={[0, 0, 0.02]}>
                <boxGeometry args={[1.5, 1.4, 0.08]} />
                <meshStandardMaterial color="#f7f1e4" roughness={0.8} />
              </mesh>
              {[-0.34, 0.34].map((d) => (
                <mesh key={d} position={[d, 0, 0.065]}>
                  <boxGeometry args={[0.6, 1.2, 0.02]} />
                  <meshStandardMaterial color="#3d5a70" roughness={0.12} metalness={0.4} />
                </mesh>
              ))}
              {n > 0 && (
                <group position={[0, -0.55, 0.35]}>
                  <mesh position={[0, -0.18, 0]} castShadow>
                    <boxGeometry args={[1.9, 0.1, 0.7]} />
                    <meshStandardMaterial color="#efe2c8" roughness={0.9} />
                  </mesh>
                  {Array.from({ length: 10 }, (_, i) => (
                    <mesh key={i} position={[-0.9 + i * 0.2, 0.15, 0.32]}>
                      <boxGeometry args={[0.03, 0.6, 0.03]} />
                      <meshStandardMaterial color="#26221f" roughness={0.5} metalness={0.6} />
                    </mesh>
                  ))}
                  <mesh position={[0, 0.46, 0.32]}>
                    <boxGeometry args={[1.88, 0.05, 0.05]} />
                    <meshStandardMaterial color="#26221f" roughness={0.5} metalness={0.6} />
                  </mesh>
                </group>
              )}
            </group>
          ),
        )}
      </group>
    ))}
  </group>
);

// ---------- primos y vainilla ----------
const bolita = (granos: number, hondo: number) => {
  const g = new THREE.SphereGeometry(1, 72, 54);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const s = 1 + hondo * Math.sin(v.x * granos + 1) * Math.sin(v.y * granos) * Math.sin(v.z * granos + 2);
    p.setXYZ(i, v.x * s, v.y * s, v.z * s);
  }
  g.computeVertexNormals();
  return g;
};
const lichiGeo = bolita(17, 0.055);
const pulpaGeo = bolita(5, 0.05);
const lisaGeo = bolita(30, 0.008);
const Bola: React.FC<{ geo: THREE.BufferGeometry; color: string; p: P3; e: number; rug?: number }> = ({ geo, color, p, e, rug = 0.7 }) => (
  <mesh geometry={geo} position={[p[0], ALTO + p[1] + e, p[2]]} rotation={[p[0] * 9, p[2] * 7, 0]} scale={e} castShadow receiveShadow>
    <meshStandardMaterial color={color} roughness={rug} />
  </mesh>
);
/** pulpa blanca a medio pelar: abajo queda la cáscara */
const Pelada: React.FC<{ color: string; p: P3; e: number }> = ({ color, p, e }) => (
  <group position={[p[0], ALTO + p[1] + e, p[2]]} scale={e} rotation={[0.35, 0, 0.1]}>
    <mesh geometry={pulpaGeo} scale={0.93} castShadow>
      <meshPhysicalMaterial color="#f5efe4" roughness={0.16} clearcoat={0.8} emissive="#d8d2c4" emissiveIntensity={0.15} />
    </mesh>
    <mesh castShadow>
      <sphereGeometry args={[1, 40, 20, 0, 6.2832, 1.5, 1.65]} />
      <meshStandardMaterial color={color} roughness={0.8} side={THREE.DoubleSide} />
    </mesh>
  </group>
);
const vainaGeo = mergeGeometries(
  Array.from({ length: 9 }, (_, i) => {
    const c = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map((j) => new THREE.Vector3(-0.5 + j * 0.25, 0.02 + Math.floor(i / 4) * 0.034 + 0.02 * Math.sin(j + i), -0.09 + (i % 4) * 0.05 + 0.03 * Math.sin(j * 1.2 + i * 2) + (j === 4 ? 0.03 : 0))));
    const g = new THREE.TubeGeometry(c, 40, 0.019, 9, false);
    return g;
  }),
)!;

const VERDE = '#5f8f2e';
/** de verde a amarillo y a rojo, en diez pasos para reusar las mallas teñidas */
const madurez = (u: number) => {
  const k = Math.round(k01(u) * 10) / 10;
  const c = new THREE.Color(VERDE);
  return `#${(k < 0.5 ? c.lerp(new THREE.Color('#d2b53a'), k * 2) : new THREE.Color('#d2b53a').lerp(new THREE.Color('#d0202f'), k * 2 - 1)).getHexString()}`;
};
const MAPLES = [[0, -12, 1.5], [-9, -20, 1.4], [9.5, -19, 1.5], [-17, -27, 1.6], [18, -28, 1.5], [1, -30, 1.7]];

// ---------- lo que pide el rambután: franja, altura y suelo ----------
const letrero = (texto: string, color: string, fondo: string) => {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = fondo;
  g.beginPath();
  g.roundRect(4, 14, 504, 100, 22);
  g.fill();
  g.fillStyle = color;
  g.font = '700 74px "Bebas Neue", "Arial Narrow", Arial';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(texto, 256, 68, 480);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const Letrero: React.FC<{ texto: string; p: P3; e?: number; color?: string; fondo?: string; o?: number }> = ({ texto, p, e = 1, color = '#ffffff', fondo = '#133621', o = 1 }) => {
  const m = useMemo(() => letrero(texto, color, fondo), [texto, color, fondo]);
  return o <= 0 ? null : (
    <sprite position={p} scale={[2 * e, 0.5 * e, 1]} renderOrder={5}>
      <spriteMaterial map={m} transparent opacity={o} depthTest={false} fog={false} toneMapped={false} />
    </sprite>
  );
};
/** la franja de 15° al norte y al sur del ecuador; `aqui` centra el Soconusco */
const GloboFranja: React.FC<{ t: number; va: number; aqui: boolean }> = ({ t, va, aqui }) => {
  const ok = useCarga(() => !!tierra, traeTierra);
  const cara = enGlobo(aqui ? -112 + 20 * suave(k01(va * 1.6)) : 60 + 70 * va, 0);
  const abre = aqui ? 1 : suave(k01((va - 0.12) / 0.4));
  const g15 = (15 * Math.PI) / 180;
  return ok ? (
    <group rotation={[((aqui ? 13 : 8) * Math.PI) / 180, 0, 0]}>
      <group rotation={[0, -Math.atan2(cara.x, cara.z), 0]}>
        <mesh>
          <sphereGeometry args={[R, 128, 80]} />
          <meshStandardMaterial map={tierra} emissive="#ffffff" emissiveMap={tierra} emissiveIntensity={0.6} roughness={0.75} fog={false} envMapIntensity={0.3} />
        </mesh>
        <mesh rotation={[0, t * 0.012, 0]}>
          <sphereGeometry args={[R * 1.006, 96, 64]} />
          <meshStandardMaterial map={nubesT} transparent opacity={0.3} depthWrite={false} fog={false} roughness={1} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh>
          <sphereGeometry args={[R * 1.012, 128, 16, 0, Math.PI * 2, Math.PI / 2 - g15 * Math.max(0.01, abre), 2 * g15 * Math.max(0.01, abre)]} />
          <meshBasicMaterial color="#7dff6a" transparent opacity={0.27 + 0.05 * Math.sin(t * 3)} depthWrite={false} fog={false} toneMapped={false} />
        </mesh>
        {[-1, 0, 1].map((l) => (
          <mesh key={l} position={[0, Math.sin(g15 * l * abre) * R * 1.014, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[Math.cos(g15 * l * abre) * R * 1.014, l ? 0.011 : 0.018, 8, 200]} />
            <meshBasicMaterial color={l ? '#b6ff9c' : '#ffd84d'} fog={false} toneMapped={false} />
          </mesh>
        ))}
        {aqui && <Pin p={SOCO} t={t} o={k01(va * 6)} color="#ff4055" />}
      </group>
      <mesh scale={1.045}>
        <sphereGeometry args={[R, 64, 48]} />
        <meshBasicMaterial color="#6fb4ff" transparent opacity={0.16} side={THREE.BackSide} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  ) : null;
};

// maqueta del mar al volcán. 1 unidad de alto = 250 m; el largo va comprimido para que quepa en la pantalla
const M = (m: number) => m / 250;
const perfil = (x: number) => M(x < -2.6 ? 0 : 640 * ((x + 2.6) / 4.2) ** 2.1 + (x > 1.6 ? 620 * ((x - 1.6) / 1.9) ** 1.2 : 0));
const corteGeo = (() => {
  const g = new THREE.PlaneGeometry(6.6, 3.2, 150, 60);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i) + 0.2, p.getZ(i)];
    const lomas = x > -2.6 ? (Math.sin(x * 5 + z * 3) + Math.sin(z * 6.1 - x * 2.3)) * 0.035 * Math.min(1, (x + 2.6) * 0.8) : 0;
    const y = perfil(x) * (1 - 0.1 * ((z + 0.4) / 1.6) ** 2 * (0.3 + 1.3 * k01((x - 1.6) / 0.9))) + lomas;
    p.setXYZ(i, x, Math.max(0, y), z);
    const r = rnd(i);
    if (x < -2.45) c.set('#d9c08a');
    else if (y < M(520)) c.setHSL(0.27, 0.5, 0.2 + r * 0.07);
    else if (y < M(1500)) c.setHSL(0.31, 0.42, 0.14 + r * 0.05);
    else c.setHSL(0.09, 0.22, 0.26 + r * 0.07);
    c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
const caraGeo = (() => {
  const f = new THREE.Shape();
  f.moveTo(-3.1, -0.55);
  const p = corteGeo.attributes.position;
  for (let i = 60 * 151; i < 61 * 151; i++) f.lineTo(p.getX(i), p.getY(i));
  f.lineTo(3.5, -0.55);
  return new THREE.ShapeGeometry(f);
})();
const matitas = (() => {
  // arbolitos solo por debajo de los 500 m, donde el rambután crece bien
  const r: number[][] = [];
  for (let i = 0; r.length < 60 && i < 900; i++) {
    const [x, z] = [-1.9 + rnd(i * 3) * 2.6, -1.45 + rnd(i * 7) * 2.85];
    if (perfil(x) > M(470) || r.some(([a, , b]) => Math.hypot(a - x, b - z) < 0.27)) continue;
    r.push([x, perfil(x), z]);
  }
  return r;
})();
const Altura: React.FC<{ t: number; va: number; aqui: boolean }> = ({ t, va, aqui }) => {
  const raya = aqui ? 1 : suave(k01((va - 0.1) / 0.35));
  const xT = -2.6 + 4.2 * (320 / 640) ** (1 / 2.1);
  const brinca = Math.abs(Math.sin(t * 2.4)) * 0.08;
  return (
    <group position={[0, 0.7, 0]}>
      <mesh geometry={corteGeo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} color="#a8b09a" envMapIntensity={0.15} />
      </mesh>
      <mesh geometry={caraGeo} position={[0, 0, 1.6]}>
        <meshStandardMaterial color="#7a5230" roughness={1} map={tierraCorte} />
      </mesh>
      {/* el mar */}
      <mesh position={[-3.55, -0.29, 0]} receiveShadow>
        <boxGeometry args={[1.9, 0.5 + Math.sin(t * 1.6) * 0.015, 3.2]} />
        <meshPhysicalMaterial color="#1c7fb0" roughness={0.12} clearcoat={1} />
      </mesh>
      <ArbolitosLejos puntos={matitas.map(([x, y, z]) => [x, y, z, 0.075 * k01(va * 5 - (x + 2) * 0.6 + (aqui ? 9 : 0))])} />
      {/* la raya de los 500 m */}
      <mesh position={[-2.6 + raya * 3.05, M(500), 1.63]} scale={[raya, 1, 1]}>
        <boxGeometry args={[6.1, 0.035, 0.03]} />
        <meshBasicMaterial color="#ffd84d" toneMapped={false} />
      </mesh>
      <mesh position={[-0.55, M(250), 1.61]}>
        <planeGeometry args={[4.1, M(500)]} />
        <meshBasicMaterial color="#7dff6a" transparent opacity={0.13 * raya} depthWrite={false} toneMapped={false} />
      </mesh>
      <Letrero texto="500 M" p={[-2.15, M(500) + 0.45, 1.7]} e={0.95} color="#1a1408" fondo="#ffd84d" o={k01(raya * 3 - 1.6)} />
      <Letrero texto="NIVEL DEL MAR" p={[-2.75, -0.3, 1.7]} e={0.95} fondo="#135a82" />
      {aqui && (
        <group position={[xT, M(320) + 0.05 + brinca, 1.35]} scale={k01(va * 6)}>
          <mesh position={[0, 0.17, 0]} rotation={[Math.PI, 0, 0]} castShadow>
            <coneGeometry args={[0.13, 0.34, 24]} />
            <meshStandardMaterial color="#e0263c" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <sphereGeometry args={[0.17, 28, 20]} />
            <meshStandardMaterial color="#e0263c" roughness={0.35} />
          </mesh>
          <Letrero texto="320 M" p={[0, 0.9, 0.2]} e={0.72} fondo="#9b1c23" />
        </group>
      )}
    </group>
  );
};
// tierra en corte: granos, piedritas y vetas
const tierraCorte = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#c8b8a4';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    const v = rnd(i * 5);
    g.fillStyle = v > 0.55 ? `rgba(255,240,215,${0.05 + rnd(i) * 0.16})` : `rgba(30,16,8,${0.06 + rnd(i) * 0.2})`;
    g.beginPath();
    g.ellipse(rnd(i * 3) * 512, rnd(i * 7) * 512, 1 + rnd(i * 11) * (v > 0.97 ? 12 : 4), 1 + rnd(i * 13) * (v > 0.97 ? 8 : 3), v * 6, 0, 7);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.45, 0.45);
  return t;
})();

// copa hecha de hojas, ya fundida en una malla: sirve para ver muchísimos árboles a la vez
const copaGeo = (() => {
  const piezas: THREE.BufferGeometry[] = [];
  const o = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color();
  const pinta = (g: THREE.BufferGeometry) => {
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    piezas.push(g.index ? g.toNonIndexed() : g);
  };
  for (let i = 0; i < 420; i++) {
    const y = 1 - (i / 420) * 1.35;
    const s = Math.sqrt(Math.max(0, 1 - y * y));
    const d = new THREE.Vector3(Math.cos(i * 2.4) * s, y, Math.sin(i * 2.4) * s);
    o.position.set(d.x * 2.5, 4 + d.y * 1.7, d.z * 2.5).multiplyScalar(1).add(new THREE.Vector3((rnd(i) - 0.5) * 0.5, (rnd(i * 3) - 0.5) * 0.5, (rnd(i * 5) - 0.5) * 0.5));
    o.quaternion.setFromUnitVectors(up, d.clone().add(new THREE.Vector3(0, -0.7, 0)).normalize());
    o.scale.setScalar(0.56 + rnd(i * 7) * 0.28);
    o.updateMatrix();
    c.setHSL(0.27 + rnd(i * 9) * 0.05, 0.48, 0.13 + rnd(i * 11) * 0.1 + d.y * 0.045);
    pinta(hojaLejos.clone().applyMatrix4(o.matrix));
  }
  c.set('#12210c');
  pinta(new THREE.IcosahedronGeometry(1, 2).scale(2.35, 1.5, 2.35).translate(0, 4, 0));
  c.set('#5a4632');
  pinta(new THREE.CylinderGeometry(0.18, 0.3, 3.4, 7).translate(0, 1.5, 0));
  for (let i = 0; i < 34; i++) {
    const a = Math.floor(i / 3) * 2.4;
    const y = -0.25 + rnd(Math.floor(i / 3) * 7) * 0.75;
    const s = Math.sqrt(1 - y * y);
    c.setHSL(0.985, 0.78, 0.36 + rnd(i) * 0.08);
    pinta(new THREE.IcosahedronGeometry(0.2, 1).translate(Math.cos(a) * s * 2.75 + (i % 3) * 0.24, 4 + y * 1.8 - (i % 2) * 0.22, Math.sin(a) * s * 2.75));
  }
  return mergeGeometries(piezas)!;
})();
const copaMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#93a586', envMapIntensity: 0.2, fog: false, roughness: 0.9, side: THREE.DoubleSide });
const ArbolitosLejos: React.FC<{ puntos: number[][] }> = ({ puntos }) => {
  const m = useMemo(() => {
    const q = new THREE.InstancedMesh(copaGeo, copaMat, puntos.length);
    q.frustumCulled = false;
    q.castShadow = q.receiveShadow = true;
    return q;
  }, [puntos.length]);
  const o = new THREE.Object3D();
  puntos.forEach(([x, y, z, e], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, i * 2.4, 0);
    o.scale.setScalar(Math.max(0.0001, e));
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
  return <primitive object={m} />;
};
const HORIZONTE = (() => {
  const r: number[][] = [];
  for (let f = 0; f < 30; f++)
    for (let c = -17; c <= 17; c++) {
      const z = 2 - f * 6.6;
      if ((c + 21) % 8 === 0 || Math.abs(c) > 6 + f * 0.7) continue; // brechas entre las huertas; lo que no se ve, no se dibuja
      r.push([c * 6.2 + (rnd(c * 3 + f) - 0.5) * 0.7, 0, z + (rnd(c + f * 5) - 0.5) * 0.7, 0.92 + rnd(c * 7 + f * 3) * 0.22]);
    }
  return r;
})();

// el suelo por dentro: capa oscura con materia orgánica, tierra honda, raíces y agua que se filtra
const RAICES = Array.from({ length: 13 }, (_, i) => {
  const l = i % 2 ? 1 : -1;
  const lejos = 0.15 + (i / 13) * 1.7;
  const hondo = 1.95 - (i / 13) * 1.05 + rnd(i) * 0.25;
  const c = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, (_, j) => {
    const u = j / 5;
    return new THREE.Vector3(l * (0.08 + lejos * u ** 0.8) + Math.sin(u * 9 + i) * 0.06, 0.05 - hondo * u ** 1.25, 1.02 + Math.sin(u * 5 + i * 2) * 0.03);
  }));
  const g = new THREE.TubeGeometry(c, 50, 1, 8);
  const p = g.attributes.position;
  for (let a = 0; a <= 50; a++) {
    const q = c.getPointAt(a / 50);
    const e = 0.085 * (1 - a / 50) ** 0.8 + 0.008;
    for (let b = 0; b <= 8; b++) {
      const k = a * 9 + b;
      p.setXYZ(k, q.x + (p.getX(k) - q.x) * e, q.y + (p.getY(k) - q.y) * e, q.z + (p.getZ(k) - q.z) * e);
    }
  }
  g.computeVertexNormals();
  return g;
});
const CAPAS: [string, number, number][] = [['#4a3222', 0, 0.62], ['#94663f', 0.62, 1.55], ['#c08c58', 1.55, 2.5]];
const Suelo: React.FC<{ t: number; va: number }> = ({ t, va }) => (
  <group position={[0, 2.6, 0]}>
    {CAPAS.map(([color, a, b], i) => (
      <mesh key={i} position={[0, -(a + b) / 2, 0]} receiveShadow>
        <boxGeometry args={[4.6, b - a, 2]} />
        <meshStandardMaterial color={color} map={tierraCorte2} bumpMap={tierraCorte2} bumpScale={3} roughness={1} />
      </mesh>
    ))}
    <Pasto n={2600} radio={1.05} alto={0.13} centro={[-1.2, 0, 0]} hueco={0} />
    <Pasto n={2600} radio={1.05} alto={0.13} centro={[1.2, 0, 0]} hueco={0} />
    <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[4.6, 2]} />
      <meshStandardMaterial color="#4c6a2a" roughness={1} />
    </mesh>
    <Arbol tupido position={[0, 0, 0.35]} escala={0.42} racimos={14} />
    {RAICES.map((g, i) => (
      <mesh key={i} geometry={g} castShadow>
        <meshStandardMaterial color={i % 3 ? '#cfae84' : '#b8946a'} roughness={0.9} />
      </mesh>
    ))}
    {/* hojas secas que se vuelven tierra */}
    {Array.from({ length: 26 }, (_, i) => (
      <mesh key={i} geometry={hojaGeo} position={[-2.1 + rnd(i * 3) * 4.2, -0.06 - rnd(i * 7) * 0.45, 1.012]} rotation={[0, 0, rnd(i * 5) * 6]} scale={0.1 + rnd(i) * 0.06}>
        <meshStandardMaterial color={['#8a5a26', '#6e421c', '#a3712f'][i % 3]} roughness={1} side={THREE.DoubleSide} />
      </mesh>
    ))}
    {/* el agua se va hacia abajo, no se queda encharcada */}
    {Array.from({ length: 46 }, (_, i) => {
      const l = (t * 0.22 + rnd(i * 3)) % 1;
      return (
        <mesh key={i} position={[-2.1 + rnd(i * 11) * 4.2 + Math.sin(l * 9 + i) * 0.04, 0.05 - l * 2.45, 1.06]} scale={[1, 1.55, 1]}>
          <sphereGeometry args={[0.034 * k01(va * 4) * Math.min(1, (1 - l) * 6), 12, 10]} />
          <meshPhysicalMaterial color="#4db8f0" emissive="#1c7fc0" emissiveIntensity={0.6} roughness={0.08} clearcoat={1} />
        </mesh>
      );
    })}
  </group>
);
const tierraCorte2 = (() => {
  if (!tierraCorte) return null;
  const t = tierraCorte.clone();
  t.repeat.set(2, 0.5);
  t.needsUpdate = true;
  return t;
})();

// el mensaje de WhatsApp con el que un comprador se presenta (datos de ejemplo, inventados)
const PASOS = ['Hola, me interesa el rambután 🌱', 'Me llamo Juan Pérez', 'Mi negocio: Frutería La Central', 'Ciudad: Monterrey, N. L.'];
const Telefono: React.FC<{ va: number; t: number }> = ({ va, t }) => {
  const n = Math.min(PASOS.length, Math.floor(k01((va - 0.06) / 0.72) * PASOS.length + 0.35));
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 1440;
    const g = c.getContext('2d')!;
    g.fillStyle = '#e9e0d3';
    g.fillRect(0, 0, 720, 1440);
    g.fillStyle = '#0b6b57';
    g.fillRect(0, 0, 720, 210);
    g.fillStyle = '#d8313f';
    g.beginPath();
    g.arc(105, 130, 48, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '700 52px Arial';
    g.fillText('Ixchel Frutas', 178, 126);
    g.font = '400 32px Arial';
    g.fillText('en línea', 180, 172);
    let y = 270;
    PASOS.slice(0, n).forEach((m) => {
      g.font = '400 43px Arial';
      const lineas = m.length > 27 ? [m.slice(0, m.lastIndexOf(' ', 26)), m.slice(m.lastIndexOf(' ', 26) + 1)] : [m];
      const w = Math.max(...lineas.map((l) => g.measureText(l).width)) + 64;
      const h = 60 + lineas.length * 54;
      g.fillStyle = 'rgba(0,0,0,0.13)';
      g.beginPath();
      g.roundRect(690 - w, y + 5, w, h, 26);
      g.fill();
      g.fillStyle = '#d5f7c4';
      g.beginPath();
      g.roundRect(690 - w, y, w, h, 26);
      g.fill();
      g.fillStyle = '#17221a';
      lineas.forEach((l, j) => g.fillText(l, 690 - w + 32, y + 62 + j * 54));
      y += h + 28;
    });
    const x = new THREE.CanvasTexture(c);
    x.colorSpace = THREE.SRGBColorSpace;
    x.anisotropy = 8;
    return x;
  }, [n]);
  return (
    <group position={[0, ALTO + 0.63, 0.1]} rotation={[-0.12, Math.sin(t * 0.8) * 0.07, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.66, 1.26, 0.05]} />
        <meshStandardMaterial color="#17191c" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.027]}>
        <planeGeometry args={[0.61, 1.21]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};
const palomita = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#24a148';
  g.beginPath();
  g.arc(64, 64, 58, 0, 7);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 15;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(34, 66);
  g.lineTo(56, 88);
  g.lineTo(95, 43);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

// ---------- la hoja compuesta con su regla ----------
const lienzo = (w: number, h: number, pinta: (g: CanvasRenderingContext2D) => void) => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  pinta(c.getContext('2d')!);
  const x = new THREE.CanvasTexture(c);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 8;
  return x;
};
const regla30 = lienzo(1536, 176, (g) => {
  g.fillStyle = '#e8c98c';
  g.fillRect(0, 0, 1536, 176);
  g.fillStyle = '#2a1a10';
  g.font = 'bold 74px Arial';
  g.textAlign = 'center';
  for (let i = 0; i <= 30; i++) {
    const x = 68 + (i * 1400) / 30;
    g.fillRect(x - 2.5, 0, 5, i % 10 === 0 ? 78 : i % 5 === 0 ? 58 : 34);
    if (i % 10 === 0) g.fillText(i === 30 ? '30' : String(i), x, 154);
  }
});
const tallitoMat = new THREE.MeshStandardMaterial({ color: '#6f8a3a', roughness: 0.7 });
const HojaMedida: React.FC<{ t: number; va: number }> = ({ t, va }) => {
  const sale = suave(k01(va / 0.25));
  const largo = 1.15; // = 30 cm de la regla
  return (
    <group position={[0, 2.12, 0]}>
      <group rotation={[Math.sin(t * 0.8) * 0.05, Math.sin(t * 0.6) * 0.06, 0]}>
        <mesh position={[-0.13, 0.12, 0]} rotation={[0, 0, Math.PI / 2]} material={tallitoMat} castShadow>
          <cylinderGeometry args={[0.009, 0.014, 0.9, 10]} />
        </mesh>
        {[0, 1, 2, 3].flatMap((par) =>
          [1, -1].map((lado) => (
            <mesh key={`${par}${lado}`} geometry={hojaGeo} material={hojaMat} castShadow
              position={[-0.42 + par * 0.235, 0.12, 0.004 * par]}
              rotation={[0, lado * 0.12, par === 3 ? -Math.PI / 2 + lado * 0.42 : lado > 0 ? -0.72 : -Math.PI + 0.72]} scale={(0.27 + (par === 1 || par === 2 ? 0.03 : 0)) * (0.35 + 0.65 * sale)} />
          )),
        )}
      </group>
      <mesh position={[0, -0.3, 0.06]} castShadow>
        <boxGeometry args={[largo * 1.097, 0.145, 0.018]} />
        <meshStandardMaterial map={regla30} roughness={0.6} />
      </mesh>
      {[-1, 1].map((q) => (
        <mesh key={q} position={[(q * largo) / 2, 0.0, 0.02]}>
          <boxGeometry args={[0.006, 0.62 * suave(k01((va - 0.2) / 0.2)), 0.004]} />
          <meshBasicMaterial color="#ffd84d" fog={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};
// ---------- la ficha del manganeso ----------
const fichaMn = lienzo(512, 512, (g) => {
  const d = g.createLinearGradient(0, 0, 512, 512);
  d.addColorStop(0, '#8a3fb0');
  d.addColorStop(1, '#4b1c74');
  g.fillStyle = d;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#ffd84d';
  g.lineWidth = 16;
  g.strokeRect(16, 16, 480, 480);
  g.fillStyle = '#ffffff';
  g.font = 'bold 72px Arial';
  g.fillText('25', 48, 104);
  g.textAlign = 'center';
  g.font = 'bold 230px Arial';
  g.fillText('Mn', 256, 334);
  g.font = 'bold 62px Arial';
  g.fillStyle = '#ffd84d';
  g.fillText('MANGANESO', 256, 440);
});
const FichaMn: React.FC<{ t: number; va: number }> = ({ t, va }) => {
  const s = suave(k01((va - 0.04) / 0.16));
  return (
    <group position={[0, ALTO + 0.98 + Math.sin(t * 1.6) * 0.02, -0.25]} rotation={[0, (1 - s) * 5 + Math.sin(t * 0.9) * 0.22, 0]} scale={0.001 + s}>
      <mesh castShadow>
        <boxGeometry args={[0.7, 0.7, 0.07]} />
        <meshStandardMaterial map={fichaMn} emissive="#ffffff" emissiveMap={fichaMn} emissiveIntensity={0.35} roughness={0.35} metalness={0.2} />
      </mesh>
    </group>
  );
};
// ---------- un metro cuadrado que se llena con la lluvia de un año ----------
const Aljibe: React.FC<{ t: number; va: number }> = ({ t, va }) => {
  const h = 0.05 + 2.75 * suave(k01((va - 0.05) / 0.6));
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.03, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.16, 0.06, 1.16]} />
        <meshStandardMaterial color="#7a5533" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.06 + h / 2, 0]}>
        <boxGeometry args={[0.98, h, 0.98]} />
        <meshStandardMaterial color="#3f9fd8" transparent opacity={0.72} roughness={0.08} envMapIntensity={0.9} />
      </mesh>
      <mesh position={[0, 0.062 + h + Math.sin(t * 6) * 0.004, 0]}>
        <boxGeometry args={[0.98, 0.012, 0.98]} />
        <meshStandardMaterial color="#c9ecff" roughness={0.1} />
      </mesh>
      {[[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([a, b], i) => (
        <mesh key={i} position={[a, 1.66, b]} castShadow>
          <boxGeometry args={[0.035, 3.2, 0.035]} />
          <meshStandardMaterial color="#e8eef2" roughness={0.3} metalness={0.5} />
        </mesh>
      ))}
      {[1, 2, 3].map((m) => (
        <group key={m} position={[0, 0.06 + m, 0]}>
          <mesh position={[0, 0, 0.51]}>
            <boxGeometry args={[1.04, 0.022, 0.012]} />
            <meshBasicMaterial color="#ffd84d" fog={false} toneMapped={false} />
          </mesh>
          <Letrero texto={`${m},000 L`} p={[0.98, 0, 0.55]} e={0.42} fondo="#14507a" />
        </group>
      ))}
      <Letrero texto="1 M × 1 M" p={[0, -0.02, 0.85]} e={0.42} fondo="#3a2a20" />
    </group>
  );
};

export const HuertaReal: React.FC<{ t: number; li: number; t0: number; t1: number }> = ({ t, li, t0, t1 }) => {
  const x = k01((t - t0) / Math.max(0.5, t1 - t0));
  const u = t - t0;
  if (li === 49) return <GloboExporta t={t} va={x} />;
  if (li === 50 || li === 51) return <GloboFranja t={t} va={x} aqui={li === 51} />;
  if (li === 52 || li === 53)
    return (
      <group>
        <SueloReal radio={220} rep={60} color="#b9b48c" />
        <Altura t={t} va={x} aqui={li === 53} />
        <Nubes t={t} n={6} altura={34} dist={120} ancho={220} opacidad={0.7} tam={1} />
      </group>
    );
  if (li === 56)
    return (
      <group>
        <SueloReal radio={320} rep={90} color="#a9b27c" />
        <Sierra />
        <ArbolitosLejos puntos={HORIZONTE} />
        <Nubes t={t} n={6} altura={40} dist={120} ancho={220} opacidad={0.7} tam={1} />
      </group>
    );
  if (li === 20 || li === 36 || li === 64) return <Globo t={t} va={x} tailandia={li !== 20} malasia={li === 64} />;
  const primos = li === 33 || (li >= 44 && li <= 46);
  const filas = li === 21 || li === 26 || li === 32 || li === 35;
  const crece = suave(k01((x - 0.06) / 0.8));
  return (
    <group>
      {li === 48 ? (
        <>
          <SueloReal radio={220} rep={60} color="#c9b08a" />
          <Pasto n={13000} radio={17} alto={0.26} centro={[0, 0, 0]} hueco={0} />
          <Lejanos puntos={MAPLES} fruta={false} otono />
          <Nubes t={t} n={6} altura={34} dist={120} ancho={220} opacidad={0.7} tam={1} />
        </>
      ) : (
        <Campo t={t} filas={filas} racimos={li === 32 ? 40 : li === 58 || li === 59 ? 0 : 18} />
      )}
      {li === 22 && (
        <>
          <Mesa />
          <FrutaAbierta abre={suave(k01((u - 0.3) / 1.1))} semilla={0} />
          <Entera p={[-0.62, 0, -0.18]} e={0.2} s={4} />
          <Entera p={[-0.36, 0, -0.5]} e={0.19} s={7} />
        </>
      )}
      {li === 23 && (
        <>
          <Mesa />
          <FrutaAbierta abre={1} semilla={suave(k01((u - 0.2) / 1.2))} />
          <Entera p={[-0.75, 0, -0.35]} e={0.19} s={9} />
        </>
      )}
      {li === 24 && (
        <>
          <Mesa />
          {([['#5f8f2e', -0.57], ['#c9b437', -0.19], ['#e0762c', 0.19], [undefined, 0.57]] as [string | undefined, number][]).map(([c, px], i) => (
            <group key={i} scale={1}>
              {x > i * 0.13 && <Entera p={[px, 0.16 * (1 - suave(k01((x - i * 0.13) / 0.08))), 0.05]} e={0.165} s={i + 11} color={c} pelos={520} />}
            </group>
          ))}
        </>
      )}
      {li === 25 && (
        <>
          <Mesa hojas={false} />
          <Entera p={[-0.2, 0, 0]} e={0.14} s={5} pelos={560} />
          <mesh position={[0.24, ALTO + 0.175, 0]} scale={[0.135, 0.178, 0.135]} castShadow receiveShadow>
            <sphereGeometry args={[1, 48, 36]} />
            <meshStandardMaterial color="#e9cba6" roughness={0.6} />
          </mesh>
          <mesh position={[0, ALTO + 0.012, 0.32]} rotation={[0, 0.03, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.02, 0.1]} />
            <meshStandardMaterial map={reglaTex} roughness={0.6} />
          </mesh>
        </>
      )}
      {li === 26 && (
        <>
          <group position={[0, 0, -30 + 21 * (1 - (1 - k01(u / 5.5)) ** 2)]} rotation={[0, -Math.PI / 2, 0]}>
            <CamionReal cajas={0} giroRuedas={-40 * (1 - (1 - k01(u / 5.5)) ** 2)} luces={false} />
          </group>
          <Polvareda centro={[0, 0, -36 + 21 * (1 - (1 - k01(u / 5.5)) ** 2)]} fuerza={0.7 * (1 - k01((u - 4) / 2))} t={t} n={26} abre={2.6} />
          <Montana p={[-2.7, 0, 0.6]} r={1.15} n={260} />
        </>
      )}
      {li === 27 && (
        <>
          <Arbol tupido position={[-4.6, 0, -16]} escala={2.3} racimos={26} frente />
          <Edificio p={[5.6, 0, -18]} />
        </>
      )}
      {li === 28 && (
        <>
          <Arbol tupido position={[0, 0, -4]} escala={0.07 + 0.95 * crece} racimos={crece > 0.86 ? 18 : 0} frente />
          {[[-2.6, -1], [2.7, -2.4], [-3.4, -5], [3.6, -6.5]].map(([a, b], i) => (
            <Modelo key={i} tipo={['helechoA', 'arbustoA', 'helechoC', 'arbustoB'][i]} position={[a, 0, b]} escala={1.3} giro={i} />
          ))}
        </>
      )}
      {li === 29 && (
        <>
          <Mesa />
          {([['#e2b322', -0.5], [undefined, 0], ['#e87a24', 0.5]] as [string | undefined, number][]).map(([c, px], i) => (
            <group key={i}>
              <Entera p={[px, 0, 0.1]} e={0.19} s={i + 21} color={c} pelos={560} />
              <Entera p={[px - 0.17, 0, -0.3]} e={0.165} s={i + 31} color={c} />
              <Entera p={[px + 0.17, 0, -0.32]} e={0.165} s={i + 41} color={c} />
            </group>
          ))}
        </>
      )}
      {(li === 30 || li === 39) && (
        <group position={[0, 2, 0]} rotation={[0, 0, Math.sin(t * 1.1) * 0.03]}>
          <mesh position={[0, 0.85, 0]} material={troncoMat}>
            <cylinderGeometry args={[0.025, 0.035, 0.75, 10]} />
          </mesh>
          {[-1, 1].map((l) => (
            <mesh key={l} geometry={hojaGeo} material={hojaMat} position={[l * 0.05, 0.75, 0]} rotation={[0.5, l * 0.5, l * -1.25]} scale={0.75} castShadow />
          ))}
          <Rambutan semilla={8} escala={0.45} pelos={760} color={li === 39 ? madurez((x - 0.12) / 0.6) : undefined} rotation={[0.1, t * 0.35, 0]} />
        </group>
      )}
      {li === 31 && <Montana p={[0, 0, 0]} n={620} r={2.1} />}
      {primos && (
        <>
          <Mesa />
          <Entera p={[-0.75, 0, 0.05]} e={0.16} s={3} />
          <Bola geo={lichiGeo} color="#b8384a" p={[-0.27, 0, -0.08]} e={0.135} />
          <Pelada color="#b8384a" p={[-0.2, 0, 0.22]} e={0.125} />
          <Bola geo={lisaGeo} color="#b58a54" p={[0.25, 0, -0.08]} e={0.11} />
          <Pelada color="#b58a54" p={[0.3, 0, 0.2]} e={0.1} />
          <Bola geo={lisaGeo} color="#6f9a3a" p={[0.68, 0, -0.06]} e={0.105} />
          <Bola geo={lisaGeo} color="#7ba443" p={[0.86, 0, 0.1]} e={0.1} />
          <Pelada color="#6f9a3a" p={[0.68, 0, 0.24]} e={0.095} />
        </>
      )}
      {li === 37 && (
        <>
          <Mesa />
          <Abierta p={[-0.4, 0, 0.14]} e={0.16} s={12} />
          <Abierta p={[0.42, 0, 0.18]} e={0.15} s={13} />
          <FrutaAbierta abre={1} semilla={0} p={[0, 0, -0.16]} sinTapa />
          <Entera p={[-0.62, 0, -0.32]} e={0.18} s={14} />
          <Entera p={[0.64, 0, -0.3]} e={0.18} s={15} />
        </>
      )}
      {li === 38 && (
        <>
          <Mesa />
          <Entera p={[0, 0, 0.12]} e={0.21} s={6} color={VERDE} pelos={560} />
          <Entera p={[-0.36, 0, -0.16]} e={0.18} s={16} color={VERDE} />
          <Entera p={[0.38, 0, -0.14]} e={0.18} s={17} color="#7d9c35" />
        </>
      )}
      {li === 40 && (
        <>
          <Mesa />
          {[[0, 0.1, 0.12, 0.5], [-0.34, -0.02, 0.095, 1.5], [0.36, -0.04, 0.1, -0.6]].map(([a, b, e, g], i) => (
            <mesh key={i} position={[a, ALTO + e * 0.52, b]} rotation={[0.1, g, 0]} scale={[e * 1.35, e * 0.56, e * 0.82]} castShadow receiveShadow>
              <sphereGeometry args={[1, 48, 32]} />
              <meshStandardMaterial color="#b0835a" roughness={0.75} bumpMap={tablas} bumpScale={2.5} />
            </mesh>
          ))}
          <Entera p={[-0.72, 0, -0.34]} e={0.18} s={18} />
        </>
      )}
      {li === 54 && <Suelo t={t} va={x} />}
      {li === 55 && (
        <>
          <Mesa hojas={false} />
          {Array.from({ length: 10 }, (_, i) => {
            const [a, b] = [-0.68 + (i % 5) * 0.34, i < 5 ? -0.3 : 0.24];
            const buena = i < 8;
            return (
              <group key={i}>
                <Entera p={[a, 0, b]} e={0.145} s={i + 50} color={buena ? undefined : '#8a7a4a'} pelos={420} />
                {buena && palomita && (
                  <sprite position={[a + 0.09, ALTO + 0.4, b + 0.1]} scale={0.15 * suave(k01((x - 0.12 - i * 0.055) * 14))} renderOrder={4}>
                    <spriteMaterial map={palomita} depthTest={false} fog={false} toneMapped={false} />
                  </sprite>
                )}
              </group>
            );
          })}
        </>
      )}
      {li === 60 && <HojaMedida t={t} va={x} />}
      {li === 61 && (
        <>
          <Mesa />
          <FrutaAbierta abre={1} semilla={0} />
          <Entera p={[-0.62, 0, 0.05]} e={0.19} s={4} />
          <Entera p={[0.62, 0, 0.0]} e={0.19} s={7} />
          <FichaMn t={t} va={x} />
        </>
      )}
      {li === 62 && <Arbol tupido position={[0, 0, -4]} escala={0.95} racimos={30} frente />}
      {li === 63 && <Aljibe t={t} va={x} />}
      {(li === 62 || li === 63) && <Lluvia t={t} fuerza={1} radio={9} alto={11} n={3200} centro={new THREE.Vector3(0, 0, -6)} />}
      {li === 58 && <Experimento t={t} va={x} />}
      {li === 59 && (
        <group position={[-4.95, 0, -2.9]}>
          <Floracion t={t} florecer={1} />
        </group>
      )}
      {li === 57 && (
        <>
          <Mesa />
          <Telefono va={x} t={t} />
          <Entera p={[-0.6, 0, 0.12]} e={0.18} s={61} />
          <Entera p={[0.62, 0, 0.05]} e={0.18} s={62} />
          <Entera p={[0.5, 0, 0.45]} e={0.16} s={63} />
        </>
      )}
      {li === 41 && <Arbol tupido position={[0, 0, -4]} escala={1.05} racimos={30} frente />}
      {li === 42 && (
        <>
          <Arbol tupido position={[-2.9, 0, -6]} escala={0.8} racimos={0} />
          <Arbol tupido position={[2.9, 0, -6]} escala={0.8} racimos={26} frente />
        </>
      )}
      {li === 43 && (
        <>
          <Mesa />
          <group position={[0.05, ALTO, 0]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <cylinderGeometry args={[0.165, 0.165, 0.36, 48]} />
              <meshPhysicalMaterial color="#b8482a" roughness={0.12} clearcoat={1} emissive="#7a2a10" emissiveIntensity={0.35} />
            </mesh>
            <mesh position={[0, 0.215, 0]}>
              <cylinderGeometry args={[0.18, 0.18, 0.43, 48, 1, true]} />
              <meshPhysicalMaterial color="#ffffff" roughness={0.04} transparent opacity={0.2} clearcoat={1} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.46, 0]} castShadow>
              <cylinderGeometry args={[0.185, 0.185, 0.07, 48]} />
              <meshStandardMaterial color="#d9a441" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
          {/* clavos de olor */}
          {Array.from({ length: 14 }, (_, i) => (
            <group key={i} position={[0.38 + rnd(i) * 0.26, ALTO + 0.014, 0.12 + rnd(i * 3) * 0.24]} rotation={[0, rnd(i * 7) * 6, Math.PI / 2]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.009, 0.006, 0.075, 8]} />
                <meshStandardMaterial color="#4a2614" roughness={0.9} />
              </mesh>
              <mesh position={[0, 0.043, 0]} castShadow>
                <sphereGeometry args={[0.015, 10, 8]} />
                <meshStandardMaterial color="#5e321a" roughness={0.9} />
              </mesh>
            </group>
          ))}
          <Entera p={[-0.42, 0, 0.1]} e={0.17} s={19} />
          <Abierta p={[-0.2, 0, 0.36]} e={0.13} s={12} />
        </>
      )}
      {li === 47 && (
        <>
          <Mesa />
          <mesh position={[0.18, ALTO + 0.1, -0.05]} castShadow receiveShadow>
            <cylinderGeometry args={[0.36, 0.22, 0.2, 48, 1, true]} />
            <meshStandardMaterial color="#8a4b2c" roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0.18, ALTO + 0.15, -0.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.33, 40]} />
            <meshStandardMaterial color="#e6eef0" roughness={0.2} />
          </mesh>
          {/* espuma */}
          {Array.from({ length: 150 }, (_, i) => {
            const d = Math.sqrt(rnd(i * 3)) * 0.3;
            const e = 0.02 + rnd(i * 5) * 0.042;
            return (
              <mesh key={i} position={[0.18 + Math.cos(i * 2.4) * d, ALTO + 0.16 + (0.3 - d) * 0.45 * rnd(i) + Math.sin(t * 1.2 + i) * 0.003, -0.05 + Math.sin(i * 2.4) * d]} scale={e * k01(x * 5 - rnd(i) * 1.2)}>
                <sphereGeometry args={[1, 14, 10]} />
                <meshPhysicalMaterial color="#ffffff" roughness={0.08} clearcoat={1} transparent opacity={0.72} iridescence={0.8} />
              </mesh>
            );
          })}
          {Array.from({ length: 13 }, (_, i) => (
            <Bola key={i} geo={lisaGeo} color={['#a3652c', '#8f5424', '#b57836'][i % 3]} p={[-0.52 + (i % 4) * 0.13 + rnd(i) * 0.03, i > 9 ? 0.1 : 0, -0.1 + Math.floor(i / 4) * 0.13]} e={0.062} rug={0.3} />
          ))}
        </>
      )}
      {li === 34 && (
        <>
          <Mesa />
          <FrutaAbierta abre={1} semilla={0} p={[-0.22, 0, -0.1]} sinTapa />
          <group position={[0.35, ALTO, 0.36]} rotation={[0, 0.35, 0]}>
            <mesh geometry={vainaGeo} castShadow receiveShadow>
              <meshStandardMaterial color="#2c160d" roughness={0.38} envMapIntensity={0.8} />
            </mesh>
            <mesh position={[0, 0.05, -0.01]} rotation={[0, Math.PI / 2, 0]} scale={[1, 0.62, 1]}>
              <torusGeometry args={[0.118, 0.012, 8, 40]} />
              <meshStandardMaterial color="#d9c193" roughness={1} />
            </mesh>
          </group>
        </>
      )}
    </group>
  );
};

const Y = ALTO;
export const TOMAS_HUERTA: Record<number, [number[], number[], number[], number[]]> = {
  20: [[0, 0.6, 14.5], [0, 0.3, 15.5], [0, 0.2, 0], [0, 0.2, 0]],
  21: [[0.6, 1.9, 12], [-0.2, 2.6, 5], [0, 2.7, -14], [0, 2.9, -20]],
  22: [[0.75, Y + 1.0, 2.2], [0.35, Y + 0.95, 1.75], [0.06, Y + 0.3, 0], [0.08, Y + 0.32, 0]],
  23: [[-0.5, Y + 0.85, 2.0], [0.3, Y + 0.75, 1.75], [0, Y + 0.4, 0], [0.02, Y + 0.42, 0]],
  24: [[-0.7, Y + 1.0, 4.0], [0.4, Y + 0.95, 3.8], [-0.1, Y + 0.2, 0], [0.05, Y + 0.2, 0]],
  25: [[-0.35, Y + 0.85, 2.35], [0.25, Y + 0.75, 2.1], [0, Y + 0.16, 0.05], [0.02, Y + 0.16, 0.05]],
  26: [[1.5, 1.6, 9], [2.0, 2.2, 7.2], [-0.4, 1.7, -8], [-0.6, 1.5, -6]],
  27: [[1.6, 1.7, 14], [0.6, 5.5, 21], [0.3, 3.4, -14], [0.5, 7.0, -16]],
  28: [[1.4, 0.8, 0.6], [2.6, 2.6, 9], [0, 0.35, -4], [0, 3.5, -4]],
  29: [[-0.7, Y + 1.15, 3.8], [0.5, Y + 1.05, 3.6], [0, Y + 0.18, -0.05], [0, Y + 0.18, -0.05]],
  30: [[0.9, 2.2, 2.6], [-0.4, 2.1, 1.9], [0, 2.1, 0], [0, 2.05, 0]],
  31: [[2.4, 1.1, 5.6], [-1.6, 1.9, 6.2], [0, 0.85, 0], [0, 1.0, 0]],
  32: [[-1.4, 0.9, 6], [-2.6, 1.2, 4.4], [-5.2, 3.6, 0.6], [-5.4, 4.6, 0.2]],
  33: [[-0.7, Y + 1.1, 3.8], [0.5, Y + 1.0, 3.6], [0.02, Y + 0.12, 0.05], [0.08, Y + 0.12, 0.05]],
  34: [[0.9, Y + 0.9, 2.4], [0.2, Y + 0.8, 2.15], [0.05, Y + 0.22, 0.05], [0.05, Y + 0.22, 0.05]],
  49: [[0, 0.6, 13.5], [0, 0.3, 11.5], [0, 0.2, 0], [0, 0.2, 0]],
  36: [[0, 0.6, 13.5], [0, 0.3, 11.5], [0, 0.2, 0], [0, 0.2, 0]],
  37: [[-0.7, Y + 1.1, 3.1], [0.5, Y + 1.0, 2.8], [0, Y + 0.22, 0], [0, Y + 0.22, 0]],
  38: [[0.7, Y + 0.8, 2.1], [-0.4, Y + 0.65, 1.9], [0, Y + 0.18, 0], [0, Y + 0.18, 0]],
  39: [[0.5, 2.3, 2.7], [-0.6, 2.1, 2.2], [0, 2.1, 0], [0, 2.05, 0]],
  40: [[-0.6, Y + 0.9, 2.4], [0.3, Y + 0.7, 2.0], [0, Y + 0.08, 0.05], [0, Y + 0.08, 0.05]],
  41: [[2.4, 1.3, 7.5], [-1.4, 2.0, 9], [0, 3.6, -4], [0, 4.0, -4]],
  42: [[-2.5, 1.6, 14], [2.2, 2.2, 13], [-0.5, 3.0, -6], [0.5, 3.1, -6]],
  43: [[-0.7, Y + 0.95, 3.0], [0.45, Y + 0.9, 2.8], [0, Y + 0.24, 0.05], [0.05, Y + 0.24, 0.05]],
  44: [[-0.6, Y + 0.6, 1.6], [-0.05, Y + 0.5, 1.45], [-0.25, Y + 0.13, 0.05], [-0.23, Y + 0.13, 0.05]],
  45: [[-0.1, Y + 0.6, 1.5], [0.5, Y + 0.5, 1.35], [0.27, Y + 0.12, 0.05], [0.28, Y + 0.12, 0.05]],
  46: [[0.4, Y + 0.6, 1.5], [0.95, Y + 0.5, 1.35], [0.74, Y + 0.12, 0.05], [0.75, Y + 0.12, 0.05]],
  47: [[-0.7, Y + 1.15, 3.0], [0.5, Y + 1.05, 2.8], [-0.05, Y + 0.12, 0], [0.05, Y + 0.14, 0]],
  48: [[1.8, 1.5, 6], [-1.6, 2.4, 3], [0, 4.6, -12], [0, 5.6, -12]],
  50: [[0, 0.6, 13.5], [0, 0.3, 11.8], [0, 0.2, 0], [0, 0.2, 0]],
  51: [[0, 0.6, 12.5], [0, 0.6, 9], [0, 0.2, 0], [0, 0.45, 0]],
  52: [[-2.4, 6.8, 21], [0.6, 5.4, 18], [-0.35, 3.9, 0], [-0.35, 3.5, 0]],
  53: [[0.6, 5.4, 18], [-1.0, 3.9, 13], [-0.35, 3.5, 0], [-0.55, 3.0, 0.8]],
  54: [[-1.2, 3.6, 10.5], [0.8, 2.6, 8.2], [0, 2.5, 0], [0, 1.9, 0.6]],
  55: [[-0.6, Y + 2.6, 5.2], [0.3, Y + 2.5, 4.7], [0, Y + 0.25, 0], [0, Y + 0.2, 0]],
  56: [[-5, 17, 32], [4, 33, 24], [0, 4, -24], [0, 1, -44]],
  57: [[-0.7, Y + 1.0, 4.1], [0.3, Y + 0.9, 3.5], [0, Y + 0.85, 0], [0, Y + 0.85, 0]],
  58: [[-0.45, 2.3, 3.7], [0.25, 2.3, 3.2], [0, 2.2, 0], [0, 2.24, 0]],
  59: [[0.75, 2.36, 1.45], [0.35, 2.4, 1.3], [0.04, 2.27, 0.5], [0.04, 2.27, 0.45]],
  60: [[-0.35, 2.2, 3.7], [0.25, 2.1, 3.25], [0, 1.9, 0], [0, 1.9, 0]],
  61: [[-0.7, Y + 1.0, 4.0], [0.35, Y + 0.95, 3.4], [0, Y + 0.72, 0], [0, Y + 0.72, 0]],
  62: [[-1.6, 1.5, 6.5], [1.2, 1.9, 5.2], [0, 2.9, -4], [0, 2.9, -4]],
  63: [[-1.4, 1.6, 7.2], [0.9, 2.3, 7.8], [0.15, 1.75, 0], [0.15, 1.95, 0]],
  64: [[0, 0.6, 13.5], [0, 0.3, 11.5], [0, 0.2, 0], [0, 0.2, 0]],
  35: [[3, 11, 22], [-2, 7.5, 12], [0, 2, -16], [0, 3, -26]],
};
