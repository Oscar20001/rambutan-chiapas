import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rnd } from './Naturaleza';
import { cetroGeo, vetas } from './DetallesMexico';
import type { Sitio } from './Lugares';

// Los buzos en el fondo de la laguna: un mundo cerrado, lejos y arriba del relieve
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const centro = (s: Sitio) => s.punto(0.5, 0.49).add(V(0, 60, 0));
const AGUA = '#1c6f80';
const tiempo = { value: 0 };

/** el agua se come el color con la distancia; `luz` pinta en el fondo la red de luz del sol */
const mojado = <M extends THREE.MeshStandardMaterial>(m: M, luz = 0.5): M => {
  m.fog = false;
  m.envMapIntensity = 0.25;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = tiempo;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 mu = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mu = instanceMatrix * mu;
      #endif
      vMundo = (modelMatrix * mu).xyz;`,
    );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMundo; uniform float uT;
        float red(vec2 p){ float c = 0.0; mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < 3; i++){ p = r * p * 1.35 + vec2(uT * 0.22, -uT * 0.17); vec2 q = p + 0.55 * sin(p.yx * 1.7 + uT * 0.9); c += pow(1.0 - abs(sin(q.x) * cos(q.y)), 7.0); } return c / 3.0; }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight *= vec3(0.62, 0.95, 1.0) * (0.72 + ${luz.toFixed(2)} * 1.9 * red(vMundo.xz * 1.9 + vMundo.y * 0.6));
        float lejos = 1.0 - exp(-pow(length(vMundo - cameraPosition) * 0.115, 1.6));
        outgoingLight = mix(outgoingLight, vec3(0.022, 0.155, 0.205), lejos);
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => `mojado-${luz}`;
  return m;
};

const Tramo: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; m: THREE.Material }> = ({ a, b, r, m }) => {
  const d = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q} material={m}>
      <capsuleGeometry args={[r, d.length(), 10, 20]} />
    </mesh>
  );
};

const useTraje = (chaleco: string, tanque: string) =>
  useMemo(() => {
    const st = (color: string, roughness: number, metalness = 0) => mojado(new THREE.MeshStandardMaterial({ color, roughness, metalness }), 0.35);
    return { neo: st('#23282e', 0.62), franja: st(chaleco, 0.55), tanque: st(tanque, 0.3, 0.25), goma: st('#101214', 0.5), vidrio: st('#a9dbe4', 0.08, 0.5), metal: st('#c9ced2', 0.25, 0.9), piel: st('#a8704f', 0.6), aleta: st(chaleco, 0.4) };
  }, [chaleco, tanque]);

const aletaGeo = (() => {
  const f = new THREE.Shape();
  f.moveTo(-0.05, 0);
  f.lineTo(-0.105, -0.42);
  f.quadraticCurveTo(0, -0.36, 0.105, -0.42);
  f.lineTo(0.05, 0);
  return new THREE.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }).translate(0, 0, -0.006).rotateX(Math.PI / 2);
})();

/** un buzo que nada hacia +z, de metro y tres cuartos */
const Buzo: React.FC<{ t: number; fase: number; chaleco: string; tanque: string; alcanza?: number }> = ({ t, fase, chaleco, tanque, alcanza = 0 }) => {
  const m = useTraje(chaleco, tanque);
  const w = t * 3.4 + fase;
  // el regulador sigue a la cabeza, y la manguera llega justo a él
  const rx = -0.35 + 0.35 * alcanza;
  const ry = 0.12 * Math.sin(t * 0.8 + fase);
  const boca = V(0, -0.062, 0.135).applyEuler(new THREE.Euler(rx, ry, 0)).add(V(0, 0.045, 0.5));
  const pierna = (l: number) => {
    const a = Math.sin(w + (l > 0 ? 0 : Math.PI)) * 0.3;
    const k = a - 0.16 - 0.24 * Math.max(0, Math.cos(w + (l > 0 ? 0 : Math.PI)));
    const cadera = V(l * 0.095, -0.01, -0.33);
    const rodilla = cadera.clone().add(V(l * 0.02, Math.sin(a) * 0.42, -Math.cos(a) * 0.42));
    const pie = rodilla.clone().add(V(0, Math.sin(-k) * 0.4, -Math.cos(k) * 0.4));
    return (
      <group key={l}>
        <Tramo a={cadera} b={rodilla} r={0.078} m={m.neo} />
        <Tramo a={rodilla} b={pie} r={0.056} m={m.neo} />
        <mesh position={pie} material={m.goma} scale={[0.95, 0.8, 1.5]}>
          <sphereGeometry args={[0.062, 20, 14]} />
        </mesh>
        <mesh geometry={aletaGeo} material={m.aleta} position={pie} rotation={[-k * 0.8 + 0.22 * Math.sin(w - 0.9 + (l > 0 ? 0 : Math.PI)), 0, 0]} />
      </group>
    );
  };
  const brazo = (l: number) => {
    const h = V(l * 0.195, 0.0, 0.24);
    const e = l > 0 ? V(0.29, -0.17 - 0.06 * alcanza, 0.4) : V(-0.31, -0.16, 0.36);
    const n = l > 0 ? V(0.13, -0.24 - 0.2 * alcanza, 0.66) : V(-0.15, -0.23, 0.6);
    return (
      <group key={`b${l}`}>
        <Tramo a={h} b={e} r={0.056} m={m.neo} />
        <Tramo a={e} b={n} r={0.045} m={m.neo} />
        <mesh position={n.clone().add(V(0, -0.015, 0.05))} rotation={[0.35, 0, 0]} material={m.franja} scale={[0.85, 0.5, 1.05]}>
          <sphereGeometry args={[0.058, 20, 14]} />
        </mesh>
        {[-0.033, -0.011, 0.011, 0.033].map((d, i) => (
          <group key={d}>
            <Tramo a={n.clone().add(V(d, -0.025, 0.085))} b={n.clone().add(V(d * 1.35, -0.05, 0.13 - 0.008 * Math.abs(i - 1.5)))} r={0.0115} m={m.franja} />
            <Tramo a={n.clone().add(V(d * 1.35, -0.05, 0.13 - 0.008 * Math.abs(i - 1.5)))} b={n.clone().add(V(d * 1.3, -0.088, 0.142))} r={0.0105} m={m.franja} />
          </group>
        ))}
        <Tramo a={n.clone().add(V(-l * 0.04, -0.02, 0.045))} b={n.clone().add(V(-l * 0.07, -0.055, 0.09))} r={0.0125} m={m.franja} />
        {l < 0 && (
          <group position={n.clone().add(V(0.01, -0.02, 0.1))} rotation={[Math.PI / 2 + 0.5, 0, 0]}>
            <mesh material={m.metal}>
              <cylinderGeometry args={[0.036, 0.024, 0.15, 20]} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <sphereGeometry args={[0.032, 16, 12]} />
              <meshBasicMaterial color="#fff6d8" fog={false} toneMapped={false} />
            </mesh>
          </group>
        )}
      </group>
    );
  };
  return (
    <group>
      <mesh material={m.neo} rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 1, 0.78]}>
        <capsuleGeometry args={[0.165, 0.44, 14, 28]} />
      </mesh>
      <mesh material={m.franja} position={[0, 0.012, 0.09]} rotation={[Math.PI / 2, 0, 0]} scale={[1.12, 1, 0.85]}>
        <capsuleGeometry args={[0.168, 0.2, 14, 28]} />
      </mesh>
      {/* cinturón, tanque y mangueras */}
      <mesh material={m.goma} position={[0, 0, -0.2]} scale={[1.1, 0.8, 1]}>
        <torusGeometry args={[0.166, 0.017, 10, 36]} />
      </mesh>
      <mesh material={m.tanque} position={[0, 0.235, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.088, 0.44, 14, 26]} />
      </mesh>
      {[-0.1, 0.14].map((z) => (
        <mesh key={z} material={m.goma} position={[0, 0.235, z]}>
          <torusGeometry args={[0.09, 0.009, 8, 30]} />
        </mesh>
      ))}
      <mesh material={m.metal} position={[0, 0.235, 0.37]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.03, 0.09, 16]} />
      </mesh>
      <mesh material={m.goma}>
        <tubeGeometry args={[new THREE.CatmullRomCurve3([V(0.02, 0.24, 0.4), V(0.17, 0.2, 0.47), V(0.2, 0.03, 0.58), boca.clone().add(V(0.08, -0.005, 0.0)), boca]), 30, 0.011, 8]} />
      </mesh>
      {/* cabeza: capucha, cara, visor y regulador */}
      <group position={[0, 0.045, 0.5]} rotation={[rx, ry, 0]}>
        <mesh material={m.neo} scale={[0.92, 1.05, 1.05]}>
          <sphereGeometry args={[0.125, 32, 24]} />
        </mesh>
        <mesh material={m.piel} position={[0, -0.022, 0.03]} scale={[0.78, 0.86, 0.98]}>
          <sphereGeometry args={[0.112, 28, 20]} />
        </mesh>
        <mesh material={m.goma} position={[0, 0.026, 0.098]} scale={[1.5, 0.95, 0.75]}>
          <sphereGeometry args={[0.057, 24, 16]} />
        </mesh>
        <mesh material={m.vidrio} position={[0, 0.027, 0.112]} scale={[1.28, 0.74, 0.72]}>
          <sphereGeometry args={[0.057, 24, 16]} />
        </mesh>
        <mesh material={m.goma} position={[0, -0.058, 0.125]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.034, 0.028, 0.05, 20]} />
        </mesh>
      </group>
      {[-1, 1].map(pierna)}
      {[-1, 1].map(brazo)}
    </group>
  );
};

const Burbujas: React.FC<{ t: number; p: THREE.Vector3; fase: number }> = ({ t, p, fase }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 54;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      // respira cada 3.2 s: las burbujas salen en racimos
      const sale = Math.floor(i / 18) * 3.2 + (i % 18) * 0.055 + fase;
      const e = (((t - sale) % 9.6) + 9.6) % 9.6;
      const r = (0.008 + rnd(i * 3) * 0.024) * (1 + e * 0.16) * Math.min(1, e * 9);
      m.makeScale(r * 1.15, r * 0.85, r * 1.15).setPosition(p.x + Math.sin(e * 5 + i) * 0.05 + (rnd(i) - 0.5) * 0.22 * Math.min(1, e), p.y + e * (0.5 + rnd(i * 7) * 0.22), p.z + Math.cos(e * 4 + i * 2) * 0.05 + (rnd(i * 5) - 0.5) * 0.2);
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [t, p, fase]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial color="#d6f6fa" roughness={0.05} metalness={0.35} transparent opacity={0.55} fog={false} />
    </instancedMesh>
  );
};

const CIELO = `varying vec3 vP; uniform float uT;
void main(){ vec3 d = normalize(vP); float h = d.y;
  vec3 c = mix(vec3(0.010,0.085,0.125), vec3(0.030,0.245,0.310), smoothstep(-0.25, 0.35, h));
  vec2 q = d.xz / max(h, 0.12) * 3.0; float o = sin(q.x*2.1+uT*1.1+sin(q.y*1.7-uT*0.8)*1.4)*sin(q.y*2.4-uT*0.9);
  c = mix(c, vec3(0.30,0.72,0.76) + 0.22*o, smoothstep(0.42, 0.95, h));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export const Buzos: React.FC<{ s: Sitio; t: number; x: number; piedra: THREE.Texture | null }> = ({ s, t, x, piedra }) => {
  tiempo.value = t;
  const p0 = useMemo(() => centro(s), [s]);
  const alto = (a: number, b: number) => 0.09 * Math.sin(a * 0.9 + 1) * Math.cos(b * 0.8) + 0.03 * Math.sin(a * 2.7 + b * 1.9) + 0.025 * Math.max(0, Math.hypot(a, b) - 2.5) ** 1.7;
  const fondo = useMemo(() => {
    const g = new THREE.PlaneGeometry(34, 34, 170, 170).rotateX(-Math.PI / 2);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) a.setY(i, alto(a.getX(i), a.getZ(i)) + 0.012 * Math.sin(a.getX(i) * 17 + Math.sin(a.getZ(i) * 4) * 2));
    g.computeVertexNormals();
    return g;
  }, []);
  const mat = useMemo(() => {
    const tx = piedra?.clone() ?? null;
    if (tx) {
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      tx.repeat.set(9, 9);
      tx.needsUpdate = true;
    }
    return {
      arena: mojado(new THREE.MeshStandardMaterial({ color: '#b9ab8c', bumpMap: tx, bumpScale: 0.8, roughness: 1 }), 0.6),
      roca: mojado(new THREE.MeshStandardMaterial({ map: piedra, bumpMap: piedra, bumpScale: 1.5, color: '#8f8a7c', roughness: 1 }), 0.5),
      copal: mojado(new THREE.MeshStandardMaterial({ color: '#efe3c4', roughness: 0.55, bumpMap: piedra, bumpScale: 0.6 }), 0.4),
      pua: mojado(new THREE.MeshStandardMaterial({ color: '#4a2f1c', roughness: 0.5 }), 0.4),
      palo: mojado(vetas(), 0.4),
      cielo: new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uT: tiempo }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: CIELO }),
    };
  }, [piedra]);
  const rocaGeo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 12);
    const a = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 2.7) + 0.09 * Math.sin(v.y * 6.3 + v.x * 4) + 0.03 * Math.sin(v.z * 15 + v.y * 9));
      a.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const rayo = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const im = g.createImageData(64, 64);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) im.data.set([190, 240, 240, 255 * Math.sin((i / 63) * Math.PI) ** 2 * (1 - j / 63) ** 0.8], (j * 64 + i) * 4);
    g.putImageData(im, 0, 0);
    return new THREE.CanvasTexture(c);
  }, []);
  const b1 = V(0.42 - 0.3 * x, 0.98 - 0.22 * x + 0.02 * Math.sin(t * 1.6), -0.55 + 0.3 * x);
  const b2 = V(-1.5 + 0.55 * x, 1.72 - 0.2 * x + 0.03 * Math.sin(t * 1.3 + 1), -3.1 + 0.4 * x);
  return (
    <group position={p0}>
      <mesh material={mat.cielo} renderOrder={-5}>
        <sphereGeometry args={[16, 48, 32]} />
      </mesh>
      <mesh geometry={fondo} material={mat.arena} />
      {([[-1.75, -1.1, 0.62], [1.9, -1.5, 0.8], [-2.7, -3.2, 1.3], [2.6, -4.3, 1.7], [0.6, -5.4, 1.2], [-1.25, 0.75, 0.2], [1.2, 0.55, 0.24], [0.95, -0.95, 0.17], [-0.95, -1.7, 0.3]] as const).map(([a, c, e], i) => (
        <mesh key={i} geometry={rocaGeo} material={mat.roca} position={[a, alto(a, c) + e * 0.18, c]} rotation={[i, i * 2.1, i * 0.7]} scale={[e, e * 0.72, e * 0.9]} />
      ))}
      {/* los trece cetros, medio hundidos en la arena */}
      {Array.from({ length: 13 }, (_, i) => {
        const a = (i - 6) * 0.112 + (rnd(i * 3) - 0.5) * 0.05;
        const c = 0.55 + (i % 2 ? 0.16 : -0.14) + (rnd(i * 5) - 0.5) * 0.1;
        return <mesh key={i} geometry={cetroGeo} material={mat.palo} position={[a, alto(a, c) + 0.022, c]} rotation={[(rnd(i * 11) - 0.5) * 0.12, (rnd(i * 7) - 0.5) * 0.9, (rnd(i * 13) - 0.5) * 0.2]} scale={1.1} />;
      })}
      {/* conos de copal y púas de maguey, junto a los cetros */}
      {Array.from({ length: 7 }, (_, i) => {
        const a = -0.62 + rnd(i * 3 + 2) * 0.3;
        const c = 0.98 + rnd(i * 5 + 1) * 0.22;
        return (
          <mesh key={`c${i}`} position={[a, alto(a, c) + 0.03, c]} rotation={[rnd(i) * 1.1, i, 1.1 * rnd(i * 7)]} material={mat.copal}>
            <coneGeometry args={[0.04, 0.085, 22, 3]} />
          </mesh>
        );
      })}
      {Array.from({ length: 16 }, (_, i) => {
        const a = 0.34 + rnd(i * 3 + 4) * 0.32;
        const c = 0.98 + rnd(i * 5 + 3) * 0.2;
        return (
          <mesh key={`p${i}`} position={[a, alto(a, c) + 0.018, c]} rotation={[Math.PI / 2, 0, rnd(i * 9) * 3]} material={mat.pua}>
            <coneGeometry args={[0.0085, 0.13, 10]} />
          </mesh>
        );
      })}
      <group position={b1} rotation={[0.42, -0.62, 0.1]}>
        <Buzo t={t} fase={0} chaleco="#e2572b" tanque="#f2c02e" alcanza={x} />
      </group>
      <group position={b2} rotation={[0.3, 0.75, -0.08]}>
        <Buzo t={t} fase={2.1} chaleco="#2f8fd0" tanque="#dfe5e8" />
      </group>
      <Burbujas t={t} p={V(b1.x - 0.36, b1.y - 0.1, b1.z + 0.5)} fase={0.4} />
      <Burbujas t={t} p={V(b2.x + 0.38, b2.y - 0.05, b2.z + 0.42)} fase={1.9} />
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={`r${i}`} position={[(i - 3) * 1.05 + Math.sin(t * 0.25 + i) * 0.2, 3.1, -3.4 - rnd(i) * 1.6]} rotation={[0, 0, -0.2 + rnd(i * 3) * 0.1]}>
          <planeGeometry args={[0.5 + rnd(i * 7) * 0.7, 7.5]} />
          <meshBasicMaterial map={rayo} transparent opacity={0.14 + 0.07 * Math.sin(t * 0.7 + i * 2)} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {Array.from({ length: 60 }, (_, i) => (
        <mesh key={`m${i}`} position={[(rnd(i) - 0.5) * 5 + 0.1 * Math.sin(t * 0.4 + i), rnd(i * 3) * 3, 2.4 - rnd(i * 5) * 5]} scale={0.003 + rnd(i * 7) * 0.004}>
          <sphereGeometry args={[1, 6, 5]} />
          <meshBasicMaterial color="#bfe6e4" transparent opacity={0.5} fog={false} />
        </mesh>
      ))}
      <pointLight position={[b1.x - 0.35, b1.y - 0.25, b1.z + 0.75]} color="#fff0c4" intensity={2.6} distance={3.2} decay={1.8} />
      <pointLight position={[b2.x + 0.5, b2.y - 0.3, b2.z + 0.6]} color="#fff0c4" intensity={1.8} distance={3} decay={1.8} />
      <pointLight position={[0.6, 3.6, 2.2]} color={AGUA} intensity={14} distance={9} decay={1.5} />
    </group>
  );
};

export const camaraBuzos = (s: Sitio, x: number, giro = 1) => {
  const c = centro(s);
  const e = x * x * (3 - 2 * x);
  return { pos: V(giro * (-0.75 + 0.55 * e), 1.5 - 0.2 * e, 4.25 - 0.8 * e).add(c), mira: V(0, 0.92 - 0.12 * e, 0).add(c) };
};
