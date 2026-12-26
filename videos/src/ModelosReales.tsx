import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useThree } from '@react-three/fiber';
import { continueRender, delayRender, staticFile } from 'remotion';

// Árboles, helechos, arbustos y piedras escaneados de Poly Haven (CC0), aligerados con voz_local/aligera.py.
type Lib = Record<string, THREE.Object3D>;
let lib: Lib | null = null;
let corteza: THREE.Texture | null = null;
let promesa: Promise<Lib> | null = null;
const cargar = () => {
  promesa ??= new GLTFLoader().loadAsync(staticFile('modelos/naturaleza.glb')).then((g) => {
    const l: Lib = {};
    for (const o of g.scene.children) {
      o.traverse((m) => {
        if (m instanceof THREE.Mesh) {
          m.castShadow = o.name.startsWith('piedra') || o.name.startsWith('pachira'); // árboles de fondo y matas bajas sin sombra propia: ahorra medio render
          m.receiveShadow = !o.name.startsWith('arbol');
          const mat = m.material as THREE.MeshStandardMaterial;
          // fondo y matas: sombreado simple (sin reflejos), mucho más rápido sin GPU
          m.material = new THREE.MeshLambertMaterial({ map: mat.map, alphaTest: mat.alphaTest, side: mat.side, name: mat.name, emissive: '#ffffff', emissiveMap: mat.map, emissiveIntensity: 0.3 });
        }
      });
      l[o.name] = o;
    }
    return new THREE.TextureLoader().loadAsync(staticFile('modelos/corteza.jpg')).then((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(2, 3);
      t.anisotropy = 8;
      corteza = t;
      return (lib = l);
    });
  });
  return promesa;
};

// todos los modelos esperan juntos y el cuadro se vuelve a dibujar UNA vez (no una por árbol)
const esperas = new Set<number>();
let turno = false;
const soltar = (avanza: (t: number) => void) => {
  if (turno) return;
  turno = true;
  requestAnimationFrame(() => {
    avanza(performance.now());
    requestAnimationFrame(() => {
      turno = false;
      esperas.forEach((e) => continueRender(e));
      esperas.clear();
    });
  });
};
const useModelos = () => {
  const avanza = useThree((st) => st.advance);
  const [l, pon] = useState(lib);
  const [espera] = useState(() => {
    if (lib) return null;
    const e = delayRender('modelos de naturaleza');
    esperas.add(e);
    return e;
  });
  useEffect(() => {
    if (!lib) cargar().then(pon); // si falla, el render se detiene por tiempo: mejor que publicar sin árboles
  }, []);
  useEffect(() => {
    if (l && espera !== null) soltar(avanza);
  }, [l, espera, avanza]);
  return l;
};

export const Modelo: React.FC<{ tipo: string; position: [number, number, number]; giro?: number; escala?: number }> = ({ tipo, position, giro = 0, escala = 1 }) => {
  const l = useModelos();
  const o = useMemo(() => l?.[tipo]?.clone() ?? null, [l, tipo]);
  return o ? (
    <group position={position} rotation={[0, giro, 0]} scale={escala}>
      <primitive object={o} />
    </group>
  ) : null;
};

/** Tronco con la corteza real del árbol escaneado, ensanchado en la base como un árbol de verdad. */
export const Tronco: React.FC<{ alto: number; arriba: number; abajo: number }> = ({ alto, arriba, abajo }) => {
  const l = useModelos();
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(arriba, abajo, alto, 28, 24);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const y = p.getY(i) + alto / 2;
      const a = Math.atan2(z, x);
      const pie = Math.exp(-y * 3.2);
      const f = 1 + 0.05 * Math.sin(a * 5 + y * 2.2) + 0.04 * Math.sin(a * 9 - y * 3.1) + pie * (0.45 + 0.3 * Math.sin(a * 4 + 0.6));
      p.setXYZ(i, x * f + Math.sin(y * 1.3) * 0.05, p.getY(i), z * f);
    }
    g.computeVertexNormals();
    return g;
  }, [alto, arriba, abajo]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: corteza, bumpMap: corteza, bumpScale: 2, color: l ? '#d9c8b4' : '#5b4330', roughness: 0.95 }), [l]);
  return <mesh geometry={geo} material={mat} castShadow receiveShadow />;
};

/** Espera una carga cualquiera de modelos antes de dibujar el cuadro (cada carga con su propia espera). */
export const useCarga = (lista: () => boolean, trae: () => Promise<unknown>) => {
  const avanza = useThree((st) => st.advance);
  const [ok, pon] = useState(lista);
  // React puede descartar un primer dibujo sin montarlo nunca: esa espera huérfana se suelta sola cuando la carga termina
  const [espera] = useState(() => {
    if (ok) return null;
    const h = delayRender('modelos extra');
    const e = { montada: false, suelta: false, soltar: () => { if (!e.suelta) { e.suelta = true; continueRender(h); } } };
    const reloj = setInterval(() => {
      if (e.montada || e.suelta) clearInterval(reloj);
      else if (lista()) { clearInterval(reloj); setTimeout(() => { if (!e.montada) e.soltar(); }, 4000); }
    }, 300);
    return e;
  });
  useEffect(() => {
    if (espera) espera.montada = true;
    if (!ok) trae().then(() => pon(true));
    return () => espera?.soltar();
  }, []);
  useEffect(() => {
    if (!ok || espera === null) return;
    requestAnimationFrame(() => {
      avanza(performance.now());
      requestAnimationFrame(() => espera.soltar());
    });
  }, [ok, espera, avanza]);
  return ok;
};
