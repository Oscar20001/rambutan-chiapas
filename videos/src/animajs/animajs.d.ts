import type * as THREE from 'three';
export type Modelo = { span: number };
export type Pose = { position: THREE.Vector3 };
export function makeSurface(): unknown;
export function makeAnimalMotion(o: { model: Modelo; activity: string; ground: unknown; seed?: number }): (q: { seconds: number }) => Pose;
export function makeAnimalView(o: { nearSpans?: number; maxDistance?: number }): { update(camera: THREE.Camera): void };
export function makeAnimalGroup(scene: THREE.Object3D, model: Modelo, n: number): { reset(v: unknown): void; place(p: Pose): void; finish(): void };
export function loadAnimalPack(base: string, pack: string): Promise<Map<string, Modelo>>;
