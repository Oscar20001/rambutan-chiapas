// ../../maxliebscher/animajs/src/catalog.js
import { Float32BufferAttribute, Uint16BufferAttribute, Vector3 } from "three";
function readScenes(gltf) {
  if (!gltf?.scenes?.length) throw new TypeError("Expected gltf.scenes");
  const entries2 = /* @__PURE__ */ new Map();
  for (const scene of gltf.scenes) {
    const { key, span, foot, head, kind, anchors = {} } = scene.userData;
    if (!key || entries2.has(key) || !Number.isFinite(span) || span <= 0 || !Number.isFinite(foot)) {
      throw new TypeError("Invalid or duplicate insect scene: " + key);
    }
    const found = /* @__PURE__ */ new Set();
    let radius = 0;
    const parts = scene.children.map((mesh) => {
      const { part, side: side2, role, row, limb: limb2, paddle, copies = 1 } = mesh.userData;
      let geo = mesh.geometry;
      const mat = mesh.material;
      if (!mesh.isMesh || !part || found.has(part) || !Number.isSafeInteger(copies) || copies < 1 || !geo?.hasAttribute("color") || !geo.hasAttribute("position") || !mat?.isMaterial || mesh.scale.distanceToSquared(unit) > 1e-12 || Math.abs(mesh.quaternion.w) < 0.999999 || side2 != null && Math.abs(side2) !== 1) {
        throw new TypeError("Invalid local insect part: " + key + "/" + part);
      }
      found.add(part);
      const colors = geo.getAttribute("color");
      if (colors.itemSize === 3 && colors.array.BYTES_PER_ELEMENT < 4) {
        const rgb = new Float32BufferAttribute(new Float32Array(colors.count * 3), 3);
        for (let i = 0; i < colors.count; i++) rgb.setXYZ(i, colors.getX(i), colors.getY(i), colors.getZ(i));
        geo = geo.clone();
        geo.setAttribute("color", rgb);
      }
      if (anchors.skin) {
        const ids = geo.getAttribute("_bones"), weights = geo.getAttribute("_blend");
        const size = anchors.skin;
        if (!ids || !weights || !Number.isInteger(size) || size < 1 || size > 256 || ids.itemSize !== 4 || weights.itemSize !== 4 || ids.count !== colors.count || weights.count !== colors.count)
          throw new TypeError("Invalid skin: " + key);
        if (geo === mesh.geometry) geo = geo.clone();
        const joints2 = new Uint16BufferAttribute(new Uint16Array(ids.count * 4), 4);
        const blend = new Float32BufferAttribute(new Float32Array(ids.count * 4), 4);
        for (let i = 0; i < ids.count; i++) {
          let sum = 0;
          for (let j = 0; j < 4; j++) {
            const id = ids.getComponent(i, j), w = weights.getComponent(i, j);
            if (!Number.isInteger(id) || id < 0 || id >= size || !(w >= 0 && w <= 1)) throw new TypeError("Invalid skin weight: " + key);
            joints2.array[4 * i + j] = id;
            blend.array[4 * i + j] = w;
            sum += w;
          }
          if (Math.abs(sum - 1) > 1e-3) throw new TypeError("Unnormalized skin: " + key);
        }
        geo.deleteAttribute("_bones").deleteAttribute("_blend");
        geo.setAttribute("skinIndex", joints2).setAttribute("skinWeight", blend);
      }
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const bound3 = geo.boundingSphere;
      radius = Math.max(radius, mesh.position.length() + bound3.center.length() + bound3.radius);
      const triangles = (geo.index?.count ?? geo.getAttribute("position").count) / 3;
      return { part, side: side2, role, row, limb: limb2, paddle, copies, pivot: mesh.position.clone(), geo, mat, triangles };
    });
    if (!found.has("body")) throw new TypeError("Missing body: " + key);
    const { fit, focus, feet, motion, joints } = scene.userData;
    if (joints) {
      const point2 = (v7) => Array.isArray(v7) && v7.length === 3 && v7.every(Number.isFinite);
      const limbs = new Set(parts.filter((p) => p.limb != null).map((p) => p.limb));
      if (joints.length !== 6 || feet?.length !== 6 || limbs.size !== 6 || joints.some((joint, i) => !limbs.has(i) || !point2(feet[i]) || !point2(joint.knee) || !point2(joint.ankle) || !(joint.radius > 0 && joint.girth > 0) || ![0, 1, 2].includes(joint.row))) {
        throw new TypeError("Invalid joint anchors: " + key);
      }
    }
    if (kind) radius = Math.max(radius, span * 0.82);
    const lod = scene.userData.lod === 1 ? 1 : 0;
    entries2.set(key, { key, span, foot, head, anchors, radius, parts, fit, focus, feet, motion, joints, kind, lod });
  }
  return entries2;
}
var unit = new Vector3(1, 1, 1);
function insectLibrary(gltf, distant = null) {
  const models = readScenes(gltf);
  if (distant) {
    const coarse = readScenes(distant);
    if (models.size !== coarse.size) throw new TypeError("LOD catalogue size mismatch");
    for (const [key, model] of models) {
      const low = coarse.get(key);
      if (!low || low.span !== model.span || low.foot !== model.foot || model.parts.length !== low.parts.length || model.anchors.skin !== low.anchors.skin || JSON.stringify(model.joints) !== JSON.stringify(low.joints) || JSON.stringify(model.feet) !== JSON.stringify(low.feet) || model.parts.some((p) => !low.parts.some((q) => q.part === p.part && p.side === q.side && p.role === q.role && p.row === q.row && p.limb === q.limb && p.paddle === q.paddle && p.copies === q.copies && p.pivot.distanceToSquared(q.pivot) < 1e-14))) {
        throw new TypeError("Incompatible LOD: " + key);
      }
      model.distant = low;
      model.radius = Math.max(model.radius, low.radius);
    }
  }
  return models;
}

// ../../maxliebscher/animajs/src/frame.js
import { Vector3 as Vector32, Matrix4, Sphere, Frustum } from "three";
var X = new Vector32(1, 0, 0);
var Z = new Vector32(0, 0, 1);
var TAU = Math.PI * 2;
var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var mod = (x, n2) => x - n2 * Math.floor(x / n2);
function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
function makeFrame() {
  return { position: new Vector32(), up: new Vector32(0, 1, 0), forward: X.clone(), across: Z.clone() };
}
function orient(out, up, forward, bank = 0, pitch = 0) {
  const y = out.up, x = out.forward, z = out.across;
  if (!(up.lengthSq() > 1e-18)) throw new RangeError("Missing surface normal");
  y.copy(up).normalize();
  x.copy(forward).projectOnPlane(y);
  if (x.lengthSq() < 1e-12) x.copy(Math.abs(y.x) < 0.8 ? X : Z).projectOnPlane(y);
  x.normalize();
  z.crossVectors(x, y).normalize();
  if (pitch) {
    x.applyAxisAngle(z, pitch);
    y.crossVectors(z, x);
  }
  if (bank) {
    y.applyAxisAngle(x, bank);
    z.crossVectors(x, y);
  }
  return out;
}
function offset(out, frame, x, y, z) {
  return out.copy(frame.position).addScaledVector(frame.forward, x).addScaledVector(frame.up, y).addScaledVector(frame.across, z);
}
function makeSurface({
  origin = new Vector32(),
  up = new Vector32(0, 1, 0),
  forward = X,
  radius = Infinity,
  height = null,
  epsilon = 15e-5
} = {}) {
  if (!(radius > 0) || !(epsilon > 0)) throw new RangeError("Invalid surface dimensions");
  const frame = orient(makeFrame(), up, forward);
  frame.position.copy(origin);
  const curved = Number.isFinite(radius);
  const center = curved ? origin.clone().addScaledVector(frame.up, -radius) : null;
  const a = new Vector32(), b = new Vector32(), c = new Vector32();
  function point2(x, z, t, out) {
    const h = height ? height(x, z, t) : 0;
    if (!curved) return offset(out, frame, x, h, z);
    return out.copy(frame.up).multiplyScalar(radius).addScaledVector(frame.forward, x).addScaledVector(frame.across, z).setLength(radius + h).add(center);
  }
  function sample2(x, z, t, out = makeFrame()) {
    point2(x, z, t, out.position);
    if (!height) {
      if (curved) out.up.subVectors(out.position, center).normalize();
      else out.up.copy(frame.up);
      return orient(out, out.up, frame.forward);
    }
    point2(x + epsilon, z, t, a).sub(point2(x - epsilon, z, t, c));
    point2(x, z + epsilon, t, b).sub(point2(x, z - epsilon, t, c));
    out.up.crossVectors(b, a).normalize();
    return orient(out, out.up, a);
  }
  return { point: point2, sample: sample2, center, radius, frame };
}
function makeInsectView({ maxDistance = 12, nearSpans = 19, closeSpans = 3.65, planet = null } = {}) {
  if (!(maxDistance > 0) || !(nearSpans >= 0) || !(closeSpans >= 0)) throw new RangeError("Invalid visibility settings");
  const eye2 = new Vector32(), delta = new Vector32(), toCenter = new Vector32();
  const sphere = new Sphere(), frustum = new Frustum(), vp = new Matrix4();
  let ready = false;
  return {
    eye: eye2,
    maxDistance,
    nearSpans,
    closeSpans,
    planet,
    update(camera) {
      camera.updateWorldMatrix(true, false);
      eye2.setFromMatrixPosition(camera.matrixWorld);
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(vp, camera.coordinateSystem, camera.reversedDepth);
      ready = true;
      return this;
    },
    visible(position, radius = 0) {
      if (!ready) throw new Error("Call view.update(camera) before culling");
      const d2 = delta.subVectors(position, eye2).lengthSq();
      if (d2 > (this.maxDistance + radius) ** 2) return false;
      if (!frustum.intersectsSphere(sphere.set(position, radius))) return false;
      const p = this.planet;
      if (!p || d2 < 1e-15 || p.radius <= radius) return true;
      toCenter.subVectors(p.center, eye2);
      const t = clamp(toCenter.dot(delta) / d2);
      return toCenter.addScaledVector(delta, -t).lengthSq() >= (p.radius - radius) ** 2;
    }
  };
}

// ../../maxliebscher/animajs/src/batching.js
import {
  Bone as Bone2,
  BufferGeometry as BufferGeometry4,
  DetachedBindMode as DetachedBindMode2,
  DynamicDrawUsage as DynamicDrawUsage2,
  Float32BufferAttribute as Float32BufferAttribute3,
  Matrix4 as Matrix47,
  Skeleton as Skeleton2,
  SkinnedMesh as SkinnedMesh2,
  Uint16BufferAttribute as Uint16BufferAttribute2
} from "three";

// ../../maxliebscher/animajs/src/group.js
import { Color as Color2, DynamicDrawUsage, Group as Group2, InstancedMesh, Matrix4 as Matrix46, Quaternion as Quaternion2, Vector3 as Vector36 } from "three";

// ../../maxliebscher/animajs/src/skin.js
import { Bone, BufferAttribute, BufferGeometry, DetachedBindMode, Group, Matrix4 as Matrix42, Skeleton, SkinnedMesh, Vector3 as Vector33 } from "three";
function sharedSkin(geo, n2, joints) {
  const out = new BufferGeometry(), vertices = geo.attributes.position.count;
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const data = new attr.array.constructor(attr.array.length * n2);
    for (let i = 0; i < n2; i++) {
      const start = i * attr.array.length;
      data.set(attr.array, start);
      if (name === "skinIndex" && i) for (let k = start; k < start + attr.array.length; k++) data[k] += i * joints;
    }
    out.setAttribute(name, new BufferAttribute(data, attr.itemSize, attr.normalized));
  }
  const count = geo.index.count, indices = new Uint16Array(count * n2);
  for (let i = 0; i < n2; i++) for (let j = 0; j < count; j++) indices[i * count + j] = geo.index.getX(j) + vertices * i;
  out.setIndex(new BufferAttribute(indices, 1));
  out.setDrawRange(0, 0);
  return out;
}
function makeSkinGroup(parent, model, capacity, batchFar = false, packNear = 1) {
  const size = model.anchors.skin, root = new Group(), parts = [];
  const inverse = new Matrix42(), identity = new Matrix42(), body = makeFrame(), scale = new Vector33();
  const stats = { visible: 0, near: 0, close: 0, far: 0, culled: 0, triangles: 0, calls: 0 };
  const placement = new Matrix42(), owned = [];
  const levels = [model, model.distant, model.close].map((lod) => {
    if (!lod) return null;
    const geo = lod.parts[0].geo;
    const limit = lod.lod === 1 ? batchFar ? 16 : 1 : packNear;
    const batch = limit > 1 && geo.index ? Math.max(1, Math.min(capacity, limit, Math.floor(240 / size), Math.floor(65534 / geo.attributes.position.count))) : 1;
    return { lod, slots: [], used: 0, batch };
  });
  root.name = model.key;
  root.visible = false;
  parent.add(root);
  function allocate(level2) {
    const { lod, slots, batch } = level2;
    const part = lod.parts[0];
    const copies = Math.min(batch, capacity - slots.length * batch);
    const skeleton = new Skeleton(Array.from({ length: size * copies }, () => new Bone()));
    const geo = copies > 1 ? sharedSkin(part.geo, copies, size) : part.geo;
    if (copies > 1) owned.push(geo);
    const mesh = new SkinnedMesh(geo, part.mat);
    mesh.bindMode = DetachedBindMode;
    mesh.bind(skeleton, identity);
    mesh.name = lod.key + "/coat/" + (lod.lod === 1 ? "far" : lod === model.close ? "close" : "near") + "/" + slots.length;
    mesh.visible = mesh.frustumCulled = mesh.matrixAutoUpdate = false;
    mesh.castShadow = slots[0]?.castShadow ?? false;
    mesh.receiveShadow = true;
    root.add(mesh);
    slots.push(mesh);
    parts.push({ ...part, geo, mesh, coarse: lod.lod === 1 });
    return mesh;
  }
  for (const level2 of levels) if (level2) allocate(level2);
  let view, open = false, disposed = false;
  function reset(next = null) {
    if (disposed) throw new Error("Disposed animal group");
    root.visible = false;
    root.updateWorldMatrix(true, false);
    if (!(root.matrixWorld.determinant() > 0)) throw new RangeError("Mirrored or singular parent");
    inverse.copy(root.matrixWorld).invert();
    view = next;
    stats.visible = stats.near = stats.close = stats.far = stats.culled = stats.triangles = stats.calls = 0;
    for (const level2 of levels) if (level2) {
      for (let i = 0; i * level2.batch < level2.used; i++) level2.slots[i].visible = false;
      level2.used = 0;
    }
    open = true;
  }
  function place(pose) {
    if (!open) throw new Error("Call reset() before place()");
    if (!pose || pose.visible === false) return null;
    if (view && !view.visible(pose.position, model.radius)) {
      stats.culled++;
      return null;
    }
    if (stats.visible >= capacity) throw new RangeError(model.key + " capacity exceeded");
    if (!Number.isFinite(pose.position.lengthSq() + pose.forward.lengthSq() + pose.up.lengthSq()) || pose.skin && pose.skin.length !== size) throw new TypeError("Invalid skinned pose");
    orient(body, pose.up, pose.forward, pose.bank, pose.pitch);
    const d2 = view ? view.eye.distanceToSquared(pose.position) : 0;
    const level2 = levels[1] && view && d2 > (view.nearSpans * model.span) ** 2 ? levels[1] : levels[2] && (!view || d2 < (view.closeSpans * model.span) ** 2) ? levels[2] : levels[0];
    const slot = Math.floor(level2.used / level2.batch), at2 = level2.used % level2.batch;
    const mesh = level2.slots[slot] ?? allocate(level2);
    const packed = mesh.skeleton.bones.length > size;
    const frame = packed ? placement : mesh.matrix;
    frame.makeBasis(body.forward, body.up, body.across).setPosition(pose.position).premultiply(inverse);
    if (pose.scale != null || pose.aspect != null) {
      const height = pose.scale ?? 1, length = height * (pose.aspect ?? 1);
      if (!(height > 0 && length > 0 && Number.isFinite(height + length))) throw new RangeError("Invalid animal scale");
      frame.scale(scale.set(length, height, height));
    }
    mesh.matrixWorldNeedsUpdate = true;
    for (let i = 0; i < size; i++) {
      const m = pose.skin ? pose.skin[i] : identity;
      if (!m?.isMatrix4 || !(m.determinant() > 0)) throw new RangeError("Invalid joint " + i);
      const joint = mesh.skeleton.bones[at2 * size + i].matrixWorld;
      if (packed) joint.multiplyMatrices(frame, m);
      else joint.copy(m);
    }
    if (packed) mesh.geometry.setDrawRange(0, (at2 + 1) * level2.lod.parts[0].triangles * 3);
    mesh.visible = true;
    level2.used++;
    stats.visible++;
    if (!at2) stats.calls++;
    if (level2 === levels[2]) stats.close++;
    stats.triangles += level2.lod.parts[0].triangles;
    if (level2.lod.lod === 1) stats.far++;
    else stats.near++;
    return pose.position;
  }
  function finish() {
    if (!open) throw new Error("Call reset() before finish()");
    open = false;
    for (const level2 of levels) if (level2) for (let i = 0; i * level2.batch < level2.used; i++) level2.slots[i].skeleton.update();
    root.visible = stats.visible > 0;
    return stats;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    open = false;
    root.removeFromParent();
    for (const { mesh } of parts) mesh.skeleton.dispose();
    for (const geo of owned) geo.dispose();
    owned.length = 0;
    root.clear();
  }
  return { model, root, parts, stats, reset, place, finish, dispose };
}

// ../../maxliebscher/animajs/src/bird-wings.js
import { BufferAttribute as BufferAttribute2, BufferGeometry as BufferGeometry2, Matrix4 as Matrix43 } from "three";
var names = ["armL", "handL", "armR", "handR"];
function join(rows4, span) {
  const count = rows4.reduce((n2, p) => n2 + p.geo.attributes.position.count, 0);
  const triangles = rows4.reduce((n2, p) => n2 + p.triangles, 0);
  const g = new BufferGeometry2();
  const rgb = ["position", "normal", "color"];
  for (const name of rgb) g.setAttribute(name, new BufferAttribute2(new Float32Array(count * 3), 3));
  const id = new BufferAttribute2(new Uint16Array(count * 4), 4);
  const weight = new BufferAttribute2(new Float32Array(count * 4), 4);
  const index = new BufferAttribute2(new Uint16Array(triangles * 3), 1);
  g.setAttribute("skinIndex", id).setAttribute("skinWeight", weight).setIndex(index);
  const pos = g.attributes.position;
  let k = 0, base = 0;
  for (let n2 = 0; n2 < 4; n2++) {
    const { geo, pivot: pivot3, triangles: triangles2 } = rows4[n2], arm = n2 & 2, wrist = rows4[arm + 1].pivot;
    for (const name of rgb) {
      const src = geo.attributes[name], dst = g.attributes[name];
      for (let j = 0; j < src.count; j++) dst.setXYZ(base + j, src.getX(j), src.getY(j), src.getZ(j));
    }
    const size = geo.attributes.position.count;
    for (let i = base; i < base + size; i++) {
      const x = pos.getX(i) + pivot3.x, y = pos.getY(i) + pivot3.y, z = pos.getZ(i) + pivot3.z;
      pos.setXYZ(i, x, y, z);
      const width = 0.074 * span + 0.32 * Math.max(0, wrist.x - x);
      const u = smooth(-width, width, Math.abs(z) - Math.abs(wrist.z));
      id.setXY(i, arm, arm + 1);
      weight.setXY(i, 1 - u, u);
    }
    for (let j = 0; j < triangles2 * 3; j++) index.array[k++] = base + (geo.index ? geo.index.getX(j) : j);
    base += size;
  }
  return { geo: g, mat: rows4[0].mesh.material, part: "wings", triangles };
}
function birdWings(parent, model, capacity, high, close2) {
  const rows4 = names.map((name) => high.rows.find((r) => r.part === name));
  if (rows4.some((r) => !r || r.mesh.material !== rows4[0].mesh.material || !r.geo.attributes.normal || !r.geo.attributes.color || r.geo.attributes.uv || r.mesh.material.map) || rows4.reduce((n2, p) => n2 + p.geo.attributes.position.count, 0) > 65534) return null;
  const fine = close2 && names.map((name) => close2.rows.find((r) => r.part === name));
  if (fine && fine.some((r, i) => r?.geo !== rows4[i].geo || r.mesh.material !== rows4[i].mesh.material)) return null;
  for (const row of rows4) row.wing = true;
  if (fine) for (const row of fine) row.wing = true;
  const bind = rows4.map(({ pivot: p }) => new Matrix43().makeTranslation(-p.x, -p.y, -p.z));
  const proxy = { skin: names.map(() => new Matrix43()) };
  let group, part;
  return {
    reset() {
      group?.reset();
    },
    place(pose) {
      const t = pose.transforms;
      if (!t?.armL || !t.handL || !t.armR || !t.handR) return false;
      if (!group) {
        part = join(rows4, model.span);
        const skin = { key: model.key + "/wing", span: model.span, anchors: { skin: 4 }, parts: [part] };
        group = makeSkinGroup(parent, skin, capacity, false, Math.max(4, Math.ceil(capacity / 2)));
        group.reset();
      }
      proxy.position = pose.position;
      proxy.up = pose.up;
      proxy.forward = pose.forward;
      proxy.bank = pose.bank;
      proxy.pitch = pose.pitch;
      proxy.scale = pose.scale;
      proxy.aspect = pose.aspect;
      for (let i = 0; i < 4; i++) proxy.skin[i].multiplyMatrices(t[names[i]], bind[i]);
      group.place(proxy);
      return true;
    },
    finish(stats) {
      if (!group) return;
      const used = group.finish();
      stats.triangles += used.triangles;
      stats.calls += used.calls;
      for (const row of group.parts) row.mesh.castShadow = rows4[0].mesh.castShadow || !!fine?.[0].mesh.castShadow;
    },
    dispose() {
      group?.dispose();
      part?.geo.dispose();
    }
  };
}

// ../../maxliebscher/animajs/src/bird-strike.js
import { BufferAttribute as BufferAttribute3, Matrix4 as Matrix44, Vector3 as Vector34 } from "three";
var { atan2, acos, hypot, sin, cos, min, max } = Math;
var n = 10;
function line(model) {
  const root = model.parts.find((p) => p.part === "neck").pivot;
  const head = new Vector34(...model.anchors.head).sub(root);
  const bend = model.anchors.tuckedHead ? -0.063 * head.length() : 0;
  const points = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    points.push(new Vector34(u * head.x + 2 * bend * sin(2 * Math.PI * u) * sin(Math.PI * u), head.y * u, 0));
  }
  return points;
}
function waderSkin(parent, model, capacity, level2) {
  const row = level2.rows.find((p) => p.part === "neck");
  if (!row) return null;
  let group, geo;
  const proxy = {};
  function setup() {
    const bind = line(model);
    geo = row.geo.clone();
    const attr = geo.attributes.position;
    const index = new BufferAttribute3(new Uint16Array(attr.count * 4), 4);
    const weight = new BufferAttribute3(new Float32Array(attr.count * 4), 4);
    const v7 = new Vector34(), link = new Vector34(), r = new Vector34();
    for (let i = 0; i < attr.count; i++) {
      v7.fromBufferAttribute(attr, i);
      let best = Infinity, at2 = 0, f = 0;
      for (let j = 0; j < n; j++) {
        link.subVectors(bind[j + 1], bind[j]);
        r.subVectors(v7, bind[j]);
        const k = clamp(r.dot(link) / link.lengthSq());
        const d = r.addScaledVector(link, -k).lengthSq();
        if (d < best) {
          best = d;
          at2 = j;
          f = k;
        }
      }
      index.setXY(i, at2, at2 + 1);
      weight.setXY(i, 1 - f, f);
    }
    geo.setAttribute("skinIndex", index).setAttribute("skinWeight", weight);
    const part = { geo, part: "neck", mat: row.mesh.material, triangles: row.triangles };
    const skin = { key: model.key + "/neck", span: model.span, anchors: { skin: n + 1 }, parts: [part] };
    group = makeSkinGroup(parent, skin, capacity, false, 8);
    group.reset();
  }
  return {
    reset() {
      group?.reset();
    },
    place(pose) {
      if (!pose.neckSkin) return false;
      if (!group) setup();
      proxy.skin = pose.neckSkin;
      proxy.position = pose.position;
      proxy.forward = pose.forward;
      proxy.up = pose.up;
      proxy.bank = pose.bank;
      proxy.pitch = pose.pitch;
      proxy.aspect = pose.aspect;
      proxy.scale = pose.scale;
      group.place(proxy);
      return true;
    },
    finish(stats) {
      if (!group) return;
      const used = group.finish();
      stats.triangles += used.triangles;
      stats.calls += used.calls;
      for (const part of group.parts) part.mesh.castShadow = row.mesh.castShadow;
    },
    dispose() {
      group?.dispose();
      geo?.dispose();
    }
  };
}

// ../../maxliebscher/animajs/src/stride-tracks.js
var catStepF = [
  [0, 0, 0, 0],
  [0.068, 0.024, -0.473, 0.424],
  [0.224, 0.055, -0.984, 0.668],
  [0.36, 0.079, -1.341, 0.574],
  [0.56, 0.088, -1.278, -0.123],
  [0.757, 0.086, -0.896, -0.74],
  [0.882, 0.071, -0.445, -0.908],
  [0.978, 0.041, -0.149, -0.87],
  [1, 0, 0, 0]
];
var catStepH = [
  [0, 0, 0, 0],
  [0.051, 0.022, -0.442, 0.172],
  [0.212, 0.062, -0.751, -0.023],
  [0.367, 0.125, -0.789, -0.433],
  [0.555, 0.14, -0.509, -0.846],
  [0.734, 0.113, -0.224, -1.175],
  [0.854, 0.076, -0.069, -1.339],
  [0.97, 0.034, 0.026, -1.33],
  [1, 0, 0, 0]
];
var dogTrotF = [
  [0, 0, 0, 0],
  [0.018, 0.026, -0.31, 0.389],
  [0.148, 0.057, -0.905, 0.468],
  [0.334, 0.098, -1.375, 0.079],
  [0.548, 0.133, -1.256, -0.626],
  [0.718, 0.135, -0.867, -0.858],
  [0.842, 0.109, -0.415, -0.879],
  [0.967, 0.055, -0.088, -0.736],
  [1, 0, 0, 0]
];
var dogTrotH = [
  [0, 0, 0, 0],
  [0.038, 0.035, -0.549, 0.552],
  [0.185, 0.076, -0.801, 0.453],
  [0.342, 0.088, -0.559, 0.066],
  [0.53, 0.08, -0.301, -0.358],
  [0.706, 0.063, -0.192, -0.507],
  [0.831, 0.041, -0.086, -0.36],
  [0.964, 0.022, 5e-3, -0.33],
  [1, 0, 0, 0]
];
var dogRunF = [
  [0, 0, 0, 0],
  [0.061, 0.084, -1.13, 0.603],
  [0.232, 0.13, -1.542, 0.328],
  [0.383, 0.159, -1.703, -0.071],
  [0.566, 0.167, -1.496, -0.487],
  [0.744, 0.175, -0.975, -0.802],
  [0.88, 0.179, -0.275, -0.966],
  [0.986, 0.113, 1e-3, -0.902],
  [1, 0, 0, 0]
];
var dogRunH = [
  [0, 0, 0, 0],
  [0.044, 0.11, -0.808, 0.724],
  [0.204, 0.186, -1.418, 0.775],
  [0.372, 0.2, -1.285, 0.273],
  [0.55, 0.192, -0.75, -0.248],
  [0.716, 0.173, -0.395, -0.492],
  [0.849, 0.126, -0.239, -0.524],
  [0.972, 0.066, -0.119, -0.448],
  [1, 0, 0, 0]
];
var catRunF = [
  [0, 0, 0, 0],
  [0.078, 0.103, -0.642, 0.769],
  [0.281, 0.17, -1.254, 0.492],
  [0.429, 0.236, -1.584, -0.022],
  [0.586, 0.287, -1.366, -0.742],
  [0.74, 0.277, -0.927, -1.085],
  [0.863, 0.226, -0.436, -1.118],
  [0.978, 0.127, -0.102, -1.076],
  [1, 0, 0, 0]
];
var catRunH = [
  [0, 0, 0, 0],
  [0.048, 0.108, -0.9, 0.891],
  [0.199, 0.179, -1.58, 0.718],
  [0.349, 0.199, -1.704, 0.22],
  [0.526, 0.192, -1.363, -0.407],
  [0.689, 0.193, -0.658, -0.87],
  [0.809, 0.173, -0.167, -1.059],
  [0.959, 0.099, -4e-3, -1.153],
  [1, 0, 0, 0]
];
var catBack = [
  [1.089, -0.128, -0.11, -0.281],
  [1.035, -0.087, -0.13, -0.303],
  [0.943, -0.057, -0.155, -0.311],
  [0.802, -0.017, -0.163, -0.311],
  [0.776, -0.029, -0.213, -0.327],
  [0.799, -0.056, -0.25, -0.329],
  [0.869, -0.091, -0.282, -0.329],
  [0.945, -0.122, -0.278, -0.297],
  [0.988, -0.163, -0.229, -0.271],
  [1.073, -0.19, -0.17, -0.273],
  [1.121, -0.2, -0.103, -0.26],
  [1.128, -0.166, -0.091, -0.272]
];
var dogBack = [
  [1.09, -0.118, -0.065, -0.165],
  [1.003, -0.096, -0.089, -0.205],
  [0.882, -0.059, -0.118, -0.205],
  [0.881, -0.05, -0.097, -0.182],
  [0.905, -0.047, -0.083, -0.183],
  [0.913, -0.031, -0.058, -0.137],
  [0.975, -0.05, -0.046, -0.126],
  [1.062, -0.101, -0.053, -0.142]
];
var step = { front: catStepF, hind: catStepH };
var trot = { front: dogTrotF, hind: dogTrotH };
var dogRun = { front: dogRunF, hind: dogRunH, back: dogBack, land: [0, 0.149, 0.734, 0.61] };
var catRun = { front: catRunF, hind: catRunH, back: catBack, land: [0, 0.151, 0.593, 0.486] };
var catTrotFore = {
  swing: [
    [0, 0, -2290],
    [55, 58, -2830],
    [154, 107, -2970],
    [267, 107, -2978],
    [381, 100, -2823],
    [489, 87, -2477],
    [593, 78, -2122],
    [696, 153, -1682],
    [789, 246, -967],
    [869, 278, -504],
    [936, 236, -428],
    [984, 140, -482],
    [1e3, 0, -226]
  ],
  joints: [
    [678, -83, 86],
    [288, -298, 57],
    [41, -561, 4],
    [-11, -669, -48],
    [-113, -654, -81],
    [-518, -630, -97],
    [-923, -596, -105],
    [-721, -545, -107],
    [77, -553, -98],
    [741, -604, -72],
    [838, -546, -32],
    [743, -352, 8],
    [923, -208, 36],
    [1243, -201, 52],
    [1315, -184, 68],
    [1070, -85, 85]
  ]
};
var catTrotHind = {
  swing: [
    [0, 0, -1829],
    [46, 59, -2207],
    [116, 81, -2254],
    [204, 86, -2119],
    [302, 84, -1928],
    [404, 68, -1375],
    [518, 32, -1183],
    [636, 13, -1205],
    [744, 25, -1019],
    [835, 59, -633],
    [908, 68, -384],
    [961, 35, -254],
    [1e3, 0, -184]
  ],
  joints: [
    [755, 861],
    [702, 849],
    [544, 702],
    [272, 521],
    [-1, 403],
    [-268, 291],
    [-537, 137],
    [-669, 46],
    [-578, 111],
    [-404, 254],
    [-255, 369],
    [19, 480],
    [510, 627],
    [948, 743],
    [1035, 778],
    [874, 803]
  ]
};
var catTrot = {
  period: 0.39,
  land: [0, 0.486, 0.406, 0.902],
  duty: [0.35, 0.355, 0.417, 0.403],
  limbs: [catTrotFore, catTrotFore, catTrotHind, catTrotHind],
  // Span, hip rise and chest rise after removing the camera drift.
  back: [
    [12, -16, 20],
    [-15, -22, 1],
    [-36, -24, -15],
    [-39, -21, -19],
    [-20, -12, -5],
    [10, 2, 23],
    [25, 14, 43],
    [8, 17, 34],
    [-28, 10, -5],
    [-53, 1, -51],
    [-43, -1, -71],
    [-5, 8, -52],
    [36, 18, -10],
    [57, 19, 27],
    [54, 10, 43],
    [36, -4, 37]
  ]
};
var catAngles = [
  [878, 1372, 1164, 60],
  [886, 1337, 1132, 34],
  [896, 1315, 1119, 39],
  [918, 1323, 1129, 45],
  [944, 1331, 1148, 45],
  [980, 1328, 1166, 46],
  [1027, 1311, 1169, 35],
  [1082, 1289, 1168, 33],
  [1140, 1280, 1174, 19],
  [1197, 1300, 1198, 17],
  [1258, 1336, 1240, 16],
  [1295, 1349, 1298, 14],
  [1250, 1275, 1321, 45],
  [1145, 1127, 1233, 67],
  [1041, 1050, 1149, 73],
  [959, 1038, 1082, 101],
  [881, 1071, 1038, 136],
  [848, 1182, 1055, 142],
  [855, 1333, 1130, 113],
  [870, 1407, 1196, 86]
];
var catHindStep = [
  [0, 0, 0],
  [0.033, 0.036, -0.207],
  [0.108, 0.089, -0.438],
  [0.218, 0.114, -0.561],
  [0.342, 0.116, -0.597],
  [0.481, 0.113, -0.527],
  [0.63, 0.108, -0.391],
  [0.771, 0.092, -0.243],
  [0.894, 0.067, -0.076],
  [0.972, 0.038, 0.019],
  [1, 0, 0]
];
function readTrack(track2, phase3, lane, loop = false) {
  const end = track2.length - 1, count = loop ? end + 1 : end;
  const p = phase3 * count, i = Math.min(count - 1, Math.floor(p)), j = (i + 1) % track2.length;
  const f = p - i;
  const a = track2[i ? i - 1 : loop ? end : 1][lane], b = track2[i][lane], c = track2[j][lane];
  const d = track2[loop ? (i + 2) % track2.length : i + 1 === end ? i : i + 2][lane];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

// ../../maxliebscher/animajs/src/insect-flight-tracks.js
var white = [
  [902],
  [783],
  [561],
  [216],
  [-232],
  [-610],
  [-832],
  [-944],
  [-928],
  [-803],
  [-564],
  [-235],
  [174],
  [523],
  [770],
  [929]
];
var bee = [
  [792],
  [904],
  [670],
  [342],
  [74],
  [-193],
  [-471],
  [-786],
  [-935],
  [-919],
  [-705],
  [-424],
  [-43],
  [248],
  [568]
];
var darter = [
  [-920, 574, -938, 709],
  [-1e3, 467, -753, 884],
  [-944, 448, -452, 1e3],
  [-798, 317, -97, 860],
  [-518, 45, 247, 466],
  [-131, -273, 567, 4],
  [308, -592, 820, -428],
  [705, -898, 968, -721],
  [940, -1e3, 1e3, -889],
  [1e3, -819, 904, -1e3],
  [920, -480, 686, -983],
  [728, -78, 374, -850],
  [458, 316, -16, -657],
  [154, 691, -448, -360],
  [-155, 988, -826, 77],
  [-493, 1e3, -1e3, 478]
];
var fly = [
  [1e3, 419],
  [858, -123],
  [642, -314],
  [405, -172],
  [53, -347],
  [-296, -336],
  [-589, -317],
  [-858, -590],
  [-1e3, -958],
  [-988, -573],
  [-914, 35],
  [-630, 558],
  [-332, 927],
  [62, 951],
  [421, 920],
  [779, 761]
];
var gnat = [
  [1e3, 935],
  [763, 391],
  [293, -402],
  [-132, -883],
  [-455, -857],
  [-677, -311],
  [-843, -304],
  [-896, -438],
  [-919, -547],
  [-934, -487],
  [-841, -378],
  [-616, 18],
  [-315, 388],
  [79, 729],
  [474, 938],
  [769, 924]
];
var sphinx = [
  [-539],
  [-475],
  [-370],
  [-351],
  [-399],
  [-370],
  [-158],
  [186],
  [499],
  [662],
  [674],
  [594],
  [439],
  [184],
  [-146],
  [-429]
];
function flightTrace(model) {
  switch (model.key) {
    case "dragonfly":
    case "damselfly":
      return darter;
    case "hawk-moth":
    case "silk-moth":
      return sphinx;
    case "bumblebee":
    case "honeybee":
    case "red-mason-bee":
    case "hornet":
    case "european-hornet":
    case "ichneumon-wasp":
      return bee;
    case "common-midge":
    case "common-mosquito":
    case "mosquito":
    case "crane-fly":
      return gnat;
    case "hoverfly":
    case "house-fly":
    case "robber-fly":
      return fly;
    default:
      return model.motion === "flutter" ? white : null;
  }
}
function wingMotion(out, trace, beat, hind, lag = 0) {
  const u = mod((beat - (hind && trace !== darter ? lag : 0)) / TAU, 1), lane = trace === darter && hind ? 2 : 0;
  const p = 1e-3 * readTrack(trace, u, lane, true);
  const speed = 1e-3 * (readTrack(trace, mod(u + 0.0625, 1), lane, true) - readTrack(trace, mod(u - 0.0625, 1), lane, true));
  if (trace === darter) return out.set(p, 17e-5 * readTrack(trace, u, lane + 1, true), 0.473 * speed);
  if (trace === sphinx) return out.set(-1.29 * p, 0.788 * p, -0.47 * speed);
  if (trace === fly || trace === gnat) {
    const area2 = 1e-3 * readTrack(trace, u, 1, true);
    return out.set(0.94 * p, 0.407 * p - 0.105 * speed, (0.665 - 0.28 * area2) * speed);
  }
  if (trace === white) return out.set(1.256 * p, -0.148 * speed, 0.302 * speed);
  return out.set(1.16 * p, 0.365 * speed, 0.528 * speed);
}
var close = [
  [0],
  [36],
  [86],
  [286],
  [366],
  [413],
  [526],
  [655],
  [710],
  [878],
  [1e3],
  [875],
  [754],
  [762],
  [537],
  [124],
  [0]
];
function blueFold(u) {
  return 0.204 + 1.188 * clamp(1e-3 * readTrack(close, clamp(u), 0));
}
var departure = [
  [-16, 0],
  [-32, 8],
  [47, 27],
  [142, 61],
  [307, 106],
  [538, 147],
  [761, 190],
  [850, 240],
  [891, 306],
  [871, 382],
  [737, 452],
  [591, 531],
  [503, 615],
  [414, 703],
  [291, 787],
  [237, 862],
  [237, 932],
  [204, 1e3]
];
function beeLift(u) {
  return 1e-3 * readTrack(departure, clamp(u), 1);
}
function beePitch(u) {
  return 1e-3 * (readTrack(departure, clamp(u), 0) + 16 - 220 * smooth(0.65, 1, u)) * smooth(0, 0.191, u);
}
var aim = [
  [198],
  [209],
  [193],
  [200],
  [205],
  [243],
  [166],
  [177],
  [187],
  [77],
  [8],
  [150],
  [93],
  [181],
  [143],
  [9]
];
function mothAim(u) {
  return (1e-3 * readTrack(aim, mod(u, 1), 0, true) - 0.151) * 0.83;
}

// ../../maxliebscher/animajs/src/legs.js
import { BufferGeometry as BufferGeometry3, Color, Float32BufferAttribute as Float32BufferAttribute2, Matrix4 as Matrix45, Quaternion, Vector3 as Vector35 } from "three";
var rows = [
  [846e-5, -431e-5, 343e-5, 85e-4, 785e-5, 225e-5],
  [248e-5, -464e-5, 385e-5, 0.0105, 96e-4, 265e-5],
  [-52e-4, -468e-5, 364e-5, 99e-4, 9e-3, 235e-5]
];
var yAxis = new Vector35(0, 1, 0);
function makeLimbTransform() {
  const rest = new Vector35(), dest = new Vector35(), delta = new Vector35();
  const rotate = new Quaternion(), stretch2 = new Matrix45();
  return function limb2(out, body, hip, toe, target) {
    rest.fromArray(toe).sub(hip);
    delta.subVectors(target, body.position);
    dest.set(delta.dot(body.forward), delta.dot(body.up), delta.dot(body.across)).sub(hip);
    const a = rest.length(), b = dest.length();
    if (Math.min(a, b) < 1e-10) return out.makeTranslation(hip.x, hip.y, hip.z);
    rest.multiplyScalar(1 / a);
    dest.multiplyScalar(1 / b);
    const { x, y, z } = rest;
    const d = b / a - 1;
    stretch2.set(
      1 + x * x * d,
      x * y * d,
      x * z * d,
      0,
      x * y * d,
      1 + y * y * d,
      y * z * d,
      0,
      x * z * d,
      y * z * d,
      1 + z * z * d,
      0,
      0,
      0,
      0,
      1
    );
    rotate.setFromUnitVectors(rest, dest);
    return out.makeRotationFromQuaternion(rotate).multiply(stretch2).setPosition(hip);
  };
}
function legGeometry(coarse, tint) {
  const rings = coarse ? [[0, 1], [0.76, 0.63]] : tint ? [[-0.045, 0.72], [0.012, 1], [0.26, 0.96], [0.77, 0.63], [0.93, 0.68], [0.98, 0.38]] : [[-0.045, 0.67], [0.01, 1], [0.14, 0.9], [0.29, 0.98], [0.7, 0.64], [0.88, 0.52], [0.94, 0.57], [0.98, 0.36]];
  const n2 = tint ? coarse ? 4 : 7 : coarse ? 5 : 9;
  const positions = [0, -0.084, 0], colors = tint ? tint.clone().multiplyScalar(0.61).toArray() : [0.02, 0.013, 8e-3], indices = [];
  for (const [j, [v7, r]] of rings.entries()) {
    const color = new Color(v7 < 0.13 ? 4469546 : v7 < 0.87 ? 2760985 : 5321768);
    if (tint) color.copy(tint).multiplyScalar(v7 < 0.13 ? 1.15 : v7 < 0.87 ? 0.92 : 1.07);
    for (let k = 0; k < n2; k++) {
      const a = k * 2 * Math.PI / n2;
      positions.push(r * Math.cos(a), v7, r * Math.sin(a));
      colors.push(color.r, color.g, color.b);
      const i = 1 + j * n2 + k, next = 1 + j * n2 + (k + 1) % n2;
      if (j === 0) indices.push(0, i, next);
      else indices.push(i - n2, i, next, i - n2, next, next - n2);
    }
  }
  const end = positions.length / 3;
  positions.push(0, 1, 0);
  if (tint) colors.push(tint.r * 0.68, tint.g * 0.68, tint.b * 0.68);
  else colors.push(0.019, 0.011, 6e-3);
  for (let k = 0; k < n2; k++) indices.push(end - n2 + k, end, end - n2 + (k + 1) % n2);
  const geometry = new BufferGeometry3();
  geometry.setAttribute("position", new Float32BufferAttribute2(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute2(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
function probeGeometry(length) {
  const geometry = legGeometry(false, new Color(3744025));
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i);
    p.setXYZ(
      i,
      length * (0.175 * Math.sin(Math.PI * t) + 0.041 * p.getX(i)),
      -length * t,
      -length * 0.041 * p.getZ(i)
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}
function legWriter() {
  const hip = new Vector35(), knee = new Vector35(), ankle = new Vector35(), reach2 = new Vector35();
  const pole = new Vector35(), delta = new Vector35(), scale = new Vector35();
  const rot = new Quaternion(), m = new Matrix45();
  function segment(part, a, b, radius, inverse) {
    const length = delta.subVectors(b, a).length();
    if (length < 1e-10) throw new RangeError("Degenerate leg segment");
    rot.setFromUnitVectors(yAxis, delta.multiplyScalar(1 / length));
    scale.set(radius, length, radius);
    m.compose(a, rot, scale).premultiply(inverse);
    part.mesh.setMatrixAt(part.mesh.count++, m);
  }
  return function write(part, body, feet, inverse) {
    for (let i = 0; i < 6; i++) {
      const [x, y, z, thigh, shin, toe] = rows[i >> 1];
      const side2 = i % 2 ? 1 : -1;
      const foot = feet[i];
      offset(hip, body, x, y, side2 * z);
      delta.subVectors(hip, foot.position).projectOnPlane(foot.up).normalize();
      ankle.copy(foot.position).addScaledVector(delta, toe).addScaledVector(foot.up, 94e-5);
      const distance = reach2.subVectors(ankle, hip).length();
      if (!(distance > 1e-8)) throw new RangeError("Foot at hip");
      reach2.multiplyScalar(1 / distance);
      const extension = Math.max(1, distance / (thigh + shin - 22e-5));
      const along = (distance ** 2 + extension ** 2 * (thigh ** 2 - shin ** 2)) / (2 * distance);
      const bend = Math.sqrt(Math.max(0, (thigh * extension) ** 2 - along ** 2));
      pole.copy(body.up).addScaledVector(body.across, side2 * 0.29).addScaledVector(body.forward, (1 - (i >> 1)) * 0.21).projectOnPlane(reach2).normalize();
      knee.copy(hip).addScaledVector(reach2, along).addScaledVector(pole, bend);
      segment(part, hip, knee, 106e-5, inverse);
      segment(part, knee, ankle, 72e-5, inverse);
      segment(part, ankle, foot.position, 49e-5, inverse);
    }
  };
}
function fieldLegWriter(model) {
  const axis = new Vector35(), pole = new Vector35(), toe = new Vector35();
  const ankle = new Vector35(), knee = new Vector35(), delta = new Vector35(), footAxis = new Vector35();
  const dir = new Vector35(), right = new Vector35(), normal = new Vector35(), matrix = new Matrix45();
  const legs = model.joints.map((j, i) => {
    const hip = model.parts.find((p) => p.limb === i).pivot;
    const end = new Vector35().fromArray(model.feet[i]);
    const bend = new Vector35().fromArray(j.knee), joint = new Vector35().fromArray(j.ankle);
    const upper = bend.distanceTo(hip), lower = bend.distanceTo(joint);
    axis.subVectors(joint, hip).normalize();
    const preferred = bend.clone().sub(hip).projectOnPlane(axis);
    if (preferred.lengthSq() < 1e-14) preferred.set(0, 1, Math.sign(hip.z) * 0.4);
    return {
      hip,
      bend,
      joint,
      end,
      upper,
      lower,
      preferred: preferred.normalize(),
      offset: joint.clone().sub(end),
      tarsus: joint.distanceTo(end),
      radius: j.radius,
      girth: j.girth
    };
  });
  function segment(mesh, basis, a, b, r) {
    dir.subVectors(b, a);
    if (Math.abs(dir.y) > Math.abs(dir.z)) right.set(dir.y, -dir.x, 0);
    else right.set(dir.z, 0, -dir.x);
    right.setLength(r);
    normal.crossVectors(right, dir).setLength(r);
    matrix.makeBasis(right, dir, normal).setPosition(a).premultiply(basis);
    mesh.setMatrixAt(mesh.count++, matrix);
  }
  return function write(part, body, feet, basis) {
    for (let i = 0; i < legs.length; i++) {
      const { hip, bend, joint, end, upper, lower, preferred, offset: offset2, tarsus, radius, girth } = legs[i];
      if (feet) {
        const f = feet[i];
        delta.subVectors(f.position, body.position);
        toe.set(delta.dot(body.forward), delta.dot(body.up), delta.dot(body.across));
        normal.set(f.up.dot(body.forward), f.up.dot(body.up), f.up.dot(body.across));
        ankle.copy(toe).add(offset2).addScaledVector(normal, offset2.y).addScaledVector(yAxis, -offset2.y);
        const reach2 = (upper + lower) * 0.997;
        if (ankle.distanceToSquared(hip) > reach2 * reach2) {
          const gap = footAxis.subVectors(hip, toe).length();
          if (gap > 1e-10) {
            footAxis.multiplyScalar(1 / gap);
            const projection = Math.min(tarsus, (gap * gap + tarsus * tarsus - reach2 * reach2) / (2 * gap));
            pole.subVectors(ankle, toe).projectOnPlane(footAxis).normalize();
            ankle.copy(toe).addScaledVector(footAxis, projection).addScaledVector(pole, Math.sqrt(Math.max(0, tarsus * tarsus - projection * projection)));
          }
        }
        const d = axis.subVectors(ankle, hip).length();
        if (!(d > 1e-10)) throw new RangeError("Degenerate leg target");
        axis.multiplyScalar(1 / d);
        const extension = Math.max(1, d / reach2);
        const along = (d * d + (upper * upper - lower * lower) * extension * extension) / (2 * d);
        const height = Math.sqrt(Math.max(0, upper * upper * extension * extension - along * along));
        pole.copy(preferred).projectOnPlane(axis).normalize();
        knee.copy(hip).addScaledVector(axis, along).addScaledVector(pole, height);
      } else {
        toe.copy(end);
        ankle.copy(joint);
        knee.copy(bend);
      }
      segment(part.mesh, basis, hip, knee, radius * girth);
      segment(part.mesh, basis, knee, ankle, radius * 0.79);
      segment(part.mesh, basis, ankle, toe, radius * 0.5);
    }
  };
}

// ../../maxliebscher/animajs/src/group.js
var X2 = new Vector36(1, 0, 0);
var Y = new Vector36(0, 1, 0);
var Z2 = new Vector36(0, 0, 1);
var strokes = {
  dragonfly: [7.85, 0.38, 1.68, 0],
  bumblebee: [9.7, 0.58, 0.21, 1.12],
  damselfly: [8.52, 0.49, 1.22, 0],
  caddisfly: [7.7, 0.54, 0.6, 0],
  hoverfly: [10.4, 0.42, 0, 0.12],
  "hawk-moth": [9.65, 0.59, 0.23, 0.28]
};
var defaultStroke = [8.4, 0.42, 0.34, 0.1];
function makeParts(root, lod, capacity, coarse) {
  const rows4 = [], owned = /* @__PURE__ */ new Set(), membranes = /* @__PURE__ */ new Map();
  function add(p, limit) {
    let material = p.mat;
    if (material.transparent && !material.forceSinglePass) {
      if (!membranes.has(material)) {
        const clone = material.clone();
        clone.forceSinglePass = true;
        membranes.set(material, clone);
        owned.add(clone);
      }
      material = membranes.get(material);
    }
    const mesh = new InstancedMesh(p.geo, material, limit);
    mesh.name = lod.key + "/" + p.part + (coarse ? "/far" : "");
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    root.add(mesh);
    const row = { ...p, mesh, coarse };
    rows4.push(row);
    return row;
  }
  for (const p of lod.parts) {
    if (lod.joints && p.limb != null) continue;
    add(p, capacity * (p.copies ?? 1));
  }
  if (!coarse && lod.anchors?.mouth && lod.anchors.proboscis && lod.anchors.landing) {
    const pivot3 = new Vector36().fromArray(lod.anchors.mouth);
    const geo = probeGeometry(pivot3.y - lod.anchors.proboscis[1]);
    owned.add(geo);
    add({
      geo,
      part: "probe",
      pivot: pivot3,
      mat: rows4.find((p) => p.part === "body").mat,
      triangles: geo.index.count / 3
    }, capacity);
  }
  if (lod.key === "ground-beetle" || lod.joints) {
    const geo = legGeometry(coarse, lod.joints && new Color2(lod.joints[0].color));
    owned.add(geo);
    add({
      geo,
      part: "articulated",
      mat: rows4.find((p) => p.part === "body").mat,
      triangles: geo.index.count / 3,
      dynamicLegs: true
    }, 18 * capacity);
  }
  return { rows: rows4, owned };
}
function makeInsectGroup(parent, model, capacity, batchFar = false) {
  if (!parent?.isObject3D || !model?.parts || !Number.isSafeInteger(capacity) || capacity < 1) {
    throw new TypeError("Expected a parent, model and positive capacity");
  }
  if (model.anchors?.skin) return makeSkinGroup(parent, model, capacity, batchFar);
  const root = new Group2();
  root.name = model.key;
  root.visible = false;
  const farOnly = model.lod === 1 && !model.distant;
  const high = makeParts(root, model, capacity, farOnly);
  const low = model.distant ? makeParts(root, model.distant, capacity, true) : null;
  const close2 = model.close ? makeParts(root, model.close, capacity, false) : null;
  const parts = high.rows.concat(low?.rows ?? [], close2?.rows ?? []);
  const wings2 = model.kind === "bird" && !farOnly ? birdWings(root, model, capacity, high, close2) : null;
  let neck = null, neckFar = null;
  const body = makeFrame(), inverse = new Matrix46(), basis = new Matrix46(), local = new Matrix46();
  const hinge = new Quaternion2(), temp = new Quaternion2(), size = new Vector36();
  const trace = flightTrace(model), foreWing = new Vector36(), hindWing = new Vector36();
  const writeLegs = model.joints ? fieldLegWriter(model) : model.key === "ground-beetle" ? legWriter() : null;
  const limb2 = !model.joints && model.feet?.length ? makeLimbTransform() : null;
  const stats = { visible: 0, near: 0, close: 0, far: 0, culled: 0, triangles: 0, calls: 0 };
  const legacy = {};
  let view = null, disposed = false, open = false;
  parent.add(root);
  function reset(nextView = null) {
    if (disposed) throw new Error("Disposed insect group");
    view = nextView;
    stats.visible = stats.near = stats.close = stats.far = stats.culled = stats.triangles = stats.calls = 0;
    root.visible = false;
    root.updateWorldMatrix(true, false);
    if (!(root.matrixWorld.determinant() > 0)) throw new RangeError("Mirrored or singular parent");
    inverse.copy(root.matrixWorld).invert();
    for (const p of parts) p.mesh.count = 0;
    wings2?.reset();
    neck?.reset();
    neckFar?.reset();
    open = true;
  }
  function place(pose, up, forward, seconds, phase3 = 0, flight2 = 1, stride2 = 0, bank = 0, pitch = 0, contact = null) {
    if (!open) throw new Error("Call reset() before place()");
    if (pose?.isVector3) {
      legacy.position = pose;
      legacy.up = up;
      legacy.forward = forward;
      legacy.seconds = seconds;
      legacy.phase = phase3;
      legacy.flight = flight2;
      legacy.stride = stride2;
      legacy.bank = bank;
      legacy.pitch = pitch;
      legacy.contact = contact;
      pose = legacy;
    }
    if (!pose || pose.visible === false) return null;
    if (view && !view.visible(pose.position, model.radius + (pose.contact?.length() ?? 0))) {
      stats.culled++;
      return null;
    }
    if (stats.visible >= capacity) throw new RangeError(model.key + " capacity exceeded");
    const { position, feet } = pose;
    const t = pose.seconds ?? 0, phi = pose.phase ?? 0, f = clamp(pose.flight ?? 1);
    if (!Number.isFinite(t + phi + f + position.lengthSq() + pose.forward.lengthSq() + pose.up.lengthSq() + (pose.pitch ?? 0) + (pose.bank ?? 0))) throw new RangeError("Invalid insect pose");
    if (feet && feet.length !== (model.key === "ground-beetle" ? 6 : model.feet?.length)) throw new TypeError("Mismatched foot targets");
    orient(body, pose.up, pose.forward, pose.bank, pose.pitch);
    body.position.copy(position);
    if (pose.contact) {
      body.position.addScaledVector(body.forward, -pose.contact.x).addScaledVector(body.up, -pose.contact.y).addScaledVector(body.across, -pose.contact.z);
    }
    basis.makeBasis(body.forward, body.up, body.across).setPosition(body.position).premultiply(inverse);
    if (pose.scale != null || pose.aspect != null) {
      const height = pose.scale ?? 1, length = height * (pose.aspect ?? 1);
      if (!(height > 0 && length > 0 && Number.isFinite(height + length))) throw new RangeError("Invalid animal scale");
      basis.scale(size.set(length, height, height));
    }
    const d2 = view ? view.eye.distanceToSquared(body.position) : 0;
    const far = low && view && d2 > (view.nearSpans * model.span) ** 2;
    const fine = close2 && !far && (!view || d2 < (view.closeSpans * model.span) ** 2);
    const rows4 = far ? low.rows : fine ? close2.rows : high.rows;
    if (fine) stats.close++;
    const blended = wings2 && !far && wings2.place(pose);
    const bend = pose.neckSkin && (far ? neckFar ??= waderSkin(root, model.distant, capacity, low) : neck ??= waderSkin(root, model, capacity, high))?.place(pose);
    const [hz, arc, delay, fold] = pose.stroke ?? strokes[model.key] ?? defaultStroke;
    const clock = t * TAU * hz + phi;
    if (trace && f) {
      wingMotion(foreWing, trace, clock, false);
      wingMotion(hindWing, trace, clock, true, delay);
    }
    for (const p of rows4) {
      if (blended && p.wing) continue;
      if (bend && p.part === "neck") continue;
      const transform = pose.transforms?.[p.part];
      if (transform === null) continue;
      if (transform !== void 0) {
        const many = Array.isArray(transform);
        const n2 = many ? transform.length : 1;
        if (n2 > (p.copies ?? 1)) throw new RangeError("Too many instances of " + p.part);
        for (let i = 0; i < n2; i++) {
          const matrix = many ? transform[i] : transform;
          if (!matrix?.isMatrix4 || !(matrix.determinant() > 0)) throw new RangeError("Invalid transform for " + p.part);
          p.mesh.setMatrixAt(p.mesh.count++, local.multiplyMatrices(basis, matrix));
        }
        continue;
      }
      if (p.dynamicLegs) {
        if (model.joints) writeLegs(p, body, feet, basis);
        else if (feet) writeLegs(p, body, feet, inverse);
        continue;
      }
      if (feet && p.row !== void 0) continue;
      if (p.limb != null && feet) {
        limb2(local, body, p.pivot, model.feet[p.limb], feet[p.limb].position);
      } else if (p.part === "probe") {
        local.makeRotationZ(-1.18 * (1 - clamp(pose.probe ?? 0))).setPosition(p.pivot);
      } else if (p.paddle) {
        local.makeRotationY(p.paddle * (0.25 * Math.sin(15 * t + phi) - 0.08)).setPosition(p.pivot);
      } else if (p.side) {
        const hind = p.role === "hind", beat = clock - (hind ? delay : 0);
        const guide = trace && f ? hind ? hindWing : foreWing : null;
        const rise2 = guide ? guide.x : Math.sin(beat);
        const stroke2 = pose.stroke ? (pose.wingAngle ?? 0) + f * arc * rise2 : f * (0.13 + arc * rise2) + (1 - f) * (fold ? 0.18 : -0.055);
        const closed = model.key === "damselfly" || model.key === "caddisfly";
        const sweep2 = f * ((guide ? guide.y : 0.073 * Math.cos(beat)) - (hind ? 0.06 : 0)) - (1 - f) * fold;
        hinge.setFromAxisAngle(X2, -p.side * stroke2);
        if (pose.stroke) {
          hinge.multiply(temp.setFromAxisAngle(Y, p.side * ((pose.wingSweep ?? 0) + sweep2)));
          if (pose.wingRoll) hinge.multiply(temp.setFromAxisAngle(X2, -p.side * pose.wingRoll));
        } else if (closed) {
          const opening = (model.key === "damselfly" ? 1.53 : 1.38) - (p.role === "hind" ? 0.16 : 0);
          const roll = model.key === "caddisfly" ? 0.44 + f * 1.04 : f * 1.5;
          hinge.multiply(temp.setFromAxisAngle(Y, p.side * (sweep2 + opening * f))).multiply(temp.setFromAxisAngle(X2, -p.side * roll));
        } else {
          const spread = model.key === "hawk-moth" ? (p.role === "hind" ? 0.18 : 0.56) * f : 0;
          hinge.multiply(temp.setFromAxisAngle(Y, p.side * (sweep2 + spread)));
        }
        const twist = guide ? guide.z : (pose.stroke ? 0.09 : 0.17) * Math.cos(beat);
        hinge.multiply(temp.setFromAxisAngle(Z2, f * twist));
        local.makeRotationFromQuaternion(hinge).setPosition(p.pivot);
      } else {
        local.makeTranslation(p.pivot.x, p.pivot.y, p.pivot.z);
        if (p.part === "lantern" && pose.glow != null) {
          const pulse4 = 0.12 + 0.88 * pose.glow;
          local.makeScale(pulse4, pulse4, pulse4).setPosition(p.pivot);
        }
        if (p.row !== void 0 && pose.stride) {
          const swim = model.key === "whirligig-beetle";
          const a = t * (swim ? 34 : 16) + phi + (swim ? 0 : Math.PI * p.row);
          local.elements[12] += pose.stride * Math.cos(a);
          if (!swim) local.elements[13] += pose.stride * Math.max(0, Math.sin(a)) * 0.63;
        }
      }
      p.mesh.setMatrixAt(p.mesh.count++, local.premultiply(basis));
    }
    stats.visible++;
    if (far || farOnly) stats.far++;
    else stats.near++;
    return body.position;
  }
  function finish() {
    if (!open) throw new Error("Call reset() before finish()");
    open = false;
    for (const { mesh, triangles } of parts) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
      stats.calls++;
      stats.triangles += triangles * mesh.count;
    }
    wings2?.finish(stats);
    neck?.finish(stats);
    neckFar?.finish(stats);
    root.visible = stats.visible > 0;
    return stats;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    open = false;
    root.removeFromParent();
    wings2?.dispose();
    neck?.dispose();
    neckFar?.dispose();
    for (const p of parts) p.mesh.dispose();
    for (const lod of [high, low, close2]) for (const resource of lod?.owned ?? []) resource.dispose();
    root.clear();
  }
  return { model, root, parts, stats, reset, place, finish, dispose };
}

// ../../maxliebscher/animajs/src/batching.js
var maxJoints = 240;
var maxVertices = 65534;
function farBatch(group, rows4) {
  let vertices = 0, indices = 0, slots = 0;
  for (const row of rows4) {
    const { mesh, geo, triangles } = row, n2 = mesh.instanceMatrix.count;
    const a = geo.attributes;
    if (!a.normal || a.color.itemSize !== 3 || a.uv || geo.morphAttributes.position) return null;
    vertices += a.position.count * n2;
    indices += triangles * 3 * n2;
    slots += n2;
  }
  if (rows4.length < 3 || vertices > maxVertices || slots > maxJoints) return null;
  const g = new BufferGeometry4();
  const attrs = ["position", "normal", "color"];
  for (const key of attrs) g.setAttribute(key, new Float32BufferAttribute3(new Float32Array(3 * vertices), 3));
  const joints = new Uint16BufferAttribute2(new Uint16Array(vertices * 4), 4);
  const weights = new Float32BufferAttribute3(new Float32Array(vertices * 4), 4);
  g.setAttribute("skinIndex", joints);
  g.setAttribute("skinWeight", weights);
  const source = new Uint16Array(indices);
  const index = new Uint16BufferAttribute2(new Uint16Array(indices), 1).setUsage(DynamicDrawUsage2);
  g.setIndex(index);
  const bones = [], layout = [];
  let v7 = 0, i = 0;
  for (const { mesh, geo, triangles } of rows4) {
    const count = geo.attributes.position.count, size = triangles * 3;
    layout.push({ mesh, start: i, size, offset: bones.length, last: 0 });
    for (let copy = 0; copy < mesh.instanceMatrix.count; copy++) {
      for (const key of attrs) {
        const input = geo.attributes[key], output = g.attributes[key];
        for (let j = 0; j < count; j++) output.copyAt(v7 + j, input, j);
      }
      for (let j = 0; j < count; j++) {
        joints.setX(v7 + j, bones.length);
        weights.setX(v7 + j, 1);
      }
      for (let j = 0; j < size; j++) source[i++] = v7 + (geo.index ? geo.index.getX(j) : j);
      bones.push(new Bone2());
      v7 += count;
    }
  }
  const skeleton = new Skeleton2(bones);
  const skin = new SkinnedMesh2(g, rows4[0].mesh.material);
  skin.name = group.model.key + "/far";
  skin.bindMode = DetachedBindMode2;
  skin.bind(skeleton, new Matrix47());
  skin.visible = skin.frustumCulled = false;
  skin.receiveShadow = true;
  group.root.add(skin);
  function submit(stats) {
    let calls = 0, changed = false;
    for (const entry of layout) {
      const { mesh, offset: offset2 } = entry;
      if (entry.last !== mesh.count) changed = true;
      if (!mesh.count) continue;
      calls++;
      mesh.visible = false;
      for (let j = 0; j < mesh.count; j++) mesh.getMatrixAt(j, bones[offset2 + j].matrixWorld);
    }
    skin.visible = calls > 0;
    if (!calls) return;
    skeleton.update();
    stats.calls -= calls - 1;
    if (!changed) return;
    let used = 0;
    for (const entry of layout) {
      const { mesh, start, size } = entry;
      entry.last = mesh.count;
      if (!mesh.count) continue;
      const length = mesh.count * size;
      index.array.set(source.subarray(start, start + length), used);
      used += length;
    }
    g.setDrawRange(0, used);
    index.clearUpdateRanges();
    index.addUpdateRange(0, used);
    index.needsUpdate = true;
  }
  return { submit, dispose() {
    skin.removeFromParent();
    g.dispose();
    skeleton.dispose();
  } };
}
function makeAnimalGroup(parent, model, capacity, { batchFar = false } = {}) {
  const group = makeInsectGroup(parent, model, capacity, batchFar);
  if (model.anchors?.skin || !batchFar || !model.distant && model.lod !== 1) return group;
  const materials = /* @__PURE__ */ new Map();
  for (const row of group.parts) {
    const mat = row.mesh.material;
    if (!row.coarse || mat.transparent || !mat.isMeshStandardMaterial || mat.map) continue;
    if (model.anchors.airHead && (row.part === "neck" || row.part === "mantle") || model.anchors.webbed && row.part === "feet") continue;
    if (!materials.has(mat)) materials.set(mat, []);
    materials.get(mat).push(row);
  }
  const batches = [];
  for (const rows4 of materials.values()) {
    if (model.kind === "bird" && rows4.reduce((n2, r) => n2 + r.mesh.instanceMatrix.count, 0) > maxJoints && rows4.reduce((n2, r) => n2 + r.geo.attributes.position.count * r.mesh.instanceMatrix.count, 0) <= maxVertices) {
      const body = [], legs = [];
      for (const row of rows4) {
        const leg = row.part === "feet" || row.part === "tibia" || row.part === "shank";
        if (leg) legs.push(row);
        else body.push(row);
      }
      const core = farBatch(group, body);
      if (!core) continue;
      batches.push(core);
      const limbs = farBatch(group, legs);
      if (limbs) batches.push(limbs);
    } else {
      const batch = farBatch(group, rows4);
      if (batch) batches.push(batch);
    }
  }
  if (!batches.length) return group;
  const { finish, dispose } = group;
  group.finish = () => {
    const stats = finish();
    for (const b of batches) b.submit(stats);
    return stats;
  };
  group.dispose = () => {
    for (const b of batches) b.dispose();
    batches.length = 0;
    dispose();
  };
  return group;
}

// ../../maxliebscher/animajs/src/species.js
var insectPacks = Object.freeze({
  core: "Original eight",
  meadow: "Meadow",
  grass: "Tall grass",
  pond: "Water & banks",
  woodland: "Woodland",
  floor: "Forest floor",
  garden: "Garden",
  tropics: "Tropics",
  shelter: "Buildings",
  butterflies: "European butterflies",
  lowlands: "European lowlands"
});
var rows2 = [
  ["dragonfly", "Dragonfly", "Anax parthenope", "core", "patrol"],
  ["bumblebee", "Bumblebee", "Bombus lucorum", "core", "flower"],
  ["ground-beetle", "Ground beetle", "Carabus sp.", "core", "walk"],
  ["damselfly", "Damselfly", "Ischnura sp.", "core", "reed"],
  ["hoverfly", "Hoverfly", "Episyrphus balteatus", "core", "hover"],
  ["hawk-moth", "Hawk-moth", "Macroglossum stellatarum", "core", "feeding"],
  ["whirligig-beetle", "Whirligig beetle", "Gyrinus sp.", "core", "skim"],
  ["caddisfly", "Caddisfly", "Limnephilus sp.", "core", "roof"],
  ["honeybee", "Honey bee", "Apis mellifera", "meadow", "forage"],
  ["ladybird", "Seven-spot ladybird", "Coccinella septempunctata", "meadow", "leaf"],
  ["monarch-butterfly", "Monarch butterfly", "Danaus plexippus", "meadow", "flutter"],
  ["swallowtail", "Common Mormon", "Papilio polytes", "meadow", "flutter"],
  ["flower-chafer", "Flower chafer", "Protaetia brevitarsis", "meadow", "leaf"],
  ["lacewing", "Green lacewing", "Chrysoperla nipponensis", "meadow", "lace"],
  ["robber-fly", "Robber fly", "Promachus yesonicus", "meadow", "dart"],
  ["checkered-beetle", "Checkered beetle", "Trichodes sinae", "meadow", "leaf"],
  ["locust", "Migratory locust", "Locusta migratoria", "grass", "leap"],
  ["katydid", "Katydid", "Gampsocleis gratiosa", "grass", "leap"],
  ["cricket", "Field cricket", "Velarifictorus micado", "grass", "leap"],
  ["stick-insect", "Stick insect", "Ramulus sp.", "grass", "sway"],
  ["mantis", "Chinese mantis", "Tenodera sinensis", "grass", "stalk"],
  ["treehopper", "Treehopper", "Centrotus sp.", "grass", "jump"],
  ["assassin-bug", "Assassin bug", "Sycanus croceovittatus", "grass", "stalk"],
  ["mantidfly", "Mantidfly", "Mantispa sp.", "grass", "lace"],
  ["water-strider", "Water strider", "Aquarius elongatus", "pond", "skate"],
  ["diving-beetle", "Diving beetle", "Cybister chinensis", "pond", "dive"],
  ["water-scavenger", "Water scavenger", "Hydrophilus acuminatus", "pond", "dive"],
  ["crane-fly", "Crane fly", "Tipula sp.", "pond", "drift"],
  ["mosquito", "House mosquito", "Culex pipiens pallens", "pond", "drift"],
  ["dobsonfly", "Dobsonfly", "Acanthacorydalis sp.", "pond", "lace"],
  ["earwig", "Shore earwig", "Labidura riparia", "pond", "scurry"],
  ["rove-beetle", "Rove beetle", "Paederus fuscipes", "pond", "scurry"],
  ["stag-beetle", "Stag beetle", "Dorcus hopei", "woodland", "walk"],
  ["rhinoceros-beetle", "Rhinoceros beetle", "Trypoxylus dichotomus", "woodland", "walk"],
  ["longhorn-beetle", "Citrus longhorn", "Anoplophora chinensis", "woodland", "walk"],
  ["jewel-beetle", "Jewel beetle", "Chrysochroa fulgidissima", "woodland", "leaf"],
  ["cicada", "Black cicada", "Cryptotympana atrata", "woodland", "roost"],
  ["ichneumon-wasp", "Ichneumon wasp", "Megarhyssa sp.", "woodland", "search"],
  ["hornet", "Giant hornet", "Vespa mandarinia", "woodland", "patrol"],
  ["silk-moth", "Oak silkmoth", "Antheraea pernyi", "woodland", "silk"],
  ["ant", "Carpenter ant", "Camponotus japonicus", "floor", "trail"],
  ["tiger-beetle", "Tiger beetle", "Cicindela chinensis", "floor", "scurry"],
  ["bombardier-beetle", "Bombardier beetle", "Pheropsophus jessoensis", "floor", "scurry"],
  ["dung-beetle", "Dung beetle", "Catharsius molossus", "floor", "walk"],
  ["burying-beetle", "Burying beetle", "Nicrophorus japonicus", "floor", "walk"],
  ["hister-beetle", "Hister beetle", "Hister sp.", "floor", "tucked"],
  ["darkling-beetle", "Darkling beetle", "Anatolica sp.", "floor", "walk"],
  ["mole-cricket", "Mole cricket", "Gryllotalpa orientalis", "floor", "walk"],
  ["firefly", "Firefly", "Pyrocoelia pectoralis", "garden", "glow"],
  ["weevil", "Bamboo weevil", "Cyrtotrachelus buquetii", "garden", "walk"],
  ["click-beetle", "Click beetle", "Agrypnus binodulus", "garden", "spring"],
  ["tortoise-beetle", "Tortoise beetle", "Cassida circumdata", "garden", "leaf"],
  ["blister-beetle", "Blister beetle", "Epicauta chinensis", "garden", "leaf"],
  ["net-winged-beetle", "Net-winged beetle", "Lycostomus sp.", "garden", "leaf"],
  ["leaf-beetle", "Elm leaf beetle", "Pyrrhalta aenescens", "garden", "leaf"],
  ["shining-chafer", "Shining chafer", "Anomala corpulenta", "garden", "leaf"],
  ["hercules-beetle", "Hercules beetle", "Dynastes hercules", "tropics", "walk"],
  ["goliath-beetle", "Goliath beetle", "Goliathus goliatus", "tropics", "walk"],
  ["orchid-mantis", "Orchid mantis", "Hymenopus coronatus", "tropics", "sway"],
  ["dead-leaf-butterfly", "Dead leaf butterfly", "Kallima inachus", "tropics", "flutter"],
  ["termite-soldier", "Termite soldier", "Odontotermes formosanus", "shelter", "trail"],
  ["house-fly", "House fly", "Musca domestica", "shelter", "sally"],
  ["cockroach", "German cockroach", "Blattella germanica", "shelter", "scurry"],
  ["small-white", "Small white", "Pieris rapae", "butterflies", "flutter"],
  ["brimstone", "Brimstone", "Gonepteryx rhamni", "butterflies", "flutter"],
  ["orange-tip", "Orange-tip", "Anthocharis cardamines", "butterflies", "flutter"],
  ["peacock", "European peacock", "Aglais io", "butterflies", "flutter"],
  ["small-tortoiseshell", "Small tortoiseshell", "Aglais urticae", "butterflies", "flutter"],
  ["red-admiral", "Red admiral", "Vanessa atalanta", "butterflies", "flutter"],
  ["common-blue", "Common blue", "Polyommatus icarus", "butterflies", "flutter"],
  ["meadow-brown", "Meadow brown", "Maniola jurtina", "butterflies", "flutter"],
  ["old-world-swallowtail", "Old World swallowtail", "Papilio machaon", "butterflies", "flutter"],
  ["marbled-white", "Marbled white", "Melanargia galathea", "butterflies", "flutter"],
  ["comma", "Comma", "Polygonia c-album", "butterflies", "flutter"],
  ["speckled-wood", "Speckled wood", "Pararge aegeria", "butterflies", "flutter"],
  ["rose-chafer", "Rose chafer", "Cetonia aurata", "lowlands", "leaf"],
  ["european-stag", "European stag beetle", "Lucanus cervus", "lowlands", "walk"],
  ["firebug", "Firebug", "Pyrrhocoris apterus", "lowlands", "trail"],
  ["garden-ant", "Black garden ant", "Lasius niger", "lowlands", "trail"],
  ["european-hornet", "European hornet", "Vespa crabro", "lowlands", "patrol"],
  ["red-mason-bee", "Red mason bee", "Osmia bicornis", "lowlands", "forage"],
  ["pond-skater", "Pond skater", "Gerris lacustris", "lowlands", "skate"],
  ["great-green", "Great green bush-cricket", "Tettigonia viridissima", "lowlands", "leap"],
  ["common-earwig", "Common earwig", "Forficula auricularia", "lowlands", "scurry"]
];
var insectSpecies = Object.freeze(Object.fromEntries(rows2.map(([key, name, latin, pack, motion]) => [key, Object.freeze({ key, name, latin, pack, motion })])));
var regional = /* @__PURE__ */ new Set([
  "dragonfly",
  "bumblebee",
  "damselfly",
  "hoverfly",
  "hawk-moth",
  "honeybee",
  "ladybird",
  "earwig",
  "house-fly",
  "cockroach"
]);
var centralEuropeanKeys = Object.freeze(Object.values(insectSpecies).filter((s) => regional.has(s.key) || s.pack === "butterflies" || s.pack === "lowlands").map((s) => s.key));
var packFiles = (pack) => {
  if (!Object.hasOwn(insectPacks, pack)) throw new RangeError("Unknown insect pack " + pack);
  const base = pack === "core" ? "insects" : "insects-" + pack;
  return { near: base + ".glb", far: base + "-far.glb" };
};

// ../../maxliebscher/animajs/src/animals.js
var animalPacks = Object.freeze({
  ...insectPacks,
  litter: "Soil & leaf litter",
  mammals: "Small mammals",
  amphibians: "Frogs & salamanders",
  hedges: "Garden birds",
  farmland: "Farmland birds",
  treetops: "Woodland birds",
  streets: "Town birds",
  raptors: "Raptors & owls",
  riverside: "River birds",
  waterbirds: "Swimming birds",
  twilight: "Twilight flight",
  freshwater: "Freshwater fish",
  gastropods: "Snails & slugs",
  carnivores: "Cat & fox",
  woodlandEdge: "Woodland mammals",
  reptiles: "Lizards & snakes",
  deer: "Deer & fawns",
  boars: "Wild boar family",
  highlands: "Mountains & northern forests",
  mustelids: "Badger, otter & martens",
  predators: "Forest carnivores",
  burrows: "Hares & burrowers",
  riverbank: "River mammals",
  gamebirds: "Pheasants & grouse",
  equines: "Horses & donkey",
  cattle: "Cattle & buffalo",
  flock: "Sheep, goats & camelids",
  farmyard: "Pigs & rabbits",
  companions: "Dogs & kitten",
  cats: "Pedigree cats",
  poultry: "Chickens & farm birds",
  farmWater: "Farm ducks & geese",
  farmBirds: "Quail, peafowl & yard birds",
  paddock: "Paddock horses & foals",
  dairy: "Cattle breeds & calves",
  pasture: "Sheep & goat breeds",
  smallholding: "Heritage pigs & crias",
  workingDogs: "Working dogs & puppies",
  barnCats: "Barn cats",
  rabbitry: "Garden rabbits",
  farmSmall: "Barn rodents & cavies",
  heritageDogs: "Heritage dogs, about 1910"
});
var birds = {
  poultry: [
    ["rooster", "Rooster", "Gallus gallus domesticus", 70, 93, "poultry", 5.4],
    ["hen", "Laying hen", "Gallus gallus domesticus", 47, 74, "poultry", 7.3],
    ["chick", "Chicken hatchling", "Gallus gallus domesticus", 16, 24, "poultry", 7],
    ["turkey", "Domestic turkey", "Meleagris gallopavo", 112, 145, "poultry", 5.1],
    ["guinea-fowl", "Helmeted guineafowl", "Numida meleagris", 55, 72, "poultry", 8.9],
    ["domestic-duck", "Pekin duck", "Anas platyrhynchos domesticus", 52, 82, "duck", 6],
    ["domestic-goose", "Farm goose", "Anser anser domesticus", 86, 155, "goose", 3.7]
  ],
  farmWater: [
    ["runner-duck", "Indian runner duck", "Anas platyrhynchos domesticus", 62, 82, "duck", 6],
    ["muscovy-duck", "Muscovy duck", "Cairina moschata", 76, 125, "duck", 4.7],
    ["domestic-drake", "Farm drake", "Anas platyrhynchos domesticus", 61, 91, "duck", 5.2],
    ["duckling", "Duckling", "Anas platyrhynchos domesticus", 17, 21, "duck", 7.3],
    ["gosling", "Gosling", "Anser anser domesticus", 24, 31, "goose", 5.9]
  ],
  farmBirds: [
    ["turkey-hen", "Turkey hen", "Meleagris gallopavo", 82, 118, "poultry", 6.7],
    ["turkey-poult", "Turkey poult", "Meleagris gallopavo", 24, 32, "poultry", 7.1],
    ["guinea-keet", "Guineafowl keet", "Numida meleagris", 16, 21, "poultry", 8.6],
    ["domestic-quail", "Japanese quail", "Coturnix japonica", 20, 34, "gamebird", 11.1],
    ["domestic-pigeon", "Domestic pigeon", "Columba livia domestica", 34, 65, "pigeon", 6.59],
    ["indian-peacock", "Indian peacock", "Pavo cristatus", 210, 145, "gamebird", 4.6],
    ["peahen", "Indian peahen", "Pavo cristatus", 91, 122, "gamebird", 5.8]
  ],
  gamebirds: [
    ["pheasant-hen", "Pheasant hen", "Phasianus colchicus", 58, 78, "gamebird", 7.5],
    ["grey-partridge", "Grey partridge", "Perdix perdix", 31, 48, "gamebird", 10.5],
    ["common-quail", "Common quail", "Coturnix coturnix", 18, 34, "gamebird", 11.1],
    ["capercaillie", "Western capercaillie", "Tetrao urogallus", 90, 125, "gamebird", 4.9],
    ["black-grouse", "Black grouse", "Lyrurus tetrix", 52, 74, "gamebird", 7.6],
    ["hazel-grouse", "Hazel grouse", "Tetrastes bonasia", 36, 54, "gamebird", 9.2],
    ["rock-ptarmigan", "Rock ptarmigan", "Lagopus muta", 35, 55, "gamebird", 9.1]
  ],
  hedges: [
    ["robin", "European robin", "Erithacus rubecula", 14, 21, "round", 14.7],
    ["blackbird", "Common blackbird", "Turdus merula", 25, 37, "thrush", 10.8],
    ["blue-tit", "Eurasian blue tit", "Cyanistes caeruleus", 11.5, 19, "round", 14.7],
    ["great-tit", "Great tit", "Parus major", 14, 24, "round", 12.1],
    ["house-sparrow", "House sparrow", "Passer domesticus", 15, 23, "finch", 14],
    ["wren", "Eurasian wren", "Troglodytes troglodytes", 9.5, 14, "wren", 22.1],
    ["goldfinch", "European goldfinch", "Carduelis carduelis", 13, 24, "finch", 11.2],
    ["chaffinch", "Common chaffinch", "Fringilla coelebs", 15, 27, "finch", 18.2]
  ],
  farmland: [
    ["yellowhammer", "Yellowhammer", "Emberiza citrinella", 16, 27, "finch", 11.7],
    ["skylark", "Eurasian skylark", "Alauda arvensis", 18, 33, "lark", 9.2],
    ["white-wagtail", "White wagtail", "Motacilla alba", 18, 28, "wagtail", 10.3],
    ["starling", "Common starling", "Sturnus vulgaris", 21, 39, "starling", 10.6],
    ["linnet", "Common linnet", "Linaria cannabina", 13.5, 23, "finch", 12.5],
    ["tree-sparrow", "Eurasian tree sparrow", "Passer montanus", 13, 21, "finch", 15.1],
    ["barn-swallow", "Barn swallow", "Hirundo rustica", 19, 34, "swallow", 7.8],
    ["pheasant", "Common pheasant", "Phasianus colchicus", 81, 83, "pheasant", 6.9]
  ],
  treetops: [
    ["great-spotted-woodpecker", "Great spotted woodpecker", "Dendrocopos major", 23, 38, "woodpecker", 9.3],
    ["green-woodpecker", "European green woodpecker", "Picus viridis", 32, 46, "woodpecker", 9.3],
    ["jay", "Eurasian jay", "Garrulus glandarius", 34, 55, "jay", 7.3],
    ["nuthatch", "Eurasian nuthatch", "Sitta europaea", 14, 25, "nuthatch", 11.8],
    ["song-thrush", "Song thrush", "Turdus philomelos", 22, 35, "thrush", 10.1],
    ["wood-pigeon", "Wood pigeon", "Columba palumbus", 41, 76, "pigeon", 5.61],
    ["bullfinch", "Eurasian bullfinch", "Pyrrhula pyrrhula", 16, 25, "finch", 12.3],
    ["cuckoo", "Common cuckoo", "Cuculus canorus", 33, 58, "cuckoo", 5.6]
  ],
  streets: [
    ["feral-pigeon", "Feral pigeon", "Columba livia", 32, 66, "pigeon", 6.59],
    ["collared-dove", "Eurasian collared dove", "Streptopelia decaocto", 32, 52, "dove", 7.2],
    ["house-martin", "House martin", "Delichon urbicum", 13.5, 28, "martin", 10],
    ["swift", "Common swift", "Apus apus", 17, 43, "swift", 8.6],
    ["magpie", "Eurasian magpie", "Pica pica", 46, 57, "magpie", 7.4],
    ["carrion-crow", "Carrion crow", "Corvus corone", 48, 97, "crow", 3.84],
    ["jackdaw", "Western jackdaw", "Coloeus monedula", 34, 70, "crow", 5.5],
    ["black-redstart", "Black redstart", "Phoenicurus ochruros", 14, 25, "wagtail", 11.2]
  ],
  raptors: [
    ["buzzard", "Common buzzard", "Buteo buteo", 54, 127, "soar", 1.953125],
    ["red-kite", "Red kite", "Milvus milvus", 63, 158, "kite", 2.88],
    ["kestrel", "Common kestrel", "Falco tinnunculus", 35, 75, "falcon", 6.75],
    ["peregrine", "Peregrine falcon", "Falco peregrinus", 44, 101, "falcon", 4.4],
    ["sparrowhawk", "Eurasian sparrowhawk", "Accipiter nisus", 36, 70, "hawk", 5.1],
    ["tawny-owl", "Tawny owl", "Strix aluco", 40, 94, "owl", 4.5],
    ["barn-owl", "Barn owl", "Tyto alba", 35, 89, "owl", 4.15],
    ["eagle-owl", "Eurasian eagle-owl", "Bubo bubo", 65, 166, "owl", 3.3]
  ],
  riverside: [
    ["white-stork", "White stork", "Ciconia ciconia", 105, 202, "stork", 2.6],
    ["crane", "Common crane", "Grus grus", 116, 221, "crane", 2.7],
    ["grey-heron", "Grey heron", "Ardea cinerea", 96, 176, "heron", 2.4],
    ["great-egret", "Great egret", "Ardea alba", 94, 154, "heron", 2.4],
    ["kingfisher", "Common kingfisher", "Alcedo atthis", 16, 25, "kingfisher", 13.1],
    ["black-headed-gull", "Black-headed gull", "Chroicocephalus ridibundus", 38, 99, "gull", 3.27],
    ["common-tern", "Common tern", "Sterna hirundo", 34, 78, "tern", 3.7],
    ["cormorant", "Great cormorant", "Phalacrocorax carbo", 87, 142, "cormorant", 4.83]
  ],
  waterbirds: [
    ["mallard", "Mallard", "Anas platyrhynchos", 57, 88, "duck", 8.4],
    ["mute-swan", "Mute swan", "Cygnus olor", 147, 228, "swan", 3.38],
    ["greylag-goose", "Greylag goose", "Anser anser", 82, 163, "goose", 3.5],
    ["canada-goose", "Canada goose", "Branta canadensis", 96, 172, "goose", 3.1],
    ["coot", "Eurasian coot", "Fulica atra", 38, 74, "rail", 6.8],
    ["moorhen", "Common moorhen", "Gallinula chloropus", 33, 54, "rail", 8.6],
    ["great-crested-grebe", "Great crested grebe", "Podiceps cristatus", 50, 75, "grebe", 6.6],
    ["tufted-duck", "Tufted duck", "Aythya fuligula", 44, 70, "duck", 7]
  ]
};
var entries = Object.values(insectSpecies).map((s) => ({ ...s, kind: "insect" }));
entries.push(
  { key: "glow-worm", name: "Common glow-worm", latin: "Lampyris noctiluca", kind: "insect", pack: "litter", motion: "glimmer" },
  { key: "earthworm", name: "Common earthworm", latin: "Lumbricus terrestris", kind: "annelid", pack: "litter", motion: "burrow" },
  { key: "european-mole", name: "European mole", latin: "Talpa europaea", kind: "mammal", pack: "mammals", motion: "dig" },
  { key: "edible-dormouse", name: "Edible dormouse", latin: "Glis glis", kind: "mammal", pack: "mammals", motion: "creep" },
  { key: "common-vole", name: "Common vole", latin: "Microtus arvalis", kind: "mammal", pack: "mammals", motion: "creep" },
  { key: "common-shrew", name: "Common shrew", latin: "Sorex araneus", kind: "mammal", pack: "mammals", motion: "creep" },
  { key: "common-frog", name: "Common frog", latin: "Rana temporaria", kind: "amphibian", pack: "amphibians", motion: "hop" },
  { key: "tree-frog", name: "European tree frog", latin: "Hyla arborea", kind: "amphibian", pack: "amphibians", motion: "hop" },
  { key: "marsh-frog", name: "Marsh frog", latin: "Pelophylax ridibundus", kind: "amphibian", pack: "amphibians", motion: "hop" },
  { key: "fire-salamander", name: "Fire salamander", latin: "Salamandra salamandra", kind: "amphibian", pack: "amphibians", motion: "crawl" },
  { key: "alpine-salamander", name: "Alpine salamander", latin: "Salamandra atra", kind: "amphibian", pack: "amphibians", motion: "crawl" }
);
for (const [pack, rows4] of Object.entries(birds)) for (const [key, name, latin, length, span, profile, beat] of rows4) {
  const habitat = pack === "waterbirds" || pack === "farmWater" || pack === "poultry" && profile !== "poultry" ? "swim" : pack === "riverside" && ["stork", "crane", "heron"].includes(profile) ? "wade" : ["poultry", "gamebird", "pheasant", "lark", "pigeon", "crow", "wagtail", "gull"].includes(profile) ? "ground" : "perch";
  const preferred = pack === "raptors" && profile !== "owl" || ["swallow", "martin", "swift", "gull", "tern", "crane", "stork", "cormorant"].includes(profile);
  entries.push({
    key,
    name,
    latin,
    pack,
    kind: "bird",
    motion: "bird",
    length: length * 0.01,
    span: span * 0.01,
    profile,
    beat,
    habitat,
    activity: preferred ? "flight" : habitat
  });
}
for (const [pack, kind, animals] of [
  ["carnivores", "mammal", [
    ["domestic-cat", "Domestic cat", "Felis catus", "stride"],
    ["red-fox", "Red fox", "Vulpes vulpes", "stride"]
  ]],
  ["woodlandEdge", "mammal", [
    ["red-squirrel", "Eurasian red squirrel", "Sciurus vulgaris", "bound"],
    ["hedgehog", "European hedgehog", "Erinaceus europaeus", "amble"],
    ["brown-hare", "European brown hare", "Lepus europaeus", "bound"],
    ["wild-rabbit", "European rabbit", "Oryctolagus cuniculus", "bound"]
  ]],
  ["reptiles", "reptile", [
    ["sand-lizard", "Sand lizard", "Lacerta agilis", "scuttle"],
    ["wall-lizard", "Common wall lizard", "Podarcis muralis", "scuttle"],
    ["slow-worm", "Slow worm", "Anguis fragilis", "slither"],
    ["grass-snake", "Grass snake", "Natrix natrix", "slither"],
    ["smooth-snake", "Smooth snake", "Coronella austriaca", "slither"],
    ["adder", "European adder", "Vipera berus", "slither"]
  ]],
  ["mammals", "mammal", [
    ["wood-mouse", "Wood mouse", "Apodemus sylvaticus", "creep"]
  ]],
  ["gastropods", "mollusc", [
    ["roman-snail", "Roman snail", "Helix pomatia", "glide"],
    ["red-slug", "Red slug", "Arion rufus", "glide"]
  ]],
  ["twilight", "insect", [
    ["common-mosquito", "Common house mosquito", "Culex pipiens", "swarm"],
    ["common-midge", "Plumed midge", "Chironomus plumosus", "swarm"],
    ["lesser-glow-worm", "Lesser glow-worm", "Lamprohiza splendidula", "signal"]
  ]],
  ["twilight", "mammal", [
    ["common-pipistrelle", "Common pipistrelle", "Pipistrellus pipistrellus", "hawking"]
  ]],
  ["freshwater", "fish", [
    ["roach", "Common roach", "Rutilus rutilus", "school"],
    ["stickleback", "Three-spined stickleback", "Gasterosteus aculeatus", "school"]
  ]],
  ["deer", "mammal", [
    ["red-deer", "Red deer stag", "Cervus elaphus", "hoof"],
    ["red-hind", "Red deer hind", "Cervus elaphus", "hoof"],
    ["red-deer-calf", "Red deer calf", "Cervus elaphus", "hoof"],
    ["roe-deer", "Roe deer buck", "Capreolus capreolus", "hoof"],
    ["roe-doe", "Roe deer doe", "Capreolus capreolus", "hoof"],
    ["roe-fawn", "Roe deer fawn", "Capreolus capreolus", "hoof"],
    ["fallow-deer", "Fallow deer buck", "Dama dama", "hoof"],
    ["fallow-doe", "Fallow deer doe", "Dama dama", "hoof"],
    ["sika-deer", "Sika deer", "Cervus nippon", "hoof"]
  ]],
  ["boars", "mammal", [
    ["wild-boar", "Wild boar", "Sus scrofa", "hoof"],
    ["wild-sow", "Wild boar sow", "Sus scrofa", "hoof"],
    ["boar-piglet", "Wild boar piglet", "Sus scrofa", "hoof"]
  ]],
  ["highlands", "mammal", [
    ["chamois", "Alpine chamois", "Rupicapra rupicapra", "hoof"],
    ["alpine-ibex", "Alpine ibex", "Capra ibex", "hoof"],
    ["mouflon", "European mouflon", "Ovis gmelini musimon", "hoof"],
    ["european-bison", "European bison", "Bison bonasus", "hoof"],
    ["eurasian-elk", "Eurasian elk", "Alces alces", "hoof"],
    ["reindeer", "Reindeer", "Rangifer tarandus", "hoof"]
  ]],
  ["mustelids", "mammal", [
    ["badger", "European badger", "Meles meles", "prowl"],
    ["pine-marten", "European pine marten", "Martes martes", "prowl"],
    ["stone-marten", "Stone marten", "Martes foina", "prowl"],
    ["polecat", "European polecat", "Mustela putorius", "prowl"],
    ["stoat", "Stoat", "Mustela erminea", "prowl"],
    ["least-weasel", "Least weasel", "Mustela nivalis", "prowl"],
    ["otter", "Eurasian otter", "Lutra lutra", "prowl"]
  ]],
  ["predators", "mammal", [
    ["wolf", "Grey wolf", "Canis lupus", "stride"],
    ["lynx", "Eurasian lynx", "Lynx lynx", "stride"],
    ["wildcat", "European wildcat", "Felis silvestris", "stride"],
    ["brown-bear", "Brown bear", "Ursus arctos", "stride"],
    ["raccoon", "Raccoon", "Procyon lotor", "stride"],
    ["raccoon-dog", "Raccoon dog", "Nyctereutes procyonoides", "stride"],
    ["golden-jackal", "Golden jackal", "Canis aureus", "stride"]
  ]],
  ["burrows", "mammal", [
    ["leveret", "Brown hare leveret", "Lepus europaeus", "bound"],
    ["rabbit-kit", "Wild rabbit kit", "Oryctolagus cuniculus", "bound"],
    ["mountain-hare", "Mountain hare", "Lepus timidus", "bound"],
    ["alpine-marmot", "Alpine marmot", "Marmota marmota", "amble"],
    ["european-hamster", "European hamster", "Cricetus cricetus", "amble"],
    ["european-ground-squirrel", "European ground squirrel", "Spermophilus citellus", "amble"]
  ]],
  ["riverbank", "mammal", [
    ["eurasian-beaver", "Eurasian beaver", "Castor fiber", "paddle"],
    ["coypu", "Coypu", "Myocastor coypus", "paddle"],
    ["muskrat", "Muskrat", "Ondatra zibethicus", "paddle"],
    ["water-vole", "European water vole", "Arvicola amphibius", "paddle"]
  ]],
  ["equines", "mammal", [
    ["horse", "Bay horse", "Equus caballus", "hoof"],
    ["grey-horse", "Dapple grey horse", "Equus caballus", "hoof"],
    ["draft-horse", "South German Coldblood", "Equus caballus", "hoof"],
    ["pony", "Shetland pony", "Equus caballus", "hoof"],
    ["foal", "Foal", "Equus caballus", "hoof"],
    ["donkey", "Donkey", "Equus asinus", "hoof"]
  ]],
  ["cattle", "mammal", [
    ["cow", "Holstein cow", "Bos taurus", "hoof"],
    ["simmental-cow", "Fleckvieh cow", "Bos taurus", "hoof"],
    ["highland-cow", "Highland cow", "Bos taurus", "hoof"],
    ["bull", "Cattle bull", "Bos taurus", "hoof"],
    ["calf", "Dairy calf", "Bos taurus", "hoof"],
    ["water-buffalo", "Water buffalo", "Bubalus bubalis", "hoof"]
  ]],
  ["flock", "mammal", [
    ["sheep", "Ewe", "Ovis aries", "hoof"],
    ["ram", "Farm ram", "Ovis aries", "hoof"],
    ["lamb", "Lamb", "Ovis aries", "hoof"],
    ["goat", "Dairy goat", "Capra hircus", "hoof"],
    ["billy-goat", "Billy goat", "Capra hircus", "hoof"],
    ["goat-kid", "Goat kid", "Capra hircus", "hoof"],
    ["alpaca", "Alpaca", "Vicugna pacos", "hoof"],
    ["llama", "Llama", "Lama glama", "hoof"]
  ]],
  ["farmyard", "mammal", [
    ["pig", "Domestic pig", "Sus scrofa domesticus", "hoof"],
    ["saddleback-pig", "Swabian-Hall pig", "Sus scrofa domesticus", "hoof"],
    ["piglet", "Piglet", "Sus scrofa domesticus", "hoof"],
    ["domestic-rabbit", "Domestic rabbit", "Oryctolagus cuniculus", "bound"],
    ["lop-rabbit", "Lop rabbit", "Oryctolagus cuniculus", "bound"]
  ]],
  ["companions", "mammal", [
    ["border-collie", "Border collie", "Canis lupus familiaris", "stride"],
    ["shepherd-dog", "German shepherd", "Canis lupus familiaris", "stride"],
    ["dachshund", "Dachshund", "Canis lupus familiaris", "stride"],
    ["kitten", "Farm kitten", "Felis catus", "stride"]
  ]],
  ["cats", "mammal", [
    ["persian-cat", "Blue Persian", "Felis catus", "stride"],
    ["persian-kitten", "Persian kitten", "Felis catus", "stride"],
    ["norwegian-forest-cat", "Norwegian Forest Cat", "Felis catus", "stride"],
    ["norwegian-forest-kitten", "Norwegian Forest kitten", "Felis catus", "stride"],
    ["siamese-cat", "Seal point Siamese", "Felis catus", "stride"],
    ["siamese-kitten", "Siamese kitten", "Felis catus", "stride"]
  ]],
  ["paddock", "mammal", [
    ["haflinger", "Haflinger", "Equus caballus", "hoof"],
    ["friesian", "Friesian horse", "Equus caballus", "hoof"],
    ["mule", "Mule", "Equus asinus \xD7 Equus caballus", "hoof"],
    ["donkey-foal", "Donkey foal", "Equus asinus", "hoof"],
    ["pony-foal", "Shetland foal", "Equus caballus", "hoof"]
  ]],
  ["dairy", "mammal", [
    ["brown-swiss", "Brown Swiss cow", "Bos taurus", "hoof"],
    ["angus", "Aberdeen Angus", "Bos taurus", "hoof"],
    ["galloway", "Belted Galloway", "Bos taurus", "hoof"],
    ["limousin", "Limousin cow", "Bos taurus", "hoof"],
    ["jersey", "Jersey cow", "Bos taurus", "hoof"],
    ["simmental-calf", "Fleckvieh calf", "Bos taurus", "hoof"],
    ["highland-calf", "Highland calf", "Bos taurus", "hoof"],
    ["buffalo-calf", "Water buffalo calf", "Bubalus bubalis", "hoof"]
  ]],
  ["pasture", "mammal", [
    ["heath-sheep", "German heath sheep", "Ovis aries", "hoof"],
    ["merino", "Merino ewe", "Ovis aries", "hoof"],
    ["blackhead-sheep", "German blackheaded mutton sheep", "Ovis aries", "hoof"],
    ["shorn-sheep", "Shorn ewe", "Ovis aries", "hoof"],
    ["pygmy-goat", "Pygmy goat", "Capra hircus", "hoof"],
    ["boer-goat", "Boer goat", "Capra hircus", "hoof"],
    ["alpine-goat", "Alpine goat", "Capra hircus", "hoof"]
  ]],
  ["smallholding", "mammal", [
    ["mangalica", "Mangalica pig", "Sus scrofa domesticus", "hoof"],
    ["vietnamese-pig", "Pot-bellied pig", "Sus scrofa domesticus", "hoof"],
    ["miniature-pig", "Miniature pig", "Sus scrofa domesticus", "hoof"],
    ["alpaca-cria", "Alpaca cria", "Vicugna pacos", "hoof"],
    ["llama-cria", "Llama cria", "Lama glama", "hoof"]
  ]],
  ["workingDogs", "mammal", [
    ["bernese-mountain-dog", "Bernese mountain dog", "Canis lupus familiaris", "stride"],
    ["farm-dog", "Mixed-breed farm dog", "Canis lupus familiaris", "stride"],
    ["farm-terrier", "Jack Russell terrier", "Canis lupus familiaris", "stride"],
    ["labrador", "Labrador retriever", "Canis lupus familiaris", "stride"],
    ["puppy", "Farm puppy", "Canis lupus familiaris", "stride"]
  ]],
  ["barnCats", "mammal", [
    ["black-cat", "Black barn cat", "Felis catus", "stride"],
    ["white-cat", "White barn cat", "Felis catus", "stride"],
    ["calico-cat", "Calico barn cat", "Felis catus", "stride"]
  ]],
  ["rabbitry", "mammal", [
    ["german-giant", "German giant rabbit", "Oryctolagus cuniculus", "bound"],
    ["dwarf-rabbit", "Dwarf rabbit", "Oryctolagus cuniculus", "bound"],
    ["domestic-rabbit-kit", "Domestic rabbit kit", "Oryctolagus cuniculus", "bound"]
  ]],
  ["farmSmall", "mammal", [
    ["house-mouse", "House mouse", "Mus musculus", "amble"],
    ["brown-rat", "Brown rat", "Rattus norvegicus", "amble"],
    ["black-rat", "Black rat", "Rattus rattus", "amble"],
    ["guinea-pig", "Guinea pig", "Cavia porcellus", "amble"]
  ]],
  ["heritageDogs", "mammal", [
    ["airedale-terrier", "Airedale terrier", "Canis lupus familiaris", "stride"],
    ["chow-chow", "Chow chow", "Canis lupus familiaris", "stride"],
    ["pomeranian", "Pomeranian", "Canis lupus familiaris", "stride"]
  ]]
]) for (const [key, name, latin, motion] of animals) entries.push({ key, name, latin, kind, pack, motion });
var animalSpecies = Object.freeze(Object.fromEntries(entries.map((e) => [e.key, Object.freeze(e)])));
var birdKeys = Object.freeze(entries.filter((e) => e.kind === "bird").map((e) => e.key));
var farmPacks = /* @__PURE__ */ new Set([
  "equines",
  "cattle",
  "flock",
  "farmyard",
  "companions",
  "cats",
  "poultry",
  "farmWater",
  "farmBirds",
  "paddock",
  "dairy",
  "pasture",
  "smallholding",
  "workingDogs",
  "barnCats",
  "rabbitry",
  "farmSmall",
  "heritageDogs"
]);
var farmAnimalKeys = Object.freeze(entries.filter((e) => farmPacks.has(e.pack) || e.key === "domestic-cat").map((e) => e.key));
var regionalAnimalKeys = Object.freeze([...centralEuropeanKeys, ...entries.filter((e) => !insectSpecies[e.key]).map((e) => e.key)]);
function animalPackFiles(pack) {
  if (Object.hasOwn(insectPacks, pack)) return packFiles(pack);
  if (!Object.hasOwn(animalPacks, pack)) throw new RangeError("Unknown animal pack " + String(pack));
  return { near: "animals-" + pack + ".glb", far: "animals-" + pack + "-far.glb" };
}

// ../../maxliebscher/animajs/src/field.js
import { Matrix4 as Matrix48, Quaternion as Quaternion3, Vector2 as Vector23, Vector3 as Vector310 } from "three";

// ../../maxliebscher/animajs/src/motion.js
import { Vector2, Vector3 as Vector37 } from "three";
var still = new Vector37();
var lerp = (a, b, t) => a + (b - a) * t;
var makePose = (phase3) => ({
  ...makeFrame(),
  seconds: 0,
  phase: phase3,
  pitch: 0,
  bank: 0,
  flight: 1,
  state: "flight"
});
function makeDragonfly({
  water: water3,
  length = 0.94,
  width = 0.32,
  clearance = 0.16,
  period = 5.6,
  phase: phase3 = 0,
  path: path2
} = {}) {
  if (!water3 || !(period > 0) || !(length > 0 && width > 0 && clearance > 0)) throw new RangeError("Invalid patrol");
  const pose = makePose(phase3), site = makeFrame(), uv = new Vector2();
  const before = new Vector37(), after = new Vector37(), velocity = new Vector37(), accel = new Vector37();
  const dt = 8e-3;
  function at2(t, wind, out) {
    const u = t * TAU / period + phase3;
    const a = u + 0.22 * Math.sin(2 * u - 0.6);
    if (path2) path2(t, uv);
    else uv.set(length * 0.5 * Math.sin(a), width * 0.5 * Math.cos(a) * (1 + 0.16 * Math.sin(a)));
    water3.sample(uv.x, uv.y, t, site);
    const h = clearance * (1 + 0.17 * Math.sin(2 * u + 0.3) + 0.042 * Math.sin(5 * u));
    out.copy(site.position).addScaledVector(site.up, h);
    const drift = 9e-3 * Math.sin(1.7 * t + phase3);
    out.addScaledVector(wind, drift).addScaledVector(site.up, -wind.dot(site.up) * drift);
  }
  return function patrol({ seconds: t, wind = still }) {
    at2(t - dt, wind, before);
    at2(t + dt, wind, after);
    at2(t, wind, pose.position);
    velocity.subVectors(after, before).multiplyScalar(0.5 / dt);
    accel.addVectors(after, before).addScaledVector(pose.position, -2).multiplyScalar(1 / (dt * dt));
    orient(pose, site.up, velocity);
    pose.seconds = t;
    pose.speed = velocity.length();
    pose.pitch = clamp(Math.atan2(velocity.dot(pose.up), velocity.dot(pose.forward)) * 0.52, -0.32, 0.32);
    pose.bank = 0.63 * Math.tanh(accel.dot(pose.across) / 1.35);
    const glide = smooth(0.43, 0.91, Math.cos(2 * t * TAU / period + 2 * phase3 - 0.92));
    pose.flight = 1 - 0.96 * glide;
    pose.state = glide > 0.8 ? "glide" : Math.abs(pose.bank) > 0.25 ? "turn" : "patrol";
    return pose;
  };
}
function makeBumblebee({ model, flower, home, phase: phase3 = 0, period = 8 } = {}) {
  if (!model || !flower || !home || !(period > 0)) throw new TypeError("Expected model, flower and home");
  const pose = makePose(phase3), previous = makeFrame(), lift = new Vector37();
  const origin = new Vector37(), aim2 = new Vector37(), axis = new Vector37();
  const contact = model.anchors?.landing ? new Vector37().fromArray(model.anchors.landing) : new Vector37(1924e-6 * model.span / 0.025, model.foot, 0);
  let present = null, changed = -Infinity, last = -Infinity, startBeat = 1, startPitch = 0, startBank = 0;
  function visit(frame) {
    const { seconds: t, wind = still } = frame;
    if (t < last) visit.reset();
    const target = flower(frame), available = !!target;
    const site = target || home;
    if (present !== null && present !== available) {
      changed = t;
      previous.position.copy(pose.position);
      previous.forward.copy(pose.forward);
      previous.up.copy(pose.up);
      startBeat = pose.flight;
      startPitch = pose.pitch;
      startBank = pose.bank;
    }
    if (present === null) changed = -Infinity;
    present = available;
    last = t;
    const since = t - changed;
    const u = mod(t / period + phase3 / TAU, 1);
    const perched = available ? smooth(0.01, 0.285, u) * (1 - smooth(0.705, 0.955, u)) : 0;
    const airborne2 = 1 - perched;
    const flap = available ? 1 - smooth(0.285, 0.345, u) * (1 - smooth(0.645, 0.705, u)) : 1;
    const side2 = Math.sin(TAU * u);
    const lateral = 0.047 * side2 + 4e-3 * Math.sin(5 * TAU * u);
    offset(
      origin,
      site,
      (-0.127 + 0.011 * Math.cos(3 * TAU * u)) * airborne2,
      (0.052 + 0.011 * Math.cos(4 * TAU * u)) * airborne2 + 0.019 * Math.sin(airborne2 * Math.PI),
      lateral * airborne2
    );
    origin.addScaledVector(wind, 4e-3 * airborne2 * Math.sin(3.1 * t + phase3));
    axis.copy(site.up);
    aim2.copy(site.forward).addScaledVector(site.across, -side2 * airborne2 * 0.54);
    if (!available) {
      offset(origin, home, -0.058 + 0.025 * Math.sin(2.4 * t), 0.082 + 0.013 * Math.cos(3.2 * t), 0.048 * Math.sin(t));
      aim2.copy(home.forward).addScaledVector(home.across, 0.6 * Math.sin(t));
    }
    const blend = smooth(0, available ? 1.15 : 0.84, since);
    if (blend < 1) {
      origin.lerpVectors(previous.position, origin, blend);
      lift.copy(previous.up).multiplyScalar((available ? 0.043 : 0.033) * Math.sin(Math.PI * blend));
      origin.add(lift);
      aim2.lerpVectors(previous.forward, aim2, blend);
      axis.lerpVectors(previous.up, axis, blend);
      if (axis.lengthSq() < 1e-10) axis.copy(site.up);
    }
    orient(pose, axis, aim2);
    pose.position.copy(origin);
    pose.contact = contact;
    pose.seconds = t;
    const beating = lerp(startBeat, 1, smooth(0, 0.09, since));
    pose.flight = lerp(beating, flap, smooth(1.15, 1.43, since));
    const launch2 = model.key === "bumblebee" && available ? beePitch((u - 0.705) * period / 0.437) : 0;
    pose.pitch = lerp(startPitch, (0.11 + 0.035 * Math.sin(4.1 * t)) * airborne2 + 0.42 * launch2, blend);
    pose.bank = lerp(startBank, 0.12 * side2 * airborne2, blend);
    pose.landed = available && perched === 1 && blend === 1;
    pose.state = !available ? "escape" : pose.landed ? "landed" : u < 0.5 ? "approach" : "takeoff";
    return pose;
  }
  visit.reset = () => {
    present = null;
    changed = last = -Infinity;
    startBeat = 1;
    startPitch = startBank = 0;
  };
  return visit;
}
var footprints = [
  [0.01682, -0.01281],
  [0.01682, 0.01281],
  [92e-5, -0.01866],
  [92e-5, 0.01866],
  [-0.01477, -0.01366],
  [-0.01477, 0.01366]
];
function makeGroundBeetle({
  ground: ground2,
  phase: phase3 = 0,
  frequency = 3.45,
  duty = 0.61,
  lift = 225e-5,
  height = 0.0105,
  path: path2 = defaultTrack
} = {}) {
  if (!ground2 || !(frequency > 0 && duty >= 0.5 && duty < 1 && lift >= 0 && height > 0)) {
    throw new RangeError("Invalid stance");
  }
  const pose = makePose(phase3), body = makeFrame(), site = makeFrame();
  const uv = new Vector2(), lead2 = new Vector2(), trail3 = new Vector2(), heading = new Vector2();
  const from = new Vector2(), to = new Vector2(), direction = new Vector37();
  pose.flight = 0;
  pose.state = "walk";
  pose.feet = footprints.map(([x, z], i) => ({
    x,
    z,
    tripod: ((i >> 1) + (i & 1)) % 2,
    position: new Vector37(),
    up: new Vector37(),
    planted: true,
    uv: new Vector2(),
    lift: 0
  }));
  function track2(t) {
    path2(t, uv);
    path2(t - 5e-4, trail3);
    path2(t + 5e-4, lead2);
    heading.subVectors(lead2, trail3);
    if (heading.lengthSq() < 1e-18) heading.set(1, 0);
    heading.normalize();
  }
  function anchor2(foot, t, out) {
    track2(t);
    out.set(
      uv.x + heading.x * foot.x - heading.y * foot.z,
      uv.y + heading.y * foot.x + heading.x * foot.z
    );
  }
  return function walk8({ seconds: t }) {
    track2(t);
    ground2.sample(uv.x, uv.y, t, body);
    direction.copy(body.forward).multiplyScalar(heading.x).addScaledVector(body.across, heading.y);
    orient(pose, body.up, direction);
    pose.seconds = t;
    const beat = t * frequency + phase3 / TAU;
    let support = 0, count = 0;
    for (const foot of pose.feet) {
      const progress2 = mod(beat + 0.5 * foot.tripod, 1);
      const lock = t + (0.5 * duty - progress2) / frequency;
      anchor2(foot, lock, from);
      foot.planted = progress2 < duty;
      foot.lift = 0;
      foot.uv.copy(from);
      if (!foot.planted) {
        anchor2(foot, lock + 1 / frequency, to);
        const swing = (progress2 - duty) / (1 - duty);
        foot.uv.lerp(to, smooth(0, 1, swing));
        foot.lift = lift * Math.sin(Math.PI * swing) ** 2;
      }
      ground2.sample(foot.uv.x, foot.uv.y, t, site);
      foot.position.copy(site.position).addScaledVector(site.up, foot.lift);
      foot.up.copy(site.up);
      support += direction.subVectors(site.position, body.position).dot(body.up);
      count++;
    }
    const rise2 = clamp(support / count, -65e-5, 135e-5) + 135e-6 * Math.sin(2 * TAU * beat);
    pose.position.copy(body.position).addScaledVector(body.up, height + rise2);
    return pose;
  };
}
function defaultTrack(t, out) {
  const a = t * TAU / 14;
  out.set(0.067 * Math.sin(a), -0.05 * Math.cos(a));
}

// ../../maxliebscher/animajs/src/field-flight.js
import { Vector3 as Vector38 } from "three";
function butterfly(period, reach2, height, beat, arc, delay, rest, breathe, glide, weave) {
  return { period, reach: reach2, height, stroke: [beat, arc, delay, 0], rest, breathe, glide, weave };
}
var circuits = {
  "small-white": butterfly(6.75, 0.085, 0.066, 4.35, 0.68, 0.17, 0.42, 0.28, 0.09, 0.31),
  brimstone: butterfly(8.15, 0.121, 0.084, 3.18, 0.7, 0.21, 1.39, 0.045, 0.46, 0.14),
  "orange-tip": butterfly(6.18, 0.077, 0.075, 4.74, 0.61, 0.16, 0.55, 0.28, 0.08, 0.35),
  peacock: butterfly(7.84, 0.118, 0.079, 3.36, 0.72, 0.19, 0.19, 0.14, 0.5, 0.17),
  "small-tortoiseshell": butterfly(6.08, 0.105, 0.076, 4.45, 0.74, 0.17, 0.18, 0.13, 0.26, 0.32),
  "red-admiral": butterfly(6.81, 0.142, 0.094, 5.75, 0.68, 0.2, 0.22, 0.17, 0.28, 0.16),
  "common-blue": butterfly(5.83, 0.058, 0.047, 5.47, 0.65, 0.14, 1.055, 0.39, 0.03, 0.37),
  "meadow-brown": butterfly(7.42, 0.087, 0.046, 3.76, 0.75, 0.23, 1.03, 0.32, 0.38, 0.28),
  "old-world-swallowtail": butterfly(8.54, 0.168, 0.117, 3.24, 0.72, 0.22, 0.27, 0.17, 0.86, 0.12),
  "marbled-white": butterfly(7.43, 0.092, 0.063, 3.62, 0.65, 0.18, 0.64, 0.38, 0.21, 0.23),
  comma: butterfly(6.55, 0.104, 0.095, 4.09, 0.78, 0.2, 1.31, 0.13, 0.29, 0.32),
  "speckled-wood": butterfly(7.63, 0.098, 0.071, 4.12, 0.66, 0.17, 0.36, 0.3, 0.34, 0.21),
  honeybee: { period: 6.42, reach: 0.087, height: 0.047, stroke: [9.86, 0.54, 0.24, 0.985], rest: 0.16 },
  "red-mason-bee": { period: 5.86, reach: 0.072, height: 0.041, stroke: [10.26, 0.56, 0.17, 1.06], rest: 0.08 },
  "house-fly": { period: 5.57, reach: 0.067, height: 0.032, stroke: [10.77, 0.42, 0, 0.33], rest: 0.035 }
};
var mix = (a, b, t) => a + (b - a) * t;
function circuit({ model, home, phase: phase3, flower, perch }, spec) {
  const butterfly2 = spec.glide != null, fly2 = model.key === "house-fly", mason = model.key === "red-mason-bee";
  const sample2 = fly2 ? perch : flower;
  const pose = {
    ...makeFrame(),
    phase: phase3,
    flight: 1,
    stroke: spec.stroke,
    wingRoll: 0,
    contact: new Vector38().fromArray(model.anchors.landing),
    wingAngle: 0,
    wingSweep: 0,
    probe: 0,
    bank: 0,
    pitch: 0
  };
  const previous = makeFrame(), heading = new Vector38();
  const touch = fly2 ? 0.235 : 0.298, launch2 = fly2 ? 0.776 : mason ? 0.684 : 0.712;
  const free = 1 - launch2 + touch, brake2 = (fly2 ? 0.14 : butterfly2 ? 0.31 : 0.25) / spec.period;
  let last = -Infinity, changed = -Infinity, present = null;
  function visit(frame) {
    const { seconds: t, wind } = frame;
    if (t < last) visit.reset();
    const target = sample2(frame), source = target || home;
    if (present !== null && present !== !!target) {
      changed = t;
      previous.position.copy(pose.position);
      previous.forward.copy(pose.forward);
      previous.up.copy(pose.up);
      previous.flight = pose.flight;
      previous.pitch = pose.pitch;
      previous.bank = pose.bank;
      previous.wingAngle = pose.wingAngle;
      previous.wingSweep = pose.wingSweep;
      previous.probe = pose.probe;
    }
    present = !!target;
    last = t;
    const u = mod(t / spec.period + phase3 / TAU, 1), q = clamp(mod(u - launch2, 1) / free);
    const seated = present && u >= touch && u <= launch2;
    const loose = seated ? 0 : smooth(0, 0.19, q) * (1 - smooth(0.79, 1, q));
    const turn = fly2 ? 0.07 : mason ? 0.054 : butterfly2 ? 0.013 : 0.042;
    const progress2 = q + turn * Math.sin(TAU * 2 * q);
    const a = TAU * smooth(0, 1, progress2), s = Math.sin(a), c = Math.cos(a);
    const height = 0.5 * (1 - c), arc = spec.reach;
    const weave = butterfly2 ? spec.weave : fly2 ? 0.128 : mason ? 0.175 : 0.094;
    const wave = 3 * a + phase3;
    const long = arc * s * (1 + 0.09 * c);
    const lateral = fly2 ? 0.42 : butterfly2 ? 0.51 : 0.405;
    const side2 = arc * ((1 - c) * lateral + weave * Math.sin(wave) * height * c * c);
    const bob = butterfly2 ? 61e-4 * Math.sin(TAU * spec.stroke[0] * t + phase3 - 0.42) : 11e-4 * Math.sin(16 * t + phase3);
    const bee2 = !fly2 && !butterfly2;
    const away = (u - launch2) * spec.period / 0.321;
    const lift = present && bee2 && away > 0 && away < 1 ? beePitch(away) : 0;
    const rise2 = present && bee2 && away > 0 && away < 1 ? loose + 0.52 * (beeLift(away) - loose) * Math.sin(Math.PI * away) ** 2 : loose;
    const elevation = spec.height * (height * 0.68 + rise2 * 0.48) + bob * loose;
    offset(pose.position, source, long, elevation, side2);
    if (wind) {
      const sway = loose * (butterfly2 ? 4e-3 : 18e-4) * Math.sin(2.9 * t + phase3);
      pose.position.addScaledVector(wind, sway).addScaledVector(source.up, -sway * source.up.dot(wind));
    }
    const dx = c + 0.09 * Math.cos(2 * a);
    const dz = lateral * s + 0.32 * weave * (3 * Math.cos(wave) * height * c * c + Math.sin(wave) * s * c * (c * 0.5 - 2 * height));
    heading.copy(source.forward).multiplyScalar(dx).addScaledVector(source.across, dz);
    pose.up.copy(source.up);
    const active = present ? 1 - smooth(touch, touch + brake2, u) * (1 - smooth(launch2 - brake2, launch2, u)) : 1;
    const glide = butterfly2 ? loose * spec.glide * smooth(0.21, 0.94, Math.cos(2 * a + phase3 + 0.48)) : 0;
    const bask = model.key === "common-blue" ? blueFold((u - touch - brake2) / (launch2 - touch - 2 * brake2)) : butterfly2 ? spec.rest + spec.breathe * Math.sin(t * (0.78 + 0.2 * spec.stroke[0]) + phase3) : spec.rest;
    pose.pitch = loose * (0.19 * s + (butterfly2 ? 0.086 : 0.04) * Math.sin(wave)) + (mason ? 0.446 : 0.553) * lift;
    pose.bank = loose * (0.13 + 0.17 * Math.sin(a + 0.61) + 0.4 * weave * Math.cos(wave));
    pose.flight = active * (1 - glide);
    pose.wingAngle = mix(bask, butterfly2 ? 0.39 - 0.26 * glide : 0.09, active);
    pose.wingSweep = active * (butterfly2 ? 0.066 + 0.052 * c : fly2 ? 0.73 : mason ? 0.33 : 0.22);
    pose.probe = present ? smooth(touch + 0.012, touch + brake2 + 0.023, u) * (1 - smooth(launch2 - brake2 - 0.016, launch2 - 5e-3, u)) : 0;
    if (!present) {
      const angle = 2.84 * t + phase3;
      offset(pose.position, home, -arc * 0.76 + arc * 0.38 * Math.sin(angle), 0.065 + spec.height * 0.52 + 0.012 * Math.cos(2 * angle), 0.044 * Math.cos(angle));
      heading.copy(home.forward).multiplyScalar(Math.cos(angle)).addScaledVector(home.across, -Math.sin(angle));
      pose.bank = 0.18 * Math.sin(angle);
      pose.pitch = 0.065 * Math.cos(2 * angle);
    }
    const elapsed = t - changed, blend = smooth(0, present ? 1.13 : 0.68, elapsed);
    if (blend < 1) {
      const spin = present ? smooth(0.72, 1, blend) : 1;
      pose.position.lerpVectors(previous.position, pose.position, blend).addScaledVector(previous.up, Math.sin(Math.PI * blend) * (present ? 0.045 : 0.038));
      pose.up.lerpVectors(previous.up, source.up, blend);
      if (pose.up.lengthSq() < 1e-10) pose.up.copy(source.up);
      heading.lerpVectors(previous.forward, heading, blend);
      pose.pitch = mix(previous.pitch, pose.pitch, blend);
      pose.bank = mix(previous.bank, pose.bank, blend);
      const brakeIn = smooth(0, 0.13, elapsed);
      pose.flight = present ? mix(mix(previous.flight, 1, brakeIn), pose.flight, spin) : mix(previous.flight, pose.flight, brakeIn);
      pose.wingAngle = mix(previous.wingAngle, pose.wingAngle, present ? blend : brakeIn);
      pose.wingSweep = mix(previous.wingSweep, pose.wingSweep, present ? blend : brakeIn);
      pose.probe = mix(previous.probe, pose.probe, present ? spin : brakeIn);
    }
    orient(pose, pose.up, heading);
    pose.landed = seated && blend === 1;
    pose.seconds = t;
    pose.state = !present ? "escape" : pose.landed ? "landed" : u < 0.5 ? "approach" : "takeoff";
    pose.action = !present ? "Departing" : blend < 1 ? "Returning" : pose.landed ? active > 0.01 ? u < 0.5 ? "Braking" : "Opening wings" : fly2 ? "Resting" : butterfly2 && bask > 1.17 ? "Wings folded" : butterfly2 && bask < 0.28 ? "Basking" : "Feeding" : glide > 0.47 ? "Gliding" : fly2 ? "Darting" : u < 0.5 ? "Approach" : "Takeoff";
    return pose;
  }
  visit.reset = () => {
    last = changed = -Infinity;
    present = null;
  };
  return visit;
}
function hornet({ home, perch, phase: phase3 }) {
  const pose = {
    ...makeFrame(),
    phase: phase3,
    flight: 1,
    stroke: [8.62, 0.46, 0.26, 0.44],
    wingAngle: 0.13,
    wingSweep: 0.26,
    wingRoll: 0,
    state: "patrol"
  };
  const heading = new Vector38();
  return (frame) => {
    const t = frame.seconds, a = TAU * t / 4.62 + phase3;
    const theta = a + 0.36 * Math.sin(2 * a), s = Math.sin(theta), c = Math.cos(theta);
    const socket = perch?.(frame) || home;
    offset(pose.position, socket, 0.19 * s, 0.092 + 0.028 * Math.cos(2 * theta) + 6e-3 * Math.sin(5 * theta), 0.066 * c * (1 + 0.21 * s));
    if (frame.wind) pose.position.addScaledVector(frame.wind, 25e-4 * Math.sin(2 * t + phase3));
    heading.copy(socket.forward).multiplyScalar(0.19 * c).addScaledVector(socket.across, 0.066 * (-s + 0.21 * Math.cos(2 * theta)));
    orient(pose, socket.up, heading);
    pose.seconds = t;
    pose.bank = -0.14 - 0.32 * s * s;
    pose.pitch = clamp((-0.056 * Math.sin(2 * theta) + 0.03 * Math.cos(5 * theta)) / heading.length() * 0.43, -0.27, 0.27);
    pose.action = Math.abs(c) < 0.31 ? "Inspecting" : "Patrolling";
    return pose;
  };
}
function localFlight(options) {
  const { key } = options.model;
  if (key === "european-hornet") return hornet(options);
  return circuits[key] ? circuit(options, circuits[key]) : null;
}

// ../../maxliebscher/animajs/src/field-walk.js
import { Vector2 as Vector22, Vector3 as Vector39 } from "three";

// ../../maxliebscher/animajs/src/insect-stride-tracks.js
var desertAnt = Object.freeze({
  cycleSeconds: 0.10991,
  meanDuty: 0.62681,
  duty: Object.freeze([0.524, 0.524, 0.627, 0.627, 0.542, 0.542]),
  phaseOffsets: Object.freeze([0, 0.5, 0.5, 0, 0, 0.5]),
  strideBodyLengths: 0.99,
  clearanceStrideRatio: 0.996 / 9.66,
  stanceSweepBodyLengths: Object.freeze([0.519, 0.519, 0.648, 0.648, 0.536, 0.536]),
  // Wöhrl `p5l` column 36, rows 54–99; progress and height are thousandths.
  swingCurve: Object.freeze([
    Object.freeze([0, 0]),
    Object.freeze([37, 0]),
    Object.freeze([105, 0]),
    Object.freeze([165, 11]),
    Object.freeze([316, 301]),
    Object.freeze([525, 747]),
    Object.freeze([744, 1e3]),
    Object.freeze([907, 685]),
    Object.freeze([1e3, 0])
  ])
});
var cockroach = Object.freeze({
  cycleSeconds: 0.334,
  // Three stance windows are extended by 11–17 ms where digitised
  // onsets leave two legs bearing weight. Stop at the shared overlap.
  pausePhase: 0.545,
  duty: Object.freeze([0.55, 0.582, 0.604, 0.55, 0.62, 0.56]),
  phaseOffsets: Object.freeze([0, 0.42, 0.53, 0, 0.13, 0.54]),
  clearanceStrideRatio: 0.4
});
var tracks = Object.freeze({
  ant: desertAnt,
  "garden-ant": desertAnt,
  cockroach
});
function curveValue(track2, phase3, lane) {
  const count = track2.length - 1, p = clamp(phase3) * count;
  const i = Math.min(count - 1, Math.floor(p)), f = p - i;
  const a = track2[i ? i - 1 : 1][lane], b = track2[i][lane], c = track2[i + 1][lane];
  const d = track2[Math.min(count, i + 2)][lane];
  return 1e-3 * (b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))));
}
function insectStrideProfile(key) {
  return tracks[key] ?? null;
}
function sampleInsectStrideTrack(key, cyclePhase, footIndex, out = {}) {
  const profile = tracks[key];
  if (!profile || !Number.isFinite(cyclePhase) || !Number.isInteger(footIndex) || footIndex < 0 || footIndex >= 6) return null;
  const phase3 = mod(cyclePhase - profile.phaseOffsets[footIndex], 1);
  const duty = profile.duty[footIndex];
  const planted = phase3 < duty;
  const rawSwing = planted ? 0 : (phase3 - duty) / (1 - duty);
  out.phase = phase3;
  out.duty = duty;
  out.planted = planted;
  out.stance = planted ? phase3 / duty : 1;
  out.swing = planted ? 0 : profile.swingCurve ? clamp(curveValue(profile.swingCurve, rawSwing, 0)) : smooth(0, 1, rawSwing);
  out.lift = planted ? 0 : profile.swingCurve ? clamp(curveValue(profile.swingCurve, rawSwing, 1)) : Math.sin(Math.PI * rawSwing) ** 2;
  return out;
}

// ../../maxliebscher/animajs/src/insect-leap-tracks.js
var degree = Math.PI / 180;
function leap(height, length, turn, push2, trail3, load, release, extra) {
  return Object.freeze({
    height,
    length,
    turn,
    push: push2,
    trail: trail3,
    load: load * degree,
    release: release * degree,
    time: 2 * Math.sqrt(2 * height / 9.81),
    radius: length / (2 * Math.sin(turn / 2)),
    duty: 0.62,
    ...extra
  });
}
var quarter = Math.PI / 2;
var side = 80 * degree;
var leaps = {
  // Locusta, 1000 fps: a 37 ms push from -2 to 19 degrees. `heel` marks hind
  // toes that belong to the body mesh and act as the hinge of the push.
  locust: leap(0.1, 0.12, side, 0.037, 0, -2, 19, { heel: -9e-3, pause: 2.3, arc: side, rate: 4, stride: 0.0105 }),
  cricket: leap(0.04, 0.052, side * 0.6, 0.037, 0, -2, 19, { heel: -0.011, pause: 1.4, arc: side * 2.2, rate: 3.69, stride: 82e-4 }),
  katydid: leap(0.066, 0.105, quarter, 0.037, 0, -2, 19, { heel: -0.031, pause: 2.1, arc: quarter, rate: 3, stride: 0.0115 }),
  "great-green": leap(0.066, 0.074 * Math.SQRT2, quarter, 0.016, 0.021, -2, 19, { dip: 3e-3, arc: 0, period: 5.21, steps: 12 }),
  // Treehopper: 4 ms from the first hind-leg movement, shallow launch.
  treehopper: leap(65e-4, 0.085, side, 4e-3, 0, 0, 12, { dip: 3e-4, pause: 1.9, arc: side * 0.4, rate: 3.5, stride: 24e-4 }),
  // Elaterid: up from its back, one full pitch and one and a half rolls.
  "click-beetle": leap(0.0766, 0.036, side * 0.5, 92e-5, 0, 0, 0, {
    dip: 3e-4,
    pause: 2.5,
    arc: side * 1.8,
    rate: 3.3,
    stride: 46e-4,
    flip: true,
    girth: 58e-4
  })
};
var insectLeap = (key) => leaps[key] ?? null;
var pushPitch = (spec, u) => spec.load + (spec.release - spec.load) * clamp(u) ** 2;
function cruise(u, r) {
  u = clamp(u);
  return u < r ? u * u / (2 * r * (1 - r)) : u > 1 - r ? 1 - (1 - u) ** 2 / (2 * r * (1 - r)) : (u - 0.5 * r) / (1 - r);
}
var turnOver = (s) => Math.PI * smooth(-1.72, -1.24, -s);
var tuckLegs = (s) => smooth(-1.86, -1.52, -s);

// ../../maxliebscher/animajs/src/insect-swim-tracks.js
var degree2 = Math.PI / 180;
var skateStroke = Object.freeze({ thrust: 0.061, cycle: 0.156, strokes: 3, bout: 1.25, laps: 5, drag: 0.25 });
function skateFemur(time) {
  const { thrust, cycle: cycle2, strokes: strokes2 } = skateStroke, u = time < strokes2 * cycle2 ? mod(time, cycle2) : cycle2;
  return degree2 * (56.4 + 64.3 * (smooth(0, thrust, u) - smooth(thrust, cycle2, u)));
}
function pushed(time) {
  const { thrust, drag } = skateStroke, t = clamp(time, 0, thrust), gain = drag / thrust;
  const v7 = gain * (1 - Math.exp(-t / drag));
  return t / thrust - v7 + (time > thrust ? v7 * (1 - Math.exp((thrust - time) / drag)) : 0);
}
function skateTravel(time) {
  const { strokes: strokes2, cycle: cycle2, bout } = skateStroke;
  let now = 0, all = 0;
  for (let i = 0; i < strokes2; i++) {
    now += pushed(time - i * cycle2);
    all += pushed(bout - i * cycle2);
  }
  return now / all;
}
var femur = [[94], [109], [132], [144], [140], [134], [121], [106], [95], [89]];
var dive = Object.freeze({ cycle: 0.272, power: 0.47, speed: 0.0874 });
var diveFemur = (u) => degree2 * readTrack(femur, mod(u, 1), 0, true);
function diveFold(u) {
  const p = mod(u - dive.power, 1);
  return p < 1 - dive.power ? Math.sin(Math.PI * (p / (1 - dive.power)) ** 1.37) ** 2 : 0;
}
function diveSurge(u) {
  const a = TAU * (u - 0.6 * dive.power);
  return dive.cycle / TAU * (0.41 * Math.sin(a) + 0.0325 * Math.sin(2 * a));
}

// ../../maxliebscher/animajs/src/field-walk.js
function route(period, steps, stops, rest, x, z, weave, lift, duty) {
  return { period, steps, stops, rest, x, z, weave, lift, duty };
}
var routes = {
  ladybird: route(10.2, 32, 4, 0.18, 0.012, 17e-4, 0, 46e-5, 0.65),
  "rose-chafer": route(11.9, 24, 3, 0.26, 0.013, 26e-4, 0, 73e-5, 0.66),
  "european-stag": route(14.8, 36, 3, 0.12, 0.067, 0.047, 0.09, 31e-4, 0.69),
  firebug: route(9.8, 40, 4, 0.21, 0.019, 0.012, 0.094, 58e-5, 0.64),
  "garden-ant": route(5.85, 30, 3, 0.094, 0.011, 38e-4, 0.28, 29e-5, 0.61),
  "common-earwig": route(10.3, 42, 3, 0.24, 0.024, 0.014, 0.122, 75e-5, 0.61),
  earwig: route(8.6, 32, 4, 0.18, 0.038, 0.021, 0.14, 12e-4, 0.62),
  cockroach: route(8.25, 36, 3, 0.28, 0.041, 0.011, 0.068, 65e-5, 0.58)
};
function footprint(out, x, z, yaw, foot) {
  if (foot) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    x += c * foot.x - s * foot.z;
    z += s * foot.x + c * foot.z;
  }
  out.set(x, z);
  return yaw;
}
function path(spec, step2, out, foot) {
  const a = TAU * step2 / spec.steps, s = Math.sin(a), c = Math.cos(a);
  if (!spec.weave) {
    const e = spec.z / spec.x;
    const yaw2 = Math.atan2(e * s, c * (e + 1.5 * c * c));
    return footprint(out, spec.x * s * (e + 1.5 - 0.5 * s * s), -spec.z * c, yaw2, foot);
  }
  const b = 2 * a + 0.38, k = spec.weave;
  const x = spec.x * (s + 0.21 * k * Math.sin(3 * a));
  const z = spec.z * (-c + k * Math.sin(b));
  const yaw = Math.atan2(spec.z * (s + 2 * k * Math.cos(b)), spec.x * (c + 0.63 * k * Math.cos(3 * a)));
  return footprint(out, x, z, yaw, foot);
}
function pathLength(spec) {
  const point2 = new Vector22(), first = new Vector22(), last = new Vector22();
  const samples = 256;
  path(spec, 0, first);
  last.copy(first);
  let length = 0;
  for (let i = 1; i <= samples; i++) {
    path(spec, spec.steps * i / samples, point2);
    length += point2.distanceTo(last);
    last.copy(point2);
  }
  return length;
}
function measuredRoute(base, profile, model) {
  const spec = { ...base };
  let stepLength = pathLength(spec) / spec.steps;
  if (Number.isFinite(profile.strideBodyLengths) && model.span > 0) {
    const loopLength = stepLength * spec.steps;
    stepLength = profile.strideBodyLengths * model.span;
    const steps = Math.max(spec.stops, Math.round(loopLength / stepLength / spec.stops) * spec.stops);
    const scale = steps * stepLength / loopLength;
    spec.steps = steps;
    spec.x *= scale;
    spec.z *= scale;
  }
  spec.period = profile.cycleSeconds * spec.steps / (1 - spec.rest);
  spec.lift = stepLength * profile.clearanceStrideRatio;
  return spec;
}
function hopRoute(key) {
  const leap2 = insectLeap(key);
  if (!leap2) return null;
  const { radius: r, turn, arc, time, length } = leap2;
  const spec = { ...leap2, advance: turn + arc, launch: 4 * leap2.height / time, run: length / time, from: 0.61, to: 2.95 };
  if (arc) {
    const point2 = new Vector22(), last = new Vector22();
    spec.reach = r * 2 * Math.sin(arc / 2) * 0.38;
    spec.steps = 1;
    hopStep(spec, 0, 0, last);
    let distance = 0;
    for (let i = 1; i <= 64; i++) {
      hopStep(spec, 0, i / 64, point2, null, i / 64);
      distance += point2.distanceTo(last);
      last.copy(point2);
    }
    spec.steps = Math.max(3, Math.round(distance / spec.stride + 0.7));
    spec.from = time + 0.42;
    spec.to = spec.from + (spec.steps + 1) / spec.rate;
    spec.period = spec.to + spec.pause;
  }
  return spec;
}
function hopStep(spec, index, step2, out, foot, along) {
  const { radius: r, turn, arc, advance: advance2, steps, reach: reach2 } = spec, a = index * advance2 + turn;
  if (!arc) return footprint(out, r * Math.sin(a), -r * Math.cos(a), a + turn * (smooth(0.35, steps - 0.35, step2) - 0.5), foot);
  const u = along ?? cruise((step2 - 0.35) / (steps - 0.7), 0.8 / steps), v7 = 1 - u, b = a + arc;
  const h = a - 0.5 * turn, k = b + 0.5 * turn, c1 = reach2 * Math.cos(h), s1 = reach2 * Math.sin(h), c2 = reach2 * Math.cos(k), s2 = reach2 * Math.sin(k);
  const x0 = r * Math.sin(a), z0 = -r * Math.cos(a), dx = r * Math.sin(b) - x0, dz = -r * Math.cos(b) - z0;
  const f = 3 * v7 * v7 * u, g = 3 * v7 * u * u, e = g + u * u * u;
  const p = 3 * v7 * (1 - 3 * u), q = 3 * u * (2 - 3 * u), w = 6 * u * v7;
  return footprint(
    out,
    x0 + f * c1 + e * dx - g * c2,
    z0 + f * s1 + e * dz - g * s2,
    Math.atan2(p * s1 + w * dz - q * s2, p * c1 + w * dx - q * c2),
    foot
  );
}
function hop(pose, spec, t, phase3) {
  const { period, time, push: push2, trail: trail3, dip: dip2 = 0, steps, from, to, launch: launch2, run: run3, heel: heel2, flip, release } = spec;
  const cycle2 = (t - 1.04) / period + phase3 / TAU;
  const index = Math.floor(cycle2), elapsed = (cycle2 - index) * period;
  const left = period - elapsed, since = elapsed - time, q = clamp(elapsed / time);
  pose.leapIndex = index;
  pose.airTime = q;
  pose.surge = pose.shift = pose.bank = pose.pitch = pose.rise = pose.loose = pose.tuck = 0;
  pose.hinge = heel2 == null ? 0 : 1;
  if (since < 0) {
    const angle = index * spec.advance;
    pose.state = "jump";
    pose.action = "Jumping";
    pose.rise = 0.5 * 9.81 * elapsed * (time - elapsed);
    if (flip) {
      pose.bank = Math.PI * (1 + 3 * q);
      pose.pitch = TAU * q;
      pose.shift = turnOver(0) * 0.9 * spec.girth * (1 - q);
      pose.tuck = 1 - smooth(0.7, 0.97, q);
    } else pose.pitch = elapsed < trail3 ? pushPitch(spec, (push2 + elapsed) / (push2 + trail3)) : release * (1 - smooth(trail3, 0.87 * time, elapsed));
    pose.hinge *= 1 - smooth(0, 0.42, q);
    for (const foot of pose.feet) {
      foot.planted = false;
      foot.lift = pose.rise + 28e-4 * Math.sin(Math.PI * q);
    }
    return angle + 0.5 * spec.turn;
  }
  if (dip2) {
    const fade = dip2 * Math.E / launch2, sink = since * Math.exp(-since / fade);
    pose.rise = -launch2 * sink;
    pose.surge = run3 * sink;
    if (flip) {
      const spin = since * Math.exp(-since / 7e-3);
      pose.pitch = TAU / time * spin;
      pose.bank = 1.5 * TAU / time * spin;
    }
  }
  if (!flip) pose.pitch -= 0.045 * since / 0.026 * Math.exp(1 - since / 0.026);
  const step2 = steps * (spec.arc ? cruise((elapsed - from) / (to - from), 1 / (steps + 1)) : smooth(from, to, elapsed));
  const yaw = hopStep(spec, index, step2, pose.uv);
  pose.state = "walk";
  pose.action = step2 > 0 && step2 < steps ? spec.arc ? "Walking" : "Turning" : "Resting";
  if (flip) {
    const roll = turnOver(left);
    pose.tuck = pose.loose = tuckLegs(left);
    pose.bank += roll;
    pose.shift = roll * 0.9 * spec.girth;
    if (pose.tuck) pose.action = roll < Math.PI ? "Turning over" : "Latched";
  } else {
    const down = left > push2 ? smooth(-push2 - 0.33, -push2, -left) : 1;
    if (down) pose.action = left > push2 ? "Crouching" : "Pushing off";
    if (left > push2) pose.pitch += spec.load * down;
    else {
      pose.pitch += pushPitch(spec, (push2 - left) / (push2 + trail3));
      if (heel2 != null) pose.loose = smooth(-push2, -0.35 * push2, -left);
    }
    const coil = down * (left > push2 ? 1 : 1 - (1 - left / push2) ** 4);
    pose.rise -= dip2 * coil;
    pose.surge -= dip2 * 0.45 * coil;
  }
  for (const foot of pose.feet) {
    const u = mod(step2 + 0.5 * foot.tripod + 0.05, 1), lock = step2 + 0.5 * spec.duty - u;
    hopStep(spec, index, lock, foot.uv, foot);
    foot.planted = u < spec.duty;
    foot.lift = 0;
    if (!foot.planted) {
      const swing = (u - spec.duty) / (1 - spec.duty);
      hopStep(spec, index, lock + 1, pose.next, foot);
      foot.uv.lerp(pose.next, smooth(0, 1, swing));
      foot.lift = (spec.arc ? 0.13 * spec.stride : 15e-4) * Math.sin(Math.PI * swing) ** 2;
    }
    if (pose.loose) foot.planted = false;
  }
  return yaw;
}
function skate(pose, t, phase3) {
  const { thrust, cycle: cycle2, strokes: strokes2, bout, laps } = skateStroke;
  const clock = t / bout + phase3 / TAU, n2 = Math.floor(clock), u = (clock - n2) * bout;
  const a = TAU * (n2 + skateTravel(u)) / laps + phase3;
  const s = Math.sin(a), c = Math.cos(a), b = 2 * a - 0.27;
  const x = 0.084 * s, z = -0.049 * c + 0.012 * Math.sin(b);
  const yaw = footprint(pose.uv, x, z, Math.atan2(0.049 * s + 0.024 * Math.cos(b), 0.084 * c));
  pose.state = "skimming";
  pose.action = u < strokes2 * cycle2 && mod(u, cycle2) < thrust ? "Rowing" : "Gliding";
  pose.rise = 0;
  const sweep2 = skateFemur(u) + 0.1;
  for (const foot of pose.feet) {
    if (foot.row === 1) {
      const { hip, length } = foot;
      pose.local.x = hip.x + length * Math.cos(sweep2);
      pose.local.z = hip.z + Math.sign(foot.z) * length * Math.sin(sweep2);
      footprint(foot.uv, x, z, yaw, pose.local);
    } else footprint(foot.uv, x, z, yaw, foot);
    foot.planted = true;
    foot.lift = 0;
  }
  return yaw;
}
function stride(pose, spec, t, phase3, fast, profile, profileKey, trackSample) {
  const clock = (t / spec.period + phase3 / TAU) * spec.stops, progress2 = mod(clock, 1);
  const u = clamp(progress2 / (1 - spec.rest));
  const step2 = (Math.floor(clock) + smooth(0, 1, u)) * spec.steps / spec.stops;
  const yaw = path(spec, step2, pose.uv);
  pose.state = fast ? "scurry" : "walk";
  pose.action = u === 1 ? "Pausing" : fast ? "Running" : "Walking";
  pose.rise = spec.lift * 0.085 * Math.sin(2 * TAU * step2) * Math.sin(Math.PI * u);
  for (let i = 0; i < pose.feet.length; i++) {
    const foot = pose.feet[i];
    let beat, duty, planted, swing, lift;
    if (profile) {
      sampleInsectStrideTrack(profileKey, step2 + (profile.pausePhase ?? 0), i, trackSample);
      beat = trackSample.phase;
      duty = trackSample.duty;
      planted = trackSample.planted;
      swing = trackSample.swing;
      lift = trackSample.lift;
    } else {
      beat = mod(step2 + 0.5 * foot.tripod + 0.035, 1);
      duty = spec.duty;
      planted = beat < duty;
    }
    const anchor2 = step2 + duty * 0.5 - beat;
    path(spec, anchor2, foot.uv, foot);
    foot.planted = planted;
    foot.lift = 0;
    if (!foot.planted) {
      if (!profile) swing = (beat - duty) / (1 - duty);
      path(spec, anchor2 + 1, pose.next, foot);
      foot.uv.lerp(pose.next, profile ? swing : smooth(0, 1, swing));
      foot.lift = spec.lift * (profile ? lift : Math.sin(Math.PI * swing) ** 2);
    }
  }
  return yaw;
}
function fieldWalk({ model, ground: ground2, water: water3, perch, perchSurface, phase: phase3 }) {
  const profile = insectStrideProfile(model.key);
  const route3 = routes[model.key];
  const spec = route3 && profile ? measuredRoute(route3, profile, model) : route3;
  const hops = hopRoute(model.key);
  const leaf = model.motion === "leaf", surface = model.motion === "skate";
  const fast = model.motion === "scurry" || model.motion === "trail";
  const base = makeFrame(), sample2 = makeFrame(), heading = new Vector39(), support = new Vector39();
  const landing = makeFrame(), body = makeFrame(), guide = new Vector39(), target = new Vector39();
  const trackSample = {};
  const pose = {
    ...makeFrame(),
    phase: phase3,
    flight: 0,
    bank: 0,
    pitch: 0,
    glow: 0,
    uv: new Vector22(),
    next: new Vector22(),
    local: { x: 0, z: 0 }
  };
  const fronts = model.feet.map((foot) => foot[0]).sort((a, b) => b - a);
  pose.feet = model.feet.map(([x, y, z], i) => {
    const joint = model.joints?.[i], row = joint?.row ?? fronts.indexOf(x) >> 1;
    const hip = model.parts?.find((p) => p.limb === i)?.pivot;
    const straight = joint && surface ? guide.fromArray(joint.knee).distanceTo(hip) + guide.distanceTo(target.fromArray(joint.ankle)) + 0.93 * target.distanceTo(guide.set(x, y, z)) : hip && Math.hypot(x - hip.x, z - hip.z);
    return {
      x,
      y,
      z,
      row,
      hip,
      length: straight,
      tripod: (row + Number(z > 0)) % 2,
      position: new Vector39(),
      start: new Vector39(),
      up: new Vector39(),
      uv: new Vector22(),
      planted: true,
      lift: 0
    };
  });
  const site = leaf ? perchSurface : surface ? water3 : ground2;
  let socket = null;
  function at2(uv, t, out) {
    if (site) site.sample(uv.x, uv.y, t, out);
    else {
      offset(out.position, socket, uv.x, 0, uv.y);
      out.forward.copy(socket.forward);
      out.up.copy(socket.up);
      out.across.copy(socket.across);
    }
  }
  function place() {
    const { surge, shift, hinge, pitch } = pose;
    pose.position.addScaledVector(pose.forward, surge).addScaledVector(pose.across, shift);
    if (hinge) {
      const c = 1 - Math.cos(pitch), s = Math.sin(pitch), { heel: heel2 } = hops;
      pose.position.addScaledVector(pose.forward, hinge * (heel2 * c + model.foot * s)).addScaledVector(pose.up, hinge * (model.foot * c - heel2 * s));
    }
    orient(body, pose.up, pose.forward, pose.bank, pitch);
    body.position.copy(pose.position);
  }
  function aim2(f, dx = 0, dy = 0) {
    offset(target, body, f.x + dx, f.y + dy, f.z);
    if (!pose.tuck) return;
    const { hip } = f, l = Math.hypot(f.x - hip.x, f.y - hip.y, f.z - hip.z);
    offset(support, body, hip.x - 0.86 * l, hip.y - 0.4 * l, hip.z * (1 + 0.3 * l / Math.abs(hip.z)));
    target.lerp(support, pose.tuck);
  }
  function leap2(t, yaw) {
    const q = pose.airTime, index = pose.leapIndex, uv = pose.next;
    for (let k = 0; k < 2; k++) {
      const end = k ? landing : base;
      hopStep(hops, index + k - 1, k ? 0 : hops.steps, uv);
      at2(uv, t, end);
      let rise2 = 0;
      for (const foot of pose.feet) {
        hopStep(hops, index + k - 1, k ? 0 : hops.steps, uv, foot);
        at2(uv, t, sample2);
        if (k) foot.position.lerp(sample2.position, q);
        else {
          foot.position.copy(sample2.position);
          foot.start.copy(sample2.position);
        }
        rise2 += support.subVectors(sample2.position, end.position).dot(end.up);
      }
      const limit = Math.abs(model.foot) * 0.25;
      end.position.addScaledVector(end.up, -model.foot + clamp(rise2 / pose.feet.length, -limit, limit));
    }
    guide.lerpVectors(base.up, landing.up, 0.5).normalize();
    pose.position.lerpVectors(base.position, landing.position, q).addScaledVector(guide, pose.rise);
    heading.copy(base.forward).lerp(landing.forward, q).multiplyScalar(Math.cos(yaw)).addScaledVector(base.across, (1 - q) * Math.sin(yaw)).addScaledVector(landing.across, q * Math.sin(yaw));
    orient(pose, support.lerpVectors(base.up, landing.up, q), heading);
    place();
    const { heel: heel2, flip, trail: trail3, time } = hops, elapsed = q * time;
    const down = 1 - smooth(flip ? 0.985 : 0.81, 1, q), lift = smooth(0, 0.19, q) * down;
    const tuck = heel2 == null && !flip ? lift : down;
    const swept = smooth(0.02, 0.1, q) * (1 - smooth(0.2, 0.62, q)), scale = Math.abs(model.foot) / 0.01;
    const drag = trail3 ? 1 - smooth(0.8 * trail3, 1.5 * trail3, elapsed) : 0;
    for (const f of pose.feet) {
      const hind = f.row === 2;
      aim2(f, scale * (hind ? (model.joints ? -0.012 : -3e-3) * swept : 14e-4 * (lift - 3 * swept)), scale * (24e-4 * lift - (hind ? 3e-3 * swept : 0)));
      support.copy(f.position).addScaledVector(guide, pose.rise).lerp(target, hind && trail3 ? down : tuck);
      if (hind && drag) f.position.lerpVectors(support, f.start, drag);
      else f.position.copy(support);
      f.up.copy(body.up);
    }
    return pose;
  }
  return (frame) => {
    if (leaf && !(socket = perch(frame))) return null;
    const t = pose.seconds = frame.seconds;
    const yaw = surface ? skate(pose, t, phase3) : spec ? stride(pose, spec, t, phase3, fast, profile, model.key, trackSample) : hop(pose, hops, t, phase3);
    if (pose.state === "jump") return leap2(t, yaw);
    at2(pose.uv, t, base);
    if (leaf && site) orient(base, socket.up, socket.forward);
    heading.copy(base.forward).multiplyScalar(Math.cos(yaw)).addScaledVector(base.across, Math.sin(yaw));
    orient(pose, base.up, heading);
    let rise2 = 0;
    for (const foot of pose.feet) {
      at2(foot.uv, t, sample2);
      foot.position.copy(sample2.position).addScaledVector(sample2.up, foot.lift);
      foot.up.copy(sample2.up);
      rise2 += support.subVectors(sample2.position, base.position).dot(base.up);
    }
    const limit = Math.abs(model.foot) * 0.25;
    pose.position.copy(base.position).addScaledVector(base.up, -model.foot + pose.rise + clamp(rise2 / pose.feet.length, -limit, limit));
    if (hops) {
      if (hops.flip) {
        const a = pose.bank;
        pose.position.addScaledVector(base.up, Math.hypot(model.foot * Math.cos(a), hops.girth * Math.sin(a)) + model.foot);
      }
      place();
      if (pose.loose) for (const foot of pose.feet) {
        aim2(foot);
        foot.position.lerp(target, pose.loose);
        foot.up.copy(body.up);
      }
    }
    return pose;
  };
}

// ../../maxliebscher/animajs/src/field.js
var beats = {
  flutter: [3.65, 0.72, 0.16, 0],
  silk: [5.45, 0.51, 0.28, 0],
  forage: [9.44, 0.53, 0.23, 0.72],
  search: [8.14, 0.41, 0.28, 0.43],
  patrol: [8.24, 0.48, 0.31, 0.47],
  dart: [9.81, 0.44, 0, 0],
  lace: [5.31, 0.45, 0.44, 0],
  drift: [8.54, 0.46, 0, 0],
  sally: [10.1, 0.48, 0, 0]
};
var dwell = /* @__PURE__ */ new Set(["sway", "stalk", "roost", "leaf"]);
var restingAngles = { "monarch-butterfly": 0.77, swallowtail: 0.82, "dead-leaf-butterfly": 1.43 };
var keySeed = (key) => [...key].reduce((n2, c) => n2 * 31 + c.charCodeAt(0) >>> 0, 41) / 4294967296;
function wings(pose, model, motion) {
  const f = pose.flight;
  pose.stroke = beats[motion];
  pose.wingSweep = 0;
  pose.wingAngle = f * 0.11;
  pose.wingRoll = 0;
  if (motion === "flutter") {
    const spread = restingAngles[model.key] ?? 0;
    const folded = model.key === "dead-leaf-butterfly" ? 0 : model.key === "brimstone" ? 1.21 : spread ? 0.31 : 0.22 + 0.15 * Math.sin(2.4 * pose.seconds);
    pose.wingAngle = (0.36 - spread) * f + (1 - f) * folded;
    pose.wingSweep = f * 0.15;
  } else if (motion === "silk") {
    pose.wingAngle = 0.08 + 0.32 * f;
  } else if (motion === "lace") {
    pose.wingSweep = 1.12 * f;
    pose.wingRoll = 1.1 * f;
  } else if (motion === "sally" || motion === "dart" || motion === "drift") {
    pose.wingSweep = f * (model.key === "crane-fly" ? 0.23 : 0.68);
  }
  return pose;
}
function airborne({ model, home, flower, perch, phase: phase3 }, motion) {
  const seed = keySeed(model.key), period = 5.8 + 1.85 * seed;
  const bloom = motion === "flutter" || motion === "forage";
  if (bloom || motion === "sally" || motion === "lace" || motion === "silk") {
    const visit = makeBumblebee({ model, home, flower: bloom ? flower : perch, phase: phase3, period });
    const approach = (frame) => {
      const pose2 = visit(frame);
      if (!pose2.landed && motion === "flutter") {
        pose2.position.addScaledVector(pose2.up, 9e-3 * pose2.flight * Math.sin(9 * frame.seconds + phase3));
      }
      return wings(pose2, model, motion);
    };
    approach.reset = visit.reset;
    return approach;
  }
  const pose = { ...makeFrame(), phase: phase3, flight: 1 }, heading = new Vector310();
  return (frame) => {
    const t = frame.seconds, a = TAU * t / period + phase3, target = perch?.(frame) || home;
    const dart3 = motion === "dart", searching = motion === "search";
    const s = dart3 ? smooth(0, 0.32, Math.sin(1.7 * a)) : 0.5 + 0.5 * Math.sin(a);
    const length = motion === "patrol" ? 0.24 : searching ? 0.046 : dart3 ? 0.105 : 0.062;
    offset(
      pose.position,
      target,
      -0.5 * length + length * s,
      (searching ? 0.044 : 0.067) + 0.012 * Math.sin(a * 2.7 + seed) + 3e-3 * Math.sin(6.7 * t),
      -0.028 + 0.056 * Math.sin(a * 1.5 + 1.4) + (dart3 ? 0 : 8e-3 * Math.cos(5.2 * t))
    );
    if (frame.wind) pose.position.addScaledVector(frame.wind, 3e-3 * Math.sin(2.4 * t + phase3));
    heading.copy(target.forward).multiplyScalar(Math.cos(a) + 0.27).addScaledVector(target.across, 0.53 * Math.sin(a) + 0.17 * Math.cos(1.7 * t));
    orient(pose, target.up, heading);
    pose.seconds = t;
    pose.pitch = searching ? 0.28 : 0.1 * Math.sin(4.4 * t);
    pose.bank = 0.21 * Math.sin(a + 0.6);
    pose.state = searching ? "search" : dart3 && s > 0 && s < 1 ? "dart" : motion === "patrol" ? "patrol" : "hover";
    return wings(pose, model, motion);
  };
}
function crawler({ model, ground: ground2, perch, phase: phase3 }, motion) {
  const leaf = dwell.has(motion);
  const seed = keySeed(model.key), span = model.span;
  const pose = { ...makeFrame(), phase: phase3, flight: 0, pitch: 0, bank: 0 };
  const base = makeFrame(), frame = makeFrame(), origin = new Vector23(), local = new Vector23();
  const heading = new Vector310();
  const rapid = motion === "trail" || motion === "scurry";
  const cycles2 = (rapid ? 5.7 : 2.82) + 1.6 * seed;
  const loop = (rapid ? 5.3 : 10.1) + seed * 3.6;
  const radius = clamp(span * (rapid ? 2.7 : 1.27), 0.012, 0.065);
  const parts = model.parts.filter((p) => p.limb != null).sort((a, b) => a.limb - b.limb);
  if (parts.length) {
    const byX = [...parts].sort((a, b) => b.pivot.x - a.pivot.x);
    pose.feet = parts.map((p) => {
      const [x, y, z] = model.feet[p.limb];
      return {
        x,
        y,
        z,
        position: new Vector310(),
        up: new Vector310(),
        lift: 0,
        planted: false,
        tripod: (Math.floor(byX.indexOf(p) / 2) + Number(z > 0)) % 2,
        uv: new Vector23()
      };
    });
  }
  function chart(t, out, foot) {
    const a = TAU * t / loop + phase3;
    let x, z, yaw;
    if (leaf) {
      const travel3 = motion === "leaf" ? 0.013 : motion === "stalk" ? 4e-3 : 0;
      x = travel3 * Math.sin(a);
      z = 0;
      yaw = (motion === "sway" ? 0.095 : 0.046) * Math.sin(2 * a + seed);
    } else {
      const speed = motion === "tucked" ? 0.03 : 1;
      const angle = speed * (a + (rapid ? 0.21 : 0.08) * Math.sin(3 * a + 0.2));
      const stretch2 = motion === "trail" ? 0.48 : 0.81;
      x = radius * Math.sin(angle);
      z = -stretch2 * radius * Math.cos(angle);
      yaw = Math.atan2(stretch2 * Math.sin(angle), Math.cos(angle));
    }
    if (foot) {
      x += Math.cos(yaw) * foot.x - Math.sin(yaw) * foot.z;
      z += Math.sin(yaw) * foot.x + Math.cos(yaw) * foot.z;
    }
    out.set(x, z);
    return yaw;
  }
  return (input) => {
    const t = input.seconds;
    const socket = leaf ? perch(input) : null;
    if (leaf && !socket) return null;
    const yaw = chart(t, origin);
    if (leaf) {
      orient(base, socket.up, socket.forward);
      offset(base.position, socket, origin.x, 0, origin.y);
    } else ground2.sample(origin.x, origin.y, t, base);
    heading.copy(base.forward).multiplyScalar(Math.cos(yaw)).addScaledVector(base.across, Math.sin(yaw));
    orient(pose, base.up, heading);
    const sway = motion === "sway" || motion === "roost" || motion === "stalk";
    pose.position.copy(base.position).addScaledVector(base.up, -model.foot);
    pose.bank = sway ? 0.043 * Math.sin(3 * t + phase3) : 0;
    pose.seconds = t;
    pose.glow = motion === "glow" ? (0.5 + 0.5 * Math.sin(5.6 * t + phase3)) ** 4 : 0;
    pose.state = motion === "glow" ? "glow" : sway || motion === "tucked" ? "landed" : rapid ? "scurry" : "walk";
    for (const f of pose.feet || []) {
      const beat = mod(cycles2 * t + 0.5 * f.tripod + phase3 / TAU, 1);
      const locked = t + (0.31 - beat) / cycles2;
      f.planted = sway || beat < 0.62;
      f.lift = 0;
      if (sway) chart(t, f.uv, f);
      else {
        chart(locked, f.uv, f);
        if (!f.planted) {
          chart(locked + 1 / cycles2, local, f);
          const swing = (beat - 0.62) / 0.38;
          f.uv.lerp(local, smooth(0, 1, swing));
          f.lift = span * 0.043 * Math.sin(Math.PI * swing) ** 2;
        }
      }
      if (leaf) {
        offset(frame.position, socket, f.uv.x, 0, f.uv.y);
        frame.up.copy(socket.up);
      } else ground2.sample(f.uv.x, f.uv.y, t, frame);
      f.position.copy(frame.position).addScaledVector(frame.up, f.lift);
      f.up.copy(frame.up);
    }
    return pose;
  };
}
function swimmer({ model, water: water3, phase: phase3 }) {
  const paddles = model.parts.filter((p) => p.paddle), rowing = paddles.length > 0;
  const seed = keySeed(model.key), span = model.span;
  const cycle2 = rowing ? dive.cycle : TAU / 15, lap = rowing ? 0.474 / dive.speed : (10.1 + 3.6 * seed) / 2.35;
  const pose = { ...makeFrame(), phase: phase3, flight: 0, bank: 0, state: "dive", action: "Swimming" };
  const base = makeFrame(), body = makeFrame(), heading = new Vector310();
  const pull2 = new Quaternion3(), twist = new Quaternion3(), hip = new Vector310(), shaft = new Vector310();
  const vertical = new Vector310(0, 1, 0), fronts = model.feet.map((f) => f[0]).sort((a, b) => b - a);
  if (rowing) pose.transforms = Object.fromEntries(paddles.map((p) => [p.part, new Matrix48()]));
  pose.feet = model.feet.map(([x, y, z], i) => {
    const row = fronts.indexOf(x) >> 1, pivot3 = model.parts.find((p) => p.limb === i).pivot;
    return {
      x,
      y,
      z,
      row,
      pivot: pivot3,
      tripod: (row + Number(z > 0)) % 2,
      angle: Math.atan2(Math.abs(z - pivot3.z), x - pivot3.x),
      length: Math.hypot(x - pivot3.x, y - pivot3.y, z - pivot3.z),
      position: new Vector310(),
      up: new Vector310(),
      uv: new Vector23(),
      lift: 0,
      planted: false
    };
  });
  return ({ seconds: t }) => {
    const beat = t / cycle2 + phase3 / TAU, bob = 1.75 * t + phase3;
    const a = TAU * (t + (rowing ? diveSurge(beat) - diveSurge(phase3 / TAU) : 0)) / lap + 2.35 * phase3;
    const turn = a + 0.21 * Math.sin(2 * a), s = Math.sin(turn), c = Math.cos(turn);
    water3.sample(0.092 * s, 0.055 * c, t, base);
    heading.copy(base.forward).multiplyScalar(0.092 * c).addScaledVector(base.across, -0.055 * s);
    orient(pose, base.up, heading);
    pose.position.copy(base.position).addScaledVector(base.up, -span * (0.34 + 0.28 * Math.sin(bob)));
    pose.pitch = -0.21 * Math.cos(bob);
    pose.seconds = t;
    orient(body, pose.up, pose.forward, 0, pose.pitch);
    body.position.copy(pose.position);
    if (rowing) {
      const back3 = diveFemur(beat) - 1.998, fold = 0.95 * diveFold(beat);
      for (const p of paddles) {
        const side2 = p.paddle;
        hip.set(9e-4, -1e-3, 48e-4 * side2);
        shaft.set(-0.41, -0.13, 0.9 * side2).normalize();
        pull2.setFromAxisAngle(vertical, -side2 * back3).multiply(twist.setFromAxisAngle(shaft, side2 * fold));
        const m = pose.transforms[p.part].makeRotationFromQuaternion(pull2);
        shaft.copy(p.pivot).sub(hip).applyQuaternion(pull2).add(hip);
        m.setPosition(shaft);
      }
    }
    for (const f of pose.feet) {
      let { x, y, z } = f;
      if (!rowing && f.row) {
        const u = TAU * (beat + 0.5 * f.tripod), angle = f.angle - 0.2 * Math.cos(u);
        const drop = f.y - f.pivot.y + 0.14 * f.length * (Math.sin(u) < 0 ? Math.sin(u) ** 2 : 0);
        const reach2 = Math.sqrt(f.length ** 2 - drop ** 2);
        x = f.pivot.x + reach2 * Math.cos(angle);
        y = f.pivot.y + drop;
        z = f.pivot.z + Math.sign(f.z) * reach2 * Math.sin(angle);
      }
      offset(f.position, body, x, y, z);
      f.up.copy(body.up);
      f.uv.set(0.092 * s, 0.055 * c);
    }
    return pose;
  };
}
function makeFieldInsect({ model, phase: phase3 = 0, ...providers } = {}) {
  const entry = insectSpecies[model?.key];
  if (!entry || entry.pack === "core" || !model?.parts || model.motion !== entry.motion) {
    throw new TypeError("Expected an extended catalogue model");
  }
  if (!Number.isFinite(phase3)) throw new TypeError("Expected a finite phase");
  const { motion } = entry;
  const flight2 = !!beats[motion];
  if (flight2 && !providers.home?.position) throw new TypeError("Expected a home frame");
  if ((motion === "flutter" || motion === "forage") && typeof providers.flower !== "function") {
    throw new TypeError("Expected a flower provider");
  }
  if ((dwell.has(motion) || ["silk", "lace", "sally"].includes(motion)) && typeof providers.perch !== "function") {
    throw new TypeError("Expected a perch provider");
  }
  if (!flight2 && !dwell.has(motion)) {
    const surface = motion === "dive" || motion === "skate" ? "water" : "ground";
    if (typeof providers[surface]?.sample !== "function") throw new TypeError("Expected a " + surface + " surface");
  }
  const options = { model, phase: phase3, ...providers };
  if (model.joints || motion === "skate" || insectLeap(model.key)) return fieldWalk(options);
  if (motion === "dive") return swimmer(options);
  return flight2 ? localFlight(options) ?? airborne(options, motion) : crawler(options, motion);
}

// ../../maxliebscher/animajs/src/birds.js
import { Matrix4 as Matrix412, Vector2 as Vector26, Vector3 as Vector315 } from "three";

// ../../maxliebscher/animajs/src/bird-support.js
import { Vector3 as Vector311 } from "three";
var soles = /* @__PURE__ */ new WeakMap();
function soleOf(model) {
  if (soles.has(model)) return soles.get(model);
  const part = model.parts.find((p) => p.part === "feet");
  const points = [], positions = part.geo.getAttribute("position");
  const floor3 = model.foot - part.pivot.y;
  for (let i = 0; i < positions.count; i++) {
    if (positions.getY(i) < 0.8 * floor3) points.push(new Vector311().fromBufferAttribute(positions, i));
  }
  const slope3 = model.anchors.digit && model.anchors.hock[0] > 0.2 * floor3 ? 4 : 0.55;
  const sole = points.filter((p, i) => !points.some((q, j) => j < i && p.distanceToSquared(q) < 1e-14 || q.y + slope3 * Math.hypot(p.x - q.x, p.z - q.z) < p.y));
  soles.set(model, sole);
  return sole;
}
function makeBirdSupport(model, surface) {
  const sole = soleOf(model), sample2 = makeFrame();
  const du = new Vector311(), dv = new Vector311(), u = new Vector311(), v7 = new Vector311();
  const point2 = new Vector311(), delta = new Vector311(), target = new Vector311();
  const epsilon = 1e-4;
  function read(x, z, t, out) {
    if (surface.point) return surface.point(x, z, t, out);
    surface.sample(x, z, t, sample2);
    return out.copy(sample2.position);
  }
  return function plant(pose, t, base, bob = 0) {
    const { forward, up, across, uv } = pose;
    read(uv.x + epsilon, uv.y, t, du).sub(base.position);
    read(uv.x, uv.y + epsilon, t, dv).sub(base.position);
    u.crossVectors(up, dv);
    v7.crossVectors(du, up);
    const det = du.dot(u);
    if (Math.abs(det) < 1e-16) return;
    u.multiplyScalar(epsilon / det);
    v7.multiplyScalar(epsilon / det);
    const rigid = model.anchors.hock && pose.footLift;
    for (let i = 0; i < pose.transforms.feet.length; i++) {
      const leg = pose.transforms.feet[i];
      const m = leg.elements;
      const lift = rigid ? rigid[i] : (1 - m[5]) * (m[13] - model.foot);
      let extent = Infinity, contact = -Infinity;
      for (const toe of sole) {
        target.copy(forward).multiplyScalar(toe.x * m[0] + toe.y * m[4] + toe.z * m[8] + m[12]).addScaledVector(across, toe.x * m[2] + toe.y * m[6] + toe.z * m[10] + m[14]);
        let x = uv.x + target.dot(u), z = uv.y + target.dot(v7);
        for (let i2 = 0; i2 < 3; i2++) {
          read(x, z, t, point2).sub(base.position);
          delta.subVectors(target, point2);
          const dx = delta.dot(u), dz = delta.dot(v7);
          if (dx * dx + dz * dz < 1e-12) break;
          x += dx;
          z += dz;
        }
        const floor3 = point2.dot(up) + model.foot - bob + lift - toe.x * m[1] - toe.z * m[9];
        if (model.anchors.hock) contact = Math.max(contact, floor3 - toe.y * m[5]);
        else extent = Math.min(extent, (floor3 - m[13]) / toe.y);
      }
      if (contact > -Infinity) {
        m[13] = contact;
        if (!rigid) m[5] = 1;
      } else if (extent > 0 && extent < Infinity) m[5] = extent;
    }
  };
}

// ../../maxliebscher/animajs/src/bird-legs.js
import { Matrix4 as Matrix49, Quaternion as Quaternion4, Vector2 as Vector24, Vector3 as Vector312 } from "three";

// ../../maxliebscher/animajs/src/yard-bird-tracks.js
var chicken = [
  [-108, -20, 62],
  [-33, -16, 64],
  [74, 0, 40],
  [118, 9, 11],
  [161, 16, -4],
  [189, 22, -21],
  [181, 19, -30],
  [164, 16, -32],
  [115, 12, -30],
  [64, 6, -27],
  [-3, 2, -22],
  [-65, -2, -18],
  [-134, -4, -16],
  [-198, -11, -10],
  [-250, -20, 2],
  [-239, -25, 26]
];
function chickenStep(cycle2, lane) {
  return readTrack(chicken, mod(cycle2 * 2, 1), lane, true) * 0.1;
}
var search = [
  [0, 0],
  [0.074, 0.12],
  [0.147, 0.169],
  [0.201, 0.446],
  [0.264, 0.512],
  [0.307, 0.928],
  [0.349, 1],
  [0.386, 0.824],
  [0.469, 0.758],
  [0.507, 0.693],
  [0.573, 0.846],
  [0.621, 0.923],
  [0.691, 1],
  [0.727, 0.937],
  [0.798, 0.913],
  [0.83, 1],
  [0.857, 0.82],
  [0.901, 0.496],
  [0.933, 0.382],
  [0.968, 0.069],
  [1, 0]
];
function grainDip(u) {
  if (u <= 0 || u >= 1) return 0;
  let i = 0;
  while (search[i + 1][0] < u) i++;
  const a = search[i], b = search[i + 1];
  const t = (u - a[0]) / (b[0] - a[0]);
  return a[1] + (b[1] - a[1]) * t * t * (3 - 2 * t);
}
var runner = [
  [25, 43],
  [70, 41],
  [90, 49],
  [93, 46],
  [84, 29],
  [75, 3],
  [65, -29],
  [38, -62],
  [-28, -70],
  [-52, -49],
  [-70, -36],
  [-105, -31],
  [-108, -16],
  [-76, 16],
  [-51, 45]
];
function runnerLean(cycle2, lane) {
  return -1e-3 * readTrack(runner, mod(cycle2, 1), lane, true);
}
var gosling = [
  [90, 25, 4, -97],
  [69, 28, -48, -111],
  [94, 12, -69, -93],
  [133, 17, -51, -36],
  [201, 0, -45, 15],
  [135, 3, -39, 46],
  [128, -10, -13, 30],
  [-5, -12, 3, 17],
  [-81, -17, 47, 8],
  [-94, -25, 64, -8],
  [-141, -15, 49, 2],
  [-167, -12, 49, 46],
  [-127, 7, 33, 56],
  [-136, 6, 16, 64],
  [-105, 6, 2, 61],
  [-7, 16, 3, -18]
];
function goslingScan(t, lane) {
  return readTrack(gosling, mod(t / 3.2, 1), lane, true) * 1e-3;
}
var dabble = [
  [0],
  [0.453],
  [0.856],
  [0.957],
  [1],
  [0.905],
  [0.767],
  [0.654],
  [0.571],
  [0.509],
  [0.476],
  [0.401],
  [0.329],
  [0.259],
  [0.301],
  [0.561],
  [0.715],
  [0.803],
  [0.941],
  [1],
  [0.936],
  [0.908],
  [0.826],
  [0.771],
  [0.419],
  [0.152],
  [0]
];
function ducklingDip(t) {
  return Math.min(1, Math.max(0, readTrack(dabble, mod(t, 1), 0)));
}
var eye = [[218], [139], [59], [-22], [-103], [-177], [-239], [-206], [-96], [45], [168], [215]];
function pigeonHold(cycle2) {
  return 1e-3 * readTrack(eye, mod(2 * cycle2 + 0.337, 1), 0, true);
}
var wader = [
  [0, 0],
  [11, 37],
  [36, 100],
  [86, 147],
  [156, 168],
  [249, 181],
  [359, 184],
  [476, 176],
  [612, 157],
  [738, 119],
  [848, 70],
  [932, 35],
  [982, 8],
  [1e3, 0]
];
function storkStep(swing, lane) {
  return 1e-3 * readTrack(wader, swing, lane);
}
var gait = Object.freeze({
  // Cycle frequencies are nominal playback settings. The runner and
  // mallard views bound the pace. The chicken contributes phase shape.
  hen: Object.freeze({ cycleHz: 1.6, stance: 0.59, bodyBob: 0.026, headCounter: 0.035, roll: 0 }),
  "domestic-pigeon": Object.freeze({ cycleHz: 1.92, stance: 0.679, bodyBob: 0.036, headCounter: 0.051, roll: 0 }),
  "runner-duck": Object.freeze({ cycleHz: 2.03, stance: 0.594, bodyBob: 0.021, headCounter: 0.052, roll: 0.065 }),
  "domestic-duck": Object.freeze({ cycleHz: 1.53, stance: 0.58, bodyBob: 0.024, headCounter: 0.045, roll: 0.048 }),
  "domestic-drake": Object.freeze({ cycleHz: 1.53, stance: 0.58, bodyBob: 0.024, headCounter: 0.045, roll: 0.048 }),
  duckling: Object.freeze({ bodyBob: 0.014, headCounter: 0.028, roll: 0 }),
  gosling: Object.freeze({ bodyBob: 0.017, headCounter: 0.032, roll: 0 })
});
var water = Object.freeze({
  // Only the body silhouette is visible above water in these clips; the
  // hidden paddle rate stays on the family profile in birds.js.
  duckling: Object.freeze({ heave: 0.012, pitch: 0.012, dip: 8e-3, headDip: 0.12 }),
  gosling: Object.freeze({ heave: 0.015, pitch: 0.014, dip: 0.01, headDip: 0.12 })
});
function yardBirdGait(key) {
  return gait[key] ?? null;
}
function yardBirdWaterTrack(key) {
  return water[key] ?? null;
}
var dust = [
  [0, 0.257, 0.879, 5.925],
  [1, 0.334, 0.882, 4.938],
  [2, 0.014, 1.436, 14.119],
  [3, 0.096, 1.112, 8.828],
  [4, 0.241, 1.009, 2.822],
  [5, 0.276, 1.006, 1.599],
  [6, 0.319, 1.055, 10.559],
  [7, 0.368, 1.009, 6.582],
  [8, 0.346, 1.167, 8.689],
  [9, 0.311, 1, 4.638],
  [10, 0.282, 1.045, 1.622],
  [11, 0.08, 1.321, 32.862],
  [12, 0.257, 0.879, 5.925]
];
var dustFields = ["headRise", "silhouette", "motion"];
function sample(table, time, out, fields) {
  if (!Number.isFinite(time)) throw new TypeError("Expected finite track time");
  const t = Math.max(table[0][0], Math.min(table[table.length - 1][0], time));
  let lo = 0;
  while (lo < table.length - 2 && t > table[lo + 1][0]) lo++;
  const a = table[lo], b = table[lo + 1], u = (t - a[0]) / (b[0] - a[0]);
  for (let i = 0; i < fields.length; i++) out[fields[i]] = a[i + 1] + (b[i + 1] - a[i + 1]) * u;
  return out;
}
function sampleHenDustTrack(time, out = {}) {
  return sample(dust, time, out, dustFields);
}
var raising = [
  [8, 275],
  [10, 277],
  [17, 281],
  [33, 289],
  [53, 295],
  [81, 301],
  [119, 316],
  [153, 322],
  [178, 329],
  [199, 332],
  [215, 333],
  [237, 340],
  [251, 341]
];
var wattle = [
  [297, 259],
  [298, 257],
  [300, 255],
  [304, 253],
  [310, 253],
  [320, 251],
  [336, 250],
  [365, 243],
  [397, 241],
  [427, 243],
  [442, 243],
  [454, 248],
  [482, 249]
];
var lek = [
  [335, 165, 73],
  [335, 165, 77],
  [318, 150, 492],
  [308, 154, 828],
  [283, 173, 817],
  [274, 177, 802],
  [270, 177, 824],
  [268, 178, 968],
  [269, 178, 1061],
  [269, 178, 851],
  [268, 177, 820],
  [268, 177, 750],
  [268, 178, 646],
  [268, 177, 592],
  [268, 178, 544],
  [268, 178, 547],
  [268, 177, 535],
  [268, 177, 544],
  [267, 180, 536],
  [265, 180, 543]
];
var at = (track2, time, lane) => readTrack(track2, Math.min(1, Math.max(0, time)), lane);
var envelope = (q, a, b, c, d) => smooth(a, b, q) * (1 - smooth(c, d, q));
var peacockTrainRattleHz = 25.6;
var peacockTrainShiverHz = 10.4;
var peacockWingShakeHz = 5.4;
function samplePeacockDisplayTrack(q, out = {}) {
  if (!Number.isFinite(q)) throw new TypeError("Expected finite track time");
  const rise2 = Math.min(1, Math.max(0, (at(raising, q / 1.92, 0) - 8) / 243));
  const lower = 1 - smooth(9.49, 11.74, q);
  out.raise = rise2 * lower;
  out.spread = envelope(q, 0.351, 2.6, 8.8, 11.57);
  out.tuck = (at(raising, q / 1.92, 1) - 275) / 66 * lower;
  out.shiver = envelope(q, 0.25, 0.68, 1.82, 2.63);
  out.rattle = envelope(q, 2.76, 3.04, 4.23, 4.48) + envelope(q, 5.08, 5.37, 7.26, 7.61);
  out.wing = envelope(q, 1.87, 2.46, 3.16, 3.87) + envelope(q, 5.52, 6, 6.42, 7.13);
  return out;
}
function sampleCourtship(key, q, out = {}) {
  if (key === "indian-peacock") {
    samplePeacockDisplayTrack(q, out);
    out.turn = 0.173 * out.tuck;
    out.nod = -0.074 * out.tuck;
    out.body = 0.019 * out.raise;
    out.neck = -0.156 * out.tuck;
    return out;
  }
  const tom = key === "turkey", black = key === "black-grouse";
  const hold = envelope(q, 0.38, tom ? 2.16 : black ? 1.39 : 2.55, 9.52, 11.54);
  out.raise = hold;
  out.spread = envelope(q, 0.66, tom ? 2.73 : black ? 1.69 : 2.97, 9.22, 11.19);
  out.body = (tom ? -0.041 : black ? 0.034 : 0.083) * hold;
  out.neck = (tom ? 0.143 : black ? 0.015 : 0.119) * hold;
  out.wing = envelope(q, 0.68, tom ? 2.37 : 2.26, 9.17, 11.18);
  if (tom) {
    const t = (q - 2.56) / 3.003;
    out.turn = hold * ((at(wattle, t, 0) - 297) * 31e-4 - 0.274);
    out.nod = hold * ((259 - at(wattle, t, 1)) * 6e-3 - 0.212);
  } else {
    const t = (q - (black ? 0.27 : 2.02)) / 4.56;
    out.turn = hold * ((335 - at(lek, t, 0)) * 61e-4 - 0.157) * (black ? 1 : 0.411);
    out.nod = hold * ((165 - at(lek, t, 1)) * 6e-3 + (black ? 0.064 : 0.198));
    if (black) out.spread *= 0.81 + 0.19 * smooth(75, 1013, at(lek, t, 2));
  }
  return out;
}

// ../../maxliebscher/animajs/src/bird-legs.js
function birdSteps(model, entry, site, path2, phase3) {
  const { feet: [x0, y0], width: [az] } = model.anchors;
  const length = y0 - model.foot;
  const wade = entry.habitat === "wade", radius = wade ? 0.39 : Math.min(entry.length, 0.39);
  const pigeon = entry.profile === "pigeon";
  const stride2 = length * (wade ? 0.923 : 1.518), duty = wade ? 0.695 : pigeon ? 0.679 : 0.606;
  const rotate = new Matrix49(), ball = model.anchors.ball[1];
  const toeLength = model.anchors.digit[0];
  const neckRise = pigeon ? model.anchors.head[1] - model.anchors.neck[1] : 0;
  const rate2 = Math.round(TAU * radius / stride2) * 0.7 / TAU;
  const at2 = new Vector24(), lo = new Vector24(), hi = new Vector24(), sample2 = makeFrame();
  const toe = new Vector312(), landing = new Vector312(), bearing = new Vector312(), turn = new Vector312();
  const footLift = [0, 0], support = [true, true];
  function print(now, dt, side2, station, point2, dir) {
    let a;
    if (station) {
      at2.set(station.x, station.z);
      a = station.heading;
    } else if (path2) {
      const t = now + dt;
      path2(t, at2);
      path2(t - 7e-3, lo);
      path2(t + 7e-3, hi);
      if (!Number.isFinite(at2.x + at2.y + lo.x + lo.y + hi.x + hi.y)) throw new RangeError("Bird path must return finite metre coordinates");
      a = hi.distanceToSquared(lo) > 1e-14 ? Math.atan2(hi.y - lo.y, hi.x - lo.x) : phase3;
    } else {
      const angle = (now + dt) * 0.7 + phase3;
      at2.set(radius * Math.sin(angle), -0.49 * radius * Math.cos(angle));
      a = Math.atan2(0.49 * Math.sin(angle), Math.cos(angle));
    }
    const c = Math.cos(a), s = Math.sin(a);
    site.sample(at2.x + x0 * c - side2 * s, at2.y + x0 * s + side2 * c, now, sample2);
    point2.copy(sample2.position);
    dir.copy(sample2.forward).multiplyScalar(c).addScaledVector(sample2.across, s);
  }
  return function steps(pose, t, plant, distance, speed) {
    const travel3 = (distance == null ? t * rate2 : distance / stride2) + phase3 / TAU;
    const weight = speed == null ? 1 : smooth(0, 0.27 * length, speed);
    const period = speed == null ? 1 / rate2 : stride2 / Math.max(speed, length * 0.79);
    if (pigeon && neckRise > 0 && weight > 0) {
      const theta = 0.7 * t + phase3;
      const step2 = speed == null ? 0.35 * radius / rate2 * Math.hypot(Math.cos(theta), 0.49 * Math.sin(theta)) : 0.5 * stride2;
      const dx = pigeonHold(travel3) * step2 * weight;
      pose.transforms.head.elements[12] += dx;
      pose.transforms.neck.elements[4] += dx / neckRise;
    }
    pose.support = support;
    pose.footLift = footLift;
    for (let i = 0; i < 2; i++) {
      const side2 = az * 0.334 * (i ? 1 : -1), leg = pose.transforms.feet[i];
      const u = mod(travel3 + i * 0.5, 1), dt = (0.5 * duty - u) * period;
      let x = x0, z = side2, lift = 0, yaw = 0, roll = 0;
      if (weight > 0) {
        print(t, dt, side2, path2?.stance?.(i, u, duty, t + dt), toe, bearing);
        if (u > duty) {
          const k = (u - duty) / (1 - duty), swing = wade ? storkStep(k, 0) : smooth(0, 1, k);
          print(t, dt + period, side2, null, landing, turn);
          const span = Math.min(1, toe.distanceTo(landing) / (0.61 * length));
          toe.lerp(landing, swing);
          bearing.lerp(turn, swing);
          if (wade) {
            const pad = weight * span * length * storkStep(k, 1);
            roll = -Math.asin(Math.min(0.794, 0.592 * pad / toeLength));
            lift = pad + toeLength * Math.sin(roll);
          } else lift = weight * span * length * 0.281 * Math.sin(Math.PI * k) ** 1.68;
        }
        toe.sub(pose.position);
        x += weight * (toe.dot(pose.forward) - x);
        z += weight * (toe.dot(pose.across) - z);
        yaw = weight * Math.atan2(bearing.dot(pose.across), bearing.dot(pose.forward));
      }
      support[i] = lift === 0;
      footLift[i] = lift;
      leg.makeRotationY(-yaw);
      if (roll) leg.multiply(rotate.makeRotationZ(roll));
      const m = leg.elements;
      leg.setPosition(x - ball * m[4], y0 + ball * (1 - m[5]) + (plant ? 0 : lift - toeLength * Math.sin(roll)), z - ball * m[6]);
    }
  };
}
function foldDigits(foot, anchors, angle, k) {
  if (!anchors.digit || k <= 0) return;
  const m = foot.elements, b = anchors.ball[1], hip = anchors.feet;
  const x = m[12] + b * m[4], y = m[13] + b * m[5], z = m[14];
  const target = angle + (-2.976 - angle) * k;
  foot.makeRotationZ(target);
  foot.setPosition(
    x + (hip[0] + b * 0.813 - x) * k - b * m[4],
    y + (hip[1] + anchors.width[1] * 0.139 - y) * k - b * m[5],
    z
  );
}
function airLeg(root, width) {
  root.x = -0.567 * width[2];
  root.y = 0.059 * width[1];
}
function birdLegs(model, transforms) {
  const { hock, ball, feet, width } = model.anchors;
  if (!hock || !ball) return null;
  if (transforms && !transforms.feet) {
    transforms.tibia = transforms.shank = null;
    return null;
  }
  const restA = new Vector312(...feet), restB = new Vector312(...hock), restC = new Vector312(...ball);
  const upper = restB.clone(), lower = restC.clone().sub(restB);
  const a = upper.length(), b = lower.length();
  upper.normalize();
  lower.normalize();
  const axis = new Vector312(), pole = new Vector312(), q = new Quaternion4();
  const A = new Vector312(), B = new Vector312(), C = new Vector312();
  if (transforms) {
    transforms.tibia = [new Matrix49(), new Matrix49()];
    transforms.shank = [new Matrix49(), new Matrix49()];
  }
  const reach2 = a + b, fold = Math.abs(a - b);
  const dir = new Vector312();
  function segment(m, bind, start, end) {
    q.setFromUnitVectors(bind, dir.subVectors(end, start).normalize());
    m.makeRotationFromQuaternion(q).setPosition(start);
  }
  return function solve(t, tuck = 0, afloat = 0) {
    if (!t.feet) return;
    for (let i = 0; i < 2; i++) {
      const side2 = i ? 1 : -1;
      const toes = t.feet[i];
      A.copy(restA);
      A.z = side2 * width[0] * 0.334;
      if (t.body) A.applyMatrix4(t.body);
      else if (t.neckAir) airLeg(A, width);
      C.copy(restC).applyMatrix4(toes);
      axis.subVectors(C, A);
      const length = axis.length();
      if (length < 1e-6) axis.set(0, -1, 0);
      else axis.divideScalar(length);
      const e = 0.897 * reach2, f = fold + 0.121 * reach2, r = 0.089 * reach2;
      const soft = length > e ? e + r * (1 - Math.exp((e - length) / r)) : length < f ? f - r * (1 - Math.exp((length - f) / r)) : length;
      const d = soft + afloat * (Math.max(fold, Math.min(length, reach2)) - soft);
      A.addScaledVector(axis, length - d);
      const along = (a * a + d * d - b * b) / (2 * d);
      const radius = Math.sqrt(Math.max(0, a * a - along * along));
      pole.set(axis.y * (1 - tuck) - tuck, -axis.x * (1 - tuck) + 0.17 * tuck, side2 * 0.116).projectOnPlane(axis).normalize();
      B.copy(A).addScaledVector(axis, along).addScaledVector(pole, radius);
      segment(t.tibia[i], upper, A, B);
      segment(t.shank[i], lower, B, C);
    }
  };
}

// ../../maxliebscher/animajs/src/bird-paddles.js
import { Matrix4 as Matrix410, Vector3 as Vector313 } from "three";
var sweep = [
  [43, 2, 147, -1002, 480, -14],
  [46, 2, 183, -950, 218, 24],
  [45, 5, 299, -706, 56, 40],
  [38, 14, 583, -294, 28, 54],
  [30, 25, 858, 182, 100, 70],
  [22, 37, 969, 579, 221, 109],
  [6, 45, 947, 921, 427, 143],
  [-6, 50, 893, 1198, 660, 194],
  [-8, 56, 874, 1370, 891, 227],
  [-6, 63, 859, 1430, 1113, 139],
  [-1, 70, 763, 1425, 1337, 45],
  [3, 76, 615, 1328, 1523, 6],
  [11, 75, 447, 1154, 1657, -36],
  [14, 72, 353, 959, 1731, -78],
  [7, 73, 298, 755, 1724, -100],
  [11, 70, 272, 554, 1677, -103],
  [18, 62, 255, 397, 1635, -98],
  [15, 55, 230, 232, 1592, -106],
  [14, 53, 207, 69, 1528, -109],
  [16, 44, 193, -87, 1439, -102],
  [29, 32, 183, -227, 1318, -89],
  [33, 24, 175, -417, 1196, -68],
  [23, 17, 154, -671, 1e3, -29],
  [29, 8, 138, -877, 749, -42]
];
function makePaddles(model, length, phase3, flight2) {
  const { feet, hock, ball, paddleTip, width } = model.anchors;
  if (!paddleTip || !hock || !ball) return null;
  const heel2 = new Vector313(...hock), pad = new Vector313(...ball);
  const tip = new Vector313(...paddleTip).sub(pad);
  const tilt = Math.atan2(tip.x, -tip.y);
  const a = heel2.length(), b = heel2.distanceTo(pad);
  const out = 0.053, along = Math.sqrt(1 - out * out);
  const rate2 = 3.78 * Math.sqrt(0.17 / length);
  const narrow = model.key === "great-crested-grebe" ? 0.81 : 1;
  const root = new Vector313(), target = new Vector313(), shift = new Vector313();
  const turn = new Matrix410();
  return function paddle(t, body, toes, i) {
    const sign = i ? 1 : -1;
    root.fromArray(feet);
    root.z = sign * width[0] * 0.334;
    if (body) root.applyMatrix4(body);
    else if (flight2 && model.anchors.airHead) airLeg(root, width);
    let spread, upper, lower, blade, roll;
    if (flight2) {
      spread = 0.31;
      upper = 1.605;
      lower = 1.313;
      blade = 1.457;
      roll = 0.072;
    } else {
      const u = mod(t * rate2 + phase3 / TAU + i * 0.5, 1);
      upper = 0.644 + (0.046 - 1e-3 * readTrack(sweep, u, 0, true)) * 3.08 + 71e-4 * readTrack(sweep, u, 1, true);
      spread = 0.126 + 0.843 * readTrack(sweep, u, 2, true) * 1e-3;
      lower = 0.084 + 778e-6 * readTrack(sweep, u, 3, true);
      blade = 927e-6 * readTrack(sweep, u, 4, true);
      roll = 836e-6 * readTrack(sweep, u, 5, true);
    }
    target.set(
      along * (-a * Math.sin(upper) - b * Math.sin(lower)),
      along * (-a * Math.cos(upper) - b * Math.cos(lower)),
      sign * out * (a + b)
    ).add(root);
    toes.makeRotationZ(-blade).multiply(turn.makeRotationX(-sign * roll)).multiply(turn.makeRotationZ(-tilt)).scale(shift.set(1, 1, narrow * spread));
    toes.setPosition(target.sub(shift.copy(pad).applyMatrix4(toes)));
  };
}

// ../../maxliebscher/animajs/src/bird-flight-tracks.js
var level = [
  [229, -177, 138, -920, -860, 350, -4, -22],
  [447, -192, 127, -798, -896, 330, -1, -28],
  [644, -184, 115, -679, -897, 295, 5, -32],
  [801, -151, 99, -570, -864, 246, 16, -33],
  [881, -99, 89, -472, -797, 191, 24, -32],
  [882, -44, 79, -364, -703, 132, 26, -27],
  [820, 3, 61, -224, -585, 74, 26, -20],
  [696, 33, 40, -64, -452, 19, 28, -10],
  [528, 48, 21, 89, -309, -28, 27, -1],
  [340, 57, 10, 195, -160, -64, 25, 7],
  [151, 70, 9, 230, -29, -86, 25, 17],
  [-29, 83, 14, 189, 60, -97, 17, 26],
  [-190, 99, 19, 90, 107, -97, 2, 33],
  [-329, 113, 28, -40, 119, -87, -7, 35],
  [-448, 124, 42, -179, 109, -65, -15, 34],
  [-545, 134, 64, -316, 79, -33, -21, 30],
  [-603, 139, 92, -446, 27, 10, -25, 22],
  [-612, 133, 120, -574, -53, 59, -27, 14],
  [-577, 114, 144, -704, -155, 111, -27, 8],
  [-514, 86, 162, -829, -267, 164, -26, 4],
  [-426, 45, 172, -937, -391, 217, -24, 0],
  [-311, -13, 172, -1019, -527, 271, -20, -4],
  [-165, -74, 165, -1051, -663, 318, -16, -9],
  [16, -136, 153, -1016, -780, 347, -10, -15]
];
var launch = [
  [715, 169, 323, -1100, -620, 430],
  [1001, 73, 149, -989, -808, 414],
  [1258, 68, -49, -790, -923, 374],
  [1400, 143, -182, -543, -923, 309],
  [1400, 175, -175, -279, -765, 204],
  [1340, 143, -165, -20, -549, 81],
  [1195, 87, -176, 207, -352, -35],
  [923, 16, -175, 361, -165, -119],
  [614, -47, -162, 459, 22, -176],
  [313, -73, -143, 504, 208, -211],
  [35, -56, -122, 504, 380, -227],
  [-203, -6, -91, 379, 515, -215],
  [-373, 70, -32, 102, 593, -164],
  [-499, 142, 56, -275, 611, -82],
  [-638, 182, 145, -635, 611, 10],
  [-808, 203, 208, -895, 601, 98],
  [-931, 219, 260, -1036, 572, 195],
  [-921, 245, 320, -1094, 536, 307],
  [-855, 356, 342, -1100, 474, 408],
  [-733, 513, 342, -1100, 377, 430],
  [-523, 650, 342, -1100, 247, 430],
  [-142, 584, 342, -1100, 60, 430],
  [199, 438, 342, -1100, -170, 430],
  [475, 296, 342, -1100, -394, 430]
];
var brake = [
  [664, 319, 342, -1100, -774, 430],
  [981, 118, 248, -1025, -920, 430],
  [1288, 12, 55, -796, -923, 396],
  [1400, -2, -76, -491, -832, 296],
  [1400, -6, -126, -204, -640, 177],
  [1317, -31, -134, 28, -440, 66],
  [1138, -72, -125, 204, -293, -23],
  [895, -103, -111, 341, -168, -93],
  [639, -105, -102, 446, -36, -148],
  [391, -74, -95, 504, 118, -193],
  [151, -35, -85, 504, 287, -221],
  [-53, 30, -74, 428, 445, -229],
  [-210, 142, -48, 192, 566, -202],
  [-342, 265, 11, -183, 611, -132],
  [-482, 348, 92, -562, 611, -45],
  [-628, 371, 170, -844, 582, 44],
  [-764, 395, 235, -1036, 513, 156],
  [-792, 408, 300, -1100, 416, 280],
  [-740, 489, 342, -1100, 300, 387],
  [-640, 645, 342, -1100, 158, 430],
  [-470, 801, 342, -1100, -17, 430],
  [-147, 833, 342, -1100, -219, 430],
  [197, 747, 342, -1100, -425, 430],
  [446, 555, 342, -1100, -609, 430]
];
var climb = [[0], [101], [201], [305], [396], [476], [529], [562], [576]];
function pigeonClimb(seconds) {
  return readTrack(climb, clamp(seconds / 0.8), 0) / 576;
}
var columba = Object.freeze({ wingbeatHz: 6.59, launchHz: 8.28 });
var rate = (wingbeatHz) => Object.freeze({ wingbeatHz });
var tracks2 = Object.freeze({
  "domestic-pigeon": columba,
  "feral-pigeon": columba,
  // Horizontal flight, Williamson et al. Chick and gosling cannot fly.
  mallard: Object.freeze({ wingbeatHz: 8.4, launchHz: 8.9 }),
  // Observed flapping in free flight, Pennycuick, table 2.
  "mute-swan": rate(3.38),
  "wood-pigeon": rate(5.61),
  cormorant: rate(4.83),
  "black-headed-gull": rate(3.27),
  "carrion-crow": rate(3.84),
  "red-kite": rate(2.88),
  sparrowhawk: rate(5.1),
  starling: rate(10.6),
  chaffinch: rate(18.2),
  "barn-swallow": rate(7.8),
  "house-martin": rate(10),
  swift: rate(8.6),
  "barn-owl": rate(4.15),
  // Native frame timing matters here. Sampling this clip at 10 Hz
  // aliases the faster hovering bout down to about 2.4 Hz.
  kestrel: Object.freeze({ wingbeatHz: 6.75, hoverHz: 7.57 }),
  // About one short active stroke followed by four beats' worth of
  // gliding. Do not treat the whole interstroke interval as a flap.
  buzzard: Object.freeze({ wingbeatHz: 1.953125, soarCycles: 5 }),
  "grey-heron": Object.freeze({ wingbeatHz: 2.4 }),
  "great-egret": Object.freeze({ wingbeatHz: 2.4 })
});
function birdFlightTrack(key) {
  return tracks2[key] ?? null;
}
function launchSurplus(age, deltaHz) {
  const x = clamp(0.5 * age * deltaHz, 0, 1);
  return TAU * x * (2 - x * x * (2 - x));
}
function buzzardGlide(stroke2) {
  const q = stroke2 / TAU;
  return smooth(0.245, 0.498, Math.abs(q - 5 * Math.round(q / 5)));
}
function pigeonStroke(out, stroke2, depart = 0, arrive = 0) {
  const t = stroke2 / TAU, u = t - Math.floor(t);
  for (let i = 0; i < 8; i++) {
    let v7 = readTrack(level, u, i, true);
    if (i < 6) {
      if (depart > 0) v7 += depart * (readTrack(launch, u, i, true) - v7);
      if (arrive > 0) v7 += arrive * (readTrack(brake, u, i, true) - v7);
    }
    out[i] = v7 * 1e-3;
  }
  return out;
}
var chukar = [
  [363, -5, 279, -1177, -637, 441],
  [620, 61, 228, -1016, -686, 395],
  [839, 125, 155, -767, -678, 315],
  [977, 182, 87, -492, -607, 228],
  [1014, 216, 40, -243, -500, 152],
  [961, 218, 15, -52, -382, 90],
  [846, 190, 4, 80, -263, 40],
  [705, 139, -3, 162, -138, -4],
  [555, 78, -9, 202, -9, -43],
  [396, 14, -9, 199, 114, -72],
  [235, -54, -1, 162, 215, -88],
  [75, -120, 12, 105, 286, -95],
  [-87, -174, 28, 44, 328, -94],
  [-260, -218, 42, -13, 340, -86],
  [-444, -259, 57, -68, 322, -70],
  [-622, -302, 72, -129, 275, -46],
  [-762, -335, 91, -209, 204, -14],
  [-842, -349, 114, -328, 117, 29],
  [-850, -343, 143, -498, 16, 85],
  [-781, -316, 181, -710, -94, 156],
  [-635, -273, 222, -931, -213, 237],
  [-425, -217, 259, -1116, -335, 322],
  [-173, -148, 286, -1221, -453, 395],
  [95, -75, 296, -1230, -555, 439]
];
function galliformStroke(out, stroke2) {
  const t = stroke2 / TAU, u = t - Math.floor(t);
  for (let i = 0; i < 6; i++) out[i] = readTrack(chukar, u, i, true) * 1e-3;
  return out;
}
var falcon = [
  [277, 159, -18, -407, -619, 267, 61, 17],
  [510, 140, -58, -316, -660, 249, 97, 23],
  [742, 154, -71, -232, -647, 220, 123, 27],
  [937, 182, -60, -163, -592, 184, 136, 30],
  [1055, 199, -34, -111, -512, 145, 137, 32],
  [1085, 191, -6, -70, -424, 103, 127, 32],
  [1037, 152, 15, -32, -338, 61, 109, 32],
  [938, 88, 28, 9, -256, 20, 86, 31],
  [813, 8, 33, 54, -180, -17, 61, 27],
  [681, -71, 33, 97, -114, -49, 35, 22],
  [544, -135, 32, 126, -63, -72, 10, 14],
  [400, -168, 32, 132, -27, -86, -14, 4],
  [249, -161, 34, 107, -6, -89, -37, -7],
  [96, -108, 39, 52, 9, -81, -61, -19],
  [-51, -12, 50, -29, 22, -62, -84, -30],
  [-188, 117, 70, -131, 36, -33, -105, -39],
  [-313, 261, 99, -246, 51, 5, -122, -44],
  [-419, 395, 134, -364, 57, 51, -133, -45],
  [-485, 490, 166, -468, 39, 100, -133, -42],
  [-485, 522, 185, -542, -19, 149, -123, -34],
  [-409, 488, 180, -580, -120, 194, -100, -24],
  [-278, 407, 149, -582, -254, 231, -67, -13],
  [-117, 307, 99, -550, -398, 259, -26, -2],
  [66, 218, 39, -489, -527, 271, 19, 8]
];
var broad = [
  [382, -652, 313],
  [474, -569, 310],
  [559, -355, 286],
  [636, -119, 236],
  [686, 80, 147],
  [643, 133, 85],
  [483, 167, 51],
  [228, 169, 24],
  [17, -16, 7],
  [-155, -206, 7],
  [-271, -275, 20],
  [-378, -280, 64],
  [-444, -281, 148],
  [-383, -314, 227],
  [-172, -425, 259],
  [167, -594, 282]
];
var compact = [
  [533, 837, 281, -1108, -726, 403],
  [904, 588, 86, -913, -919, 333],
  [1117, 322, -20, -661, -915, 236],
  [1144, 108, -49, -410, -772, 138],
  [999, -22, -36, -196, -579, 56],
  [722, -72, -4, -46, -403, -1],
  [403, -41, 10, 42, -224, -45],
  [89, 22, 19, 55, -68, -71],
  [-174, 100, 30, 0, 56, -77],
  [-348, 191, 50, -107, 139, -65],
  [-424, 309, 89, -253, 174, -35],
  [-436, 458, 151, -445, 157, 23],
  [-402, 615, 232, -678, 77, 111],
  [-311, 767, 323, -921, -60, 221],
  [-134, 898, 404, -1109, -235, 328],
  [156, 940, 408, -1178, -460, 398]
];
var mallard = [
  [47, -152, 114, -362, -79, 169],
  [303, -204, 95, -299, -107, 156],
  [524, -232, 76, -224, -110, 135],
  [699, -225, 60, -144, -83, 110],
  [805, -184, 47, -74, -31, 83],
  [810, -126, 38, -28, 31, 58],
  [745, -70, 30, 3, 94, 37],
  [640, -28, 24, 26, 152, 17],
  [522, 0, 18, 50, 207, -1],
  [388, 19, 15, 68, 255, -16],
  [241, 32, 14, 79, 297, -27],
  [86, 45, 16, 82, 330, -33],
  [-77, 45, 21, 82, 346, -35],
  [-259, 35, 27, 74, 345, -33],
  [-474, 20, 33, 49, 331, -24],
  [-667, 7, 40, 19, 310, -10],
  [-815, 0, 50, -16, 285, 7],
  [-904, -2, 60, -60, 255, 28],
  [-870, -14, 71, -95, 212, 48],
  [-774, -42, 83, -136, 155, 70],
  [-686, -83, 94, -207, 90, 99],
  [-559, -116, 105, -282, 29, 128],
  [-391, -130, 115, -344, -18, 152],
  [-192, -125, 122, -379, -48, 168]
];
var swan = [
  [132, 63, 194, -845, 127, 212],
  [268, -34, 166, -743, 64, 198],
  [392, -133, 131, -596, 17, 171],
  [523, -205, 98, -434, -6, 136],
  [642, -245, 73, -281, -1, 99],
  [693, -274, 54, -168, 20, 67],
  [678, -274, 40, -98, 69, 41],
  [610, -248, 32, -64, 142, 20],
  [528, -217, 25, -47, 227, 3],
  [426, -178, 22, -46, 316, -10],
  [350, -124, 22, -34, 397, -23],
  [264, -64, 22, -29, 465, -31],
  [169, -21, 26, -35, 514, -33],
  [79, 11, 35, -41, 541, -31],
  [-9, 51, 48, -57, 561, -24],
  [-104, 86, 63, -87, 563, -12],
  [-170, 124, 83, -130, 556, 4],
  [-223, 161, 106, -199, 536, 25],
  [-235, 192, 133, -298, 503, 53],
  [-237, 212, 160, -438, 457, 90],
  [-205, 218, 187, -588, 400, 128],
  [-169, 229, 210, -738, 347, 166],
  [-103, 216, 219, -838, 283, 194],
  [4, 168, 217, -877, 213, 210]
];
var gull = [
  [275, 53, -86, -420, -63, 134],
  [399, 42, -82, -346, -8, 137],
  [492, 38, -70, -254, 66, 127],
  [543, 42, -49, -167, 141, 107],
  [538, 28, -22, -96, 188, 79],
  [469, 17, 6, -41, 216, 45],
  [380, 43, 32, 15, 243, 5],
  [257, 83, 56, 62, 254, -35],
  [119, 110, 75, 104, 236, -72],
  [-10, 86, 89, 143, 180, -104],
  [-132, 82, 91, 155, 140, -127],
  [-275, 124, 82, 109, 134, -134],
  [-378, 111, 69, 32, 133, -127],
  [-445, 63, 54, -73, 127, -106],
  [-473, 42, 35, -192, 119, -74],
  [-446, 34, 11, -301, 89, -34],
  [-335, 72, -19, -377, 44, 7],
  [-188, 71, -51, -426, -20, 47],
  [-29, 84, -73, -453, -65, 85],
  [127, 79, -83, -456, -80, 116]
];
var owlWing = [
  [-84, 133, -75, -595, 160, 122],
  [327, 53, -78, -401, 117, 119],
  [471, -1, -64, -255, 103, 105],
  [592, -4, -36, -107, 119, 75],
  [586, -7, 0, -11, 140, 37],
  [496, -15, 36, 40, 160, -6],
  [349, -13, 67, 50, 182, -47],
  [203, 3, 88, 35, 207, -83],
  [83, 61, 96, -1, 242, -107],
  [-72, 122, 88, -89, 269, -113],
  [-253, 174, 70, -225, 284, -99],
  [-390, 214, 42, -371, 288, -70],
  [-522, 201, 8, -530, 268, -26],
  [-533, 234, -16, -635, 262, 21],
  [-462, 274, -32, -684, 255, 65],
  [-355, 220, -57, -692, 213, 102]
];
var martin = [
  [423, -200, -175, -248, -930, 239],
  [523, -172, -165, -191, -813, 221],
  [616, -136, -150, -122, -661, 194],
  [688, -93, -132, -35, -492, 155],
  [713, -52, -108, 64, -329, 109],
  [667, -19, -75, 166, -194, 60],
  [533, -7, -27, 250, -110, 18],
  [367, -6, 16, 322, -60, -22],
  [159, -16, 55, 360, -44, -50],
  [-86, -30, 91, 349, -50, -63],
  [-337, -37, 117, 285, -57, -61],
  [-568, -20, 129, 169, -47, -43],
  [-709, -3, 118, 38, -39, -21],
  [-748, -1, 92, -89, -56, 5],
  [-719, -15, 63, -207, -105, 43],
  [-652, -43, 39, -314, -190, 95],
  [-534, -88, 13, -388, -320, 144],
  [-417, -130, 1, -436, -463, 194],
  [-297, -168, -11, -457, -612, 236],
  [-169, -202, -35, -450, -759, 263],
  [-45, -225, -62, -425, -882, 278],
  [80, -234, -100, -389, -969, 279],
  [205, -231, -146, -345, -1012, 265],
  [318, -220, -170, -299, -999, 253]
];
var swift = [
  [-54, -265, -98, -580, -409, 276],
  [225, -262, -122, -506, -426, 265],
  [466, -238, -130, -400, -404, 239],
  [636, -207, -120, -279, -359, 201],
  [725, -176, -95, -154, -303, 153],
  [738, -148, -60, -30, -249, 100],
  [687, -119, -23, 85, -199, 47],
  [581, -88, 15, 182, -153, 5],
  [444, -66, 48, 264, -122, -25],
  [283, -63, 77, 328, -115, -45],
  [98, -81, 105, 371, -132, -59],
  [-109, -112, 130, 387, -167, -65],
  [-329, -140, 151, 372, -200, -66],
  [-534, -132, 155, 326, -195, -63],
  [-705, -101, 141, 255, -162, -58],
  [-836, -77, 118, 169, -132, -49],
  [-929, -73, 90, 69, -121, -34],
  [-988, -89, 63, -47, -130, -9],
  [-1016, -119, 40, -178, -153, 32],
  [-999, -146, 20, -311, -180, 85],
  [-917, -164, 2, -429, -206, 142],
  [-777, -184, -17, -524, -245, 196],
  [-580, -211, -40, -587, -298, 239],
  [-333, -242, -67, -607, -359, 267]
];
var swallow = [
  [37, -390, -40, -556, -900, 308],
  [342, -350, -150, -474, -934, 260],
  [603, -239, -223, -358, -843, 202],
  [770, -133, -232, -236, -686, 154],
  [834, -62, -189, -120, -512, 115],
  [815, -20, -123, -14, -350, 77],
  [743, 3, -57, 83, -217, 37],
  [639, 12, -2, 168, -125, 3],
  [518, 7, 40, 242, -74, -25],
  [381, -11, 72, 299, -60, -45],
  [225, -42, 99, 337, -78, -59],
  [50, -78, 121, 350, -113, -67],
  [-138, -106, 138, 336, -145, -69],
  [-321, -99, 143, 293, -141, -65],
  [-479, -65, 133, 227, -107, -59],
  [-602, -30, 115, 149, -71, -50],
  [-684, -7, 92, 61, -51, -37],
  [-730, -3, 70, -37, -58, -14],
  [-747, -18, 55, -146, -98, 24],
  [-739, -51, 52, -265, -174, 80],
  [-701, -101, 62, -383, -283, 151],
  [-618, -165, 80, -487, -420, 224],
  [-472, -246, 85, -559, -582, 285],
  [-250, -332, 49, -584, -754, 317]
];
var shortWings = /* @__PURE__ */ new Set([
  "round",
  "finch",
  "wren",
  "nuthatch",
  "thrush",
  "lark",
  "wagtail",
  "starling",
  "woodpecker",
  "magpie",
  "jay",
  "crow",
  "cuckoo",
  "kingfisher"
]);
function flightGuide(profile) {
  const values = new Float64Array(8);
  const pigeon = profile === "pigeon" || profile === "dove";
  const falconLike = profile === "falcon" || profile === "hawk";
  const heron = profile === "heron" || profile === "stork" || profile === "crane";
  const soaring = profile === "soar" || profile === "kite";
  const broadScale = profile === "heron" ? 1 : 0.858;
  const short = shortWings.has(profile);
  const measured = profile === "martin" ? martin : profile === "swallow" ? swallow : profile === "swift" ? swift : profile === "gull" || profile === "tern" ? gull : profile === "owl" ? owlWing : null;
  const water3 = profile === "swan" || profile === "goose" ? swan : ["duck", "rail", "cormorant", "grebe"].includes(profile) ? mallard : null;
  const wetReach = profile === "cormorant" ? 0.837 : profile === "rail" ? 0.882 : 1;
  const reach2 = profile === "crow" || profile === "magpie" || profile === "jay" ? 0.748 : profile === "thrush" || profile === "woodpecker" || profile === "cuckoo" ? 0.864 : 1;
  const rows4 = measured || water3 || (short ? compact : null);
  const size = 1e-3 * (water3 ? wetReach : short ? reach2 : 1);
  return function sample2(stroke2) {
    const t = stroke2 / TAU, u = t - Math.floor(t);
    if (pigeon) return pigeonStroke(values, stroke2);
    if (falconLike) {
      for (let i = 0; i < 8; i++) values[i] = readTrack(falcon, u, i, true) * 1e-3;
      return values;
    }
    if (rows4) {
      for (let i = 0; i < 6; i++) values[i] = readTrack(rows4, u, i, true) * size;
      return values;
    }
    const lift = Math.cos(stroke2), rise2 = Math.max(0, lift);
    if (heron) {
      values[0] = readTrack(broad, u, 0, true) * 1e-3 * broadScale;
      values[1] = 0.055 * Math.sin(stroke2) - 0.068 * rise2;
      values[2] = -0.071 * lift;
      values[3] = readTrack(broad, u, 1, true) * 1e-3 * broadScale;
      values[4] = -0.146 * rise2;
      values[5] = 0.165 * rise2;
    } else if (soaring) {
      const close2 = readTrack(broad, u, 2, true) * 1e-3;
      values[0] = 0.155 + 0.628 * Math.sin(stroke2) + 0.479 * close2;
      values[1] = -0.034 - 0.81 * close2;
      values[2] = -0.095 * lift;
      values[3] = 0.146 * Math.sin(stroke2 - 0.81) - 1.04 * close2;
      values[4] = -1.59 * close2;
      values[5] = 0.179 * rise2;
    } else return null;
    return values;
  };
}

// ../../maxliebscher/animajs/src/bird-behavior-tracks.js
var ground = Object.freeze({
  "house-sparrow": Object.freeze({
    period: 5,
    loop: true,
    headAngle: -0.18,
    samples: Object.freeze([
      [0, 0.82],
      [1.9, 0.88],
      [2, 0.9],
      [2.1, 0.58],
      [2.25, 0.25],
      [2.4, 0.28],
      [2.5, 0.87],
      [3, 0.84],
      [5, 0.82]
    ])
  }),
  "carrion-crow": Object.freeze({
    period: 7.6,
    loop: true,
    headAngle: -0.16,
    samples: Object.freeze([
      [0, 0.86],
      [5.4, 0.86],
      [5.6, 0.68],
      [5.8, 0.24],
      [6, 0.16],
      [6.6, 0.14],
      [7, 0.14],
      [7.3, 0.14],
      [7.43, 0.34],
      [7.55, 0.796],
      [7.6, 0.86]
    ])
  })
});
var water2 = Object.freeze({
  mallard: Object.freeze({ heave: 0.016, pitch: 0.012, dip: 0.03, headDip: 0.1 }),
  "greylag-goose": Object.freeze({ heave: 0.012, pitch: 0.01, dip: 0.022, headDip: 0.08 })
});
function birdGroundTrack(key) {
  return ground[key] ?? null;
}
function birdWaterTrack(key) {
  return water2[key] ?? null;
}
function sampleBirdGroundTrack(key, time, out = {}) {
  const track2 = ground[key];
  if (!track2) return null;
  if (!Number.isFinite(time)) throw new TypeError("Expected finite track time");
  const t = track2.loop ? mod(time, track2.period) : clamp(time, 0, track2.period);
  const samples = track2.samples;
  let lo = 0;
  while (lo < samples.length - 2 && t > samples[lo + 1][0]) lo++;
  const a = samples[lo], b = samples[lo + 1], u = (t - a[0]) / (b[0] - a[0]);
  out.headDip = a[1] + (b[1] - a[1]) * u;
  out.action = key === "carrion-crow" ? t >= 5.7 ? "Looking around" : "Foraging" : out.headDip > 0.72 ? "Pecking" : "Foraging";
  return out;
}
var steady = [
  [0, 392, -166, 65, 11, -11],
  [54, 430, -163, 73, 9, -13],
  [61, 56, -85, -161, 8, -12],
  [86, 86, -85, -168, 16, -12],
  [89, 70, -146, -163, 16, -12],
  [94, -40, -402, -120, 18, -10],
  [99, -60, -422, -113, 22, -7],
  [139, -14, -409, -111, 20, -8],
  [147, 142, -294, 261, 17, -5],
  [183, 165, -305, 273, 17, -5],
  [191, 115, -107, 467, 15, 5],
  [203, 138, -101, 483, 19, 11],
  [212, 151, -115, 457, 18, 9],
  [217, 114, -175, 163, 17, 6],
  [219, 112, -177, 121, 17, 4],
  [244, 117, -166, 122, 20, 0],
  [253, 259, -34, 15, 5, -4],
  [266, 273, -53, 5, 15, -11],
  [297, 278, -49, 20, 12, -11],
  [300, 188, -72, -16, 12, -10],
  [304, -136, -92, -130, 9, -7],
  [307, -256, -59, -155, 8, -4],
  [337, -241, -62, -147, 11, -4],
  [339, -313, -47, -142, 10, -4],
  [343, -632, 21, -121, 2, -2],
  [345, -709, 42, -105, -3, 1],
  [357, -687, 36, -108, 2, 15],
  [371, -675, 37, -98, 2, 12],
  [373, -731, 47, -87, 0, 12],
  [378, -1100, 139, -31, -12, 10],
  [382, -1166, 170, -10, -20, 10],
  [420, -1121, 172, -11, -18, 9],
  [422, -1050, 168, -10, -17, 7],
  [427, -604, 150, -30, -14, 3],
  [430, -537, 146, -30, -12, 1],
  [461, -530, 138, -34, -8, 0],
  [464, -625, 159, -41, -10, 0],
  [468, -946, 213, -21, -18, 1],
  [471, -1021, 232, -6, -22, 3],
  [502, -991, 231, -4, -21, 3],
  [505, -854, 206, -39, -20, 1],
  [509, -380, 119, -101, -15, -5],
  [512, -303, 101, -118, -10, -8],
  [568, -319, 95, -130, -9, -9],
  [571, -411, 119, -139, -10, -9],
  [574, -680, 178, -79, -14, -6],
  [577, -951, 223, 82, -19, -4],
  [580, -1030, 255, 256, -23, -2],
  [583, -926, 298, 331, -23, 0],
  [587, -737, 233, 192, -20, 3],
  [595, -754, 176, 97, -17, 6],
  [624, -745, 176, 91, -17, 4],
  [639, -191, -46, 25, -2, 0],
  [653, 392, -166, 65, 11, -11]
];
var moving = [
  [0, -745, 164, -32, -24, 7],
  [4, -739, 122, -1, -24, 8],
  [9, -884, -76, 66, -20, 23],
  [15, -771, -101, 76, -14, 37],
  [34, -375, -101, 64, 0, 25],
  [51, -191, -105, 60, -9, 10],
  [58, -140, -90, 56, -15, 6],
  [70, -95, -69, 24, 13, 17],
  [80, -52, -62, 20, -11, 15],
  [88, -163, -53, 29, -29, 13],
  [96, 48, -16, -26, 0, 7],
  [100, 33, -22, -32, 12, 5],
  [115, 81, -13, -36, -24, 4],
  [122, 188, 15, -16, -8, -3],
  [128, 141, 9, -20, 8, 2],
  [144, -95, 28, -18, -29, 7],
  [150, -200, 32, -15, -21, 13],
  [158, -136, 23, -15, 4, 18],
  [174, 93, 34, -17, -19, 11],
  [182, -217, -29, 185, -8, 17],
  [188, -136, -36, 184, 5, 24],
  [196, -62, -31, 196, 1, 26],
  [217, -87, -21, 193, -24, 23],
  [229, -155, -31, 185, 12, 22],
  [236, -156, -41, 173, 1, 18],
  [246, -88, -24, 179, -22, 18],
  [253, 320, -17, 65, -11, -1],
  [256, 361, -35, 54, 1, -9],
  [262, 273, -49, 53, 10, -8],
  [279, 50, -32, 52, -24, 1],
  [285, -295, -69, 151, -10, 19],
  [287, -344, -75, 159, -3, 26],
  [293, -313, -80, 151, 8, 34],
  [307, -148, -68, 152, -23, 28],
  [311, -26, -114, 121, -15, 19],
  [315, -3, -167, 87, 6, 13],
  [320, -34, -180, 65, 20, 14],
  [325, -106, -175, 68, 9, 20],
  [340, -203, -166, 75, -18, 16],
  [347, -517, -19, 115, -5, 28],
  [353, -445, -16, 123, 2, 32],
  [370, -186, -15, 134, -18, 29],
  [372, -76, -16, 123, -19, 25],
  [376, 292, -4, 85, -12, 8],
  [378, 356, 4, 74, -7, -1],
  [386, 261, -12, 48, 5, -5],
  [395, 135, 3, 67, -8, 6],
  [407, 21, 29, 63, -27, 6],
  [413, -293, -70, 121, -14, 20],
  [416, -350, -101, 137, 0, 31],
  [422, -315, -114, 137, 10, 38],
  [440, -148, -109, 129, -8, 29],
  [442, -74, -103, 119, -8, 25],
  [446, 256, -44, 80, -3, 8],
  [448, 336, -29, 76, -1, 1],
  [475, 312, -29, 76, -2, 2],
  [490, -246, 81, 12, -15, 6],
  [505, -745, 164, -32, -24, 7]
];
var inspect = [
  [0, 0],
  [35, 24],
  [43, 113],
  [52, 132],
  [77, 310],
  [106, 225],
  [114, 220],
  [122, 266],
  [139, 250],
  [143, 315],
  [148, 504],
  [154, 823],
  [161, 1e3],
  [164, 950],
  [171, 698],
  [180, 404],
  [189, 300],
  [200, 276],
  [204, 235],
  [214, 107],
  [227, 76],
  [243, 67],
  [251, 0],
  [264, 0],
  [274, 0],
  [280, 0]
];
var disc = [
  [0, -213, 23, 83, 0],
  [24, -278, -19, 64, -15],
  [44, -217, 0, 85, 11],
  [47, -249, 2, 83, 19],
  [49, -471, -46, 72, 37],
  [52, -877, -39, 49, 52],
  [57, -903, -32, 23, 75],
  [64, -1051, -30, 13, 91],
  [66, -1175, -25, 0, 98],
  [69, -1343, 14, 0, 108],
  [90, -1343, 14, 0, 108],
  [94, -1182, -26, 0, 102],
  [96, -808, -88, 0, 88],
  [97, -486, -96, 0, 61],
  [98, -268, -48, 17, 42],
  [99, -148, -14, 42, 18],
  [101, -155, -6, 38, 12],
  [112, -181, 3, 42, 33],
  [130, -169, 0, 38, 39],
  [134, -164, 0, 38, 37],
  [136, 1, -17, 38, 43],
  [137, 196, -15, 24, 43],
  [139, 653, -54, 16, 31],
  [141, 999, -95, 0, 0],
  [142, 1141, -123, 0, -12],
  [145, 1102, -117, 0, -33],
  [155, 1200, -124, 0, -38],
  [163, 1178, -112, 0, -38],
  [170, 654, -67, 0, 14],
  [222, 779, -68, 0, 36],
  [324, 612, -99, 0, 30],
  [440, 508, -28, 0, 54],
  [457, 487, -14, 0, 59],
  [458, 236, -22, 43, 72],
  [459, 5, 0, 87, 82],
  [460, -315, -27, 62, 93],
  [462, -870, 11, 39, 86],
  [464, -953, 8, 7, 82],
  [473, -933, -1, 8, 93],
  [500, -912, -58, 17, 42],
  [503, -448, -212, 65, 21],
  [505, -192, -152, 133, -24],
  [512, -213, 23, 83, 0]
];
var tit = [
  [0, 702, -66],
  [5, 694, -70],
  [6, 642, 83],
  [8, 492, 224],
  [11, 481, 241],
  [13, 536, 402],
  [20, 541, 401],
  [21, 588, 283],
  [32, 612, 274],
  [33, 342, 153],
  [34, 0, 32],
  [38, 6, 23],
  [39, -273, -7],
  [40, -716, -35],
  [46, -728, -32],
  [52, -694, 92],
  [59, -681, 133],
  [68, -636, 105],
  [71, -214, 82],
  [74, 309, 14],
  [77, 702, -66]
];
var sparrow = [
  [0, 764, -111],
  [18, 776, -97],
  [20, 580, -97],
  [21, 268, -92],
  [22, 106, -85],
  [31, -4, -79],
  [32, -101, -78],
  [33, -548, -73],
  [42, -646, -56],
  [43, -564, -52],
  [55, -560, -88],
  [57, 216, -113],
  [59, 409, -88],
  [79, 456, -87],
  [82, 333, -96],
  [84, -573, -70],
  [85, -682, -39],
  [92, -614, 9],
  [94, -693, 38],
  [95, -531, 50],
  [97, -657, 56],
  [111, -618, 14],
  [112, -601, -35],
  [113, -184, -70],
  [114, -78, -81],
  [121, 14, -90],
  [122, 603, -82],
  [125, 628, 3],
  [131, 608, 15],
  [153, 764, -111]
];
var wag = [
  [0, 184],
  [4, 166],
  [8, 227],
  [12, 374],
  [16, 266],
  [20, 316],
  [24, 284],
  [28, -96],
  [36, 214],
  [40, 299],
  [44, 132],
  [56, 410],
  [64, 343],
  [96, 426],
  [100, 514],
  [140, 587],
  [144, 660],
  [152, 638],
  [156, 784],
  [160, 705],
  [164, 547],
  [168, 501],
  [172, 550],
  [176, 464],
  [196, 525],
  [200, 441],
  [232, 501],
  [236, 566],
  [240, 493],
  [264, 515],
  [272, 449],
  [294, 449],
  [306, 227],
  [315, 184]
];
function interval(rows4, t) {
  let a = 0, b = rows4.length - 1;
  while (b - a > 1) {
    const mid = a + b >> 1;
    if (rows4[mid][0] <= t) a = mid;
    else b = mid;
  }
  return a;
}
function slope(a, b) {
  return a * b > 0 ? 2 * a * b / (a + b) : 0;
}
function channel(rows4, i, t, k) {
  const a = rows4[i], b = rows4[i + 1], before = rows4[i - 1], after = rows4[i + 2];
  const dt = b[0] - a[0], u = (t - a[0]) / dt, v7 = 1 - u, d = (b[k] - a[k]) / dt;
  const p = before ? slope((a[k] - before[k]) / (a[0] - before[0]), d) : 0;
  const q = after ? slope(d, (after[k] - b[k]) / (after[0] - b[0])) : 0;
  return a[k] + u * u * (3 - 2 * u) * (b[k] - a[k]) + u * v7 * dt * (v7 * p - u * q);
}
function pigeonDip(seconds) {
  const tick = mod((seconds + 0.816) * 100, 320);
  return tick >= 280 ? 0 : channel(inspect, interval(inspect, tick), tick, 1) * 1e-3;
}
function samplePigeon(out, seconds, walk8, weight) {
  const data = walk8 ? moving : steady;
  const t = mod(seconds * 100, data[data.length - 1][0]), j = interval(data, t);
  out.yaw += weight * 1e-3 * channel(data, j, t, 1);
  out.pitch += weight * 1e-3 * channel(data, j, t, 2);
  out.roll += weight * 1e-3 * channel(data, j, t, 3);
  out.bend += weight * (walk8 ? -21e-4 : -96e-4) * channel(data, j, t, 4);
  out.turn -= weight * 86e-4 * channel(data, j, t, 5);
}
function pigeonGaze(out, seconds, walk8) {
  out.yaw = out.pitch = out.roll = out.bend = out.turn = 0;
  if (walk8 < 1) samplePigeon(out, seconds, false, 1 - walk8);
  if (walk8 > 0) samplePigeon(out, seconds, true, +walk8);
  return out;
}
function wagtailPitch(time) {
  const t = mod(time * 25, 315);
  return -0.096 + 0.616 * channel(wag, interval(wag, t), t, 1) * 1e-3;
}
function perchedGaze(entry) {
  const { key, profile, length } = entry;
  const owl = profile === "owl", raptor = ["kite", "soar", "falcon", "hawk"].includes(profile);
  const parus = key === "great-tit" || key === "blue-tit";
  const take = owl || raptor ? disc : parus || profile === "nuthatch" || profile === "round" ? tit : sparrow;
  const scale = owl ? 1 : raptor ? 0.431 : parus || key.endsWith("-sparrow") ? 1 : profile === "woodpecker" ? 0.617 : 0.83;
  const rate2 = take === disc ? 25 : take === tit ? 25 : 30;
  const clock = key === "barn-owl" || key === "great-tit" || key === "house-sparrow" ? rate2 : rate2 * clamp(Math.pow((owl || raptor ? 0.35 : 0.15) / length, 0.279), 0.64, 1.08);
  const out = { yaw: 0, pitch: 0, roll: 0, lift: 0 };
  return function gaze(time) {
    const t = mod(time * clock, take[take.length - 1][0]), i = interval(take, t);
    out.yaw = 1e-3 * scale * channel(take, i, t, 1);
    out.pitch = 1e-3 * scale * channel(take, i, t, 2);
    if (take === disc) {
      out.roll = 1e-3 * scale * channel(take, i, t, 3);
      out.lift = 1e-3 * scale * channel(take, i, t, 4);
    }
    return out;
  };
}

// ../../maxliebscher/animajs/src/gamebirds.js
import { Matrix4 as Matrix411, Vector2 as Vector25, Vector3 as Vector314 } from "three";
var gamebirdKeys = Object.freeze(/* @__PURE__ */ new Set([
  "pheasant",
  "pheasant-hen",
  "grey-partridge",
  "common-quail",
  "capercaillie",
  "black-grouse",
  "hazel-grouse",
  "rock-ptarmigan",
  "rooster",
  "hen",
  "chick",
  "turkey",
  "guinea-fowl",
  "turkey-hen",
  "turkey-poult",
  "guinea-keet",
  "domestic-quail",
  "domestic-pigeon",
  "indian-peacock",
  "peahen"
]));
var yardSwimmers = /* @__PURE__ */ new Set(["domestic-duck", "domestic-goose", "runner-duck", "muscovy-duck", "domestic-drake", "duckling", "gosling"]);
var youngBirdKeys = /* @__PURE__ */ new Set(["chick", "duckling", "gosling", "turkey-poult", "guinea-keet"]);
var dustBathBirds = /* @__PURE__ */ new Set(["hen", "rooster", "turkey", "turkey-hen", "guinea-fowl", "domestic-quail", "common-quail", "peahen"]);
var style = {
  "domestic-duck": { stride: 0.812, step: 0.281, lift: 0.029, bob: 9e-3, glide: 0.21, flap: 0.731, windup: 0.154 },
  "domestic-goose": { stride: 0.612, step: 0.332, lift: 0.057, bob: 0.012, glide: 0.28, flap: 0.798, windup: 0.211 },
  "runner-duck": { stride: 1.04, step: 0.295, lift: 0.032, bob: 7e-3, glide: 0.13, flap: 0.73, windup: 0.16 },
  "muscovy-duck": { stride: 0.64, step: 0.266, lift: 0.037, bob: 9e-3, glide: 0.35, flap: 0.79, windup: 0.24 },
  "domestic-drake": { stride: 0.88, step: 0.29, lift: 0.031, bob: 8e-3, glide: 0.24, flap: 0.76, windup: 0.15 },
  duckling: { stride: 1.74, step: 0.34, lift: 0.013, bob: 3e-3, glide: 0, flap: 0.41, windup: 0.12 },
  gosling: { stride: 1.39, step: 0.31, lift: 0.021, bob: 5e-3, glide: 0, flap: 0.45, windup: 0.15 },
  "turkey-hen": { stride: 0.66, step: 0.28, lift: 0.044, bob: 9e-3, glide: 0.24, flap: 0.76, windup: 0.19 },
  "turkey-poult": { stride: 1.37, step: 0.32, lift: 0.022, bob: 5e-3, glide: 0, flap: 0.5, windup: 0.13 },
  "guinea-keet": { stride: 1.72, step: 0.34, lift: 0.015, bob: 3e-3, glide: 0, flap: 0.47, windup: 0.11 },
  "domestic-quail": { stride: 1.18, step: 0.35, lift: 0.019, bob: 4e-3, glide: 0.08, flap: 0.9, windup: 0.09 },
  "domestic-pigeon": { stride: 0.95, step: 0.32, lift: 0.022, bob: 6e-3, glide: 0.23, flap: 0.8, windup: 0.1 },
  "indian-peacock": { stride: 0.4, step: 0.25, lift: 0.047, bob: 8e-3, glide: 0.3, flap: 0.73, windup: 0.25 },
  peahen: { stride: 0.58, step: 0.28, lift: 0.045, bob: 8e-3, glide: 0.24, flap: 0.77, windup: 0.19 },
  rooster: { stride: 0.79, step: 0.314, lift: 0.041, bob: 9e-3, glide: 0.16, flap: 0.86, windup: 0.18 },
  hen: { stride: 0.88, step: 0.309, lift: 0.036, bob: 8e-3, glide: 0.14, flap: 0.74, windup: 0.16 },
  chick: { stride: 1.55, step: 0.31, lift: 0.012, bob: 3e-3, glide: 0.09, flap: 0.95, windup: 0.12 },
  turkey: { stride: 0.49, step: 0.25, lift: 0.053, bob: 0.011, glide: 0.31, flap: 0.72, windup: 0.23 },
  "guinea-fowl": { stride: 0.97, step: 0.314, lift: 0.039, bob: 9e-3, glide: 0.16, flap: 0.83, windup: 0.12 },
  pheasant: { stride: 0.66, step: 0.27, lift: 0.044, bob: 7e-3, glide: 0.23, flap: 0.8, windup: 0.14 },
  "pheasant-hen": { stride: 0.72, step: 0.29, lift: 0.042, bob: 7e-3, glide: 0.17, flap: 0.76, windup: 0.12 },
  "grey-partridge": { stride: 0.86, step: 0.34, lift: 0.052, bob: 9e-3, glide: 0.25, flap: 0.79, windup: 0.1 },
  "common-quail": { stride: 1.04, step: 0.37, lift: 0.044, bob: 8e-3, glide: 0.07, flap: 0.84, windup: 0.08 },
  capercaillie: { stride: 0.58, step: 0.22, lift: 0.037, bob: 6e-3, glide: 0.34, flap: 0.63, windup: 0.15 },
  "black-grouse": { stride: 0.67, step: 0.25, lift: 0.042, bob: 7e-3, glide: 0.29, flap: 0.71, windup: 0.12 },
  "hazel-grouse": { stride: 0.78, step: 0.3, lift: 0.047, bob: 7e-3, glide: 0.22, flap: 0.76, windup: 0.1 },
  "rock-ptarmigan": { stride: 0.72, step: 0.28, lift: 0.044, bob: 7e-3, glide: 0.28, flap: 0.73, windup: 0.13 }
};
var clamp01 = (x) => clamp(x, 0, 1);
var wrapAngle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
var point = (value2, label) => {
  if (!Array.isArray(value2) || value2.length !== 3 || !value2.every(Number.isFinite))
    throw new TypeError("Expected finite " + label + " anchor");
  return new Vector314().fromArray(value2);
};
function makeGamebirdFlightPath({ span, center = [0, 0], radius, phase: phase3 = 0 } = {}) {
  if (!(span > 0 && Number.isFinite(span)) || !Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite) || !Number.isFinite(phase3)) throw new TypeError("Invalid gamebird flight path");
  const limit = Math.min(3.12, 0.63 + span * 2.15);
  const r = radius ?? Math.min(1.38, limit * 0.72);
  if (!(r > 0 && r <= limit)) throw new RangeError("Gamebird flight radius exceeds its patch limit");
  const [cx, cz] = center;
  return (seconds, out) => {
    if (!Number.isFinite(seconds) || !out?.isVector2) throw new TypeError("Expected seconds and Vector2 output");
    const a = TAU * seconds / 14.15 + phase3;
    return out.set(cx + 0.44 * r * (Math.sin(a) - Math.sin(phase3)), cz + 0.18 * r * (Math.cos(phase3) - Math.cos(a)));
  };
}
function gamebirdLaunchStroke(seconds, beat, phase3 = 0, flushStart = 0, blend = 0.19, launchHz = beat) {
  if (!Number.isFinite(seconds + beat + phase3 + flushStart + blend + launchHz) || beat <= 0 || blend <= 0)
    throw new TypeError("Invalid gamebird launch stroke parameters");
  const delta = Math.max(0, launchHz - beat), age = seconds - flushStart;
  const regular = seconds * beat * TAU + phase3 + launchSurplus(age, delta);
  const offset2 = wrapAngle(Math.PI / 2 - (flushStart + 0.105) * beat * TAU - phase3 - launchSurplus(0.105, delta));
  return regular + offset2 * smooth(0, blend, age) * (1 - smooth(0.57, 1.22, age));
}
function makeGamebird({ model, ground: ground2, path: path2, phase: phase3 = 0, activity, wingControl = {} } = {}) {
  const entry = animalSpecies[model?.key];
  if (!entry || !gamebirdKeys.has(model.key) && !yardSwimmers.has(model.key)) throw new TypeError("Expected a gamebird model");
  if (!Number.isFinite(phase3)) throw new TypeError("Expected finite phase");
  if (path2 != null && typeof path2 !== "function") throw new TypeError("Expected path(seconds, outVector2)");
  if (typeof ground2?.sample !== "function") throw new TypeError("Expected ground for gamebird animation");
  if (!wingControl || typeof wingControl !== "object") throw new TypeError("Expected wingControl object");
  const explicit = activity ?? entry.activity ?? entry.habitat;
  const mode = explicit === "ground" ? "walk" : explicit, web = yardSwimmers.has(model.key);
  const young = youngBirdKeys.has(model.key);
  if (!["walk", "forage", "alert", "flush", "flight", "dust-bathe", "display"].includes(mode)) throw new RangeError("Unsupported gamebird activity");
  if (young && ["flight", "flush"].includes(mode)) throw new RangeError("Downy young birds cannot fly");
  if (mode === "dust-bathe" && !dustBathBirds.has(model.key)) throw new RangeError("This bird does not dust-bathe");
  if (mode === "display" && !["indian-peacock", "turkey", "capercaillie", "black-grouse"].includes(model.key)) throw new RangeError("This bird has no display activity");
  const cfg = style[model.key], gaitTrack = yardBirdGait(model.key), { length: L, span: S } = entry;
  const measured = birdFlightTrack(model.key), beat = measured?.wingbeatHz ?? entry.beat;
  const pigeon = entry.profile === "pigeon", joints = new Float64Array(8);
  const glance = {};
  const ankle = model.anchors.ball ? new Vector314(...model.anchors.ball) : null;
  const base = makeFrame(), pose = {
    ...makeFrame(),
    phase: phase3,
    flight: 0,
    bank: 0,
    pitch: 0,
    seconds: 0,
    transforms: {},
    uv: new Vector25(),
    state: mode,
    action: "Standing"
  };
  const transforms = pose.transforms;
  for (const part2 of model.parts) transforms[part2.part] = new Matrix411().setPosition(part2.pivot);
  const part = (name) => model.parts.find((p) => p.part === name);
  const headPart = part("head"), neckPart = part("neck"), tailPart = part("tail"), hipPart = part("feet");
  if (!headPart || !tailPart || !hipPart) throw new TypeError("Gamebird model is missing an articulated part");
  const head = point(model.anchors.head, "head");
  const hip = point(model.anchors.feet, "feet"), [az, ay] = model.anchors.width;
  const wings2 = [];
  for (const [side2, id] of [[-1, "L"], [1, "R"]]) {
    const arm = part("arm" + id), hand2 = part("hand" + id);
    if (!arm || !hand2) throw new TypeError("Gamebird model is missing a wing joint");
    wings2.push({
      side: side2,
      shoulder: arm.pivot,
      delta: hand2.pivot.clone().sub(arm.pivot),
      arm: transforms[arm.part],
      hand: transforms[hand2.part]
    });
  }
  const feet = [new Matrix411(), new Matrix411()];
  const footVertices = hipPart.geo?.attributes.position;
  const fanPart = part("fan"), sicklePart = part("sickle");
  const tom = model.key === "turkey", lyre = model.key === "black-grouse", peacock = model.key === "indian-peacock";
  const quills = (p) => p ? transforms[p.part] = Array.from({ length: p.copies ?? 1 }, () => new Matrix411()) : null;
  const fan2 = quills(fanPart), sickle = quills(sicklePart);
  const drop = tom ? 0.733 : lyre ? 0.318 : model.key === "capercaillie" ? 0.477 : 0;
  const plumes = model.parts.filter((p) => /^train\d+$/.test(p.part)), train = [];
  for (let j = 0; j < plumes.length; j++) {
    const { part: part2, pivot: pivot3, copies } = plumes[j];
    transforms[part2] = Array.from({ length: copies }, (_, k) => {
      const shaft = new Matrix411();
      train[j + k * plumes.length] = { pivot: pivot3, shaft };
      return shaft;
    });
  }
  transforms.feet = feet;
  const solveLegs = birdLegs(model, transforms);
  transforms.armL = transforms.handL = transforms.armR = transforms.handR = null;
  const support = makeBirdSupport(model, ground2);
  const uv = new Vector25(), before = new Vector25(), after = new Vector25();
  const heading = new Vector314(), tmp = new Vector314(), wind = new Vector314();
  const rotate = new Matrix411(), scale = new Vector314(1, 1, 1);
  const anchor2 = new Vector25(), launchAt = Number.isFinite(wingControl.flushStart) ? wingControl.flushStart : 0;
  const flightPath = path2 ?? makeGamebirdFlightPath({ span: S, phase: phase3 * 0.17 });
  const radius = Math.min(3.12, 0.63 + S * 2.15);
  const clip = { windup: 0.78 + cfg.windup, clearance: 2.06, descent: 13.92, touchdown: 14.94, end: 16 };
  let automaticFlush = null, lastApproach = 0, lastTime = -Infinity, lastFlushSignal = 0, strokeStart = null;
  const mantlePart = part("mantle");
  const cover = mantlePart ? new Matrix411() : null;
  flightPath(0, anchor2);
  if (!Number.isFinite(anchor2.x + anchor2.y)) throw new RangeError("Gamebird path must return finite metre coordinates");
  const neck = neckPart?.pivot ?? head;
  const bill = point(model.anchors.beak, "beak");
  const shank = hip.y - model.foot;
  const chicken2 = !web && model.key !== "domestic-pigeon";
  const runner2 = model.key === "runner-duck";
  const transfer = model.key === "hen" || model.key === "rooster" ? 1 : model.key === "chick" ? 0.862 : 0.608;
  const dx = head.x - neck.x, dy = head.y - neck.y, inv = 1 / Math.max(1e-8, dx * dx + dy * dy);
  const steps = Math.round(16 * (gaitTrack?.cycleHz ?? 0.61 + 1.128 * cfg.stride));
  const gaitCycle = gaitTrack?.cycleHz != null ? steps / 16 : cfg.stride;
  const stride2 = shank * (0.98 + cfg.step * 1.52);
  const toe = new Vector314(), landingPoint = new Vector314(), stepFrame = makeFrame();
  const transform = new Matrix411(), end = new Vector314(), relative = new Vector314();
  const contact = [true, true], footLift = [0, 0];
  const displaySample = {}, dustSample = {};
  let cadence = 0, travel3 = 0, arc = 0, bob = 0, control;
  function readPath(seconds, out) {
    if (path2) path2(seconds, out);
    else flightPath(seconds, out);
    if (!Number.isFinite(out.x + out.y)) throw new TypeError("Expected finite path coordinates");
    return out;
  }
  function walkRoute(q, out) {
    const a = phase3 + TAU * q / arc;
    const radius2 = stride2 * arc / TAU;
    out.set(radius2 * Math.sin(a), -radius2 * Math.cos(a));
    return a;
  }
  function setSurface(seconds, kind, stage) {
    let a = control.heading ?? phase3;
    const forage2 = kind === "forage", walk8 = kind === "walk";
    const cycle2 = mod(seconds, 3.2);
    arc = forage2 ? 10 : steps;
    travel3 = walk8 ? seconds * steps / 16 : forage2 ? 2 * Math.floor(seconds / 3.2) + 2 * smooth(1.47, 3.077, cycle2) : 0;
    if (path2 && control.stridePhase != null) travel3 = control.stridePhase;
    cadence = travel3 + 0.326;
    if (path2) {
      const t = kind === "flush" ? 0 : seconds;
      readPath(t, uv);
      readPath(t - 6e-3, before);
      readPath(t + 6e-3, after);
      if (after.distanceToSquared(before) > 1e-14) a = Math.atan2(after.y - before.y, after.x - before.x);
    } else if (walk8 || forage2) a = walkRoute(travel3, uv);
    else {
      uv.copy(anchor2);
      if (kind === "flush") a = Math.atan2(0.18 * Math.sin(0.17 * phase3), 0.44 * Math.cos(0.17 * phase3));
    }
    ground2.sample(uv.x, uv.y, seconds, base);
    heading.copy(base.forward).multiplyScalar(Math.cos(a)).addScaledVector(base.across, Math.sin(a));
    orient(pose, base.up, heading);
    const stepping = (walk8 || forage2) && control.strideWeight !== 0;
    const bobGuide = stepping && chicken2 ? chickenStep(cadence, 1) * 81e-4 * transfer + 0.01 : Math.sin(TAU * travel3) ** 2 * (gaitTrack?.bodyBob ?? 0.038);
    bob = ((stepping ? bobGuide : 0) - stage * 0.195) * shank;
    offset(pose.position, base, 0, -model.foot + bob, 0);
    pose.uv.copy(uv);
    pose.pitch = pose.bank = pose.flight = 0;
    pose.state = kind;
    pose.seconds = seconds;
  }
  function footprint2(q, side2, seconds, out) {
    let a;
    if (path2) {
      const t = seconds + (q - travel3) * (control.strideSeconds ?? 16 / steps);
      readPath(t - 0.01, before);
      readPath(t + 0.01, after);
      a = after.distanceToSquared(before) > 1e-12 ? Math.atan2(after.y - before.y, after.x - before.x) : control.heading ?? phase3;
      readPath(t, after);
    } else a = walkRoute(q, after);
    const x = after.x + hip.x * Math.cos(a) - side2 * az * 0.334 * Math.sin(a);
    const z = after.y + hip.x * Math.sin(a) + side2 * az * 0.334 * Math.cos(a);
    ground2.sample(x, z, seconds, stepFrame);
    return out.copy(stepFrame.position);
  }
  function plantFeet(seconds, walking) {
    for (let i = 0; i < 2; i++) {
      const side2 = i * 2 - 1, gait2 = mod(cadence + 0.5 * i, 1), duty = gaitTrack?.stance ?? 0.586;
      const step2 = travel3 - gait2 + 0.5 * duty;
      let x = 0, z = 0, lift = 0;
      contact[i] = true;
      if (walking) {
        footprint2(step2, side2, seconds, toe);
        if (gait2 > duty) {
          const u = (gait2 - duty) / (1 - duty);
          footprint2(step2 + 1, side2, seconds, landingPoint);
          toe.lerp(landingPoint, smooth(0, 1, u));
          lift = Math.min(shank * 0.381, cfg.lift) * Math.sin(Math.PI * u) ** 1.619;
          contact[i] = false;
        }
        relative.subVectors(toe, pose.position);
        x = relative.dot(pose.forward) - hip.x;
        z = relative.dot(pose.across) - side2 * az * 0.334;
      }
      const m = feet[i].identity().setPosition(hip.x, hip.y, side2 * az * 0.334).elements;
      footLift[i] = lift;
      if (solveLegs) m[12] += x;
      else m[4] = -x / shank;
      if (!solveLegs) m[5] = 1 - lift / shank;
      if (solveLegs) m[14] += z;
      else m[6] = -z / shank;
    }
    support(pose, seconds, base, bob);
  }
  pose.support = contact;
  pose.footLift = footLift;
  function strokeAt(seconds, eventStart = null) {
    const manual = Number(wingControl.flush ?? 0);
    if (!Number.isFinite(manual)) throw new TypeError("wingControl.flush must be finite");
    const signal = clamp01(manual);
    if (signal > 0.52 && lastFlushSignal <= 0.52) strokeStart = seconds;
    lastFlushSignal = signal;
    const origin = Number.isFinite(wingControl.flushStart) ? wingControl.flushStart : eventStart ?? strokeStart;
    return origin == null ? seconds * beat * TAU + phase3 : gamebirdLaunchStroke(seconds, beat, phase3, origin, 0.19, measured?.launchHz);
  }
  function setFeet(seconds, flight2, walk8, launch2, landing) {
    for (let j = 0; j < 2; j++) {
      const side2 = j ? 1 : -1;
      const theta = seconds * TAU * gaitCycle + phase3 + j * Math.PI;
      const strideAngle = cfg.step * Math.cos(theta) * walk8;
      const lift = cfg.lift * Math.max(0, Math.sin(theta)) * walk8;
      const launchPush = -0.51 * launch2 * (1 - 0.3 * landing);
      const folded = flight2 * (1 - landing);
      const tuck = -1.24 * flight2 + 0.18 * landing - (ankle ? 1.57 * folded : 0);
      const angle = flight2 ? tuck + launchPush : strideAngle + launchPush;
      const stretch2 = flight2 ? 1 : Math.max(0.66, 1 - lift / Math.max(0.04, -model.foot));
      feet[j].makeRotationZ(angle).scale(scale.set(1, stretch2, 1)).setPosition(hip.x - 0.012 * launch2, hip.y + 8e-3 * launch2, side2 * az * (0.34 + 0.035 * launch2));
      if (ankle && folded > 0) {
        const m = feet[j];
        tmp.copy(ankle).applyMatrix4(m);
        m.elements[12] += folded * (hip.x - 0.827 * ankle.length() - tmp.x);
        m.elements[13] += folded * (hip.y + 0.194 * ay - tmp.y);
      }
    }
  }
  function animateWings(seconds, flight2, launch2, landing, stroke2, height) {
    const open = clamp01(Math.sqrt(flight2) * (1 + 0.91 * launch2 + 0.38 * landing));
    const unfold = smooth(0.08, 0.58, open);
    if (cover && unfold < 0.9999) {
      transforms.mantle = cover.copy(transforms.body).setPosition(tmp.copy(mantlePart.pivot).applyMatrix4(transforms.body)).scale(scale.set(1, 1, Math.max(1e-3, 1 - unfold)));
    } else transforms.mantle = null;
    if (open < 0.025) {
      transforms.armL = transforms.handL = transforms.armR = transforms.handR = null;
      return;
    }
    const power = Number(wingControl.power ?? 1), extraLift = Number(wingControl.lift ?? 0);
    const requestedGlide = wingControl.glide == null ? null : Number(wingControl.glide);
    if (!Number.isFinite(power + extraLift + (requestedGlide ?? 0))) throw new TypeError("Gamebird wing controls must be finite");
    const pause = requestedGlide ?? 0.24 * cfg.glide + (0.77 - 0.46 * cfg.glide) * smooth(
      0.842,
      1,
      0.5 + 0.5 * Math.sin(seconds * 1.84 + phase3 * 1.71)
    ) * (1 - launch2) * (1 - landing);
    if (pigeon) pigeonStroke(joints, stroke2, launch2, landing);
    else galliformStroke(joints, stroke2);
    const low = 1 - smooth(0.071, 0.435, height / S);
    const effort = pigeon ? 1 : cfg.flap * (1.189 + 0.154 * launch2 + 0.109 * landing);
    const active = (1 - pause) * clamp(power * effort, 0, 1.17) * (1 - low * 0.72);
    const raised = low * 0.39 + 0.217 * launch2 + 0.154 * pause + clamp(extraLift, -0.5, 1.2) * (pigeon ? 0.74 : 0.18);
    for (const { side: side2, arm, hand: hand2, shoulder, delta } of wings2) {
      const suffix = side2 < 0 ? "L" : "R";
      transforms["arm" + suffix] = arm;
      transforms["hand" + suffix] = hand2;
      const fold = 1 - open;
      const angle = active * joints[0] + raised + (pigeon ? 0.073 : 0.092) * landing;
      const sweep2 = active * joints[1] - 0.384 * fold;
      arm.makeRotationX(-side2 * angle).multiply(rotate.makeRotationY(side2 * sweep2)).multiply(rotate.makeRotationZ(active * joints[2])).setPosition(shoulder);
      if (open < 1) arm.scale(scale.setScalar(Math.max(0.048, open)));
      arm.premultiply(transforms.body);
      tmp.copy(delta).applyMatrix4(arm);
      const flex = active * joints[3] + 0.258 * fold;
      const handSweep = active * joints[4] - 0.147 * fold;
      hand2.copy(arm).multiply(rotate.makeRotationX(-side2 * flex)).multiply(rotate.makeRotationY(side2 * handSweep)).multiply(rotate.makeRotationZ(active * joints[5])).setPosition(tmp);
    }
  }
  function reach2(amt, out) {
    const bend = -0.476 * amt, turn = -1.98 * amt;
    transform.makeRotationZ(bend);
    out.subVectors(neck, hip).applyMatrix4(transform).add(hip);
    tmp.subVectors(head, neck).applyMatrix4(rotate.makeRotationZ(turn));
    out.add(tmp);
    tmp.subVectors(bill, head).applyMatrix4(rotate.makeRotationZ(-1.183 * amt));
    return out.add(tmp);
  }
  function headAndTail(seconds, kind, peck, launch2, flight2, landing, inspect2, attention = 0) {
    const q = kind === "display" ? mod(control.actionTime ?? seconds + phase3 * 0.17, 12) : 0;
    const court = kind === "display" ? sampleCourtship(model.key, q, displaySample) : null;
    const scan = kind === "forage" ? 0.233 : kind === "flight" ? 0.417 - 0.367 * flight2 : kind === "alert" ? 0.417 : 0.164;
    const watch2 = pigeon && attention > 0 && pigeonGaze(
      glance,
      seconds + phase3,
      wingControl.walkAmount ?? (kind === "walk" || kind === "forage")
    );
    const mix5 = watch2 ? (1 - peck) * attention : 0;
    const drift = scan * Math.sin(seconds * (kind === "alert" ? 1.72 : 0.831) + phase3 + 0.24 * Math.sin(seconds * 1.21));
    const look = drift * (1 - peck - mix5) + (watch2 ? watch2.yaw * mix5 : 0) + (court?.turn ?? 0);
    const extraNod = Number(wingControl.nod ?? 0);
    if (!Number.isFinite(extraNod)) throw new TypeError("Expected finite wing controls");
    const running = kind === "walk" || kind === "forage";
    const probe = running && !chicken2 ? (model.key === "domestic-pigeon" ? 0.045 : gaitTrack?.headCounter ?? 0.08) * Math.sin(2 * TAU * travel3 + 0.371) * (1 - peck) : 0;
    let amount = 0;
    if (peck > 1e-4) {
      let lo = 0, hi = 1.242;
      for (let j = 0; j < 10; j++) {
        const a = (lo + hi) * 0.5;
        if (reach2(a, end).y > model.foot + 2e-3 - bob) lo = a;
        else hi = a;
      }
      amount = peck * (lo + hi) * 0.5;
    }
    const breathing = Math.sin(seconds * 2.445 + phase3);
    const nod = (court?.nod ?? 0) + (watch2 ? watch2.pitch * mix5 : 0) + (kind === "alert" ? 0.025 : 0.043) * Math.sin(seconds * 1.87 + phase3) * (1 - peck - mix5) - 1.183 * amount + 0.103 * launch2 + 0.096 * landing + clamp(extraNod, -1, 1) * 0.22;
    const bend = -0.476 * amount + (running ? 0.024 * Math.sin(2 * TAU * travel3) : 0) - (pigeon ? 0.047 : 0.151) * launch2 + 0.063 * landing + (court?.body ?? 0);
    const pivot3 = transform.makeRotationZ(bend);
    const stepping = web && running && control.strideWeight !== 0;
    if (stepping) {
      const sway = runner2 ? runnerLean(cadence, 0) : (gaitTrack?.roll ?? 0.116) * Math.cos(TAU * travel3 + 0.413);
      pivot3.multiply(rotate.makeRotationX(sway * (1 - peck)));
    }
    if (model.anchors.upright && flight2 > 0) pivot3.multiply(rotate.makeRotationZ(-model.anchors.upright[0] * flight2));
    tmp.copy(hip).applyMatrix4(pivot3);
    pivot3.setPosition(tmp.subVectors(hip, tmp));
    transforms.body.copy(pivot3);
    if (cover) cover.copy(pivot3).setPosition(tmp.copy(mantlePart.pivot).applyMatrix4(pivot3));
    const turn = (court?.neck ?? 0) + (watch2 ? watch2.bend * mix5 : 0) - 1.98 * amount + probe - 0.52 * pose.pitch - (pigeon ? 0.079 : 0.21) * launch2 + 0.043 * landing + 0.027 * breathing * (1 - peck) - (pigeon ? 0.742 * flight2 * (1 - 0.37 * landing) : 0);
    if (neckPart) {
      tmp.copy(neck).applyMatrix4(pivot3);
      transforms.neck.makeRotationY(watch2 ? watch2.turn * mix5 : look * 0.277).multiply(rotate.makeRotationZ(turn)).setPosition(tmp);
      if (stepping && runner2) transforms.neck.multiply(rotate.makeRotationX(runnerLean(cadence, 1) * (1 - peck)));
      end.subVectors(head, neck).applyMatrix4(transforms.neck);
    } else end.copy(head);
    transforms.head.makeRotationY(look).multiply(rotate.makeRotationZ(nod - (pigeon ? 0.93 : 0.44) * pose.pitch)).setPosition(end);
    if (watch2) transforms.head.multiply(rotate.makeRotationX(watch2.roll * mix5));
    const gosling2 = model.key === "gosling";
    if ((chicken2 || gosling2) && running && neckPart && control.strideWeight !== 0) {
      const gain = transfer * (1 - peck) * stride2 / (2 * 128);
      const scanTime = seconds + phase3 / TAU * 3.2;
      const x = gosling2 ? 0.534 * L * goslingScan(scanTime, 2) * (1 - peck) : chickenStep(cadence, 0) * gain;
      const y = gosling2 ? 0.614 * L * goslingScan(scanTime, 3) * (1 - peck) : chickenStep(cadence, 2) * gain;
      const m = transforms.neck.elements;
      m[0] += dx * inv * x;
      m[4] += dy * inv * x;
      m[1] += dx * inv * y;
      m[5] += dy * inv * y;
      end.subVectors(head, neck).applyMatrix4(transforms.neck);
      transforms.head.setPosition(end);
    }
    if (pigeon && running && peck < 1 && control.strideWeight !== 0) {
      const dx2 = 0.5 * stride2 * pigeonHold(cadence) * (1 - peck);
      transforms.head.elements[12] += dx2;
      transforms.neck.elements[4] += dx2 / Math.max(0.01, head.y - neck.y);
    }
    const tail = tailPart.pivot;
    const signal = inspect2 && drop ? 0.41 + 0.182 * Math.cos(seconds * 2.35 + phase3) : 0;
    const lift = court?.raise ?? signal;
    const show = court?.spread ?? 0.462 * signal;
    const flare = lyre ? 0.34 : model.key === "capercaillie" ? 0.23 : tom ? 0.63 : 0.116;
    transforms.tail.makeRotationY(0.082 * Math.sin(seconds * 0.833 + phase3)).multiply(rotate.makeRotationZ(bend * 0.761 - pose.pitch + 0.041 * Math.sin(seconds * 1.213 + phase3) - 0.33 * landing - (peacock ? 0.291 : lyre ? 0.674 : tom ? 0.593 : 1.021) * lift)).setPosition(tmp.copy(tail).applyMatrix4(pivot3));
    const extra = fan2 ? 0.147 : peacock ? 0 : model.key === "capercaillie" ? 2.54 : 1.027;
    transforms.tail.scale(scale.set(1, 1, 1 + flare * (flight2 + 0.363 * Number(inspect2)) + 0.45 * landing + show * extra));
    if (fan2) poseFan(lift, show, flight2);
    if (train.length) poseTrain(q, court, flight2);
    if (court) {
      pose.display = show;
      if (court.wing > 1e-3) strutWings(court.wing, q);
      if (!peacock) pose.action = show > 0.6 ? "Displaying" : q < 6 ? "Raising tail" : "Folding tail";
    }
  }
  function poseFan(raise, spread, flight2 = 0) {
    const tilt = (tom ? 1.31 : 1.593) * (1 - raise) + (tom ? 0.312 : lyre ? 0.75 : 0.178) * raise + 0.09 * flight2;
    const angle = (tom ? 0.234 : 0.315) + (tom ? 1.153 : lyre ? 0.73 : 0.891) * spread + 0.333 * flight2;
    const root = tmp.copy(fanPart.pivot).applyMatrix4(transforms.body);
    for (let i = 0; i < fan2.length; i++) {
      const f = 2 * i / (fan2.length - 1) - 1;
      fan2[i].makeRotationZ(tilt + (0.115 - 0.064 * spread) * f * f + 7e-3 * f).multiply(rotate.makeRotationX(f * angle)).multiply(rotate.makeRotationY(0.209 * f - 0.081)).premultiply(transforms.body).setPosition(root);
    }
    if (sickle) for (let i = 0; i < sickle.length; i++) {
      const sign = i % 2 ? 1 : -1;
      sickle[i].makeRotationZ(tilt - 0.28 - (i < 2 ? 0.107 : 0)).multiply(rotate.makeRotationX(sign * (0.173 + 0.609 * spread + (i < 2 ? 0.17 : 0.044)))).multiply(rotate.makeRotationY(i % 2 ? 0 : Math.PI)).premultiply(transforms.body).setPosition(root);
    }
  }
  function strutWings(amount, q) {
    const low = smooth(0.04, 1, amount);
    if (!peacock) {
      if (!cover) return;
      const pivot3 = wings2[0].shoulder;
      rotate.makeRotationZ(drop * low);
      tmp.subVectors(mantlePart.pivot, pivot3).applyMatrix4(rotate).add(pivot3);
      cover.copy(transforms.body).multiply(rotate).scale(scale.set(1, 1, 1 + low * (tom ? 0.036 : lyre ? 0.041 : 0.076))).setPosition(tmp.applyMatrix4(transforms.body));
      return;
    }
    const shake = 0.081 * Math.sin(TAU * peacockWingShakeHz * q + phase3);
    const open = 0.014 + 0.986 * smooth(0, 0.84, amount);
    if (cover) {
      const fold = 1 - smooth(0.16, 0.763, amount);
      transforms.mantle = fold > 6e-3 ? cover.scale(scale.set(0.58 + 0.42 * fold, 0.51 + 0.49 * fold, fold)) : null;
    }
    for (const wing of wings2) {
      const { arm, hand: hand2, shoulder, delta, side: s } = wing, id = s < 0 ? "L" : "R";
      arm.makeRotationX(s * (0.949 + shake - 0.183 * (1 - low))).multiply(rotate.makeRotationY(s * 0.092)).multiply(rotate.makeRotationZ(0.011)).scale(scale.setScalar(open)).setPosition(shoulder).premultiply(transforms.body);
      hand2.makeRotationX(s * (1.518 + shake)).multiply(rotate.makeRotationY(s * (-1.154 - 0.162 * (1 - low)))).multiply(rotate.makeRotationZ(0.331)).scale(scale.setScalar(open)).premultiply(transforms.body).setPosition(end.copy(delta).applyMatrix4(arm));
      transforms["arm" + id] = arm;
      transforms["hand" + id] = hand2;
    }
  }
  function poseTrain(q, court, flight2 = 0) {
    const show = court?.spread ?? 0, raise = court?.raise ?? 0;
    const rattle = court?.rattle ?? 0, shiver = court?.shiver ?? 0;
    const phaseAt = TAU * peacockTrainRattleHz * q + phase3;
    if (rattle) transforms.tail.multiply(rotate.makeRotationY(rattle * 2e-3 * Math.sin(phaseAt)));
    const b = transforms.body.elements, tilt = Math.atan2(b[1], b[0]);
    const rootY = tmp.copy(train[0].pivot).applyMatrix4(transforms.body).y;
    const base2 = flight2 ? 0 : bob;
    const folded = Math.acos(clamp((model.foot + 0.011 - base2 - rootY) / model.anchors.train[1], -0.95, 0.95)) - tilt;
    for (let i = 0; i < train.length; i++) {
      const f = i / (train.length - 1) * 2 - 1, angle = f * 1.216 * (0.035 + 0.965 * show);
      const shaft = train[i].shaft;
      const delay = 6e-3 * Math.abs(f), radius2 = model.anchors.train[1] * (1 - 0.042 * f * f);
      const tremor = rattle * (17e-4 - 6e-4 * Math.abs(f)) / radius2 * Math.sin(phaseAt - TAU * peacockTrainRattleHz * delay) + shiver * 9e-3 * Math.sin(TAU * peacockTrainShiverHz * (q - delay) + phase3);
      shaft.makeRotationZ(folded * (1 - raise) + 0.036 * raise + flight2 * 0.025 - 0.112 * f * f).multiply(rotate.makeRotationX(angle + tremor)).scale(scale.setScalar(1 - 0.042 * f * f)).premultiply(transforms.body).setPosition(tmp.copy(train[i].pivot).applyMatrix4(transforms.body));
    }
    if (court) pose.action = show > 0.8 ? "Displaying train" : q > 6 ? "Folding train" : show > 0.3 ? "Opening train" : "Raising train";
  }
  function dustBath(seconds) {
    const q = mod(control.actionTime ?? seconds + phase3 * 0.31, 12);
    const out = control.actionRemaining == null ? q : Math.max(q, 11.94 - 1.31 * control.actionRemaining);
    const trace = sampleHenDustTrack(q, dustSample);
    const settle = smooth(0, 0.95, q) * (1 - smooth(10.3, 11.8, out));
    const side2 = clamp((trace.silhouette - 0.9) / 0.54, 0, 1), shake = clamp((trace.motion - 5) / 28, 0, 1) * (1 - smooth(10.8, 11.8, out));
    const rubbing = settle * (0.56 + 0.44 * side2) * (0.9 + 0.1 * Math.sin(seconds * 2.7 + phase3)), flick = side2 * Math.max(0, Math.sin(seconds * 8.6 + phase3)) ** 4;
    setSurface(seconds, "dust-bathe", 0);
    pose.action = out < 0.95 ? "Settling into dust" : out < 2.4 ? "Raking dust" : out < 8.5 ? "Dust-bathing" : out < 10.5 ? "Shaking plumage" : "Lifting chest";
    const roll = rubbing + 0.065 * shake * Math.sin(seconds * 37);
    const rot = transforms.body.makeRotationX(roll).multiply(rotate.makeRotationZ(-0.09 * settle + 0.027 * shake * Math.cos(seconds * 31)));
    const clearance = Math.hypot(ay * 1.13 * Math.cos(roll), az * 1.03 * Math.sin(roll));
    offset(pose.position, base, 0, Toward(-model.foot, clearance + 8e-3 * L, settle), 0);
    pose.pitch = pose.bank = pose.flight = 0;
    if (cover) transforms.mantle = cover.copy(rot).setPosition(tmp.copy(mantlePart.pivot).applyMatrix4(rot));
    const headTuck = clamp((0.36 - trace.headRise) / 0.36, 0, 1);
    const look = 0.13 * Math.sin(seconds * 2.8 + phase3);
    const rake = settle * (0.373 + 0.704 * headTuck + 0.047 * (1 - side2) * Math.sin(seconds * 6.2));
    tmp.copy(neck).applyMatrix4(rot);
    transforms.neck.makeRotationZ(-rake).premultiply(rot).setPosition(tmp);
    end.subVectors(head, neck).applyMatrix4(transforms.neck);
    transforms.head.makeRotationY(look).multiply(rotate.makeRotationZ(-settle * 0.29 * headTuck - 0.14 * side2 * settle * Math.sin(seconds * 3.1))).premultiply(rot).setPosition(end);
    transforms.tail.copy(rot).multiply(rotate.makeRotationY(0.07 * shake * Math.sin(seconds * 24))).setPosition(tmp.copy(tailPart.pivot).applyMatrix4(rot));
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1, kick2 = settle * (0.42 + 0.25 * Math.max(0, Math.sin(seconds * 7.9 + i * Math.PI)));
      feet[i].makeRotationZ(-kick2).multiply(rotate.makeScale(1, 1 - 0.57 * settle, 1)).setPosition(hip.x, hip.y + settle * shank * 0.39, sign * az * 0.334);
      if (footVertices) {
        const m = feet[i].elements, soil = -Toward(-model.foot, clearance + 8e-3 * L, settle);
        let floor3 = Infinity;
        for (let j = 0; j < footVertices.count; j++) floor3 = Math.min(
          floor3,
          footVertices.getX(j) * m[1] + footVertices.getY(j) * m[5] + footVertices.getZ(j) * m[9] + m[13]
        );
        m[13] += Math.max(0, soil - floor3);
      }
      contact[i] = settle < 0.2;
      footLift[i] = 0;
    }
    const open = (side2 * (0.54 + 0.32 * flick) + 0.27 * shake) * settle;
    if (open > 4e-3) {
      if (cover) transforms.mantle = cover.copy(rot).scale(scale.set(1, 1, 1 - 0.136 * open));
      for (const wing of wings2) {
        const s = wing.side, id = s < 0 ? "L" : "R";
        const amount = open * (s < 0 ? 0.46 : 1);
        const span = smooth(1e-3, 0.144, open) * (0.233 + 0.364 * amount);
        const angle = 0.114 + amount * (0.703 + 0.213 * flick);
        transforms["arm" + id] = wing.arm.makeRotationX(-0.79 * roll - s * angle).multiply(rotate.makeRotationY(-s * (1.337 - 0.514 * amount))).scale(scale.setScalar(Math.max(4e-3, span))).premultiply(rot).setPosition(tmp.copy(wing.shoulder).applyMatrix4(rot));
        end.copy(wing.delta).applyMatrix4(wing.arm);
        transforms["hand" + id] = wing.hand.copy(wing.arm).multiply(rotate.makeRotationX(s * 0.176)).multiply(rotate.makeRotationY(-s * (0.204 + 0.157 * flick))).setPosition(end);
      }
    } else transforms.armL = transforms.handL = transforms.armR = transforms.handR = null;
    if (fan2) poseFan(0, 0);
    solveLegs?.(transforms, settle);
    return pose;
  }
  const Toward = (a, b, u) => a + (b - a) * u;
  function grounded(seconds, kind, clipT = null) {
    transforms.mantle = cover;
    transforms.armL = transforms.handL = transforms.armR = transforms.handR = null;
    const forage2 = kind === "forage", walk8 = kind === "walk";
    let peck = 0, stage = 0, landing = 0;
    if (forage2) {
      const local = mod(seconds, 3.2);
      const dip2 = (t, hold) => smooth(0, 0.202, t) * (1 - smooth(0.202 + hold, 0.429 + hold, t));
      peck = control.peck ?? (pigeon ? pigeonDip(local) : model.key === "duckling" ? ducklingDip(local / 3.2) : chicken2 ? grainDip(local / 1.47) : Math.max(dip2(local - 0.117, 0.069), dip2(local - 0.81, 0.044)));
      pose.action = peck > 0.081 ? "Pecking" : "Foraging";
    } else pose.action = kind === "alert" ? "Alert" : walk8 ? "Walking" : kind === "display" ? "Displaying" : "Standing";
    if (clipT != null) {
      stage = smooth(clip.windup - 0.446, clip.windup - 0.154, clipT) * (1 - smooth(clip.windup - 0.154, clip.windup, clipT));
      landing = clipT < clip.touchdown ? 0 : 1 - smooth(clip.touchdown, clip.touchdown + 0.341, clipT);
      pose.action = clipT < clip.windup - 0.467 ? "Alert" : clipT < clip.windup ? "Crouching" : landing > 0.02 ? "Landing" : "Settling";
    }
    setSurface(seconds, clipT != null ? "flush" : kind, stage);
    plantFeet(seconds, (walk8 || forage2) && control.strideWeight !== 0);
    const attention = clipT == null ? 1 : clipT < clip.windup ? 1 - smooth(clip.windup - 0.42, clip.windup - 0.04, clipT) : smooth(clip.touchdown, clip.touchdown + 0.35, clipT);
    headAndTail(seconds, kind, peck, stage, 0, landing, kind === "alert" && clipT == null, attention);
    solveLegs?.(transforms);
    return pose;
  }
  function airborne2(seconds, clipT = null, windInput = null, clipOrigin = launchAt) {
    let u, launch2 = 0, landing = 0, flight2 = 1, airTime = seconds;
    if (clipT != null) {
      u = clamp01((clipT - clip.windup) / (clip.touchdown - clip.windup));
      launch2 = 1 - smooth(clip.windup, clip.clearance, clipT);
      flight2 = smooth(clip.windup, clip.windup + (pigeon ? 0.36 : 0.78), clipT) * (1 - smooth(clip.descent, clip.touchdown, clipT));
      landing = smooth(clip.descent, clip.touchdown, clipT);
      airTime = clipT - clip.windup;
      readPath(14.15 * u, uv);
      if (path2) {
        readPath(14.15 * u - 0.035, before);
        readPath(14.15 * u + 0.035, after);
        heading.set(after.x - before.x, 0, after.y - before.y);
      } else heading.set(0, 0, 0);
    } else {
      u = 0;
      const a = seconds * (TAU / (4.8 + L)) + phase3;
      if (path2) {
        path2(seconds, uv);
        path2(seconds - 0.035, before);
        path2(seconds + 0.035, after);
        if (!Number.isFinite(uv.x + uv.y + before.x + before.y + after.x + after.y))
          throw new RangeError("Gamebird path must return finite metre coordinates");
        heading.set(after.x - before.x, 0, after.y - before.y);
      } else {
        const r = Math.min(1.65, radius * 0.76);
        uv.set(r * Math.sin(a) - r * Math.sin(phase3), 0.5 * r * (1 - Math.cos(a)));
        heading.set(Math.cos(a), 0, Math.sin(a));
      }
      if (!path2 && uv.length() > radius) uv.setLength(radius);
      flight2 = 1;
      launch2 = clamp01(wingControl.flush ?? 0);
      landing = 0;
    }
    ground2.sample(uv.x, uv.y, seconds, base);
    if (clipT != null && !path2) {
      const a = TAU * u + phase3 * 0.17;
      heading.set(0.44 * Math.cos(a), 0, 0.18 * Math.sin(a));
    }
    const tangentX = heading.x, tangentZ = heading.z;
    if (heading.lengthSq() < 1e-8) heading.copy(base.forward);
    else heading.copy(base.forward).multiplyScalar(tangentX).addScaledVector(base.across, tangentZ);
    orient(pose, base.up, heading);
    const rise2 = clipT == null ? 1 : pigeon ? pigeonClimb(airTime) : smooth(clip.windup, clip.clearance, clipT);
    const altitude = (0.216 + S * 0.694) * rise2 * (clipT == null ? 1 : 1 - smooth(clip.descent, clip.touchdown, clipT));
    const flutter = flight2 * S * (0.021 * Math.sin(TAU * beat * airTime + phase3) + 9e-3 * Math.sin(TAU * beat * 0.51 * airTime + 0.73 * phase3));
    const bank = clipT == null ? 0.12 * Math.sin(seconds * 0.8 + phase3) : 0.19 * Math.sin(TAU * u + phase3 * 0.17) * (1 - 0.65 * landing);
    const release = clipT == null ? 1 : smooth(clip.windup, clip.windup + 0.146, clipT);
    const flying = release * (clipT == null ? 1 : 1 - smooth(clip.touchdown - 0.183, clip.touchdown, clipT));
    pose.bank = bank * flying;
    pose.pitch = clipT == null ? 0.035 * Math.sin(seconds * 1.3 + phase3) : flying * (0.23 * launch2 + (pigeon ? 0.58 : -0.095) * landing + 0.035 * Math.sin(TAU * u + phase3));
    offset(pose.position, base, 0, -model.foot + altitude + flutter, 0);
    if (windInput?.isVector3) pose.position.addScaledVector(wind.copy(windInput), Math.min(L * 0.038, 0.016) * flight2);
    pose.uv.copy(uv);
    pose.flight = clamp01(flight2);
    pose.state = clipT == null ? "flight" : "flush";
    pose.action = clipT == null ? "Flying" : launch2 > 0.2 ? "Taking off" : landing > 0.2 ? "Landing" : "Flying";
    pose.seconds = seconds;
    const stroke2 = Number(wingControl.stroke ?? strokeAt(seconds, clipT == null ? null : clipOrigin + clip.windup));
    if (!Number.isFinite(stroke2)) throw new TypeError("wingControl.stroke must be finite");
    setFeet(seconds, flight2, 0, launch2 * flight2, landing * flight2);
    contact[0] = contact[1] = false;
    footLift[0] = footLift[1] = 0;
    headAndTail(seconds, "flight", 0, launch2 * release, flight2, landing, 0);
    animateWings(seconds, flight2, launch2, landing, stroke2, altitude);
    if (pigeon) {
      transforms.head.multiply(rotate.makeRotationZ(joints[6] * flight2));
      transforms.tail.multiply(rotate.makeRotationZ(joints[7] * flight2));
    }
    if (clipT != null && clipT >= clip.touchdown) return grounded(seconds, "alert", clipT);
    solveLegs?.(transforms);
    return pose;
  }
  return (frame) => {
    control = frame;
    const seconds = frame?.seconds;
    if (!Number.isFinite(seconds)) throw new TypeError("Expected finite elapsed seconds");
    if (frame.actionTime != null && !Number.isFinite(frame.actionTime)) throw new TypeError("Expected finite local actionTime");
    const requested = frame.gait === "ground" ? "walk" : frame.gait ?? mode;
    if (drop || peacock) pose.display = 0;
    pose.seconds = seconds;
    if (seconds < lastTime - 1e-5) {
      automaticFlush = null;
      lastApproach = 0;
      lastFlushSignal = 0;
      strokeStart = null;
    }
    lastTime = seconds;
    const approach = Number(wingControl.approach ?? 0);
    if (!Number.isFinite(approach) || approach < 0 || approach > 1) throw new RangeError("wingControl.approach must be in [0, 1]");
    if (!young && mode !== "flush" && requested !== "dust-bathe" && requested !== "display" && approach >= 0.72 && lastApproach < 0.72) automaticFlush = seconds;
    lastApproach = approach;
    const manualFlush = Number(wingControl.flush ?? 0);
    if (!Number.isFinite(manualFlush)) throw new TypeError("wingControl.flush must be finite");
    if (!young && mode !== "flush" && requested !== "dust-bathe" && requested !== "display" && manualFlush > 0.52 && lastFlushSignal <= 0.52 && automaticFlush == null) automaticFlush = seconds;
    if (mode !== "flight" && mode !== "flush") lastFlushSignal = clamp01(manualFlush);
    if (mode === "flight") return airborne2(seconds, null, frame.wind);
    if (requested === "dust-bathe") {
      if (!dustBathBirds.has(model.key)) throw new RangeError("This bird does not dust-bathe");
      return dustBath(seconds);
    }
    if (requested === "display") {
      if (!["indian-peacock", "turkey", "capercaillie", "black-grouse"].includes(model.key)) throw new RangeError("This bird has no display activity");
      return grounded(seconds, "display");
    }
    if (mode === "flush") {
      const start = Number.isFinite(wingControl.flushStart) ? wingControl.flushStart : launchAt;
      const clipT = ((seconds - start) % clip.end + clip.end) % clip.end;
      if (clipT < clip.windup) return grounded(seconds, "alert", clipT);
      if (clipT < clip.touchdown) return airborne2(seconds, clipT, frame.wind, start);
      return grounded(seconds, "alert", clipT);
    }
    if (automaticFlush != null) {
      const clipT = seconds - automaticFlush;
      if (clipT < clip.end) {
        if (clipT < clip.windup) return grounded(seconds, "alert", clipT);
        if (clipT < clip.touchdown) return airborne2(seconds, clipT, frame.wind, automaticFlush);
        return grounded(seconds, "alert", clipT);
      }
      automaticFlush = null;
    }
    return grounded(seconds, requested);
  };
}

// ../../maxliebscher/animajs/src/birds.js
var strollingBirdKeys = /* @__PURE__ */ new Set(["magpie", "starling"]);
function makeBird(options = {}) {
  const { model, ground: ground2, water: water3, bed, perch, path: path2, phase: phase3 = 0, wingControl } = options;
  let { activity } = options;
  if (gamebirdKeys.has(model?.key) || yardSwimmers.has(model?.key) && ["ground", "walk", "alert", "forage"].includes(activity))
    return makeGamebird(options);
  const entry = animalSpecies[model.key], profile = entry.profile;
  activity = activity ?? entry.activity;
  const { key } = model;
  if (youngBirdKeys.has(model.key) && ["flight", "flush"].includes(activity)) throw new RangeError("Downy young birds cannot fly");
  const flight2 = activity === "flight", branch = activity === "perch", swim = activity === "swim", wade = activity === "wade";
  if (!flight2 && activity !== entry.habitat && !(activity === "ground" && strollingBirdKeys.has(key))) throw new RangeError("Unsupported bird activity");
  if (path2 != null && typeof path2 !== "function") throw new TypeError("Expected path(seconds, outVector2)");
  const surface = swim || wade ? water3 : ground2;
  if (branch ? typeof perch !== "function" : typeof surface?.sample !== "function") {
    throw new TypeError("Expected " + (branch ? "perch" : swim || wade ? "water" : "ground") + " for " + activity);
  }
  if (wade && bed != null && typeof bed.sample !== "function") throw new TypeError("Expected bed surface for wade");
  const support = activity === "ground" ? ground2 : wade ? bed : null;
  const plant = support ? makeBirdSupport(model, support) : null;
  const { length: L, span: S, beat } = entry;
  const flyHigh = ["kite", "soar", "stork", "crane", "gull"].includes(profile);
  const quick2 = ["swift", "swallow", "martin", "tern", "kingfisher"].includes(profile);
  const owl = profile === "owl", swan2 = !!model.anchors.airHead;
  const young = youngBirdKeys.has(model.key), yard = yardSwimmers.has(model.key), upright = model.anchors.upright?.[0] ?? 0;
  const waterTrack = yardBirdWaterTrack(model.key) ?? birdWaterTrack(model.key);
  const groundTrack = birdGroundTrack(key), groundSample = {};
  const { width: [az, ay], head: headAt, feet: hipAt } = model.anchors;
  const base = makeFrame(), heading = new Vector315(), uv = new Vector26(), before = new Vector26(), after = new Vector26();
  const head = new Vector315().fromArray(headAt), hip = new Vector315().fromArray(hipAt);
  const airHead = swan2 ? new Vector315().fromArray(model.anchors.airHead) : null;
  const neck = model.parts.find((p) => p.part === "neck")?.pivot;
  const movement = new Matrix412(), temp = new Matrix412(), v7 = new Vector315();
  const transforms = {};
  for (const p of model.parts) transforms[p.part] = new Matrix412().setPosition(p.pivot);
  const pose = {
    ...makeFrame(),
    phase: phase3,
    flight: flight2 ? 1 : 0,
    bank: 0,
    pitch: 0,
    seconds: 0,
    transforms,
    state: activity,
    action: flight2 ? "Flying" : branch ? "Perched" : swim ? "Swimming" : wade ? "Wading" : "Standing",
    uv
  };
  const wings2 = [];
  if (swan2) transforms[flight2 ? "neck" : "neckAir"] = null;
  if (swan2 && flight2) transforms.body = null;
  const tucked = model.anchors.tuckedHead;
  if (tucked) transforms[flight2 ? "neck" : "tuckedNeck"] = null;
  if (flight2) transforms.mantle = null;
  for (const [s, id] of [[-1, "L"], [1, "R"]]) {
    const arm = "arm" + id, hand2 = "hand" + id;
    const shoulder = model.parts.find((p) => p.part === arm).pivot;
    const wrist = model.parts.find((p) => p.part === hand2).pivot;
    if (flight2) wings2.push({ s, shoulder, delta: wrist.clone().sub(shoulder), arm: transforms[arm], hand: transforms[hand2] });
    else transforms[arm] = transforms[hand2] = null;
  }
  const legs = swim && !model.anchors.webbed ? null : [new Matrix412(), new Matrix412()];
  const trailing = !!transforms.trailing && flight2;
  if (transforms.trailing) transforms.trailing = trailing ? legs : null;
  transforms.feet = trailing ? null : legs;
  const solveLegs = birdLegs(model, transforms);
  const walking = legs && model.anchors.digit && !flight2 && !branch;
  const steps = walking && !wingControl?.externalFeet ? birdSteps(model, entry, support || surface, path2, phase3) : null;
  const paddle = model.anchors.webbed && makePaddles(model, L, phase3, flight2);
  const tail = model.parts.find((p) => p.part === "tail").pivot;
  const stream = flight2 && neck && ["duck", "goose", "grebe"].includes(profile);
  const neckAxis = stream ? Math.atan2(head.y - neck.y, head.x - neck.x) : 0;
  const headForm = stream ? new Vector315(yard ? 0.965 : 0.906, yard ? 0.862 : profile === "duck" ? 0.652 : 0.776, yard ? 0.94 : 0.864) : null;
  const airRoot = stream ? neck.clone() : null;
  if (stream) {
    const body = transforms.body;
    body.makeScale(1, upright ? 0.988 : yard ? 0.784 : 0.772, 0.929);
    if (upright) body.multiply(temp.makeRotationZ(-upright * 0.97));
    body.elements[13] = ay * 0.088;
    airRoot.applyMatrix4(body);
  }
  const track2 = birdFlightTrack(key), hz = (track2?.wingbeatHz ?? beat) * TAU;
  const guide = flight2 ? flightGuide(profile) : null;
  const pigeon = profile === "pigeon" || profile === "dove";
  const columba2 = !flight2 && (pigeon || profile === "dove");
  const gaze = branch && !columba2 ? perchedGaze(entry) : null;
  const glance = {};
  const falcon2 = profile === "falcon" || profile === "hawk";
  let nodBeat = 0, tailBeat = 0;
  const glide = flyHigh || owl ? 0.98 : quick2 ? 0.82 : profile === "falcon" ? 0.63 : 0.21;
  const barn = key === "barn-owl";
  const glideArm = owl ? barn ? 0.022 : -8e-3 : profile === "gull" || profile === "tern" ? 0.121 : 0.197;
  const glideSweep = owl ? barn ? 0.019 : 0.053 : -0.033;
  const glideFlex = owl ? barn ? -0.075 : -4e-3 : profile === "gull" || profile === "tern" ? -0.217 : 0;
  const glideHand = owl ? barn ? 0.245 : 0.19 : -0.03;
  const patrolRadius = Math.min(3.12, 0.63 + S * 2.15);
  const speed = TAU / (quick2 ? 3.29 : flyHigh ? 7.34 : 4.65 + L);
  const cycle2 = profile === "wagtail" ? 5.72 : Math.max(1.42, 3.8 - 1.6 * L);
  function soaring(t, wind) {
    const a = t * speed + phase3, c = Math.cos(a), s = Math.sin(a);
    const r = patrolRadius;
    let dx = c, dz = 0.71 * s;
    if (path2) {
      path2(t, uv);
      path2(t - 7e-3, before);
      path2(t + 7e-3, after);
      if (!Number.isFinite(uv.x + uv.y + before.x + before.y + after.x + after.y))
        throw new RangeError("Bird path must return finite metre coordinates");
      dx = after.x - before.x;
      dz = after.y - before.y;
    } else uv.set(r * s, -0.71 * r * c);
    surface.sample(uv.x, uv.y, t, base);
    const stroke2 = wingControl?.stroke ?? hz * t + phase3;
    const pause = wingControl?.glide ?? (wingControl?.clearance ?? 1) * (track2?.soarCycles ? buzzardGlide(stroke2) : glide * smooth(-0.15, 0.55, Math.sin(2.1 * a + phase3)));
    const turn = Math.cos(a * 2 + phase3);
    const height = (quick2 ? 0.36 : 0.41 + S * 0.68) + S * (0.104 * Math.sin(2 * a) + 0.015 * Math.sin(stroke2 - 1.2) * (1 - pause));
    offset(pose.position, base, 0, height, 0);
    if (wind) pose.position.addScaledVector(wind, Math.min(L * 0.061, 0.023) * turn);
    heading.copy(base.forward).multiplyScalar(dx).addScaledVector(base.across, dz);
    orient(pose, base.up, heading);
    pose.bank = -0.16 - 0.145 * (1 - turn) + (quick2 ? 0.083 : 0) * Math.sin(3 * a);
    pose.pitch = stream || swan2 ? 0.034 * Math.cos(2 * a) - 0.012 : 0.088 * Math.cos(2 * a) - 0.073;
    pose.action = pause > 0.71 ? "Gliding" : turn < -0.54 ? "Banking" : "Flying";
    const active = (1 - pause) * (wingControl?.power ?? 1);
    const q = guide(stroke2);
    pose.strokePitch = falcon2 ? 0.57 * q[6] * active : 0;
    pose.pitch += pose.strokePitch;
    nodBeat = falcon2 ? -pose.strokePitch - 0.43 * q[7] * active : pigeon ? active * q[6] : 0;
    tailBeat = falcon2 ? 0.38 * q[6] * active : pigeon ? active * q[7] : 0;
    const strokeAngle = active * q[0] + glideArm * pause + (wingControl?.lift ?? 0);
    const angle = strokeAngle > 1.039 ? 1.039 + 0.154 * Math.tanh((strokeAngle - 1.039) / 0.154) : strokeAngle;
    const innerSweep = active * q[1] + glideSweep * pause;
    const innerPitch = active * q[2];
    const flex = active * q[3] + pause * (glideFlex + (owl ? 0.012 : 0.043) * Math.sin(t * 2.21 + phase3));
    const outerSweep = active * q[4] + glideHand * pause;
    const outerPitch = active * q[5];
    for (const { s: s2, arm, hand: hand2, shoulder, delta } of wings2) {
      arm.makeRotationX(-s2 * angle).multiply(temp.makeRotationY(s2 * innerSweep)).multiply(temp.makeRotationZ(innerPitch)).setPosition(shoulder);
      v7.copy(delta).applyMatrix4(arm);
      hand2.copy(arm).multiply(temp.makeRotationX(-s2 * flex)).multiply(temp.makeRotationY(s2 * outerSweep)).multiply(temp.makeRotationZ(outerPitch)).setPosition(v7);
    }
  }
  function settled(frame, t) {
    const a = t * (swim ? 0.61 : 0.7) + phase3;
    if (branch) {
      const socket = perch(frame);
      if (!socket) return false;
      orient(pose, socket.up, socket.forward);
      offset(pose.position, socket, -hip.x, -model.foot, 0);
    } else {
      const r = swim ? Math.min(0.94, L * 1.52) : wade ? 0.39 : Math.min(L, 0.39);
      uv.set(Math.sin(a) * r, -0.49 * r * Math.cos(a));
      if (path2) {
        path2(t, uv);
        path2(t - 7e-3, before);
        path2(t + 7e-3, after);
        if (!Number.isFinite(uv.x + uv.y + before.x + before.y + after.x + after.y)) throw new RangeError("Bird path must return finite metre coordinates");
      }
      const site = support || surface;
      site.sample(uv.x, uv.y, t, base);
      heading.copy(base.forward).multiplyScalar(Math.cos(a)).addScaledVector(base.across, 0.49 * Math.sin(a));
      if (path2 && after.distanceToSquared(before) > 1e-14) heading.copy(base.forward).multiplyScalar(after.x - before.x).addScaledVector(base.across, after.y - before.y);
      orient(pose, base.up, heading);
      const y = swim ? ay * ((swan2 ? 0.224 : 0.285) + (waterTrack?.heave ?? 0.029) * Math.sin(t * 3.71 + phase3)) : -model.foot * (wade && !bed ? 0.797 : 1);
      offset(pose.position, base, 0, y, 0);
    }
    const inspect2 = Math.cos(t * 1.34 + phase3);
    pose.action = branch ? inspect2 > 0.36 ? "Looking around" : "Perched" : swim ? !young && inspect2 < -0.7 && (waterTrack?.headDip ?? 1) > 0.24 ? "Dabbling" : "Swimming" : wade ? "Wading" : "Walking";
    pose.pitch = swim ? (waterTrack?.pitch ?? 0.027) * Math.sin(t * 3.21 + phase3) - (waterTrack?.dip ?? (young ? 0.028 : 0.16)) * smooth(0.7, 1, -inspect2) : 0;
    if (upright && swim) {
      movement.makeRotationZ(-upright * 0.81);
      transforms.body.copy(movement);
      transforms.mantle.copy(movement);
    }
    return true;
  }
  return (frame) => {
    const t = pose.seconds = frame.seconds;
    if (!Number.isFinite(t)) throw new TypeError("Expected finite elapsed seconds");
    if (flight2) soaring(t, frame.wind);
    else if (!settled(frame, t)) return null;
    const observed = groundTrack && !flight2 && (!branch || wingControl?.feeding) ? sampleBirdGroundTrack(key, t, groundSample) : null;
    const sway = Math.sin(t * 2.49 + phase3);
    const tick = t + phase3;
    const cue = columba2 ? pigeonGaze(glance, tick, branch ? 0 : wingControl?.walkAmount ?? 1) : gaze?.(tick);
    const look = cue?.yaw ?? (owl ? 0.443 : 0.237) * Math.sin(t * 1.29 + phase3 + 0.66 * sway);
    const dip2 = swim ? (waterTrack?.headDip ?? (young ? 0.14 : 1)) * smooth(0.68, 1, -Math.cos(t * 1.34 + phase3)) : 0;
    const gosling2 = swim && key === "gosling", scanTime = t + phase3 / TAU * 3.2;
    const nod = (cue?.pitch ?? (gosling2 ? 0.718 * goslingScan(scanTime, 0) : branch ? 0.116 * Math.cos(t * 4.25 + phase3) : 0.066 * Math.cos(t * cycle2 + phase3))) + (wingControl?.nod ?? 0) + nodBeat + (observed?.headDip ?? 0) * (groundTrack?.headAngle ?? 0);
    if (observed) pose.action = observed.action;
    if (swan2) {
      const show = swim ? smooth(0.33, 0.96, Math.sin(t * 0.571 + phase3 - 1.22)) : 0;
      const turn = 0.081 * Math.sin(t * 1.14 + phase3) * Number(swim);
      const lean = 0.041 - 0.079 * sway + 0.346 * dip2 * (1 - show);
      movement.identity();
      if (swim) {
        movement.elements[4] = lean - show * 0.152;
        movement.elements[5] = 1 - 0.106 * show - 0.06 * dip2;
        movement.elements[6] = turn;
        transforms.mantle.makeScale(1 - 0.078 * show, 1 + 0.436 * show, 1 + 0.127 * show);
        if (show > 0.37) pose.action = "Arching wings";
      }
      if (flight2) v7.copy(airHead);
      else {
        transforms.neck.copy(movement).setPosition(neck);
        v7.subVectors(head, neck).applyMatrix4(movement).add(neck);
      }
      transforms.head.makeRotationY(look * (flight2 ? 0.16 : 1.26)).multiply(temp.makeRotationZ(
        flight2 ? nod * 0.44 + 0.129 : nod - 0.306 - 0.184 * show - 0.376 * dip2 * (1 - show)
      )).setPosition(v7);
    } else if (tucked && flight2) {
      v7.fromArray(tucked);
    } else if (neck) {
      const extend = flight2 ? ["crane", "stork", "cormorant"].includes(profile) ? -1.071 : pigeon ? -0.827 : -0.47 : swim ? -0.14 + 0.08 * sway - 0.63 * dip2 : 0.032 * sway;
      movement.makeRotationZ(extend + (gosling2 ? 3.7 * goslingScan(scanTime, 1) : 0));
      if (columba2) movement.makeRotationY(cue.turn).multiply(temp.makeRotationZ(cue.bend));
      if (stream) {
        const pitch = profile === "duck" ? 0.099 : 0.073;
        const reach2 = yard ? 1.016 : profile === "duck" ? 1.108 : 1.04;
        const depth = yard ? 0.88 : profile === "duck" ? 0.657 : 0.848;
        transforms.neck.makeRotationZ(pitch + 0.013 * sway).multiply(temp.makeScale(reach2, depth, depth)).multiply(temp.makeRotationZ(-neckAxis)).setPosition(airRoot);
        v7.subVectors(head, neck).applyMatrix4(transforms.neck);
      } else if (upright && swim) {
        movement.makeRotationZ(extend + upright * 0.81 - 0.42 * dip2);
        transforms.neck.copy(movement).premultiply(transforms.body).setPosition(v7.copy(neck).applyMatrix4(transforms.body));
        v7.subVectors(head, neck).applyMatrix4(transforms.neck);
      } else {
        transforms.neck.copy(movement).setPosition(neck);
        v7.subVectors(head, neck).applyMatrix4(movement).add(neck);
      }
    } else {
      v7.copy(head);
      if (branch && cue) {
        v7.y += ay * (cue.lift ?? 0);
        v7.z -= ay * (owl ? 0.14 : 0.067) * Math.sin(look);
      }
      if (flight2 && owl) {
        const k = smooth(0.04, 0.96, wingControl?.unfold ?? 1);
        transforms.body.makeScale(1 + 0.108 * k, 1 - 0.347 * k, 1 - 0.062 * k).multiply(temp.makeRotationZ(-0.241 * k));
        v7.x += ay * 0.702 * k;
        v7.y -= ay * 1.155 * k;
      } else if (flight2) {
        const k = wingControl?.settle ?? 1;
        v7.y -= ay * (quick2 ? 0.54 : 0.368) * k;
        v7.x += ay * 0.146 * k;
      }
    }
    if (!swan2) transforms.head.makeRotationY(flight2 ? look * (0.16 + 0.84 * (1 - (wingControl?.settle ?? 1))) : look).multiply(temp.makeRotationZ(nod - dip2 * 0.56)).setPosition(v7);
    if (cue?.roll) transforms.head.multiply(temp.makeRotationX(cue.roll));
    if (stream) transforms.head.scale(headForm);
    const flick = !flight2 && key === "white-wagtail";
    const cock = profile === "wren" ? -0.92 : profile === "wagtail" ? wagtailPitch(tick) : swim && !swan2 ? -0.137 : 0.137;
    const rest = cock + (flick ? 0 : 0.049 * sway), folded = 1 - (wingControl?.settle ?? 1);
    transforms.tail.makeRotationY(0.09 * sway).multiply(temp.makeRotationZ(flight2 ? (tailBeat - pose.pitch) * (1 - folded) + rest * folded : rest)).setPosition(tail);
    if (upright && swim) transforms.tail.premultiply(transforms.body);
    if (stream || flight2 && owl) transforms.tail.setPosition(v7.copy(tail).applyMatrix4(transforms.body));
    if (flight2) transforms.tail.multiply(temp.makeScale(1, 1, 1 + (1 - folded) * (0.08 + 0.32 * glide + 0.63 * (wingControl?.lift ?? 0))));
    if (steps) steps(pose, t, plant);
    else if (legs && !walking) for (let j = 0; j < 2; j++) {
      const sign = j * 2 - 1, theta = t * cycle2 + phase3 + j * Math.PI;
      if (trailing) {
        legs[j].makeRotationZ(0.025 + 0.016 * Math.sin(theta)).setPosition(hip.x, hip.y, sign * az * 0.305);
        continue;
      }
      if (paddle) {
        paddle(t, transforms.body, legs[j], j);
        continue;
      }
      if (model.anchors.webbed) {
        const kick2 = 0.5 + 0.5 * Math.sin(theta * 1.37 - sign * 0.7);
        legs[j].makeRotationZ(flight2 ? -1.421 + 0.022 * Math.sin(theta) : -0.08 - kick2 * 1.21).multiply(temp.makeScale(1, flight2 ? 0.927 : 1, flight2 ? 0.441 : 0.354 + 0.646 * kick2)).setPosition(hip.x - (flight2 ? az * 0.714 : 0), hip.y + az * (flight2 ? 0.062 : 0), sign * az * 0.364);
        if (upright && swim) {
          v7.copy(hip).applyMatrix4(transforms.body);
          legs[j].setPosition(v7.x, v7.y, sign * az * 0.364);
        }
        continue;
      }
      const lift = flight2 || branch ? 0 : Math.max(0, Math.sin(theta));
      const gait2 = flight2 ? pigeon ? -1.66 : entry.habitat === "wade" ? -1.31 : -1.42 : branch ? 0 : (wade ? 0.106 : 0.29) * Math.cos(theta);
      const height = flight2 ? 1 : (1 - 0.204 * lift) / Math.cos(gait2);
      legs[j].makeRotationZ(gait2).multiply(temp.makeScale(1, height, 1)).setPosition(hip.x, hip.y + (flight2 && pigeon ? 0.19 * ay : 0), sign * az * 0.356);
      if (flight2) foldDigits(legs[j], model.anchors, gait2, 1);
    }
    if (plant && (!walking || steps)) plant(pose, t, base);
    if (!model.anchors.digit || !wingControl?.externalFeet) solveLegs?.(transforms, 0, paddle ? 1 : 0);
    return pose;
  };
}

// ../../maxliebscher/animajs/src/mammals.js
import { Matrix4 as Matrix414, Vector3 as Vector318 } from "three";

// ../../maxliebscher/animajs/src/joints.js
import { Euler, Quaternion as Quaternion5, Vector3 as Vector316 } from "three";
var { sqrt, max: max2, abs, acos: acos2, sin: sin2, cos: cos2, atan2: atan22 } = Math;
function greater(a, b, width) {
  const x = max2(0, width - abs(a - b));
  return max2(a, b) + (x ? x * x / (4 * width) : 0);
}
var edge = 0.894;
var edgeAngle = acos2(edge);
var slope2 = 1 / (edgeAngle * sqrt(1 - edge * edge));
function cone(x) {
  if (x > edge) return edgeAngle / (1 + slope2 * (x - edge));
  if (x < -edge) return Math.PI - edgeAngle / (1 - slope2 * (x + edge));
  return acos2(x);
}
function solver(matrices) {
  const euler = new Euler(), q = new Quaternion5();
  const ref = new Vector316(), rot = new Vector316(), to = new Vector316(), from = new Vector316();
  const unit2 = new Vector316(1, 1, 1), stretch2 = new Vector316();
  function apply(id, anchor2, target, scale = unit2) {
    rot.copy(anchor2).multiply(scale).applyQuaternion(q);
    ref.copy(target).sub(rot);
    return matrices[id].compose(ref, q, scale);
  }
  function delta(id, anchor2, target, x = 0, y = 0, z = 0, scale = unit2) {
    q.setFromEuler(euler.set(x, y, z, "YXZ"));
    return apply(id, anchor2, target, scale);
  }
  function segment(id, a, b, A, B) {
    from.subVectors(b, a);
    to.subVectors(B, A);
    const length = max2(1e-6, to.length()) / from.length();
    q.setFromUnitVectors(from.normalize(), to.normalize());
    return apply(id, a, A, stretch2.setScalar(length));
  }
  const shift = new Vector316();
  function shaft(id, a, b, A, B) {
    from.subVectors(b, a);
    to.subVectors(B, A);
    const stretch3 = max2(1e-6, to.length()) / from.length() - 1;
    q.setFromUnitVectors(from.normalize(), to.normalize());
    const m = matrices[id].makeRotationFromQuaternion(q), e = m.elements;
    for (let i = 0; i < 3; i++) {
      const d = stretch3 * from.getComponent(i);
      e[i * 4] += d * to.x;
      e[i * 4 + 1] += d * to.y;
      e[i * 4 + 2] += d * to.z;
    }
    return m.setPosition(shift.copy(a).applyMatrix4(m).negate().add(A));
  }
  const axis = new Vector316(), pole = new Vector316();
  function elbow(a, b, c, A, C, B, front2, side2, rest, washing, sagittal = false, gather = 0, marker = null, influence = 0) {
    const ab = b.distanceTo(a), bc = c.distanceTo(b);
    axis.subVectors(C, A);
    const d = max2(1e-5, axis.length());
    axis.divideScalar(d);
    const extension = clamp(d, Math.abs(ab - bc) + 1e-4, ab + bc - 3e-4);
    const along = (ab * ab - bc * bc + extension * extension) / (2 * extension);
    const rise2 = sqrt(max2(0, ab * ab - along * along));
    pole.set(front2 ? -1 : 1, front2 ? -0.12 : -0.29, side2 * (0.058 + 0.32 * rest)).projectOnPlane(axis).normalize();
    if (sagittal) pole.set(front2 ? axis.y : -axis.y, front2 ? -axis.x : axis.x, side2 * 0.098).projectOnPlane(axis).normalize();
    if (gather) pole.lerp(ref.set(0.16, -0.76, side2 * 1.14), gather).projectOnPlane(axis).normalize();
    if (marker && influence) {
      ref.subVectors(marker, A).projectOnPlane(axis);
      ref.multiplyScalar(1 / sqrt(ref.lengthSq() + 0.103 * ab * ab));
      const w = 0.5 * influence * (1 + pole.dot(ref));
      pole.lerp(ref, w).normalize();
    }
    if (washing) pole.set(-0.6, -1, 0.21).projectOnPlane(axis).normalize();
    B.copy(A).addScaledVector(axis, along * d / extension).addScaledVector(pole, rise2);
  }
  function extend(A, C, D, reach2, shin) {
    const extended = A.distanceTo(C) / reach2;
    if (extended <= 0.873) return;
    axis.subVectors(A, D).setLength(shin).add(D);
    C.lerp(axis, 0.896 * smooth(0.873, 1.116, extended)).sub(D).setLength(shin).add(D);
    const ratio = A.distanceTo(C) / reach2;
    if (ratio > 0.911) {
      const soft = 0.911 + 0.077 * (1 - Math.exp(-((ratio - 0.911) / 0.077)));
      A.lerp(C, 1 - soft / ratio);
    }
  }
  function hock(a, b, c, d, A, C, D, tilt, load = 0) {
    const ab = b.distanceTo(a), bc = c.distanceTo(b), reach2 = ab + bc;
    const x = A.x - D.x, y = A.y - D.y, z = c.z - d.z, dz = A.z - D.z - z;
    const g2 = x * x + y * y, r2 = (d.x - c.x) ** 2 + (d.y - c.y) ** 2;
    const r = sqrt(r2), k = g2 + r2 + dz * dz, m = max2(1e-10, 2 * sqrt(g2 * r2));
    const folded = max2(abs(ab - bc) + 0.239 * reach2, 0.839 * bc);
    const fold = folded + load * (abs(ab - bc) + 0.079 * reach2 - folded);
    const phi = atan22(x, y);
    const back3 = cone((k - (0.944 * reach2) ** 2) / m);
    const minCosine = (k - fold ** 2) / m;
    const front2 = cone(minCosine) - load * greater(0, minCosine - 1, 0.12) * 0.534;
    const sweep2 = -greater(-back3, -greater(front2, phi - tilt, 0.398 - 0.248 * load), 0.463);
    const angle = greater(-1.447, phi - sweep2, 0.213);
    C.set(r * sin2(angle), r * cos2(angle), z).add(D);
    const ratio = A.distanceTo(C) / reach2;
    if (ratio > 0.922) A.lerp(C, 1 - (0.922 + 0.062 * (1 - Math.exp(-((ratio - 0.922) / 0.062)))) / ratio);
  }
  return { delta, segment, elbow, shaft, extend, hock };
}

// ../../maxliebscher/animajs/src/footfall.js
import { Matrix4 as Matrix413, Vector2 as Vector27, Vector3 as Vector317 } from "three";
var { cos: cos3, sin: sin3, atan2: atan23, hypot: hypot2 } = Math;
function footfall(ground2, path2, phase3, holdSurface = false) {
  const centre = new Vector27(), before = new Vector27(), after = new Vector27();
  const a = new Vector27(), b = new Vector27(), uv = new Vector27();
  const heading = new Vector317(), tmp = new Vector317(), frame = makeFrame();
  const forward = new Vector317(), up = new Vector317(), side2 = new Vector317(), tip = new Vector317();
  let now, period, yaw, rate2, radius, pose, override, index;
  function route3(t, out) {
    if (path2) {
      const p = path2(t, out);
      if (p && p !== out) out.copy(p);
    } else out.set(radius * sin3(phase3 + t * rate2), -radius * cos3(phase3 + t * rate2));
    if (!Number.isFinite(out.x + out.y)) throw new RangeError("Expected finite path coordinates in metres");
  }
  function direction(t) {
    if (override != null) return override;
    if (!path2) return phase3 + t * rate2;
    route3(t - 2e-3, before);
    route3(t + 2e-3, after);
    return atan23(after.y - before.y, after.x - before.x);
  }
  function start(body, input, seconds, cycle2, distance, turnRadius) {
    pose = body;
    index = 0;
    now = seconds;
    period = cycle2;
    rate2 = distance / cycle2 / turnRadius;
    radius = distance ? turnRadius : 0;
    override = input.heading;
    route3(now, centre);
    yaw = direction(now);
    ground2.sample(centre.x, centre.y, now, frame);
    pose.position.copy(frame.position);
    pose.heading = yaw;
    pose.uv ??= new Vector27();
    pose.uv.copy(centre);
    heading.copy(frame.forward).multiplyScalar(cos3(yaw)).addScaledVector(frame.across, sin3(yaw));
    orient(pose, frame.up, heading);
    if (!path2) return distance / cycle2;
    route3(now - 2e-3, before);
    route3(now + 2e-3, after);
    return hypot2(after.x - before.x, after.y - before.y) * 250;
  }
  function station(t, x, z, out, pin) {
    const facing = pin?.heading ?? direction(t);
    if (pin) out.set(pin.x, pin.z);
    else route3(t, out);
    const c = cos3(facing), s = sin3(facing);
    out.x += c * x - s * z;
    out.y += s * x + c * z;
    return facing;
  }
  function local(out, v7) {
    return out.set(v7.dot(pose.forward), v7.dot(pose.up), v7.dot(pose.across));
  }
  function place(paw, x, z, beat, duty, lift, weight = 1, sweep2 = 0, advance2 = smooth(duty, 1, beat)) {
    const t = now + (duty * 0.5 - beat) * period;
    const alpha = station(t, x, z, a, path2?.stance?.(index++, beat, duty, t));
    const beta = advance2 > 0 ? station(t + period, x, z, b) : alpha;
    const f = alpha + atan23(sin3(beta - alpha), cos3(beta - alpha)) * advance2;
    uv.copy(a);
    if (advance2 > 0) uv.lerp(b, advance2);
    if (weight < 1) {
      station(now, x, z, b);
      uv.lerp(b, 1 - weight);
    }
    uv.x -= sin3(f) * sweep2;
    uv.y += cos3(f) * sweep2;
    const stamp = holdSurface && weight > 0 ? t + advance2 * period : now;
    ground2.sample(uv.x, uv.y, stamp, frame);
    paw.toe.copy(frame.position).addScaledVector(frame.up, lift);
    paw.up.copy(frame.up);
    paw.planted = paw.toeDown = lift < 1e-8 && (beat <= duty || !weight);
    heading.copy(frame.forward).multiplyScalar(cos3(f)).addScaledVector(frame.across, sin3(f));
    local(forward, heading);
    local(up, paw.up);
    side2.crossVectors(forward, up).normalize();
    forward.crossVectors(up, side2);
    local(tip, tmp.subVectors(paw.toe, pose.position));
    return tip;
  }
  const pitch = new Matrix413();
  function roll(matrix, pivot3, angle) {
    matrix.makeBasis(forward, up, side2).multiply(pitch.makeRotationZ(angle));
    matrix.setPosition(tmp.copy(pivot3).applyMatrix4(matrix).negate().add(tip));
  }
  return { start, place, roll };
}

// ../../maxliebscher/animajs/src/wildlife-gaits.js
var otterMealSeconds = 3.08;
var foxFlight = 0.488;
var bovineRest = { downTime: 4.56, upTime: 4.48, pace: 1 };
var goatRest = { downTime: 4.473, upTime: 2.273, pace: 1 };
var camelRest = { downTime: 3.349, upTime: 2.803, pace: 1 };
var pigRest = { downTime: 4.614, upTime: 3.2032, pace: 1 };
var deerRest = { downTime: 3.733, upTime: 2.42, pace: 1 };
var horseRest = { downTime: 3.33, upTime: 2.6, pace: 1 };
var pastureRest = {
  "red-deer": deerRest,
  "roe-deer": deerRest,
  "fallow-deer": deerRest,
  "sika-deer": deerRest,
  "eurasian-elk": deerRest,
  reindeer: deerRest,
  horse: horseRest,
  pony: horseRest,
  mule: horseRest,
  donkey: horseRest,
  pig: pigRest,
  "wild-boar": pigRest,
  bull: bovineRest,
  "water-buffalo": bovineRest,
  "billy-goat": goatRest,
  ram: { ...goatRest, pace: 1.074 },
  alpaca: camelRest,
  llama: camelRest
};
var felineSleep = { downTime: 4.985, upTime: 4.2 };
var canineSleep = { downTime: 1.415, upTime: 1.361 };
function restTempo(clip, juvenile2) {
  if (clip.pace == null) return 1;
  return clip.pace * (juvenile2 ? 0.839 : 1);
}
var hoofMeasures = {
  "red-deer": [1.41, 1.2, 2.96],
  "red-hind": [1.23, 1.13, 2.77],
  "red-deer-calf": [1.086, 0.679, 1.81],
  "roe-deer": [1.02, 0.827, 2.59],
  "roe-doe": [0.973, 0.793, 2.44],
  "roe-fawn": [0.993, 0.486, 1.47],
  "fallow-deer": [1.07, 1.022, 2.76],
  "fallow-doe": [1.04, 0.875, 2.31],
  "sika-deer": [1.13, 0.895, 2.52],
  chamois: [1.13, 0.701, 2.29],
  "alpine-ibex": [1.331, 0.77, 2.52],
  mouflon: [1.104, 0.773, 2.36],
  "european-bison": [1.454, 1.7, 3.98],
  "eurasian-elk": [1.412, 1.65, 4.23],
  reindeer: [1.16, 1.224, 3.21],
  "wild-boar": [1.037, 0.847, 2.12],
  "wild-sow": [0.913, 0.726, 1.84],
  "boar-piglet": [0.642, 0.386, 1.05],
  horse: [1.147, 1.818, 4.478],
  "grey-horse": [1.136, 1.793, 4.391],
  "draft-horse": [1.281, 1.571, 4.188],
  pony: [1.052, 1.074, 2.88],
  foal: [1.017, 1.153, 3.24],
  donkey: [1.182, 1.239, 3.149],
  cow: [1.305, 1.511, 3.461],
  "simmental-cow": [1.323, 1.399, 3.361],
  "highland-cow": [1.317, 1.121, 3.22],
  bull: [1.388, 1.491, 3.737],
  calf: [0.891, 0.916, 2.204],
  "water-buffalo": [1.41, 1.39, 3.275],
  sheep: [0.884, 0.786, 2.098],
  ram: [0.963, 0.896, 2.349],
  lamb: [0.666, 0.486, 1.429],
  goat: [1.047, 0.798, 2.234],
  "billy-goat": [1.136, 0.857, 2.556],
  "goat-kid": [0.727, 0.41, 1.217],
  alpaca: [1.083, 0.939, 2.681],
  llama: [1.19, 1.154, 2.909],
  pig: [0.902, 0.751, 2.021],
  "saddleback-pig": [1.028, 0.813, 2.084],
  piglet: [0.618, 0.381, 1.07],
  haflinger: [1.192, 1.491, 3.951],
  friesian: [1.239, 1.714, 4.291],
  mule: [1.206, 1.371, 3.411],
  "donkey-foal": [0.951, 0.734, 2.079],
  "pony-foal": [0.861, 0.663, 1.929],
  "brown-swiss": [1.326, 1.409, 3.282],
  angus: [1.371, 1.249, 3.191],
  galloway: [1.412, 1.147, 3.018],
  limousin: [1.297, 1.401, 3.473],
  jersey: [1.179, 1.207, 2.972],
  "simmental-calf": [0.878, 0.839, 2.103],
  "highland-calf": [0.931, 0.704, 1.981],
  "buffalo-calf": [1.037, 0.826, 2.127],
  "heath-sheep": [0.894, 0.697, 1.941],
  merino: [0.987, 0.768, 2.027],
  "blackhead-sheep": [1.014, 0.834, 2.219],
  "shorn-sheep": [0.871, 0.757, 2.063],
  "pygmy-goat": [0.879, 0.477, 1.491],
  "boer-goat": [1.164, 0.759, 2.114],
  "alpine-goat": [1.021, 0.869, 2.407],
  mangalica: [1.083, 0.682, 1.874],
  "vietnamese-pig": [1.047, 0.434, 1.241],
  "miniature-pig": [0.861, 0.413, 1.209],
  "alpaca-cria": [0.839, 0.567, 1.691],
  "llama-cria": [0.917, 0.659, 1.873]
};
var trotFactor = {
  horse: 1.451,
  "grey-horse": 1.457,
  "draft-horse": 1.361,
  foal: 1.481,
  pig: 1.16,
  "saddleback-pig": 1.16,
  piglet: 1.16,
  "boar-piglet": 1.16,
  "wild-boar": 1.16,
  "wild-sow": 1.16,
  "european-bison": 1.18,
  haflinger: 1.393,
  friesian: 1.429,
  mule: 1.341,
  "donkey-foal": 1.397,
  "pony-foal": 1.437,
  "brown-swiss": 1.278,
  angus: 1.229,
  galloway: 1.217,
  limousin: 1.301,
  jersey: 1.349,
  "simmental-calf": 1.359,
  "highland-calf": 1.309,
  "buffalo-calf": 1.281,
  "heath-sheep": 1.329,
  merino: 1.257,
  "blackhead-sheep": 1.283,
  "shorn-sheep": 1.341,
  "pygmy-goat": 1.311,
  "boer-goat": 1.261,
  "alpine-goat": 1.391,
  mangalica: 1.139,
  "vietnamese-pig": 1.107,
  "miniature-pig": 1.153,
  "alpaca-cria": 1.349,
  "llama-cria": 1.371
};
var equines = /* @__PURE__ */ new Set(["horse", "grey-horse", "draft-horse", "pony", "foal", "donkey", "haflinger", "friesian", "mule", "donkey-foal", "pony-foal"]);
var smallMeasures = {
  "wood-mouse": [0.065, 0.196, 0.521, 0.559, 0.413, 0.091],
  "common-vole": [0.046, 0.243, 0.599, 0.627, 0.376, 0.071],
  "common-shrew": [0.038, 0.184, 0.539, 0.574, 0.416, 0.056],
  "edible-dormouse": [0.077, 0.435, 0.659, 0.683, 0.337, 0.108],
  "european-mole": [0.038, 0.474, 0.578, 0.679, 0.318, 0.053]
};
var prowlMeasures = {
  badger: [0.671, 0.313, 0.465, 0.683, 0.667],
  "pine-marten": [0.573, 0.309, 0.438, 0.718, 0.794],
  "stone-marten": [0.599, 0.283, 0.418, 0.694, 0.773],
  polecat: [0.569, 0.241, 0.374, 0.626, 0.714],
  stoat: [0.402, 0.134, 0.198, 0.315, 0.374],
  "least-weasel": [0.337, 0.097, 0.14, 0.233, 0.267],
  otter: [0.698, 0.357, 0.511, 0.786, 0.943, 0.774]
};
var bankMeasures = {
  "house-mouse": [0.055, 0.244, 0.092],
  "brown-rat": [0.117, 0.545, 0.178],
  "black-rat": [0.106, 0.488, 0.151],
  "guinea-pig": [0.089, 0.347, 0.163],
  "alpine-marmot": [0.18, 0.617, 0.342],
  "european-hamster": [0.108, 0.368, 0.176],
  "european-ground-squirrel": [0.118, 0.414, 0.207],
  // Swimming distance per full cycle at the usual surface pace.
  "eurasian-beaver": [0.279, 0.717, 1.402],
  muskrat: [0.152, 0.487, 0.164],
  coypu: [0.219, 0.575, 0.349],
  "water-vole": [0.092, 0.383, 0.161]
};
var boundMeasures = {
  "german-giant": [0.719, 0.386, 0.957, 0.222],
  "dwarf-rabbit": [0.461, 0.187, 0.521, 0.083],
  "domestic-rabbit-kit": [0.407, 0.123, 0.329, 0.066],
  "brown-hare": [0.342, 0.336, 1.237, 0.213],
  "wild-rabbit": [0.587, 0.315, 0.79, 0.131],
  "red-squirrel": [0.489, 0.228, 0.468],
  hedgehog: [0.703, 0.116, 0.116],
  leveret: [0.284, 0.144, 0.491, 0.091],
  "rabbit-kit": [0.454, 0.176, 0.463, 0.088],
  "mountain-hare": [0.321, 0.251, 1.074, 0.161],
  "domestic-rabbit": [0.553, 0.288, 0.695, 0.122],
  "lop-rabbit": [0.616, 0.303, 0.737, 0.129]
};
var walk = {
  "black-cat": 0.401,
  "white-cat": 0.39,
  "calico-cat": 0.374,
  "bernese-mountain-dog": 1.113,
  "farm-dog": 0.746,
  "farm-terrier": 0.52,
  labrador: 0.943,
  puppy: 0.467,
  "airedale-terrier": 0.882,
  "chow-chow": 0.687,
  pomeranian: 0.374,
  "turkey-hen": 0.243381,
  "turkey-poult": 0.073667,
  "guinea-keet": 0.045282,
  "domestic-quail": 0.036937,
  "domestic-pigeon": 0.073648,
  "indian-peacock": 0.411368,
  peahen: 0.30775,
  "runner-duck": 0.192708,
  "domestic-drake": 0.14075,
  "muscovy-duck": 0.153441,
  duckling: 0.045771,
  gosling: 0.072904,
  "persian-cat": 0.277,
  "persian-kitten": 0.148,
  "norwegian-forest-cat": 0.436,
  "norwegian-forest-kitten": 0.213,
  "siamese-cat": 0.405,
  "siamese-kitten": 0.207,
  "domestic-cat": 0.416,
  kitten: 0.19,
  wildcat: 0.46,
  lynx: 0.8,
  "red-fox": 0.605,
  wolf: 1.126,
  "brown-bear": 1.31,
  raccoon: 0.406,
  "raccoon-dog": 0.412,
  "golden-jackal": 0.784,
  "shepherd-dog": 0.917,
  "border-collie": 0.751,
  dachshund: 0.274,
  rooster: 0.174,
  hen: 0.111,
  chick: 0.036,
  turkey: 0.231,
  "guinea-fowl": 0.136,
  pheasant: 0.19,
  "pheasant-hen": 0.149,
  "grey-partridge": 0.086,
  "common-quail": 0.054,
  capercaillie: 0.212,
  "black-grouse": 0.151,
  "hazel-grouse": 0.116,
  "rock-ptarmigan": 0.098
};
var farmDogs = /* @__PURE__ */ new Set([
  "border-collie",
  "shepherd-dog",
  "dachshund",
  "bernese-mountain-dog",
  "farm-dog",
  "farm-terrier",
  "labrador",
  "puppy",
  "airedale-terrier",
  "chow-chow",
  "pomeranian"
]);
function felineKey(key) {
  return key.endsWith("kitten") || key.endsWith("-cat") || key === "lynx" || key === "wildcat";
}
function felineTrotTravel(key) {
  return walk[key] * (key === "black-cat" || key === "white-cat" ? 1.31 : 1.442);
}
function canidKey(key) {
  return farmDogs.has(key) || key === "wolf" || key === "red-fox" || key === "golden-jackal" || key === "raccoon-dog";
}
function raccoonTravel(gait2) {
  return gait2 === "run" ? 0.884 : gait2 === "trot" ? 0.439 : gait2 === "stalk" ? 0.246 : walk.raccoon;
}
function bearTravel(gait2) {
  return gait2 === "trot" ? 0.725 * 2.5 : gait2 === "run" ? 0.584 * 3.2 : walk["brown-bear"];
}
function canidTravel(key, gait2) {
  return walk[key] * (gait2 === "trot" ? 2.304 / 1.874 : gait2 === "run" ? 4.327 / 1.874 : 1);
}
var bisonPace = 7.24;
function gallopLength(key, run3, speed = 0) {
  if (key === "european-bison" && speed > 0) return run3 * Math.min(1.12, Math.max(0.42, (speed / bisonPace) ** 0.7));
  if (key === "piglet" || key === "boar-piglet") return run3 * 0.756;
  if (key === "miniature-pig") return run3 * 0.914;
  if (key === "lamb") return run3 * 0.892;
  if (key === "goat-kid") return run3 * 0.536;
  if (key === "alpaca" || key === "alpaca-cria") return run3 * 0.669;
  if (key === "llama" || key === "llama-cria") return run3 * 0.704;
  return run3 * (key === "foal" ? 1.187 : equines.has(key) ? 1.365 : 1);
}
var trotLength = (key, stride2) => stride2 * (trotFactor[key] ?? 1.324);
var exitSpeed = [0, 81, 249, 429, 541, 603, 678, 756, 822, 887, 947, 1e3];
var area = [0];
var lastExit = exitSpeed.length - 1;
for (let i = 1; i <= lastExit; i++) area.push(area[i - 1] + (exitSpeed[i - 1] + exitSpeed[i]) * 0.5);

// ../../maxliebscher/animajs/src/rodent-tracks.js
var overground = [
  [16, 21, -1325, 1577, 6],
  [43, 27, -1184, 1529, 0],
  [62, 24, -1015, 1465, 0],
  [79, 0, -823, 1404, -1],
  [80, 2, -638, 1363, -1],
  [62, 34, -495, 1364, 0],
  [64, 43, -373, 1378, 0],
  [54, 31, -267, 1409, 0],
  [26, 31, -175, 1467, 0],
  [-37, 12, -96, 1538, 23],
  [-4, 24, -69, 1675, -1],
  [-9, 15, -32, 1778, -4],
  [-15, 15, 25, 1866, -3],
  [-11, -11, 116, 1787, 40],
  [-13, -61, 175, 1370, 159],
  [-37, -64, 0, 1005, 214],
  [-117, -55, -390, 892, 220],
  [-106, -68, -761, 1006, 161],
  [-76, -25, -1108, 1216, 85],
  [-59, 9, -1302, 1440, 28]
];
function ratArm(part, lane) {
  return 1e-3 * readTrack(overground, part, lane, true);
}
var walk2 = [
  [0, -1, 4, -33, 48],
  [3, -3, -2, -49, 3],
  [11, -6, -15, -46, -45],
  [12, -5, -28, -27, -72],
  [16, 0, -32, -10, -79],
  [13, 3, -28, 7, -112],
  [8, 2, -20, 25, -99],
  [3, 1, -9, 44, -86],
  [-1, -2, 0, 50, -70],
  [-5, -4, 7, 19, -12],
  [-8, -2, 14, -17, 15],
  [-10, 2, 19, 15, 72],
  [-11, 4, 23, 42, 101],
  [-9, 5, 21, 43, 117],
  [-9, 4, 22, 28, 111],
  [-4, 1, 14, -3, 84]
];
function mouseTread(q, lane) {
  return 1e-3 * readTrack(walk2, q, lane, true);
}
var bound = [
  [11, -51, 5, -4, 8],
  [-7, -85, -1, -2, 12],
  [-42, -77, -3, 4, 20],
  [-52, -61, -5, 8, 20],
  [-54, -41, -6, 11, 14],
  [-48, -22, -8, 10, 8],
  [-41, -6, -7, 9, 6],
  [-33, 10, -7, 4, 0],
  [-23, 29, -7, 5, -3],
  [-19, 52, -4, 4, -6],
  [-7, 69, -3, 4, -10],
  [9, 72, -3, 0, -10],
  [20, 68, 0, 0, -10],
  [32, 59, 1, -1, -11],
  [42, 44, 4, -3, -12],
  [44, 23, 4, -7, -13],
  [58, 6, 8, -9, -11],
  [64, -9, 9, -10, -6],
  [70, -22, 8, -10, 1],
  [45, -37, 5, -6, 5]
];
function mouseBound(q, lane) {
  return 1e-3 * readTrack(bound, q, lane, true);
}

// ../../maxliebscher/animajs/src/burrow-tracks.js
var RAD = Math.PI / 180;
var mole = {
  frequencyHz: 1.91,
  period: 1 / 1.91,
  powerSeconds: 0.36,
  recoverySeconds: 0.18,
  powerFraction: 0.36 / (0.36 + 0.18),
  recoveryFraction: 0.18 / (0.36 + 0.18),
  retractionMetres: 0.0322,
  protractionMetres: 0.0402
};
var clips = Object.freeze({
  "common-shrew": {
    duration: 8,
    bodyGain: 0.25,
    headGain: 0.35,
    body: [-40, -44.5, -44.5, -44.5, -21.7, -7.6, -19.8, -5.7, 2.9, 1.2, -3.2, 0.1, 1.4, -7.8, -1.7, -1.7],
    head: [-21.1, -28.6, -5.7, 23.9, -16.4, -32.1, -33.1, -25.7, 25.4, 28.5, 32.4, 32.4, 29.1, -13, -33.1, -33.1]
  },
  "common-vole": {
    duration: 20,
    bodyGain: 0.55,
    headGain: 0.35,
    pawForward: 0.224,
    pawNormal: -9e-3,
    pawGain: 0.55,
    body: [20.8, 20, 19.6, 25.2, 22.6, 25.9, 26.2, 22.4, 22.1, 22.9, 20.7, 26, 26, 26.1, 26.7, 26.7],
    head: [54.1, 52, 55.9, 36.1, 61.1, 37.5, 35.9, 62.8, 62.8, 55.5, 54.2, 46.7, 52.8, 45, 35.9, 35.9]
  },
  "wood-mouse": {
    duration: 13,
    bodyGain: 0.45,
    headGain: 0.35,
    pawForward: 0.688,
    pawNormal: 0.419,
    pawGain: 0.35,
    body: [-9.1, -3.8, -13.9, -24.5, -2.7, -17.9, -2.8, 0.4, -2.4, -9.5, -21.4, -12.1, -7.7, -16.2, -9.3, -27.8],
    head: [-30.5, -30.5, -30.5, 16.5, 25.7, 3.4, 22.1, 27.4, 22.9, 23.9, 27.7, 22.4, 22.8, 17.9, 25.8, 21]
  },
  "edible-dormouse": {
    duration: 16,
    bodyGain: 0.18,
    headGain: 0.12,
    bodyRelative: true,
    climb: true,
    body: [71.1, 68.6, 68.1, 51.8, 52.1, 35.8, 35.3, 71.1, 43, 67, 71.1, 68.9, -29, 4.8, -10, -29],
    head: [-43.4, 5, -11.4, -43.4, -40.4, -43.4, 9.7, -5.7, 2.7, 69.3, 36.6, -33.2, 47.7, 67.4, 67.1, 20.1]
  },
  "european-hamster": {
    duration: 9,
    bodyGain: 0.35,
    headGain: 0.35,
    pawForward: 0.28,
    pawNormal: 0.52,
    pawGain: 0.28,
    body: [-14.5, -15.2, -18, -19.6, -15.1, -8.2, -9.4, -18.9, -21.2, -12.6, -8.2, -10.2, -10, -20.8, -25.8, -19.5],
    head: [51.3, 51.9, 41.4, 50.3, 53.7, 73.2, 67.2, 56.8, 69.7, 71.3, 68.3, 69.6, 67.9, 50.9, 55.6, 66.2]
  },
  "european-ground-squirrel": {
    duration: 6,
    bodyGain: 0,
    headGain: 0,
    pawForward: null,
    pawSpread: 0.34,
    pawGain: 0.55,
    upright: true,
    body: Array(16).fill(68.5),
    head: Array(16).fill(3.3)
  },
  "alpine-marmot": {
    duration: 5.7,
    bodyGain: 0.55,
    headGain: 0.5,
    pawForward: 0.31,
    pawNormal: -0.27,
    pawGain: 0.6,
    upright: true,
    body: [56.8, 56.8, 48.9, 41.5, 42.5, 43.9, 42.8, 37.7, 35.6, 36.4, 42.3, 42.7, 44.5, 47.8, 50, 47.4],
    head: [-20, -20.4, -24.8, -24.3, -13, -12.6, -13.5, -10.4, -9.3, -10.1, -11, -10.6, -2, 1.9, 1.5, 1.9]
  }
});
var mean = (values) => values.reduce((sum, value2) => sum + value2, 0) / values.length;
var interpolate = (values, u) => {
  const at2 = Math.min(values.length - 1, Math.max(0, u * (values.length - 1)));
  const i = Math.floor(at2), j = Math.min(values.length - 1, i + 1), f = at2 - i;
  return values[i] + (values[j] - values[i]) * f;
};
for (const clip of Object.values(clips)) {
  clip.bodyMean = mean(clip.body);
  clip.headMean = mean(clip.head);
}
var fitAngle = (values, centre, gain, u) => centre + (interpolate(values, u) - centre) * gain;
var positive = (time) => (time % 1 + 1) % 1;
var ease = (value2) => value2 * value2 * (3 - 2 * value2);
function sampleBurrowTrack(key, action, seconds = 0, phase3 = 0, out = {}) {
  if (!Number.isFinite(seconds) || !Number.isFinite(phase3)) throw new TypeError("Expected finite burrow-track time and phase");
  if (key === "european-mole" && action === "dig") {
    const cycle2 = positive(seconds / mole.period + phase3 / (Math.PI * 2));
    const active = cycle2 < mole.powerFraction;
    const power = active ? cycle2 / mole.powerFraction : 1;
    const recovery = active ? 0 : (cycle2 - mole.powerFraction) / mole.recoveryFraction;
    const retraction = ease(power), protraction = ease(recovery);
    const unclosed = active ? -mole.retractionMetres * retraction : -mole.retractionMetres + mole.protractionMetres * protraction;
    const residual = mole.protractionMetres - mole.retractionMetres;
    const strokeMetres = unclosed - residual * cycle2;
    const peak = mole.retractionMetres + residual * mole.powerFraction;
    const paw = -strokeMetres / peak;
    out.period = mole.period;
    out.frequencyHz = mole.frequencyHz;
    out.powerSeconds = mole.powerSeconds;
    out.recoverySeconds = mole.recoverySeconds;
    out.powerFraction = mole.powerFraction;
    out.recoveryFraction = mole.recoveryFraction;
    out.retractionMetres = mole.retractionMetres;
    out.protractionMetres = mole.protractionMetres;
    out.phase = cycle2;
    out.power = power;
    out.recovery = recovery;
    out.strokeMetres = strokeMetres;
    out.paw = paw;
    out.work = 2 * paw - 1;
    out.active = active;
    return out;
  }
  if (key === "edible-dormouse" ? action !== "climb" : action !== "forage") return null;
  const fit = clips[key];
  if (!fit) return null;
  const u = Math.min(1, Math.max(0, seconds / fit.duration));
  const entryTime = Math.min(1, Math.max(0, seconds / 0.32));
  const entry = entryTime * entryTime * (3 - 2 * entryTime);
  const body = fitAngle(fit.body, fit.bodyMean, fit.bodyGain, u);
  out.duration = fit.duration;
  out.entry = entry;
  out.bodyPitch = (fit.bodyRelative ? body - fit.bodyMean : body) * RAD * entry;
  out.headPitch = -fitAngle(fit.head, fit.headMean, fit.headGain, u) * RAD * entry;
  out.upright = fit.upright ? out.bodyPitch : 0;
  out.pawForward = fit.pawForward == null ? null : fit.pawForward * fit.pawGain * entry;
  out.pawNormal = fit.pawNormal == null ? null : fit.pawNormal * fit.pawGain * entry;
  out.pawSpread = fit.pawSpread == null ? null : fit.pawSpread * fit.pawGain * entry;
  return out;
}
var burrowTrackInfo = Object.freeze({
  mole: Object.freeze({ ...mole }),
  small: Object.freeze({ shrewSeconds: 8, voleSeconds: 20, woodMouseSeconds: 13, hamsterSeconds: 9, dormouseClimbSeconds: 16 }),
  bank: Object.freeze({ marmotSeconds: 5.7, groundSquirrelSeconds: 6 })
});

// ../../maxliebscher/animajs/src/mammals.js
var { sin: sin4, cos: cos4, max: max3, exp, round, sqrt: sqrt2, tanh } = Math;
var vec = (v7) => new Vector318().fromArray(v7);
var mouse = [
  [8.36, 0.41, -1.07, 1.42, 2.1, 1.05],
  [5.48, -1.63, 2.25, 0.48, 0.31, 1.21],
  [-0.57, -2.36, 2.87, -0.98, -1.96, 0.81],
  [-4.47, -1.07, 1.64, -1.61, -2.01, 0.26],
  [-4.98, 0.12, -0.36, -1.49, -0.99, -0.29],
  [-4.67, 0.76, -1.57, -1.07, -0.57, -0.81],
  [-4.09, 1.11, -2.01, -0.68, -0.21, -1.12],
  [-2.46, 1.17, -1.51, 0.53, -0.01, -0.87],
  [0.94, 0.83, -1.29, 1.67, 0.97, -0.53],
  [6.11, 0.54, -0.74, 2.01, 2.22, 0.47]
];
var rockerFit = [
  [0.147, 0.628, 0.083, 0.623],
  [0.043, 0.715, 0, 0.781],
  [0, 0.769, 0, 0.915],
  [0, 0.829, 0, 1.09],
  [0, 0.938, 0.051, 1.275],
  [0.015, 1.091, 0.161, 1.465],
  [0.062, 1.272, 0.305, 1.674],
  [0.134, 1.477, 0.467, 1.917],
  [0.222, 1.705, 0.658, 2.195],
  [0.329, 1.952, 0.905, 2.477],
  [0.469, 2.211, 1.217, 2.704],
  [0.658, 2.465, 1.491, 2.827],
  [0.901, 2.683, 1.571, 2.9],
  [1.186, 2.825, 1.508, 2.93],
  [1.437, 2.873, 1.288, 2.93],
  [1.399, 2.913, 0.944, 2.871],
  [1.115, 2.913, 0.533, 2.617],
  [0.681, 2.735, 0.177, 2.191],
  [0.241, 2.326, 0, 1.724],
  [0, 1.822, 0, 1.301],
  [0, 1.361, 0.096, 0.944],
  [0.085, 0.995, 0.195, 0.681],
  [0.186, 0.733, 0.23, 0.54],
  [0.217, 0.608, 0.184, 0.522]
];
var pivot = new Vector318();
var swingMatrix = new Matrix414();
var transformed = new Vector318();
function makeMammal({ model, ground: ground2 = makeSurface(), path: path2, activity = "walk", phase: phase3 = 0 } = {}) {
  const key = model?.key, measures = smallMeasures[key], a = model?.anchors;
  if (!measures || !Number.isFinite(phase3) || typeof ground2?.sample !== "function")
    throw new TypeError("Expected a supported mammal, finite phase and sampled ground");
  if (path2 != null && typeof path2 !== "function") throw new TypeError("Expected path(seconds, outVector2)");
  if (a?.skin !== 34 || a.legs?.length !== 4) throw new TypeError("Expected an articulated small mammal pack");
  const mole2 = key === "european-mole", shrew = key === "common-shrew", dormouse = key === "edible-dormouse";
  const vole = key === "common-vole", specific = mole2 ? 0.38 : dormouse ? 0.81 : vole ? 0.78 : shrew ? 0.89 : 1;
  const mouseKey = key === "wood-mouse", grounded = vole || shrew || mole2;
  const hips = vec(a.hips), chest = vec(a.chest), neck = vec(a.neck), head = vec(a.head);
  const spine = hips.clone().lerp(chest, 0.5);
  const brush = a.brush.map(vec), ears = a.ears.map(vec), eyes = a.eyes.map(vec);
  const legs = a.legs.map((l) => l.map(vec)), nose = vec(a.nose);
  const skin = Array.from({ length: 34 }, () => new Matrix414());
  const paws = legs.map(() => ({ position: new Vector318(), toe: new Vector318(), up: new Vector318(), planted: true }));
  const pose = Object.assign(makeFrame(), { phase: phase3, skin, transforms: { body: new Matrix414() }, paws, rise: 0 });
  const pathFeet = footfall(ground2, path2, phase3);
  const { delta, shaft, hock, elbow, extend } = solver(skin);
  const inward = new Matrix414(), posture = {}, pawStroke = {}, bodyLength = chest.x - hips.x;
  const muzzleLength = nose.distanceTo(head), muzzleTilt = Math.atan2(nose.y - head.y, nose.x - head.x);
  const A = new Vector318(), B = new Vector318(), C = new Vector318(), D = new Vector318();
  const q = new Vector318(), hip = new Vector318(), rib = new Vector318(), skull = new Vector318(), mark = new Vector318();
  const u = new Vector318(), size = new Vector318(), tip = new Vector318(), trail3 = makeFrame();
  const H = -model.foot, mm = 1e-3 * a.scale;
  const [length, step2, foreDuty, hindDuty, lag, dash] = measures;
  return (frame) => {
    const t = frame?.seconds;
    if (!Number.isFinite(t)) throw new TypeError("Expected finite elapsed seconds");
    const action = frame.state === "resting" || frame.action === "Resting" ? "idle" : frame.gait || activity || "walk";
    const run3 = action === "run", dig = mole2 && action === "dig", alert = action === "alert", feed = action === "forage";
    const climbStrength = dormouse ? clamp(frame.climbing ?? (frame.onTrunk ? 1 : 0)) : 0;
    const sourceTrack = feed || dig ? sampleBurrowTrack(key, action, frame.actionTime ?? t, phase3, posture) : climbStrength ? sampleBurrowTrack(key, "climb", frame.actionTime ?? t, phase3, posture) : null;
    const travel3 = run3 || action === "walk", dist = run3 ? dash : length;
    const base = mouseKey && run3 ? 0.101 : step2 * (run3 ? 0.648 : 1), duration = frame.strideSeconds ?? (path2 ? base : 16 / round(16 / base));
    const speed = travel3 ? dist / duration : 0, laps = max3(1, round(speed * 16 / (TAU * (dormouse ? 0.244 : 0.159))));
    const pace = pathFeet.start(pose, frame, t, duration, travel3 ? dist : 0, travel3 ? speed * 16 / (TAU * laps) : 1);
    const active = travel3 ? clamp(frame.strideWeight ?? (path2 ? smooth(2e-4, 0.024, pace) : 1)) : 0;
    const unit2 = mod(frame.stridePhase ?? t / duration + phase3 / TAU, 1), beat = TAU * unit2;
    const stir = sin4(t * (shrew ? 13.49 : 6.14) + phase3), breath = sin4((mole2 ? 5.53 : 9.51) * t + phase3);
    const half = mouseKey && run3 ? active : 0, wander = mouseKey && !run3 ? active : 0;
    const hop3 = run3 ? (grounded ? 8e-3 : half ? 0.015 : 0.039) * specific * H * active * (1 - cos4(beat * 2)) : 0;
    const sway = wander ? -13.72 * mouseTread(unit2, 3) * wander : active * specific * (half ? 0.22 : 1) * sin4(beat - 0.46);
    const wave = half ? 0 : active * sin4(beat * 2 - 1.42);
    const work = dig && sourceTrack ? sourceTrack.work : 0;
    const sniff = (1 - active) * (0.56 + 0.44 * sin4(3.21 * t + phase3));
    const lift = H * ((mole2 ? 7e-3 : shrew ? -0.076 : vole ? -0.047 : -0.019) * active + 0.026 * wave + 0.012 * breath) + (half ? bodyLength * mouseBound(unit2, 2) * half : 0);
    pose.position.addScaledVector(pose.up, H + lift + hop3);
    pose.rise = hop3;
    pose.seconds = t;
    pose.state = dig ? "digging" : alert ? "listening" : feed ? "foraging" : !active ? "resting" : run3 ? "scurrying" : "walking";
    pose.action = dig ? "Digging" : alert ? "Listening" : feed ? "Foraging" : !active ? "Resting" : run3 ? "Scurrying" : "Walking";
    const foragePitch = feed ? sourceTrack?.bodyPitch ?? (mole2 || shrew ? -0.024 : -0.046) : 0;
    const climbPitch = climbStrength * (sourceTrack?.bodyPitch ?? 0);
    const lean = foragePitch < 0 ? 0.152 * tanh(foragePitch / 0.152) : foragePitch;
    const pitch = (alert ? 0.132 : lean) + climbPitch + 0.017 * wave + 0.012 * work + (half ? 0.79 * mouseBound(unit2, 1) * half : 0);
    hip.copy(hips);
    rib.copy(chest);
    hip.y += H * (0.047 * wave - 0.037 * sniff);
    rib.y += H * (-0.042 * wave + 0.019 * breath + 0.049 * sniff - 0.063 * work + (mole2 && feed ? 0.048 : 0)) + sin4(pitch) * bodyLength;
    rib.x -= (1 - cos4(pitch)) * bodyLength;
    const flexion = half ? 0.768 * mouseBound(unit2, 0) * half : 0;
    rib.x += bodyLength * flexion * 0.5;
    hip.x -= bodyLength * flexion * 0.5;
    hip.z = -H * 0.101 * sway;
    rib.z = H * 0.063 * sway;
    delta(0, hips, hip, 0.047 * sway, -0.068 * sway, pitch * 0.453);
    q.copy(hip).lerp(rib, 0.5);
    if (half) q.y += half * bodyLength * mouseBound(unit2, 3);
    delta(
      1,
      spine,
      q,
      0,
      -0.044 * sway,
      pitch,
      size.set(1 + flexion, 1 + 0.019 * breath, 1 + 0.022 * breath)
    );
    delta(2, chest, rib, -0.038 * sway, 0.069 * sway, pitch);
    const listen2 = alert ? 0.117 : 0, search2 = sin4(t * 3.48 + phase3) + 0.354 * sin4(t * 5.36 + 0.946);
    const turn = (0.047 + 0.116 * sniff + listen2) * search2 + 0.027 * sway + (wander ? mouseTread(unit2, 2) * wander : 0);
    const sourceHeadWeight = feed ? 1 : climbStrength;
    let nod = pitch + listen2 - (sourceTrack ? 0 : shrew || mole2 ? 0.041 : 0.096) * feed + (sourceTrack?.headPitch ?? 0) * sourceHeadWeight + 0.061 * sniff + (shrew ? 0.055 : 0.032) * stir - 0.041 * work;
    skull.copy(head).applyMatrix4(skin[2]);
    if (half) skull.y += bodyLength * mouseBound(unit2, 4) * half;
    if (wander) {
      skull.x -= bodyLength * mouseTread(unit2, 1) * wander;
      skull.z -= bodyLength * mouseTread(unit2, 0) * wander;
    }
    skull.y += H * (0.021 * sniff + 0.013 * wave - (shrew || mole2 ? 0.073 : 0.109) * feed);
    if (feed) {
      const c = cos4(pose.heading), s = sin4(pose.heading);
      const reach2 = muzzleLength * cos4(nod + muzzleTilt);
      const x = skull.x + reach2 * cos4(turn), z = skull.z - reach2 * sin4(turn);
      ground2.sample(pose.uv.x + c * x - s * z, pose.uv.y + s * x + c * z, t, trail3);
      const floor3 = q.subVectors(trail3.position, pose.position).dot(pose.up) + H * (shrew ? 0.089 : mole2 ? 0.168 : 0.142);
      const limit = Math.asin(clamp((floor3 - skull.y) / muzzleLength, -0.98, 0.98)) - muzzleTilt;
      nod = greater(nod, limit, 0.09);
    }
    delta(3, neck, q.copy(neck).applyMatrix4(skin[2]), 0, turn * 0.56, nod * 0.571);
    delta(4, head, skull, 0.034 * stir, turn, nod);
    for (let i = 0; i < 2; i++) {
      const twitch = exp(-((mod(t + phase3 + i * 0.113, 2.84) - 1.12) ** 2) * 208) * sin4(38.45 * t);
      const blink = 1 - 0.961 * exp(-((mod(t + phase3 + i * 3e-3, 3.719) - 0.647) ** 2) * 1546);
      const side2 = i ? 1 : -1;
      delta(5 + i, ears[i], ears[i], side2 * (0.131 * sniff + 0.184 * twitch), side2 * (0.284 * twitch + 0.511 * listen2), 0.078 * stir).premultiply(skin[4]);
      delta(7 + i, eyes[i], eyes[i], 0, 0, 0, size.set(1, blink, 1)).premultiply(skin[4]);
    }
    delta(9, nose, q.copy(nose).addScaledVector(size.set(0.18, 0.244, 0.065), mm * sin4(46.234 * t)), 0, 0, 0.048 * stir).premultiply(skin[4]);
    for (let i = 0; i < 4; i++) {
      const front2 = i < 2, side2 = i % 2 ? 1 : -1, hand2 = front2 && mole2;
      const [a2, b, c, d, e] = legs[i], joint = 18 + 4 * i, paw = paws[i];
      const duty = !run3 ? front2 ? foreDuty : hindDuty : mouseKey ? 0.38 : grounded ? front2 ? 0.478 : 0.528 : front2 ? 0.389 : 0.423;
      const phaseOffset = run3 && mouseKey ? front2 ? i ? 0.223 : 0 : 0.546 : (side2 > 0 ? 0.5 : 0) + (front2 ? 0 : run3 ? grounded ? 0.424 : 0.477 : lag);
      const b0 = mod(unit2 - phaseOffset, 1);
      const markerPhase = mod(b0 + 0.026, 1);
      const air = clamp((b0 - duty) / (1 - duty)), arc = sin4(air * Math.PI) ** 2;
      const digging = hand2 && dig;
      const stroke2 = digging ? sampleBurrowTrack(
        key,
        "dig",
        frame.actionTime ?? t,
        phase3 + (side2 > 0 ? Math.PI : 0),
        pawStroke
      ) : null;
      const pull2 = stroke2?.paw ?? 0;
      const height = active * arc * (run3 ? mouseKey ? 8.23 : grounded ? 4.07 : 5.76 : hand2 ? 2.75 : front2 ? 3.57 : 4.28) * mm + pull2 * mm * 7;
      const toeOut = side2 * mm * ((front2 ? 0.922 : 1.886) * arc * active + 8.78 * pull2);
      let reach2 = e.x + mm * (digging ? 6.43 - 12.86 * pull2 : front2 ? 0.806 : -0.46);
      const gather = feed && front2 && vole ? clamp(sourceTrack.entry * (1.1 - 0.04 * i)) : 0;
      if (feed && front2 && !vole && sourceTrack?.pawForward != null) {
        A.copy(a2).applyMatrix4(skin[2]);
        reach2 += (A.x + sourceTrack.pawForward * bodyLength - reach2) * sourceTrack.entry;
      }
      const station = front2 ? reach2 - active * H * (hand2 ? 0.018 : 0.063) : reach2 + active * (a2.x + (run3 ? 2.437 : 1.55) * mm - reach2);
      const shift = !front2 && run3 ? -0.052 * arc : 0;
      pathFeet.place(paw, station, e.z, b0, duty, height, active, toeOut, smooth(duty, 1, b0) + shift);
      const rocker = smooth(duty * 0.486, duty + 0.037, b0) * (1 - smooth(0.05, 0.81, air));
      const turn2 = run3 ? 0.423 : 0.559;
      const clock = b0 < duty ? turn2 * b0 / duty : turn2 + (1 - turn2) * air;
      const roll = -active * (front2 ? (hand2 ? 0.293 : 0.586) * (rocker + 0.289 * arc) : max3(0, readTrack(rockerFit, clock, run3 ? 2 : 0, true))) - 0.277 * pull2 + 0.586 * gather;
      pathFeet.roll(skin[joint + 3], e, roll);
      D.copy(d).applyMatrix4(skin[joint + 3]);
      if (gather) {
        const arc2 = 4 * gather * (1 - gather);
        A.copy(a2).applyMatrix4(skin[2]);
        mark.copy(nose).applyMatrix4(skin[4]);
        mark.x -= bodyLength * 0.043;
        mark.y -= bodyLength * 0.083;
        mark.z += side2 * bodyLength * 0.113;
        mark.x += 0.125 * (A.x + bodyLength * sourceTrack.pawForward - mark.x);
        mark.y += 0.07 * (A.y - bodyLength * sourceTrack.pawNormal - mark.y);
        skin[joint + 3].multiply(inward.makeRotationY(side2 * gather * 0.847));
        q.copy(d).applyMatrix4(skin[joint + 3]).sub(D);
        skin[joint + 3].setPosition(u.setFromMatrixPosition(skin[joint + 3]).sub(q));
        q.copy(e).applyMatrix4(skin[joint + 3]);
        mark.sub(q).multiplyScalar(gather);
        mark.x += bodyLength * 0.059 * arc2;
        mark.y += bodyLength * 0.061 * arc2;
        D.add(mark);
        q.setFromMatrixPosition(skin[joint + 3]).add(mark);
        skin[joint + 3].setPosition(q);
        q.copy(e).applyMatrix4(skin[joint + 3]);
        offset(paw.toe, pose, q.x, q.y, q.z);
        paw.toeDown = false;
        paw.up.lerp(pose.up, gather).normalize();
      }
      q.set(d.x, model.foot, d.z).applyMatrix4(skin[joint + 3]);
      offset(paw.position, pose, q.x, q.y, q.z);
      paw.planted = paw.toeDown && Math.abs(roll) < 1e-7 && !digging;
      const shoulder = front2 ? skin[2] : skin[0];
      A.copy(a2).applyMatrix4(shoulder);
      A.x += active * mm * (front2 ? 3.6 : 1.24) * cos4(TAU * (b0 + 0.019));
      if (!front2 && !mole2) A.x += active * H * 0.062 * cos4(TAU * b0);
      A.z += side2 * pull2 * mm * 2.7;
      const power = active * mm * specific * (run3 ? 1.26 : 1);
      C.copy(c).applyMatrix4(shoulder);
      if (front2) {
        C.x += power * 6.79 * cos4(TAU * (b0 + 0.033));
        C.y += power * (3.46 * arc - 0.86 * sin4(TAU * b0));
        C.z += side2 * power * (0.77 + 1.079 * arc);
      } else {
        C.x += power * readTrack(mouse, markerPhase, 0, true);
        C.y += power * readTrack(mouse, markerPhase, 1, true);
        C.z += side2 * power * readTrack(mouse, markerPhase, 2, true);
      }
      const span = c.distanceTo(d);
      u.subVectors(C, D);
      const bend = u.y / span - (hand2 ? 0.093 : 0.378);
      u.y = span * ((hand2 ? 0.093 : 0.378) + 0.5 * (bend + sqrt2(bend * bend + 0.137)));
      if (!front2 && active) {
        const angle = readTrack(rockerFit, clock, run3 ? 3 : 1, true);
        const z = clamp(u.z, -0.46 * span, 0.46 * span);
        const flat = sqrt2(span * span - z * z);
        u.set(-cos4(angle) * flat, sin4(angle) * flat, z);
        u.add(D).lerp(C, 0.352);
        C.lerp(u, active);
        C.y += 0.422 * power * readTrack(mouse, markerPhase, 1, true);
      } else C.copy(D).addScaledVector(u.normalize(), span);
      mark.copy(b).applyMatrix4(shoulder);
      if (!front2) {
        mark.x += power * readTrack(mouse, markerPhase, 3, true);
        mark.y += power * readTrack(mouse, markerPhase, 4, true);
        mark.z += side2 * power * readTrack(mouse, markerPhase, 5, true);
      } else {
        mark.x += power * 3.1 * cos4(TAU * (b0 + 0.16));
        mark.y += power * 2.54 * arc;
      }
      if (front2) {
        u.subVectors(C, D).setLength(span);
        if (gather) u.lerp(q.set(-0.756, 0.315, side2 * 0.557).multiplyScalar(span), gather).setLength(span);
        C.copy(D).add(u);
        extend(A, C, D, a2.distanceTo(b) + b.distanceTo(c), span);
        elbow(a2, b, c, A, C, B, true, side2, 0.69, false, true, gather, mark, 0.49 * active);
      } else {
        const aim2 = Math.atan2(C.x - D.x, Math.max(span * 0.068, C.y - D.y));
        if (wander) {
          u.copy(C);
          u.z = c.z + hip.z - hips.z + side2 * power * readTrack(mouse, markerPhase, 2, true);
          u.sub(D).setLength(span);
        }
        if (wander < 1) hock(a2, b, c, d, A, C, D, aim2, active * 0.34);
        if (wander) {
          C.lerp(u.add(D), wander).sub(D).setLength(span).add(D);
          extend(A, C, D, a2.distanceTo(b) + b.distanceTo(c), span);
        }
        elbow(a2, b, c, A, C, B, false, side2, 0.41, false, true, 0, mark, 0.73);
      }
      shaft(joint, a2, b, A, B);
      shaft(joint + 1, b, c, B, C);
      shaft(joint + 2, c, d, C, D);
    }
    tip.copy(brush[0]).applyMatrix4(skin[0]);
    for (let i = 0; i < 8; i++) {
      const f = (i + 1) / 8, p = brush[i], end = brush[i + 1];
      q.subVectors(end, p);
      const bend = (wander ? mouseTread(mod(unit2 - 0.16 * f, 1), 4) * wander : 0.117 * active * sin4(beat - 0.52 * i)) + (0.079 + sniff * 0.127) * sin4(t * 3.11 + phase3 - 0.42 * i);
      u.set(cos4(bend) * q.x - sin4(bend) * q.z, q.y, cos4(bend) * q.z + sin4(bend) * q.x);
      u.y += mm * f * (dormouse ? 1.831 : 0.482) * sin4(3.42 * t - 0.614 * i);
      u.add(tip);
      if (!dormouse && !mole2 && u.y < -0.46 * H) {
        const c = cos4(pose.heading), s = sin4(pose.heading);
        ground2.sample(pose.uv.x + c * u.x - s * u.z, pose.uv.y + s * u.x + c * u.z, t, trail3);
        const floor3 = q.subVectors(trail3.position, pose.position).dot(pose.up) + mm * (2.52 - 1.32 * f);
        u.y = max3(floor3, u.y);
      }
      shaft(10 + i, p, end, tip, u);
      tip.copy(u);
    }
    return pose;
  };
}

// ../../maxliebscher/animajs/src/carnivores.js
import { Matrix4 as Matrix415, Vector2 as Vector28, Vector3 as Vector320 } from "three";

// ../../maxliebscher/animajs/src/canine-strides.js
var walkFront = {
  swing: [
    [0, 0, -1276],
    [28, 37, -1767],
    [98, 84, -2102],
    [195, 103, -2227],
    [311, 93, -2127],
    [436, 64, -1827],
    [568, 33, -1364],
    [700, 35, -846],
    [813, 64, -398],
    [898, 80, -122],
    [956, 63, -15],
    [989, 27, 3],
    [1e3, 0, 7]
  ],
  joints: [
    [1024, -76, 104],
    [1063, -227, 99],
    [1072, -378, 80],
    [1021, -490, 62],
    [938, -588, 42],
    [837, -665, 14],
    [735, -727, -22],
    [615, -793, -58],
    [454, -859, -89],
    [49, -920, -112],
    [-643, -976, -115],
    [-1055, -943, -87],
    [-862, -819, -47],
    [-109, -613, 1],
    [637, -344, 47],
    [949, -120, 82]
  ]
};
var walkHind = {
  swing: [
    [0, 0, -1376],
    [48, 9, -1688],
    [116, 13, -1736],
    [203, 8, -1516],
    [304, 17, -1259],
    [413, 25, -1046],
    [528, 28, -773],
    [647, 37, -528],
    [764, 43, -341],
    [867, 43, -209],
    [944, 33, -137],
    [986, 16, -111],
    [1e3, 0, -92]
  ],
  joints: [
    [617, 633],
    [593, 561],
    [520, 469],
    [382, 374],
    [237, 276],
    [102, 188],
    [-26, 110],
    [-163, 36],
    [-324, -21],
    [-463, -13],
    [-470, 70],
    [-242, 210],
    [79, 357],
    [384, 491],
    [594, 597],
    [635, 642]
  ]
};
var trotHind = {
  swing: [
    [0, 0, -1513],
    [46, 29, -1735],
    [110, 44, -1724],
    [191, 42, -1520],
    [289, 38, -1281],
    [400, 34, -1084],
    [518, 37, -864],
    [638, 50, -604],
    [755, 58, -368],
    [862, 52, -205],
    [943, 35, -109],
    [987, 15, -66],
    [1e3, 0, -33]
  ],
  joints: [
    [579, 429],
    [559, 314],
    [478, 211],
    [291, 132],
    [63, 52],
    [-163, -37],
    [-354, -117],
    [-465, -141],
    [-487, -96],
    [-378, 24],
    [-162, 189],
    [137, 373],
    [427, 517],
    [603, 572],
    [655, 568],
    [612, 518]
  ]
};
var trotFront = {
  swing: [
    [0, 0, -1453],
    [49, 59, -1942],
    [135, 109, -2211],
    [240, 118, -2239],
    [354, 97, -2070],
    [474, 63, -1741],
    [600, 44, -1279],
    [724, 63, -740],
    [828, 102, -288],
    [907, 116, -39],
    [960, 89, 18],
    [989, 40, -31],
    [1e3, 0, -61]
  ],
  joints: [
    [975, 0, 131],
    [1013, -206, 92],
    [1057, -416, 38],
    [1034, -563, -12],
    [948, -666, -57],
    [757, -734, -95],
    [389, -777, -123],
    [-243, -804, -137],
    [-854, -818, -129],
    [-1101, -790, -91],
    [-1011, -704, -39],
    [-588, -555, 15],
    [11, -374, 59],
    [596, -164, 91],
    [953, 23, 119],
    [1e3, 82, 138]
  ]
};
var runFrontLead = {
  swing: [
    [0, 0, -1721],
    [61, 115, -2250],
    [152, 198, -2541],
    [261, 223, -2459],
    [376, 226, -2052],
    [492, 249, -1540],
    [604, 306, -953],
    [708, 363, -461],
    [805, 399, -75],
    [887, 365, 94],
    [949, 242, 59],
    [986, 95, -20],
    [1e3, 0, -8]
  ],
  joints: [
    [1135, -199, 54],
    [1163, -485, -11],
    [1020, -724, -76],
    [495, -863, -109],
    [-203, -927, -115],
    [-804, -917, -94],
    [-1204, -859, -67],
    [-1219, -753, -41],
    [-942, -623, -18],
    [-457, -476, 9],
    [80, -322, 36],
    [544, -164, 57],
    [935, -4, 78],
    [1145, 119, 97],
    [1177, 155, 108],
    [1131, 34, 92]
  ]
};
var runHindLead = {
  swing: [
    [0, 0, -1519],
    [54, 146, -2230],
    [126, 258, -2352],
    [213, 283, -2189],
    [315, 252, -1871],
    [427, 218, -1522],
    [543, 201, -1122],
    [660, 204, -703],
    [776, 213, -365],
    [879, 202, -148],
    [953, 140, -49],
    [990, 53, -26],
    [1e3, 0, 13]
  ],
  joints: [
    [896, 552],
    [696, 294],
    [325, 35],
    [-113, -139],
    [-497, -198],
    [-726, -132],
    [-789, -14],
    [-648, 140],
    [-391, 327],
    [-57, 531],
    [290, 722],
    [607, 858],
    [861, 919],
    [978, 912],
    [984, 869],
    [949, 748]
  ]
};
var runHindTrail = {
  swing: [
    [0, 0, -1528],
    [47, 99, -2118],
    [110, 185, -2269],
    [190, 221, -2145],
    [286, 217, -1868],
    [393, 195, -1481],
    [508, 176, -1050],
    [627, 160, -710],
    [746, 151, -439],
    [855, 135, -237],
    [939, 94, -139],
    [986, 38, -91],
    [1e3, 0, -41]
  ],
  joints: [
    [742, 477],
    [611, 254],
    [322, 25],
    [-75, -146],
    [-434, -255],
    [-667, -278],
    [-774, -228],
    [-710, -108],
    [-520, 47],
    [-232, 228],
    [89, 412],
    [407, 570],
    [664, 685],
    [785, 735],
    [803, 729],
    [775, 640]
  ]
};
var runFrontTrail = {
  swing: [
    [0, 0, -1386],
    [57, 89, -2019],
    [149, 148, -2247],
    [263, 151, -2024],
    [386, 160, -1616],
    [510, 205, -1141],
    [628, 299, -632],
    [732, 404, -194],
    [824, 464, 143],
    [900, 423, 239],
    [956, 270, 128],
    [988, 96, 23],
    [1e3, 0, 44]
  ],
  joints: [
    [1079, -344, -28],
    [976, -682, -121],
    [590, -940, -188],
    [-46, -1062, -209],
    [-663, -1092, -192],
    [-1019, -1049, -138],
    [-1049, -975, -63],
    [-800, -850, 16],
    [-413, -665, 73],
    [69, -436, 111],
    [568, -228, 139],
    [985, -75, 156],
    [1243, 49, 157],
    [1260, 130, 136],
    [1161, 129, 103],
    [1084, -40, 50]
  ]
};
var walk3 = {
  period: 0.688,
  length: 1.874,
  land: [0, 0.497, 0.878, 0.366],
  duty: [0.594, 0.611, 0.576, 0.582],
  limbs: [walkFront, walkFront, walkHind, walkHind],
  back: [
    [19, -9, -4],
    [11, 7, -14],
    [-7, 20, -18],
    [-15, 21, -11],
    [-14, 9, 3],
    [-7, -11, 15],
    [2, -22, 19],
    [14, -19, 9],
    [21, -7, -3],
    [12, 8, -13],
    [-7, 21, -17],
    [-16, 22, -11],
    [-15, 10, 2],
    [-9, -9, 14],
    [-1, -22, 18],
    [11, -20, 9]
  ]
};
var trot2 = {
  period: 0.493,
  length: 2.304,
  land: [0, 0.504, 0.551, 0.063],
  duty: [0.455, 0.445, 0.425, 0.434],
  limbs: [trotFront, trotFront, trotHind, trotHind],
  back: [
    [-11, 16, 13],
    [-13, 12, 4],
    [-9, 0, -8],
    [-1, -15, -13],
    [7, -20, -10],
    [11, -11, -3],
    [7, 3, 6],
    [-3, 11, 13],
    [-10, 15, 13],
    [-9, 12, 4],
    [-5, 1, -8],
    [3, -13, -13],
    [11, -19, -11],
    [14, -10, -4],
    [9, 5, 5],
    [-2, 13, 12]
  ]
};
var run = {
  period: 0.384,
  length: 4.327,
  land: [0, 0.156, 0.744, 0.613],
  duty: [0.238, 0.279, 0.226, 0.264],
  limbs: [runFrontTrail, runFrontLead, runHindLead, runHindTrail],
  back: [
    [119, 55, -13],
    [112, 86, -51],
    [87, 102, -80],
    [50, 104, -93],
    [4, 94, -91],
    [-43, 73, -73],
    [-86, 42, -43],
    [-116, 2, -9],
    [-127, -41, 21],
    [-116, -78, 47],
    [-86, -104, 68],
    [-43, -116, 80],
    [5, -109, 84],
    [48, -81, 76],
    [84, -38, 55],
    [108, 11, 24]
  ]
};
function canineStride(mode) {
  return mode === "walk" ? walk3 : mode === "trot" ? trot2 : mode === "run" ? run : null;
}
var hurdle = {
  // Midpoint height, pitch, span contraction, dorsal offset, head
  // elevation and two tail tangents. The temple is lost after landing.
  back: [
    [982, -91, 55, -15, 66, -272, -388],
    [1016, 11, 74, -11, 209, -349, -332],
    [1057, 176, 81, -15, 248, -380, -290],
    [1101, 352, 68, -8, 186, -372, -237],
    [1166, 476, 31, 1, 71, -387, -268],
    [1262, 502, -15, 9, -62, -431, -338],
    [1367, 487, -39, 16, -194, -351, -390],
    [1462, 431, -53, 16, -289, -287, -435],
    [1545, 353, -58, -6, -336, -286, -639],
    [1605, 273, -59, -25, -342, -281, -844],
    [1640, 194, -33, -43, -320, -230, -877],
    [1649, 101, 14, -46, -249, -142, -748],
    [1640, -7, 15, -42, -164, -70, -702],
    [1618, -100, 22, -39, -88, 1, -662],
    [1582, -189, 26, -52, -20, 89, -533],
    [1529, -286, 34, -58, 52, 184, -424],
    [1457, -381, 15, -62, 134, 306, -337],
    [1370, -478, 21, -60, 195, 388, -213],
    [1272, -578, 25, -60, 245, 397, 64],
    [1177, -643, 91, -67, 234, 377, 303],
    [1103, -577, 210, -74, 234, 394, 577]
  ],
  // Humerus, radius and hand from the downward axis on each side,
  // pad half-spacing, then reach and height above the contact plane for
  // each paw. The fore and hind windows overlap in flight.
  front: [
    [-582, 463, 951, -1015, -233, -597, 142, 369, -29, -407, 40],
    [-651, 251, 511, -1002, -14, -1091, 153, 180, -28, -321, 171],
    [-611, 108, -89, -1018, 514, -1090, 147, 28, 40, -68, 365],
    [-677, 81, -467, -863, 1292, -656, 98, -36, 225, 152, 577],
    [-871, 184, -560, -728, 1707, -459, 73, -19, 453, 333, 887],
    [-1100, 380, -603, -448, 1946, -341, 64, 28, 685, 420, 1105],
    [-1204, 789, -711, -324, 2008, -121, 82, 96, 911, 476, 1213],
    [-1124, 1189, -823, -345, 1924, -87, 76, 148, 1097, 504, 1228],
    [-949, 1435, -974, -382, 1781, 198, 72, 197, 1194, 561, 1204],
    [-679, 1576, -675, -369, 1621, 584, 52, 298, 1223, 615, 1150],
    [-486, 1651, -268, -322, 1451, 727, 44, 388, 1201, 630, 1062],
    [-369, 1626, 78, -296, 1319, 863, 45, 488, 1125, 658, 988],
    [-257, 1520, 479, -307, 1204, 838, 65, 600, 985, 644, 896],
    [-146, 1305, 728, -389, 1103, 766, 73, 690, 834, 640, 785],
    [-100, 1100, 865, -353, 1025, 685, 78, 741, 681, 638, 673],
    [-54, 943, 758, -302, 982, 670, 54, 725, 504, 656, 559],
    [-42, 807, 685, -153, 952, 622, 37, 673, 335, 661, 433],
    [-80, 655, 617, -47, 907, 627, 30, 579, 158, 677, 293],
    [-234, 478, 669, 15, 814, 605, 27, 420, 16, 652, 135]
  ],
  rear: [
    [549, -776, 124, 393, -831, -397, 231, -284, -1, -537, 36],
    [466, -670, -171, 360, -916, -330, 250, -397, 77, -554, 201],
    [539, -772, -121, 378, -1091, -346, 256, -451, 221, -580, 401],
    [617, -950, -157, 457, -1266, -286, 241, -499, 370, -540, 580],
    [650, -1107, -108, 600, -1408, -224, 192, -487, 539, -498, 740],
    [679, -1263, -72, 714, -1544, -23, 179, -483, 699, -424, 892],
    [741, -1442, -13, 714, -1632, 177, 165, -486, 842, -384, 1014],
    [727, -1646, -57, 690, -1644, 212, 118, -481, 973, -368, 1099],
    [681, -1814, 38, 634, -1633, 271, 101, -481, 1086, -375, 1156],
    [591, -1972, -4, 535, -1629, 252, 105, -502, 1154, -402, 1185],
    [480, -2097, -75, 482, -1624, 203, 101, -526, 1193, -440, 1182],
    [402, -2144, -61, 367, -1651, 227, 103, -516, 1191, -454, 1152],
    [417, -2037, 151, 343, -1656, 266, 68, -473, 1105, -446, 1088],
    [502, -1763, 365, 426, -1578, 349, 52, -412, 939, -396, 973],
    [606, -1293, 397, 556, -1445, 455, 53, -367, 722, -345, 832],
    [696, -734, 469, 648, -1124, 674, 67, -309, 462, -239, 647],
    [778, -298, 402, 821, -662, 856, 85, -183, 208, -65, 438],
    [827, -195, 477, 943, -235, 907, 98, -97, 66, 126, 235]
  ],
  // Last support and first new support, in 120 Hz samples. The last
  // three touchdowns are estimates from the visible recovery sequence.
  leave: [-11, -17, 0, -3],
  touch: [36, 39, 50, 53]
};

// ../../maxliebscher/animajs/src/fox-pounce.js
var dive2 = [
  [115, 11, -944, -762, -318, -167, 705, -421, 317, 613, -1020],
  [137, 20, -941, -702, -311, -179, 667, -381, 310, 564, -1074],
  [142, 64, -907, -615, -314, -111, 598, -316, 285, 536, -1091],
  [191, 172, -861, -496, -351, -121, 619, -273, 190, 499, -1100],
  [315, 421, -828, -323, -408, -156, 688, -189, 121, 500, -1058],
  [465, 586, -818, 35, -449, -135, 929, -127, 17, 505, -921],
  [616, 533, -863, 174, -333, -7, 871, -118, -50, 597, -506],
  [704, 263, -969, 254, -149, 98, 738, 81, -98, 774, -279],
  [699, -18, -1076, 226, -131, 146, 609, 297, -51, 917, -176],
  [624, -215, -1126, -77, -311, 139, 551, 412, -27, 928, -253],
  [512, -397, -1181, -438, -561, 129, 537, 436, 86, 892, -438],
  [369, -530, -1227, -512, -657, 91, 547, 371, 204, 823, -623],
  [218, -656, -1274, -564, -652, 60, 555, 395, 262, 785, -731],
  [57, -804, -1333, -562, -511, 44, 557, 449, 276, 759, -747],
  [-84, -904, -1392, -524, -396, 32, 546, 491, 231, 762, -706],
  [-237, -993, -1408, -449, -305, 24, 532, 534, 169, 779, -662],
  [-383, -1085, -1391, -408, -247, 43, 527, 572, 117, 793, -546],
  [-516, -1155, -1340, -338, -196, 88, 514, 602, 79, 821, -481],
  [-631, -1127, -1284, -229, -136, 121, 511, 601, 44, 849, -449],
  [-736, -943, -1193, -91, -67, 151, 518, 497, -14, 842, -444],
  [-709, -738, -1089, 93, -131, 136, 509, 347, -88, 724, -464],
  [-622, -594, -1001, 248, -152, 108, 491, 245, -203, 601, -498],
  [-557, -555, -968, 483, -54, 117, 498, 97, -326, 519, -543],
  [-492, -616, -948, 738, 423, 105, 514, -56, -353, 527, -599],
  [-416, -764, -917, 837, 802, 92, 525, -201, -281, 599, -639],
  [-339, -866, -887, 657, 1051, 84, 552, -246, -139, 734, -668],
  [-297, -898, -859, 331, 753, 75, 559, -275, -23, 841, -625],
  [-291, -903, -842, -21, 279, 65, 561, -276, 24, 857, -548]
];
var land = [
  [853],
  [831],
  [804],
  [786],
  [813],
  [882],
  [972],
  [1092],
  [1284],
  [1500],
  [1671],
  [1797],
  [1879],
  [1915],
  [1906],
  [1853],
  [1754],
  [1611],
  [1422],
  [1189],
  [948],
  [844],
  [831],
  [832],
  [846],
  [858],
  [864],
  [871]
];
function mouseDive(f, out) {
  const pic = 11.7 * f;
  const at2 = clamp((pic + 8) / 27);
  out.mix = smooth(-11, -6.76, pic) * (1 - smooth(18.9, 25, pic));
  out.pitch = 1e-3 * readTrack(dive2, at2, 0);
  out.neck = 1e-3 * readTrack(dive2, at2, 1);
  out.gaze = 1e-3 * readTrack(dive2, at2, 2);
  out.brush = 1e-3 * readTrack(dive2, at2, 3);
  out.tip = 1e-3 * readTrack(dive2, at2, 4);
  out.height = 1e-3 * readTrack(land, at2, 0);
  out.frontX = 1e-3 * readTrack(dive2, at2, 5);
  out.frontDown = 1e-3 * readTrack(dive2, at2, 6);
  out.frontTilt = 1e-3 * readTrack(dive2, at2, 7);
  out.backX = 1e-3 * readTrack(dive2, at2, 8);
  out.backDown = 1e-3 * readTrack(dive2, at2, 9);
  out.backTilt = 1e-3 * readTrack(dive2, at2, 10);
  return out;
}

// ../../maxliebscher/animajs/src/feline-leap.js
var gapLeap = {
  leave: [-0.797, -0.708, -0.046, 0],
  touch: [1.046, 1, 1.506, 1.609],
  body: [
    [-175, 160, 779, 79, 85, 469, -92, 83, 340, -1253],
    [-120, 160, 839, 134, 96, 462, -39, 74, 342, -1201],
    [-43, 160, 928, 164, 90, 397, 113, 65, 317, -1167],
    [91, 148, 970, 150, 58, 319, 290, 54, 259, -1182],
    [206, 128, 924, 86, 151, 323, 202, 26, 279, -1124],
    [256, 110, 941, 51, 167, 306, 110, -181, 326, -787],
    [312, 79, 909, 18, 209, 295, -21, -290, 359, -514],
    [400, 39, 752, -22, 321, 341, -210, -349, 402, -341],
    [395, -12, 583, -84, 415, 360, -554, -397, 480, -122],
    [350, -45, 434, -139, 464, 381, -789, -459, 612, 199],
    [282, -45, 261, -202, 521, 473, -886, -580, 809, 429],
    [196, -44, 210, -196, 579, 496, -952, -646, 817, 456],
    [138, -35, 232, -227, 651, 454, -968, -706, 755, 410],
    [69, -32, 189, -172, 707, 446, -1009, -750, 707, 446],
    [-11, -32, 163, -128, 717, 403, -1091, -715, 660, 398],
    [-99, -28, 209, -167, 747, 376, -1112, -641, 625, 250],
    [-183, -25, 213, -171, 779, 364, -1081, -585, 579, 145],
    [-261, -31, 269, -169, 819, 391, -1067, -536, 583, 41],
    [-322, -40, 352, -151, 806, 469, -996, -510, 594, -27],
    [-388, -41, 379, -89, 798, 590, -910, -483, 585, -33],
    [-415, -42, 326, -25, 727, 696, -773, -417, 499, -28],
    [-471, -25, 368, -125, 609, 661, -761, -403, 418, -58],
    [-560, 2, 396, -109, 433, 523, -772, -364, 392, -167],
    [-609, 47, 313, -105, 372, 448, -786, -287, 378, -262],
    [-569, 88, 273, 21, 234, 412, -680, -52, 383, -749],
    [-499, 120, 320, -167, 214, 403, -802, 19, 419, -769],
    [-473, 151, 320, -167, 187, 431, -670, 131, 490, -673]
  ],
  // Silhouette at 13-frame intervals from 136. When the tip points
  // into the camera it no longer gives a reliable sagittal angle.
  tail: [
    [59, -386],
    [106, -61],
    [377, 174],
    [529, 338],
    [888, 611],
    [1029, 821],
    [873, 1183],
    [613, 1235],
    [451, 918],
    [382, 821],
    [856, 1259],
    [1335, 1326]
  ]
};

// ../../maxliebscher/animajs/src/raccoon-strides.js
var hand = [
  [0, 0, 422],
  [34, 18, 481],
  [102, 28, 526],
  [210, 42, 419],
  [331, 41, 188],
  [451, 39, -80],
  [607, 49, -426],
  [747, 64, -694],
  [863, 54, -851],
  [955, 26, -910],
  [1e3, 0, -914]
];
var heel = [
  [0, 0, 441],
  [37, 18, 465],
  [106, 31, 440],
  [199, 56, 306],
  [332, 77, 14],
  [461, 79, -255],
  [571, 66, -379],
  [713, 46, -446],
  [860, 27, -567],
  [953, 18, -653],
  [1e3, 0, -669]
];
var reach = [
  [0, 0, 386],
  [26, 21, 310],
  [86, 33, 213],
  [172, 42, 50],
  [263, 64, -211],
  [355, 101, -561],
  [441, 117, -758],
  [516, 119, -781],
  [596, 130, -884],
  [690, 153, -1081],
  [780, 175, -1259],
  [858, 157, -1339],
  [928, 102, -1311],
  [979, 47, -1257],
  [1e3, 0, -1217]
];
var push = [
  [0, 0, -464],
  [19, 21, -248],
  [50, 33, 173],
  [89, 44, 427],
  [145, 100, 431],
  [242, 179, 249],
  [370, 232, -105],
  [477, 238, -351],
  [546, 218, -334],
  [618, 192, -374],
  [716, 156, -542],
  [824, 103, -651],
  [915, 54, -635],
  [975, 21, -577],
  [1e3, 0, -538]
];
var back = [
  [-151, -93, -196, 47, -139],
  [-155, -68, -203, 47, -146],
  [-152, -47, -227, 47, -156],
  [-143, -37, -254, 47, -162],
  [-133, -45, -273, 47, -163],
  [-124, -61, -280, 47, -158],
  [-121, -74, -275, 47, -153],
  [-123, -71, -268, 47, -151],
  [-128, -53, -264, 47, -154],
  [-133, -28, -268, 47, -160],
  [-135, -12, -278, 47, -167],
  [-134, -13, -283, 47, -169],
  [-133, -36, -276, 47, -164],
  [-133, -68, -258, 47, -155],
  [-137, -95, -230, 47, -144],
  [-144, -104, -206, 47, -138]
];
var bound2 = [
  [-112, -25, -110, -55, -14],
  [-123, 19, -172, -56, -47],
  [-136, 53, -227, -50, -77],
  [-153, 84, -259, -37, -98],
  [-179, 110, -259, -17, -115],
  [-217, 124, -234, 11, -131],
  [-257, 120, -204, 46, -150],
  [-286, 96, -190, 81, -170],
  [-289, 60, -201, 107, -182],
  [-266, 25, -229, 117, -180],
  [-228, -6, -252, 112, -162],
  [-191, -36, -250, 99, -133],
  [-169, -77, -215, 85, -101],
  [-164, -132, -158, 75, -72],
  [-164, -190, -96, 66, -46],
  [-160, -234, -46, 53, -21],
  [-145, -243, -17, 33, 2],
  [-126, -212, -10, 6, 20],
  [-110, -152, -24, -22, 25],
  [-106, -84, -58, -43, 13]
];
var walk4 = {
  period: 0.882,
  duty: [0.632, 0.632, 5 / 7, 5 / 7],
  land: [0, 0.5, 6 / 7, 5 / 14],
  hand,
  heel,
  back,
  lift: 1
};
var raccoonStride = {
  walk: walk4,
  stalk: { ...walk4, period: 1.123, lift: 0.772 },
  trot: { ...walk4, period: 0.596, duty: [0.557, 0.557, 0.577, 0.577], land: [0, 0.5, 0.816, 0.316], lift: 1.23 },
  run: {
    period: 0.431,
    duty: [0.284, 0.286, 0.247, 0.251],
    land: [0, 0.208, 0.557, 0.741],
    hand: reach,
    heel: push,
    back: bound2,
    lift: 1
  }
};

// ../../maxliebscher/animajs/src/feline-rest.js
var phase = (track2, t, j) => clamp(1e-3 * readTrack(track2, t, j));
var liftSeconds = 128 / 60;
var pushSeconds = felineSleep.upTime - liftSeconds;
var loaf = [
  [0, 0, 0, 0],
  [0, 17, 5, 0],
  [14, 50, 6, 0],
  [50, 59, 16, 0],
  [89, 61, 52, 0],
  [126, 80, 96, 0],
  [166, 110, 145, 35],
  [206, 151, 210, 112],
  [237, 217, 285, 205],
  [270, 304, 363, 311],
  [326, 388, 432, 419],
  [386, 462, 478, 515],
  [412, 532, 500, 602],
  [428, 580, 513, 673],
  [475, 598, 536, 712],
  [536, 611, 570, 712],
  [590, 663, 606, 690],
  [646, 774, 649, 700],
  [714, 911, 715, 789],
  [794, 1e3, 804, 939],
  [876, 1e3, 889, 1e3],
  [943, 1e3, 941, 1e3],
  [982, 1e3, 961, 1e3],
  [996, 1e3, 994, 1e3],
  [1e3, 1e3, 1e3, 1e3]
];
var liftHead = [1e3, 914, 867, 835, 807, 752, 669, 575, 470, 366, 285, 215, 136, 63, 30, 31, 0];
var floorRise = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [14, 0, 0, 16],
  [42, 0, 5, 3],
  [60, 0, 0, 0],
  [100, 6, 20, 17],
  [164, 4, 112, 44],
  [266, 41, 238, 77],
  [356, 153, 294, 108],
  [414, 385, 471, 182],
  [552, 636, 771, 287],
  [736, 827, 943, 429],
  [876, 904, 957, 610],
  [961, 976, 885, 835],
  [1e3, 1e3, 1e3, 1e3]
];
var nearReach = [
  [0, 0],
  [12, 39],
  [37, 115],
  [86, 334],
  [168, 695],
  [294, 995],
  [493, 901],
  [698, 683],
  [833, 374],
  [918, 177],
  [977, 47],
  [1e3, 0]
];
var farReach = [
  [0, 0],
  [37, 115],
  [81, 319],
  [207, 760],
  [534, 953],
  [812, 597],
  [929, 157],
  [1e3, 0]
];
var retract = [
  [0, 0],
  [29, 83],
  [117, 289],
  [428, 579],
  [731, 542],
  [891, 418],
  [965, 175],
  [1e3, 0]
];
function stretch(pose, time) {
  const f = 515 + 30 * (mod(time, 16) - 4.5);
  if (f < 460 || f > 817) return pose;
  const lift = smooth(460, 515, f) * (1 - smooth(765, 817, f));
  pose.stage = f >= 515 && f < 771 ? "stretching" : "sleep";
  pose.lift = 0.176 * lift;
  pose.chin = 1 - 0.653 * lift;
  for (let i = 0; i < 2; i++) {
    const back3 = f > (i ? 715 : 743);
    const t = back3 ? clamp((f - (i ? 715 : 743)) / 28) : clamp(i ? (f - 515) / 44 : (f - 555) / 28);
    const track2 = back3 ? retract : i ? nearReach : farReach;
    pose.paw[i] = back3 ? 1 - phase(track2, t, 0) : phase(track2, t, 0);
    pose.arc[i] = phase(track2, t, 1) * (back3 ? 0.53 : 1);
  }
  return pose;
}
function catBed(pose, age, left) {
  const { feet, print, elbows } = pose;
  const up = left <= felineSleep.upTime;
  feet.fill(1);
  pose.recline = true;
  pose.gather = 0;
  pose.stage = up ? "waking" : "sleep";
  pose.tail = pose.root = pose.hock = pose.hip = 1;
  pose.seat = 0;
  pose.lift = 0;
  pose.rib = 1;
  pose.cover = pose.lower = 1;
  pose.lean = 0.108;
  print.fill(0);
  if (!up) {
    const t = clamp((age - 1.785) / 3.2), f = 40 + 192 * t;
    const front2 = phase(loaf, t, 0), advance2 = phase(loaf, t, 1);
    pose.seat = 1 - front2;
    pose.cover = smooth(40, 109, f);
    pose.lower = phase(loaf, t, 2);
    pose.lean = 0.108 * advance2 + 0.049 * (phase(loaf, t, 3) - front2);
    pose.chin = smooth(201, 232, f);
    print[0] = 1 - smooth(175, 194, f);
    print[1] = 1 - smooth(132, 152, f);
    print[2] = 1 - smooth(108, 136, f);
    print[3] = 1 - smooth(158, 183, f);
    if (t < 1) pose.stage = "lying";
  } else if (left > pushSeconds) {
    const u = clamp((felineSleep.upTime - left) * 60 / 128) * 16;
    const i = Math.min(15, Math.floor(u));
    const lower = 1e-3 * (liftHead[i] + (u - i) * (liftHead[i + 1] - liftHead[i]));
    pose.lift = 0.369 * (1 - lower);
    pose.chin = 1 - smooth(0.021, 0.205, u / 16);
  } else {
    const f = 850 + 30 * (pushSeconds - left), t = clamp((f - 850) / 54);
    const hip = phase(floorRise, t, 0), rib = phase(floorRise, t, 1);
    const gaze = phase(floorRise, t, 2), shift = phase(floorRise, t, 3);
    pose.hip = 1 - hip;
    pose.rib = 1 - rib;
    pose.hock = 1 - smooth(879, 900, f);
    pose.gather = smooth(861, 874, f) * (1 - smooth(885, 894, f));
    pose.root = 1 - 0.5 * (hip + rib);
    pose.tail = 1 - smooth(880, 909, f);
    pose.lift = 0.369 + 0.356 * gaze + 0.113 * shift;
    pose.cover = 1 - smooth(891, 910, f);
    pose.lean = (0.108 + 0.183 * (rib - shift)) * (1 - smooth(895, 909, f));
    feet[0] = 1 - smooth(891, 896, f);
    feet[1] = 1 - smooth(901, 908, f);
    feet[2] = 1 - smooth(864, 883, f);
    feet[3] = 1 - smooth(895, 901, f);
    pose.stage = f >= 910 ? "idle" : "rising";
  }
  elbows[0] = elbows[1] = pose.root;
  return pose;
}

// ../../maxliebscher/animajs/src/companion-rest.js
var restingHeights = {
  "domestic-cat": [362, 361, 333],
  "red-fox": [346, 364, 266],
  "wolf": [443, 465, 293],
  "lynx": [383, 380, 354],
  "wildcat": [426, 424, 354],
  "raccoon-dog": [605, 639, 319],
  "golden-jackal": [411, 435, 247],
  "border-collie": [449, 473, 278],
  "shepherd-dog": [459, 481, 300],
  "dachshund": [542, 603, 514],
  "kitten": [419, 422, 450],
  "persian-cat": [627, 634, 436],
  "persian-kitten": [651, 654, 471],
  "norwegian-forest-cat": [479, 502, 369],
  "norwegian-forest-kitten": [500, 521, 450],
  "siamese-cat": [261, 322, 327],
  "siamese-kitten": [294, 365, 415],
  "bernese-mountain-dog": [491, 513, 348],
  "farm-dog": [422, 445, 243],
  "farm-terrier": [472, 504, 257],
  "labrador": [451, 475, 317],
  "puppy": [502, 538, 307],
  "black-cat": [391, 392, 354],
  "white-cat": [387, 388, 354],
  "calico-cat": [384, 384, 354],
  "airedale-terrier": [402, 440, 352],
  "chow-chow": [608, 630, 616],
  "pomeranian": [672, 722, 706]
};
function restGeometry(key, height, limb2) {
  const fit = restingHeights[key];
  if (!fit) return null;
  const [a, b, c, d] = limb2;
  const [pelvis, sternum, head] = fit;
  const h = height;
  const upper = a.distanceTo(b), forearm = b.distanceTo(c), shin = c.distanceTo(d);
  const pad = d.y + h;
  const level2 = sternum * 1e-3;
  const elbow = pad * 1.854;
  const foreHeight = level2 * h + a.y;
  const retreat = Math.sqrt(Math.max(0.011 * upper * upper, upper * upper - (foreHeight - elbow) ** 2));
  const wrist = clamp(0.65 * pad, 0, 0.81 * shin);
  const x = a.x - retreat + forearm * 0.978 + Math.sqrt(shin * shin - wrist * wrist);
  return {
    level: level2,
    hip: h * (pelvis - sternum) * 1e-3,
    chin: h * head * 1e-3,
    reach: Math.max(d.x + 0.054 * h, x),
    angle: -Math.acos(wrist / shin)
  };
}
var sitDown = [
  [0, 0, 0, 0],
  [2, -2, 69, 0],
  [10, -9, 182, 1],
  [24, -15, 289, 2],
  [57, -15, 346, 3],
  [97, -4, 322, 7],
  [156, 7, 307, 14],
  [242, 13, 333, 29],
  [346, 18, 392, 37],
  [443, 11, 472, 35],
  [525, -15, 621, 39],
  [630, -42, 795, 43],
  [812, -49, 923, 51],
  [930, -49, 982, 59],
  [975, -45, 1009, 61],
  [995, -41, 1010, 54],
  [1e3, -38, 998, 53]
];
var standUp = [
  [1e3, 0, 0],
  [996, 20, 14],
  [996, 35, 23],
  [978, 64, 50],
  [933, 140, 64],
  [851, 190, 71],
  [731, 206, 69],
  [573, 222, 54],
  [388, 250, 52],
  [204, 266, 38],
  [72, 254, 22],
  [16, 225, 19],
  [10, 212, 23],
  [0, 257, 33],
  [0, 294, 25],
  [0, 274, 4]
];
var getUp = [
  [0, 0, 0, 0, 0, 0],
  [19, 34, 9, 0, 27, 35],
  [63, 126, 16, 0, 82, 97],
  [145, 305, 54, 0, 167, 179],
  [242, 510, 100, 0, 327, 303],
  [358, 594, 160, 111, 534, 467],
  [498, 650, 273, 269, 676, 511],
  [626, 717, 401, 409, 782, 435],
  [726, 768, 543, 555, 866, 336],
  [806, 809, 668, 683, 903, 491],
  [868, 854, 764, 779, 883, 722],
  [906, 885, 827, 850, 830, 813],
  [939, 935, 879, 906, 800, 922],
  [963, 961, 916, 928, 850, 992],
  [976, 968, 938, 950, 942, 1e3],
  [983, 978, 959, 957, 989, 1e3],
  [1e3, 1e3, 1e3, 1e3, 1e3, 1e3]
];
var dogDown = [
  [0, 0, 0, 0],
  [34, 4, 11, -22],
  [96, 12, 4, -73],
  [155, 41, 6, -133],
  [206, 87, 33, -211],
  [279, 143, 68, -259],
  [382, 198, 110, -270],
  [491, 294, 134, -278],
  [610, 456, 123, -249],
  [701, 576, 109, -210],
  [786, 677, 79, -166],
  [893, 818, 39, -105],
  [966, 945, 10, -46],
  [1e3, 1e3, 0, 0]
];
var dogSit = [
  [0, 0, 0, 0],
  [0, 13, 29, 26],
  [0, 63, 43, 56],
  [0, 183, 46, 57],
  [0, 407, 51, 45],
  [0, 704, 47, 30],
  [40, 880, 48, -5],
  [298, 930, 32, -34],
  [568, 980, 5, -33],
  [1e3, 1e3, 0, 0]
];
var sitToDown = [
  [0, 0, 0, 0],
  [108, 24, -5, -57],
  [239, 48, -7, -101],
  [313, 89, 0, -151],
  [405, 89, 2, -168],
  [582, 48, -15, -132],
  [785, 8, -21, -81],
  [901, -24, -5, -43],
  [948, -56, 5, -15],
  [1e3, -73, 0, 0]
];
var value = (track2, t, j) => 1e-3 * readTrack(track2, t, j);
var phase2 = (track2, t, j) => clamp(value(track2, t, j));
var sitBack = [
  [0, 0, 0, 0],
  [21, -27, 25, -8],
  [47, -44, 29, -16],
  [88, -51, 25, -24],
  [149, -66, 61, -11],
  [197, -55, 43, 10],
  [273, -34, 33, 10],
  [354, -6, 77, 14],
  [468, 14, 117, 22],
  [584, 23, 125, 23],
  [728, 18, 105, 31],
  [862, 16, 59, 24],
  [1e3, 0, 0, 0]
];
var standForward = [
  [1e3, 0, 0, 0],
  [972, 9, -29, 8],
  [891, 24, -53, 19],
  [786, 33, -63, 20],
  [669, 46, -76, 5],
  [542, 51, -71, -3],
  [435, 45, -39, -2],
  [339, 36, -6, 2],
  [224, 29, 6, 5],
  [136, 20, 15, 5],
  [82, 9, 12, 3],
  [44, 0, 13, 4],
  [16, -3, 8, 3],
  [0, 0, 0, 0]
];
function canineSit(pose, age, left) {
  const down = 24 / 23.976, up = 26 / 23.976;
  const scale = clamp((age + left - 0.143) / (down + up), 0.51, 1);
  const rising3 = left < up * scale;
  const t = rising3 ? clamp(1 - left / (up * scale)) : clamp(age / (down * scale));
  const track2 = rising3 ? standForward : sitBack;
  const low = phase2(track2, t, 0);
  const { feet, elbows, print } = pose;
  pose.stage = rising3 ? t < 1 ? "rising" : "idle" : t === 0 ? "idle" : t === 1 ? "sit" : "sitting";
  pose.root = pose.seat = pose.hip = low;
  pose.tail = smooth(0.032, 0.853, low);
  pose.lean = value(track2, t, 1);
  pose.turn = 0.172 * low + 0.513 * value(track2, t, 2);
  pose.shoulder = 0.062 * low + 0.933 * value(track2, t, 3);
  pose.hock = low;
  elbows[0] = elbows[1] = low;
  print.fill(1);
  feet[1] = 0;
  if (rising3) {
    feet[0] = 1 - smooth(0.331, 0.64, t);
    feet[2] = 1 - smooth(0.187, 0.484, t);
    feet[3] = 1 - smooth(0.646, 0.949, t);
  } else {
    feet[0] = smooth(0.164, 0.456, t);
    feet[2] = smooth(0.391, 0.716, t);
    feet[3] = smooth(0.697, 0.995, t);
  }
  return pose;
}
function restPosture(feline, canid) {
  if (!feline && !canid) return null;
  const pose = { feet: [0, 0, 0, 0], elbows: [0, 0], print: [0, 0, 0, 0], paw: [0, 0], arc: [0, 0] };
  const down = feline ? 1.6 : canineSleep.downTime, rise2 = feline ? 1.2 : canineSleep.upTime;
  return (mode, sec, age, left) => {
    if (mode !== "rise" && mode !== "sleep" && mode !== "sit") return null;
    pose.turn = pose.dip = pose.lateral = pose.lean = pose.shoulder = 0;
    pose.chin = 0;
    pose.recline = false;
    pose.paw.fill(0);
    pose.arc.fill(0);
    if (feline && mode === "sleep" && left == null) return stretch(catBed(pose, 6, Infinity), sec);
    if (feline && mode === "sleep" && age + left < 3.82) mode = "sit";
    let viaSeat = false;
    const passClock = mod(sec, 16);
    if (feline && (mode === "rise" && passClock >= 5 || mode === "sleep" && left != null)) {
      if (mode === "rise") {
        age = passClock - 5.085;
        left = 15.914 - passClock;
      }
      const rate2 = clamp((age + left - 0.114) / (felineSleep.downTime + felineSleep.upTime), 0.403, 1);
      age /= rate2;
      left /= rate2;
      if (age >= 1.785) return catBed(pose, age, left);
      mode = "sit";
      left = 10;
    }
    if (mode === "rise") {
      const pass = passClock;
      if (pass >= 12.56) return canineSit(pose, pass - 12.72, 15.863 - pass);
      viaSeat = pass >= 6.28;
      const clock = viaSeat ? pass - 6.28 : pass;
      age = clock - 0.615;
      left = 3.38 + rise2 - clock;
    } else {
      if (left == null || mode !== "sit" && !(mode === "sleep" && canid)) return null;
      if (age + left < 1.38) {
        age = 0;
        left = 2;
      }
      if (mode === "sit" && canid) return canineSit(pose, age, left);
    }
    const scale = clamp((age + left - 0.114) / (down + rise2), 0.41, 1);
    const up = left <= rise2 * scale;
    const t = up ? clamp(1 - left / (rise2 * scale)) : clamp(age / (down * scale));
    const { feet, elbows, print } = pose;
    print.fill(feline ? 1 : 0);
    pose.seat = 0;
    let amount;
    pose.stage = up ? t < 1 ? "rising" : "idle" : t <= 0 ? "idle" : t >= 1 ? feline ? "sit" : "sleep" : "settling";
    if (feline) {
      if (up) {
        amount = phase2(standUp, t, 0);
        feet[0] = 1 - smooth(0.552, 0.849, t);
        feet[1] = 1 - smooth(0.289, 0.558, t);
        feet[2] = 1 - smooth(0.86, 1, t);
        feet[3] = 1 - smooth(0.674, 0.859, t);
        pose.dip = Math.max(0, value(standUp, t, 1) - 0.186 * (1 - amount)) * (1 - smooth(0.784, 1, t));
        pose.shoulder = value(standUp, t, 2) * smooth(0, 0.15, t) * (1 - smooth(0.69, 1, t));
        pose.lean = pose.dip * 0.604;
        pose.tail = 1 - smooth(0.38, 0.982, t);
      } else {
        amount = phase2(sitDown, t, 0);
        feet[0] = smooth(2e-3, 0.186, t);
        feet[1] = smooth(0.147, 0.308, t);
        feet[2] = smooth(0.547, 0.799, t);
        feet[3] = smooth(0.301, 0.48, t);
        pose.lateral = 1.32 * (value(sitDown, t, 1) + 0.038 * amount);
        pose.turn = 0.046 * amount - 0.876 * value(sitDown, t, 3);
        pose.tail = clamp(0.467 * amount + 0.533 * value(sitDown, t, 2) / 0.998);
      }
      pose.hip = pose.hock = elbows[0] = elbows[1] = amount;
    } else if (up) {
      amount = 1 - phase2(getUp, t, 0);
      pose.chin = amount * (1 - smooth(0.011, 0.709, t));
      pose.hip = 1 - phase2(getUp, t, 1);
      pose.hock = 1 - 0.5 * (phase2(getUp, t, 2) + phase2(getUp, t, 3));
      elbows[0] = 1 - phase2(getUp, t, 4);
      elbows[1] = 1 - phase2(getUp, t, 5);
      pose.lean = 0.198 * (amount - pose.hock) + 0.132 * (amount - pose.hip);
      pose.tail = 1 - smooth(0.369, 0.948, t);
      feet[0] = 1 - smooth(0.707, 0.85, t);
      feet[1] = 1 - smooth(0.846, 1, t);
      feet[2] = 1 - smooth(0.863, 1, t);
      feet[3] = 1 - smooth(0.674, 0.832, t);
    } else if (viaSeat) {
      const f = 30 * t * down, u = clamp(f / 18), v7 = clamp((f - 22) / 18);
      const sit = phase2(dogSit, u, 1), lay = phase2(sitToDown, v7, 0);
      amount = sit;
      pose.seat = sit * (1 - lay);
      pose.chin = smooth(0.671, 1, t);
      pose.hip = sit - 0.596 * (value(sitToDown, v7, 1) + 0.073 * lay);
      pose.hock = sit;
      pose.tail = smooth(2, 19, f);
      pose.lean = value(dogSit, u, 2) + value(sitToDown, v7, 2);
      pose.turn = value(dogSit, u, 3) + value(sitToDown, v7, 3);
      pose.shoulder = -0.075 * (sit - phase2(dogSit, u, 0));
      elbows[0] = elbows[1] = sit;
      feet[0] = smooth(14, 19, f);
      feet[1] = smooth(10, 15, f);
      feet[2] = smooth(3, 10, f);
      feet[3] = smooth(7, 13, f);
      print[0] = 1 - smooth(22, 27, f);
      print[1] = 1 - smooth(29, 36, f);
      print[2] = 1 - smooth(24, 31, f);
      print[3] = 1 - smooth(32, 40, f);
      if (t > 0 && f < 22) pose.stage = f < 18 ? "sitting" : "sit";
    } else {
      const f = (t * down - 0.146) * 30 + 20, u = clamp((f - 20) / 26);
      const rib = phase2(dogDown, u, 0), hip = phase2(dogDown, u, 1);
      amount = 0.454 * rib + 0.546 * hip;
      pose.hip = hip;
      pose.hock = 0.391 * hip + 0.609 * smooth(28, 45, f);
      elbows[0] = 0.714 * rib + 0.286 * smooth(24, 39, f);
      elbows[1] = 0.714 * rib + 0.286 * smooth(31, 43, f);
      pose.tail = smooth(24, 46, f);
      pose.lean = 0.727 * value(dogDown, u, 2);
      pose.turn = value(dogDown, u, 3);
      pose.chin = smooth(0.455, 0.936, t);
      pose.shoulder = 0.119 * (rib - hip);
      feet[0] = smooth(21, 27, f);
      feet[1] = smooth(30, 39, f);
      feet[2] = smooth(26, 32, f);
      feet[3] = smooth(33, 39, f);
    }
    pose.root = amount;
    return pose;
  };
}

// ../../maxliebscher/animajs/src/bear-strides.js
import { Vector3 as Vector319 } from "three";
var { sin: sin5, cos: cos5, max: max4, sqrt: sqrt3, tanh: tanh2, PI } = Math;
var walk5 = [
  [-36, 216, 464, -174, -267, 688],
  [-133, 194, 403, -184, -232, 733],
  [-242, 175, 373, -190, -211, 757],
  [-323, 159, 342, -199, -215, 747],
  [-381, 156, 291, -202, -243, 710],
  [-434, 163, 229, -201, -276, 668],
  [-492, 174, 162, -195, -312, 634],
  [-548, 185, 97, -192, -346, 604],
  [-594, 200, 36, -192, -370, 574],
  [-629, 218, -24, -194, -394, 543],
  [-661, 232, -87, -197, -426, 511],
  [-691, 244, -150, -194, -459, 480],
  [-719, 251, -214, -190, -497, 456],
  [-746, 255, -281, -181, -546, 435],
  [-771, 253, -350, -176, -613, 408],
  [-791, 251, -421, -168, -707, 375],
  [-812, 251, -488, -159, -853, 347],
  [-834, 257, -522, -142, -1084, 351],
  [-859, 268, -501, -114, -1445, 412],
  [-879, 282, -418, -79, -1868, 515],
  [-889, 293, -312, -53, -2185, 613]
];
var quick = [
  [-54, 117, 442, -193, -260, 489],
  [-132, 105, 399, -194, -246, 496],
  [-227, 98, 358, -196, -241, 497],
  [-326, 96, 319, -195, -244, 492],
  [-416, 97, 280, -195, -251, 480],
  [-500, 103, 234, -190, -267, 471],
  [-573, 114, 182, -184, -288, 463],
  [-635, 129, 123, -176, -318, 454],
  [-682, 144, 65, -168, -347, 445],
  [-720, 159, 2, -160, -386, 428],
  [-747, 170, -65, -154, -433, 403],
  [-766, 177, -136, -152, -487, 370],
  [-779, 182, -212, -149, -560, 335],
  [-787, 183, -284, -147, -651, 307],
  [-794, 183, -350, -140, -777, 293],
  [-801, 180, -394, -128, -941, 302],
  [-810, 176, -415, -111, -1171, 337],
  [-822, 173, -405, -88, -1452, 396],
  [-836, 170, -366, -65, -1756, 473],
  [-848, 169, -309, -40, -2023, 552],
  [-858, 169, -247, -22, -2213, 620]
];
var canter = [
  [-97, 139, 432, -166, -284, 333],
  [-184, 133, 396, -167, -276, 332],
  [-288, 130, 358, -169, -271, 332],
  [-395, 131, 319, -169, -267, 332],
  [-497, 134, 278, -168, -269, 332],
  [-584, 138, 235, -167, -276, 333],
  [-651, 141, 190, -167, -284, 330],
  [-701, 143, 136, -165, -305, 323],
  [-738, 143, 74, -163, -337, 311],
  [-761, 141, 10, -160, -375, 293],
  [-776, 138, -62, -156, -433, 274],
  [-787, 133, -132, -153, -508, 260],
  [-796, 132, -201, -146, -607, 253],
  [-804, 133, -260, -141, -742, 257],
  [-812, 137, -305, -131, -915, 272],
  [-822, 144, -331, -122, -1134, 304],
  [-834, 154, -343, -110, -1403, 347],
  [-846, 165, -337, -97, -1682, 401],
  [-858, 176, -318, -83, -1943, 457],
  [-868, 185, -290, -68, -2145, 513],
  [-875, 192, -260, -61, -2290, 560]
];
var front = [
  [0, 0],
  [31, 23],
  [66, 63],
  [122, 112],
  [243, 132],
  [398, 126],
  [564, 99],
  [735, 86],
  [876, 65],
  [959, 30],
  [1e3, 0]
];
var rear = [
  [0, 0],
  [32, 30],
  [109, 59],
  [223, 80],
  [346, 74],
  [507, 48],
  [624, 33],
  [743, 20],
  [863, 12],
  [958, 10],
  [1e3, 0]
];
var back2 = [
  [-52, 14, -6],
  [-51, 36, 12],
  [-41, 41, 2],
  [-13, 15, 2],
  [23, -13, 7],
  [30, -33, 14],
  [29, -54, 25],
  [24, -54, 37],
  [18, -30, 55],
  [7, 4, 47],
  [-1, 21, 5],
  [8, 32, -35],
  [16, 25, -48],
  [17, 12, -41],
  [7, -14, -44],
  [-22, -4, -32]
];
function bearSwing(fore, free, lane) {
  return 1e-3 * readTrack(fore ? front : rear, free, lane);
}
function bearLift(gait2, t, lane) {
  const guide = 1e-3 * readTrack(back2, t, lane, true);
  if (gait2 === "walk") return 0.696 * guide;
  if (gait2 === "trot") return 0.883 * guide;
  return 0.335 * guide - 0.048 + 0.055 * cos5(2 * PI * (t - (lane === 1 ? 0.537 : 0.831)));
}
var bearStride = {
  walk: { period: 1.27, fore: walk5, duty: [0.646, 0.646, 0.63, 0.63], land: [0, 0.5, 0.825, 0.325], gain: 1 },
  trot: { period: 0.725, fore: quick, duty: [0.455, 0.455, 0.455, 0.455], land: [0, 0.5, 0.802, 0.302], gain: 1.32 },
  run: { period: 0.584, fore: canter, duty: [0.397, 0.397, 0.397, 0.397], land: [0, 0.333, 0.668, 0], gain: 1.54 }
};
function bearRoll(table, u, free) {
  const pitch = 1e-3 * readTrack(table, u, 4);
  const tilt = max4(0, -pitch - 0.318);
  return -1.71 * tanh2(tilt / 1.574) * smooth(0.418, 0.658, u) * (1 - smooth(0.036, 0.797, free));
}
function makeBearFore(height) {
  const axis = new Vector319(), pole = axis.clone(), guide = axis.clone(), upper = axis.clone(), lower = axis.clone();
  const H = height;
  function vector(v7, table, p, channel2, side2) {
    const x = 1e-3 * readTrack(table, p, channel2), z = 1e-3 * readTrack(table, p, channel2 + 1) * side2;
    v7.set(x, -sqrt3(max4(1e-3, 1 - x * x - z * z)), z).normalize();
  }
  function meet(a, d, b, l, r, side2, front2) {
    axis.subVectors(d, a);
    const span = max4(axis.length(), 1e-5);
    axis.divideScalar(span);
    const along = (l * l - r * r + span * span) / (2 * span);
    const reach2 = sqrt3(max4(0, l * l - along * along));
    if (front2) {
      pole.set(axis.y, -axis.x, side2 * 0.274).projectOnPlane(axis).normalize();
      guide.copy(upper).projectOnPlane(axis);
      guide.multiplyScalar(1 / sqrt3(guide.lengthSq() + 0.064));
      pole.lerp(guide, 0.62 * max4(0, pole.dot(guide))).normalize();
    } else pole.set(-axis.y, axis.x, side2 * 0.052).projectOnPlane(axis).normalize();
    b.copy(a).addScaledVector(axis, along).addScaledVector(pole, reach2);
  }
  return (gait2, left, p, free, weight, row, A, B, C, D) => {
    const table = gait2.fore;
    const side2 = left ? -1 : 1;
    const u = free > 0 ? 1 - smooth(0.086, 0.862, free) : p;
    const w = weight * (free > 0 ? 1 - 0.83 * sin5(free * PI) ** 2 : 1);
    vector(upper, table, u, 0, side2);
    vector(lower, table, u, 2, side2);
    const a = row[0].distanceTo(row[1]), b = row[1].distanceTo(row[2]), c = row[2].distanceTo(row[3]);
    let r = (b + c) * (0.988 - 0.162 * sin5(free * PI) ** 2);
    guide.copy(D).addScaledVector(lower, -r).addScaledVector(upper, -a).sub(A);
    A.x += w * H * 0.153 * tanh2(guide.x / (0.153 * H));
    A.y += w * H * 0.133 * tanh2(guide.y / (0.133 * H));
    A.z += w * H * 0.079 * tanh2(guide.z / (0.079 * H));
    const hand2 = guide.copy(A).addScaledVector(upper, a).distanceTo(D) / (b + c);
    r += w * ((b + c) * (0.8 + 0.195 * tanh2((hand2 - 0.8) / 0.191)) - r);
    const range = a + r, span = A.distanceTo(D);
    if (span > 0.918 * range) {
      const fit = range * (0.918 + 0.07 * (1 - Math.exp((0.918 - span / range) / 0.07)));
      A.lerp(D, 1 - fit / span);
    }
    meet(A, D, B, a, r, side2, true);
    meet(B, D, C, b, c, side2, false);
  };
}

// ../../maxliebscher/animajs/src/wild-predator-tracks.js
var RAD2 = Math.PI / 180;
var lynxWalk = Object.freeze({ period: 1.05 });
var forage = Object.freeze({
  "red-fox": Object.freeze({
    duration: 8.5,
    gain: 0.12,
    sourceStart: 50,
    sourceStep: 0.5,
    headDown: [59.6, 61.3, 58.8, 60.5, 60.8, 58.9, 56, 53.9, 56.1, 56.9, 49.5, 41.2, 40.4, 47.3, 47.3, 43.6, 42.7, 47.9],
    level: [3, 1, 7, 6, 5, 6, 6, 8, 8, 10, 12, 13, 12, 11, 14, 19, 37, 20],
    turn: [-2, -5, -3, 0, 0, -1, -6, -11, -11, -11, -11, -12, -12, -10, -12, -12, -13, -17],
    shoulder: [86, 80, 67, 59, 60, 57, 54, 55, 53, 49, 54, 59, 60, 55, 55, 57, 46, 45]
  }),
  "brown-bear": Object.freeze({
    duration: 3,
    gain: 0.12,
    sourceStart: 6.4,
    sourceStep: 0.2,
    headDown: [68, 67.6, 64.2, 68.3, 66.4, 62.9, 67, 68.6, 66, 59.4, 49.9, 52.4, 52.8, 54.2, 55.8, 54],
    level: [23, 20, 23, 21, 23, 29, 19, 19, 25, 29, 34, 33, 33, 31, 30, 40],
    turn: [-10, -10, -3, -7, -8, -10, -4, -8, -9, -6, 4, -1, 0, 1, -2, -3],
    shoulder: [-6, -6, -7, -6, -4, -4, -5, -4, -4, -4, -2, -3, -3, -4, -4, -6]
  }),
  raccoon: Object.freeze({
    duration: 15,
    gain: 0.14,
    sourceStart: 0,
    sourceStep: 1,
    headDown: [28.6, 27.8, 53.1, 76.6, 65.4, 63.8, 67, 70.5, 50.6, 27.4, 21.3, 24.4, 23.2, 11.7, 11.1, 23.2],
    level: [32, 35, 18, 0, 0, 0, 0, 0, 0, 34, 48, 80, 80, 80, 80, 80],
    turn: [-18, -17, -5, -6, -12, -9, -11, -12, -14, -16, -16, -12, -15, -23, -22, -14],
    shoulder: [47, 50, 52, 54, 71, 72, 71, 67, 76, 65, 60, 42, 34, 42, 35, 31]
  })
});
var smooth2 = (u) => u * u * (3 - 2 * u);
function interpolate2(values, u) {
  const at2 = Math.min(values.length - 1, Math.max(0, u * (values.length - 1)));
  const i = Math.floor(at2), j = Math.min(values.length - 1, i + 1), f = smooth2(at2 - i);
  return values[i] + (values[j] - values[i]) * f;
}
function sampleWildPredatorTrack(key, action, seconds = 0, out = {}) {
  if (!Number.isFinite(seconds)) throw new TypeError("Expected finite wild-predator track time");
  if (key === "lynx" && action === "walk") return lynxWalk;
  if (action !== "forage") return null;
  const track2 = forage[key];
  if (!track2) return null;
  const u = Math.min(1, Math.max(0, seconds / track2.duration));
  out.duration = track2.duration;
  out.sourceStart = track2.sourceStart;
  out.headDip = interpolate2(track2.headDown, u) * track2.gain * RAD2;
  out.level = interpolate2(track2.level, u) * 0.01;
  out.turn = interpolate2(track2.turn, u) * 0.01;
  out.shoulder = interpolate2(track2.shoulder, u) * 0.01;
  return out;
}
var wildPredatorTrackInfo = Object.freeze({
  lynxWalkPeriod: lynxWalk.period,
  foraging: Object.freeze({
    "red-fox": Object.freeze({
      duration: forage["red-fox"].duration,
      sourceStart: forage["red-fox"].sourceStart,
      sourceStep: forage["red-fox"].sourceStep,
      gain: forage["red-fox"].gain
    }),
    "brown-bear": Object.freeze({
      duration: forage["brown-bear"].duration,
      sourceStart: forage["brown-bear"].sourceStart,
      sourceStep: forage["brown-bear"].sourceStep,
      gain: forage["brown-bear"].gain
    }),
    raccoon: Object.freeze({
      duration: forage.raccoon.duration,
      sourceStart: forage.raccoon.sourceStart,
      sourceStep: forage.raccoon.sourceStep,
      gain: forage.raccoon.gain
    })
  })
});

// ../../maxliebscher/animajs/src/companion-tracks.js
var catApproach = [
  [0, 0.215],
  [0.14, 0.36],
  [0.36, 0.55],
  [0.62, 0.72],
  [0.92, 0.78],
  [1.3, 0.76]
];
var collieCreep = [
  [0, 0.78],
  [0.45, 0.8],
  [1.05, 0.84],
  [1.7, 0.86],
  [2.5, 0.83],
  [3.3, 0.81]
];
var foxHeadTilt = [
  [0, 1.245],
  [0.5, 1.211],
  [1, 0.71],
  [1.5, 0.157],
  [2, -0.211],
  [2.5, -0.441],
  [3, -0.613],
  [3.5, -0.633]
];
var barkCycle = [
  [0, 0],
  [12, -83],
  [28, -55],
  [56, -14],
  [52, -45],
  [48, 32],
  [68, 301],
  [100, 567],
  [47, 298],
  [0, 146],
  [0, 68],
  [7, 14],
  [8, 0],
  [11, 39],
  [27, 29],
  [13, -79],
  [33, -92],
  [30, -134],
  [33, -124],
  [32, -87],
  [34, -12],
  [80, 331],
  [81, 540],
  [61, 521],
  [0, 216],
  [4, 161],
  [0, 75],
  [0, 0],
  [0, 0]
];
var puppySniff = [
  [207, 339],
  [152, 382],
  [207, 324],
  [233, 235],
  [257, 267],
  [281, 255],
  [351, 238],
  [293, 228],
  [298, 260],
  [214, 246]
];
var groundScent = [
  [339, 39, 417],
  [322, 16, 423],
  [313, 10, 442],
  [292, 19, 408],
  [321, 11, 311],
  [384, -16, 277],
  [423, -31, 283],
  [447, -46, 278],
  [464, -46, 245],
  [466, -29, 195],
  [480, 6, 150],
  [494, 30, 113],
  [499, 55, 87],
  [502, 23, 66],
  [463, -2, 52],
  [391, 114, 57],
  [352, 113, 88],
  [410, 87, 143],
  [477, 86, 209],
  [437, 132, 257],
  [370, 140, 273],
  [384, 75, 264],
  [379, 115, 259],
  [348, 60, 270],
  [332, 9, 313]
];
var tailWag = [
  [-414],
  [-407],
  [-293],
  [-163],
  [-94],
  [63],
  [291],
  [418],
  [606],
  [579],
  [357],
  [-115],
  [-141],
  [-166],
  [-224],
  [-298]
];
var catStalk = [
  [4, 232],
  [21, 368],
  [40, 463],
  [41, 516],
  [29, 596],
  [23, 658],
  [65, 585],
  [125, 405],
  [122, 335],
  [92, 388],
  [80, 427],
  [79, 419],
  [83, 388],
  [98, 345],
  [111, 256],
  [99, 181],
  [98, 183],
  [133, 231],
  [141, 291],
  [107, 327],
  [76, 326],
  [57, 297],
  [54, 223],
  [79, 115],
  [109, 53]
];
var pounceTrack = [
  [72, 175, 345, 153, -111, 621, -22],
  [79, 175, 350, 158, -130, 644, 22],
  [71, 169, 350, 186, -96, 678, 111],
  [71, 164, 350, 198, -115, 712, 185],
  [73, 158, 362, 203, -161, 734, 219],
  [68, 175, 373, 198, -197, 763, 240],
  [50, 299, 384, 158, -115, 825, 241],
  [39, 362, 407, 136, -101, 864, 195],
  [31, 362, 435, 136, -171, 870, 161],
  [57, 407, 446, 124, -207, 910, 320],
  [105, 486, 446, 107, -231, 1e3, 559],
  [94, 480, 475, 96, -268, 1e3, 556],
  [10, 441, 480, 68, -212, 927, 391],
  [-51, 407, 508, 56, -209, 881, 227],
  [-97, 367, 554, 62, -260, 825, 115],
  [-148, 333, 576, 79, -293, 791, -14],
  [-220, 305, 588, 192, -299, 780, -195],
  [-282, 277, 582, 266, -294, 763, -326],
  [-330, 226, 571, 322, -251, 706, -354],
  [-375, 153, 548, 407, -176, 599, -341],
  [-406, 85, 537, 418, -156, 571, -344]
];
function fitted(samples, seconds) {
  if (seconds <= samples[0][0]) return samples[0][1];
  const last = samples.length - 1;
  if (seconds >= samples[last][0]) return samples[last][1];
  let i = 0;
  while (i < last - 1 && seconds > samples[i + 1][0]) i++;
  const [a, x] = samples[i], [b, y] = samples[i + 1];
  const u = (seconds - a) / (b - a), s = u * u * (3 - 2 * u);
  return x + (y - x) * s;
}
function companionLookDown(key, gait2, seconds) {
  const t = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  if (gait2 === "stalk" && (key === "lynx" || key === "wildcat" || key.endsWith("-cat") || key.endsWith("kitten")))
    return fitted(catApproach, t);
  if (gait2 === "herd" && key === "border-collie") return fitted(collieCreep, t);
  return 0;
}
function foxHeadDip(key, gait2, seconds) {
  if (key !== "red-fox" || gait2 !== "stalk") return 0;
  const t = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return fitted(foxHeadTilt, t);
}
var groomCycle = [
  [77, 13, 16, 0, 4, 25],
  [73, 13, 59, 0, 23, 30],
  [39, 26, 84, 3, 67, 38],
  [-12, 60, 76, 17, 76, 58],
  [-41, 86, 22, 49, 45, 77],
  [-35, 80, -22, 59, 13, 71],
  [-1, 46, -36, 36, 2, 31],
  [48, 20, -16, 11, 0, -15],
  [71, 9, 3, 2, 6, -36],
  [72, 18, 39, 0, 28, -23],
  [46, 31, 81, 0, 69, -12],
  [5, 52, 107, 2, 79, -2],
  [-21, 78, 93, 12, 52, 15],
  [-25, 85, 35, 32, 20, 28],
  [-9, 65, -6, 31, 5, 24],
  [19, 31, -16, 15, 0, -1],
  [44, 3, -5, 4, 0, -29],
  [52, -15, 5, 0, 4, -39],
  [41, -25, 20, 0, 18, -33],
  [13, -16, 32, 2, 46, -14],
  [-26, 19, 29, 15, 72, 9],
  [-63, 62, -10, 50, 57, 39],
  [-85, 87, -64, 83, 19, 50],
  [-80, 86, -87, 83, 3, 22],
  [-38, 45, -58, 51, 0, -28],
  [7, 7, -25, 16, 1, -58],
  [12, -19, -11, 3, 9, -52],
  [-9, -23, 9, 1, 35, -41],
  [-40, 1, 22, 4, 68, -37],
  [-70, 28, 21, 16, 69, -22],
  [-80, 38, -8, 34, 28, 6],
  [-70, 33, -45, 48, 6, 24],
  [-42, 14, -67, 42, 0, 14],
  [-12, -5, -59, 23, 0, -22],
  [14, -13, -48, 10, 0, -40],
  [31, -21, -49, 4, 0, -43],
  [35, -36, -62, 2, 0, -42],
  [28, -66, -72, 1, 0, -37],
  [20, -96, -76, 0, 1, -17],
  [7, -101, -75, 0, 8, 2],
  [-7, -81, -66, 0, 31, 17],
  [-21, -54, -42, 2, 68, 33],
  [-39, -26, -28, 7, 85, 48],
  [-58, -3, -21, 16, 70, 58],
  [-64, 15, -43, 36, 24, 73],
  [-51, 15, -78, 50, 5, 82],
  [-26, 11, -89, 45, 0, 80],
  [6, -2, -75, 23, 0, 64],
  [34, -9, -49, 7, 0, 39],
  [56, -3, -27, 1, 0, 30]
];
var colliePressure = [
  [-30, 117, 563],
  [-72, 96, 576],
  [-75, 181, 681],
  [-38, 200, 692],
  [-10, 280, 680],
  [54, 250, 681],
  [72, 146, 587],
  [137, 155, 563],
  [138, 158, 574],
  [167, 424, 698],
  [377, 422, 680],
  [420, 314, 631],
  [276, 262, 666],
  [194, 195, 689],
  [216, 182, 579],
  [237, 99, 526]
];
var pantBreath = [
  [-2, -1, 8],
  [-8, -1, 4],
  [-12, 0, 2],
  [-13, 2, 0],
  [-10, 2, -1],
  [-6, 2, -2],
  [1, 1, -2],
  [7, 1, -4],
  [13, 0, -4],
  [14, -1, -4],
  [10, -1, 1],
  [4, -2, 4]
];

// ../../maxliebscher/animajs/src/carnivores.js
var carnivoreActions = Object.freeze(["walk", "stalk", "trot", "run", "jump", "sit", "groom", "sleep", "idle"]);
var rising = Object.freeze([...carnivoreActions, "rise"]);
var hunting = Object.freeze([...rising, "pounce"]);
var panting = Object.freeze([...rising, "pant"]);
var rearing = Object.freeze(["walk", "trot", "run", "sit", "rear", "sleep", "idle"]);
function carnivoreGaits(key) {
  if (key === "brown-bear") return rearing;
  if (farmDogs.has(key)) return Object.freeze([...panting, "bark", ...key === "border-collie" ? ["herd"] : []]);
  if (key === "red-fox" || felineKey(key)) return hunting;
  return key === "wolf" ? panting : canidKey(key) ? rising : carnivoreActions;
}
var gaits = {
  walk: [0.706, 0.53, 0.638, 0.61, 0.233],
  stalk: [1.18, 0.212, 0.719, 0.687, 0.232],
  trot: [0.496, 1.02, 0.443, 0.418, 0.493],
  run: [0.393, 2.07, 0.241, 0.224, 0],
  herd: [1.6, 0.096, 0.614, 0.649, 0.163]
};
var walkCycleSeconds = Object.freeze({ wolf: 1.32 });
var { sin: sin6, cos: cos6, sqrt: sqrt4, min: min2, max: max5 } = Math;
var v = (p) => new Vector320().fromArray(p);
var interpolate3 = (a, b, u) => a + (b - a) * u;
var bell = (a, b, t) => sin6(Math.PI * clamp((t - a) / (b - a))) ** 2;
var takeoff = 0.96;
var cycle = 3.64;
function traverse(t, flight2, brake2 = 0.163, lead2 = 0.137) {
  const d = t - takeoff;
  const whole = flight2 + (lead2 + brake2) / 2;
  if (d < 0) return max5(0, d + lead2) ** 2 / (2 * lead2 * whole);
  if (d <= flight2) return (lead2 * 0.5 + d) / whole;
  return 1 - max5(0, brake2 + flight2 - d) ** 2 / (2 * brake2 * whole);
}
function hindTilt(A, D, femur2, tibia, metatarsus2, phase3) {
  const knee = readTrack(catAngles, phase3, 1, true) * angleUnit;
  const heel2 = readTrack(catAngles, phase3, 2, true) * angleUnit;
  return pairedTilt(A, D, femur2, tibia, metatarsus2, knee - heel2, 1);
}
function pairedTilt(A, D, femur2, tibia, metatarsus2, offset2, side2) {
  const x = femur2 + metatarsus2 * cos6(offset2), y = metatarsus2 * sin6(offset2);
  const link = sqrt4(x * x + y * y), span = max5(1e-5, A.distanceTo(D));
  const ratio = (link * link + span * span - tibia * tibia) / (2 * link * span);
  const direction = Math.atan2(D.x - A.x, A.y - D.y);
  const angle = direction + side2 * Math.acos(clamp(ratio, -0.973, 0.989)) - Math.atan2(y, x);
  return -angle - offset2;
}
function trackedTilt(a, b, c, shin, A, D, fore, distal, proximal, feline) {
  const finger = fore && !feline ? 0.693 * distal - 0.205 : distal;
  const offset2 = finger - proximal;
  const tip = pairedTilt(A, D, a.distanceTo(b), b.distanceTo(c), shin, offset2, fore ? -1 : 1);
  return -finger + clamp(tip + finger, -0.636, 0.636) * 0.51;
}
var angleUnit = Math.PI / 1800;
function makeCarnivore({ model, ground: ground2 = makeSurface(), path: path2, activity = "walk", phase: phase3 = 0 } = {}) {
  const { key } = model;
  const fox = key === "red-fox", bear = key === "brown-bear", short = key === "dachshund";
  const berner = key === "bernese-mountain-dog", farmDog = key === "farm-dog", terrier = key === "farm-terrier", lab = key === "labrador", puppy = key === "puppy";
  const airedale = key === "airedale-terrier", chow = key === "chow-chow", pom = key === "pomeranian", spitz = chow || pom;
  const bandit = key === "raccoon" || key === "raccoon-dog";
  const thickNeck = key === "brown-bear" || key === "raccoon";
  const dog = farmDogs.has(key), drop = berner || farmDog || lab || puppy || terrier || airedale;
  const kitten = key.endsWith("kitten"), persian = key.startsWith("persian-");
  const siam = key.startsWith("siamese-"), forest = key.startsWith("norwegian-");
  const feline = felineKey(key);
  const canine = !feline && !bear && !bandit;
  const canid = canidKey(key);
  const allowed = carnivoreGaits(key);
  const posture = restPosture(feline, canid);
  const anchors = model.anchors, scale = anchors.scale;
  const hips = v(anchors.hips), chest = v(anchors.chest), neck = v(anchors.neck), head = v(anchors.head);
  const ears = anchors.ears.map(v), eyes = anchors.eyes.map(v), jaw2 = v(anchors.jaw);
  const neckReach = head.distanceTo(chest), tongue = anchors.tongue ? v(anchors.tongue) : null;
  const legs = anchors.legs.map((l) => l.map(v));
  const half = hips.clone().lerp(chest, 0.5);
  const restSpan = (chest.x - hips.x) * 0.5;
  const tempo = anchors.tempo ?? (fox ? 1.07 : 1);
  const stride2 = short ? 0.563 : terrier ? 0.827 : puppy ? 0.728 : berner ? 0.96 : lab ? 1.02 : farmDog ? 1.04 : airedale ? 0.96 : chow ? 0.83 : pom ? 0.76 : bear ? 0.896 : bandit ? 0.784 : fox ? 1.043 : canine ? 1.106 : walk[key] / (scale * gaits.walk[0] * gaits.walk[1]);
  const leg = -model.foot / (0.215 * scale);
  const H = -model.foot;
  const bearFore = bear ? makeBearFore(H) : null;
  const trackPower = short ? 0.547 : puppy ? 0.78 : terrier ? 0.88 : berner ? 0.91 : lab ? 0.96 : airedale ? 0.98 : chow ? 0.74 : pom ? 0.8 : bear ? 0.56 : bandit ? 0.757 : persian ? 0.822 : kitten ? 0.915 : 1;
  const retrieverClock = 0.33 + 0.67 * sqrt4(H / 0.503);
  const bed = restGeometry(key, H, legs[0]);
  const cushion = persian ? kitten ? -4e-3 : -0.073 : key === "lynx" ? 0.031 : key === "wildcat" ? 0.019 : forest ? -4e-3 : kitten ? 2e-3 : -2e-3;
  const sitPitch = clamp(leg, 0.621, 1) * (short ? 0.511 : bear ? 0.496 : bandit ? 0.521 : 0.661);
  const seatFore = half.x + cos6(sitPitch) * restSpan - 0.02 * scale + 0.211 * H;
  const seatHind = half.x - cos6(sitPitch) * restSpan + 8e-3 * scale + (short ? 0.443 : bear ? 0.434 : 0.457) * H;
  const toeLength = legs.map(([, , , d, e]) => e.x - d.x + (d.y + H) * (bear ? 2.301 : bandit ? 2.492 : feline ? 1.74 : 2.245));
  const poseScale = scale * (short ? 0.456 : bear ? 0.523 : bandit ? 0.721 : persian ? 0.771 : 1);
  const rollScale = short ? 0.46 : bandit ? 0.69 : bear ? 0.418 : persian ? 0.802 : 1;
  const nose = anchors.nose ? v(anchors.nose) : new Vector320(fox ? 0.259 : 0.241, fox ? 3e-3 : 0.014, 0).multiplyScalar(scale);
  const tail = v(anchors.tail), link = anchors.tailLength / 8;
  const skin = Array.from({ length: anchors.skin }, () => new Matrix415());
  const { delta, segment, elbow, extend } = solver(skin);
  const paws = legs.map(([, , , d], i) => ({
    position: new Vector320(),
    toe: new Vector320(),
    up: new Vector320(),
    planted: false,
    bindSole: new Vector320(d.x, model.foot, d.z),
    bindToe: new Vector320(d.x + toeLength[i], model.foot, d.z)
  }));
  const wildTrack = {}, diveTrack = fox ? {} : null;
  const pose = Object.assign(makeFrame(), { phase: phase3, skin, transforms: { body: new Matrix415() }, paws, flight: 0, rise: 0 });
  const hip = new Vector320(), rib = new Vector320(), skull = new Vector320(), scruff = new Vector320(), mid = new Vector320();
  const temp = new Vector320(), temp2 = new Vector320(), target = new Vector320(), size = new Vector320(), hinge = new Vector320(), tip = new Vector320();
  const A = new Vector320(), B = new Vector320(), C = new Vector320(), D = new Vector320();
  const armA = new Vector320(), armB = new Vector320(), armC = new Vector320(), armD = new Vector320();
  const front2 = new Vector320(), across = new Vector320(), up = new Vector320(), world = new Vector320(), axis = new Vector320();
  const soleFrame = makeFrame(), toeHeading = new Vector320(), nextHeading = new Vector320();
  const contactNormal = new Vector320(), foreAxis = new Vector320(), sideAxis = new Vector320(), heel2 = new Vector320();
  const here = new Vector28(), next = new Vector28(), then = new Vector28(), prev = new Vector28();
  const defaultTravel = canid ? 0.3 * sqrt4(H / 0.54) : sqrt4((key === "lynx" ? 0.346 : bandit ? 0.153 : persian ? 0.153 : forest ? 0.24 : siam ? 0.261 : 0.218) * scale * 8 / 9.81);
  const gapTravel = sqrt4(8 * 0.234 * H / 9.81);
  const attentionRate = kitten ? 1.26 : persian ? 0.89 : forest ? 0.94 : siam ? 1.09 : 1;
  let travel3 = defaultTravel;
  const distance = canid ? 3.541 * H : (key === "lynx" ? 1.418 : 1.04) * stride2 * scale * (ground2.center && model.span < 1 ? 0.68 : 1);
  let mode, gait2, time, heading, period, speed, radius, shortLeap, spanning, mousing;
  function route3(t, out) {
    if (path2) {
      path2(t, out);
      return out;
    }
    if (mode === "jump") {
      const n2 = Math.floor(t / cycle), at2 = mod(t, cycle);
      const f = mousing ? traverse(at2, travel3, 0.062, 0.141) : spanning ? traverse(at2, travel3, 0.657 * travel3, 0.51 * travel3) : canid ? traverse(at2, travel3, 0.182 * travel3, 0.184 * travel3) : traverse(at2, travel3, shortLeap ? 0.091 : 0.119);
      const yaw = n2 * Math.PI / 2;
      return out.set((f - 0.5) * cos6(yaw) + 0.5 * sin6(yaw), (f - 0.5) * sin6(yaw) - 0.5 * cos6(yaw)).multiplyScalar(mousing ? 1.967 * H : spanning ? 3.48 * H : shortLeap ? 0.793 * distance : distance);
    }
    if (!speed) return out.set(0, 0);
    const r = radius;
    const a = phase3 + t * speed / r;
    return out.set(r * sin6(a), -r * cos6(a));
  }
  function direction(t) {
    if (!path2) {
      if (mode === "jump") return (Math.floor(t / cycle) + smooth(2.07, cycle - 0.08, mod(t, cycle))) * Math.PI / 2;
      return speed ? phase3 + t * speed / radius : heading;
    }
    route3(t - 6e-3, prev);
    route3(t + 6e-3, next);
    return next.distanceToSquared(prev) > 1e-12 ? Math.atan2(next.y - prev.y, next.x - prev.x) : heading;
  }
  function support(t, x, z, out, normal, facing, station) {
    const a = station?.heading ?? direction(t), c = cos6(a), s = sin6(a);
    if (station) then.set(station.x, station.z);
    else route3(t, then);
    const X4 = then.x + x * c - z * s, Z6 = then.y + x * s + z * c;
    if (normal && ground2.sample) {
      ground2.sample(X4, Z6, time, soleFrame);
      normal.copy(soleFrame.up);
      facing.copy(soleFrame.forward).multiplyScalar(c).addScaledVector(soleFrame.across, s);
      return out.copy(soleFrame.position);
    }
    normal?.copy(pose.up);
    facing?.copy(pose.forward).multiplyScalar(cos6(a - heading)).addScaledVector(pose.across, sin6(a - heading));
    return ground2.point(X4, Z6, time, out);
  }
  function local(out, point2) {
    temp.subVectors(point2, pose.position);
    return out.set(temp.dot(pose.forward), temp.dot(pose.up), temp.dot(pose.across));
  }
  return function sample2(frame) {
    time = frame.seconds;
    mode = frame.gait ?? activity;
    const hunt = mode === "pounce" || frame.actionStyle === "pounce";
    if (mode === "pounce" && (fox || feline)) mode = "jump";
    mousing = mode === "jump" && fox && hunt;
    travel3 = frame.jumpSeconds ?? (mousing ? foxFlight : feline && !hunt ? gapTravel : defaultTravel);
    if (!(Number.isFinite(travel3) && travel3 > 0)) throw new RangeError("Expected positive jump duration");
    shortLeap = mode === "jump" && feline && hunt;
    spanning = mode === "jump" && feline && !shortLeap;
    if (!path2 && mode === "jump" && frame.jumpPhase != null) time = takeoff + travel3 * frame.jumpPhase;
    if (!allowed.includes(mode)) mode = "walk";
    gait2 = gaits[mode];
    const ursine = bear && gait2 ? bearStride[mode] : null;
    const rac = key === "raccoon" && gait2 ? raccoonStride[mode] : null;
    const catJog = feline && mode === "trot";
    const strideFit = catJog ? catTrot : canid ? canineStride(mode) : null;
    const timing = ursine ?? rac ?? strideFit;
    const wildWalk = mode === "walk" ? sampleWildPredatorTrack(key, "walk", frame.actionTime ?? time) : null;
    const measuredWalk = mode === "walk" ? wildWalk?.period ?? walkCycleSeconds[key] : null;
    period = path2 && gait2 && frame.strideSeconds != null ? frame.strideSeconds : rac?.period ?? ursine?.period ?? measuredWalk ?? (catJog ? catTrot.period * tempo : strideFit && dog ? strideFit.period * retrieverClock : (gait2?.[0] ?? 1) * tempo);
    speed = (gait2?.[1] ?? 0) * stride2 * scale / tempo * (kitten && mode === "run" ? 0.923 : 1);
    if (strideFit && dog && !path2) speed = strideFit.length * H / period;
    if (ursine && !path2) speed = bearTravel(mode) / period;
    if (rac && !path2) speed = raccoonTravel(mode) / period;
    if (catJog && !path2) speed = felineTrotTravel(key) / period;
    radius = model.span * (mode === "run" ? 3.34 : mode === "trot" ? 2.63 : 1.762);
    if (key === "domestic-cat" || fox) radius = ground2.center ? 0.45 : mode === "run" ? 1.59 : mode === "trot" ? 1.06 : 0.68;
    if (!path2 && speed && key !== "domestic-cat" && !fox) {
      const turns = max5(1, Math.round(16 * speed / (TAU * radius)));
      radius = 16 * speed / (TAU * turns);
      period = 16 / Math.round(16 / period);
    }
    heading = frame.heading ?? phase3;
    route3(time, here);
    heading = direction(time);
    const c = cos6(heading), s = sin6(heading);
    const x = here.x, z = here.y, dx = scale * 0.106, dz = scale * 0.068;
    ground2.point(x, z, time, pose.position);
    ground2.point(x + dx * c, z + dx * s, time, front2).sub(ground2.point(x - dx * c, z - dx * s, time, temp));
    ground2.point(x - dz * s, z + dz * c, time, across).sub(ground2.point(x + dz * s, z - dz * c, time, temp));
    up.crossVectors(across, front2);
    orient(pose, up, front2);
    let weight = gait2 ? clamp(frame.strideWeight ?? 1) : 0;
    if (path2 && gait2 && !frame.turning) weight *= smooth(5e-5, 16e-4 * scale, next.distanceTo(prev));
    const cycleAt = frame.stridePhase ?? time / period + phase3 / TAU;
    const beat = TAU * cycleAt;
    const running = mode === "run", herding = mode === "herd" && key === "border-collie", stalk = mode === "stalk" || herding ? 1 : 0;
    const barking = mode === "bark";
    const restPose = posture?.(mode, frame.actionTime ?? time, frame.actionTime ?? time, frame.actionRemaining);
    const recline = restPose?.recline;
    const nap = restPose ? canid || recline ? restPose.root - restPose.seat : 0 : mode === "sleep" ? 1 : 0;
    const groom = mode === "groom" ? 1 : 0;
    const rear2 = mode === "rear" ? smooth(0.311, 1.52, mod(time, 8)) * (1 - smooth(5.761, 7.36, mod(time, 8))) : 0;
    const pantPhase = mode === "pant" ? mod((frame.actionTime ?? time) * 3.91 + phase3 / TAU, 1) : 0;
    const pant = mode === "pant" ? 0.832 + 372e-5 * readTrack(pantBreath, pantPhase, 0, true) : 0;
    const approach = herding || stalk && feline;
    const herdTime = herding ? mod(frame.actionTime ?? time, 8) : 0;
    const herdPhase = herding ? herdTime <= 5 ? herdTime * 0.2 : 1 - smooth(5, 8, herdTime) : 0;
    const sit = restPose ? feline && !recline ? restPose.root : restPose.seat : mode === "sit" || groom ? 1 : 0, rest = sit + nap;
    const tailRest = restPose ? restPose.tail : rest;
    const chin = (canid || recline) && restPose ? restPose.chin : nap;
    const jumping = mode === "jump";
    const jumpTime = jumping ? frame.jumpPhase == null ? mod(time, cycle) - takeoff : frame.jumpPhase * travel3 : -3;
    const f = jumpTime / travel3;
    const striking = shortLeap;
    const vault = jumping && canid && !mousing;
    const dive3 = mousing ? mouseDive(f, diveTrack) : null;
    const diveMix = dive3?.mix ?? 0;
    const tick = f * 36;
    const spinal = clamp((tick + 18) / 60);
    const leap2 = vault ? smooth(-27, -13, tick) * (1 - smooth(38, 54, tick)) : 0;
    const backScale = min2(1, 0.521 * H / restSpan);
    const headDir = leap2 ? 1e-3 * readTrack(hurdle.back, spinal, 4) : 0;
    const cross = spanning ? smooth(-1.693, -0.858, f) * (1 - smooth(1.48, 2.573, f)) : 0;
    const stretch2 = clamp((f + 1) / 2.6);
    const launch2 = striking ? clamp((f + 0.36) / 1.68) : 0;
    const pounce = striking ? smooth(-0.52, -0.126, f) * (1 - smooth(1.17, 1.64, f)) : 0;
    const lift = smooth(-0.15, 0.017, jumpTime);
    const land2 = smooth(travel3 - 0.03, travel3 + 0.164, jumpTime);
    const airborne2 = lift * (1 - land2);
    const prep = bell(-0.49, 0.035, jumpTime), brace = bell(travel3 - 0.01, travel3 + 0.315, jumpTime);
    const rise2 = 4.905 * max5(0, jumpTime * (travel3 - jumpTime));
    const impact = 4.905 * travel3, loadSpan = min2(0.102, 0.672 * H / impact);
    const dt = max5(0, -jumpTime, jumpTime - travel3);
    const absorb = -impact * dt * clamp(1 - dt / loadSpan) ** 2;
    const breath = interpolate3(sin6(3.37 * time + phase3), sin6(2.32 * time + phase3), nap);
    const run3 = running ? weight : 0;
    const sniff = dog && (mode === "walk" || mode === "idle") ? clamp(frame.sniff ?? 0) : 0;
    const wildForageTrack = clamp(frame.sniff ?? 0) > 0 && (mode === "walk" || mode === "idle") ? sampleWildPredatorTrack(key, "forage", frame.actionTime ?? time, wildTrack) : null;
    const wildForage = wildForageTrack ? clamp(frame.sniff ?? 0) : 0;
    const foraging = wildForage ? wildForage * (1 - 0.846 * wildTrack.level) : 0;
    const forageBend = foraging ? foraging * (fox ? 0.153 + 0.16 * wildTrack.shoulder : bear ? 0.083 + 0.22 * wildTrack.shoulder : 0.062 + 0.223 * wildTrack.shoulder) : 0;
    const sniffPhase = sniff ? mod((frame.actionTime ?? time) / (puppy ? 0.8 : 3.34), 1) : 0;
    const scentHeight = sniff ? puppy ? 844e-6 * readTrack(puppySniff, sniffPhase, 1, true) : 0.157 + 613e-6 * readTrack(groundScent, sniffPhase, 1, true) : 0;
    const searchTurn = sniff && !puppy ? sniff * (125e-5 * readTrack(groundScent, sniffPhase, 2, true) - 0.261) : 0;
    const prowlPhase = feline && stalk ? clamp((frame.actionTime ?? time) / 2.4) : 0;
    const dip2 = max5(clamp(frame.lookDown ?? 0), companionLookDown(key, mode, frame.actionTime ?? time), sniff);
    const foxTilt = foxHeadDip(key, mode, frame.actionTime ?? time);
    const crouch = (herding ? 0.31 : approach ? 0.41 : sniff ? short ? 0.358 : puppy ? 0.674 : 0.589 : 1) * smooth(0.25, 1, dip2) * (1 - 0.8 * brace) * (1 - airborne2);
    const trotting = mode === "trot";
    const spacing = catJog ? clamp(
      0.42 * felineTrotTravel(key) + 0.214 * H - (legs[0][3].x - legs[2][3].x),
      0,
      0.258 * H
    ) * weight : strideFit && trotting ? clamp(
      0.53 * (path2 ? canidTravel(key, mode) : speed * period) + 0.259 * H - (legs[0][3].x - legs[2][3].x),
      0,
      (airedale ? 0.425 : 0.393) * H
    ) * weight : 0;
    const track2 = running ? feline ? catRun : dogRun : trotting ? trot : step;
    const unit2 = mod(cycleAt, 1);
    const barkPhase = barking ? clamp((mod(frame.actionTime == null ? time / tempo + phase3 / TAU : frame.actionTime / 1.12, 1) - 0.185) * 39 / 28 + 0.25) : 0;
    const barkPulse = barking ? clamp((0.01 * readTrack(barkCycle, barkPhase, 0) - 0.249) / 0.751) : 0;
    const callAngle = barking ? 1e-3 * readTrack(barkCycle, barkPhase, 1) : 0;
    const power = run3 * trackPower;
    const drive = strideFit ? weight * trackPower : 0;
    const retreat = running ? 0.062 : catJog ? 0.063 : trotting ? 0.017 : 0;
    const rumpShift = rac ? 1e-3 * weight * readTrack(rac.back, unit2, 1, true) : ursine ? weight * bearLift(mode, unit2, 1) : strideFit ? drive * (91e-5 * readTrack(strideFit.back, unit2, 1, true) - retreat) : running ? power * readTrack(track2.back, unit2, 1, true) : 0;
    const withersShift = rac ? 1e-3 * weight * readTrack(rac.back, unit2, 0, true) : ursine ? weight * bearLift(mode, unit2, 0) : strideFit ? drive * (91e-5 * readTrack(strideFit.back, unit2, 2, true) - retreat) : running ? power * readTrack(track2.back, unit2, 2, true) : 0;
    const pollShift = rac ? 0 : ursine ? weight * bearLift(mode, unit2, 2) : running ? power * readTrack(track2.back, unit2, 3, true) : strideFit ? 0.736 * withersShift : 0;
    const stepping = feline && mode === "walk";
    const hindLead = trotting ? gait2[4] : fox ? 0.259 : kitten ? 0.143 : stepping ? 0.217 : siam ? 0.208 : gait2?.[4] ?? 0;
    const hindBeat = beat + TAU * hindLead;
    const vertical = stepping ? H * weight * trackPower : 0;
    const pelvisRise = -vertical * 0.0302 * cos6(2 * hindBeat - 0.672);
    const chestRise = vertical * 0.0264 * cos6(2 * hindBeat - 0.319);
    const bob = stepping ? 0.5 * (pelvisRise + chestRise) : running || timing ? 0.5 * H * (rumpShift + withersShift) : -H * trackPower * weight * (trotting ? 0.046 : stalk ? 0.014 : 0.022) * cos6(beat * 2 - (trotting ? 2.534 : 1.923));
    const restLevel = short ? 0.707 : bear ? 0.747 : bandit ? 0.692 : canine ? 0.643 : persian ? 0.729 : forest ? 0.625 : kitten ? 0.618 : 0.571;
    const napLevel = bed?.level ?? (bear ? anchors.restHeight ?? 0.709 : 0.66);
    let h = H + bob + poseScale * (17e-4 * breath - (herding ? 0.018 : approach ? 0.03 : 0.043) * stalk + 9e-3 * barkPulse + (rac ? 0.029 * stalk * weight : 0) - (short ? 0.04 : 0.07) * prep - (short ? 0.018 : 0.053) * brace + 0.01 * airborne2 - 0.031 * crouch) + rise2 + absorb + H * ((restLevel - 1) * sit + (napLevel - 1) * nap);
    if (mousing) {
      const offset2 = rise2 - 4.905 * foxFlight ** 2 * max5(0, f * (1 - f));
      const idle = H + 17e-4 * breath * poseScale - 0.031 * crouch * poseScale;
      h = interpolate3(idle, H * dive3.height + offset2, diveMix);
    }
    if (vault) h = H * (1 - 0.139 * prep - 0.119 * brace) + rise2 + absorb + 17e-4 * breath * poseScale;
    if (spanning) {
      const compress = (persian ? 0.226 : 0.386) * bell(-1.771, 0.014, f) + (persian ? 0.099 : forest ? 0.124 : 0.145) * bell(0.997, 2.015, f);
      h = H * (1 - compress) + rise2 + absorb + 17e-4 * breath * poseScale * (1 - cross);
    }
    if (leap2) {
      const level2 = 1e-3 * readTrack(hurdle.back, spinal, 0);
      const refRise = 0.8175 * max5(0, f * (1 - f));
      const offset2 = 0.107 * bell(-11, 13, tick) + 0.058 * bell(27, 42, tick);
      h = interpolate3(h, rise2 + H * (level2 - refRise - offset2) - half.y, leap2);
    }
    pose.position.addScaledVector(pose.up, h);
    pose.seconds = frame.seconds;
    pose.gait = mode;
    pose.rise = rise2;
    pose.heading = heading;
    pose.uv ??= new Vector28();
    pose.uv.copy(here);
    pose.state = restPose ? restPose.stage : jumping ? jumpTime < -0.47 ? "watching" : jumpTime < 0 ? "crouching" : f < 0.44 ? "launch" : f < 1 ? "reaching" : jumpTime < travel3 + 0.32 ? "landing" : "watching" : mode;
    pose.action = {
      stretching: "Stretching",
      lying: "Lying down",
      waking: "Waking up",
      sitting: "Sitting down",
      settling: feline ? "Sitting down" : "Lying down",
      rising: "Getting up",
      rear: "Standing up",
      pant: "Panting",
      bark: "Barking",
      herd: "Herding",
      walk: "Walking",
      stalk: "Stalking",
      trot: "Trotting",
      run: "Running",
      sit: "Sitting",
      sleep: "Sleeping",
      groom: "Grooming",
      idle: "Listening",
      watching: "Watching",
      crouching: "Crouching",
      launch: "Leaping",
      reaching: "Reaching",
      landing: "Landing"
    }[pose.state];
    if (rac && trotting) {
      pose.state = "fast-walk";
      pose.action = "Fast walk";
    }
    if (ursine && mode !== "walk") {
      pose.state = running ? "cantering" : "running-walk";
      pose.action = running ? "Cantering" : "Running walk";
    }
    const nod = vault || mousing ? 0 : interpolate3(
      (short ? 0.593 : 1) * (airborne2 * (0.36 - 0.98 * smooth(0.024, 1.13, f)) + 0.08 * prep - 0.19 * brace),
      pounce ? 1e-3 * readTrack(pounceTrack, launch2, 0) : 0,
      pounce
    );
    const launchPitch = diveMix ? diveMix * dive3.pitch : spanning ? cross * (1e-3 * readTrack(gapLeap.body, stretch2, 0) - Math.atan2(chest.y - hips.y, 2 * restSpan) + (persian ? kitten ? 0.36 : 0.309 : forest ? 0.108 : 0.036) * bell(0.839, 1.976, f)) : leap2 ? interpolate3(nod, 1e-3 * backScale * readTrack(hurdle.back, spinal, 1) - Math.atan2(chest.y - hips.y, 2 * restSpan), leap2) : nod;
    const pitch = launchPitch + sitPitch * sit + clamp(leg, 0.621, 1) * (-0.064 * stalk - 0.19 * crouch * (1 - diveMix) + 0.057 * barkPulse) + 1.146 * rear2 - (herding ? 376e-6 * readTrack(colliePressure, herdPhase, 0) : 0) - forageBend - (feline && stalk ? 522e-6 * readTrack(catStalk, prowlPhase, 0) - 0.057 : 0) - (sniff ? sniff * (puppy ? 32e-5 * readTrack(puppySniff, sniffPhase, 0, true) - 0.054 : (short ? 144e-6 : 341e-6) * readTrack(groundScent, sniffPhase, 0, true) - (short ? 0.043 : 0.069)) : 0);
    const twist = weight * (stepping ? 0.059 : running ? 0.018 : trotting ? 0.043 : kitten ? 0.089 : persian ? 0.079 : siam ? 0.057 : 0.071) * sin6(beat + 0.23);
    const pelvicRoll = stepping ? -0.097 * weight * sin6(beat + 0.077) : twist;
    const pelvicYaw = stepping ? 0.072 * weight * cos6(beat - 0.931) : -twist;
    const fold = diveMix ? diveMix * (0.077 * bell(-0.613, 0.016, f) + 0.091 * bell(-0.26, 1.219, f) + 0.12 * bell(0.879, 1.712, f)) : rac ? 1e-3 * weight * readTrack(rac.back, unit2, 3, true) : cross ? 1e-3 * cross * readTrack(gapLeap.body, stretch2, 1) : leap2 ? leap2 * backScale * clamp(814e-6 * readTrack(hurdle.back, spinal, 2), -0.046, 0.099) : strideFit ? -715e-6 * drive * readTrack(strideFit.back, unit2, 0, true) : running && !ursine ? (1 - readTrack(track2.back, unit2, 0, true)) * power : pounce ? 0.283 * pounce * (1 - 1e-3 * readTrack(pounceTrack, launch2, 5)) : 0;
    const wide = restSpan * (1 - fold);
    const centreX = half.x + H * diveMix * (0.038 * bell(-0.49, 0.136, f) + 0.059 * bell(0.892, 1.51, f)) - (1 - cos6(pitch)) * wide * rear2 + H * (0.047 * sit - 0.076 * rear2) + H * (restPose?.lean ?? 0);
    const centreY = sin6(pitch) * wide * rear2 - H * foraging * (fox ? 0.127 : bear ? 0.041 : 0.076);
    hip.set(centreX + 8e-3 * sit * scale - cos6(pitch) * wide, hips.y + centreY - sin6(pitch) * wide, -twist * wide);
    rib.set(centreX - 0.02 * sit * scale + cos6(pitch) * wide, chest.y + centreY + sin6(pitch) * wide + 2e-3 * breath * scale, twist * wide);
    const counter = stepping ? 0.5 * (chestRise - pelvisRise) : H * (running || timing ? 0.5 * (withersShift - rumpShift) : (trotting ? 9e-3 : 0.027) * weight * trackPower * sin6(beat * 2 - 0.506));
    rib.y += counter;
    hip.y -= counter;
    if (sit) {
      hip.y = H * (short ? 0.501 : bear ? anchors.restHip ?? 0.581 : bandit ? key === "raccoon" ? 0.599 : 0.582 : key === "border-collie" ? 0.38 : berner ? 0.402 : puppy ? 0.407 : terrier ? 0.381 : chow ? 0.522 : pom ? 0.624 : canine ? 0.363 : persian ? kitten ? 0.565 : 0.532 : forest ? kitten ? 0.445 : 0.413 : kitten ? 0.354 : key === "wildcat" ? 0.363 : 0.33) - h;
      if (restPose) {
        const lift2 = ((nap ? napLevel : 1) - restLevel) * sit;
        hip.y = interpolate3(hips.y + H * lift2, hip.y, sit);
        if (canid) hip.y += H * sit * (drop ? 0.024 : 0.012);
      }
      if (anchors.haunchClearance) hip.y = max5(hip.y, anchors.haunchClearance - h);
      hip.x -= H * 0.059 * sit;
      rib.y += H * (short ? 0.028 : bear ? 0.019 : bandit ? 0.069 : canine ? 0.074 : 0.137) * sit;
    }
    if (restPose) {
      hip.z += H * restPose.lateral;
      hip.y += H * 0.12 * (rest - restPose.hip);
      const reach2 = rest - 0.5 * (restPose.elbows[0] + restPose.elbows[1]);
      rib.y += H * (0.27 * reach2 - 0.698 * restPose.shoulder);
      rib.x += H * 0.083 * reach2;
    }
    if (nap && bed) hip.y += nap * bed.hip;
    if (recline) {
      const offset2 = nap - restPose.hip;
      rib.y += 0.031 * nap * H;
      hip.y += H * 0.052 * restPose.gather;
      if (sit) {
        hip.y += H * sit * (1 - sit) * 0.031;
      } else {
        hip.y += (H * (1 - napLevel) - bed.hip) * offset2;
        rib.y += H * (1 - napLevel) * (nap - restPose.rib);
      }
    }
    mid.copy(hip).lerp(rib, 0.5);
    mid.y += scale * (7e-3 * rest + 0.013 * (prep + brace) + 0.011 * run3) + H * 0.557 * fold - H * 0.052 * nap;
    if (leap2) mid.y += leap2 * (H * 6e-4 * readTrack(hurdle.back, spinal, 3) - 0.013 * scale * (prep + brace) - H * 0.557 * fold);
    if (rac) mid.y += H * weight * (running ? 0.013 : 0.063);
    if (spanning) mid.y -= 0.013 * scale * (prep + brace);
    const slope3 = Math.atan2(rib.y - hip.y, rib.x - hip.x) - Math.atan2(chest.y - hips.y, chest.x - hips.x);
    delta(0, hips, hip, pelvicRoll, pelvicYaw, slope3 * 0.77 + 0.977 * fold);
    delta(1, half, mid, 0, -twist, slope3, size.set(1 - fold * 0.816, 1 + 0.012 * breath, 1 + 0.01 * breath));
    delta(2, chest, rib, stepping ? -0.414 * pelvicRoll : -twist, twist, slope3 * 0.7 - 0.677 * fold);
    const washing = feline && groom;
    const groomPhase = washing ? mod((frame.actionTime ?? time) / 3.2 + phase3 / TAU, 1) : 0;
    const sweep2 = washing ? 0.01 * readTrack(groomCycle, groomPhase, 0, true) : 0;
    const liftPaw = washing ? 0.01 * readTrack(groomCycle, groomPhase, 1, true) : 0;
    const nodPaw = washing ? 0.01 * readTrack(groomCycle, groomPhase, 2, true) : 0;
    const cheek = washing ? clamp(0.01 * readTrack(groomCycle, groomPhase, 3, true)) : 0;
    const wash = washing ? clamp(0.011 * readTrack(groomCycle, groomPhase, 4, true)) : groom * (0.5 + 0.5 * sin6(7.14 * time + phase3));
    const turnPaw = washing ? 0.01 * readTrack(groomCycle, groomPhase, 5, true) : 0;
    if (washing) {
      const [a, b, c2, d] = legs[1];
      const swing = 0.098 + 0.067 * sweep2 - 0.025 * liftPaw;
      const raise = 0.492 + 0.218 * liftPaw + 0.071 * cheek;
      armA.copy(a).applyMatrix4(skin[2]);
      armA.x += 0.048 * H;
      armA.y += H * (persian && !kitten ? 0.119 : 0.057);
      armA.z += 0.038 * H;
      armB.set(sin6(swing), -cos6(swing), 0.123 + 0.07 * cheek).setLength(a.distanceTo(b)).add(armA);
      armC.set(cos6(raise), sin6(raise), -0.05 + 0.265 * cheek).setLength(b.distanceTo(c2)).add(armB);
      armD.set(0.893 + 0.147 * sweep2, -0.38 - 0.204 * cheek, -0.287 + 0.258 * cheek).setLength(c2.distanceTo(d)).add(armC);
    }
    const listening = feline && (!nap || recline) && !washing && !jumping && !gait2 && frame.lookYaw == null;
    let listen2 = 0, swivel = 0, tiltHead = 0, follow = 0;
    if (listening) {
      const u = time * attentionRate + phase3 * 1.73;
      const beat2 = mod(u, 5.83), bank = Math.floor(u / 5.83);
      const seed = sin6(2.647 * bank + phase3);
      const direction2 = cos6(bank * 2.39 + phase3) < 0 ? -1 : 1;
      const delay = 1.98 + 0.53 * seed;
      const strength = direction2 * (0.327 + 0.123 * seed);
      const orient2 = smooth(0.49, 0.843, beat2);
      const release = smooth(delay, delay + 0.765, beat2);
      const glance = bell(3.43, 4.78, beat2);
      listen2 = strength * (orient2 - release - 0.39 * glance) + 0.011 * sin6(time * 2.13 + phase3);
      follow = strength * (smooth(0.59, 1.02, beat2) - smooth(delay + 0.11, delay + 0.9, beat2) - 0.31 * glance);
      swivel = direction2 * (bell(0.218, 0.755, beat2) - 0.59 * bell(3.26, 3.83, beat2));
      tiltHead = 0.041 * direction2 * bell(0.817, delay + 0.17, beat2);
      if (recline) {
        const r = restPose.cover;
        listen2 = interpolate3(listen2, -0.152 - 0.151 * chin, r);
        follow = interpolate3(follow, listen2, r);
        swivel *= 1 - 0.772 * r;
        tiltHead *= 1 - r;
      }
    }
    const search2 = sin6(1.37 * time + phase3) * 0.43 + 0.57 * sin6(0.82 * time - 0.24);
    const interest = jumping ? 1 - airborne2 : 1 - weight;
    const look = diveMix ? (1 - diveMix) * (frame.lookYaw ?? 0.45 * interest * search2) : washing ? -0.31 + 0.188 * cheek - 0.044 * turnPaw : listening ? listen2 : (frame.lookYaw ?? (0.07 + 0.38 * interest) * search2) * (1 - chin) - chin * (canid ? 0.534 : thickNeck ? bear ? 0.11 : 0.31 : 0.82) - groom * 0.32 + searchTurn + (wildForage && frame.lookYaw == null ? wildForage * clamp((wildTrack.turn + (fox ? 0.083 : bear ? 0.041 : 0.143)) * 2.49, -0.277, 0.277) : 0);
    if (washing) {
      target.copy(armC).lerp(armD, 0.381 - 0.284 * sweep2 + 0.355 * cheek);
      target.x += H * (0.047 + 0.056 * cheek);
      target.y += H * (0.153 + 0.07 * nodPaw - 0.064 * liftPaw - 0.079 * cheek - 0.044 * wash);
      target.z -= H * (0.043 + 0.284 * cheek);
      const gaze = -0.664 + 0.132 * nodPaw - 0.073 * cheek;
      delta(4, nose, target, -0.098 + 0.141 * turnPaw + 0.159 * cheek, look, gaze);
      skull.copy(head).applyMatrix4(skin[4]);
      temp.copy(skull).sub(rib);
      const stretch3 = temp.length() / neckReach;
      if (stretch3 < 0.89 || stretch3 > 1.1) {
        temp.setLength(neckReach * clamp(stretch3, 0.89, 1.1)).add(rib);
        delta(4, head, skull.copy(temp), -0.098 + 0.141 * turnPaw + 0.159 * cheek, look, gaze);
      }
    } else {
      const reach2 = (1 - 0.8 * pounce) * airborne2 * (0.015 + 0.022 * smooth(0, 0.5, f));
      skull.copy(rib);
      skull.x += head.x - chest.x + poseScale * (-0.051 * sit + 0.015 * stalk + reach2 - 0.018 * nap - 0.016 * wash - 0.012 * dip2 - 0.052 * rear2);
      skull.y += head.y - chest.y + poseScale * (0.041 * sit - 0.064 * nap - 0.047 * stalk - 0.066 * airborne2 - 0.092 * dip2 + 0.063 * rear2 - 0.045 * groom - 0.018 * wash - 4e-3 * sin6(beat * 2) * weight + 6e-3 * interest * sin6(1.92 * time));
      skull.y += H * (pollShift - withersShift) - 0.62 * counter * (1 - run3);
      skull.x += H * 0.12 * power;
      if (chin && !recline) skull.y = interpolate3(skull.y, (bed?.chin ?? H * (bear ? anchors.restHead ?? 0.487 : 0.406)) - h, chin);
      if (thickNeck) skull.x += H * (bear ? 0.137 : 0.094) * nap;
      if (spitz) skull.x += H * 0.16 * nap;
      if (nap && anchors.chinDepth) skull.y = max5(skull.y, anchors.chinDepth - h);
      if (listening) {
        const radius2 = (head.x - chest.x) * 0.46;
        skull.x -= radius2 * (1 - cos6(follow));
        skull.z -= radius2 * sin6(follow);
      } else skull.z -= scale * (0.039 * sin6(look) + 0.026 * nap - 0.022 * groom);
      let gaze = -0.031 + (drop ? 0.064 : 0) + callAngle * 0.683 - 0.094 * power + 0.042 * (withersShift - rumpShift) + 0.207 * rear2 + 0.08 * pant - 0.079 * stalk - (short ? 0.072 : 0.124) * nap - 0.35 * groom - 0.29 * wash - (approach ? 0.109 : 0.57) * dip2 - 0.57 * foxTilt - 0.109 * airborne2 + 0.04 * sin6(time * 2.7 + phase3) * interest + 0.02 * weight * cos6(beat * 2) - (wildForage ? wildForage * (wildTrack.headDip * (fox ? 4.44 : bear ? 3.691 : 3.208) + 0.179) : 0) + (pounce ? pounce * (0.061 + 657e-6 * readTrack(pounceTrack, launch2, 4)) : 0) + (herding ? 0.33 * (0.615 - 1e-3 * readTrack(colliePressure, herdPhase, 2)) : pant ? 1e-3 * readTrack(pantBreath, pantPhase, 1, true) : 0);
      if (leap2) {
        const neutral = Math.atan2(head.y - chest.y, head.x - chest.x);
        const angle = 0.312 + 0.214 * (neutral - 0.541) + headDir * backScale + (spitz ? 0.13 : 0) + (pom ? 0.28 * bell(0, 30, tick) : chow ? 0.06 * bell(0, 30, tick) : 0);
        temp.set(cos6(angle), sin6(angle), 0).multiplyScalar(neckReach).add(rib);
        skull.lerp(temp, leap2);
        gaze = interpolate3(gaze, -0.114 + 0.564 * headDir, leap2);
      }
      if (diveMix) {
        const tuck = bell(9e-3, 1.396, f);
        const tilt = dive3.neck + 0.357 * tuck + 0.144 * bell(0.742, 1.208, f);
        temp.set(cos6(tilt), sin6(tilt), 0).multiplyScalar(neckReach * (1 + 0.068 * tuck)).add(rib);
        skull.lerp(temp, diveMix);
        gaze = interpolate3(gaze, dive3.gaze + 0.196 * tuck + 0.158 * bell(0.78, 1.141, f), diveMix);
      }
      if (cross) {
        const angle = 0.158 + 743e-6 * readTrack(gapLeap.body, stretch2, 2) + (persian ? 0.184 : forest ? 0.099 : 0) * bell(0.939, 1.764, f) + (persian ? 0.127 : forest ? 0.052 : 0) * bell(-0.115, 1.01, f);
        temp.set(cos6(angle), sin6(angle), 0).multiplyScalar(neckReach).add(rib);
        skull.lerp(temp, cross);
        gaze = interpolate3(gaze, 1e-3 * readTrack(gapLeap.body, stretch2, 3), cross);
      }
      if (rac) {
        const angle = 1e-3 * readTrack(rac.back, unit2, 2, true) - 9e-3 * stalk;
        const reach3 = sqrt4(max5(0, neckReach ** 2 - (skull.z - rib.z) ** 2));
        skull.x = interpolate3(skull.x, rib.x + reach3 * cos6(angle), weight);
        skull.y = interpolate3(skull.y, rib.y + reach3 * sin6(angle), weight);
        gaze = interpolate3(gaze, 1e-3 * readTrack(rac.back, unit2, 4, true) - 0.106 * stalk, weight);
      }
      if (restPose && canid) {
        skull.y += H * 0.296 * restPose.turn;
        gaze += 0.453 * restPose.turn;
        const reach3 = temp.subVectors(skull, rib).length();
        if (reach3 > neckReach * 1.117) skull.copy(temp.setLength(neckReach * 1.117)).add(rib);
      }
      if (restPose && feline) {
        skull.y += H * (restPose.turn - 0.967 * restPose.dip);
        const d = temp.subVectors(skull, rib).length();
        if (d > neckReach * 1.12) skull.copy(temp.setLength(neckReach * 1.12)).add(rib);
        gaze -= restPose.dip * 1.67;
        if (recline && restPose.cover) {
          const q = restPose.cover;
          const reach3 = sqrt4(max5(0, neckReach ** 2 - (skull.z - rib.z) ** 2));
          const height = interpolate3(H * 1.155 + head.y, bed.chin + H * cushion, restPose.lower) + H * restPose.lift;
          const y = -greater(-0.956 * reach3, -greater(height - rib.y - h, -0.693 * reach3, 0.086 * H), 0.094 * H);
          skull.y = interpolate3(skull.y, rib.y + y, q);
          skull.x = interpolate3(skull.x, rib.x + sqrt4(max5(0, reach3 ** 2 - y * y)), q);
          gaze = interpolate3(gaze, -0.173 - 0.183 * restPose.lower + 0.611 * restPose.lift, q);
        }
      }
      delta(
        4,
        head,
        skull,
        listening ? tiltHead : 0.068 * search2 * interest * (1 - nap) * (1 - diveMix) + 0.064 * nap,
        look,
        listening ? gaze - 0.034 * sin6(time * 2.7 + phase3) + 0.083 * Math.abs(follow) : gaze
      );
      if (diveMix && f > 0.786) {
        temp2.copy(nose).applyMatrix4(skin[4]).sub(skull);
        const engage = smooth(0.874, 1.039, f) * diveMix;
        const reach3 = sqrt4(max5(0, neckReach ** 2 - (skull.z - rib.z) ** 2));
        const initial = skull.x;
        const dy = skull.y - rib.y;
        for (let i = 0; i < 2; i++) {
          const sx = skull.x + temp2.x, sz = skull.z + temp2.z;
          ground2.point(x + c * sx - s * sz, z + s * sx + c * sz, time, world);
          const floor3 = world.sub(pose.position).dot(pose.up);
          const fall = floor3 + H * 0.102 - rib.y - temp2.y;
          const height = greater(dy, fall, 0.041 * H);
          const y = clamp(interpolate3(height, fall, engage), -0.986 * reach3, 0.826 * reach3);
          skull.y = interpolate3(rib.y + dy, rib.y + y, diveMix);
          skull.x = interpolate3(initial, rib.x + sqrt4(max5(0, reach3 ** 2 - y * y)), engage);
        }
        delta(4, head, skull, 0.068 * search2 * interest * (1 - diveMix), look, gaze);
      } else if (wildForage) {
        temp2.copy(nose).applyMatrix4(skin[4]).sub(skull);
        const height = H * (fox ? 0.082 + 0.841 * wildTrack.level : bear ? 0.082 + 0.347 * wildTrack.level : 0.111 + 0.793 * wildTrack.level);
        const neckSpan = sqrt4(max5(0, neckReach ** 2 - (skull.z - rib.z) ** 2));
        const dy = skull.y - rib.y, startX = skull.x;
        for (let i = 0; i < 2; i++) {
          const sx = skull.x + temp2.x, sz = skull.z + temp2.z;
          ground2.point(x + c * sx - s * sz, z + s * sx + c * sz, time, world);
          const floor3 = world.sub(pose.position).dot(pose.up);
          const drop2 = clamp(height + floor3 - rib.y - temp2.y, -0.812 * neckSpan, 0.72 * neckSpan);
          const y = interpolate3(dy, drop2, wildForage);
          skull.y = rib.y + y;
          skull.x = interpolate3(startX, rib.x + sqrt4(max5(0, neckSpan ** 2 - y * y)), smooth(0, 0.35, wildForage));
        }
        delta(4, head, skull, 0.068 * search2 * interest * (1 - wildForage), look, gaze);
      } else if (approach || sniff > 0) {
        temp2.copy(nose).applyMatrix4(skin[4]).sub(skull);
        const grade = herding ? 1e-3 * readTrack(colliePressure, herdPhase, 1) : approach ? 54e-5 * readTrack(catStalk, prowlPhase, 1) + 0.14 * dip2 : 0;
        const reach3 = neckReach * neckReach - (skull.z - rib.z) ** 2;
        const dy = approach ? -grade * temp2.x - temp2.y : interpolate3(skull.y - rib.y, H * scentHeight - h - rib.y - temp2.y, sniff);
        const span = 1 + grade * grade;
        const dx2 = (grade * dy + sqrt4(max5(0, span * reach3 - dy * dy))) / span;
        const blend = approach ? 1 : smooth(0, 0.271, sniff);
        skull.x = interpolate3(skull.x, rib.x + dx2, blend);
        skull.y = interpolate3(skull.y, rib.y + dy - grade * dx2, blend);
        delta(4, head, skull, 0.068 * search2 * interest, look, gaze);
      }
    }
    const neckYaw = listening ? 0.24 * follow + 0.12 * look : look * 0.48;
    const neckAngle = Math.atan2(skull.y - rib.y, skull.x - rib.x) - Math.atan2(head.y - chest.y, head.x - chest.x);
    scruff.copy(rib).lerp(skull, 0.428);
    scruff.y -= 3e-3 * scale;
    if (spitz) {
      scruff.y -= H * 0.17 * chin;
      scruff.x -= H * 0.07 * chin;
    }
    if (feline && (!nap || recline)) {
      temp.copy(neck).applyMatrix4(skin[2]);
      temp2.copy(neck).applyMatrix4(skin[4]);
      scruff.lerp(temp.lerp(temp2, 0.43), washing ? 0.24 : 0.5);
    }
    delta(3, neck, scruff, tiltHead * 0.27, neckYaw, neckAngle * (feline && (!nap || recline) ? 0.53 : 0.68));
    const blink = max5(smooth(0.39, 0.944, chin), washing ? 0.608 + 0.334 * max5(cheek, wash) : 0.54 * wash, bell(0.1, 0.267, mod(time + phase3 + 1.54, 4.173)), bell(2.1, 2.27, mod(time + phase3, 7.621)));
    for (let i = 0; i < 2; i++) {
      const side2 = i * 2 - 1;
      const twitch = bell(0, 0.263, mod(time + 1.37 * i + phase3, 3.892));
      const pull2 = stalk * 0.25 + airborne2 * 0.34 + nap * 0.24 + barkPulse * 0.31;
      const turn = swivel * (swivel * side2 < 0 ? 0.29 : 0.085);
      const swing = drop ? weight * (0.079 + 0.107 * run3) * sin6(beat - 0.64 + side2 * 0.31) : 0;
      const folded = drop || short;
      delta(
        5 + i,
        ears[i],
        ears[i],
        -side2 * (folded ? -0.032 + 0.118 * twitch + 0.104 * pull2 : 0.041 + 0.23 * twitch + pull2),
        -0.41 * look + side2 * 0.13 * twitch + turn,
        (listening ? 0.033 : 0.092) * sin6(1.4 * time + i) + swing + (folded ? 0.39 : 1) * pull2 - 0.34 * Math.abs(turn)
      ).premultiply(skin[4]);
      temp.copy(eyes[i]);
      temp.y -= 794e-6 * scale * blink;
      temp.x -= 776e-6 * scale * blink;
      temp.z -= side2 * 438e-6 * scale * blink;
      delta(7 + i, eyes[i], temp, 0, 0, 0, size.set(1, 1 - 0.981 * blink, 1)).premultiply(skin[4]);
    }
    delta(9, jaw2, jaw2, 0, 0, -0.16 * wash - (feline ? 0.07 : 0.147) * run3 - 0.106 * (frame.bite ?? 0) - 0.268 * pant - 0.422 * barkPulse).premultiply(skin[4]);
    if (tongue) {
      if (washing && wash > 0) {
        target.copy(armC).lerp(armD, 0.32 - 0.25 * sweep2);
        target.y += 0.047 * H;
        temp.copy(tongue).applyMatrix4(skin[9]);
        target.sub(temp).clampLength(0, 0.129 * H).multiplyScalar(smooth(0.04, 0.77, wash)).add(temp);
        axis.copy(target).sub(temp);
        skin[38].copy(skin[9]);
        skin[38].elements[12] += axis.x;
        skin[38].elements[13] += axis.y;
        skin[38].elements[14] += axis.z;
      } else if (pant) {
        const lag = 1e-3 * readTrack(pantBreath, pantPhase, 2, true);
        target.copy(tongue);
        const length = nose.x - head.x;
        target.x += 0.185 * length;
        target.y -= length * (0.223 + lag);
        delta(38, tongue, target, 0, 0, -0.958 + lag * 2).premultiply(skin[9]);
      } else skin[38].copy(skin[9]);
    }
    hinge.copy(tail);
    const tailBase = leap2 ? 1e-3 * readTrack(hurdle.back, spinal, 5) : 0;
    const tailTip = leap2 ? 1e-3 * readTrack(hurdle.back, spinal, 6) : 0;
    tip.copy(hinge).applyMatrix4(skin[0]);
    const tailHeight = tip.y + h;
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8;
      const quiet = canine || bandit || bear ? (short ? -0.04 : terrier ? 0.551 : lab ? -0.18 : puppy ? 0.19 : fox ? -0.54 : key === "shepherd-dog" ? -0.518 : dog ? -0.633 : bear ? -0.742 : -0.872) + (key === "shepherd-dog" ? 0.241 * u + 0.864 * u * u : 0.346 * u) + 0.076 * cos6(time * 2.761 - u * 2.87) : key === "lynx" ? -0.64 + 0.157 * sin6(time * 1.72) : persian ? -0.631 + 0.153 * u + 0.118 * sin6(1.186 * time - u * 2.091 + phase3) : forest ? -0.534 + 0.334 * u + 0.217 * sin6(1.123 * time - 2.821 * u + phase3) : (siam ? 0.336 : kitten ? 0.289 : -0.17) + 1.12 * u + 0.57 * sin6(1.13 * time - u * 3.04 + phase3);
      const carry = feline && trotting ? interpolate3(quiet, -0.76 + 0.199 * u + 0.057 * sin6(beat - 2.27 * u), weight * 0.81) : quiet;
      const trail3 = interpolate3(carry, -0.16 - 0.18 * cos6(Math.PI * u) + run3 * (0.214 * sin6(beat - 2.1 * u) + 0.133 * u), max5(stalk, run3, 0.877 * crouch));
      const lag = smooth(-0.21, 1, f - 0.37 * u);
      const spring2 = !feline ? 0.31 + 0.37 * sin6(f * Math.PI - u * 2.26) : 0.821 + 1.244 * lag - 0.618 * u + 0.281 * sin6(f * 3.56 - 3.49 * u);
      const follow2 = smooth(-0.147 + 0.045 * u, 0.048 + 0.064 * u, jumpTime) * (1 - smooth(travel3 - 0.053 + 0.062 * u, travel3 + 0.172 + 0.072 * u, jumpTime));
      let pitch2 = interpolate3(trail3, spring2, follow2 * (feline ? 1 : 0.76));
      if (pounce) {
        const rootPitch = 1e-3 * readTrack(pounceTrack, clamp(launch2 - 0.25 * u), 6);
        const tailLift = kitten ? 0.63 * bell(0.21, 1.585, f - 0.17 * u) : 0;
        pitch2 = interpolate3(pitch2, rootPitch + tailLift + 0.171 * u, pounce);
      }
      if (rac) {
        const lag2 = unit2 - 0.184 * u;
        const tilt = running ? -0.26 + 0.191 * sin6(TAU * lag2 + 0.962) : -0.818 + 0.178 * u + 0.051 * cos6(2 * TAU * lag2);
        pitch2 = interpolate3(pitch2, tilt, weight);
      }
      if (diveMix) pitch2 = interpolate3(pitch2, interpolate3(dive3.brush, dive3.tip, smooth(0.152, 0.874, u)), diveMix);
      if (leap2) pitch2 = interpolate3(pitch2, interpolate3(tailBase, tailTip, smooth(0.178, 0.812, u)), leap2);
      if (cross) {
        const at2 = clamp((44 + 65 * f) / 143);
        const base = readTrack(gapLeap.tail, at2, 0), tip2 = readTrack(gapLeap.tail, at2, 1);
        pitch2 = interpolate3(pitch2, 1e-3 * interpolate3(base, tip2, smooth(0.168, 0.951, u)), cross);
      }
      pitch2 = interpolate3(pitch2, -0.657 + 0.713 * u, tailRest);
      if (airedale) pitch2 = interpolate3(pitch2, 1.13 - 0.29 * run3 - 0.16 * crouch + 0.13 * u + 0.04 * sin6(time * 2.761 - u * 2.87), 1 - 0.86 * tailRest);
      const wave = (persian ? 0.117 : feline ? 0.239 : 0.157) * sin6(2.62 * time - 3.8 * u + phase3) + 0.12 * weight * sin6(beat - 3.5 * u) + (short && !gait2 && mode !== "jump" ? (1 - rest) * (74e-5 + 62e-5 * u) * readTrack(tailWag, mod(time * 1.63 - 0.193 * u + phase3 / TAU, 1), 0, true) : dog ? (0.141 + 0.513 * pant) * sin6(10.47 * time - u * 1.93 + phase3) : 0);
      const yaw = wave * (1 - 0.724 * leap2) * (1 - 0.871 * tailRest) + tailRest * (0.12 + (canid ? 2.176 : 2.724) * smooth(-0.043, 0.927, u)) + (persian ? 0.119 : forest ? 0.259 : feline ? 0.47 : 0.193) * u * u * sin6(time * 4.43 - u * 2.75) * (1 - tailRest * 0.854);
      if (spitz) {
        const curl = (chow ? 1.06 : 0.92) + (chow ? 2.46 : 2.34) * smooth(-0.06, chow ? 0.62 : 0.54, u) - (chow ? 0.34 : 0.12) * smooth(0.6, 1, u);
        const carry2 = curl - (chow ? 1.02 : 0.68) * sit * smooth(0.05, 0.7, u) + slope3 * (0.35 + 0.65 * u) - 0.07 * run3 * (1 - u) + 0.035 * sin6(beat * 2 - 2.4 * u) * weight + 0.02 * breath;
        const lean = (chow ? 0.34 : 0.16) * smooth(0.1, 0.8, u) + 0.4 * wave * (1 - 0.8 * tailRest) * (1 - 0.5 * u);
        target.set(-cos6(lean) * cos6(carry2), sin6(carry2), sin6(lean) * cos6(carry2)).multiplyScalar(link).add(tip);
        delta(10 + i, hinge, tip, 0, lean, -carry2);
        tip.copy(target);
        hinge.x -= link;
        continue;
      }
      const clearance = anchors.brush ? anchors.brush * (short ? 1.12 : persian || forest ? 1.537 : feline ? 1.158 : berner ? 1.53 : 1.284) : scale * (fox ? 0.049 : 0.018);
      if (tailRest && bed) {
        const lower = tailHeight - clearance;
        const reach2 = clamp(2.195 * lower / (8 * link), 0.524, 1);
        const height = clearance + lower * (1 - smooth(-0.212, reach2, (i + 1) / 8));
        const drop2 = Math.asin(clamp((height - h - tip.y) / link, -0.921, 0.48));
        pitch2 = interpolate3(pitch2, drop2, tailRest * 0.87);
      }
      pitch2 = max5(pitch2, Math.asin(clamp((clearance - h - tip.y) / link, -1, 1)));
      target.set(-cos6(yaw) * cos6(pitch2), sin6(pitch2), sin6(yaw) * cos6(pitch2)).multiplyScalar(link).add(tip);
      temp.copy(hinge);
      temp.x -= link;
      segment(10 + i, hinge, temp, tip, target);
      tip.copy(target);
      hinge.copy(temp);
    }
    for (let i = 0; i < 4; i++) {
      const [a, b, c0, d] = legs[i], fore = i < 2, side2 = i % 2 ? 1 : -1, id = 18 + i * 4;
      A.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      const pad = paws[i], sole = d.y - model.foot;
      const pivot3 = !!rac || !!ursine && fore;
      const paw = fore && recline ? restPose.paw[i] : 0;
      const reachArc = paw ? restPose.arc[i] * smooth(0, 0.026, paw) * smooth(1, 0.974, paw) : 0;
      pad.up.copy(pose.up);
      toeHeading.copy(pose.forward);
      let roll = 0, flex = 0, planted = true, carpus = 0, arc = 0, limbPhase = 0;
      const ref = strideFit?.limbs[i];
      let loadPhase = 0, free = 0;
      const strideX = d.x + (fore ? feline ? 0.017 : 2e-3 : key === "shepherd-dog" ? -0.064 : canine ? -0.026 : stepping ? 0 : 0.012) * H * weight + (fore ? 0.476 : -0.524) * spacing + (rac ? (fore ? running ? -0.14 : -0.09 : running ? 0.098 : 0.048) * weight * H : 0) + (ursine ? (fore ? running ? -0.414 : trotting ? -0.371 : -0.318 : -0.061) * weight * H : 0);
      const strideZ = d.z * (1 - (fore ? fox ? 0.343 : canine ? 0.241 : kitten ? 0.207 : 0.179 : fox ? 0.052 : canine ? 0.061 : kitten ? -0.073 : 0.082) * weight) + (ref && trotting ? (fore ? -side2 : side2) * (catJog ? 0.035 : 0.022) * weight * H : 0) + (running && feline ? side2 * (fore ? -0.023 : 0.126) * weight * H : 0) + (rac ? side2 * (fore ? -0.056 : running ? 0.094 : 0.027) * weight * H : 0) + (ursine ? side2 * (fore ? 0.097 : 0.051) * weight * H : 0);
      if (gait2 && weight > 0) {
        const duty = timing ? timing.duty[i] : (stepping ? fore ? 0.526 : 0.541 : gait2[fore ? 2 : 3]) + (running ? feline ? 0 : 0.025 : persian ? 0.027 : kitten ? 0.016 : siam ? -0.011 : 0);
        const lead2 = timing ? -timing.land[i] : running ? -track2.land[i] : (i % 2 ? 0.5 : 0) + (fore ? 0 : hindLead);
        const u = limbPhase = mod(cycleAt + lead2, 1);
        const t = time + (duty * 0.5 - u) * period;
        support(t, strideX, strideZ, world, pad.up, toeHeading, path2?.stance?.(i, u, duty, t));
        planted = u <= duty;
        if (ursine || rac) {
          loadPhase = min2(1, u / duty);
          free = planted ? 0 : (u - duty) / (1 - duty);
        }
        let lift2 = 0;
        if (!planted) {
          const s2 = (u - duty) / (1 - duty), swingTrack = rac ? fore ? rac.hand : rac.heel : ref ? ref.swing : fore ? track2.front : stepping ? catHindStep : track2.hind;
          const swing = ursine ? bearSwing(fore, s2, 0) : rac || ref ? 1e-3 * readTrack(swingTrack, s2, 0) : readTrack(swingTrack, s2, 0) + (running ? (fore ? 0.045 * bell(0.38, 1, s2) : -0.146 * bell(-0.021, 0.597, s2) * smooth(0, 0.113, s2)) * trackPower : 0);
          support(t + period, strideX, strideZ, target, contactNormal, nextHeading);
          pad.up.lerp(contactNormal, swing).normalize();
          toeHeading.lerp(nextHeading, swing);
          world.lerp(target, swing);
          const wave = sin6(s2 * Math.PI);
          const amount = weight * (stalk ? 0.618 : 1);
          flex = wave * wave * weight;
          arc = smooth(0, 0.224, s2) * (1 - smooth(0.763, 1, s2)) * weight;
          if (ursine) {
            lift2 = H * amount * ursine.gain * max5(0, bearSwing(fore, s2, 1));
            if (!fore) {
              roll = -0.48 * amount * bell(0, 0.84, s2);
              carpus = -0.267 - 0.676 * wave;
            }
          } else if (rac) {
            lift2 = H * amount * rac.lift * max5(0, 1e-3 * readTrack(swingTrack, s2, 1));
            carpus = 1e-3 * readTrack(swingTrack, s2, 2);
          } else if (ref) {
            const soft = smooth(0, catJog ? 0.254 : 0.177, s2) * (1 - smooth(0.794, 1, s2));
            const load = amount * trackPower;
            roll = clamp(1e-3 * readTrack(swingTrack, s2, 2), -2.57, 0.431) * soft * amount * rollScale * (fore ? 0.579 : 0.48);
            lift2 = H * load * max5(0, 1e-3 * readTrack(swingTrack, s2, 1));
          } else {
            roll = readTrack(swingTrack, s2, 2) * rollScale * amount * (running ? fore ? 0.754 : 0.704 : trotting ? 0.663 : 0.609);
            if (!fore && running) roll *= 0.461 + 0.539 * smooth(0.116, 0.431, s2);
            if (stepping && !fore) roll = readTrack(swingTrack, s2, 2) * amount * rollScale;
            carpus = stepping && !fore ? 0 : readTrack(swingTrack, s2, 3);
            if (!fore && running) {
              carpus += (feline ? 0.368 : 0.484) * bell(-0.041, 0.416, s2) - (feline ? 0.284 : 0.723) * bell(0.315, 0.948, s2);
            }
            if (stepping && !fore) {
              const rollHeight = max5(0, sole * (cos6(roll) - 1) - toeLength[i] * sin6(roll));
              lift2 = max5(0, readTrack(swingTrack, s2, 1) * H * amount - rollHeight);
            } else lift2 = max5(0, readTrack(swingTrack, s2, 1)) * H * amount * (running ? fore ? persian ? 0.561 : 0.732 : 0.523 : trotting ? fore ? 0.814 : 0.584 : fore ? 0.805 : 0.516);
          }
        }
        if (rac) {
          const hold = smooth(fore ? 0.718 : 0.553, 1, loadPhase) * (1 - smooth(0.032, 0.657, free));
          roll = -weight * ((fore ? 0.396 : 0.49) * hold + (fore ? 0.137 : 0.226) * flex);
        }
        if (ursine && fore) {
          const yaw = ursine.fore[10][5] * 578e-6 * (1 - 0.64 * flex);
          toeHeading.applyAxisAngle(pad.up, side2 * weight * yaw);
          roll = weight * bearRoll(ursine.fore, loadPhase, free);
        }
        local(D, world);
        D.y += sole + lift2 + (pivot3 ? 0 : max5(0, sole * (cos6(roll) - 1) - toeLength[i] * sin6(roll)));
        if (!planted) D.z = interpolate3(D.z, d.z + side2 * flex * H * ((ref || feline) && (trotting || running) ? fore ? -0.01 : 0.133 : fore ? 0.039 : 0.078), arc);
        if ((ref || feline || rac) && !fore && !planted && (trotting || running)) {
          local(temp2, paws[i - 2].position);
          const across2 = side2 * (D.z - temp2.z);
          const gap = clamp((bandit ? 0.224 : feline && running ? 0.233 : 0.19) * H - across2, 0, feline || bandit ? 0.219 * H : 0.17 * H);
          const near = smooth(0.52, 0.189, Math.abs(D.x - temp2.x) / H) * smooth(0.392, 0.118, Math.abs(D.y - sole - temp2.y) / H);
          const u2 = (limbPhase - duty) / (1 - duty);
          D.z += side2 * gap * near * weight * smooth(0, 0.2, u2) * (1 - smooth(0.813, 1, u2));
        }
      } else if (jumping) {
        const leave = mousing ? travel3 * (fore ? -2.793 + 0.088 * side2 : -0.112 + 0.112 * side2) / 11.7 : spanning ? travel3 * gapLeap.leave[i] : vault ? travel3 * hurdle.leave[i] / 36 : fore ? -0.159 - 0.015 * side2 : 0;
        const touch = mousing ? travel3 * (fore ? 11.907 + 0.134 * side2 : 17.137 + 0.392 * side2) / 11.7 : spanning ? travel3 * gapLeap.touch[i] : vault ? travel3 * hurdle.touch[i] / 36 : travel3 + (fore ? striking ? 0.014 * (1 + side2) : 9e-3 * side2 : 0.105 + 0.012 * side2);
        const base = time - jumpTime - takeoff;
        const before = mousing ? smooth(leave, leave + travel3 * (fore ? 0.173 : 0.145), jumpTime) : spanning ? smooth(leave, leave + travel3 * (fore ? 0.284 : 0.216), jumpTime) : vault ? smooth(hurdle.leave[i], hurdle.leave[i] + (fore ? 8 : 7), tick) : smooth(leave, leave + 0.14, jumpTime);
        const after = mousing ? smooth(touch - travel3 * (fore ? 0.119 : 0.341), touch, jumpTime) : spanning ? smooth(touch - travel3 * (fore ? 0.226 : 0.418), touch, jumpTime) : vault ? smooth(hurdle.touch[i] - (fore ? 7 : 13), hurdle.touch[i], tick) : smooth(touch - (striking && fore ? 0.104 : 0.134), touch, jumpTime);
        const extend2 = smooth(-0.025, travel3 * 0.78, jumpTime);
        const heel3 = d.x;
        const held = jumpTime <= leave + 1e-9;
        planted = held || jumpTime >= touch - 1e-9;
        if (planted) {
          if (held) support(base + 0.45, heel3, d.z, world, pad.up, toeHeading);
          else {
            const turn = clamp((time - base - 2.07) / (cycle - 2.15), 0, 1) * 3;
            const step2 = min2(2, Math.floor(turn));
            const lag = i === 1 || i === 2 ? 0.44 : 0.018;
            const u = clamp((turn - step2 - lag) / 0.532);
            const a2 = base + 2.07 + step2 * (cycle - 2.15) / 3;
            support(a2, heel3, d.z, world, pad.up, toeHeading);
            support(a2 + (cycle - 2.15) / 3, heel3, d.z, target, contactNormal, nextHeading);
            const weight2 = smooth(0, 1, u);
            world.lerp(target, weight2);
            pad.up.lerp(contactNormal, weight2).normalize();
            toeHeading.lerp(nextHeading, weight2);
            world.addScaledVector(pose.up, 0.023 * scale * bell(0, 1, u));
            roll = -0.26 * bell(0, 0.7, u);
            planted = u === 0 || u === 1;
          }
          local(D, world);
          D.y += sole;
        } else {
          support(base + 0.45, heel3, d.z, world, pad.up, toeHeading);
          local(D, world);
          D.y += sole;
          const launchFloor = D.y;
          let clearance = 0;
          const tuck = bell(0.59, 1.34, f);
          if (mousing) {
            arc = before * (1 - after);
            const paired = fore ? smooth(0.085, 0.669, f) : 0;
            carpus = fore ? dive3.frontTilt - 0.168 * paired : dive3.backTilt;
            target.copy(fore ? rib : hip);
            target.x += H * ((fore ? dive3.frontX - 0.222 * paired - 0.093 * bell(0.798, 1.101, f) : dive3.backX) + side2 * 0.023);
            target.y -= H * (fore ? dive3.frontDown + 0.163 * paired : dive3.backDown);
            target.z = d.z + side2 * H * (fore ? 0.035 + 0.084 * paired + 0.036 * bell(0.808, 1.124, f) : 0.051);
          } else if (vault) {
            const rows4 = fore ? hurdle.front : hurdle.rear;
            const u = clamp(fore ? (tick + 18) / 54 : (tick + 3) / 51);
            const lane = i % 2 * 3;
            const upper = 1e-3 * readTrack(rows4, u, lane), lower = 1e-3 * readTrack(rows4, u, lane + 1);
            carpus = -1e-3 * readTrack(rows4, u, lane + 2);
            const gap = 1e-3 * readTrack(rows4, u, 6);
            const ab = a.distanceTo(b), bc = b.distanceTo(c0), cd = c0.distanceTo(d);
            target.copy(A);
            target.x += ab * sin6(upper) + bc * sin6(lower) - cd * sin6(carpus);
            target.y -= ab * cos6(upper) + bc * cos6(lower) + cd * cos6(carpus);
            target.z = interpolate3(d.z, side2 * H * gap, fore ? 0.496 : 0.619);
            const slot = i % 2 ? 9 : 7;
            const length = 1e-3 * readTrack(rows4, u, slot);
            const above = 1e-3 * readTrack(rows4, u, slot + 1);
            target.x = interpolate3(target.x, (fore ? rib : hip).x + H * length, fore ? 0.669 : 0.856);
            clearance = H * max5(0, above - 0.021) + (rise2 - 0.8175 * H * max5(0, f * (1 - f)));
            arc = before * (1 - after);
          } else if (spanning) {
            const lane = fore ? 4 : 7;
            const length = a.distanceTo(b) + b.distanceTo(c0) + c0.distanceTo(d);
            const x2 = 1e-3 * readTrack(gapLeap.body, stretch2, lane);
            const y = 1e-3 * readTrack(gapLeap.body, stretch2, lane + 1);
            carpus = 1e-3 * readTrack(gapLeap.body, stretch2, lane + 2);
            arc = before * (1 - after);
            target.copy(A);
            const open = fore ? bell(-0.476, 1.189, f) : 0;
            target.x += length * (x2 * (1 + 0.133 * open) + side2 * 0.036);
            const guard = fore ? (persian ? 0.182 : forest ? 0.105 : 0) * bell(-0.759, 0.036, f) + (persian && kitten ? 0.065 : 0) * open : 0;
            target.y -= length * (y + (fore ? 0.044 : 0.019) + guard);
            target.z = interpolate3(d.z, side2 * H * (fore ? 0.091 : 0.155), 0.619);
          } else if (fore && striking) {
            const gap = 1e-3 * readTrack(pounceTrack, launch2, 3);
            const x2 = 1e-3 * readTrack(pounceTrack, launch2, 1) - side2 * 0.357 * gap;
            const y = 1e-3 * readTrack(pounceTrack, launch2, 2);
            target.set(1.766 * x2 * H, -(0.153 + 0.916 * y) * H, side2 * H * 0.073 * bell(0.14, 1.235, f)).add(A);
          } else target.set(
            (fore ? 0.051 + 0.096 * extend2 : -0.163 + 0.132 * tuck) * scale,
            (fore ? -0.076 - 0.064 * extend2 : -0.139 + 0.082 * extend2 - 0.041 * tuck) * scale,
            0
          ).add(A);
          D.lerp(target, before);
          support(base + 2.07, heel3, d.z, world, contactNormal, nextHeading);
          pad.up.lerp(contactNormal, smooth(0, 1, f)).normalize();
          toeHeading.lerp(nextHeading, smooth(0, 1, f));
          local(temp2, world);
          temp2.y += sole;
          if (!spanning && !vault && !mousing && fore && after > 0) {
            route3(time + touch - jumpTime, then);
            const lead2 = (then.x - here.x) * c + (then.y - here.y) * s;
            temp2.x -= lead2 * (1 - smooth(touch - 0.037, touch, jumpTime));
          }
          D.lerp(temp2, after);
          if (!vault && !spanning && !mousing) D.y += 0.019 * scale * (bell(0, 1, before) + bell(0, 1, after));
          D.y = max5(D.y, interpolate3(launchFloor, temp2.y, smooth(0, 1, f)));
          flex = before * (1 - after);
          roll = flex * (fore ? -0.7 + 0.43 * extend2 : -1.84 + 0.86 * tuck);
          if (mousing) {
            roll = flex * (fore ? -0.649 - 0.824 * carpus : -1.958 - 0.947 * carpus);
            const floor3 = interpolate3(launchFloor, temp2.y, smooth(0, 1, f));
            const toes = max5(0, sole * (cos6(roll) - 1) - toeLength[i] * sin6(roll));
            D.y = greater(D.y, floor3 + toes + (fore ? 0.016 : 0.081) * H * flex, (fore ? 0.012 : 0.034) * H * flex);
          }
          if (fore && striking) roll = flex * (-0.307 + 0.231 * bell(0.087, 1.18, f));
          if (spanning) {
            roll = flex * (fore ? -0.768 - 0.82 * carpus : -1.067 - 0.62 * carpus);
            const height = interpolate3(launchFloor, temp2.y, smooth(0, 1, f));
            const lifting = max5(0, sole * (cos6(roll) - 1) - toeLength[i] * sin6(roll));
            D.y = max5(D.y, height + lifting + H * 0.047 * flex);
          }
          if (vault) {
            const curl = smooth(0, fore ? 7 : 11, tick - hurdle.leave[i]) * (1 - after);
            roll = curl * (fore ? -0.496 - 0.557 * carpus : -1.491 - 0.628 * carpus);
            const height = interpolate3(launchFloor, temp2.y, smooth(0, 1, f));
            const release = smooth(0, 3.75, tick - hurdle.leave[i]) * smooth(0, 5.15, hurdle.touch[i] - tick);
            const tuck2 = max5(0, sole * (cos6(roll) - 1) - toeLength[i] * sin6(roll));
            const lift2 = release * max5(0.027 * H, clearance);
            D.y = interpolate3(height + lift2 + (fore ? 0.297 : 0.765) * tuck2, D.y, flex * (fore ? 0.613 : 0.352));
            if (fore) D.y -= H * arc * (pom ? 0.38 : chow ? 0.31 : bandit ? 0.263 : berner ? 0.206 : 0.137) * bell(-17, 21, tick);
          }
        }
      } else {
        const step2 = restPose?.feet[i] ?? rest;
        const seat = restPose?.print[i] ?? sit;
        const bedX = fore && bed ? bed.reach : d.x + (fore ? bear ? 0.091 : 0.049 : bear ? 0.084 : 0.043) * scale;
        const restingX = interpolate3(recline ? fore ? d.x + 0.077 * H : bedX + 0.133 * H : bedX, fore ? seatFore : seatHind, seat);
        let px = interpolate3(d.x, restingX, step2);
        if (paw) px = interpolate3(px, a.x + 0.108 * H + (persian ? 0.919 : forest ? 0.954 : 0.979) * (a.distanceTo(b) + b.distanceTo(c0) + c0.distanceTo(d)), paw);
        const pz = d.z * (1 + interpolate3(recline && fore ? 0.163 : 0.481, fore ? 0.027 : 0.115, seat) * step2) + side2 * H * (0.071 * paw + 0.116 * reachArc - 0.052 * smooth(0.464, 1, paw));
        support(time, px, pz, world, pad.up, toeHeading);
        if (recline && fore) toeHeading.applyAxisAngle(pad.up, side2 * (0.732 * (1 - paw) - 0.103 * paw) * (1 - seat) * step2);
        if (paw && paw < 1) {
          planted = false;
          world.addScaledVector(pose.up, 0.094 * H * reachArc);
          roll = 0.379 * reachArc;
        }
        const motion = seat > 0 && seat < 1 ? seat : step2;
        if (restPose && motion > 0 && motion < 1) {
          const arc2 = 4 * motion * (1 - motion);
          world.addScaledVector(pose.up, H * (fore ? 0.091 : 0.116) * arc2 * (seat > 0 && seat < 1 ? 0.481 : 1));
          roll = -(fore ? 0.211 : 0.14) * arc2;
          planted = false;
        }
        local(D, world);
        D.y += sole;
        if (rear2 > 0 && fore) {
          target.set(0.044, -0.138, 0.014 * side2).multiplyScalar(scale).add(A);
          D.lerp(target, rear2);
          roll = -0.624 * rear2;
          flex = 0.329 * rear2;
          planted = false;
        } else if (washing && i === 1) {
          D.copy(armD);
          roll = -0.176 - 0.207 * cheek - 0.051 * wash;
          toeHeading.copy(pose.forward).addScaledVector(pose.across, -0.369).normalize();
          planted = false;
        } else if (groom && i === 1) {
          D.copy(nose);
          D.x -= 0.012 * scale;
          D.y -= 0.013 * scale;
          D.z = 0.014 * scale;
          D.applyMatrix4(skin[4]);
          D.y -= scale * (0.012 + 0.014 * (1 - wash));
          roll = 0.42 + 0.21 * wash;
          planted = false;
        }
      }
      if (!planted && jumping) {
        const y = ground2.point(here.x, here.y, time, temp).sub(pose.position).dot(pose.up);
        D.y = max5(D.y, y + sole + max5(0, sole * (cos6(roll) - 1) - toeLength[i] * sin6(roll)));
      }
      offset(pad.position, pose, D.x, D.y - sole, D.z);
      contactNormal.set(pad.up.dot(pose.forward), pad.up.dot(pose.up), pad.up.dot(pose.across));
      if (toeHeading.lengthSq() < 1e-8) toeHeading.copy(pose.forward);
      foreAxis.set(toeHeading.dot(pose.forward), toeHeading.dot(pose.up), toeHeading.dot(pose.across)).projectOnPlane(contactNormal).normalize();
      sideAxis.crossVectors(foreAxis, contactNormal);
      D.y -= sole;
      D.addScaledVector(contactNormal, sole);
      target.copy(foreAxis).multiplyScalar(cos6(roll)).addScaledVector(contactNormal, sin6(roll));
      heel2.copy(contactNormal).multiplyScalar(cos6(roll)).addScaledVector(foreAxis, -sin6(roll));
      if (pivot3 && roll) {
        D.addScaledVector(foreAxis, toeLength[i]).addScaledVector(target, -toeLength[i]);
        D.addScaledVector(heel2, sole).addScaledVector(contactNormal, -sole);
        temp.copy(D).addScaledVector(heel2, -sole);
        offset(pad.position, pose, temp.x, temp.y, temp.z);
      }
      const transform = skin[id + 3].makeBasis(target, heel2, sideAxis);
      axis.copy(d).applyMatrix4(transform);
      transform.setPosition(axis.subVectors(D, axis));
      const excursion = D.x - A.x;
      if (ursine && fore) A.x += 0.024 * H * weight;
      else if (ref && fore) {
        const slide = H * 1e-3 * readTrack(ref.joints, limbPhase, 2, true);
        A.x += interpolate3(clamp(excursion, -0.158 * scale, 0.158 * scale) * 0.337, slide, drive * 0.891);
      } else A.x += clamp(excursion, -0.158 * scale, 0.158 * scale) * (fore ? striking ? 0.276 : 0.337 : catJog ? 0.261 : 0.137) * (1 - 0.913 * rest) * (1 - (fore ? 0.723 : 0.836) * arc);
      A.y += H * (fore ? 0.052 : 0.018) * flex * trackPower;
      if (paw) {
        A.y += 0.038 * H * reachArc;
        A.x += 0.028 * H * paw;
      }
      if (nap && fore && !bed) A.y += H * (short ? 0.041 : bear ? anchors.restElbow ?? 9e-3 : bandit ? 0.048 : canine ? 0.018 : 0.074) * nap;
      if (nap && !fore) A.y += H * nap * (siam ? kitten ? 0.048 : 0.094 : fox ? 0.073 : 0);
      if (sit && fore) A.y += H * (short ? 0.042 : bear ? 0.019 : bandit ? 0.065 : canine ? 0.077 : 0.111) * sit;
      if (restPose && fore) A.y += H * 0.095 * (rest - restPose.elbows[i]);
      const shin = c0.distanceTo(d);
      let tilt = (fore ? -0.283 : chow ? -0.27 : -0.449) - flex * (fore ? 0.348 : 0.267) + clamp(-excursion / scale * (fore ? 4.6 : 3.37), -0.64, 1.02) - nap * 0.861;
      if (fore && sit && !groom) tilt = interpolate3(tilt, -0.131, sit);
      if (!fore && (rest || restPose)) tilt = interpolate3(tilt, -1.271 - 0.219 * sit, restPose?.hock ?? rest);
      if (fore && bed && nap) {
        if (recline) {
          const tuck = smooth(0.324, 0.939, min2(nap, restPose.rib));
          const upper = a.distanceTo(b), forearm = b.distanceTo(c0);
          const drop2 = -greater(-0.876 * upper, H * (persian ? 0.166 : 0.127) - A.y - h, 0.096 * H);
          const dx2 = A.x - D.x - sqrt4(max5(0, upper ** 2 - drop2 ** 2));
          const dy = A.y - D.y - drop2;
          const d2 = dx2 * dx2 + dy * dy;
          const alpha = Math.acos(clamp((d2 + shin ** 2 - forearm ** 2) / (2 * shin * sqrt4(max5(d2, 1e-10))), -0.96, 0.98));
          const folded = clamp(Math.atan2(dx2, dy) + alpha, -1.421, 0.826);
          tilt = interpolate3(tilt, folded, tuck);
          if (paw) tilt = interpolate3(tilt, -1.36, smooth(0, 0.241, paw));
        } else tilt = interpolate3(tilt, bed.angle, nap);
      }
      if (fore && restPose && canid) tilt += 0.571 * (rest - restPose.elbows[i]);
      if ((rest || restPose) && !fore && anchors.hockRadius) {
        const lift2 = clamp((anchors.hockRadius - sole) / shin, 0, 0.92);
        tilt = max5(tilt, -Math.acos(lift2));
      }
      if (ref && drive) {
        const distal = 1e-3 * readTrack(ref.joints, limbPhase, 0, true);
        const proximal = 1e-3 * readTrack(ref.joints, limbPhase, 1, true);
        const preferred = trackedTilt(a, b, c0, shin, A, D, fore, distal, proximal, feline);
        tilt = interpolate3(tilt, preferred, (fore ? 0.924 : 0.933) * drive);
      } else if (arc) tilt = interpolate3(tilt, carpus, vault || mousing || spanning ? arc : arc * (fore ? 0.851 : 0.891) * trackPower);
      if (rac && !fore) {
        const level2 = running ? -0.873 : -1.043;
        tilt = interpolate3(tilt, level2 + 0.421 * smooth(0.464, 0.979, loadPhase) * (1 - smooth(0.09, 0.547, free)), weight * (1 - arc));
      }
      if (stepping && !fore && weight) {
        const axisBeat = TAU * limbPhase;
        const reach3 = readTrack(catAngles, limbPhase, 0, true) * angleUnit;
        const ab = readTrack(catAngles, limbPhase, 3, true) * angleUnit;
        const thigh = a.distanceTo(b), axis2 = 2.031 + 0.052 * cos6(2 * axisBeat + 0.393) - reach3;
        const slide = H * 0.06 * cos6(axisBeat + 0.333);
        const x2 = hip.x + a.x - hips.x + slide;
        const y = hip.y + a.y - hips.y + 0.0156 * H * cos6(axisBeat + 0.126);
        A.x = interpolate3(A.x, x2, weight);
        A.y = interpolate3(A.y, y, weight);
        A.z += side2 * H * weight * (0.032 * sin6(axisBeat + 1.079) + 0.114 * (ab - 0.081));
        const preferred = hindTilt(A, D, thigh, b.distanceTo(c0), shin, limbPhase);
        const kneeX = A.x + thigh * sin6(axis2);
        const kneeY = A.y - thigh * cos6(axis2);
        target.set(kneeX, kneeY, A.z + side2 * thigh * sin6(ab));
        elbow(b, c0, d, target, D, temp2, true, side2, 0, false, true);
        const follow2 = Math.atan2(temp2.x - D.x, temp2.y - D.y);
        tilt = interpolate3(tilt, preferred + 0.191 * clamp(follow2 - preferred, -0.26, 0.26), weight);
      }
      const dz2 = c0.z - d.z, planar = timing || vault || mousing || spanning ? sqrt4(max5(0, shin * shin - dz2 * dz2)) : shin;
      C.set(planar * sin6(tilt), planar * cos6(tilt), dz2).add(D);
      const reach2 = a.distanceTo(b) + b.distanceTo(c0);
      if (fore && diveMix) {
        const pinch = (0.391 - 0.027 * smooth(0.902, 1.12, f)) * H - A.y + C.y;
        A.y += 0.5 * (pinch + sqrt4(pinch * pinch + H * H * 4e-3)) * diveMix;
      }
      if (fore && spanning) {
        const compression = smooth(0.914, 1.241, f) * (1 - smooth(1.426, 1.937, f));
        const pinch = 0.366 * H - A.y + C.y;
        A.y += 0.5 * (pinch + sqrt4(pinch * pinch + H * H * 31e-4)) * compression;
      }
      if (fore && !ursine && (running || vault)) {
        const pinch = (vault ? 0.075 + 0.26 * smooth(22, 40, tick) : rac ? 0.326 : 0.219) * H - A.y + C.y;
        A.y += 0.5 * (pinch + sqrt4(pinch * pinch + H * H * 31e-4)) * (vault ? leap2 : weight);
      }
      if (washing && i === 1) {
        A.copy(armA);
        B.copy(armB);
        C.copy(armC);
      } else if (ursine && fore && weight > 0) {
        bearFore(ursine, i === 0, loadPhase, free, weight, legs[i], A, B, C, D);
      } else {
        extend(A, C, D, reach2, shin);
        elbow(
          a,
          b,
          c0,
          A,
          C,
          B,
          fore,
          side2,
          0.51 * rest,
          groom && i === 1,
          !!gait2 || vault || mousing || spanning || !fore && !!(rest || restPose),
          recline && i === 2 ? 0.704 * restPose.gather : 0
        );
        if (paw && B.y + h < H * (persian ? 0.209 : 0.169)) {
          const phase4 = smooth(0, 0.154, paw);
          axis.subVectors(C, A).normalize();
          hinge.subVectors(B, A).projectOnPlane(axis);
          const radius2 = hinge.length();
          temp.copy(B).sub(hinge);
          const y = sqrt4(max5(1e-8, 1 - axis.y * axis.y));
          const elbowY = -h + H * (persian ? 0.166 : 0.127);
          const height = clamp((greater(elbowY, B.y, 0.041 * H) - temp.y) / y, -0.998 * radius2, 0.998 * radius2);
          target.set(0, 1, 0).projectOnPlane(axis).normalize();
          sideAxis.crossVectors(axis, target);
          target.multiplyScalar(height).addScaledVector(sideAxis, side2 * sqrt4(max5(0, radius2 * radius2 - height * height)));
          hinge.lerp(target, phase4).setLength(radius2);
          B.copy(temp).add(hinge);
        }
      }
      if (gait2 && !fore && B.y > A.y - 0.317 * H) {
        const dz3 = B.z - A.z;
        const reach3 = a.distanceTo(b);
        const drop2 = min2(0.59 * reach3, H * (feline ? 0.181 : 0.216));
        const strength = smooth(0.317 * H, drop2 - 0.074 * H, A.y - B.y);
        target.set(sqrt4(max5(0, reach3 * reach3 - dz3 * dz3 - drop2 * drop2)), -drop2, dz3).add(A);
        elbow(b, c0, d, target, D, temp2, true, side2, 0, false, true);
        if (temp2.y > D.y) {
          C.lerp(temp2, strength * smooth(0, 0.098 * H, temp2.y - D.y));
          C.sub(D).setLength(shin).add(D);
          elbow(a, b, c0, A, C, B, false, side2, 0, false, true);
        }
      }
      if (skin.length >= 38) {
        const top = fore ? chest : hips;
        const root = fore ? rib : hip;
        const shoulder = axis.subVectors(A, fore ? rib : hip).sub(temp.subVectors(a, top));
        shoulder.multiplyScalar(0.419).add(root);
        const swing = Math.atan2(B.x - A.x, A.y - B.y) - Math.atan2(b.x - a.x, a.y - b.y);
        delta(34 + i, top, shoulder, stepping && !fore ? 0.684 * pelvicRoll : 0, fore ? -twist : pelvicYaw, 0.741 * slope3 + (fore && approach ? 0.166 : 0.36) * swing);
      }
      segment(id, a, b, A, B);
      segment(id + 1, b, c0, B, C);
      segment(id + 2, c0, d, C, D);
      target.copy(pad.bindToe).applyMatrix4(skin[id + 3]);
      offset(pad.toe, pose, target.x, target.y, target.z);
      if (bear || key === "raccoon") pad.toeDown = planted;
      pad.planted = planted && !(pivot3 && roll);
    }
    return pose;
  };
}

// ../../maxliebscher/animajs/src/twilight.js
import { Matrix4 as Matrix417, Vector2 as Vector29, Vector3 as Vector322 } from "three";

// ../../maxliebscher/animajs/src/litter.js
import { Matrix4 as Matrix416, Vector3 as Vector321 } from "three";

// ../../maxliebscher/animajs/src/litter-tracks.js
var travel = [
  [-8, -8, -21, -22, -14, 9, 7],
  [-19, -19, -30, -23, -7, 11, -2],
  [-30, -29, -33, -17, 4, 11, -8],
  [-40, -37, -25, -2, 18, 11, -8],
  [-43, -38, -12, 17, 28, 10, -2],
  [-30, -30, 3, 31, 30, 8, 3],
  [-12, -16, 16, 34, 23, -1, -3],
  [4, -1, 25, 27, 12, -13, -13],
  [22, 14, 25, 17, 0, -22, -19],
  [36, 27, 22, 7, -10, -25, -15],
  [41, 36, 19, -2, -17, -19, -7],
  [35, 34, 13, -8, -18, -10, 3],
  [25, 28, 8, -11, -15, 0, 12],
  [15, 23, 3, -12, -11, 8, 18],
  [7, 13, -4, -16, -11, 12, 20],
  [0, 3, -12, -20, -14, 11, 15]
];
var trail = [[11], [8], [24], [30], [25], [11], [-5], [-12], [-28], [-30], [-28], [-20], [-11], [-5], [1], [8]];
var crawlPeriod = 162 * 1.001 / 30;
var advance = 0.185;
function litterPath(x) {
  return 1e-3 * readTrack(trail, mod(x / 1.12, 1), 0, true);
}
function peristalsis(clock, keys, stations) {
  const u = mod(clock, 1);
  for (let i = 0; i < 7; i++) keys[i] = 1e-3 * readTrack(travel, u, i, true);
  const n2 = stations.length - 1;
  for (let i = 0; i <= n2; i++) {
    const p = 6 * i / n2, j = Math.min(5, Math.floor(p)), f = p - j;
    const a = keys[j ? j - 1 : 0], b = keys[j], c = keys[j + 1], d = keys[Math.min(6, j + 2)];
    stations[i] = 0.923 * (i / n2 - 0.5) + b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
}
var traverse2 = [
  [0, 0, 0, 121, -114, -321, -139, 0],
  [53, 21, -28, 112, -87, -277, -98, -12],
  [90, 31, -161, 169, -142, -419, -217, -36],
  [172, 23, -323, 209, -161, -490, -331, -5],
  [256, 38, -295, 161, -99, -380, -249, 29],
  [313, 74, -61, 52, 31, -101, 51, 64],
  [384, 88, -106, 94, -18, -136, 42, 77],
  [415, 82, -211, 127, -64, -221, -39, -1],
  [470, 95, -214, 119, -58, -242, -32, -48],
  [552, 94, -346, 177, -105, -327, -141, -8],
  [549, 113, -216, 114, -32, -189, -11, -7],
  [537, 151, 140, 10, 117, 129, 360, 0],
  [513, 186, 449, -22, 198, 383, 683, -8],
  [519, 251, 666, -18, 230, 533, 852, 14],
  [533, 302, 543, 83, 83, 323, 675, 3],
  [571, 326, 327, 138, -30, 42, 391, -84],
  [607, 333, 165, 164, -91, -166, 152, -87]
];
var arch = [
  [111],
  [180],
  [217],
  [316],
  [397],
  [462],
  [502],
  [527],
  [506],
  [452],
  [462],
  [434],
  [357],
  [295],
  [336],
  [435],
  [490]
];
function glowTrace(u, lane) {
  return 1e-3 * (lane === 8 ? readTrack(arch, u, 0) : readTrack(traverse2, u, lane));
}
var legArc = [[93], [77], [52], [25], [0], [-13], [-32], [-54], [-76], [-89], [-54], [46]];
function glowStep(u) {
  return 0.01 * readTrack(legArc, u, 0, true);
}

// ../../maxliebscher/animajs/src/litter.js
var anchor = (model, name) => {
  const point2 = model.anchors?.[name];
  if (!Array.isArray(point2) || point2.length !== 3 || !point2.every(Number.isFinite)) {
    throw new TypeError("Missing litter anchor: " + name);
  }
  return point2;
};
var partMap = (model) => new Map(model.parts.map((part) => [part.part, part]));
function makeEarthworm({ model, ground: ground2, phase: phase3 }) {
  const part = partMap(model), length = model.span;
  if (part.get("rings")?.copies !== 19 || part.get("clitellum")?.copies !== 3 || !part.has("head") || !part.has("body")) throw new TypeError("Invalid earthworm model parts");
  const count = 24, pitch = length / count, radius = 0.41;
  const keys = new Float64Array(7), along = new Float64Array(count + 1);
  const matrices = Array.from({ length: count }, () => new Matrix416());
  const joints = Array.from({ length: count + 1 }, makeFrame);
  const widths = new Float64Array(count + 1);
  const transforms = {
    body: matrices[0],
    rings: [...matrices.slice(1, 16), ...matrices.slice(19, 23)],
    clitellum: matrices.slice(16, 19),
    head: matrices[23]
  };
  const pose = { ...makeFrame(), seconds: 0, phase: phase3, flight: 0, bank: 0, pitch: 0, transforms };
  const groundFrame = makeFrame(), direction = makeFrame(), scale = new Vector321();
  const hanging = new Vector321();
  const forward = new Vector321(), up = new Vector321(), position = new Vector321(), inverse = new Matrix416();
  return (frame) => {
    const t = pose.seconds = frame.seconds;
    if (!Number.isFinite(t)) throw new TypeError("Expected finite frame seconds");
    const clock = t / crawlPeriod + phase3 / TAU, travel3 = t * advance / crawlPeriod;
    const turn = travel3 * length / radius + phase3;
    peristalsis(clock, keys, along);
    const lifted = frame.suspension ?? 0;
    const cs = Math.cos(turn), sn = Math.sin(turn);
    ground2.sample(radius * sn, radius * (1 - cs), t, groundFrame);
    forward.copy(groundFrame.forward).multiplyScalar(cs).addScaledVector(groundFrame.across, sn);
    orient(pose, groundFrame.up, forward);
    pose.position.copy(groundFrame.position).addScaledVector(pose.up, -model.foot);
    inverse.makeBasis(pose.forward, pose.up, pose.across).setPosition(pose.position).invert();
    for (let i = 0; i <= count; i++) {
      const u = i / count, arc = along[i], before = Math.max(0, i - 1), after = Math.min(count, i + 1);
      const elongation = (along[after] - along[before]) * count / (after - before);
      const wiggle = length * litterPath(travel3 + arc + 0.462);
      const a = turn + arc * length / radius, r = radius - wiggle;
      const at2 = joints[i];
      ground2.sample(r * Math.sin(a), radius - r * Math.cos(a), t, at2);
      widths[i] = Math.sqrt(0.923 / elongation) * (0.683 + 0.317 * smooth(0, 0.24, u)) * (1 - 0.193 * smooth(0.82, 1, u));
      at2.position.addScaledVector(at2.up, -model.foot * widths[i] * (i >= 16 && i <= 19 ? 1.084 : 1));
      if (lifted > 0) {
        const s = (u - 0.5) * length * 0.946, k = lifted * 10.8 / length;
        const across = Math.asinh(k * s) / k, drop = (1 - Math.hypot(1, k * s)) / k;
        const sway = s * 0.124 * Math.sin(12.76 * t + phase3 + 4.4 * u);
        hanging.copy(pose.position).addScaledVector(pose.forward, across).addScaledVector(pose.up, drop).addScaledVector(pose.across, sway);
        at2.position.lerp(hanging, Math.min(1, lifted * 2.7));
      }
    }
    for (let i = 0; i < count; i++) {
      const a = joints[i], b = joints[i + 1];
      forward.subVectors(b.position, a.position);
      up.addVectors(a.up, b.up).normalize();
      up.projectOnPlane(forward).normalize();
      orient(direction, up, forward);
      position.lerpVectors(a.position, b.position, 0.5);
      const width = (widths[i] + widths[i + 1]) * 0.5;
      scale.set(forward.length() / pitch, width, width);
      matrices[i].makeBasis(direction.forward, direction.up, direction.across).scale(scale).setPosition(position).premultiply(inverse);
    }
    const stretch2 = (along[count] - along[count - 4]) * 6;
    pose.state = stretch2 > 0.951 ? "lengthen" : stretch2 < 0.896 ? "pull" : "rest";
    pose.action = pose.state === "lengthen" ? "Lengthening" : pose.state === "pull" ? "Pulling" : "Holding";
    return pose;
  };
}
function canSignal({ hour, sunrise = 6, sunset = 19, artificialLight, weather }) {
  return !artificialLight && weather !== "rain" && (hour == null || hour >= sunset || hour < sunrise);
}
function makeGlowworm({ model, ground: ground2, phase: phase3 }) {
  const part = partMap(model);
  if (part.get("rings")?.copies !== 9 || part.get("legs")?.copies !== 6 || part.get("antennae")?.copies !== 2 || !part.has("head") || !part.has("lantern")) {
    throw new TypeError("Invalid glow-worm model parts");
  }
  const rings = Array.from({ length: 9 }, () => new Matrix416());
  const legs = Array.from({ length: 6 }, () => new Matrix416());
  const antennae = Array.from({ length: 2 }, () => new Matrix416());
  const body = new Matrix416(), head = new Matrix416(), lantern = new Matrix416();
  const pose = {
    ...makeFrame(),
    seconds: 0,
    phase: phase3,
    flight: 0,
    bank: 0,
    pitch: 0,
    glow: 1,
    transforms: { body, head, lantern, legs, antennae, rings }
  };
  const base = makeFrame(), heading = new Vector321(), temp = new Matrix416(), scale = new Vector321();
  const headAt = part.get("head").pivot;
  const legAt = legs.map((_, i) => anchor(model, "leg" + i));
  const antennaAt = antennae.map((_, i) => anchor(model, "antenna" + i));
  const step2 = TAU / 8, halfCot = 0.5 / Math.tan(step2 * 0.5);
  const ox = 0.333 * halfCot - 0.607 * 0.5, oz = -0.607 * halfCot - 0.333 * 0.5;
  const headLocal = new Matrix416();
  return (frame) => {
    const t = pose.seconds = frame.seconds;
    if (!Number.isFinite(t)) throw new TypeError("Expected finite frame seconds");
    const clock = t + 15.8 * phase3 / TAU, lap = Math.floor(clock / 15.8), local = clock - lap * 15.8;
    const u = Math.max(0, Math.min(1, (local - 3.74) / 8.32));
    const move = smooth(0, 0.086, u) * (1 - smooth(0.91, 1, u));
    const turn = lap * step2, cs = Math.cos(turn), sn = Math.sin(turn);
    const forward = ox + glowTrace(u, 0), across = oz + glowTrace(u, 1);
    const a = turn + glowTrace(u, 2) + (step2 - 0.165) * smooth(0.58, 1, u);
    ground2.sample(model.span * (cs * forward - sn * across), model.span * (cs * across + sn * forward), t, base);
    heading.copy(base.forward).multiplyScalar(Math.cos(a)).addScaledVector(base.across, Math.sin(a));
    orient(pose, base.up, heading);
    pose.position.copy(base.position).addScaledVector(base.up, -model.foot);
    const nod = Math.sin(t * 1.36 + phase3);
    pose.state = move < 0.15 ? "glow" : "creep";
    pose.glow = canSignal(frame) ? 1 : 0;
    pose.action = pose.state === "glow" ? pose.glow ? "Holding a steady glow" : "Resting" : "Creeping";
    const neck = move * (glowTrace(u, 3) - 0.082);
    head.makeRotationY(neck).multiply(temp.makeRotationZ(0.073 * nod)).setPosition(headAt);
    headLocal.copy(head).multiply(temp.makeTranslation(-headAt.x, -headAt.y, -headAt.z));
    const near = glowTrace(u, 4), mid = glowTrace(u, 5), tail = glowTrace(u, 6);
    const pitch = 208e-5 * (1 + move * 0.72 * glowTrace(u, 7)), arch2 = glowTrace(u, 8);
    let x = 61e-4, y = 0, z = 0;
    for (let i = 0; i < 9; i++) {
      const bend = (1.03 + 0.162 * nod) * (1 - move) * smooth(3.21, 8, i) + move * (arch2 * (0.5 - i / 8) + 0.06 * smooth(0, 8, i));
      const trail3 = near + (mid - near) * smooth(0, 4, i) + (tail - mid) * smooth(4, 8, i);
      const yaw = move * trail3 + (1 - move) * 0.098 * Math.cos(0.476 * i - 0.89 * t + phase3) * smooth(0, 6, i);
      const dx = -pitch * Math.cos(bend) * Math.cos(yaw), dy = pitch * Math.sin(bend), dz = pitch * Math.sin(yaw) * Math.cos(bend);
      const taper = 1 - 0.297 * smooth(4, 8, i);
      if (i === 8) lantern.makeRotationY(yaw).multiply(temp.makeRotationZ(-bend)).setPosition(x, y, z);
      rings[i].makeRotationY(yaw).multiply(temp.makeRotationZ(-bend)).scale(scale.set(pitch / 208e-5, 0.966 * taper, taper)).setPosition(x + dx / 2, y + dy / 2, z + dz / 2);
      x += dx;
      y += dy;
      z += dz;
    }
    if (!pose.glow) lantern.scale(scale.setScalar(0.024));
    for (let i = 0; i < 6; i++) {
      const side2 = i % 2 ? 1 : -1, pair = Math.floor(i / 2);
      const cycle2 = mod((u * 208 - 30) / 42 - (pair === 1 ? 0.36 : pair === 2 ? 0.029 : 0) + (side2 < 0 ? 0.5 : 0), 1);
      const lift = move * smooth(0.744, 0.87, cycle2) * (1 - smooth(0.87, 1, cycle2));
      const angle = (side2 < 0 ? Math.PI : 0) + side2 * (0.452 * (1 - pair) + 0.546 * glowStep(cycle2) * move) - 0.316;
      legs[i].makeRotationY(angle).multiply(temp.makeRotationX(-0.174 * lift)).setPosition(...legAt[i]);
    }
    for (let i = 0; i < 2; i++) {
      const side2 = i ? 1 : -1;
      antennae[i].makeRotationY(-side2 * (0.53 + 0.115 * Math.sin(1.33 * t + phase3 + side2))).multiply(temp.makeRotationZ(0.142 * Math.sin(1.8 * t + phase3 + i))).setPosition(...antennaAt[i]).premultiply(headLocal);
    }
    return pose;
  };
}
function makeLitter({ model, ground: ground2, phase: phase3 = 0 } = {}) {
  if (!model || !["earthworm", "glow-worm"].includes(model.key) || !Array.isArray(model.parts) || !Number.isFinite(model.foot) || !(model.span > 0) || !Number.isFinite(phase3) || typeof ground2?.sample !== "function") {
    throw new TypeError("Expected an earthworm or glow-worm model and a sampled ground surface");
  }
  return model.key === "earthworm" ? makeEarthworm({ model, ground: ground2, phase: phase3 }) : makeGlowworm({ model, ground: ground2, phase: phase3 });
}

// ../../maxliebscher/animajs/src/twilight.js
var wingBeat = [
  [-710, -242, -73, -27, -31, -46, 195, -68, -31, 312, 225, -5],
  [-568, -269, -58, 0, -9, -40, 111, -48, -17, 198, 168, -2],
  [-432, -253, -45, 36, 17, -26, 78, -32, -7, 133, 121, -1],
  [-297, -201, -39, 69, 58, -27, 50, -16, -4, 93, 85, -1],
  [-136, -115, -44, 110, 116, -61, 12, -2, -11, 73, 63, -1],
  [-31, -48, -55, 141, 190, -98, -5, -37, -26, 109, 72, -3],
  [1, -20, -77, 177, 318, -137, 18, -131, -52, 231, 143, -7],
  [-51, -26, -105, 217, 527, -173, 76, -228, -86, 435, 302, -10],
  [-187, -41, -118, 227, 799, -189, 141, -268, -118, 656, 511, -9],
  [-347, -47, -99, 206, 990, -156, 228, -227, -122, 780, 620, -3],
  [-489, -55, -64, 171, 990, -67, 372, -145, -102, 780, 620, 4],
  [-628, -118, -35, 117, 990, -17, 473, -69, -80, 780, 620, 8],
  [-770, -203, -20, 52, 990, -8, 518, -27, -69, 780, 620, 8],
  [-933, -236, -26, -16, 699, 19, 591, -31, -73, 780, 620, -1],
  [-998, -144, -64, -34, 270, 11, 591, -58, -75, 766, 553, -10],
  [-960, -102, -93, -44, 45, -22, 480, -85, -69, 641, 416, -12],
  [-845, -175, -89, -40, -31, -43, 326, -84, -50, 468, 304, -9]
];
var batBeat = (t, phase3) => TAU * (120 / 16.78) * t + phase3 + 0.224 * Math.sin(3.42 * t);
function makeBat(model, pose) {
  const anchors = model.anchors;
  const { sin: sin13, cos: cos13 } = Math;
  const skin = pose.skin = Array.from({ length: anchors.skin }, () => new Matrix417());
  const { delta } = solver(skin), v7 = (arr) => new Vector322().fromArray(arr);
  const arms = anchors.arms.map((a) => a.map(v7)), ears = anchors.ears.map(v7), head = v7(anchors.head), tail = v7(anchors.tail);
  const angles = new Float64Array(12);
  pose.transforms = { body: new Matrix417() };
  return function bat(t, phase3) {
    const beat = batBeat(t, phase3), u = beat / TAU;
    const glide = (0.5 + 0.5 * sin13(2.894 * t + phase3)) ** 9;
    const amp = 1 - 0.764 * glide;
    for (let i = 0; i < 12; i++) angles[i] = 1e-3 * amp * readTrack(wingBeat, u - Math.floor(u), i, true);
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1, id = i ? 9 : 4;
      const [a, b, c, d, ankle] = arms[i];
      delta(id, a, a, s * angles[0] + 0.172 * pose.bank, s * angles[1], angles[2]);
      delta(id + 1, b, b, s * angles[3], s * angles[4], angles[5]).premultiply(skin[id]);
      delta(id + 2, c, c, s * angles[6], s * angles[7], angles[8]).premultiply(skin[id + 1]);
      delta(id + 3, d, d, s * angles[9], s * angles[10], angles[11]).premultiply(skin[id + 2]);
      delta(id + 4, ankle, ankle, -s * 0.068 * amp * cos13(beat), 0.12 * pose.bank, 0.171 * amp * cos13(beat - 1.67));
    }
    delta(14, tail, tail, 0, 0.304 * pose.bank, 0.112 * amp * cos13(beat - 1.67));
    delta(1, head, head, -0.36 * pose.bank, 0.182 * sin13(t * 3.94 + phase3), -0.152 - 0.31 * pose.pitch);
    for (let i = 0; i < 2; i++) delta(
      2 + i,
      ears[i],
      ears[i],
      0.081 * cos13(4.54 * t + i),
      0.132 * sin13(t * 8.14 + i * 2.7),
      0.11 + 0.082 * sin13(beat - i)
    ).premultiply(skin[1]);
    pose.state = glide > 0.49 ? "glide" : Math.abs(pose.bank) > 0.26 ? "turn" : "hawking";
    pose.action = pose.state === "glide" ? "Gliding" : pose.state === "turn" ? "Banking" : "Hunting in flight";
  };
}
function makeGnat(model, pose, midge) {
  const trace = flightTrace(model), swing = new Vector322();
  const pivots = Object.fromEntries(model.parts.map((p) => [p.part, p.pivot]));
  const m = pose.transforms = Object.fromEntries(model.parts.map((p) => [p.part, new Matrix417().setPosition(p.pivot)]));
  const temp = new Matrix417();
  return function gnat2(t, phase3) {
    const beat = TAU * t * (midge ? 8.23 : 9.11) + phase3;
    wingMotion(swing, trace, beat, false);
    for (const s of [-1, 1]) {
      const side2 = s < 0 ? "L" : "R", wing = "silkwing" + side2, legs = "legs" + side2, plume = "plume" + side2;
      m[wing].makeRotationX(-s * (0.1 + 0.788 * swing.x)).multiply(temp.makeRotationY(s * (swing.y - 0.151))).multiply(temp.makeRotationZ(1.19 * swing.z)).setPosition(pivots[wing]);
      m[legs].makeRotationZ(-0.287 + 0.124 * Math.sin(5.683 * t + s + phase3)).multiply(temp.makeRotationX(s * 0.072 * Math.cos(4.02 * t + s))).setPosition(pivots[legs]);
      m[plume].makeRotationY(s * 0.201 * Math.cos(4.12 * t + phase3)).multiply(temp.makeRotationZ(0.114 * Math.sin(6.642 * t + s))).setPosition(pivots[plume]);
    }
    m.abdomen.makeRotationZ((midge ? 0.087 : 0.32) + 0.085 * Math.cos(5.783 * t + phase3)).multiply(temp.makeRotationY(0.112 * Math.sin(3.91 * t))).setPosition(pivots.abdomen);
    pose.state = "swarm";
    pose.action = midge ? "Swarming" : "Circling";
  };
}
function makeFlyingGlowWorm(model, pose) {
  const pivots = Object.fromEntries(model.parts.map((p) => [p.part, p.pivot]));
  const m = pose.transforms = Object.fromEntries(model.parts.map((p) => [p.part, new Matrix417().setPosition(p.pivot)]));
  const sides = [-1, 1].map((s) => {
    const side2 = s < 0 ? "L" : "R";
    return { s, wing: "silkwing" + side2, cover: "elytron" + side2, legs: "legs" + side2 };
  });
  const tmp = new Matrix417(), extent = new Vector322(), delta = pivots.lantern.clone().sub(pivots.abdomen);
  return function signal(t, phase3, input) {
    const { sin: sin13, cos: cos13 } = Math;
    const beat = TAU * 7.46 * t + phase3 + 0.347 * sin13(3.43 * t + phase3);
    const stroke2 = sin13(beat - 0.093 * cos13(beat)), fold = cos13(beat);
    const open = pose.flight = input.wingOpen ?? 1;
    const coverLift = smooth(0.03, 0.61, open), unfold = smooth(0.22, 0.91, open);
    for (const { s, wing, cover, legs } of sides) {
      m[cover].makeRotationZ((-0.658 - 0.036 * sin13(t * 4.31 + phase3 + s)) * coverLift).multiply(tmp.makeRotationY(s * (0.313 + 0.021 * stroke2) * coverLift)).setPosition(pivots[cover]);
      m[wing].makeRotationX((-s * (0.093 + 0.865 * stroke2) - 0.21 * pose.bank) * unfold).multiply(tmp.makeRotationY(s * (-1.056 + (1.453 + 0.226 * fold) * unfold))).multiply(tmp.makeRotationZ((0.562 * fold - 0.089 * stroke2) * unfold)).scale(extent.setScalar(0.024 + 0.976 * unfold)).setPosition(pivots[wing]);
      m[legs].makeRotationZ(0.074 + 0.111 * cos13(3.48 * t + s + phase3)).multiply(tmp.makeRotationX(s * 0.079 * sin13(3.32 * t + phase3))).setPosition(pivots[legs]);
    }
    const raise = (0.221 + 0.081 * sin13(2.42 * t + phase3)) * open;
    m.abdomen.makeRotationZ(raise).multiply(tmp.makeRotationY(0.066 * sin13(t * 2.7 + phase3))).setPosition(pivots.abdomen);
    const cycle2 = t * 0.44 + phase3 / TAU + 0.021 * sin13(t * 2.3 + phase3);
    const u = cycle2 - Math.floor(cycle2);
    const dark = smooth(0.192, 0.225, u) * (1 - smooth(0.249, 0.282, u)) + smooth(0.779, 0.81, u) * (1 - smooth(0.825, 0.851, u));
    pose.glow = canSignal(input) && open > 0.4 ? (0.949 + 0.045 * sin13(t * 2.1 + phase3)) * (1 - dark) : 0;
    const light = 0.024 + 0.976 * pose.glow;
    m.lantern.makeScale(light, light, light).setPosition(delta).premultiply(m.abdomen);
    pose.state = "signal";
    pose.action = open < 0.4 ? "Resting" : pose.glow > 0.12 ? "Signalling in flight" : "Searching in flight";
  };
}
function makeTwilight({ model, water: water3, ground: ground2, phase: phase3 = 0, path: path2 } = {}) {
  const surface = ground2 ?? water3 ?? makeSurface();
  const bat = model.key === "common-pipistrelle", midge = model.key === "common-midge";
  const beetle = model.key === "lesser-glow-worm";
  const pose = Object.assign(makeFrame(), { phase: phase3, flight: 1, pitch: 0, bank: 0 });
  const animate = bat ? makeBat(model, pose) : beetle ? makeFlyingGlowWorm(model, pose) : makeGnat(model, pose, midge);
  const here = new Vector29(), before = here.clone(), after = here.clone(), front2 = new Vector322();
  const centre = makeFrame(), frame = makeFrame();
  function curve(t, out) {
    if (path2) {
      path2(t, out);
      return;
    }
    if (beetle) {
      const a2 = phase3 + t * 1.737 + 0.085 * Math.sin(2.62 * t + phase3);
      out.set(0.221 * Math.sin(a2), 0.193 * Math.cos(a2) + 0.019 * Math.sin(a2 * 2.38));
      return;
    }
    const a = phase3 + t * (bat ? 1.54 : 1.04);
    const r = bat ? 0.843 : 0.026;
    out.set(r * Math.sin(a), r * (0.48 * Math.sin(a * 2 + 0.51) + 0.152 * Math.sin(a * 2.62)));
  }
  return function sample2(input) {
    const t = input.seconds;
    curve(t, here);
    curve(t - 8e-3, before);
    curve(t + 8e-3, after);
    surface.sample(here.x, here.y, t, centre);
    if (!surface.center && surface.frame) orient(frame, surface.frame.up, surface.frame.forward);
    else orient(frame, centre.up, centre.forward);
    const rise2 = beetle ? 0.129 + 0.027 * Math.sin(1.54 * t + phase3) + 39e-4 * Math.sin(6.11 * t) : bat ? 0.816 + 0.113 * Math.sin(t * 3.481 + phase3) + 37e-4 * Math.cos(batBeat(t, phase3) - 1.41) : 0.082 + 59e-4 * Math.sin(3.453 * t + phase3) + 12e-4 * Math.sin(6.142 * t);
    front2.copy(frame.forward).multiplyScalar(after.x - before.x).addScaledVector(frame.across, after.y - before.y);
    orient(pose, frame.up, front2);
    offset(pose.position, { ...frame, position: centre.position }, 0, rise2, 0);
    pose.seconds = t;
    pose.pitch = input.pitch ?? (beetle ? 0.087 + 0.102 * Math.cos(1.54 * t + phase3) : bat ? 0.187 * Math.cos(3.481 * t + phase3) : 0.07 + 0.219 * Math.sin(2.262 * t + phase3));
    pose.bank = input.bank ?? (beetle ? 0.156 + 0.083 * Math.sin(2.96 * t + phase3) : bat ? 0.48 * Math.sin(1.54 * t + phase3 + 0.36) : 0.18 * Math.sin(t * 3.827 + phase3));
    animate(t, phase3, input);
    return pose;
  };
}

// ../../maxliebscher/animajs/src/freshwater.js
import { Matrix4 as Matrix418, Quaternion as Quaternion6, Vector2 as Vector210, Vector3 as Vector323 } from "three";

// ../../maxliebscher/animajs/src/freshwater-tracks.js
var stroke = [
  [26, -8, 3, 129, 512, 1e3],
  [56, -15, -26, 50, 323, 926],
  [83, -16, -74, -28, 114, 664],
  [93, -5, -107, -129, -79, 307],
  [89, 11, -115, -224, -272, -53],
  [57, 28, -99, -312, -464, -376],
  [18, 43, -63, -363, -640, -646],
  [-26, 49, -11, -339, -730, -848],
  [-73, 31, 72, -220, -661, -910],
  [-61, -6, 87, -25, -399, -784],
  [-35, -12, 58, 125, -61, -483],
  [-40, -1, 48, 202, 195, -162],
  [-67, -7, 66, 258, 352, 9],
  [-74, -28, 79, 315, 506, 135],
  [-44, -36, 59, 320, 649, 425],
  [-2, -25, 25, 240, 655, 795]
];
function swimBend(u, link) {
  return 1e-3 * readTrack(stroke, u, link, true);
}
var fan = [[82], [81], [83], [93], [100], [105], [111], [112]];
function scull(u) {
  return clamp((readTrack(fan, u, 0, true) - 81) / 31);
}
var hover = [[-158], [-188], [-174], [-162], [-147], [-125], [-118], [-122], [-124], [-104], [-86], [-91], [-79]];
var dip = [[-79], [-142], [-226], [-333], [-433], [-467], [-499], [-517], [-531], [-552], [-560], [-558], [-563]];
function sticklePitch(t, stationary) {
  const at2 = mod(t + 2.06, 5.9);
  const angle = at2 < 2.64 ? readTrack(hover, at2 / 2.64, 0) : stationary ? -79 - 79 * smooth(2.64, 5.9, at2) : at2 < 4.32 ? readTrack(dip, (at2 - 2.64) / 1.68, 0) : -563 + 405 * smooth(4.32, 5.9, at2);
  const pitch = (angle + 126) * 1e-3;
  return pitch - 0.23 * Math.min(0, pitch + 0.062);
}

// ../../maxliebscher/animajs/src/freshwater.js
var rigs = {
  roach: { bones: 8, route: 0.24, depth: 0.55, amplitude: 0.32, beat: 2.45 },
  stickleback: { bones: 13, route: 0.39, depth: 0.58, amplitude: 0.43, beat: 5.7 }
};
var X3 = new Vector323(1, 0, 0);
var Y2 = new Vector323(0, 1, 0);
var Z3 = new Vector323(0, 0, 1);
var bends = [0, 0.18, 0.41, 0.63, 0.87, 1];
var sways = [-0.18, 0.24, 0.39, 0.55, 0.73, 1];
function fromPath(path2, t, out) {
  const result = path2(t, out);
  if (result?.isVector2) out.copy(result);
  else if (Array.isArray(result)) out.set(result[0], result[1]);
  return out;
}
function dart(t, phase3) {
  const at2 = mod(t + phase3 * 0.47, 5.9);
  return smooth(0.58, 0.82, at2) * (1 - smooth(1.02, 1.31, at2));
}
function makeFreshwater({ model, water: water3, ground: ground2, phase: phase3 = 0, path: path2 } = {}) {
  const spec = rigs[model?.key];
  if (!spec || !Number.isFinite(phase3) || !(model.span > 0) || !Number.isFinite(model.foot) || model.anchors?.skin !== spec.bones || model.anchors.spine?.length !== 6 || model.anchors.pectoral?.length !== 2 || model.key === "stickleback" && model.anchors?.dorsalRoots?.length !== 3)
    throw new TypeError("Expected a skinned freshwater fish and finite phase");
  if (path2 != null && typeof path2 !== "function") throw new TypeError("Expected path(seconds, outVector2)");
  const surface = water3?.sample ? water3 : ground2?.sample ? ground2 : makeSurface();
  const skin = Array.from({ length: spec.bones }, () => new Matrix418());
  const pose = { ...makeFrame(), phase: phase3, seconds: 0, uv: new Vector210(), skin, state: "schooling", action: "Cruising", flight: 0, rise: 0, bank: 0, pitch: 0 };
  const base = makeFrame(), uv = new Vector210(), before = new Vector210(), after = new Vector210();
  const heading = new Vector323(), offset2 = new Vector323();
  const q = new Quaternion6(), sweep2 = new Quaternion6(), one = new Vector323(1, 1, 1);
  const roach = model.key === "roach", stick = spec.bones > 8;
  const rig = model.anchors;
  const pectoralPivots = rig.pectoral.map((p) => new Vector323(...p));
  const spinePivots = rig.spine.map((x) => new Vector323(x, 0, 0));
  const dorsalPivots = rig.dorsalRoots.map((p) => new Vector323(...p));
  const pelvicPivots = rig.pelvic.map((p) => new Vector323(...p));
  const angles = new Float64Array(6), local = new Matrix418();
  function fin(id, pivot3, axis, angle, yaw = 0, roll = 0) {
    let i = 0;
    while (i < 4 && pivot3.x < rig.spine[i + 1]) i++;
    const k = clamp((rig.spine[i] - pivot3.x) / (rig.spine[i] - rig.spine[i + 1]));
    const a = skin[i].elements, b = skin[i + 1].elements, e = local.elements;
    for (let j = 0; j < 16; j++) e[j] = a[j] + k * (b[j] - a[j]);
    writeBone(id, pivot3, axis, angle, yaw, roll).premultiply(local);
  }
  function writeBone(id, at2, axisVector, angle, yaw = 0, roll = 0) {
    const matrix = skin[id];
    q.setFromAxisAngle(axisVector, angle);
    if (yaw) q.premultiply(sweep2.setFromAxisAngle(Y2, yaw));
    if (roll) q.multiply(sweep2.setFromAxisAngle(X3, roll));
    offset2.copy(at2).applyQuaternion(q).negate().add(at2);
    return matrix.compose(offset2, q, one);
  }
  function route3(t, out) {
    if (path2) return fromPath(path2, t, out);
    const angle = t * spec.route + phase3;
    return out.set(0.15 * Math.cos(angle), 0.15 * Math.sin(angle));
  }
  return (frame) => {
    const seconds = frame?.seconds;
    if (!Number.isFinite(seconds)) throw new TypeError("Expected finite elapsed seconds");
    route3(seconds, uv);
    route3(seconds - 8e-3, before);
    route3(seconds + 8e-3, after);
    if (![uv.x, uv.y, before.x, before.y, after.x, after.y].every(Number.isFinite))
      throw new RangeError("Fish path must return finite metre coordinates");
    const dx = after.x - before.x, dz = after.y - before.y, speed = Math.hypot(dx, dz) / 0.016;
    const stationary = !!path2 && speed < 1e-3;
    const yaw = speed > 1e-5 ? Math.atan2(dz, dx) : frame.heading ?? phase3 * 0.18;
    let curvature = spec.route * 0.16;
    if (path2) {
      route3(seconds - 0.08, before);
      route3(seconds + 0.08, after);
      const ax = uv.x - before.x, az = uv.y - before.y, bx = after.x - uv.x, bz = after.y - uv.y;
      curvature = stationary ? 0 : Math.atan2(ax * bz - az * bx, ax * bx + az * bz);
    }
    surface.sample(uv.x, uv.y, seconds, base);
    heading.copy(base.forward).multiplyScalar(Math.cos(yaw)).addScaledVector(base.across, Math.sin(yaw));
    const darting = stick && !stationary ? dart(seconds, phase3) : 0;
    const cruise2 = clamp(speed / 0.055, 0.26, 1.38);
    const sway = Math.sin(seconds * TAU * (spec.beat * 0.27) + phase3) * 0.034;
    const pitch = stick ? sticklePitch(seconds + phase3 * 0.47, stationary) : 0.014 * Math.sin(seconds * TAU * 0.41 + phase3);
    const depth = -(model.span * spec.depth) + 28e-4 * Math.sin(seconds * 2.7 + phase3) + 18e-4 * Math.sin(seconds * 1.1 + phase3 * 0.5) + Math.min(0, pitch) * model.span * 0.37;
    pose.position.copy(base.position).addScaledVector(base.up, depth);
    pose.seconds = seconds;
    pose.uv.copy(uv);
    pose.rise = depth;
    pose.bank = clamp(-curvature * 2.1, -0.16, 0.16) + 0.028 * Math.sin(seconds * 1.8 + phase3);
    pose.pitch = pitch + 0.022 * Math.sin(seconds * 1.31 + phase3);
    orient(pose, base.up, heading);
    const beat = TAU * spec.beat * seconds + phase3, u = mod(beat / TAU, 1);
    const amp = spec.amplitude * (stationary ? 0.28 : 0.49 + 0.51 * cruise2) * (1 + 0.25 * darting);
    const turn = clamp(curvature * 0.71, -0.36, 0.36);
    for (let i = 0; i < 6; i++) angles[i] = sway * sways[i] + amp * swimBend(u, i) + turn * bends[i];
    writeBone(0, spinePivots[0], Y2, angles[0]);
    for (let i = 1; i < 6; i++) writeBone(i, spinePivots[i], Y2, angles[i] - angles[i - 1]).premultiply(skin[i - 1]);
    const pectoralHz = roach ? 1.55 : 3.125, pecBeat = TAU * pectoralHz * seconds + phase3;
    for (let side2 = 0; side2 < 2; side2++) {
      const sign = side2 === 0 ? 1 : -1;
      if (roach) {
        fin(6 + side2, pectoralPivots[side2], X3, sign * 0.2 * Math.sin(pecBeat + side2 * 0.12));
      } else {
        const cycle2 = mod(pecBeat / TAU + side2 * 0.019, 1), reach2 = scull(cycle2);
        const open = 1 - 0.76 * darting;
        fin(
          6 + side2,
          pectoralPivots[side2],
          Z3,
          (0.17 + 0.84 * reach2) * open,
          sign * (0.13 + 0.39 * scull(mod(cycle2 + 0.21, 1))) * open,
          sign * (0.09 - 0.28 * reach2) * open
        );
      }
    }
    if (stick) {
      for (let i = 0; i < 3; i++) {
        const index = 8 + i, pivot3 = dorsalPivots[i];
        fin(index, pivot3, Z3, 0.012 * Math.sin(beat * 0.39 + i * 0.14) + 0.49 * darting);
      }
      for (let i = 0; i < 2; i++) {
        const index = 11 + i, pivot3 = pelvicPivots[i];
        fin(index, pivot3, X3, (i === 0 ? 1 : -1) * (0.08 * Math.sin(pecBeat * 0.72 + i) + 0.1 * darting));
      }
    }
    if (stationary) {
      pose.state = stick ? "hovering" : "holding-position";
      pose.action = stick ? "Hovering" : "Holding position";
    } else if (darting > 0.44) {
      pose.state = "darting";
      pose.action = "Darting";
    } else if (Math.abs(curvature) > 0.22) {
      pose.state = "turning";
      pose.action = "Turning";
    } else {
      pose.state = "schooling";
      pose.action = "Cruising";
    }
    pose.speed = speed;
    pose.phase = phase3;
    pose.flight = 0;
    return pose;
  };
}

// ../../maxliebscher/animajs/src/gastropods.js
import { Matrix4 as Matrix419, Quaternion as Quaternion7, Vector2 as Vector211, Vector3 as Vector324 } from "three";

// ../../maxliebscher/animajs/src/mollusc-tracks.js
var roman = [
  [360, 332, -11, 18],
  [351, 328, -10, 16],
  [373, 316, -7, 12],
  [451, 277, -2, 11],
  [423, 274, 3, 8],
  [399, 273, 6, 8],
  [407, 234, 7, 8],
  [424, 236, 5, 0],
  [413, 255, 4, -5],
  [376, 255, 3, -2],
  [297, 275, 1, -4],
  [296, 281, 1, -8],
  [300, 295, 1, -11],
  [313, 282, 2, -14],
  [307, 308, -1, -18],
  [324, 357, -2, -19]
];
var arion = [
  [1426, 963, -12, -21],
  [1416, 1012, -10, -19],
  [1431, 1001, -9, -15],
  [1374, 970, -6, -11],
  [1351, 966, -3, -8],
  [1315, 907, -4, -3],
  [1299, 825, -5, 2],
  [1299, 810, -5, 6],
  [1291, 837, -3, 9],
  [1273, 867, 0, 12],
  [1233, 881, 0, 11],
  [1217, 923, 2, 12],
  [1143, 988, 10, 9],
  [1106, 1026, 15, 9],
  [1069, 1023, 16, 6],
  [1044, 1058, 13, 2]
];
var emerge = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [24, 0, 0, 0],
  [52, 0, 0, 0],
  [68, 0, 0, 0],
  [66, 0, 0, 0],
  [64, 17, 0, 0],
  [65, 31, 0, 0],
  [66, 43, 14, 0],
  [71, 57, 38, 12],
  [82, 63, 56, 35],
  [96, 82, 84, 66],
  [100, 88, 92, 81],
  [98, 90, 94, 93],
  [95, 83, 98, 94],
  [91, 82, 96, 98],
  [89, 91, 97, 96],
  [92, 92, 100, 94],
  [97, 98, 100, 99],
  [100, 100, 100, 100]
];
var recoil = [
  [0, 0],
  [2, 5],
  [26, 22],
  [29, 46],
  [100, 73],
  [109, 122],
  [169, 151],
  [189, 182],
  [192, 208],
  [196, 226],
  [198, 251],
  [200, 272]
];
function trailPhase(t, slug) {
  const k = mod(t / (slug ? 4.55 : 10.51), 2);
  return k < 1 ? k : 2 - k;
}
function feelerGuide(slug, phase3, lane) {
  return 1e-3 * readTrack(slug ? arion : roman, phase3, lane);
}
function emergeLength(phase3, index) {
  return clamp(0.01 * readTrack(emerge, phase3, index));
}
function slugRecoil(phase3, lane) {
  return Math.max(0, 1e-3 * readTrack(recoil, phase3, lane));
}

// ../../maxliebscher/animajs/src/gastropods.js
function makeGastropod({ model, ground: ground2 = makeSurface(), path: path2, phase: phase3 = 0 } = {}) {
  const { spine, tentacles, skin: size } = model.anchors;
  if (!spine?.length || tentacles?.length !== 4 || size !== spine.length + 5) throw new TypeError("Expected a gastropod rig");
  const slug = model.key === "red-slug";
  const skin = Array.from({ length: size }, () => new Matrix419());
  const { delta } = solver(skin);
  const pose = Object.assign(makeFrame(), { phase: phase3, skin, flight: 0, bank: 0, pitch: 0 });
  const base = makeFrame(), world = makeFrame(), inverse = new Matrix419(), basis = new Matrix419();
  const at2 = new Vector211(), before = at2.clone(), after = at2.clone();
  const current = new Vector324(), target = current.clone(), front2 = current.clone(), scale = current.clone();
  const q = new Quaternion7();
  const mantle = model.anchors.shellAperture ? new Vector324().fromArray(model.anchors.shellAperture) : null;
  const support = new Quaternion7(), seat = new Vector324();
  const pivots = tentacles.map((p) => new Vector324().fromArray(p));
  const points = spine.map((x) => new Vector324(x, 0, 0));
  function cursor(t, out) {
    if (path2) path2(t, out);
    else {
      const turn = t * (slug ? 0.049 : 0.029) + phase3;
      out.set(0.155 * Math.sin(turn), 0.155 * (1 - Math.cos(turn)));
    }
  }
  return function sample2(frame) {
    const t = frame.seconds, a = clamp(frame.alarm ?? 0);
    cursor(t, at2);
    cursor(t - 8e-3, before);
    cursor(t + 8e-3, after);
    if (!Number.isFinite(at2.x + at2.y + before.x + before.y + after.x + after.y + a)) throw new TypeError("Invalid glide");
    const yaw = before.distanceToSquared(after) > 1e-14 ? Math.atan2(after.y - before.y, after.x - before.x) : frame.heading ?? phase3;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    ground2.sample(at2.x, at2.y, t, base);
    front2.copy(base.forward).multiplyScalar(c).addScaledVector(base.across, s);
    orient(pose, base.up, front2);
    pose.position.copy(base.position);
    inverse.makeBasis(pose.forward, pose.up, pose.across).setPosition(pose.position).invert();
    pose.seconds = t;
    pose.alarm = a;
    pose.state = a > 0.42 ? "withdraw" : "glide";
    pose.action = a > 0.42 ? "Withdrawing" : "Gliding";
    const wave = TAU * t / (slug ? 1.981 : 2.536) + phase3;
    const n2 = spine.length, span = spine[n2 - 1] - spine[0];
    const search2 = trailPhase(t + phase3, slug);
    const advance2 = span * feelerGuide(slug, search2, 3) * (1 - a);
    const probe = span * feelerGuide(slug, search2, 2) * (1 - a);
    const recoil2 = slug && a ? span * slugRecoil(a, 0) : 0;
    const width = slug && a ? slugRecoil(a, 1) : 0;
    for (let i = 0; i < n2; i++) {
      const u = i / (n2 - 1), x = spine[i], f = wave - u * TAU * 1.382;
      const shrink = smooth(0.58, 1, u);
      const retract2 = slug ? recoil2 * (0.59 - u - 0.13 * shrink) : -0.018 * a * shrink;
      const reach2 = x + 798e-6 * Math.sin(f) + retract2 + advance2 * shrink;
      const lateral = probe * shrink + 176e-5 * Math.sin(1.462 * t - 3.77 * u + phase3) * (shrink * (1 - a) + (1 - u) ** 3);
      ground2.sample(at2.x + c * reach2 - s * lateral, at2.y + s * reach2 + c * lateral, t, world);
      front2.copy(world.forward).multiplyScalar(c).addScaledVector(world.across, s);
      orient(world, world.up, front2);
      basis.makeBasis(world.forward, world.up, world.across).setPosition(world.position).premultiply(inverse);
      target.setFromMatrixPosition(basis);
      q.setFromRotationMatrix(basis);
      scale.set(
        1,
        1 + 0.043 * Math.cos(f) - (slug ? 0.126 : 0.272) * a * shrink,
        1 + 0.039 * Math.cos(f + 0.46) + width * (0.4 + 0.58 * Math.sin(Math.PI * u))
      );
      current.copy(points[i]).multiply(scale).applyQuaternion(q);
      target.sub(current);
      skin[i].compose(target, q, scale);
    }
    if (mantle) {
      seat.set(0, 0, 0);
      for (let i = 5; i <= 9; i++) {
        skin[i].decompose(target, q, scale);
        support.slerp(q, 1 / (i - 4));
        seat.add(current.copy(mantle).applyMatrix4(skin[i]));
      }
      seat.multiplyScalar(0.2).sub(current.copy(mantle).applyQuaternion(support));
      skin[n2].makeRotationFromQuaternion(support).setPosition(seat);
    }
    for (let i = 0; i < 4; i++) {
      const point2 = pivots[i], sgn = i % 2 ? 1 : -1;
      const u = clamp((point2.x - spine[0]) / (spine.at(-1) - spine[0])) * (n2 - 1);
      const id = Math.min(n2 - 2, Math.floor(u));
      current.copy(point2).applyMatrix4(skin[id]);
      current.lerp(target.copy(point2).applyMatrix4(skin[id + 1]), u - id);
      const extended = slug ? 1 - smooth(i < 2 ? 0.04 : 0, i < 2 ? 0.74 : 0.53, a) : emergeLength(1 - a, i);
      const close2 = 0.069 + 0.931 * extended, eye2 = i < 2;
      const guide = feelerGuide(slug, search2, i % 2);
      const heading = slug ? 0.587 + 0.451 * guide : 0.123 + 0.771 * guide;
      const yaw2 = eye2 ? sgn * ((slug ? 0.54 : 0.64) - heading) : 0.137 * Math.cos(1.43 * t + phase3 + 2.831 * i);
      const raise = eye2 ? (slug ? -0.224 : -0.067) + 0.069 * Math.sin(1.233 * t + i * 2.712 + phase3) : 0.124 * Math.sin(1.233 * t + i * 2.712 + phase3);
      delta(
        n2 + 1 + i,
        point2,
        current,
        sgn * (0.049 * Math.sin(1.753 * t + i * 2.176 + phase3) + 0.13 * a),
        yaw2 * extended,
        raise - 0.32 * (1 - extended),
        scale.setScalar(close2)
      );
    }
    return pose;
  };
}

// ../../maxliebscher/animajs/src/woodland.js
import { Matrix4 as Matrix420, Vector2 as Vector212, Vector3 as Vector325 } from "three";

// ../../maxliebscher/animajs/src/meadow-tracks.js
var listen = [
  [0, 96, 0, 0],
  [6, 98, -3, 0],
  [66, 104, 2, 10],
  [208, 149, 27, 37],
  [347, 161, 73, 76],
  [409, 113, 100, 91],
  [410, 108, 103, 93],
  [421, 118, 109, 99],
  [493, 116, 139, 131],
  [611, 100, 195, 184],
  [715, 60, 254, 211],
  [754, 52, 283, 212],
  [746, 49, 283, 206],
  [743, 42, 283, 207],
  [749, 36, 289, 218],
  [771, 11, 306, 235],
  [850, -25, 347, 249],
  [943, -70, 397, 255],
  [1001, -101, 427, 250],
  [1013, -105, 435, 242],
  [983, -98, 428, 238],
  [968, -99, 423, 236],
  [964, -101, 422, 236]
];
var nibble = [
  [394, 0],
  [261, 235],
  [127, 387],
  [28, 578],
  [-150, 1e3],
  [-169, 996],
  [-246, 996],
  [-20, 832],
  [123, 809],
  [272, 482]
];
function rabbitLift(t, lane) {
  return 1e-3 * readTrack(listen, Math.min(1, Math.max(0, t / 1.76)), lane);
}
function rabbitBite(phase3, lane) {
  return 1e-3 * readTrack(nibble, phase3, lane, true);
}
var trail2 = [
  [125, -124, -61, 63, 54],
  [136, -107, -52, 38, 78],
  [127, -85, -30, 9, 95],
  [117, -56, -4, -16, 94],
  [113, -17, 3, -37, 99],
  [112, 28, -5, -48, 123],
  [101, 62, -9, -53, 132],
  [72, 87, -3, -54, 93],
  [40, 95, 10, -50, -16],
  [0, 94, 17, -37, -120],
  [-72, 81, 18, -18, -154],
  [-171, 65, 25, 5, -136],
  [-240, 53, 37, 20, -116],
  [-244, 36, 44, 29, -105],
  [-184, -11, 37, 38, -85],
  [-76, -79, 6, 49, -43],
  [43, -123, -34, 61, 7]
];
function rabbitStep(q, lane) {
  return 1e-3 * readTrack(trail2, q, lane, true);
}
var trailContact = [[0.224, 0.786], [0.549, 1.235], [0.963, 1.617], [0.998, 1.699]];
var lope = [
  [-17, -114, -22, -10, 30, -299, -384, 446],
  [20, -96, -25, -9, 63, -252, -333, 430],
  [62, -63, -18, -8, 79, -179, -240, 327],
  [100, -25, -10, -1, 75, -72, -148, 226],
  [120, 13, -6, 9, 67, 52, -34, 183],
  [119, 46, -5, 13, 45, 120, 68, 138],
  [103, 70, -4, 15, 11, 78, 121, 85],
  [74, 86, 1, 17, -22, 4, 126, 31],
  [40, 93, 8, 14, -52, -66, 96, -11],
  [-5, 88, 14, 3, -66, -132, 50, -41],
  [-62, 77, 15, -9, -66, -198, -11, -61],
  [-102, 57, 16, -14, -52, -270, -79, -47],
  [-124, 26, 16, -17, -30, -339, -160, 29],
  [-125, -19, 11, -18, -18, -381, -247, 151],
  [-96, -69, 1, -14, -18, -374, -328, 280],
  [-52, -107, -10, -10, -8, -333, -384, 379]
];
function hareLope(q, lane) {
  return 1e-3 * readTrack(lope, q, lane, true);
}
var lopeContact = [[0.332, 0.794], [0.433, 0.908], [0, 0.461], [0.013, 0.475]];
var spring = [
  [631, 263, 181],
  [586, 268, 179],
  [523, 281, 175],
  [454, 295, 173],
  [377, 313, 156],
  [315, 332, 150],
  [266, 349, 126],
  [237, 368, 112],
  [198, 373, 89],
  [114, 400, 53],
  [14, 415, 40],
  [-75, 440, 22],
  [-129, 441, -6],
  [-286, 419, -51],
  [-385, 378, -99]
];
function rabbitPush(t, lane) {
  return readTrack(spring, t, lane);
}
var ratWalk = [
  [-5, -10, 2, -35],
  [4, -15, -19, 37],
  [1, -6, 12, 62],
  [7, 4, 37, 33],
  [6, 6, -14, 28],
  [-6, 6, -45, -14],
  [-3, 15, -1, -63],
  [-11, 9, 2, -3],
  [12, 1, 24, -5]
];
function ratStep(phase3, lane) {
  return readTrack(ratWalk, phase3, lane, true) * 1e-3;
}
var cavy = [
  [1e3, -438],
  [981, -320],
  [788, -90],
  [519, 141],
  [450, 341],
  [45, 625],
  [0, 634],
  [232, 240],
  [490, -129],
  [671, -163],
  [807, -285],
  [834, -390]
];
function cavyChew(phase3, lane) {
  return readTrack(cavy, phase3, lane, true) * 1e-3;
}
var corn = [
  [0, 0],
  [-27, -18],
  [-29, -22],
  [-44, -24],
  [-33, -31],
  [-35, -16],
  [-29, -29],
  [-30, -27],
  [-32, -28],
  [-44, -17],
  [-44, -23],
  [-44, -25],
  [-43, -17],
  [-44, -26],
  [-37, -30],
  [-29, -34],
  [-44, -26]
];
function mouseReach(t, lane) {
  const u = Math.min(1, Math.max(0, t / 7.68));
  return -1e-3 * readTrack(corn, u, lane) * (1 - u ** 6);
}
var flight = [
  [300, -38, -478, -352, -263],
  [137, 108, -447, -594, -421],
  [2, 279, -433, -785, -524],
  [-64, 469, -417, -720, -405],
  [-159, 566, -365, -590, -334],
  [-255, 585, -358, -493, -366],
  [-316, 573, -353, -521, -394],
  [-346, 481, -367, -359, -473],
  [-382, 398, -412, -119, -568]
];
function rabbitAir(t, lane) {
  return 1e-3 * readTrack(flight, t, lane);
}
var cavyRun = [
  [-6, 9, 81],
  [-3, 9, 8],
  [0, 0, -41],
  [31, -12, -4],
  [20, -12, -56],
  [-27, -9, -74],
  [-28, 1, -53],
  [2, 15, 32]
];
function cavyStep(phase3, lane) {
  return 1e-3 * readTrack(cavyRun, phase3, lane, true);
}
var dart2 = [
  [2, 44],
  [-19, 23],
  [-13, 27],
  [-36, 6],
  [-35, -11],
  [3, 33],
  [39, 78],
  [47, 86],
  [46, 94]
];
function mouseStart(t, lane) {
  const u = Math.min(1, Math.max(0, t / 0.32));
  return (dart2[0][lane] - readTrack(dart2, u, lane)) * (1 - u ** 4) / 290;
}
var snout = [
  [98, 76, 173],
  [101, 82, 184],
  [105, 87, 196],
  [112, 94, 211],
  [117, 100, 222],
  [120, 99, 227],
  [121, 98, 229],
  [121, 99, 229],
  [123, 97, 229],
  [119, 98, 225],
  [115, 102, 221],
  [114, 103, 221],
  [102, 119, 208],
  [94, 129, 199],
  [90, 134, 193],
  [75, 142, 172],
  [71, 146, 167],
  [70, 145, 165],
  [69, 146, 163],
  [71, 150, 165]
];
function hedgehogSearch(t, lane) {
  const u = Math.min(1, t / 6.84);
  const v7 = t < 6.84 ? u : Math.max(0, (8 - t) / 1.16);
  return readTrack(snout, t < 6.84 ? v7 : v7 * v7 * (3 - 2 * v7), lane);
}
var crest = [
  [0, -1, 4],
  [3, -21, 0],
  [33, 8, 22],
  [-3, -19, -2],
  [18, 6, 24],
  [-24, -6, -7],
  [-23, -24, -15],
  [11, -7, 3],
  [-17, -25, -21],
  [-16, -30, -21],
  [-10, -8, -2],
  [2, 4, 11],
  [-12, -14, -11],
  [-9, -4, -15],
  [-4, -10, -12],
  [24, -3, -7],
  [17, 23, 7],
  [11, 8, 5],
  [34, 5, -2],
  [-21, 30, 3],
  [-18, 14, -3],
  [21, 33, 23],
  [-3, 35, 16],
  [-13, 6, -1]
];
function swimmingCrest(u, lane) {
  return 1e-3 * readTrack(crest, u, lane, true);
}
var snow = [
  [87, 46, 418, 83, -765],
  [189, 48, 160, 130, -638],
  [153, 53, -160, -107, -437],
  [-19, 53, -464, -185, -588],
  [-239, 42, -502, -294, -530],
  [-396, 47, -409, -588, -484],
  [-399, 41, -381, -381, -625],
  [-432, 29, 397, -188, -838],
  [-311, 29, 607, -158, -866],
  [-53, 19, 627, -108, -804]
];
function squirrelBound(u, lane) {
  return readTrack(snow, u, lane, true);
}
var uncover = [
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
  [14, 69],
  [403, 222],
  [542, 292],
  [569, 278],
  [528, 292],
  [528, 306],
  [542, 306],
  [431, 264],
  [125, 139],
  [42, 69],
  [28, 111],
  [83, 167],
  [236, 222],
  [278, 236],
  [278, 264],
  [292, 236],
  [292, 250],
  [333, 222],
  [97, 69],
  [0, 0]
];
function squirrelLook(t, lane) {
  return 1e-3 * readTrack(uncover, t, lane);
}

// ../../maxliebscher/animajs/src/woodland.js
var hoppers = Object.freeze([
  "brown-hare",
  "wild-rabbit",
  "red-squirrel",
  "leveret",
  "rabbit-kit",
  "mountain-hare",
  "domestic-rabbit",
  "lop-rabbit",
  "german-giant",
  "dwarf-rabbit",
  "domestic-rabbit-kit"
]);
var hopperActions = Object.freeze(["bound", "forage", "alert", "run", "idle"]);
var leporidActions = Object.freeze(["bound", "walk", "forage", "alert", "run", "idle"]);
var hedgehogActions = Object.freeze(["walk", "forage", "idle", "curl"]);
var { sin: sin7, cos: cos7, min: min3, max: max6, PI: PI2, atan2: atan24, round: round2, floor } = Math;
var v2 = (p) => new Vector325().fromArray(p);
var bell2 = (a, b, t) => sin7(PI2 * clamp((t - a) / (b - a))) ** 2;
var mix2 = (a, b, t) => a + (b - a) * t;
var absCycle = (q) => Math.abs(q - round2(q));
var grain = (n2, s) => {
  const x = sin7(n2 * 127.1 + s * 311.7) * 43758.5453;
  return x - floor(x);
};
var metatarsus = (u) => 0.368 + u * (-1.165 + u * (5.608 - 2.658 * u));
var rollOff = (u) => -1.128 * smooth(0.278, 1.099, u);
function woodlandGaits(key) {
  if (key === "hedgehog") return hedgehogActions;
  if (hoppers.includes(key)) return key === "red-squirrel" ? hopperActions : leporidActions;
  throw new RangeError("Unknown woodland mammal " + String(key));
}
function makeWoodland({ model, ground: ground2 = makeSurface(), phase: phase3 = 0, path: path2, activity } = {}) {
  const key = model?.key;
  if (!Object.hasOwn(boundMeasures, key) || model?.anchors?.legs?.length !== 4 || !Number.isFinite(phase3))
    throw new TypeError("Expected a woodland mammal and a finite phase");
  const actions2 = woodlandGaits(key), hog = key === "hedgehog", squirrel = key === "red-squirrel";
  const hare = ["brown-hare", "leveret", "mountain-hare"].includes(key);
  const rabbit = !squirrel && !hog;
  const H = -model.foot, nose = v2(model.anchors.nose);
  const [boundTime, step2, dash, shortStep] = boundMeasures[key];
  const laps = hog ? round2(16 / boundTime) : round2(16 / (0.567 * (H / 0.102) ** 0.297));
  const hops = hare ? 6 : boundTime < 0.51 ? 5 : boundTime < 0.647 ? 4 : 3;
  const sprint = round2(16 / (0.398 * (H / 0.151) ** 0.23));
  let mode, heading, period, angle, cycle2, speed, spacing;
  let moving2, running, walking, loping, locked, time, onTrunk;
  const hips = v2(model.anchors.hips), chest = v2(model.anchors.chest), neck = v2(model.anchors.neck);
  const head = v2(model.anchors.head), ears = model.anchors.ears.map(v2);
  const eyes = model.anchors.eyes.map(v2), tail = v2(model.anchors.tail);
  const brush = (model.anchors.brush ?? []).map(v2), legs = model.anchors.legs.map((row) => row.map(v2));
  const restAngles = squirrel ? brush.slice(1).map((b, i) => PI2 - atan24(b.y - brush[i].y, b.x - brush[i].x)) : null;
  const half = hips.clone().lerp(chest, 0.47);
  const skin = Array.from({ length: model.anchors.skin ?? 34 }, () => new Matrix420());
  const { delta, segment, elbow, extend, hock } = solver(skin);
  const paws = legs.map(() => ({ position: new Vector325(), toe: new Vector325(), up: new Vector325(), planted: true }));
  const solePivot = legs.map((l) => l[3].clone().setY(model.foot));
  const toes = legs.map((l, i) => l[4].clone().setY(model.foot).add(new Vector325((l[3].y + H) * (hog ? 0.961 : rabbit && i > 1 ? 0.976 : 1.274), 0, 0)));
  const footprint2 = makeFrame(), toeMatrix = new Matrix420();
  const foreAxis = new Vector325(), sideAxis = new Vector325(), roof = new Vector325(), toeWorld = new Vector325();
  const liftOff = new Vector325(), liftNormal = new Vector325();
  const pose = Object.assign(makeFrame(), {
    phase: phase3,
    skin,
    transforms: { body: new Matrix420() },
    paws,
    rise: 0,
    flight: 0
  });
  const here = new Vector212(), then = new Vector212(), before = new Vector212(), after = new Vector212();
  const front2 = new Vector325(), across = new Vector325(), normal = new Vector325(), temp = new Vector325();
  const hip = new Vector325(), rib = new Vector325(), mid = new Vector325(), skull = new Vector325(), scruff = new Vector325();
  const size = new Vector325(), A = new Vector325(), B = new Vector325(), C = new Vector325(), D = new Vector325();
  const world = new Vector325(), target = new Vector325(), desired = new Vector325(), P = new Vector325(), Q = new Vector325();
  const noseOffset = nose.clone().sub(head);
  pose.uv = new Vector212();
  function clock(t) {
    if (running || walking || hog || path2) return t / period + phase3 / TAU;
    const u = t + 0.13 * phase3, f = (mod(u, 4) - 0.411) / period;
    const ramp2 = 0.173;
    const q = f < ramp2 ? max6(0, f) ** 2 / (2 * ramp2) : f < hops ? f - 0.5 * ramp2 : hops - max6(0, hops + ramp2 - f) ** 2 / (2 * ramp2);
    return floor(u / 4) * hops + q - (loping ? -0.443 : rabbit ? 0.217 : 0.126);
  }
  function route3(t, q, out) {
    if (path2) {
      const result = path2(t, out);
      if (result && result !== out) out.copy(result);
      return;
    }
    if (!moving2) return out.set(0, 0);
    const actual = hog || walking || loping ? q : q + (rabbit ? (running ? 0.069 : 0.279) * sin7(TAU * (q - 0.084)) : (running ? 0.131 : 0.538) * sin7(TAU * (q - 0.326))) / TAU;
    const a = phase3 + actual * angle, r = spacing / angle;
    return out.set(sin7(a) * r, -cos7(a) * r);
  }
  function direction(t, q) {
    if (locked) return heading;
    if (!path2) {
      if (!moving2) return phase3;
      return phase3 + angle * (hog || walking || loping ? q : q + (rabbit ? (running ? 0.069 : 0.279) * sin7(TAU * (q - 0.084)) : (running ? 0.131 : 0.538) * sin7(TAU * (q - 0.326))) / TAU);
    }
    route3(t - 5e-3, q, before);
    route3(t + 5e-3, q, after);
    return after.distanceToSquared(before) > 1e-14 ? atan24(after.y - before.y, after.x - before.x) : heading;
  }
  function support(q, x, z, out, pin, reach2 = 0) {
    const t = time + (q - cycle2) * period;
    const a = pin?.heading ?? direction(t, q), c = cos7(a), s = sin7(a);
    if (pin) then.set(pin.x, pin.z);
    else route3(t, q, then);
    let u = then.x + c * x - s * z;
    if (onTrunk) u = u < 0 ? min3(u, -c * reach2) : max6(u, -c * reach2);
    ground2.sample(u, then.y + s * x + c * z, time, footprint2);
    footprint2.forward.multiplyScalar(c).addScaledVector(footprint2.across, s).normalize();
    return out.copy(footprint2.position);
  }
  function local(out, point2) {
    temp.subVectors(point2, pose.position);
    return out.set(temp.dot(pose.forward), temp.dot(pose.up), temp.dot(pose.across));
  }
  function clearPlane(sole, tip, point2, up) {
    const gap = temp.subVectors(sole, point2).dot(up) + min3(0, tip.dot(up));
    if (gap < 0) sole.addScaledVector(up, -gap);
  }
  const grip = { x: 0, z: 0, heading: 0 };
  let stationCount, stepLength, turning, stationPhase, origin;
  function gripAt(k, bias, x, z, reach2, out) {
    const n2 = k === 0 || k === stationCount ? k : k + bias;
    grip.heading = turning ? PI2 * n2 / stationCount : heading;
    grip.x = turning ? here.x : origin + stepLength * n2;
    support(cycle2, x, z, out, grip, reach2);
  }
  function climbPaw(i, d, pad) {
    const fore = i < 2;
    const delay = turning ? i === 0 || i === 3 ? 0.014 : 0.514 : (fore ? 0.011 : 0.511) + 0.042 * (i % 2);
    const length = turning ? 0.465 : 0.419, bias = delay + length * 0.5 - 0.5;
    const k = min3(stationCount - 1, floor(stationPhase)), u = clamp((stationPhase - k - delay) / length);
    const reach2 = toes[i].x - d.x, x = d.x - (fore ? 0.04 : 0.078) * H, z = d.z * (fore ? 1.06 : 1.101);
    gripAt(k + (u === 1 ? 1 : 0), bias, x, z, reach2, world);
    pad.up.copy(footprint2.up);
    toeWorld.copy(footprint2.forward);
    if (u <= 0 || u >= 1) return 0;
    liftOff.copy(world);
    liftNormal.copy(pad.up);
    gripAt(k + 1, bias, x, z, reach2, target);
    const gain = smooth(0, 1, u);
    const flex = (turning ? 0.69 : 0.79) * sin7(PI2 * u) ** 1.712;
    world.lerp(target, gain);
    pad.up.lerp(footprint2.up, gain).normalize();
    toeWorld.lerp(footprint2.forward, gain).normalize();
    world.addScaledVector(pad.up, H * (fore ? 0.38 : 0.47) * flex);
    const roll = -(fore ? 0.42 : 0.58) * flex;
    sideAxis.crossVectors(toeWorld, pad.up).normalize();
    foreAxis.crossVectors(pad.up, sideAxis).multiplyScalar(cos7(roll)).addScaledVector(pad.up, sin7(roll)).multiplyScalar(reach2);
    clearPlane(world, foreAxis, liftOff, liftNormal);
    clearPlane(world, foreAxis, target, footprint2.up);
    return flex;
  }
  return function sample2(frame = {}) {
    time = frame.seconds;
    if (!Number.isFinite(time)) throw new RangeError("Expected a finite sample time");
    mode = frame.gait ?? activity ?? (hog ? "walk" : "bound");
    if (!actions2.includes(mode)) mode = "idle";
    running = mode === "run";
    walking = rabbit && mode === "walk";
    loping = hare && mode === "bound";
    moving2 = running || mode === "walk" || mode === "bound";
    heading = frame.heading ?? phase3;
    locked = frame.heading != null;
    spacing = running ? dash : walking ? shortStep : step2;
    period = path2 && frame.strideSeconds != null ? frame.strideSeconds : running ? 16 / sprint : hog || walking ? 16 / laps : boundTime;
    if (!(period > 0 && Number.isFinite(period))) throw new RangeError("Expected a positive cycle duration");
    angle = TAU / (hog ? laps : walking ? laps / 2 : running ? sprint / 3 : 4 * hops);
    cycle2 = frame.stridePhase ?? clock(time);
    if (!Number.isFinite(cycle2)) throw new RangeError("Expected a finite cycle count");
    route3(time, cycle2, here);
    heading = direction(time, cycle2);
    const c = cos7(heading), s = sin7(heading);
    const dx = 0.618 * H, dz = 0.517 * H;
    ground2.point(here.x, here.y, time, pose.position);
    ground2.point(here.x + dx * c, here.y + dx * s, time, front2).sub(ground2.point(here.x - dx * c, here.y - dx * s, time, temp));
    ground2.point(here.x - dz * s, here.y + dz * c, time, across).sub(ground2.point(here.x + dz * s, here.y - dz * c, time, temp));
    orient(pose, normal.crossVectors(across, front2), front2);
    pose.uv.copy(here);
    pose.heading = heading;
    if (path2 && moving2) {
      route3(time - 5e-3, cycle2, before);
      route3(time + 5e-3, cycle2, after);
      speed = before.distanceTo(after) * 100;
    } else speed = moving2 ? spacing / period : 0;
    const strideWeight = clamp(frame.strideWeight ?? 1);
    onTrunk = squirrel && frame.onTrunk;
    const gaitWeight = onTrunk ? strideWeight : strideWeight * smooth(1e-3, 0.137 * H, speed);
    const cling = squirrel ? clamp(frame.climbing ?? 0) : 0;
    const brace = squirrel ? clamp(frame.climbCorner ?? 0) : 0;
    if (onTrunk) {
      turning = heading > 1e-6 && heading < PI2 - 1e-6;
      const top = onTrunk.pivot ?? onTrunk.length;
      const distance = max6(H, top + onTrunk.lead);
      stationCount = turning ? 3 : max6(1, round2(distance / (2.45 * H)));
      origin = heading < PI2 * 0.5 ? -onTrunk.lead : top;
      stepLength = (heading < PI2 * 0.5 ? 1 : -1) * distance / stationCount;
      stationPhase = stationCount * clamp(turning ? heading / PI2 : (here.x - origin) / (stepLength * stationCount));
      cycle2 = stationPhase;
    }
    const t = time + 0.19 * phase3;
    const breathing = sin7(t * (hog ? 4.7 : 3.72));
    const scan = sin7(1.954 * t + phase3) * 0.178 + cos7(0.928 * t) * 0.166;
    const forage2 = mode === "forage" ? 1 : 0, alert = mode === "alert" ? 1 : 0;
    const resting = mode === "idle" ? 1 : 0;
    let heed = 0, aimNear = 0, aimFar = 0, prick = 0, lift = 0, freeze = 0, gather = 0, settle = 0, beat = -1, cock = 0, cueSide = 0;
    let shoulder = 0, poise = 0, watch2 = 0, neckLift = 0, earSlope = 0, retreat = 0;
    if (alert) {
      const young = key === "leveret" || key === "rabbit-kit" || key === "domestic-rabbit-kit", lop = key === "lop-rabbit";
      const pace = squirrel ? 0.62 : (hare ? 1 : key === "german-giant" ? 1.09 : key === "dwarf-rabbit" ? 0.739 : 0.86) * (young ? 1.15 : 1);
      const span = (squirrel ? 4.3 : hare ? 6.4 : 5.6) + (young ? 0.7 : 0);
      const u = rabbit && frame.actionTime != null ? frame.actionTime / span : time / span + phase3 / TAU + 0.31;
      const k = floor(u), w = (u - k) * span;
      const r1 = grain(k, phase3), r2 = grain(k + 0.5, phase3), r3 = grain(k + 0.25, phase3);
      cueSide = r1 < 0.5 ? -1 : 1;
      const bearing = cueSide * (0.3 + 0.34 * r2) * (squirrel ? 1.15 : hare ? 1 : 0.9) * (young ? 0.58 : 1) * (r3 < 0.28 ? 0.4 : 1);
      const lead2 = (squirrel ? 0.1 : hare ? 0.3 : 0.22) * (young ? 1.2 : 1), d = squirrel ? 0.2 : 0.42 * pace;
      const turn = squirrel ? 0.62 * smooth(lead2, lead2 + d, w) + 0.38 * smooth(lead2 + 0.38, lead2 + 0.38 + d, w) : smooth(lead2, lead2 + d, w) + 0.08 * bell2(lead2 + 0.6 * d, lead2 + 1.9 * d, w);
      const release = lead2 + d + (1.2 + 0.9 * r3) * pace + (young ? 0.6 : 0);
      const back3 = smooth(release, release + 1.3 * pace, w), fade = 1 - smooth(span - 1.2, span - 0.05, w);
      if (rabbit) {
        const dt = w * 0.86 / pace, weight = 1 - back3;
        neckLift = rabbitLift(dt, 0) * weight;
        earSlope = (rabbitLift(dt, 1) - 0.096) * weight;
        watch2 = rabbitLift(dt, 2) * weight;
        retreat = rabbitLift(dt, 3) * weight;
      }
      freeze = smooth(0.5 * lead2, lead2 + d, w) * (1 - smooth(release - 0.1, release + 0.7, w));
      const cue = bearing * turn * (1 - 0.72 * back3) * fade, drift = 0.015 * (1 - freeze) * sin7(0.47 * t + phase3);
      heed = cue + drift;
      const hear = smooth(0.02, 0.2 * pace, w) * fade, follow = smooth(0.14 * pace, 0.46 * pace, w) * fade;
      const free = frame.lookYaw == null ? 1 : 0;
      shoulder = free * bearing * smooth(lead2 + 0.34 * d, lead2 + 1.53 * d, w) * (1 - 0.83 * back3) * fade;
      const swivel = (squirrel ? 0.45 : lop ? 0.3 : hare ? 1 : 0.85) * (young ? 0.7 : 1);
      const shared = (0.489 - 0.775 * swivel) * drift;
      aimNear = free * (swivel * (bearing * hear * (1 - 0.6 * back3) - cue) + 0.489 * cue + shared);
      aimFar = free * (0.55 * swivel * (bearing * follow * (1 - 0.6 * back3) - cue) + 0.489 * cue + shared);
      prick = hear * (1 - 0.7 * back3);
      lift = (squirrel ? 0.06 : lop ? 0.04 : hare ? 0.16 : 0.13) * (young ? 0.7 : 1);
      gather = bell2(0.03, lead2 + 0.5 * d, w) * (young ? 0.6 : 1);
      settle = bell2(release, release + 1.4 * pace, w);
      poise = (young ? 0.58 : 1) * (0.064 * freeze - 0.04 * gather - 0.073 * settle);
      cock = squirrel ? 0.12 * cueSide * freeze : 0;
      beat = w;
    }
    const hush = 1 - alert * (0.55 + 0.4 * freeze);
    const curling = hog && mode === "curl" ? path2 ? 1 : smooth(0.163, 1.064, mod(time, 6)) * (1 - smooth(4.275, 5.619, mod(time, 6))) : 0;
    const bitePhase = rabbit && forage2 ? mod(t * 5.25 + phase3 / TAU, 1) : 0;
    const sniff = hog && forage2, uncover2 = squirrel && forage2 && frame.lookDown == null;
    const age = frame.actionTime ?? t, forageAt = mod(age + phase3, 8);
    const dip2 = sniff ? (hedgehogSearch(forageAt, 1) - 76) / 74 : 0;
    const sideReach = sniff ? (hedgehogSearch(forageAt, 0) - 97) * 0.012 : 0;
    const lifted = uncover2 ? squirrelLook(mod(age, 2) / 2, 0) : 0;
    const probe = rabbit && forage2 ? 0.751 + 0.416 * rabbitBite(bitePhase, 0) : sniff ? 0.196 + 0.698 * dip2 : uncover2 ? 0.948 - 1.397 * lifted : 0.5 - 0.5 * cos7(3.127 * t + phase3 + 0.019 * breathing);
    const lookDown = clamp(frame.lookDown ?? (forage2 ? 0.803 + 0.174 * probe : resting ? 0.17 : 0.018));
    const pivot3 = onTrunk && turning ? sin7(heading) : 0;
    const leadTurn = pivot3 * (1 + 0.43 * c);
    const lookYaw = (frame.lookYaw ?? (sniff ? sideReach : alert ? heed : scan)) * (1 - 0.791 * gaitWeight) * (1 - curling) - (frame.lookYaw == null ? 0.49 * leadTurn : 0);
    const hop3 = !hog && moving2 && !walking && !loping, q = mod(cycle2, 1);
    const creep = walking ? gaitWeight : 0;
    const lope3 = loping ? gaitWeight : 0;
    const bound3 = squirrel && hop3 && !onTrunk ? gaitWeight * (1 - cling) : 0;
    const flightAt = mod(q + 0.12, 1);
    const arch2 = bound3 ? squirrelBound(flightAt, 0) * 1e-3 : 0;
    const stretch2 = bound3 ? clamp((squirrelBound(flightAt, 1) - 42) / 42, -0.322, 0.262) : 0;
    const takeoff2 = running ? 0.086 : rabbit ? 0.177 : 0.123, touch = running ? 0.56 : rabbit ? 0.529 : 0.588;
    const flying = hop3 && q >= takeoff2 && q < touch;
    const f = clamp(((q > 0.846 ? q - 1 : q) - takeoff2) / (touch - takeoff2));
    const launchPhase = q > 0.846 ? q - 1 : q;
    const arc = hop3 ? smooth(takeoff2 - 0.112, takeoff2 + 0.083, launchPhase) * (1 - smooth(touch - 0.083, touch + 0.183, launchPhase)) : 0;
    const airborne2 = arc * gaitWeight * (1 - 0.89 * cling);
    const airFit = rabbit && hop3 ? smooth(0, 0.208, f) * smooth(1, 0.861, f) * (running ? 0.704 : 0.472) : 0;
    const flightTime = min3(boundTime, period) * (touch - takeoff2);
    const leap2 = flying ? 4.905 * flightTime * flightTime * f * (1 - f) * gaitWeight * (1 - 0.89 * cling) : 0;
    const impact = hop3 && !flying ? min3(absCycle(q - takeoff2), absCycle(q - touch)) : 1;
    const width = min3(0.118, 0.157 * H / (max6(1e-5, flightTime) * period));
    const cushion = impact < width ? 4.905 * flightTime * period * impact * (1 - impact / width) ** 2 * gaitWeight : 0;
    const coil = hop3 ? bell2(-0.196, 0.139, mod(q + 0.246, 1) - 0.246) * gaitWeight : 0;
    const landing = hop3 ? bell2(touch - 0.024, touch + 0.261, q) * gaitWeight : 0;
    const quiet = squirrel && resting ? 0.5 + 0.5 * sin7(time * 1.6 + phase3 + 0.48) : 0;
    const upright = (alert * (squirrel ? 1.012 : hare ? 0.76 : 0.881) + 0.685 * quiet) * (1 - gaitWeight);
    const bob = hog ? 0.041 * sin7(2 * TAU * cycle2) * gaitWeight : creep ? (0.976 * rabbitStep(q, 2) - 0.026) * creep : lope3 ? (1.14 * hareLope(q, 2) - 9e-3) * lope3 : 0;
    const tuck = min3(0.62 * curling, 0.187 - 0.097 * curling);
    const loadRear = rabbit && hop3 ? bell2(running ? 0.709 : 0.647, 1.139, q < 0.25 ? q + 1 : q) * gaitWeight : 0;
    const loadedAt = running ? 0.828 : 0.716;
    const thrust = rabbit && hop3 ? (q < 0.46 ? q + 1 : q) - loadedAt : 0;
    const drivePhase = clamp(thrust / (1 + takeoff2 - loadedAt));
    const drive = rabbit && hop3 ? gaitWeight * smooth(0, 0.271, drivePhase) * (1 - smooth(takeoff2 + 0.015, takeoff2 + 0.209, thrust + loadedAt - 1)) : 0;
    const pitchGuide = drive ? drive * (rabbitPush(drivePhase, 0) * 1e-3 - 0.16) : 0;
    const extension = drive ? drive * (rabbitPush(drivePhase, 1) - 351) / 351 : 0;
    const toeTravel = drive ? drive * (181 - rabbitPush(drivePhase, 2)) / 280 : 0;
    const setOff = rabbit && hop3 ? smooth(takeoff2 - 0.238, takeoff2 + 0.051, launchPhase) * (1 - smooth(takeoff2 + 0.062, touch + 0.093, launchPhase)) * gaitWeight : 0;
    const h = H + leap2 - cushion + H * (0.011 * breathing + 0.354 * setOff - (squirrel ? 0.044 : 0.076) * coil - (squirrel ? 0.047 : 0.079) * landing - (hog ? 0.064 : squirrel ? 0.094 : 0.137) * forage2 - 0.081 * resting - 0.114 * curling - tuck + bob + 0.16 * brace);
    pose.position.addScaledVector(pose.up, h);
    pose.seconds = time;
    pose.rise = leap2;
    pose.flight = Number(flying || loping && q > 0.908) * gaitWeight * (1 - 0.89 * cling);
    pose.gait = mode;
    pose.curl = curling;
    if (hog) pose.state = mode === "curl" ? curling > 0.75 ? "curled" : "uncurling" : mode === "walk" && gaitWeight > 0.08 ? "ambling" : mode === "forage" ? "sniffing" : "listening";
    else pose.state = creep > 0.08 ? "ambling" : mode === "forage" ? "sniffing" : mode === "alert" ? "watching" : resting || gaitWeight < 0.08 ? quiet > 0.35 ? "watching" : "listening" : leap2 > 6e-4 || lope3 > 0.08 ? "bounding" : coil > 0.12 ? "crouching" : landing > 0.08 ? "landing" : running ? "running" : "listening";
    pose.action = {
      ambling: "Walking",
      sniffing: "Sniffing",
      listening: "Listening",
      watching: "Alert",
      bounding: "Bounding",
      running: "Running",
      crouching: "Crouching",
      landing: "Landing",
      curled: "Curled up",
      uncurling: "Uncurling"
    }[pose.state] ?? "Idle";
    const climbingStep = cling * gaitWeight;
    const load = climbingStep * (0.5 + 0.5 * cos7(TAU * (q - 0.84)));
    let pitch = upright * (rabbit && alert ? 0.644 + 0.824 * watch2 : 1) + poise + airborne2 * mix2(0.219 - 0.492 * smooth(0.081, 0.931, f), airFit ? rabbitAir(f, 0) : 0, airFit) + (running ? 0.206 : 0.324) * pitchGuide + 0.086 * coil - 0.167 * landing - (hog ? 0.046 : 0.241) * forage2 + 0.031 * curling - 0.131 * load;
    if (bound3) pitch = mix2(pitch, 0.638 * arch2 + 0.049 * coil - 0.046 * landing, 0.746 * bound3);
    if (creep) pitch += 0.812 * rabbitStep(q, 0) * creep;
    if (lope3) pitch += lope3 * (0.949 * hareLope(q, 0) - 0.107);
    const wave = hog ? 0.058 * gaitWeight * sin7(TAU * cycle2) : (0.041 * alert * hush + 0.011) * sin7(t * 1.21) - 0.142 * shoulder + 0.114 * leadTurn;
    const length = chest.x - hips.x;
    const demand = H * (0.153 * airborne2 - 0.082 * coil - 0.059 * landing + 0.106 * climbingStep - 0.232 * load + 0.267 * extension + 0.473 * bound3 * stretch2) + (creep ? 0.391 * length * rabbitStep(q, 1) * creep : lope3 ? 0.476 * length * hareLope(q, 1) * lope3 : 0);
    const limit = length * (squirrel ? 0.095 : 0.097);
    const reach2 = hop3 ? demand / Math.sqrt(1 + (demand / limit) ** 2) : demand;
    const axisLength = length + reach2 * 2;
    const anchor2 = (1 - cos7(pitch)) * length;
    hip.copy(hips);
    hip.x += 0.417 * anchor2 * (1 - upright) - reach2 + 0.741 * H * curling;
    hip.y -= length * 0.437 * sin7(pitch) * (1 - upright) - 0.023 * H * resting;
    if (squirrel && hop3) {
      hip.y += H * (0.094 * coil + 0.04 * landing);
      hip.x += H * 0.126 * bell2(touch - 0.121, touch + 0.156, q) * gaitWeight;
    }
    if (creep) hip.x += length * rabbitStep(q, 3) * creep;
    if (lope3) {
      hip.x += length * hareLope(q, 3) * lope3;
      hip.y += 0.077 * H * lope3;
    }
    if (brace) {
      hip.x += 0.24 * H * brace;
      hip.y += 0.16 * H * brace;
    }
    if (rabbit && hop3) {
      hip.y += H * (0.15 * gaitWeight + 0.157 * setOff + 0.139 * loadRear);
      hip.x += H * (0.213 * setOff + 0.077 * toeTravel - 0.054 * loadRear + 0.113 * bell2(touch - 0.161, touch + 0.184, q) * gaitWeight);
    }
    hip.z -= wave * length * 0.5;
    rib.copy(chest);
    rib.x = hip.x + cos7(pitch) * axisLength - 0.963 * H * curling;
    rib.y = hip.y + chest.y - hips.y + sin7(pitch) * axisLength + (squirrel ? 0.095 * H * landing : 0) - H * (0.162 * loadRear + 0.129 * setOff) - (hog ? 0.043 : squirrel ? 0.031 : 0.099) * H * forage2 - 0.214 * H * curling;
    rib.z += wave * length * 0.5;
    mid.copy(hip).lerp(rib, 0.47);
    mid.y += H * (0.081 * coil + 0.048 * landing + 9e-3 * breathing + 0.172 * curling + 0.167 * load);
    const squash = 1 - 0.312 * curling;
    delta(
      0,
      hips,
      hip,
      wave,
      -wave,
      pitch * 0.61 + 0.191 * airborne2 + 0.891 * curling,
      size.set(squash, 1, 0.999 + 0.093 * curling)
    );
    delta(
      1,
      half,
      mid,
      0,
      -wave,
      pitch,
      size.set(axisLength / length * squash, 1 + 0.013 * breathing + 0.094 * curling, 1 + 0.012 * breathing + 0.091 * curling)
    );
    delta(2, chest, rib, -wave, -wave + 0.092 * shoulder, pitch * 0.771 - 0.909 * curling, size.set(squash, 1, 1 + 0.056 * curling));
    const nod = 0.043 * hush * cos7(time * 6.54) - 0.132 * airborne2 + 0.078 * alert + (lope3 ? 0.81 * lope3 * hareLope(q, 4) : 0) + (creep ? 0.636 * creep * rabbitStep(q, 4) : 0) - (hog ? 0.234 : 0.791) * lookDown - 0.53 * curling + 0.06 * gather - 0.05 * settle - 0.134 * cling + 0.173 * load + 0.367 * lifted + (sniff ? 0.088 * (0.428 - dip2) : 0);
    skull.subVectors(head, chest).add(rib);
    skull.x += H * (0.177 * airborne2 - 0.431 * upright + 0.111 * forage2 - 0.802 * curling + (rabbit && alert ? 0.144 - 0.597 * retreat : 0) - 0.03 * gather - 0.096 * brace);
    skull.y += H * (0.188 * upright - 0.27 * airborne2 - 0.217 * lookDown - 0.507 * curling + 0.021 * hush * sin7((hog ? 11.2 : 6.23) * time) + (rabbit && alert ? 0.286 * (neckLift - 0.975) : 0) + 0.03 * gather - 0.015 * settle + 0.068 * extension - 0.068 * cling + 0.46 * brace);
    if (sniff) skull.x += H * 22e-4 * (hedgehogSearch(forageAt, 2) - 199);
    if (uncover2) skull.x += H * 0.26 * squirrelLook(mod(age, 2) / 2, 1);
    skull.z -= H * 0.324 * sin7(lookYaw);
    if (forage2) {
      const gap = H * ((hog ? 0.139 : squirrel ? 0.162 : key === "leveret" ? 0.161 : hare ? 0.124 : 0.158) + 0.109 * (1 - probe) + 1.015 * lifted + 0.014 * sin7(11 * t));
      skull.y = mix2(skull.y, gap - h - noseOffset.y * cos7(nod) - noseOffset.x * sin7(nod), 0.958);
    }
    if (curling) {
      skull.x = mix2(skull.x, 0.254 * H, curling);
      skull.y = mix2(skull.y, -0.239 * H, curling);
    }
    scruff.copy(rib).lerp(skull, 0.47);
    scruff.y += 0.078 * H * (1 - curling);
    const tilt = atan24(skull.y - rib.y, skull.x - rib.x) - atan24(head.y - chest.y, head.x - chest.x);
    delta(3, neck, scruff, 0, lookYaw * 0.46, 0.793 * tilt, size.set(squash, 1, 1));
    delta(4, head, skull, 0.138 * lookYaw + cock, lookYaw, nod, size.set(1 - 0.723 * curling, 1 - 0.632 * curling, 1 - 0.491 * curling));
    const blink = max6(
      bell2(0, 0.168, mod(time + phase3 + 0.61, 3.994)),
      bell2(0, 0.18, mod(time + phase3 + 0.71, 7.263)),
      curling * 0.94
    );
    for (let i = 0; i < 2; i++) {
      const side2 = i * 2 - 1;
      const listen2 = alert ? 0 : bell2(0.437, 0.757, mod(t + 0.34 + 2.42 * i, 4.916));
      const near = ears[i].z * cueSide < 0;
      const lay = moving2 && !hog ? max6(0.713 * airborne2 + 0.139 * toeTravel, running ? 0.635 * gaitWeight : 0) : 0;
      const fold = hog ? curling * 0.851 : key === "lop-rabbit" ? 0.03 * alert : (hare ? 1.091 : key === "german-giant" ? 1.012 : key === "dwarf-rabbit" ? 0.701 : 0.846) * lay + 0.353 * forage2;
      delta(
        5 + i,
        ears[i],
        ears[i],
        side2 * (0.064 + 0.073 * hush * sin7(1.15 * t + i) + 0.059 * alert),
        0.147 * hush * sin7(1.78 * t + 2 * i) - lookYaw * 0.489 + side2 * 0.37 * listen2 + (near ? aimNear : aimFar),
        fold + earSlope * (key === "lop-rabbit" ? 0.16 : 1) + 0.264 * listen2 + (i ? 0.071 : -0.105) + 0.086 * hush * cos7(2.36 * t) - lift * prick * (near ? 1 : 0.6) + 0.4 * lift * settle
      ).premultiply(skin[4]);
      delta(7 + i, eyes[i], eyes[i], 0, 0, 0, size.set(1, 1 - 0.96 * blink, 1)).premultiply(skin[4]);
    }
    const chewing = forage2 ? rabbit ? rabbitBite(bitePhase, 1) : 0.5 + 0.5 * sin7(time * 17.96) : 0;
    delta(9, head, head, 0, 0, -0.013 - 0.041 * chewing - 0.035 * curling).premultiply(skin[4]);
    if (squirrel) {
      const rootAngle = bound3 ? 1e-3 * squirrelBound(flightAt, 2) : 0;
      const midAngle = bound3 ? 1e-3 * squirrelBound(flightAt, 3) : 0;
      const tipAngle = bound3 ? 1e-3 * squirrelBound(flightAt, 4) : 0;
      P.copy(tail).applyMatrix4(skin[0]);
      for (let i = 0; i < 8; i++) {
        const u = (i + 1) / 8;
        const lag = moving2 ? gaitWeight * (0.526 - 0.303 * cos7(TAU * (q - 0.84 - 0.088 * u)) + 0.071 * sin7(t * 4.3 - u * 1.531)) : 0;
        const flick = bell2(1.67, 1.95, mod(time - 0.294 * u + phase3, 2.77));
        const sweep2 = (0.106 + 0.224 * u) * sin7(t * 3.48 - 2.27 * u) + 0.15 * sin7(t * 1.49);
        const burst = alert ? bell2(0.05, 0.3, beat - 0.07 * u) + 0.6 * bell2(0.42, 0.66, beat - 0.07 * u) : 0;
        let drift = (0.093 * sin7(1.74 * t - 1.6 * u) + 0.45 * flick) * hush + 1.006 * lag * (0.714 + 0.344 * u) + 0.071 * quiet + 0.12 * alert + 0.38 * burst - (0.88 - 0.51 * u) * brace;
        if (bound3) {
          const aim2 = mix2(mix2(rootAngle, midAngle, smooth(0.14, 0.54, u)), tipAngle, smooth(0.54, 0.91, u));
          const room = (P.y + h - 0.302 * H) / brush[i].distanceTo(brush[i + 1]);
          const angle2 = max6(-Math.asin(clamp(room)), 0.79 * aim2 + 0.132);
          drift = mix2(drift, restAngles[i] - angle2, bound3 * 0.961);
        }
        const trail3 = pivot3 * (0.19 + 0.595 * u) * (1 - 0.32 * c);
        delta(10 + i, brush[i], P, sweep2 * 0.367 * hush, -sweep2 * hush + trail3, drift);
        Q.copy(brush[i + 1]).applyMatrix4(skin[10 + i]);
        P.copy(Q);
      }
    } else {
      target.copy(tail).applyMatrix4(skin[0]);
      delta(
        10,
        tail,
        target,
        0,
        0.07 * sin7(5 * t + phase3),
        0.38 * airborne2 + 0.14 * bell2(0.314, 0.554, mod(t, 2.165)) + 0.15 * alert - 0.08 * curling
      );
    }
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? 1 : -1, fore = i < 2, id = 18 + i * 4;
      const [a, b, c0, d] = legs[i], sole = d.y - model.foot;
      A.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      if (squirrel && hop3 && fore) A.y += H * 0.053 * bell2(touch - 0.091, touch + 0.127, q) * gaitWeight;
      const pad = paws[i];
      let roll = 0, flex = 0, planted = true, ankle = 0, rock = 0, loaded = 0;
      const longFoot = rabbit && !fore && (hop3 || loping) && gaitWeight > 1e-3;
      if (onTrunk) {
        flex = climbPaw(i, d, pad);
        planted = flex === 0;
        roll = -(fore ? 0.42 : 0.58) * flex;
        if (!fore) ankle = 0.218 + 0.97 * flex;
        local(D, world);
        D.y += sole;
      } else if (moving2 && gaitWeight > 1e-3) {
        const begin = loping ? lopeContact[i][0] : walking ? trailContact[i][0] : hog ? (fore ? 0 : 0.216) + (i % 2 ? 0.5 : 0) : fore ? touch + (i === 1 ? 0.061 : 0) : running ? 0.828 : rabbit ? 0.716 : 0.811;
        const end = loping ? lopeContact[i][1] : walking ? trailContact[i][1] : hog ? begin + 0.663 : fore ? running ? 0.758 + 0.061 * i : 0.893 + 0.053 * i : 1 + takeoff2;
        const duty = end - begin, u = mod(cycle2 - begin, 1);
        const station = cycle2 - u + 0.5 * duty;
        const baseX = hog ? d.x : walking ? fore ? a.x + 0.023 * H : a.x + 0.151 * H : loping ? a.x + (fore ? -0.211 : 0.117) * H : fore ? a.x + H * (running ? 0.032 : 0.176) : squirrel ? d.x + 0.452 * H : a.x + 0.431 * H - (toes[i].x - d.x);
        const baseZ = d.z * (hog ? 0.973 : fore ? 0.948 : 1.101);
        support(station, baseX, baseZ, world, path2?.stance?.(i, u, duty, time + (station - cycle2) * period));
        pad.up.copy(footprint2.up);
        toeWorld.copy(footprint2.forward);
        planted = u <= duty;
        if (planted) {
          local(D, world);
          D.y += sole;
          if (longFoot) {
            ankle = metatarsus(u / duty) - PI2 * 0.5;
            roll = rollOff(u / duty) * gaitWeight;
            rock = loaded = 1;
          } else if (!fore && !hog) {
            const w = u / duty;
            ankle = walking ? -0.99 + 0.251 * smooth(0, 0.61, w) + 0.892 * smooth(0.53, 1, w) : 0.218 - 0.134 * bell2(0, 0.671, w) + 0.684 * smooth(0.538, 1, w);
          }
        } else {
          const sw = (u - duty) / (1 - duty), arc2 = sin7(PI2 * sw) ** 1.712;
          support(station + 1, baseX, baseZ, target);
          const gain = smooth(0, 1, sw);
          world.lerp(target, gain);
          pad.up.lerp(footprint2.up, gain).normalize();
          toeWorld.lerp(footprint2.forward, gain).normalize();
          local(D, world);
          D.y += sole;
          if (walking) {
            const sweep2 = arc2 * gaitWeight;
            D.y += H * sweep2 * (fore ? i === 0 ? 0.178 : 0.138 : 0.199);
            flex = sweep2;
            roll = -(fore ? 0.286 : 0.41) * sweep2;
            if (!fore) ankle = 0.153 - 1.143 * gain + 0.436 * sweep2;
          } else if (hog) {
            D.y += H * 0.186 * arc2 * gaitWeight;
            flex = arc2 * gaitWeight;
            roll = -0.316 * flex;
          } else {
            const load2 = smooth(0, fore && running ? 0.166 : 0.261, sw) * (1 - smooth(fore ? 0.824 : 0.691, 1, sw));
            const floorY = D.y;
            let x, y;
            if (fore) {
              x = -0.279 + 0.978 * smooth(0.154, 0.814, sw);
              y = -0.552 + 0.107 * sin7(TAU * sw) - 0.233 * smooth(0.371, 0.968, sw);
              roll = -0.852 * bell2(0, 0.789, sw) + 0.131 * bell2(0.66, 1, sw);
            } else {
              x = -1.643 + 2.184 * smooth(0.183, 0.904, sw);
              y = -0.886 + 0.218 * arc2 - 0.216 * bell2(0.794, 1.08, sw);
              if (longFoot) {
                const release = (1 - duty) / duty, follow = 1 - smooth(0.16, 0.887, sw);
                const plant = metatarsus(1) + 2.08 * release * sw * (1 - smooth(0, 0.208, sw));
                const recover = metatarsus(0) + 1.165 * release * (1 - sw) * smooth(0.714, 1, sw);
                ankle = mix2(recover, plant, follow) - PI2 * 0.5;
                roll = (rollOff(1) * (1 - smooth(0.241, 0.767, sw)) - 0.896 * bell2(0, 0.586, sw)) * gaitWeight;
                rock = 1 - smooth(0, 0.328, sw);
                loaded = 1 - smooth(0.09, 0.374, sw) + smooth(0.58, 0.954, sw);
              } else {
                ankle = 0.902 + 1.216 * bell2(0, 0.651, sw) - 0.684 * smooth(0.494, 0.861, sw);
                roll = -1.963 * bell2(0, 0.746, sw) + 0.063 * bell2(0.809, 1, sw);
              }
            }
            if (loping) {
              const reach3 = hareLope(q, fore ? 5 + i : 7) * length / H;
              x = fore ? reach3 - 0.081 : reach3 - 0.074;
              y = fore ? -0.802 + 0.127 * arc2 : -0.934 + 0.154 * arc2;
              if (fore) roll *= 0.64;
            } else if (airFit) {
              const scale = fore ? 1.31 : 1.88;
              x = mix2(x, scale * rabbitAir(f, fore ? 1 : 3), airFit);
              y = mix2(y, scale * rabbitAir(f, fore ? 2 : 4), airFit);
            }
            desired.set(A.x + x * H, A.y + y * H, d.z + sign * H * (fore ? 0.041 : 0.113));
            D.lerp(desired, load2 * gaitWeight);
            const tipFloor = floorY + (1 - rock) * (max6(0, -sin7(roll)) * (toes[i].x - d.x) + sole * (cos7(roll) - 1));
            D.y = greater(D.y, greater(floorY + H * arc2 * 0.249 * gaitWeight, tipFloor, H * 0.08 * arc2), H * 0.15 * load2);
            flex = arc2 * gaitWeight;
          }
        }
      } else {
        const x = d.x + (fore ? -0.079 * H * forage2 : 0.104 * H * upright);
        support(cycle2, x, d.z, world);
        pad.up.copy(footprint2.up);
        toeWorld.copy(footprint2.forward);
        local(D, world);
        D.y += sole;
        if (fore && alert) {
          const tuck2 = sign * shoulder + 0.31 * sign + 0.32 * gather;
          A.x += H * 0.034;
          A.y -= H * (0.09 - 0.025 * tuck2);
          A.z += sign * H * 0.027;
          D.set(
            rib.x + H * ((squirrel ? 0.645 : 0.546) + 0.052 * tuck2),
            rib.y - H * ((squirrel ? 0.562 : 0.726) - 0.105 * tuck2 - 0.68 * poise),
            rib.z + d.z * (squirrel ? 0.65 : 0.91) - H * 0.107 * shoulder
          );
          flex = 0.24 + 0.13 * tuck2;
          roll = (squirrel ? -1.026 : -1.22) - 0.155 * tuck2;
          planted = false;
        } else if (fore && upright > 0.05) {
          desired.set(0.283 * H, -0.614 * H, d.z * 0.831).add(A);
          desired.z = d.z * 0.819;
          D.lerp(desired, smooth(0.05, 0.695, upright));
          flex = 0.473 * upright;
          roll = -0.649 * upright;
          planted = false;
        } else if (curling) {
          D.lerp(desired.set(H * (fore ? 0.21 : -0.31), -0.183 * H, 0.317 * sign * H), smooth(0.21, 0.932, curling));
          flex = curling * 0.454;
          roll = -0.63 * curling;
          planted = false;
        }
      }
      foreAxis.set(toeWorld.dot(pose.forward), toeWorld.dot(pose.up), toeWorld.dot(pose.across));
      roof.set(pad.up.dot(pose.forward), pad.up.dot(pose.up), pad.up.dot(pose.across));
      sideAxis.crossVectors(foreAxis, roof).normalize();
      foreAxis.crossVectors(roof, sideAxis);
      const foot = skin[id + 3].makeBasis(foreAxis, roof, sideAxis).multiply(toeMatrix.makeRotationZ(roll));
      if (rock > 0) {
        temp.subVectors(toes[i], d).applyMatrix4(foot);
        temp.multiplyScalar(-1).addScaledVector(foreAxis, toes[i].x - d.x).addScaledVector(sideAxis, toes[i].z - d.z);
        temp.y -= sole;
        D.addScaledVector(temp, rock);
      }
      if (onTrunk || planted && !longFoot) {
        foot.setPosition(temp.copy(solePivot[i]).applyMatrix4(foot).negate().add(D).addScaledVector(normal.set(0, 1, 0), -sole));
        D.copy(d).applyMatrix4(foot);
      } else foot.setPosition(temp.copy(d).applyMatrix4(foot).negate().add(D));
      A.x += H * 0.964 * Math.tanh((D.x - A.x) / H) * (fore ? 0.238 : longFoot ? 0.059 : 0.133);
      const shin = d.distanceTo(c0);
      const restTilt = atan24(c0.x - d.x, c0.y - d.y);
      const tilt2 = longFoot || walking && !fore ? mix2(restTilt, ankle, gaitWeight) : restTilt + (fore ? -0.639 * flex : hog ? 0.182 * flex : ankle) - clamp((D.x - d.x) / H * 0.431, -0.533, 0.516) * (fore ? 1 : hog ? 0.637 : 0.092);
      if (!fore && !hog) hock(a, b, c0, d, A, C, D, tilt2, loaded * gaitWeight);
      else {
        C.set(shin * sin7(tilt2), shin * cos7(tilt2), c0.z - d.z).add(D);
        extend(A, C, D, a.distanceTo(b) + b.distanceTo(c0), shin);
      }
      elbow(a, b, c0, A, C, B, fore, sign, 0.336 * (1 - airborne2), false, !hog);
      if (fore && (alert || bound3)) {
        temp.subVectors(C, A).normalize();
        const out = alert ? squirrel ? 0.59 : 0.54 : bound3 * 0.456;
        B.sub(A).applyAxisAngle(temp, -sign * out).add(A);
      }
      segment(id, a, b, A, B);
      segment(id + 1, b, c0, B, C);
      segment(id + 2, c0, d, C, D);
      pad.toeDown = planted;
      pad.planted = planted && Math.abs(roll) < 1e-8;
      temp.copy(solePivot[i]).applyMatrix4(foot);
      offset(pad.position, pose, temp.x, temp.y, temp.z);
      temp.copy(toes[i]).applyMatrix4(foot);
      offset(pad.toe, pose, temp.x, temp.y, temp.z);
    }
    pose.transforms.body.copy(skin[1]);
    return pose;
  };
}

// ../../maxliebscher/animajs/src/riverbank.js
import { Matrix4 as Matrix421, Vector3 as Vector326 } from "three";
var swimmers = Object.freeze(["eurasian-beaver", "coypu", "muskrat", "water-vole"]);
var burrowers = Object.freeze([
  "alpine-marmot",
  "european-hamster",
  "european-ground-squirrel",
  "house-mouse",
  "brown-rat",
  "black-rat",
  "guinea-pig"
]);
var actions = Object.freeze({
  swim: Object.freeze(["swim", "walk", "forage", "idle", "alert"]),
  land: Object.freeze(["walk", "forage", "alert", "run", "idle"])
});
var walk6 = [0.627, 0.659, 0.034, 0, 0.5, 0.741, 0.241];
var run2 = [0.382, 0.391, 0.036, 0, 0.5, 0.538, 0.038];
var ratWalk2 = [0.64, 0.662, 0.043, 0, 0.5, 0.571, 0.071];
var ratRun = [0.372, 0.398, 0.057, 0, 0.5, 0.537, 0.037];
var mouseWalk = [0.518, 0.621, 0.046, 0, 0.466, 0.491, 0.992];
var mouseRun = [0.349, 0.349, 0.089, 0, 0, 0.644, 0.644];
var waterPeriod = { "eurasian-beaver": 1 / 0.44, muskrat: 1 / 2.5, coypu: 0.668, "water-vole": 0.665 };
var { sin: sin8, cos: cos8, max: max7, PI: PI3 } = Math;
var v3 = (point2) => new Vector326().fromArray(point2);
var bell3 = (a, b, t) => sin8(Math.PI * clamp((t - a) / (b - a))) ** 2;
var pulse = (period, start, duration, time) => bell3(0, duration, mod(time - start, period));
function bankGaits(key) {
  if (!swimmers.includes(key) && !burrowers.includes(key))
    throw new RangeError("Unknown riverbank mammal " + String(key));
  return swimmers.includes(key) ? actions.swim : actions.land;
}
function makeBankMammal({
  model,
  ground: ground2 = makeSurface(),
  water: water3 = ground2,
  path: path2,
  activity = swimmers.includes(model?.key) ? "swim" : "walk",
  phase: phase3 = 0
} = {}) {
  const key = model?.key;
  if (!model?.anchors?.legs || model.anchors.legs.length !== 4 || !bankKey(key) || !Number.isFinite(phase3)) {
    throw new TypeError("Expected a riverbank mammal model and a finite phase");
  }
  const actionsForKey = bankGaits(key), aquatic = swimmers.includes(key);
  const mouse2 = key === "house-mouse", cavy2 = key === "guinea-pig", longTail = mouse2 || key === "brown-rat" || key === "black-rat";
  const cadence = mouse2 ? 39 : longTail ? 26 : cavy2 ? 22 : 0;
  const rat = longTail && !mouse2;
  const { anchors } = model, span = anchors.scale - (longTail ? anchors.tailLength : 0);
  const hips = v3(anchors.hips), chest = v3(anchors.chest), neck = v3(anchors.neck);
  const head = v3(anchors.head), ears = anchors.ears.map(v3), eyes = anchors.eyes.map(v3);
  const jaw2 = v3(anchors.jaw), tail = v3(anchors.tail), chin = v3(anchors.chin ?? anchors.jaw), legs = anchors.legs.map((row) => row.map(v3));
  const tailPoints = anchors.tailPoints?.length === 9 ? anchors.tailPoints.map(v3) : Array.from({ length: 9 }, (_, i) => tail.clone().add(new Vector326(-anchors.tailLength * i / 8, 0, 0)));
  const half = hips.clone().lerp(chest, 0.48);
  const skin = Array.from({ length: 34 }, () => new Matrix421());
  const { delta, segment, elbow, extend, hock } = solver(skin);
  const paws = legs.map(() => ({ position: new Vector326(), toe: new Vector326(), up: new Vector326(), planted: true }));
  const pose = Object.assign(makeFrame(), {
    phase: phase3,
    skin,
    transforms: { body: new Matrix421() },
    paws,
    rise: 0,
    flight: 0,
    heading: phase3,
    gait: activity
  });
  const hip = new Vector326(), rib = new Vector326(), mid = new Vector326();
  const skull = new Vector326(), scruff = new Vector326(), size = new Vector326();
  const A = new Vector326(), B = new Vector326(), C = new Vector326(), D = new Vector326();
  const world = new Vector326(), target = new Vector326(), tip = new Vector326(), eyeTarget = new Vector326();
  const tailA = new Vector326(), tailB = new Vector326();
  const vertical = new Vector326(0, 1, 0), lateral = new Vector326(0, 0, 1);
  const land2 = footfall(ground2, path2, phase3, true), pool = aquatic ? footfall(water3, path2, phase3) : null;
  const heel2 = legs.map((leg) => leg[3].clone().setY(model.foot));
  const toes = legs.map((leg) => leg[4].clone().setY(model.foot).add(new Vector326(anchors.toe, 0, 0)));
  const measures = bankMeasures[key], paddleHeight = key === "eurasian-beaver" ? -model.foot * 0.085 : 0;
  const inward = new Matrix421(), trackedPosture = {}, sitToEat = key === "alpine-marmot" || key === "european-ground-squirrel";
  return function sample2(frame = {}) {
    const time = frame.seconds;
    if (!Number.isFinite(time)) throw new RangeError("Expected a finite sample time");
    let mode = frame.gait ?? activity;
    if (!actionsForKey.includes(mode)) mode = "idle";
    const swimming = mode === "swim" || aquatic && !!frame.afloat, fast = mode === "run";
    const gait2 = mode === "walk" ? rat ? ratWalk2 : mouse2 ? mouseWalk : walk6 : fast ? rat ? ratRun : mouse2 ? mouseRun : run2 : null;
    const baseTime = swimming ? waterPeriod[key] : fast && mouse2 ? 0.095 : fast && cavy2 ? 0.32 : measures[1] * (fast ? 0.62 : 1);
    const period = path2 || swimming ? frame.strideSeconds ?? baseTime : 16 / Math.round(16 / baseTime);
    const distance = fast || swimming ? measures[2] : gait2 ? measures[0] : 0;
    const length = distance * 16 / period;
    const laps = max7(1, Math.round(length / (TAU * span * (swimming ? 1.061 : 1.468))));
    const radius = distance ? length / (TAU * laps) : 1;
    const step2 = swimming ? pool : land2;
    const pace = step2.start(pose, frame, time, period, distance, radius);
    const here = pose.uv, c = cos8(pose.heading), s = sin8(pose.heading), surface = swimming ? water3 : ground2;
    const weight = distance ? clamp(frame.strideWeight ?? 1) * (path2 ? smooth(2e-4, span * 0.039, pace) : 1) : 0;
    const cycleAt = frame.stridePhase ?? time / period + phase3 / TAU;
    const beat = TAU * cycleAt, swimBeat = beat + 0.114 * (1 - weight) * sin8(time * 2.39 + phase3);
    const breathing = span * 25e-4 * sin8(time * (mode === "idle" ? 1.5 : 2.6) + phase3);
    const forage2 = mode === "forage" ? 1 : 0;
    const sourceTrack = forage2 ? sampleBurrowTrack(key, "forage", frame.actionTime ?? time, phase3, trackedPosture) : null;
    const alert = mode === "alert" ? 1 : 0;
    const resting = mode === "idle" ? 1 : 0;
    const locomotion = mode === "run" ? weight : 0;
    const cyclePhase = mod(cycleAt, 1);
    const tracked = (rat || cavy2) && gait2 ? weight : 0;
    const bounding = mouse2 && fast ? weight : 0, treading = mouse2 && mode === "walk" ? weight : 0;
    const recoil2 = mouse2 && fast ? frame.actionTime ?? time : -1;
    const torso = cavy2 ? cavyStep : ratStep;
    const stretch2 = tracked ? torso(cyclePhase, cavy2 ? 2 : 3) * (cavy2 ? 0.364 : 0.417) * tracked : bounding ? 0.871 * mouseBound(cyclePhase, 0) * bounding : 0;
    const nod = rat && tracked ? ratStep(cyclePhase, 2) * 0.581 * tracked : recoil2 >= 0 ? mouseStart(recoil2, 1) * 0.34 * weight : 0;
    const sniffAt = mouse2 && alert ? Math.max(0, frame.actionTime ?? mod(time, 8)) : 0;
    const pull2 = sniffAt ? mouseReach(sniffAt, 0) : 0;
    const reach2 = sniffAt ? mouseReach(sniffAt, 1) : 0;
    const mouth = cavy2 && forage2 ? mod(time * 22 / 16 + phase3 / TAU, 1) : 0;
    const flight2 = fast ? (mouse2 ? bell3(0.705, 1, cyclePhase) : bell3(rat ? 0.372 : 0.382, rat ? 0.463 : 0.462, mod(cyclePhase, 0.5))) * weight : 0;
    const rise2 = span * (bounding ? 76e-4 : 46e-4) * flight2;
    const bodySink = span * (4e-3 * forage2 + 8e-3 * resting) + (rat && gait2 ? -model.foot * (fast ? 0.047 : 0.079) * weight : 0) + (mouse2 && gait2 ? -model.foot * (fast ? 0.033 : 0.046) * weight : 0);
    const lookDown = clamp(frame.lookDown ?? (sourceTrack ? 0 : forage2 ? 0.76 : resting ? 0.13 : 0));
    const scan = 0.12 * sin8(time * 1.28 + phase3) + 0.072 * sin8(time * 0.69 - 0.4);
    const lookYaw = frame.lookYaw ?? (treading ? mouseTread(cyclePhase, 2) * treading + scan * 0.19 : scan * (1 - alert * 0.68 - resting * 0.5 - 0.86 * bounding));
    const surfacePhase = swimming ? mod(time * 0.125 + phase3 / TAU, 1) : 0;
    const headWave = swimming ? swimmingCrest(surfacePhase, 0) : 0;
    const waterBob = swimming ? swimmingCrest(surfacePhase, 1) : 0;
    const noseBob = swimming ? swimmingCrest(surfacePhase, 2) : 0;
    const swimBob = swimming ? span * (0.198 * waterBob + 2e-3 * sin8(swimBeat)) * weight + breathing : 0;
    const stance = key === "alpine-marmot" ? 1.143 : key === "european-ground-squirrel" ? 1.234 : key === "european-hamster" ? 0.832 : mouse2 ? 1.086 : longTail ? 0.924 : 0;
    const upright = alert * stance + (sourceTrack?.upright ?? 0) + 2.94 * reach2 - 0.783 * pull2;
    const waterline = key === "eurasian-beaver" ? -0.022 : key === "muskrat" ? -0.023 : key === "coypu" ? -0.014 : -0.026;
    const height = swimming ? span * waterline + swimBob : -model.foot - bodySink + breathing + span * (bounding ? mouseBound(cyclePhase, 2) * bounding : 4e-3 * cos8(beat * 2) * weight) + rise2 + (tracked ? torso(cyclePhase, 1) * span * 0.534 * tracked : 0);
    pose.position.addScaledVector(pose.up, height);
    pose.seconds = time;
    pose.gait = mode;
    pose.rise = rise2;
    pose.flight = flight2;
    pose.state = mode === "swim" ? "swimming" : mode === "forage" ? "foraging" : mode === "alert" ? "watching" : mode === "run" ? "running" : mode === "walk" ? "walking" : "idle";
    pose.action = {
      swimming: "Swimming",
      foraging: "Foraging",
      watching: "Alert",
      running: "Running",
      walking: "Walking",
      idle: "Idle"
    }[pose.state];
    const bodyLength = chest.x - hips.x;
    const walkPitch = tracked ? weight * torso(cyclePhase, 0) : gait2 ? (bounding ? mouseBound(cyclePhase, 1) * bounding : 0.027 * weight * sin8(beat - 0.52)) + (recoil2 >= 0 ? 0.464 * mouseStart(recoil2, 0) * weight : 0) : 0;
    const foragePitch = sourceTrack ? sourceTrack.upright ? 0 : sourceTrack.bodyPitch : -0.126;
    const pitch = (swimming ? 6e-3 * sin8(swimBeat - 0.5) + 0.22 * headWave : walkPitch) + (upright || 0.109 * alert) + forage2 * foragePitch - 0.059 * resting + (mouse2 ? 0 : rat ? 0.044 : cavy2 ? 0.031 : 0.091) * locomotion * sin8(beat);
    const twist = (swimming ? (key === "eurasian-beaver" ? 0.086 : 0.042) * sin8(swimBeat - 0.8) * weight : treading ? -mouseTread(cyclePhase, 3) * treading : (mouse2 ? 8e-3 : 0.034) * weight * sin8(beat + 0.55)) + 0.033 * forage2 * sin8(time * 4.1);
    hip.copy(hips);
    rib.copy(chest);
    const arc = bodyLength * (1 - cos8(pitch));
    const rearSupport = smooth(0, 0.27, Math.abs(upright));
    const rock = 0.416 - 0.358 * rearSupport;
    hip.x += rock * arc - span * 0.011 * forage2 + span * 0.014 * flight2 - 0.52 * bodyLength * stretch2;
    rib.x -= (1 - rock) * arc - span * 0.012 * flight2 - 0.48 * bodyLength * stretch2;
    hip.y -= rock * bodyLength * sin8(pitch) + bodySink * 0.31;
    if (paddleHeight) hip.y += paddleHeight * alert;
    rib.y += (1 - rock) * bodyLength * sin8(pitch) - bodySink * 0.376;
    hip.z -= twist * bodyLength * 0.45;
    rib.z += twist * bodyLength * 0.55;
    mid.copy(hip).lerp(rib, 0.48);
    mid.y += span * (5e-3 * sin8(time * 2.6 + phase3) + (swimming ? 6e-3 * sin8(swimBeat * 2) : bounding ? 0.82 * bounding * mouseBound(cyclePhase, 3) : 4e-3 * locomotion * sin8(beat - 1.2)));
    delta(0, hips, hip, twist * 0.42, -twist, pitch * (0.72 - 0.136 * rearSupport));
    delta(1, half, mid, 0, -twist * 0.62, pitch, size.set(1 + stretch2 + 8e-3 * locomotion, 1 + 6e-3 * breathing / span, 1 + 9e-3 * breathing / span));
    delta(2, chest, rib, -twist * 0.48, twist * 0.31, pitch * 0.927);
    const dip2 = lookDown * (0.241 + 0.064 * sin8(time * 5.7 + phase3));
    scruff.copy(neck).applyMatrix4(skin[2]);
    skull.subVectors(head, neck).applyAxisAngle(vertical, lookYaw * 0.712).applyAxisAngle(lateral, pitch * 0.654 - 0.37 * dip2 + 0.063 * alert).add(scruff);
    skull.x += span * 0.477 * pull2;
    if (bounding) skull.y += span * 0.691 * mouseBound(cyclePhase, 4) * bounding;
    if (treading) {
      skull.x -= span * mouseTread(cyclePhase, 1) * treading;
      skull.z -= span * 0.714 * mouseTread(cyclePhase, 0) * treading;
    }
    skull.y += span * ((swimming ? 0.033 + 0.152 * (noseBob - waterBob) : 0) - 0.038 * lookDown + nod + 0.348 * reach2 + 5e-3 * sin8(time * 2.32 + phase3));
    const sniff = cadence ? (0.39 + 0.61 * pulse(2.24, phase3, 1.312, time)) * sin8(time * cadence + phase3) : 0;
    const gaze = (swimming ? 0.076 + 0.881 * headWave : -0.028) - 0.93 * dip2 + 0.144 * alert - 0.073 * resting + (sourceTrack?.headPitch ?? 0) + 0.036 * sin8(time * 2.81 + phase3) + 0.029 * sniff + 0.85 * nod;
    if (forage2 && !swimming) {
      tip.subVectors(chin, head).applyAxisAngle(lateral, gaze).add(skull);
      surface.point(here.x + c * tip.x - s * tip.z, here.y + s * tip.x + c * tip.z, time, world);
      const floor3 = world.sub(pose.position).dot(pose.up);
      const clearance = span * ((key === "eurasian-beaver" ? 0.021 : 0.014) + 8e-3 * sin8(time * 7.9 + phase3));
      skull.y += clamp(floor3 + clearance - tip.y, -span * 0.112, span * 0.071);
    }
    segment(3, neck, head, scruff, skull);
    delta(4, head, skull, 0.024 * sin8(time * 0.89 + phase3), lookYaw, gaze);
    const blink = max7(
      resting * 0.45,
      0.94 * pulse(4.7, 0.15 + phase3, 0.17, time),
      0.8 * pulse(7.2, 3 + phase3, 0.14, time),
      0.42 * forage2 * (0.5 + 0.5 * sin8(time * 4.9 + phase3))
    );
    for (let i = 0; i < 2; i++) {
      const side2 = i ? 1 : -1;
      const twitch = pulse(4.15, 0.16 + i * 1.46 + phase3, 0.26, time);
      const fold = swimming ? 0.18 : 0;
      delta(
        5 + i,
        ears[i],
        ears[i],
        -side2 * (0.028 + 0.15 * twitch + 0.12 * alert + fold),
        -0.29 * lookYaw + side2 * 0.08 * twitch,
        0.04 * sin8(time * 1.42 + i) - 0.07 * fold
      ).premultiply(skin[4]);
      eyeTarget.copy(eyes[i]);
      eyeTarget.z -= side2 * span * 18e-4 * sin8(lookYaw);
      delta(
        7 + i,
        eyes[i],
        eyeTarget,
        0,
        0,
        0,
        size.set(1, 1 - 0.91 * blink, 1)
      ).premultiply(skin[4]);
    }
    const chew = forage2 ? cavy2 ? clamp(cavyChew(mouth, 0)) : 0.5 + 0.5 * sin8(time * (cadence || (key === "eurasian-beaver" ? 8.5 : 5.2)) + phase3) : 0;
    target.copy(jaw2);
    if (cavy2 && forage2) target.x -= span * 65e-4 * cavyChew(mouth, 1);
    delta(9, jaw2, target, 0, 0, -(cavy2 ? 0.073 : 0.035) * chew - 0.018 * sin8(time * 1.8) * resting).premultiply(skin[4]);
    const paddle = key === "eurasian-beaver", rudder = key === "muskrat";
    const amplitude = swimming && rudder ? weight * (0.1219 * clamp(pace, 0.25, 0.75) - 66e-4) : 0;
    const wave = TAU * 2.35 * time + phase3;
    let previousZ = 0;
    tailA.copy(tailPoints[0]).applyMatrix4(skin[0]);
    for (let i = 0; i < 8 && !cavy2; i++) {
      const u = (i + 0.5) / 8;
      let angle = swimming ? (paddle ? 0.134 : 0.213) * weight * sin8(swimBeat - u * 3.1) : treading ? 0.211 * u + mouseTread(mod(cyclePhase - 0.137 * u, 1), 4) * treading : longTail ? 0.28 * sin8(time * 1.76 - u * 4.4 + phase3) * (0.28 + u) + 0.09 * weight * sin8(beat - u * 6.4) + 0.211 * u : (key === "european-ground-squirrel" ? 0.263 : 0.142) * sin8(time * 2.14 - u * 2.762 + phase3);
      let lift = swimming ? -0.076 + 0.057 * weight * sin8(swimBeat - u * 2.47) : longTail ? 0.218 * Math.exp(-4 * u) + 0.054 * sin8(time * 2.16 - 4 * u + phase3) : (paddle ? 0.178 : rudder ? 0.173 : 0.09) + 0.067 * cos8(time * 2.059 - u * 3);
      if (upright) lift += 0.282 * upright;
      const a = tailPoints[i], b = tailPoints[i + 1];
      if (swimming && rudder) {
        const t = (i + 1) / 8;
        const z = amplitude * t ** 1.5 * sin8(wave - 3.57 * t);
        const link = a.distanceTo(b), level2 = 0.014 + 0.052 * sin8(swimBeat - 0.312 * u);
        lift = Math.atan2(b.y - a.y, a.x - b.x) + level2;
        angle = Math.asin(clamp((z - previousZ) / (link * cos8(level2)), -0.941, 0.941));
        previousZ += link * cos8(level2) * sin8(angle);
      }
      delta(10 + i, a, tailA, 0, angle, lift);
      tailB.copy(b).applyMatrix4(skin[10 + i]);
      const floor3 = longTail ? anchors.tailWidth * 0.61 * (1 - u * 0.77) : span * 0.027;
      if (!swimming && tailB.y < -height + floor3) {
        const change = Math.asin(clamp((tailA.y + height - floor3) / a.distanceTo(b), -0.89, 0.89));
        lift = change + Math.atan2(b.y - a.y, a.x - b.x);
        delta(10 + i, a, tailA, 0, angle, lift);
        tailB.copy(b).applyMatrix4(skin[10 + i]);
      }
      tailA.copy(tailB);
    }
    for (let i = 0; i < 4; i++) {
      const [a, b, c0, d] = legs[i];
      const fore = i < 2, side2 = i % 2 ? 1 : -1, id = 18 + i * 4;
      A.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      const pad = paws[i];
      const gather = fore && forage2 && sitToEat ? clamp(sourceTrack.entry * (1.026 - i * 0.026)) : 0;
      let flex = 0, roll = 0, arm = -1;
      if (swimming) {
        const H = -model.foot;
        if (fore) {
          const tuck = side2 * 0.013 * weight * sin8(swimBeat);
          D.set(A.x + H * (0.467 + tuck), A.y - H * (0.366 + 0.041 * sin8(swimBeat + 0.67) * weight), A.z * 0.735);
          flex = 0.873;
          roll = -0.543 + 0.087 * tuck;
          delta(id + 3, d, D, 0, side2 * 0.238, roll);
        } else {
          const theta = swimBeat + (i === 2 ? 0 : PI3), drive = sin8(theta) * weight;
          const reach3 = cos8(theta) * weight;
          D.set(
            A.x + H * (0.524 * reach3 - 0.262),
            A.y - H * (0.608 + 0.203 * drive - 0.049 * reach3),
            A.z + side2 * H * (0.246 + 0.169 * drive)
          );
          roll = -1.108 - 0.587 * drive + 0.312 * reach3;
          flex = 0.513 - 0.308 * drive;
          delta(id + 3, d, D, 0, side2 * (0.244 + 0.313 * drive), roll);
        }
        pad.toeDown = pad.planted = false;
        pad.up.copy(pose.up);
      } else if (alert && fore && upright > 0) {
        const fold = sin8(time * 2.7 + phase3 + i * 0.21);
        D.set(A.x + span * (0.063 + 8e-3 * fold), A.y - span * (0.094 + 0.019 * fold), A.z * 0.68);
        flex = 0.713;
        roll = -0.764 - 0.214 * fold;
        delta(id + 3, d, D, 0, 0, roll);
        pad.toeDown = pad.planted = false;
        pad.up.copy(pose.up);
      } else {
        const duty = gait2 ? gait2[fore ? 0 : 1] : 1;
        const part = gait2 ? mod(cycleAt + gait2[3 + i], 1) : 0;
        if (rat && fore && gait2) arm = part <= duty ? 0.64 * part / duty : 0.64 + 0.36 * (part - duty) / (1 - duty);
        const air = gait2 ? clamp((part - duty) / (1 - duty)) : 0;
        const arc2 = sin8(PI3 * air) ** 2;
        let lift = arc2 * span * (gait2 ? gait2[2] : 0) * (fore ? 1 : 0.737) * weight;
        const claw = toes[i];
        let x = claw.x + span * (fore ? 8e-3 : -6e-3) * (gait2 ? 1 : 0), z = claw.z;
        if (arm >= 0) x -= -model.foot * (fast ? 0.36 : 0.373);
        if (mouse2 && gait2 && fore) x -= -model.foot * (fast ? 0.242 : 0.255);
        const breakover = smooth(0.697 * duty, duty, part) * (1 - smooth(0.09, 0.74, air));
        roll = -weight * ((fore ? 0.316 : 0.279) * breakover + (fore ? 0.472 : 0.282) * bell3(0.021, 0.784, air));
        if (arm >= 0) roll = -weight * (0.361 * breakover + 0.137 * bell3(0.021, 0.784, air));
        if (mouse2 && fore && gait2) roll = -weight * (0.353 * breakover + 0.192 * arc2);
        flex = arc2 * weight;
        if (forage2 && fore && !sitToEat) {
          const at2 = mod(time * (key === "eurasian-beaver" ? 1.01 : 0.79) + phase3 / TAU + i * 0.5, 1);
          const rake = bell3(0.041, 0.463, at2);
          const measuredReach = sourceTrack?.pawForward;
          const measuredSpread = sourceTrack?.pawSpread;
          const reach3 = measuredReach == null ? 0.039 + 0.062 * rake : clamp(measuredReach * bodyLength / span, -0.035, 0.13) + 0.028 * rake;
          x += span * reach3;
          z += side2 * span * (measuredSpread == null ? 0.016 + 6e-3 * rake : measuredSpread * 0.5 + 6e-3 * rake);
          lift += span * 0.022 * rake;
          flex += 0.336 + 0.412 * rake;
          roll = -0.261 * rake;
        }
        step2.place(pad, x, z, part, duty, lift, weight ? 1 : 0, side2 * span * 7e-3 * arc2);
        if (gather) roll += gather * (0.568 + 0.081 * chew);
        step2.roll(skin[id + 3], claw, roll);
        if (arm >= 0 && air > 0) {
          const hand2 = skin[id + 3];
          target.copy(claw).applyMatrix4(hand2);
          const turn = ratArm(arm, 4) * side2 * weight * bell3(-0.021, 0.975, air);
          hand2.multiply(inward.makeRotationX(turn));
          tip.copy(claw).applyMatrix4(hand2).sub(target);
          hand2.setPosition(world.setFromMatrixPosition(hand2).sub(tip));
        }
        D.copy(d).applyMatrix4(skin[id + 3]);
        pad.planted = pad.toeDown && Math.abs(roll) < 1e-8;
        if (gather) {
          const arc3 = 4 * gather * (1 - gather);
          target.copy(chin).applyMatrix4(skin[4]);
          const spacing = (sourceTrack.pawSpread == null ? 0.078 : sourceTrack.pawSpread * 0.5) * bodyLength;
          target.z += side2 * spacing;
          target.y -= bodyLength * (0.078 + 0.014 * chew);
          target.x += bodyLength * 0.051;
          skin[id + 3].multiply(inward.makeRotationY(side2 * gather * 0.987));
          tip.copy(d).applyMatrix4(skin[id + 3]).sub(D);
          skin[id + 3].setPosition(world.setFromMatrixPosition(skin[id + 3]).sub(tip));
          tip.copy(claw).applyMatrix4(skin[id + 3]);
          target.sub(tip);
          if (sourceTrack.pawForward != null) {
            target.x += 0.161 * (A.x + sourceTrack.pawForward * bodyLength - D.x - target.x);
            target.y += 0.089 * (A.y - sourceTrack.pawNormal * bodyLength - D.y - target.y);
          }
          target.multiplyScalar(gather);
          target.x += bodyLength * 0.098 * arc3;
          target.z += side2 * bodyLength * 0.072 * arc3;
          D.add(target);
          tip.setFromMatrixPosition(skin[id + 3]).add(target);
          skin[id + 3].setPosition(tip);
          flex += gather * 0.713;
          pad.planted = pad.toeDown = false;
          pad.up.lerp(pose.up, gather).normalize();
        }
      }
      if (!swimming && !(alert && fore && upright)) {
        A.x += span * (arm >= 0 ? 7e-3 : fore ? mouse2 ? 0.031 : 0.046 : longTail ? 0.053 : 0.032) * Math.tanh((D.x - d.x) * 7.82 / span) * (1 - gather);
        A.y += span * (fore ? 6e-3 : longTail ? 0.022 : 3e-3) * flex * (1 - gather);
      }
      const shin = c0.distanceTo(d);
      const tilt = (fore ? -0.37 : longTail ? -1 : key === "eurasian-beaver" ? -0.29 : -0.52) - flex * (fore ? 0.34 : 0.3) + clamp(-(D.x - d.x) / span * (fore ? 2.65 : 2.1), -0.67, 0.82);
      if (!fore) hock(a, b, c0, d, A, C, D, tilt);
      else {
        C.set(shin * sin8(tilt), shin * cos8(tilt), c0.z - d.z);
        if (swimming) C.set(-0.84, 0.456, side2 * 0.26).setLength(shin);
        if (gather) C.lerp(tip.set(-0.756, -0.41, side2 * 0.521).multiplyScalar(shin), gather).setLength(shin);
        C.add(D);
        if (arm >= 0) {
          const alpha = ratArm(arm, 2), beta = alpha + ratArm(arm, 3);
          const upper = a.distanceTo(b), lower = b.distanceTo(c0), H = -model.foot;
          const sx = C.x + upper * cos8(alpha) - lower * cos8(beta);
          const sy = C.y - upper * sin8(alpha) + lower * sin8(beta);
          const gain = weight * (fast ? 0.67 : 1);
          const dx = (sx - A.x) / H, dy = (sy - A.y) / H;
          A.x += gain * H * 0.342 * dx / Math.hypot(0.342, dx * 0.79);
          A.y += gain * H * (dy < 0 ? -0.283 * Math.tanh(-dy / 0.283) : 0.196 * Math.tanh(dy / 0.196));
          A.z -= side2 * upper * ratArm(arm, 1) * gain;
        }
        extend(A, C, D, a.distanceTo(b) + b.distanceTo(c0), shin);
      }
      elbow(a, b, c0, A, C, B, fore, side2, alert * 0.78, false, true, gather);
      if (arm >= 0) {
        const turn = 0.093 + ratArm(arm, 0) - ratArm(arm, 1);
        B.sub(A).applyAxisAngle(tip.subVectors(C, A).normalize(), side2 * turn * weight).add(A);
      }
      segment(id, a, b, A, B);
      segment(id + 1, b, c0, B, C);
      segment(id + 2, c0, d, C, D);
      target.copy(heel2[i]).applyMatrix4(skin[id + 3]);
      offset(pad.position, pose, target.x, target.y, target.z);
      target.copy(toes[i]).applyMatrix4(skin[id + 3]);
      offset(pad.toe, pose, target.x, target.y, target.z);
    }
    pose.transforms.body.copy(skin[1]);
    return pose;
  };
}
function bankKey(key) {
  return swimmers.includes(key) || burrowers.includes(key);
}

// ../../maxliebscher/animajs/src/mustelids.js
import { Matrix4 as Matrix422, Quaternion as Quaternion8, Vector3 as Vector327 } from "three";

// ../../maxliebscher/animajs/src/mustelid-tracks.js
var coat = [
  [-50],
  [275],
  [586],
  [827],
  [964],
  [992],
  [931],
  [799],
  [602],
  [337],
  [15],
  [-329],
  [-638],
  [-857],
  [-960],
  [-957],
  [-877],
  [-747],
  [-572],
  [-341]
];
var dryOff = {
  badger: [5.331, 0.236, 1.012, 5.4, 0.455],
  otter: [5.928, 0.209, 0.931, 5, 0.493],
  "pine-marten": [8.257, 0.182, 0.641, 4.4, 0.472],
  "stone-marten": [8.07, 0.188, 0.653, 4.3, 0.481],
  polecat: [8.559, 0.168, 0.627, 4.1, 0.471],
  stoat: [17.432, 0.105, 0.307, 3.7, 0.449],
  "least-weasel": [22.144, 0.103, 0.246, 3.4, 0.424]
};
function wring(m, x, extra = 0) {
  if (!m || x <= 0) return 0;
  const d = m[2] + extra, y = x - m[1];
  if (y >= d) return 0;
  if (y < 0) return -0.215 * m[4] * Math.sin(Math.PI * x / m[1]) ** 2;
  const cycle2 = m[0] * y;
  const roll = extra ? 1e-3 * readTrack(coat, mod(cycle2 + 8e-3, 1), 0, true) : Math.sin(2 * Math.PI * cycle2);
  return m[4] * roll * smooth(0, 0.247, cycle2) * Math.exp(-1.274 * y / d) * (1 - smooth(0.515 * d, d, y));
}
var steering = [
  [151, 106, 60, -5, -25],
  [80, 108, 135, 0, -23],
  [20, 118, 211, -1, -11],
  [10, 98, 182, -2, -7],
  [0, 53, 105, -2, 1],
  [-45, 4, 52, -3, 14],
  [-50, -3, 44, 0, 17],
  [-27, -36, -45, 3, 18],
  [-18, -45, -72, 3, 10],
  [-44, -82, -120, 5, 10],
  [-59, -147, -234, 5, 12],
  [-37, -161, -283, 1, 11],
  [49, -96, -239, -7, 22],
  [144, 103, 63, -14, 12],
  [242, 247, 252, -13, -18],
  [121, 184, 245, -5, -4],
  [92, 132, 171, -2, 2],
  [82, 48, 15, 2, -1],
  [2, -26, -53, 1, 4],
  [-95, -36, 23, 4, 0],
  [-124, -66, -8, 6, 5],
  [-84, -60, -36, 2, -4],
  [-30, -50, -69, 4, -11],
  [-88, -93, -98, 6, 1],
  [-66, -48, -30, 2, -20],
  [-60, -88, -116, 2, -18],
  [-93, -109, -125, 4, -5]
];
function otterSteer(t, lane) {
  const u = mod(t, 4);
  return 1e-3 * readTrack(steering, clamp(u * 30 / 104), lane) * smooth(0, 0.27, u) * (1 - smooth(3.12, 3.47, u));
}
var kick = [
  [43, 11],
  [42, 8],
  [41, 6],
  [36, 7],
  [36, 12],
  [31, 16],
  [21, 17],
  [20, 18],
  [21, 17],
  [19, 19],
  [12, 21],
  [10, 25],
  [1, 30],
  [12, 39],
  [20, 33],
  [32, 19],
  [27, 1]
];
function otterKick(phase3, lane) {
  const q = readTrack(kick, phase3, lane, true);
  return lane ? clamp((q - 1) / 38) : clamp((q - 1) / 42);
}
function otterMeal(out, t) {
  const close2 = 0.067 * smooth(1.7, 2, t) + 0.098 * smooth(2, 2.04, t) + 0.424 * smooth(2.04, 2.08, t) + 0.25 * smooth(2.08, 2.2, t) + 0.161 * smooth(2.2, 2.4, t);
  out.rise = smooth(0.03, 0.53, t) * (1 - smooth(2.561, otterMealSeconds, t));
  out.paws = smooth(0.047, 0.472, t) * (1 - smooth(2.52, 2.991, t));
  out.transfer = smooth(0.372, 0.561, t) * (1 - smooth(2.351, 2.554, t));
  out.raise = smooth(0.493, 0.921, t) * (1 - close2);
  out.gape = 0.39 + 0.193 * smooth(0.414, 0.491, t) - 0.583 * smooth(0.55, 0.672, t) + 0.849 * smooth(1.887, 2, t) * (1 - smooth(2.04, 2.368, t)) + 0.344 * smooth(2.077, 2.341, t) * (1 - smooth(2.459, 2.851, t));
  out.swallow = smooth(2.387, 2.903, t);
  return out;
}
var log = [
  [75, 46],
  [62, 46],
  [41, 45],
  [30, 42],
  [33, 40],
  [44, 42],
  [55, 44],
  [62, 42],
  [68, 42],
  [66, 44],
  [63, 45],
  [53, 48],
  [44, 50],
  [35, 46],
  [26, 42],
  [21, 39],
  [21, 43],
  [26, 47],
  [35, 51],
  [53, 48],
  [67, 47],
  [75, 49],
  [84, 49],
  [88, 47],
  [87, 45]
];
function martenProbe(seconds, lane = 0) {
  const x = readTrack(log, mod(seconds, 4) / 4, lane, true);
  return lane ? (x - 45) * 8e-3 : clamp((85 - x) / 59);
}
var watch = [
  [124, 42],
  [119, 42],
  [96, 32],
  [96, 41],
  [94, 46],
  [90, 41],
  [88, 43],
  [87, 45],
  [86, 46],
  [84, 44],
  [82, 45],
  [76, 38],
  [80, 35],
  [83, 38],
  [84, 38],
  [76, 38],
  [63, 27],
  [58, 19],
  [62, 23],
  [71, 29],
  [88, 40],
  [96, 42],
  [103, 41],
  [104, 46],
  [102, 44],
  [98, 46],
  [90, 44],
  [76, 55],
  [64, 50],
  [55, 51],
  [56, 45],
  [64, 47],
  [73, 56],
  [77, 51],
  [79, 45],
  [81, 53],
  [83, 49],
  [86, 58]
];
function badgerScan(t, lane = 0) {
  const u = clamp(t / 5.92), v7 = readTrack(watch, u, lane);
  return lane ? clamp((50 - v7) / 31) : clamp((123 - v7) / 68);
}

// ../../maxliebscher/animajs/src/mustelids.js
var mustelidActions = Object.freeze([
  "walk",
  "trot",
  "run",
  "bound",
  "forage",
  "alert",
  "idle",
  "rest",
  "swim",
  "shake"
]);
var { sin: sin9, cos: cos9, max: max8, min: min4, sqrt: sqrt5, atan2: atan25, round: round3, abs: abs2, tanh: tanh3 } = Math;
var v4 = (p) => new Vector327().fromArray(p);
var bell4 = (a, b, t) => sin9(Math.PI * clamp((t - a) / (b - a))) ** 2;
var pulse2 = (period, start, duration, t) => bell4(start, start + duration, mod(t, period));
var states = {
  swim: "swimming",
  forage: "foraging",
  alert: "watching",
  rest: "resting",
  bound: "bounding",
  run: "running",
  trot: "trotting",
  walk: "walking",
  idle: "idle",
  shake: "shaking"
};
var labels = {
  swimming: "Swimming",
  digging: "Digging",
  foraging: "Foraging",
  watching: "Alert",
  resting: "Resting",
  bounding: "Bounding",
  running: "Running",
  trotting: "Trotting",
  walking: "Walking",
  idle: "Idle",
  shaking: "Shaking"
};
var lead = 0.35;
var cycles = {
  walk: [1, 1, 0.654, 0.672, 0.139, 0, 0.5, 0.748, 0.248],
  trot: [2, 0.684, 0.443, 0.458, 0.218, 0, 0.5, 0.529, 0.029],
  run: [3, 0.518, 0.309, 0.344, 0.296, 0, 0.143, 0.638, 0.523],
  bound: [4, 0.554, 0.277, 0.262, 0.312, 0, 0.051, 0.421, 0.463],
  swim: [5, 1.083, 0, 0, 0, 0, 0.5, 0.684, 0.184]
};
function makeMustelid({ model, ground: ground2 = makeSurface(), water: water3 = ground2, path: path2, activity = "walk", phase: phase3 = 0, loopSeconds = 0 } = {}) {
  const key = model?.key, c = model?.anchors, motion = prowlMeasures[key];
  if (c?.legs?.length !== 4 || !motion || !Number.isFinite(phase3) || !(loopSeconds >= 0 && Number.isFinite(loopSeconds)))
    throw new TypeError("Expected a mustelid, finite phase and a non-negative loop length");
  const brock = key === "badger", otter = key === "otter", small = key === "stoat" || key === "least-weasel";
  const marten = key.endsWith("marten"), span = model.span, H = -model.foot;
  const hips = v4(c.hips), chest = v4(c.chest), neck = v4(c.neck), head = v4(c.head), jaw2 = v4(c.jaw), nose = v4(c.nose);
  const ears = c.ears.map(v4), eyes = c.eyes.map(v4), eyeH = c.eyeSize[1], legs = c.legs.map((row) => row.map(v4));
  const tail = v4(c.tail), link = c.tailLength / 8, spine = hips.clone().lerp(chest, 0.5);
  const backLength = hips.distanceTo(chest), neckLength = chest.distanceTo(head);
  const skin = Array.from({ length: 34 }, () => new Matrix422());
  const { delta, shaft, segment, elbow, extend } = solver(skin);
  const paws = legs.map(() => ({ position: new Vector327(), toe: new Vector327(), up: new Vector327(), planted: false }));
  const pose = Object.assign(makeFrame(), { phase: phase3, skin, transforms: { body: new Matrix422() }, paws, rise: 0, flight: 0 });
  const hip = new Vector327(), rib = new Vector327(), mid = new Vector327(), skull = new Vector327(), scruff = new Vector327();
  const A = new Vector327(), B = new Vector327(), C = new Vector327(), D = new Vector327(), tip = new Vector327();
  const size = new Vector327(), q = new Vector327(), r = new Vector327(), temp = new Vector327(), next = new Vector327();
  const previous = path2 ? null : skin.map(() => new Matrix422());
  let before = null, transition = -Infinity, lastTime = -Infinity, lastMode = "", phaseOffset = phase3 / TAU, lastPeriod = 1;
  const left = new Quaternion8(), right = new Quaternion8(), other2 = new Vector327();
  let along, speed, now, facing;
  function trail3(t, out) {
    const d = along + speed * (t - now);
    const drift = span * (0.8 * (sin9(d / (span * 3.8) + phase3 * 0.29) - sin9(phase3 * 0.29)) + 0.25 * (sin9(d / (span * 2.15) - phase3 * 0.41) - sin9(-phase3 * 0.41)));
    return out.set(d * cos9(facing) - drift * sin9(facing), d * sin9(facing) + drift * cos9(facing));
  }
  const route3 = path2 || (loopSeconds ? null : trail3);
  const land2 = footfall(ground2, route3, phase3, true), pool = otter ? footfall(water3, route3, phase3) : null;
  const catchPose = otter && c.lip ? { grip: new Vector327() } : null;
  const heel2 = c.legs.map((row) => v4(row[4]).setY(model.foot));
  const claws = heel2.map((a, i) => a.clone().add(new Vector327(c.pawLength * 0.786 + c.clawLength * (i >= 2 && brock ? 0.472 : 0.865), 0, 0)));
  return (frame) => {
    const t = now = frame.seconds;
    if (!Number.isFinite(t)) throw new RangeError("Expected a finite sample time");
    let mode = frame.gait || activity || "walk";
    if (!mustelidActions.includes(mode) || mode === "swim" && !otter) mode = "idle";
    const swim = mode === "swim" || otter && !!frame.afloat;
    const gait2 = swim ? cycles.swim : cycles[mode], bound3 = mode === "bound", run3 = mode === "run";
    const rest = mode === "rest" ? 1 : 0, dig = mode === "forage" && brock;
    const sniffAt = frame.actionTime ?? t + phase3 * 4 / TAU;
    const probing = mode === "forage" && (marten || key === "polecat");
    const feed = mode === "forage" ? probing ? 0.092 + 0.908 * martenProbe(sniffAt) : 1 : 0;
    const watch2 = mode === "alert" ? 1 : clamp(frame.alarm ?? 0);
    const alertAge = max8(0, frame.actionTime ?? t);
    const rearCue = small && mode === "alert" ? smooth(0, 0.25, alertAge) * (1 - smooth(1.75, 2.25, alertAge)) : 0;
    const rear2 = rearCue * (key === "least-weasel" ? 1 : key === "stoat" ? 0.5 : 0);
    const wet = mode === "shake" && !swim ? dryOff[key] : null;
    const since = wet ? mod(t + phase3 * wet[3] / TAU, wet[3]) - lead : 0;
    const lag = wet ? 0.6 / wet[0] : 0;
    const brace = wet ? smooth(0, wet[1], since) * (1 - smooth(wet[1] + 0.7 * wet[2], wet[1] + wet[2] + lag, since)) : 0;
    const rollHead = wring(wet, since), rollNeck = 0.93 * wring(wet, since - 0.12 * lag);
    const rollRib = 0.802 * wring(wet, since - 0.4 * lag), rollMid = 0.54 * wring(wet, since - 0.7 * lag);
    const rollHip = 0.34 * wring(wet, since - lag);
    const collar = brock ? mode === "walk" ? 2.98 : mode === "trot" ? 3.64 : 0 : 0;
    const pace = collar ? 2 / collar : swim ? 0.936 : gait2 ? motion[0] * gait2[1] : 1;
    const period = frame.strideSeconds > 0 ? frame.strideSeconds : loopSeconds ? loopSeconds / max8(1, round3(loopSeconds / pace)) : pace;
    const drive = gait2 ? clamp(frame.strideWeight ?? 1) : 0;
    const distance = gait2 ? motion[gait2[0]] * drive : 0;
    speed = distance / period;
    along = frame.pathDistance ?? speed * t;
    facing = frame.heading ?? phase3;
    if (t < lastTime - 1e-6) {
      transition = -Infinity;
      lastMode = "";
      phaseOffset = phase3 / TAU;
    } else if (previous && lastMode && lastMode !== mode && t > lastTime && t - lastTime < 0.126) {
      before ??= previous.map((m) => m.clone());
      for (let j = 0; j < 34; j++) before[j].copy(previous[j]);
      transition = t;
      phaseOffset += t / lastPeriod - t / period;
    }
    const cycleAt = frame.stridePhase ?? t / period + phaseOffset;
    const unit2 = mod(cycleAt, 1), beat = TAU * unit2;
    const length = speed * loopSeconds;
    const radius = length > 0 ? length / (TAU * max8(1, round3(length / (TAU * span * (swim ? 1.08 : 1.55))))) : 1;
    const rig = swim ? pool : land2;
    const measured = rig.start(pose, frame, t, period, distance, radius);
    const power = drive * (path2 ? smooth(1e-4, 0.032 * span, measured) : 1);
    const gaitPower = swim ? 0 : power;
    const wave = sin9(beat * 2 - 0.386), breathe = sin9(t * (rest ? 1.53 : small ? 5.39 : 3.26) + phase3);
    const steerAt = t + phase3 * 4 / TAU;
    const immersion = swim ? clamp(frame.submerged ?? 0) : 0;
    const meal = catchPose && swim && frame.feedingFish ? otterMeal(catchPose, sniffAt) : null;
    if (otter) pose.meal = meal;
    const handle = meal?.rise ?? 0;
    const jawAim = otter ? clamp(frame.jawAim ?? 0) : 0, gape = otter ? clamp(meal?.gape ?? frame.bite ?? 0) : 0;
    const dive3 = immersion * power, surface = swim ? (1 - immersion) * power : 0;
    const steerRoot = surface ? otterSteer(steerAt, 0) * surface : 0;
    const steerMid = surface ? otterSteer(steerAt, 1) * surface : 0;
    const steerTip = surface ? otterSteer(steerAt, 2) * surface : 0;
    const kick2 = dive3 * (bell4(0.03, 0.383, unit2) - 0.87 * bell4(0.554, 0.969, unit2));
    const heave = collar ? min4(0.109 * H, (mode === "walk" ? 0.336 : 0.792) * 9.81 / (4 * TAU * collar * collar)) * wave * gaitPower : 0;
    const airborne2 = bound3 ? bell4(0.724, 1, unit2) + 0.226 * bell4(0.328, 0.421, unit2) : run3 ? bell4(0.452, 0.523, unit2) * 0.129 : mode === "trot" ? (brock ? 8e-3 : 0.186) * bell4(0.455, 0.5, mod(unit2, 0.5)) : 0;
    const spring2 = bound3 || run3 ? gaitPower : 0;
    const tuck = bell4(0.076, 0.711, unit2) * spring2;
    const rise2 = H * (bound3 ? 0.243 : run3 ? 0.111 : 0.046) * airborne2 * power;
    const flex = (brock ? 0.115 : otter ? 0.189 : 0.263) * tuck;
    const bodyH = H * (1 - (brock ? 0.314 : otter ? 0.251 : small ? 0.312 : 0.416) * rest - (brock ? 0.157 : otter ? 0.068 : 0.119) * feed - 0.034 * brace + 0.016 * breathe + (collar ? 0 : gaitPower) * ((mode === "trot" ? 0.047 : 0.022) * cos9(beat * 2 - 2.37)) + 0.081 * tuck) + rise2 + 0.458 * heave;
    const height = swim ? -H * (0.262 + 0.967 * immersion) + H * ((0.034 * sin9(beat) + 0.013 * sin9(beat * 2 + 0.7)) * surface + 8e-3 * breathe) : bodyH;
    pose.position.addScaledVector(pose.up, height);
    pose.seconds = t;
    pose.gait = mode;
    pose.rise = rise2;
    pose.flight = airborne2 * power;
    pose.state = dig ? "digging" : mode === "walk" && !power ? "idle" : mode === "shake" && swim ? "swimming" : states[mode];
    pose.action = meal ? meal.raise > 0.44 ? "Holding fish" : "Feeding" : swim && immersion > 0.55 ? "Diving" : labels[pose.state];
    const seek = mod(alertAge, 8);
    const scan = brock && watch2 ? watch2 * badgerScan(seek) * (1 - smooth(6.51, 7.85, seek)) : watch2;
    const spanX = chest.x - hips.x;
    const nod = spring2 * (0.171 * cos9(beat + 0.775) - 0.086 * tuck);
    const twist = swim ? 0.034 * surface * sin9(beat - 0.8) - 0.176 * steerRoot : 0.068 * gaitPower * sin9(beat + 0.45) + 0.032 * feed * sin9(t * 4.3);
    const push2 = H * ((small ? 0.083 : marten ? 0.323 : 0.174) * scan - 0.116 * feed - 0.039 * rest);
    const counter = collar ? -0.542 * heave : H * (0.044 * wave * gaitPower + 0.021 * surface * sin9(beat) + 0.096 * kick2);
    hip.copy(hips);
    rib.copy(chest);
    hip.x += spanX * flex * 0.5;
    rib.x -= spanX * flex * 0.5 + 0.22 * push2;
    hip.y += counter - 0.376 * spanX * nod;
    rib.y += push2 - counter + 0.558 * spanX * nod;
    hip.z -= twist * spanX * 0.38;
    rib.z += twist * spanX * 0.42;
    if (rear2) {
      const theta = atan25(rib.y - hip.y, rib.x - hip.x) + 1.373 * rear2;
      rib.x = hip.x + backLength * cos9(theta);
      rib.y = hip.y + backLength * sin9(theta);
    }
    if (handle) {
      const lean2 = atan25(rib.y - hip.y, rib.x - hip.x) + 0.286 * handle;
      hip.y -= H * 0.201 * handle;
      rib.x = hip.x + backLength * cos9(lean2);
      rib.y = hip.y + backLength * sin9(lean2);
      meal.grip.set(rib.x + H * 1.011, rib.y + H * 0.236, rib.z);
    }
    mid.copy(hip).lerp(rib, 0.5);
    mid.y += H * (0.014 * breathe + 0.277 * tuck + 0.04 * surface * sin9(beat * 2) - 0.154 * kick2);
    if (surface) mid.z += span * otterSteer(steerAt, 3) * surface;
    const slope3 = atan25(rib.y - hip.y, rib.x - hip.x) - atan25(chest.y - hips.y, spanX);
    delta(0, hips, hip, twist * 0.42 + rollHip, -twist, slope3 * 0.723 + 0.589 * flex - 0.21 * kick2);
    delta(1, spine, mid, rollMid, -twist * 0.72, slope3, size.set(1 - flex * 0.857, 1 + 0.013 * breathe, 1 + 0.02 * breathe));
    delta(2, chest, rib, -twist * 0.55 + rollRib, twist * 0.35, slope3 * 0.731 - 0.654 * flex);
    const inspect2 = 0.097 * sin9(t * 1.243 + phase3) + 0.073 * sin9(t * 0.71 - 0.3);
    const turn = brock && watch2 ? 0.484 * badgerScan(seek, 1) * scan : 0;
    let look = frame.lookYaw ?? inspect2 * (1 - 0.37 * scan - 0.76 * rest) * (1 - 0.8 * brace) * (1 - immersion) + turn + (surface ? surface * otterSteer(steerAt, 4) * 2.65 : 0);
    if (handle) look += (0.121 * meal.raise - look) * handle;
    const sniff = 0.5 + 0.5 * sin9(t * (small ? 7.891 : 4.71) + phase3);
    const dip2 = clamp(frame.lookDown ?? feed);
    const rearView = brock && mode === "alert" ? 1 - scan : 0;
    const gather = (brock ? 0.121 : 0.168) * gaitPower * cos9(beat - 1.11);
    skull.copy(head).add(q.subVectors(rib, chest));
    skull.x += H * (0.037 * scan - 0.046 * rest + 0.031 * gather - 0.062 * rearView);
    skull.y += H * (0.043 * breathe + (collar ? 0 : 0.044) * wave * gaitPower + 0.13 * scan - 0.116 * rest - 0.219 * tuck - 0.052 * brace);
    skull.z -= H * (0.391 * sin9(look) + 0.021 * sin9(t * 3.8 + phase3));
    if (small && mode === "alert") {
      const tilt = atan25(head.y - chest.y, head.x - chest.x) + 0.179 + 0.876 * rear2;
      const length2 = sqrt5(max8(0, neckLength ** 2 - (skull.z - rib.z) ** 2));
      skull.x = rib.x + length2 * cos9(tilt);
      skull.y = rib.y + length2 * sin9(tilt);
    }
    let gaze = (brock ? -0.124 : -0.076) + 0.028 * sin9(3.21 * t + phase3) + 0.084 * gather + 0.121 * scan - 0.151 * rest - 0.11 * brace;
    if (rear2) gaze += rear2 * (0.161 + 0.074 * sin9(t * 4.138 + phase3));
    if (swim) {
      skull.y += H * (0.131 * (1 - immersion) - 0.021 * surface * sin9(beat) - 0.21 * dip2 + 0.143 * jawAim);
      gaze = 0.024 + 0.029 * surface * sin9(beat - 1.12) - 0.719 * dip2 + 0.18 * scan - 0.057 * kick2 + 0.062 * jawAim;
      if (handle) {
        const theta = 0.891 + 0.384 * meal.raise;
        const reach2 = sqrt5(max8(0, neckLength ** 2 - (skull.z - rib.z) ** 2));
        skull.x += handle * (rib.x + reach2 * cos9(theta) - skull.x);
        skull.y += handle * (rib.y + reach2 * sin9(theta) - skull.y);
        gaze += handle * (-0.728 + 0.616 * meal.raise - gaze);
      }
    } else if (dip2 || rearView || rest) {
      const angle = -(brock ? 0.769 : otter ? 0.64 : 0.861) - 0.057 * sniff - (probing ? martenProbe(sniffAt, 1) : 0);
      const amount = dip2 + rearView * 0.838;
      gaze += (angle - gaze) * amount;
      const snout2 = H * (0.122 + 0.036 * sniff) + c.noseSize * 0.446;
      const target = snout2 - height - (nose.x - head.x) * sin9(gaze) - (nose.y - head.y) * cos9(gaze);
      skull.y += (target - skull.y) * amount;
      skull.x -= H * 0.212 * amount;
      if (rest) {
        skull.y = H * (otter ? 0.501 : brock ? 0.482 : small ? 0.511 : marten ? 0.408 : 0.474) - height;
        gaze += 0.038;
      }
    }
    scruff.copy(neck);
    scruff.lerp(q.copy(neck).add(temp.subVectors(rib, chest)), 0.512);
    scruff.addScaledVector(temp.subVectors(skull, head), 0.488);
    const lean = atan25(skull.y - rib.y, skull.x - rib.x) - atan25(head.y - chest.y, head.x - chest.x);
    delta(3, neck, scruff, rollNeck, look * 0.49, lean * 0.816);
    delta(4, head, skull, 0.041 * sin9(t * 0.907 + phase3) + rollHead, look, gaze);
    const blink = max8(0.978 * rest, 0.9 * brace, 0.969 * pulse2(4.87, 0.11 + phase3, 0.19, t), 0.943 * pulse2(7.11, 3.02 + phase3, 0.16, t));
    const flop = wet ? (brock ? 0.4 : marten ? 0.75 : 0.55) * (wring(wet, since - 0.25 / wet[0] - 0.012, 1.6 / wet[0]) - rollHead) : 0;
    for (let i = 0; i < 2; i++) {
      const side2 = i ? 1 : -1, twitch = pulse2(4.33, 0.12 + i * 1.55 + phase3, 0.3, t);
      delta(
        5 + i,
        ears[i],
        ears[i],
        flop - side2 * (0.04 + 0.261 * twitch + 0.108 * scan + 0.2 * brace + (swim ? 0.28 : 0)),
        -0.23 * look + side2 * 0.214 * twitch,
        0.078 * sin9(t * 1.4 + i) - 0.113 * rest
      ).premultiply(skin[4]);
      q.copy(eyes[i]);
      q.y -= eyeH * 0.279 * blink;
      delta(7 + i, eyes[i], q, 0, 0, 0, size.set(1, 1 - 0.962 * blink, 1)).premultiply(skin[4]);
    }
    delta(9, jaw2, jaw2, 0, 0, -0.038 * sniff * feed - 0.011 * rest - (c.lip ? 0.444 : 0.152) * gape).premultiply(skin[4]);
    tip.copy(tail).applyMatrix4(skin[0]);
    q.copy(tail);
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8;
      const quiet = brock ? -0.661 + 0.591 * u : otter ? -0.284 + 0.359 * u : marten ? -0.496 + 0.477 * u : -0.428 + 0.384 * u;
      let pitch, yaw;
      if (swim) {
        const z = 2 * u - 1;
        yaw = steerMid + 0.5 * z * (steerTip - steerRoot) + z * z * (0.5 * (steerRoot + steerTip) - steerMid);
        const delay = 0.195 * u;
        pitch = (-0.064 + 0.026 * sin9(beat - u * 2.83)) * surface + dive3 * (0.401 * bell4(8e-3 + delay, 0.306 + delay, unit2) - 0.526 * bell4(0.548 + delay, 0.831 + delay, unit2));
      } else {
        pitch = quiet + 0.058 * sin9(t * 1.117 - u * 2.137 + phase3) + 0.288 * spring2 * sin9(beat - 2.4 * u) + 0.149 * spring2 + 0.219 * scan + 0.056 * feed;
        yaw = (marten ? 0.312 : otter ? 0.238 : 0.16) * sin9(t * 2.412 - u * 3.414 + phase3) + 0.129 * spring2 * sin9(beat - 2.112 * u) + (rest ? 1.48 * max8(0.093, u * 1.75) : 0) + (wet ? (otter ? 0.5 : brock ? 0.7 : 1) * (0.45 + 0.85 * u) * wring(wet, since - lag * (1 + 0.9 * u), 0.3 / wet[0]) : 0);
      }
      next.set(-cos9(yaw) * cos9(pitch), sin9(pitch), sin9(yaw) * cos9(pitch)).multiplyScalar(link).add(tip);
      if (!swim) {
        const radius2 = otter ? 0.397 - 0.282 * u : marten ? 0.302 : brock ? 0.231 : 0.192;
        next.y = max8(next.y, -height + H * (radius2 * (1 - u ** 5) + 0.058));
      }
      r.copy(q);
      r.x -= link;
      segment(10 + i, q, r, tip, next);
      tip.copy(next);
      q.copy(r);
    }
    for (let i = 0; i < 4; i++) {
      const [a, b, c0, d] = legs[i], fore = i < 2, side2 = i % 2 ? 1 : -1, id = 18 + i * 4;
      const pad = paws[i], joint = fore ? 2 : 0;
      A.copy(a).applyMatrix4(skin[joint]);
      let flexion = 0, roll = 0;
      const tuckPaw = fore && rear2 ? rearCue : 0;
      const carry = fore && meal ? meal.paws : 0;
      if (swim) {
        const at2 = mod(unit2 - 0.5 * (i % 2), 1);
        if (fore) {
          A.z -= side2 * H * 0.131;
          const sweep2 = surface * bell4(0.36, 0.762, at2);
          D.set(
            A.x - H * (0.377 - 0.615 * sweep2 + 0.319 * dive3),
            A.y - H * (0.499 + 0.257 * sweep2 - 0.208 * dive3),
            side2 * H * (0.504 + 0.151 * sweep2 - 0.048 * dive3)
          );
          roll = -2.307 + 1.131 * sweep2 - 0.19 * dive3;
          flexion = 0.449 + 0.241 * (1 - sweep2);
          if (carry) {
            A.x += H * 0.088 * carry;
            D.lerp(q.copy(meal.grip).add(temp.set(-0.151 * H, -0.164 * H, side2 * 0.253 * H)), carry);
            roll += (0.528 - roll) * carry;
          }
        } else {
          const back3 = otterKick(at2, 0), down = otterKick(at2, 1);
          const stroke2 = smooth(0.024, 0.367, unit2) * (1 - smooth(0.557, 0.934, unit2));
          const push3 = surface * back3 + dive3 * stroke2;
          const depth = surface * down + dive3 * (0.29 * bell4(4e-3, 0.365, unit2) + 0.767 * bell4(0.572, 0.993, unit2));
          D.set(
            A.x - H * (0.128 + 0.669 * push3),
            A.y - H * (0.28 + 0.546 * depth - 0.214 * stroke2 * dive3),
            A.z + side2 * H * (0.088 + 0.133 * depth)
          );
          roll = -1.263 - 1.358 * push3 - 0.196 * dive3;
          flexion = 0.591 - 0.325 * push3;
        }
        delta(id + 3, d, D, 0, side2 * (0.167 + 0.172 * flexion + 0.413 * carry), roll);
        pad.planted = pad.toeDown = false;
        pad.up.copy(pose.up);
      } else {
        const duty = gait2 ? gait2[fore ? 2 : 3] : 1;
        const part = gait2 ? mod(cycleAt - gait2[5 + i], 1) : 0;
        const air = clamp((part - duty) / max8(1e-3, 1 - duty));
        const arc = sin9(air * Math.PI) ** 2;
        const scrape = dig && fore;
        const scoop2 = scrape ? mod(t * 1.776 + 0.5 * i + phase3, 1) : 0;
        const sweep2 = scrape ? sin9(scoop2 * TAU) : 0;
        const tip0 = claws[i];
        const x = tip0.x + H * ((fore ? -0.112 : 0.094) * gaitPower + (fore ? 0.089 : 0.314) * rest + (scrape ? 0.322 * sweep2 - 0.048 : 0));
        const z = tip0.z * (1 + 0.138 * rest);
        const lift = arc * (gait2 ? H * gait2[4] * power : 0) * (fore ? 1 : 0.876) + (part > duty ? rise2 : 0) + (scrape ? 0.199 * H * bell4(0.491, 0.997, scoop2) : 0);
        rig.place(pad, x, z, part, duty, lift, power, side2 * H * (0.047 * arc * gaitPower + 0.051 * sweep2));
        const pushOff = smooth(duty * 0.671, duty, part) * (1 - smooth(0.09, 0.74, air));
        roll = -gaitPower * ((fore ? 0.429 : 0.553) * pushOff + (fore ? 0.745 : 0.466) * bell4(0.016, 0.738, air)) - (scrape ? 0.481 * (0.5 + 0.5 * cos9(scoop2 * TAU)) : 0);
        roll -= tuckPaw * (0.744 + 0.087 * sin9(t * 5.31 + phase3 + side2 * 0.54));
        rig.roll(skin[id + 3], tip0, roll);
        D.copy(d).applyMatrix4(skin[id + 3]);
        pad.planted = pad.toeDown && abs2(roll) < 1e-8 && !scrape;
        if (scrape) pad.toeDown = false;
        if (tuckPaw) {
          q.set(A.x - a.x + H * 0.17 * tuckPaw, A.y - a.y + H * (0.118 * tuckPaw - 0.081), 0);
          q.y += H * 0.019 * tuckPaw * sin9(4.2 * t + side2);
          q.z += side2 * H * 0.047 * tuckPaw;
          D.add(q);
          temp.setFromMatrixPosition(skin[id + 3]).add(q);
          skin[id + 3].setPosition(temp);
          pad.planted = pad.toeDown = false;
        }
        flexion = arc * gaitPower + 0.536 * abs2(sweep2);
      }
      const wanted = D.x - d.x;
      if (!swim) A.x += H * 0.32 * tanh3(wanted * (fore ? 1.262 : 0.618) / H) * (1 - tuckPaw);
      const tilt = atan25(c0.x - d.x, c0.y - d.y);
      const angle = tilt + (fore ? -0.615 : 0.794) * roll - (fore ? 0.271 : 0.199) * flexion;
      const shank = d.distanceTo(c0);
      C.set(D.x + sin9(angle) * shank, D.y + cos9(angle) * shank, D.z + c0.z - d.z);
      const reach2 = a.distanceTo(b) + b.distanceTo(c0);
      if (swim) {
        const fold = fore ? -0.361 - 1.955 * carry : 0.556;
        C.set(sin9(fold), cos9(fold), side2 * (fore ? -0.231 + 0.809 * carry : 0.116)).setLength(shank).add(D);
        extend(A, C, D, reach2, shank);
      } else {
        q.subVectors(C, A);
        const over = q.length() - reach2 * 0.939;
        const give = 0.5 * (over + sqrt5(over * over + H * H * 37e-4));
        A.addScaledVector(q.normalize(), give);
      }
      elbow(a, b, c0, A, C, B, fore, side2, rest, false, true, tuckPaw * 0.66 + 0.778 * carry);
      shaft(id, a, b, A, B);
      shaft(id + 1, b, c0, B, C);
      shaft(id + 2, c0, d, C, D);
    }
    if (previous) {
      const blend = transition > -Infinity ? smooth(transition, transition + 0.28, t) : 1;
      if (transition > -Infinity && blend < 1) for (let i = 0; i < skin.length; i++) {
        if (!blend) {
          skin[i].copy(before[i]);
          continue;
        }
        before[i].decompose(q, left, size);
        skin[i].decompose(r, right, other2);
        skin[i].compose(q.lerp(r, blend), left.slerp(right, blend), size.lerp(other2, blend));
      }
      for (let j = 0; j < 34; j++) previous[j].copy(skin[j]);
    }
    for (let i = 0; i < 4; i++) {
      const pad = paws[i];
      q.copy(heel2[i]).applyMatrix4(skin[21 + i * 4]);
      offset(pad.position, pose, q.x, q.y, q.z);
      q.copy(claws[i]).applyMatrix4(skin[21 + i * 4]);
      offset(pad.toe, pose, q.x, q.y, q.z);
      if (previous && t < transition + 0.28) pad.planted = pad.toeDown = false;
    }
    lastTime = t;
    lastPeriod = period;
    lastMode = mode;
    return pose;
  };
}

// ../../maxliebscher/animajs/src/ungulates.js
import { Matrix4 as Matrix423, Vector2 as Vector213, Vector3 as Vector329 } from "three";

// ../../maxliebscher/animajs/src/stock-repose.js
import { Vector3 as Vector328 } from "three";

// ../../maxliebscher/animajs/src/hoof-breeds.js
var rows3 = {
  equine: ["bay", "grey", "draft", "pony", "foal", "donkey", "haflinger", "friesian", "mule", "donkey-foal", "pony-foal"],
  cattle: ["holstein", "fleck", "highland", "bull", "buffalo", "dairy-calf", "swiss", "angus", "galloway", "limousin", "jersey", "fleck-calf", "highland-calf", "buffalo-calf"],
  sheep: ["sheep", "wool-ram", "lamb", "heath", "merino", "blackhead", "shorn"],
  goat: ["dairy", "billy", "kid", "pygmy", "boer-goat", "alpine-goat"],
  camelid: ["alpaca", "llama", "alpaca-cria", "llama-cria"],
  pig: ["sow", "boar", "piglet", "mangalica", "vietnamese", "miniature-pig"]
};
var juvenile = /* @__PURE__ */ new Set(["foal", "donkey-foal", "pony-foal", "dairy-calf", "fleck-calf", "highland-calf", "buffalo-calf", "lamb", "kid", "piglet", "alpaca-cria", "llama-cria"]);
var portraits = {
  haflinger: "draft",
  friesian: "bay",
  mule: "donkey",
  "donkey-foal": "donkey",
  "pony-foal": "foal",
  swiss: "bull",
  angus: "bull",
  galloway: "bull",
  limousin: "bull",
  jersey: "bull",
  "fleck-calf": "dairy-calf",
  "highland-calf": "highland",
  "buffalo-calf": "buffalo",
  heath: "sheep",
  merino: "sheep",
  blackhead: "sheep",
  shorn: "sheep",
  pygmy: "billy",
  "boer-goat": "dairy",
  "alpine-goat": "dairy",
  mangalica: "sow",
  vietnamese: "boar",
  "miniature-pig": "sow",
  "alpaca-cria": "alpaca",
  "llama-cria": "llama"
};
var traits = /* @__PURE__ */ new Map();
for (const [family, types] of Object.entries(rows3)) for (const type of types)
  traits.set(type, Object.freeze({ family, young: juvenile.has(type), portrait: portraits[type] ?? type }));
var other = Object.freeze({ family: "wild", young: false });
var hoofBreed = (type) => traits.get(type) ?? other;
var nursingPitch = (height, neck, muzzle) => Math.max(0.093, Math.min(0.762, 0.567 + 1.04 * height / (neck + muzzle)));
var farmStockKeys = Object.freeze([
  "haflinger",
  "friesian",
  "mule",
  "donkey-foal",
  "pony-foal",
  "brown-swiss",
  "angus",
  "galloway",
  "limousin",
  "jersey",
  "simmental-calf",
  "highland-calf",
  "buffalo-calf",
  "heath-sheep",
  "merino",
  "blackhead-sheep",
  "shorn-sheep",
  "pygmy-goat",
  "boer-goat",
  "alpine-goat",
  "mangalica",
  "vietnamese-pig",
  "miniature-pig",
  "alpaca-cria",
  "llama-cria"
]);

// ../../maxliebscher/animajs/src/stock-repose.js
var { sin: sin10, cos: cos10, sqrt: sqrt6, atan2: atan26, max: max9, min: min5, asin, PI: PI4 } = Math;
var mix3 = (a, b, t) => a + (b - a) * t;
var lie = [
  [0, 0, 0, -936, -498],
  [0, 0, 24, -947, -515],
  [0, 0, 67, -898, -485],
  [0, 49, 116, -824, -421],
  [0, 58, 162, -837, -429],
  [18, 61, 239, -879, -448],
  [35, 119, 284, -831, -457],
  [31, 128, 349, -849, -447],
  [18, 164, 407, -791, -403],
  [9, 272, 474, -694, -363],
  [18, 423, 522, -653, -347],
  [35, 553, 554, -596, -291],
  [88, 718, 574, -552, -246],
  [140, 754, 606, -509, -227],
  [193, 758, 641, -498, -208],
  [263, 819, 685, -465, -213],
  [439, 851, 755, -444, -198],
  [632, 881, 848, -383, -173],
  [912, 937, 924, -288, -149],
  [1e3, 971, 980, -134, -124],
  [1e3, 991, 996, 7, -90],
  [1e3, 1e3, 1e3, 103, -63],
  [1e3, 1e3, 1e3, 132, -48]
];
var rise = [
  [1e3, 1e3, 1e3, 132, -48],
  [1e3, 975, 1011, 144, -74],
  [1e3, 843, 1043, 83, -115],
  [1e3, 757, 1043, 62, -57],
  [975, 657, 983, -26, 21],
  [924, 643, 839, -216, 56],
  [797, 700, 717, -335, 29],
  [570, 686, 642, -282, 66],
  [367, 686, 623, -249, 104],
  [228, 671, 623, -207, 66],
  [101, 629, 623, -188, 17],
  [25, 600, 632, -159, -68],
  [0, 557, 642, -164, -109],
  [0, 529, 670, -139, -129],
  [0, 514, 698, -108, -139],
  [0, 457, 717, -151, -36],
  [0, 414, 698, -103, 41],
  [0, 343, 632, -29, 107],
  [13, 229, 557, -39, 124],
  [25, 129, 491, -91, 64],
  [25, 57, 406, -118, 23],
  [51, 14, 349, -129, -34],
  [57, 0, 311, -127, -55],
  [42, 0, 236, -105, -57],
  [38, 8, 170, -98, -49],
  [21, 0, 123, -68, -35],
  [4, 0, 75, -44, -13],
  [0, 0, 38, -27, -6],
  [0, 0, 0, 0, 0]
];
var travel2 = {
  holstein: [377, 463, 31],
  fleck: [322, 418, 32],
  highland: [181, 277, 36],
  bull: [315, 287, 39],
  "dairy-calf": [502, 493, 29],
  buffalo: [253, 302, 39],
  swiss: [336, 429, 32],
  angus: [287, 338, 37],
  galloway: [255, 302, 38],
  limousin: [347, 392, 33],
  jersey: [382, 459, 29],
  "fleck-calf": [516, 510, 29],
  "highland-calf": [413, 398, 30],
  "buffalo-calf": [488, 474, 31],
  sheep: [316, 353, 33],
  "wool-ram": [344, 316, 37],
  lamb: [428, 402, 32],
  heath: [355, 378, 31],
  merino: [279, 316, 36],
  blackhead: [315, 348, 34],
  shorn: [393, 453, 32],
  dairy: [401, 477, 30],
  billy: [404, 419, 34],
  kid: [505, 544, 30],
  pygmy: [294, 371, 39],
  "boer-goat": [339, 418, 37],
  "alpine-goat": [430, 505, 30],
  alpaca: [406, 425, 32],
  llama: [428, 448, 30],
  "alpaca-cria": [524, 525, 29],
  "llama-cria": [542, 554, 28],
  sow: [326, 287, 40],
  boar: [331, 296, 40],
  piglet: [403, 388, 37],
  mangalica: [282, 248, 43],
  vietnamese: [170, 142, 47],
  "miniature-pig": [282, 247, 40],
  "wild-boar": [351, 288, 42],
  "wild-sow": [375, 330, 41],
  "boar-piglet": [399, 339, 39],
  stag: [560, 516, 25],
  hind: [582, 551, 25],
  calf: [605, 580, 26],
  roe: [603, 573, 25],
  doe: [601, 576, 25],
  fawn: [621, 604, 26],
  fallow: [558, 521, 25],
  dama: [583, 554, 25],
  sika: [541, 503, 25],
  elk: [571, 553, 25],
  caribou: [520, 459, 28],
  bay: [487, 487, 32],
  grey: [500, 502, 32],
  draft: [430, 424, 37],
  pony: [402, 393, 35],
  foal: [608, 622, 31],
  donkey: [473, 471, 31],
  haflinger: [453, 449, 35],
  friesian: [470, 468, 33],
  mule: [522, 510, 31],
  "donkey-foal": [585, 597, 31],
  "pony-foal": [555, 555, 32]
};
var goatLie = [
  [0, 0, 0, -937, -147, 1764, -34],
  [10, 29, 19, -966, -172, 1732, -107],
  [14, 48, 29, -983, -197, 1625, -266],
  [32, 48, 55, -995, -200, 1449, -427],
  [53, 91, 135, -890, -165, 1522, -512],
  [95, 126, 245, -798, -136, 1609, -523],
  [130, 139, 328, -767, -116, 1483, -445],
  [147, 169, 365, -743, -105, 1496, -391],
  [171, 224, 369, -687, -97, 1250, -327],
  [205, 313, 332, -604, -85, 1046, -254],
  [244, 422, 295, -471, -65, 773, -291],
  [304, 498, 292, -447, -102, 649, -348],
  [424, 561, 379, -491, -178, 569, -398],
  [596, 675, 509, -430, -201, 538, -440],
  [776, 806, 686, -231, -157, 461, -451],
  [882, 868, 804, -84, -104, 543, -414],
  [962, 884, 881, -46, -74, 653, -403],
  [1e3, 893, 954, -21, -44, 867, -432],
  [1e3, 895, 999, 5, -5, 943, -418],
  [1e3, 898, 1006, 63, 48, 919, -405],
  [1e3, 896, 983, 115, 57, 918, -429],
  [995, 927, 974, 105, 57, 887, -442],
  [996, 983, 991, 95, 22, 876, -438],
  [1e3, 1e3, 1e3, 132, -48, 879, -413]
];
var alpacaLie = [
  [0, 0, 0, -391, -63],
  [0, 28, 10, -300, -9],
  [0, 5, 13, -230, 73],
  [50, 126, 99, -177, -50],
  [152, 395, 271, -107, -41],
  [142, 569, 357, -219, -88],
  [141, 728, 407, -341, -190],
  [215, 797, 441, -497, -206],
  [432, 912, 588, -722, -146],
  [707, 932, 751, -951, -212],
  [796, 851, 788, -925, -240],
  [841, 893, 869, -824, -245],
  [900, 900, 933, -829, -216],
  [988, 971, 1e3, -825, -201],
  [1e3, 995, 1e3, -741, -127],
  [1e3, 1e3, 1e3, -538, -65],
  [1e3, 1e3, 1e3, -204, -46],
  [1e3, 1e3, 1e3, -11, -62],
  [1e3, 1e3, 1e3, 82, -34]
];
var llamaRise = [
  [1e3, 1e3, 1e3, 82, -34],
  [927, 1e3, 939, -9, 126],
  [871, 947, 863, -100, 222],
  [843, 885, 805, -182, 211],
  [820, 795, 704, -291, 181],
  [780, 640, 568, -461, 110],
  [700, 547, 447, -614, 95],
  [619, 583, 347, -651, 94],
  [496, 592, 271, -595, 92],
  [338, 535, 217, -499, 110],
  [219, 489, 183, -392, 123],
  [137, 423, 160, -304, 137],
  [74, 336, 147, -265, 133],
  [45, 258, 140, -274, 136],
  [27, 173, 117, -307, 114],
  [22, 111, 74, -333, 99],
  [32, 59, 52, -350, 117],
  [18, 22, 32, -375, 100],
  [0, 0, 0, -384, 76],
  [0, 0, 0, -227, -24],
  [0, 0, 0, -42, 0],
  [0, 0, 0, 0, 0]
];
var cattle = {
  down: lie,
  up: rise,
  lead: 0.94,
  ...pastureRest.bull,
  fold: [0.136, 1.404, 1.412, 1.891, -0.168, 0.313, 0.361, 0.795],
  stand: [2.79, 3.425, 2.04, 2.68, 3.184, 3.578, 3.873, 4.391]
};
var caprine = {
  down: goatLie,
  up: rise,
  lead: 0.793,
  ...pastureRest["billy-goat"],
  fold: [0.72, 1.247, 1.491, 1.797, 0.054, 0.422, 0.628, 1.013],
  stand: [1.417, 1.743, 1.032, 1.348, 1.593, 1.816, 1.957, 2.211]
};
var ovine = { ...caprine, ...pastureRest.ram };
var camelid = {
  down: alpacaLie,
  up: llamaRise,
  lead: 0.469,
  ...pastureRest.alpaca,
  fold: [0.254, 0.739, 0.783, 1.244, -0.201, 0.237, 0.334, 0.753],
  stand: [1.617, 2.146, 1.192, 1.456, 1.156, 1.491, 1.595, 1.974]
};
var pigRise = [
  [1e3, 1e3, 1e3, -86, -77, 96],
  [1e3, 989, 1e3, -78, -72, 100],
  [1e3, 945, 1e3, -72, -80, 110],
  [1e3, 906, 995, 34, 12, 137],
  [1e3, 883, 959, 63, 36, 199],
  [1e3, 872, 890, 6, -13, 261],
  [1e3, 868, 839, -24, -39, 325],
  [1e3, 846, 865, 109, 77, 376],
  [996, 806, 919, 248, 197, 409],
  [992, 773, 922, 278, 223, 382],
  [998, 780, 897, 255, 203, 340],
  [993, 767, 810, 277, 222, 243],
  [980, 697, 708, 351, 290, 168],
  [971, 553, 613, 377, 326, 109],
  [980, 370, 509, 330, 271, 54],
  [990, 215, 403, 229, 181, 36],
  [998, 121, 318, 165, 125, 39],
  [994, 57, 252, 57, 31, 56],
  [961, 15, 182, -115, -118, 79],
  [804, 9, 85, -320, -296, 116],
  [551, 46, 33, -450, -408, 159],
  [419, 46, 49, -349, -320, 169],
  [418, 8, 67, -211, -201, 166],
  [378, 11, 41, -181, -175, 210],
  [251, 80, 40, -191, -184, 291],
  [103, 164, 65, -140, -139, 277],
  [19, 170, 69, -18, -34, 238],
  [1, 184, 55, 136, 99, 188],
  [0, 120, 9, 74, 47, 119],
  [0, 73, 0, -38, -53, 77],
  [0, 28, 0, -32, -28, 43],
  [0, 6, 0, -11, -7, 14],
  [0, 0, 0, 0, 0, 0]
];
var pigLie = [
  [0, 0, 0, 0, 0, 0],
  [0, 12, 24, -61, -73, 71],
  [4, 71, 66, -117, -128, 119],
  [11, 214, 118, -97, -88, 128],
  [23, 391, 169, -42, -31, 116],
  [41, 489, 214, 3, 8, 101],
  [68, 537, 262, 21, 29, 89],
  [104, 571, 313, 29, 38, 74],
  [163, 604, 367, 37, 46, 61],
  [251, 641, 431, 42, 49, 52],
  [367, 692, 511, 45, 47, 47],
  [493, 751, 603, 44, 41, 46],
  [631, 816, 702, 39, 34, 51],
  [768, 883, 801, 27, 21, 61],
  [879, 938, 887, 6, 1, 72],
  [953, 976, 951, -28, -29, 83],
  [991, 995, 988, -62, -58, 91],
  [1e3, 1e3, 1e3, -86, -77, 96]
];
var porcine = {
  down: pigLie,
  up: pigRise,
  lead: 0.428,
  ...pastureRest.pig,
  fold: [0.284, 0.793, 0.846, 1.397, 2.063, 2.571, 2.718, 3.264],
  stand: [0.762, 1.098, 1.174, 1.574, 1.413, 1.738, 2.034, 2.455]
};
var deerLie = [
  [0, 0, 0, -800, -60],
  [2, 35, 48, -867, -77],
  [4, 95, 95, -890, -93],
  [6, 215, 142, -870, -110],
  [9, 400, 190, -823, -133],
  [11, 545, 245, -820, -156],
  [13, 575, 300, -860, -179],
  [15, 575, 343, -807, -196],
  [40, 630, 387, -733, -207],
  [62, 745, 430, -640, -218],
  [85, 810, 473, -747, -229],
  [125, 825, 517, -860, -240],
  [165, 833, 560, -980, -235],
  [218, 842, 617, -1033, -230],
  [270, 850, 673, -1058, -225],
  [385, 870, 730, -1055, -220],
  [560, 890, 787, -1052, -198],
  [720, 920, 843, -1017, -175],
  [870, 950, 900, -950, -152],
  [960, 975, 950, -843, -130],
  [1e3, 1e3, 1e3, -713, -114],
  [1e3, 1e3, 1e3, -560, -97],
  [1e3, 1e3, 1e3, -313, -81],
  [1e3, 1e3, 1e3, -83, -64],
  [1e3, 1e3, 1e3, 132, -48]
];
var horseLie = [
  [0, 0, 0, -1010, -260],
  [18, 14, 27, -1007, -252],
  [36, 27, 54, -1003, -243],
  [63, 65, 81, -998, -235],
  [92, 110, 108, -944, -226],
  [126, 190, 155, -890, -218],
  [164, 298, 218, -835, -209],
  [208, 425, 281, -772, -198],
  [262, 546, 352, -709, -186],
  [339, 621, 449, -677, -174],
  [440, 673, 546, -650, -163],
  [602, 732, 643, -623, -151],
  [754, 801, 732, -563, -135],
  [892, 875, 813, -499, -117],
  [957, 934, 894, -435, -100],
  [992, 978, 965, -324, -82],
  [1e3, 995, 992, -209, -65],
  [1e3, 1e3, 1e3, -94, -52],
  [1e3, 1e3, 1e3, -41, -42],
  [1e3, 1e3, 1e3, 9, -31],
  [1e3, 1e3, 1e3, 60, -20]
];
var horseRise = [
  [1e3, 1e3, 1e3, 60, -20],
  [1e3, 1e3, 1e3, 40, -28],
  [1e3, 1e3, 1e3, 20, -36],
  [1e3, 1e3, 1e3, -50, -44],
  [1e3, 1e3, 1e3, -120, -52],
  [1e3, 1e3, 1e3, -190, -60],
  [1e3, 1e3, 1e3, -225, -53],
  [1e3, 1e3, 1e3, -260, -47],
  [1e3, 970, 975, -205, -40],
  [1e3, 940, 950, -150, -7],
  [1e3, 865, 925, -60, 27],
  [1e3, 790, 900, 30, 60],
  [1e3, 700, 850, 50, 53],
  [992, 610, 800, 70, 47],
  [985, 515, 750, -10, 40],
  [940, 420, 700, -90, 10],
  [830, 327, 600, -215, -20],
  [660, 235, 500, -340, -50],
  [470, 172, 400, -375, -80],
  [300, 110, 317, -410, -70],
  [170, 72, 233, -345, -60],
  [80, 35, 150, -280, -50],
  [25, 17, 107, -200, -40],
  [0, 0, 63, -120, -30],
  [0, 0, 20, -80, -20],
  [0, 0, 10, -40, -10],
  [0, 0, 0, 0, 0]
];
var cervine = {
  down: deerLie,
  up: rise,
  lead: 0.533,
  ...pastureRest["red-deer"],
  fold: [0.27, 0.67, 0.87, 1.27, 1.58, 1.99, 2, 2.43],
  stand: [1.509, 1.856, 1.099, 1.436, 1.696, 1.934, 2.084, 2.355]
};
var equine = {
  down: horseLie,
  up: horseRise,
  lead: 0.63,
  ...pastureRest.horse,
  fold: [0.33, 0.83, 0.84, 1.3, -0.23, 0.12, 0.13, 0.49],
  stand: [0.32, 0.76, 0.93, 1.39, 1.13, 1.39, 1.4, 1.66]
};
var byFamily = { cattle, sheep: ovine, goat: caprine, camelid, pig: porcine, equine, deer: cervine };
function makeRepose({ m, key, cervid, pose, feet, toes, parts, hips, chest, spine, chain, solve, support, local, relative }) {
  const { height: H, type } = m, fit = travel2[key] ?? travel2[type];
  if (!fit) return null;
  const { delta, shaft, elbow, extend } = solve;
  const { skin, paws } = pose;
  const breed = hoofBreed(type), track2 = byFamily[cervid ? "deer" : breed.family] ?? cattle;
  const pig = track2 === porcine, young = breed.young || cervid && (type === "calf" || type === "fawn");
  const { upTime, downTime, lead: lead2 } = track2;
  const tempo = restTempo(track2, young);
  const A = new Vector328(), B = A.clone(), C = A.clone(), D = A.clone(), K = A.clone(), point2 = A.clone(), tmp = A.clone();
  const bodyLength = chest.x - hips.x;
  const headDrop = key === "boar-piglet" ? 0.255 : young ? 0.166 : type === "vietnamese" ? 0.183 : key === "wild-boar" || key === "wild-sow" ? 0.091 : type === "miniature-pig" ? 0.069 : type === "mangalica" ? 0.033 : 0;
  const slide = min5((pig ? 0.271 : 0.466) * H, 0.583 * bodyLength);
  const wrist = fit[2] * 1e-3 * H;
  const posture = { eyes: 0, neck: 0, face: 0, weight: 0, grazing: 0, turn: 0, dock: 0, legs };
  let back3, front2, clock, up, phase3, weight, roll, lean;
  function move(age, left) {
    const scale = clamp((age + left - 0.51) / ((upTime + downTime) * tempo), 0.572, 1) * tempo;
    up = left <= upTime * scale;
    clock = up ? upTime - left / scale : age / scale - lead2;
    phase3 = clamp(clock / (up ? upTime : downTime - lead2));
    const curve = up ? track2.up : track2.down;
    back3 = clamp(1e-3 * readTrack(curve, phase3, 0));
    if (up && (track2 === caprine || track2 === ovine || track2 === cervine) && phase3 < 0.5) {
      const blend = 0.265 * (1 - smooth(0.393, 0.5, phase3));
      const sides = readTrack(curve, max9(phase3 - 0.079, 0), 0) + readTrack(curve, phase3 + 0.079, 0);
      back3 = clamp(back3 + blend * (1e-3 * sides - 2 * back3));
    }
    front2 = clamp(1e-3 * readTrack(curve, phase3, 1));
    weight = up ? 1 - smooth(upTime - 0.43, upTime, clock) : smooth(-lead2, -0.082, clock);
    if (weight <= 0) return null;
    const retreat = slide * (pig ? 0.536 * 1e-3 * readTrack(curve, phase3, 2) + 0.464 * back3 : 1e-3 * readTrack(curve, phase3, 2));
    const beats2 = up ? track2.stand : track2.fold;
    const lock = up ? 1 - smooth(2e-3, 0.1295 * upTime, clock) : smooth(0.799, 0.977, phase3);
    const sway = up ? 0.052 * sin10(PI4 * smooth(beats2[2] - 0.16, beats2[3] + 0.106, clock)) - 0.036 * sin10(PI4 * smooth(beats2[0] + 0.08, beats2[1] + 0.047, clock)) : 0.046 * sin10(PI4 * smooth(beats2[0] - 0.073, beats2[1] - 0.068, clock)) - 0.043 * sin10(PI4 * smooth(beats2[2] - 0.149, beats2[3] + 0.052, clock));
    const hipDrop = H * fit[0] * 1e-3 * back3, ribDrop = H * fit[1] * 1e-3 * front2;
    const bend = 0.117 * H * front2 * (1 - front2);
    const pitch = asin(clamp((hipDrop - ribDrop - bend) / bodyLength, -0.74, 0.74));
    const shorten = 0.5 * bodyLength * (1 - cos10(pitch));
    lean = pitch;
    roll = 0.049 * lock + sway;
    A.copy(hips).applyMatrix4(skin[0]);
    B.copy(chest).applyMatrix4(skin[2]);
    A.x += shorten - retreat;
    B.x -= shorten + retreat;
    A.y -= hipDrop;
    B.y -= ribDrop + bend;
    A.z += roll * 0.33 * H;
    B.z += sway * 0.684 * H;
    delta(0, hips, A, roll, 0, pitch * 0.663);
    K.copy(A).lerp(B, 0.536);
    if (type === "vietnamese") {
      const compress = 0.159 * (0.51 * back3 + 0.49 * front2);
      K.y += 0.36 * H * compress;
      delta(1, spine, K, 0.66 * roll, 0, pitch, tmp.set(1, 1 - compress, 1 + 0.637 * compress));
    } else delta(1, spine, K, 0.66 * roll, 0, pitch);
    delta(2, chest, B, 0.76 * sway, 0, pitch * 0.826);
    posture.neck = 1e-3 * readTrack(curve, phase3, 3) - (pig ? 0 : 0.137 * front2 * (1 - back3));
    posture.face = 1e-3 * readTrack(curve, phase3, 4);
    const turning = curve === goatLie;
    posture.turn = pig ? 1e-3 * readTrack(curve, phase3, 5) : turning ? 1e-3 * readTrack(curve, phase3, 6) : track2 === caprine || track2 === ovine ? -0.413 * lock - 0.61 * sway : 0.413 * lock - 0.61 * sway;
    posture.dock = track2 === caprine ? weight * (up ? 0.879 * (1 - smooth(0.067, 0.626, phase3)) : 1e-3 * readTrack(curve, phase3, 5)) : 0;
    posture.grazing = up || track2 !== cattle ? 0 : weight * (1 - smooth(2.31, 3.535, clock));
    if (pig) {
      const tuck = headDrop * front2;
      posture.neck -= tuck;
      posture.face -= 0.862 * tuck;
      posture.eyes = up ? 1 - smooth(0.011, 0.248, clock) : smooth(0.846, 1, phase3);
    }
    posture.weight = weight;
    pose.state = up ? "rising" : phase3 >= 1 ? "resting" : "settling";
    pose.action = up ? "Getting up" : phase3 >= 1 ? "Resting" : "Lying down";
    return posture;
  }
  return (time, mode, age, left) => {
    if (mode === "rise") {
      const t = mod(time, 16);
      age = t - 0.38;
      left = 8.41 + upTime * tempo - t;
    } else if (left == null || age + left < 0.572 * (downTime + upTime) * tempo + 0.51) return null;
    return move(age, left);
  };
  function legs(time) {
    const t = clock, beats2 = up ? track2.stand : track2.fold;
    for (let i = 0; i < 4; i++) {
      const fore = i < 2, near = i % 2, side2 = near ? 1 : -1, id = 18 + i * 4;
      const [a, b, h, d] = parts[i], f = feet[i], contact = paws[i];
      const lower = h.distanceTo(d), upper = b.distanceTo(a) + h.distanceTo(b);
      const theta = atan26(h.x - d.x, h.y - d.y);
      const swingPhase = smooth(beats2[2 * i], beats2[2 * i + 1], t);
      const step2 = up ? 1 - swingPhase : swingPhase;
      const folded = fore ? step2 : 0;
      const swing = sin10(PI4 * step2);
      const spread = fore ? 0.024 : track2 === cattle ? 0.036 : 0.018;
      point2.copy(f);
      point2.x -= slide * step2 * (fore ? pig ? 0.763 : 0.362 : track2 === cattle ? 0.468 : pig ? 0.309 : 0.415);
      point2.z += H * step2 * side2 * spread;
      support(time, point2, K, contact.up);
      local(point2, K);
      relative(tmp, contact.up);
      const tiltX = atan26(tmp.z, tmp.y), tiltZ = -atan26(tmp.x, tmp.y);
      const loaded = step2 <= 0 || !fore && step2 === 1;
      const kick2 = up && fore ? swing * smooth(0.87, 0.211, step2) : 0;
      const pitch = fore ? tiltZ * (1 - folded) - 1.967 * folded + 0.326 * kick2 : tiltZ - 0.471 * swing;
      let angle = fore ? mix3(theta, 1.818, folded) - 1.314 * kick2 : mix3(theta, -1.318, back3) - 0.169 * swing - 0.256 * front2 * (1 - back3);
      K.copy(point2);
      if (!fore) K.y += H * 0.094 * swing;
      delta(id + 3, f, K, tiltX * (1 - folded), 0, pitch);
      D.copy(d).applyMatrix4(skin[id + 3]);
      if (!fore) {
        const y = point2.y + wrist + (pig ? -9e-3 * H : 0) + H * (young && track2 === cattle ? 0.017 : 4e-3);
        const flank = -Math.acos(clamp((y - D.y) / lower, -0.42, 0.997));
        angle = mix3(angle, flank, smooth(0.282, 0.953, back3));
      }
      C.set(sin10(angle) * lower, cos10(angle) * lower, h.z - d.z).add(D);
      if (fore && folded > 0) {
        const lift = 0.078 * swing + 0.026 * kick2;
        const height = point2.y + mix3(h.y - f.y, wrist, folded) + H * lift;
        const x = point2.x + (h.x - f.x) * (1 - folded) + H * (0.043 * swing + 0.054 * kick2);
        tmp.set(x - C.x, height - C.y, 0);
        K.add(tmp);
        C.add(tmp);
        D.add(tmp);
        const extent = H * 0.069 * (Math.hypot(sin10(pitch), 0.065) - 0.065);
        const clearance = greater(0, point2.y - K.y + extent, H * 0.096 * swing);
        C.y += clearance;
        D.y += clearance;
        K.y += clearance;
        delta(id + 3, f, K, tiltX * (1 - folded), 0, pitch);
      }
      A.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      if (fore) {
        A.y += H * (0.118 * back3 + 0.016 * swing);
        A.x += H * (0.053 * folded - 0.053 * back3 + 0.041 * kick2);
      } else A.y += H * (young && track2 !== cattle ? 0.046 : 0.019) * back3;
      if (pig && !fore) {
        A.y += 0.045 * H * back3 * (1 - front2);
      }
      A.z += H * (fore ? 5e-3 * front2 : 0.034 * back3) * side2;
      if (fore) {
        const dist = A.distanceTo(C);
        if (dist > upper * 0.911) {
          const soft = upper * (0.911 + 0.077 * (1 - Math.exp((0.911 - dist / upper) / 0.077)));
          A.lerp(C, 1 - soft / dist);
        }
      } else extend(A, C, D, upper, lower);
      elbow(a, b, h, A, C, B, fore, side2, 0.19, false, true);
      tmp.copy(a).applyMatrix4(skin[fore ? 2 : 0]).lerp(A, fore ? 0.846 : 0.661);
      delta(14 + i, a, tmp, roll, 0, 0.673 * lean + (fore ? -0.214 * folded : 0.386 * back3));
      shaft(id, a, b, A, B);
      shaft(id + 1, b, h, B, C);
      shaft(id + 2, h, d, C, D);
      contact.planted = contact.toeDown = loaded;
      tmp.copy(toes[i]).applyMatrix4(skin[id + 3]);
      offset(contact.toe, pose, tmp.x, tmp.y, tmp.z);
      offset(contact.position, pose, K.x, K.y, K.z);
    }
    if (chain && back3 > 0) {
      A.copy(chain[0]).applyMatrix4(skin[0]);
      let angle = 0;
      for (let j = 0; j < chain.length - 1; j++) {
        const id = j ? 33 + j : 10, length = chain[j].distanceTo(chain[j + 1]);
        B.copy(chain[j + 1]).applyMatrix4(skin[id]).sub(A).setLength(length).add(A);
        const floor3 = feet[0].y + H * (0.062 - j * 9e-3);
        const y = max9(floor3, B.y);
        const tilt = clamp((y - A.y) / length, -0.996, 0.45);
        const run3 = length * sqrt6(1 - tilt * tilt);
        const bend = 1.122 + 0.101 * sin10(time * 1.573 - j * 0.39);
        C.set(-run3 * cos10(bend), length * tilt, run3 * sin10(bend)).add(A);
        B.lerp(C, smooth(0.044, 0.751, back3)).sub(A).setLength(length).add(A);
        angle = atan26(B.x - A.x, A.y - B.y);
        shaft(id, chain[j], chain[j + 1], A, B);
        A.copy(B);
      }
      delta(37, chain[4], A, 0, 0.28 * back3, angle);
    }
  }
}

// ../../maxliebscher/animajs/src/equine-strides.js
var trotFore = [
  [0, 0, -1019, 607],
  [26, 33, -1322, 701],
  [88, 73, -1415, 844],
  [176, 109, -1420, 981],
  [278, 125, -1420, 1034],
  [384, 118, -1420, 933],
  [491, 93, -1420, 671],
  [601, 64, -1395, 311],
  [711, 43, -1223, -47],
  [815, 32, -785, -326],
  [904, 26, -291, -493],
  [970, 17, 47, -558],
  [1e3, 0, 145, -559]
];
var trotHind2 = [
  [0, 0, -1167, 401],
  [30, 27, -1347, 316],
  [94, 63, -1413, 229],
  [174, 93, -1397, 189],
  [260, 99, -1259, 159],
  [359, 84, -936, 45],
  [476, 74, -535, -196],
  [605, 81, -223, -497],
  [726, 92, -92, -730],
  [825, 84, -69, -812],
  [904, 53, -12, -765],
  [968, 20, 101, -675],
  [1e3, 0, 149, -612]
];
var horseTrot = {
  timing: [0.5, 0, 0, 0.5],
  duty: [0.47, 0.47, 0.418, 0.418],
  advance: [0.054, 0.054, -0.031, -0.031],
  limbs: [trotFore, trotFore, trotHind2, trotHind2],
  // Spine pitch, vertical travel, poll lift, reach, head pitch.
  body: [
    [1, 18, 6, -12, -37],
    [-16, 12, 14, -7, -12],
    [5, 4, 3, 3, 7],
    [11, -8, -4, -12, 14],
    [-5, -17, -4, 0, -11],
    [-21, -14, 1, 22, -2],
    [-1, -1, -2, 5, 37],
    [25, 14, -7, -7, -4]
  ]
};
var canterFore = [
  [0, 0, -1128, 785],
  [35, 61, -1356, 928],
  [113, 105, -1419, 1051],
  [212, 129, -1420, 1059],
  [324, 142, -1420, 949],
  [444, 149, -1409, 689],
  [560, 132, -1327, 359],
  [661, 94, -1090, 71],
  [757, 58, -747, -176],
  [845, 45, -424, -399],
  [918, 30, -216, -516],
  [974, 17, -7, -518],
  [1e3, 0, 128, -447]
];
var canterLeadFore = [
  [0, 0, -1140, 728],
  [33, 67, -1359, 874],
  [101, 108, -1419, 952],
  [180, 107, -1420, 932],
  [268, 108, -1420, 835],
  [362, 112, -1420, 722],
  [466, 118, -1410, 551],
  [573, 108, -1331, 289],
  [685, 86, -1082, 22],
  [792, 68, -714, -210],
  [890, 52, -406, -450],
  [966, 33, -159, -610],
  [1e3, 0, 21, -630]
];
var canterHind = [
  [0, 0, -979, 468],
  [29, 47, -1266, 443],
  [98, 79, -1401, 327],
  [195, 98, -1410, 162],
  [307, 97, -1293, -109],
  [421, 90, -913, -312],
  [536, 89, -639, -550],
  [651, 96, -411, -758],
  [758, 96, -241, -875],
  [850, 80, -123, -908],
  [918, 59, 13, -815],
  [972, 30, 60, -708],
  [1e3, 0, 71, -627]
];
var canterLeadHind = [
  [0, 0, -447, 292],
  [27, 46, -842, 271],
  [86, 92, -1245, 180],
  [170, 108, -1327, 5],
  [281, 100, -1055, -247],
  [400, 87, -701, -523],
  [507, 90, -443, -759],
  [603, 113, -212, -924],
  [694, 128, -79, -1025],
  [792, 119, 44, -1078],
  [891, 89, 136, -1056],
  [968, 47, 155, -974],
  [1e3, 0, 155, -889]
];
var horseCanter = {
  timing: [0.232, 0.429, 0, 0.232],
  duty: [0.309, 0.378, 0.389, 0.329],
  advance: [4e-3, 0.048, -0.064, 0.034],
  limbs: [canterFore, canterLeadFore, canterHind, canterLeadHind],
  // Spine pitch, vertical travel, poll lift, reach, head pitch.
  body: [
    [14, 32, 1, -14, -100],
    [52, 16, -1, -38, -86],
    [79, -1, -4, -46, -43],
    [82, -18, -8, -41, 12],
    [64, -35, -7, -34, 56],
    [39, -49, 0, -30, 72],
    [23, -53, 4, -25, 64],
    [16, -47, -1, -12, 51],
    [7, -33, -12, 8, 50],
    [-14, -18, -18, 27, 59],
    [-45, -3, -12, 37, 64],
    [-73, 11, 5, 40, 52],
    [-84, 26, 20, 42, 22],
    [-77, 40, 22, 43, -17],
    [-55, 47, 14, 36, -57],
    [-24, 44, 5, 15, -88]
  ]
};
var gallopFore = [
  [0, 0, -1209, 880],
  [32, 135, -1374, 1208],
  [103, 252, -1419, 1367],
  [197, 309, -1420, 1388],
  [295, 302, -1420, 1355],
  [389, 254, -1419, 1144],
  [490, 188, -1389, 681],
  [602, 138, -1194, 189],
  [718, 133, -722, -206],
  [824, 146, -161, -521],
  [913, 125, 110, -745],
  [974, 65, 145, -766],
  [1e3, 0, 114, -607]
];
var gallopLeadFore = [
  [0, 0, -1211, 961],
  [34, 176, -1375, 1209],
  [112, 342, -1419, 1362],
  [212, 415, -1420, 1387],
  [317, 388, -1420, 1310],
  [420, 327, -1419, 957],
  [523, 264, -1344, 573],
  [626, 204, -1020, 294],
  [727, 170, -693, -6],
  [822, 173, -388, -394],
  [906, 164, -57, -716],
  [971, 98, 123, -799],
  [1e3, 0, 154, -695]
];
var gallopHind = [
  [0, 0, -668, 581],
  [22, 121, -1195, 764],
  [63, 253, -1395, 938],
  [128, 322, -1400, 936],
  [223, 300, -1390, 621],
  [336, 236, -1367, 89],
  [451, 183, -1112, -399],
  [562, 158, -624, -734],
  [668, 164, -260, -986],
  [770, 181, -112, -1155],
  [872, 162, 12, -1145],
  [960, 91, 128, -976],
  [1e3, 0, 154, -810]
];
var gallopLeadHind = [
  [0, 0, -748, 662],
  [33, 126, -1222, 870],
  [103, 267, -1396, 970],
  [182, 309, -1391, 810],
  [275, 239, -1367, 333],
  [391, 179, -1188, -286],
  [508, 187, -750, -756],
  [605, 212, -294, -1021],
  [699, 223, -30, -1225],
  [804, 236, 106, -1368],
  [901, 218, 149, -1320],
  [970, 127, 143, -1109],
  [1e3, 0, 101, -917]
];
var horseGallop = {
  timing: [0.299, 0.499, 0, 0.174],
  duty: [0.226, 0.278, 0.256, 0.23],
  advance: [0.031, 0.057, -0.033, -0.048],
  limbs: [gallopFore, gallopLeadFore, gallopHind, gallopLeadHind],
  // Spine pitch, vertical travel, poll lift, reach, head pitch.
  body: [
    [-18, 29, 13, -44, 9],
    [-25, 18, 10, -15, -13],
    [-29, 4, 3, 18, -26],
    [-26, -9, 0, 42, -38],
    [-13, -20, 2, 46, -54],
    [8, -28, -1, 36, -67],
    [28, -30, -16, 24, -68],
    [36, -27, -33, 20, -53],
    [31, -19, -37, 22, -28],
    [16, -12, -19, 22, -2],
    [3, -6, 8, 14, 20],
    [-2, 0, 24, -1, 42],
    [0, 8, 20, -20, 62],
    [1, 20, 8, -38, 71],
    [-2, 30, 2, -52, 63],
    [-9, 34, 7, -56, 38]
  ]
};
var horseJump = {
  body: [
    [52, 73, 1, -31, 889],
    [92, 85, -10, -12, 927],
    [152, 78, -7, 7, 1041],
    [188, 81, 3, 11, 1197],
    [202, 100, 11, -15, 1300],
    [219, 79, 10, -34, 1323],
    [234, 55, 2, -46, 1291],
    [259, 41, -3, -50, 1250],
    [287, 31, 4, -59, 1243],
    [267, 39, 9, -52, 1269],
    [201, 65, -7, -14, 1291],
    [131, 100, -34, 25, 1278],
    [51, 153, -45, 65, 1236],
    [-40, 191, -37, 118, 1233],
    [-119, 186, -28, 149, 1334],
    [-182, 182, -31, 145, 1509],
    [-225, 162, -33, 109, 1706],
    [-256, 101, -30, 43, 1925],
    [-279, 12, -24, -36, 2169],
    [-285, -48, -26, -80, 2420],
    [-257, -77, -26, -87, 2654],
    [-195, -91, -23, -106, 2805],
    [-124, -91, -22, -106, 2773],
    [-62, -49, -51, -50, 2551],
    [-18, 6, -91, -14, 2301]
  ],
  fore: [
    [-251, 879, 564, -972, 68, 111],
    [-192, 768, 564, -1346, -1, 136],
    [-126, 601, 679, -1522, -50, 118],
    [-63, 512, 670, -1625, -61, 91],
    [19, 429, 651, -1637, -41, 65],
    [65, 435, 683, -1562, -1, 61],
    [89, 495, 639, -1482, 32, 46],
    [72, 544, 487, -1567, 74, 3],
    [59, 532, 535, -1607, 94, 4],
    [41, 512, 530, -1640, 98, 38],
    [42, 544, 451, -1616, 113, 69],
    [118, 556, 267, -1466, 127, 81],
    [254, 652, 214, -1177, 125, 70],
    [299, 774, 153, -715, 96, 57],
    [302, 909, 105, -274, 58, 28],
    [275, 964, -154, -115, 91, -6],
    [211, 985, -337, 38, 155, -13]
  ],
  hind: [
    [-438, 988, 408, -863, 80, 5],
    [-456, 943, 463, -1041, 74, 15],
    [-484, 890, 551, -1213, 61, 22],
    [-514, 840, 549, -1232, 49, 23],
    [-538, 770, 367, -1364, 40, 21],
    [-473, 708, 136, -1506, 29, 9],
    [-406, 630, 17, -1606, 21, 4],
    [-367, 564, -53, -1646, 22, 9],
    [-345, 515, -131, -1653, 23, 14],
    [-334, 473, -207, -1652, 17, 14],
    [-313, 452, -269, -1620, 12, 9],
    [-237, 476, -431, -1470, 18, 3],
    [-182, 537, -620, -1238, 30, -2],
    [-137, 616, -759, -956, 21, 6],
    [-30, 722, -807, -662, 4, 6],
    [56, 827, -645, -275, 16, 2],
    [111, 926, -544, -11, 49, -7]
  ]
};

// ../../maxliebscher/animajs/src/bison-strides.js
var trailFore = [
  [0, 0, -870, 418],
  [22, 14, -969, 495],
  [58, 32, -1201, 518],
  [110, 59, -1472, 569],
  [176, 92, -1685, 677],
  [254, 128, -1750, 810],
  [336, 157, -1750, 918],
  [419, 169, -1750, 925],
  [504, 168, -1750, 750],
  [588, 157, -1650, 345],
  [670, 140, -1392, -68],
  [748, 117, -1042, -361],
  [820, 90, -663, -479],
  [883, 61, -317, -441],
  [936, 34, 5, -357],
  [975, 12, 67, -296],
  [1e3, 0, 0, -251]
];
var leadFore = [
  [0, 0, -870, 319],
  [22, 28, -969, 414],
  [58, 63, -1201, 469],
  [109, 107, -1472, 559],
  [175, 152, -1685, 699],
  [253, 189, -1750, 876],
  [336, 204, -1750, 1047],
  [419, 199, -1750, 1133],
  [504, 186, -1750, 947],
  [588, 167, -1650, 532],
  [671, 143, -1392, 62],
  [749, 116, -1042, -285],
  [821, 87, -663, -477],
  [884, 59, -317, -528],
  [936, 32, 5, -477],
  [976, 11, 67, -468],
  [1e3, 0, 0, -450]
];
var firstHind = [
  [0, 0, -870, 613],
  [22, 12, -913, 636],
  [59, 27, -1013, 575],
  [112, 47, -1130, 455],
  [178, 72, -1222, 303],
  [253, 102, -1250, 139],
  [335, 125, -1250, -34],
  [418, 133, -1246, -221],
  [504, 131, -1167, -398],
  [589, 123, -1012, -546],
  [673, 108, -806, -650],
  [752, 90, -579, -708],
  [824, 69, -357, -727],
  [887, 47, -165, -720],
  [939, 26, 43, -684],
  [977, 9, 67, -657],
  [1e3, 0, 0, -629]
];
var secondHind = [
  [0, 0, -870, 265],
  [23, 12, -913, 318],
  [62, 27, -1013, 307],
  [115, 47, -1130, 247],
  [180, 72, -1222, 153],
  [256, 102, -1250, 45],
  [336, 125, -1250, -79],
  [419, 133, -1246, -225],
  [504, 131, -1167, -372],
  [588, 123, -1012, -502],
  [671, 108, -806, -610],
  [749, 90, -579, -688],
  [821, 69, -357, -736],
  [884, 47, -165, -757],
  [936, 26, 43, -742],
  [976, 9, 67, -727],
  [1e3, 0, 0, -697]
];
var bisonGallop = {
  // Left fore, right fore (leading), left hind, right hind.
  timing: [0.33, 0.557, 0, 0.263],
  duty: [0.34, 0.362, 0.44, 0.355],
  advance: [-0.067, -0.041, -0.103, -0.036],
  limbs: [trailFore, leadFore, firstHind, secondHind],
  // Trunk pitch, rise, neck angle about its mean, head pitch, then the
  // pelvis and the chest relative to the trunk and their fore-aft travel.
  body: [
    [-9, -6, 177, 129, 216, -85, 42, -35],
    [24, -8, 178, 147, 189, -74, 43, -21],
    [54, -14, 150, 115, 130, -51, 36, -4],
    [80, -18, 102, 41, 60, -24, 27, 14],
    [100, -20, 42, -45, -4, 2, 17, 29],
    [107, -22, -25, -112, -55, 22, 8, 38],
    [91, -28, -90, -155, -96, 38, -2, 41],
    [51, -34, -143, -186, -131, 52, -15, 36],
    [-3, -37, -175, -213, -161, 63, -30, 26],
    [-53, -36, -179, -228, -178, 70, -43, 14],
    [-83, -32, -154, -215, -170, 67, -48, 3],
    [-91, -30, -106, -171, -128, 51, -44, -8],
    [-87, -30, -43, -110, -51, 20, -29, -20],
    [-77, -27, 26, -47, 45, -18, -8, -31],
    [-63, -19, 93, 15, 137, -54, 15, -40],
    [-40, -10, 147, 77, 199, -78, 33, -42]
  ]
};

// ../../maxliebscher/animajs/src/stock-strides.js
var diagonal = (front2, rear2, body, offset2, foreDuty, hindDuty, reach2) => ({
  timing: [0.5, 0, offset2, 0.5 + offset2],
  duty: [foreDuty, foreDuty, hindDuty, hindDuty],
  advance: [reach2, reach2, -reach2, -reach2],
  limbs: [front2, front2, rear2, rear2],
  body
});
var cattleFront = [
  [0, 0, -871, 731],
  [22, 19, -1177, 866],
  [69, 42, -1421, 1004],
  [136, 61, -1452, 1081],
  [218, 69, -1452, 1076],
  [310, 66, -1452, 982],
  [407, 53, -1451, 804],
  [512, 36, -1347, 556],
  [629, 22, -1091, 266],
  [756, 14, -684, -25],
  [877, 10, -224, -272],
  [965, 6, 142, -440],
  [1e3, 0, 153, -519]
];
var cattleRear = [
  [0, 0, -901, 339],
  [29, 7, -994, 312],
  [93, 13, -1043, 222],
  [177, 14, -1014, 62],
  [273, 12, -929, -140],
  [372, 11, -808, -345],
  [468, 14, -657, -516],
  [561, 22, -476, -632],
  [656, 30, -270, -696],
  [759, 35, -62, -724],
  [868, 30, 115, -737],
  [960, 17, 153, -744],
  [1e3, 0, 153, -747]
];
var cattleBody = [
  [2, 12, -1, 18, 8],
  [1, 15, 2, 5, 40],
  [-2, 8, 8, -7, 42],
  [-7, 0, 1, -7, 5],
  [-6, -6, -9, -7, -30],
  [1, -13, -7, -10, -31],
  [6, -14, 3, -4, -21],
  [4, -2, 4, 12, -13]
];
var cattleTrot = diagonal(cattleFront, cattleRear, cattleBody, 0.082, 0.561, 0.585, 0.062);
var pigFront = [
  [0, 0, -1093, 956],
  [36, 73, -1117, 1036],
  [127, 145, -1181, 1105],
  [234, 182, -1288, 1125],
  [326, 176, -1407, 1070],
  [405, 140, -1452, 915],
  [488, 99, -1452, 651],
  [591, 74, -1321, 311],
  [711, 68, -1067, -35],
  [830, 69, -745, -310],
  [923, 60, -414, -472],
  [979, 32, -127, -528],
  [1e3, 0, 59, -531]
];
var pigRear = [
  [0, 0, -1281, 260],
  [35, 29, -1260, 177],
  [109, 49, -1159, 105],
  [194, 60, -974, 42],
  [287, 66, -755, -54],
  [394, 72, -557, -196],
  [518, 76, -408, -353],
  [651, 75, -295, -477],
  [776, 66, -184, -531],
  [875, 49, -51, -516],
  [941, 30, 94, -465],
  [981, 12, 153, -417],
  [1e3, 0, 153, -392]
];
var pigBody = [
  [2, -1, -13, 11, -31],
  [13, 10, -22, 6, -25],
  [15, 10, -14, -4, 14],
  [8, 10, -1, -7, 41],
  [-1, 9, 7, -6, 25],
  [-10, -3, 15, -5, -1],
  [-16, -19, 19, -1, -8],
  [-11, -17, 8, 7, -15]
];
var pigTrot = diagonal(pigFront, pigRear, pigBody, 0.081, 0.56, 0.56, 0.018);
var goatFront = [
  [0, 0, -467, 698],
  [24, 22, -824, 794],
  [77, 55, -1184, 895],
  [152, 87, -1395, 968],
  [237, 111, -1452, 1012],
  [324, 122, -1452, 1037],
  [411, 119, -1452, 1042],
  [502, 102, -1452, 1004],
  [604, 76, -1163, 879],
  [725, 47, -695, 637],
  [853, 22, -207, 298],
  [958, 7, 126, -62],
  [1e3, 0, 153, -318]
];
var goatRear = [
  [0, 0, 136, 337],
  [17, 2, -84, 410],
  [42, 8, -397, 528],
  [80, 17, -662, 658],
  [143, 25, -777, 742],
  [231, 27, -729, 724],
  [331, 23, -580, 581],
  [438, 16, -402, 346],
  [559, 11, -226, 83],
  [695, 8, -51, -152],
  [836, 6, 116, -337],
  [952, 3, 153, -482],
  [1e3, 0, 153, -581]
];
var goatBody = [
  [3, -1, 3, -6, -9],
  [13, -3, 5, 0, -36],
  [13, -2, 5, 0, -32],
  [1, -3, 0, -3, 5],
  [-9, -2, -6, 1, 30],
  [-10, 2, -7, 8, 22],
  [-6, 5, -3, 5, 11],
  [-4, 3, 1, -5, 8]
];
var goatTrot = diagonal(goatFront, goatRear, goatBody, 0.057, 0.508, 0.492, 0.057);
var sheepTrot = diagonal(goatFront, goatRear, goatBody, 0.023, 0.482, 0.461, 0.062);
var kidBound = {
  timing: [0.681, 0.791, 0.116, 0],
  foreDuty: 0.293,
  hindDuty: 0.401,
  body: [
    [-87, -40, -21, 57, -71],
    [-3, -41, 17, 51, -64],
    [84, -35, 65, 34, -46],
    [151, -22, 98, 20, -31],
    [183, -6, 95, 15, -22],
    [181, 10, 56, 17, -9],
    [156, 24, 3, 20, 13],
    [121, 36, -38, 14, 41],
    [77, 44, -53, -4, 62],
    [20, 46, -46, -33, 67],
    [-49, 37, -33, -62, 61],
    [-120, 21, -23, -77, 49],
    [-173, 1, -21, -67, 32],
    [-198, -15, -27, -34, 5],
    [-191, -27, -35, 8, -28],
    [-153, -35, -37, 43, -58]
  ],
  fore: [
    [-281, 6, 296],
    [-253, 38, 381],
    [-207, 107, 493],
    [-150, 171, 518],
    [-67, 215, 374],
    [46, 236, 117],
    [121, 228, -111],
    [161, 209, -279],
    [164, 182, -338],
    [129, 146, -320],
    [86, 96, -313],
    [43, 42, -297],
    [3, 10, -264]
  ],
  hind: [
    [-163, 7, 88],
    [-182, 28, 111],
    [-197, 60, 86],
    [-199, 98, 45],
    [-195, 120, 16],
    [-185, 129, -6],
    [-147, 127, -54],
    [-77, 112, -152],
    [15, 91, -294],
    [107, 67, -415],
    [170, 48, -489],
    [211, 28, -539],
    [231, 8, -563]
  ]
};
var calfRun = {
  timing: [0.471, 0.636, 0, 0.112],
  foreDuty: 0.304,
  hindDuty: 0.342,
  body: [
    [116, -16, -8, -25],
    [173, -24, -12, -15],
    [208, -27, -18, -10],
    [209, -19, -21, -12],
    [168, -1, -20, -12],
    [97, 18, -14, -3],
    [23, 34, -7, 15],
    [-33, 48, -3, 35],
    [-74, 53, 1, 45],
    [-119, 45, 10, 42],
    [-173, 19, 21, 29],
    [-214, -13, 28, 11],
    [-210, -36, 26, -8],
    [-151, -38, 16, -25],
    [-57, -26, 4, -35],
    [38, -16, -4, -34]
  ],
  fore: [
    [-217, 0, 505],
    [-130, 81, 459],
    [-15, 188, 338],
    [80, 289, 236],
    [135, 355, 171],
    [166, 383, 76],
    [235, 400, -165],
    [348, 413, -514],
    [409, 385, -704],
    [408, 303, -706],
    [368, 194, -596],
    [301, 83, -455],
    [240, 0, -368]
  ],
  hind: [
    [-175, 0, -3],
    [-166, 61, -43],
    [-161, 116, -63],
    [-114, 162, -120],
    [11, 213, -349],
    [189, 267, -704],
    [358, 305, -988],
    [474, 316, -1116],
    [524, 288, -1103],
    [521, 228, -965],
    [479, 146, -737],
    [425, 62, -548],
    [381, 0, -456]
  ]
};
var cattleRun = {
  ...calfRun,
  body: [
    [57, -2, -8, -42],
    [101, -2, -20, -26],
    [143, -14, -21, -16],
    [161, -14, -25, -13],
    [142, 2, -36, -10],
    [96, 22, -41, -1],
    [48, 32, -34, 12],
    [10, 34, -21, 21],
    [-32, 40, -15, 27],
    [-89, 49, -15, 34],
    [-151, 42, -6, 43],
    [-185, 7, 22, 43],
    [-167, -40, 59, 25],
    [-107, -69, 77, -8],
    [-40, -60, 61, -39],
    [14, -27, 24, -50]
  ]
};
var cattleJump = [
  [-82, 45, 145, -266, 898, 418, 185, 1064, -406],
  [-56, 52, 116, -256, 909, 408, 207, 1034, -419],
  [6, 49, 75, -216, 906, 355, 207, 1001, -403],
  [63, 33, 29, -178, 854, 346, 173, 953, -370],
  [75, 15, -24, -146, 798, 349, 113, 908, -293],
  [69, -6, -69, -86, 756, 282, 36, 874, -156],
  [54, -18, -93, -22, 774, 85, -35, 856, 3],
  [27, -30, -84, 19, 803, -179, -71, 841, 98],
  [-3, -46, -68, 30, 822, -298, -81, 844, 105],
  [-27, -60, -53, 24, 838, -281, -90, 870, 63],
  [-69, -66, -34, 4, 855, -190, -81, 900, 4],
  [-125, -59, -13, -22, 864, -137, -49, 925, -66],
  [-188, -32, 6, -65, 850, -122, 9, 953, -154],
  [-246, 9, 24, -136, 816, -76, 86, 974, -252],
  [-269, 48, 24, -235, 786, 33, 132, 977, -319],
  [-236, 55, -5, -332, 784, 199, 151, 974, -369],
  [-208, 10, 24, -361, 796, 319, 168, 991, -382]
];
var pigJump = [
  [11, 0, 0, -207, 987, -18, 329, 926, -838],
  [91, -2, -28, -210, 933, 12, 302, 859, -754],
  [227, -16, -60, -175, 792, -158, 178, 742, -571],
  [358, -61, -97, -82, 586, -520, 26, 634, -269],
  [407, -108, -133, -59, 515, -307, -39, 658, -66],
  [355, -147, -143, -80, 560, 458, 3, 835, -98],
  [227, -180, -157, -34, 608, 474, 15, 1015, -28],
  [101, -209, -175, 91, 683, -297, -2, 1102, 92],
  [27, -246, -188, 156, 782, -721, -10, 1110, 134],
  [-48, -256, -207, 133, 875, -722, -3, 1058, -9],
  [-154, -230, -231, 65, 955, -624, 21, 957, -303],
  [-273, -180, -226, -23, 980, -436, 55, 835, -541],
  [-385, -135, -232, -117, 977, -188, 83, 721, -691],
  [-494, -109, -219, -215, 899, -45, 74, 666, -717],
  [-596, -107, -167, -327, 745, 18, 37, 643, -564],
  [-662, -135, -138, -416, 605, 78, 47, 649, -463],
  [-691, -156, -124, -467, 527, 193, 77, 697, -470]
];
var pigRun = {
  timing: [0.524, 0.659, 0, 0.108],
  foreDuty: 0.269,
  hindDuty: 0.305,
  body: [
    [-80, -29, 64, -21, -87],
    [-19, -32, 127, -20, -80],
    [49, -35, 174, -6, -65],
    [106, -35, 185, 15, -38],
    [138, -29, 149, 33, 2],
    [141, -13, 75, 40, 50],
    [120, 10, -15, 31, 94],
    [83, 35, -92, 11, 121],
    [43, 53, -137, -10, 123],
    [4, 58, -145, -23, 99],
    [-33, 48, -127, -23, 55],
    [-68, 29, -100, -13, 5],
    [-101, 6, -76, -2, -39],
    [-127, -12, -56, 3, -68],
    [-136, -23, -32, -2, -84],
    [-122, -28, 7, -13, -89]
  ],
  fore: [
    [-271, 0, 354],
    [-358, 9, 539],
    [-443, 34, 753],
    [-487, 82, 936],
    [-482, 141, 1063],
    [-416, 191, 1095],
    [-265, 228, 956],
    [-25, 246, 562],
    [219, 237, 47],
    [379, 195, -387],
    [436, 133, -624],
    [400, 62, -625],
    [330, 0, -525]
  ],
  hind: [
    [-210, 0, 66],
    [-282, 44, 231],
    [-343, 87, 365],
    [-355, 116, 374],
    [-326, 133, 284],
    [-277, 143, 140],
    [-215, 147, -31],
    [-147, 145, -210],
    [-79, 137, -376],
    [-8, 121, -518],
    [75, 93, -648],
    [174, 49, -780],
    [256, 0, -885]
  ]
};
var camelJump = [
  [-160, 96, 160, -408, 808, 958, 159, 968, -596],
  [-149, 71, 168, -441, 887, 1046, 143, 1015, -468],
  [-106, 63, 159, -401, 899, 1045, 236, 1026, -649],
  [-53, 58, 138, -337, 891, 975, 323, 1015, -814],
  [6, 30, 81, -277, 929, 837, 347, 1026, -823],
  [50, 4, 20, -218, 919, 743, 285, 1013, -572],
  [77, -18, -17, -119, 876, 512, 196, 960, -284],
  [90, -36, -39, 26, 877, 10, 144, 942, -254],
  [94, -56, -51, 134, 870, -303, 62, 963, -218],
  [79, -66, -55, 208, 850, -463, -57, 985, -66],
  [35, -64, -58, 225, 861, -484, -199, 989, 201],
  [-34, -39, -38, 165, 895, -372, -337, 990, 447],
  [-92, 19, -5, 27, 928, -240, -434, 990, 548],
  [-122, 67, 28, -91, 972, -219, -443, 983, 482],
  [-131, 98, 57, -135, 1001, -214, -387, 992, 335],
  [-116, 106, 98, -190, 1001, -128, -281, 996, 126],
  [-82, 96, 142, -284, 980, 33, -158, 980, -93]
];
var camelRun = {
  timing: [0.26, 0.65, 0, 0.31],
  foreDuty: 0.331,
  hindDuty: 0.341,
  body: [
    [41, 13, 39, -54],
    [77, 27, 15, -64],
    [84, 27, -5, -74],
    [66, 11, -16, -72],
    [36, -12, -15, -46],
    [11, -30, -9, 4],
    [1, -34, -4, 68],
    [5, -21, -5, 124],
    [11, 1, -9, 151],
    [6, 20, -13, 141],
    [-16, 25, -8, 99],
    [-48, 15, 6, 43],
    [-75, -3, 28, -7],
    [-81, -18, 50, -38],
    [-57, -20, 61, -49],
    [-10, -7, 57, -51]
  ],
  fore: [
    [-338, 11, 454],
    [-351, 51, 660],
    [-361, 109, 885],
    [-342, 157, 984],
    [-260, 190, 929],
    [-128, 212, 777],
    [3, 220, 575],
    [104, 203, 323],
    [186, 163, 25],
    [241, 115, -219],
    [245, 74, -332],
    [189, 36, -359],
    [121, 8, -358]
  ],
  hind: [
    [-351, 5, 401],
    [-331, 24, 295],
    [-294, 55, 119],
    [-245, 80, -72],
    [-174, 86, -244],
    [-79, 77, -405],
    [10, 63, -548],
    [62, 51, -657],
    [88, 42, -734],
    [103, 35, -775],
    [104, 27, -766],
    [75, 15, -694],
    [27, 4, -602]
  ]
};

// ../../maxliebscher/animajs/src/pasture-tracks.js
var PASTURE_BODY = Object.freeze({ pitch: 0, pelvisY: 1, shoulderY: 2, noseY: 3 });
var PASTURE_LIMB = Object.freeze({ reach: 0, clearance: 1, upperAngle: 2, lowerAngle: 3 });
var pastureWalk = Object.freeze({
  // Wild boar on an incline, Gevelsberg 477–542. Remove the slope
  // separately between the two print positions of each tracked foot.
  wildBoar: Object.freeze({
    period: 1.174,
    foreTD: 0.244,
    confidence: "medium",
    age: "adult",
    frontConfidence: "medium",
    hindConfidence: "medium",
    foreConfidence: "medium",
    body: [
      [-6e-3, -1e-3, -6e-3, -0.045],
      [0.027, -0.017, 0.01, -0.042],
      [0.027, -0.017, 0.01, -0.047],
      [7e-3, -4e-3, 2e-3, -0.041],
      [-3e-3, 7e-3, 3e-3, -6e-3],
      [0.012, 5e-3, 0.019, 0.051],
      [0.038, -7e-3, 0.034, 0.095],
      [0.041, -0.014, 0.03, 0.095],
      [9e-3, -6e-3, 3e-3, 0.051],
      [-0.039, 0.012, -0.03, -9e-3],
      [-0.065, 0.024, -0.044, -0.048],
      [-0.049, 0.018, -0.032, -0.055]
    ],
    front: [
      [0.096, 4e-3, -1.03, -1.266],
      [0.088, -3e-3, -1.175, -1.128],
      [0.033, -0.018, -1.268, -1.182],
      [-0.028, -0.027, -1.317, -1.351],
      [-0.095, -0.029, -1.362, -1.509],
      [-0.183, -0.021, -1.42, -1.576],
      [-0.285, -0.023, -1.576, -1.562],
      [-0.37, -0.02, -1.703, -1.645],
      [-0.43, -4e-3, -1.75, -1.857],
      [-0.436, 0.016, -1.616, -2.152],
      [-0.332, 0.014, -1.32, -2.112],
      [-0.088, 0.01, -1.007, -1.751]
    ],
    hind: [
      [0.364, 0.027, -1.824, -1.115],
      [0.332, 4e-3, -1.848, -1.187],
      [0.241, 3e-3, -1.969, -1.351],
      [0.208, 0.024, -2.07, -1.303],
      [0.16, 0.043, -2.094, -1.356],
      [0.111, 0.043, -2.1, -1.447],
      [0.032, 0.037, -2.145, -1.56],
      [-0.011, 0.025, -2.163, -1.631],
      [-0.059, 0.021, -2.194, -1.722],
      [-0.031, 0.041, -2.182, -1.687],
      [0.078, 0.045, -2.115, -1.519],
      [0.252, 0.038, -2, -1.25]
    ]
  }),
  // Calf K, frames 82–138. Stop before the turn to camera.
  calf: Object.freeze({
    period: 0.998,
    foreTD: 0.223,
    confidence: "high",
    age: "juvenile",
    frontConfidence: "high",
    hindConfidence: "high",
    foreConfidence: "high",
    body: [
      [0.011, 3e-3, 0.017, -0.024],
      [0.027, -0.013, 0.015, -0.015],
      [0.02, -8e-3, 0.012, 4e-3],
      [1e-3, 7e-3, 6e-3, 0.015],
      [-9e-3, 0.01, 1e-3, 8e-3],
      [-2e-3, 5e-3, 1e-3, -4e-3],
      [6e-3, -9e-3, -5e-3, -6e-3],
      [0.013, -0.021, -0.011, 2e-3],
      [3e-3, -0.017, -0.016, 0.014],
      [-0.019, 3e-3, -0.017, 0.018],
      [-0.034, 0.021, -0.01, 4e-3],
      [-0.017, 0.02, 8e-3, -0.016]
    ],
    front: [
      [0.229, 9e-3, -0.987, -1.132],
      [0.147, -4e-3, -1.158, -1.129],
      [0.048, -9e-3, -1.297, -1.224],
      [-0.051, -9e-3, -1.407, -1.357],
      [-0.181, 0.01, -1.502, -1.521],
      [-0.284, 0.025, -1.668, -1.622],
      [-0.372, 0.027, -1.801, -1.735],
      [-0.444, 0.034, -1.883, -1.889],
      [-0.488, 0.05, -1.837, -2.112],
      [-0.42, 0.069, -1.531, -2.285],
      [-0.213, 0.083, -1.142, -2.036],
      [0.027, 0.077, -0.91, -1.514]
    ],
    hind: [
      [0.456, 9e-3, -1.547, -0.94],
      [0.394, -8e-3, -1.676, -1.001],
      [0.295, -8e-3, -1.853, -1.101],
      [0.174, 6e-3, -2.004, -1.246],
      [0.038, 0.024, -2.144, -1.382],
      [-0.049, 4e-3, -2.188, -1.501],
      [-0.14, -1e-3, -2.262, -1.663],
      [-0.216, 6e-3, -2.331, -1.79],
      [-0.219, 0.031, -2.358, -1.806],
      [-0.109, 0.06, -2.363, -1.599],
      [0.066, 0.062, -2.283, -1.327],
      [0.285, 0.053, -1.97, -1.029]
    ]
  }),
  sheep: Object.freeze({
    period: 0.806,
    foreTD: 0.167,
    confidence: "medium",
    frontConfidence: "medium",
    hindConfidence: "high",
    foreConfidence: "medium",
    age: "adult",
    body: [
      [0.022, -0.01, 0.018, -8e-3],
      [0.021, -9e-3, 0.015, 0.019],
      [1e-3, 0.01, 0.01, 0.032],
      [5e-3, 0.013, -3e-3, 0.015],
      [0.016, 2e-3, 5e-3, -0.01],
      [0.014, -0.014, 8e-3, -0.031],
      [7e-3, -0.012, 8e-3, -0.018],
      [3e-3, -2e-3, -7e-3, 0.07],
      [-0.028, 0.017, -0.015, 0.028],
      [-0.03, 0.015, -0.029, -0.019],
      [-0.02, 0.012, -0.015, -0.018],
      [0.013, -0.021, 4e-3, -0.022]
    ],
    front: [
      [0.282, 0.1, -1.098, -1.105],
      [0.194, 0.078, -1.3, -1.146],
      [0.127, 0.048, -1.403, -1.273],
      [0.076, 0.04, -1.5, -1.439],
      [-0.02, 0.03, -1.637, -1.569],
      [-0.117, 0.053, -1.815, -1.723],
      [-0.247, 0.052, -2.023, -1.929],
      [-0.31, 0.076, -1.983, -2.32],
      [-0.219, 0.073, -1.579, -2.426],
      [-0.031, 0.083, -1.252, -2.026],
      [0.129, 0.105, -1.018, -1.669],
      [0.29, 0.12, -0.987, -1.172]
    ],
    hind: [
      [0.146, 0.033, -1.8, -0.866],
      [0.052, 0.02, -1.968, -0.995],
      [-0.022, 0.015, -2.098, -1.125],
      [-0.113, 5e-3, -2.256, -1.253],
      [-0.174, -0.015, -2.258, -1.439],
      [-0.276, -0.01, -2.343, -1.596],
      [-0.36, 0.02, -2.4, -1.772],
      [-0.385, 0.052, -2.37, -1.86],
      [-0.362, 0.073, -2.354, -1.861],
      [-0.228, 0.071, -2.353, -1.506],
      [-0.052, 0.037, -2.204, -1.079],
      [0.202, 0.027, -1.683, -0.838]
    ]
  }),
  // Released forehooves repeat after about .917 s on the pygmy doe.
  // The kids mask the rear contacts. Keep the rig's support order.
  // The historical lateral view supplies the back and hindleg shape.
  adultGoat: Object.freeze({
    period: 0.917,
    foreTD: null,
    confidence: "medium",
    frontConfidence: "medium",
    hindConfidence: "medium",
    foreConfidence: "low",
    age: "adult",
    body: [
      [0.015, -1e-3, 0.01, 0.01],
      [0.04, -0.018, 0.011, 0.013],
      [0.011, -6e-3, 3e-3, 8e-3],
      [-0.01, 2e-3, -6e-3, -5e-3],
      [-0.021, 7e-3, -9e-3, -0.01],
      [-0.019, 0.013, -1e-3, -7e-3],
      [0.015, -1e-3, 0.01, 0.01],
      [0.04, -0.018, 0.011, 0.013],
      [0.011, -6e-3, 3e-3, 8e-3],
      [-0.01, 2e-3, -6e-3, -5e-3],
      [-0.021, 7e-3, -9e-3, -0.01],
      [-0.019, 0.013, -1e-3, -7e-3]
    ],
    front: [
      [0.457, 0, -1.125, -1.017],
      [0.339, 0, -1.18, -1.17],
      [0.217, 0, -1.251, -1.34],
      [0.077, 0, -1.389, -1.508],
      [-0.043, 0, -1.519, -1.638],
      [-0.1, 0, -1.722, -1.594],
      [-0.2, 0, -1.829, -1.712],
      [-0.306, 0, -1.86, -1.899],
      [-0.389, 0, -1.95, -2.021],
      [-0.046, 0.012, -1.39, -1.947],
      [0.289, 0.07, -1.1, -1.743],
      [0.491, 0.047, -1.146, -1.276]
    ],
    hind: [
      [0.301, 2e-3, -1.484, -0.893],
      [0.206, 0, -1.539, -1.06],
      [0.094, 0, -1.654, -1.203],
      [-0.011, 0, -1.734, -1.407],
      [-0.092, 0, -1.772, -1.616],
      [-0.198, 0, -1.954, -1.595],
      [-0.284, 0, -2.107, -1.564],
      [-0.348, 4e-3, -2.175, -1.645],
      [-0.402, 0.031, -2.178, -1.84],
      [-0.288, 0.056, -2.09, -1.695],
      [-0.064, 0.037, -1.899, -1.333],
      [0.178, 0.017, -1.631, -1.022]
    ]
  }),
  goat: Object.freeze({
    period: 0.801,
    foreTD: 0.236,
    confidence: "low",
    frontConfidence: "medium",
    hindConfidence: "low",
    foreConfidence: "medium",
    age: "juvenile",
    body: [
      [-0.127, 3e-3, -0.074, -0.02],
      [-0.046, -7e-3, -0.034, 0.052],
      [5e-3, -0.014, -9e-3, 0.075],
      [0.024, -0.018, 2e-3, 0.051],
      [1e-3, -0.017, -0.024, -0.019],
      [-0.023, -4e-3, -0.036, -0.073],
      [-0.047, 0.02, -0.035, -0.112],
      [0, -7e-3, -0.016, -0.104],
      [0.036, -0.01, 0.017, -0.05],
      [0.06, 0.012, 0.065, 0.052],
      [0.058, 0.014, 0.066, 0.076],
      [0.058, 0.027, 0.08, 0.072]
    ],
    // Clearer than the earlier cross-body view. Stance and recovery
    // from opposite forefeet at frames 345–370 and 352–370.
    front: [
      [0.189, 0.018, -1.203, -1.274],
      [0.118, 3e-3, -1.355, -1.345],
      [0.071, -1e-3, -1.439, -1.433],
      [0.027, -5e-3, -1.522, -1.518],
      [-0.014, 4e-3, -1.606, -1.589],
      [-0.041, 0.022, -1.64, -1.657],
      [-0.06, 0.02, -1.667, -1.701],
      [-0.191, 9e-3, -1.778, -2.101],
      [-0.216, 0.01, -1.645, -2.369],
      [-0.107, 0.016, -1.324, -2.265],
      [0.106, 0.032, -0.955, -1.832],
      [0.239, 0.043, -0.949, -1.386]
    ],
    hind: [
      [-0.047, 0.137, -2.025, -1.492],
      [-0.056, 0.114, -2.144, -1.377],
      [-6e-3, 0.083, -2.071, -1.229],
      [0.102, 0.046, -1.806, -1.047],
      [-3e-3, 0.035, -2.011, -1.204],
      [-0.101, 0.063, -2.158, -1.382],
      [-0.19, 0.13, -2.247, -1.582],
      [-0.083, 0.133, -2.074, -1.435],
      [0.021, 0.115, -1.91, -1.265],
      [0.124, 0.077, -1.756, -1.074],
      [0.076, 0.08, -1.769, -1.184],
      [0.027, 0.094, -1.785, -1.312]
    ]
  }),
  // Near fore plants at frames 3 and 24, near hind at 18 (30 fps).
  // Use projected angle *changes* only. The approach is oblique.
  pig: Object.freeze({
    period: 0.7,
    foreTD: 6 / 21,
    confidence: "medium",
    frontConfidence: "medium",
    hindConfidence: "medium",
    foreConfidence: "medium",
    age: "adult",
    body: [
      [6e-3, -0.02, -0.013, -0.05],
      [0.037, -0.051, -7e-3, -0.047],
      [0.043, -0.053, -1e-3, -0.014],
      [0.017, -0.024, -3e-3, 0.011],
      [-0.02, 0.015, -0.01, 5e-3],
      [-0.038, 0.034, -0.011, -0.02],
      [-0.025, 0.027, -2e-3, -0.028],
      [2e-3, 0.01, 0.013, 0],
      [0.013, 5e-3, 0.022, 0.045],
      [1e-3, 0.017, 0.018, 0.067],
      [-0.019, 0.026, 4e-3, 0.042],
      [-0.019, 0.014, -9e-3, -0.011]
    ],
    front: [
      [0.271, 0.017, -0.606, -0.617],
      [0.183, -4e-3, -0.673, -0.678],
      [0.063, -0.014, -0.79, -0.728],
      [-0.012, -4e-3, -0.818, -0.758],
      [-0.048, 1e-3, -0.898, -0.849],
      [-0.097, 0, -1.068, -1.047],
      [-0.159, 6e-3, -1.24, -1.155],
      [-0.236, 0.019, -1.397, -1.353],
      [-0.309, 0.053, -1.309, -1.814],
      [-0.145, 0.08, -0.926, -1.289],
      [0.053, 0.083, -0.814, -0.733],
      [0.19, 0.046, -0.736, -0.627]
    ],
    hind: [
      [0.189, 0.021, -0.435, -0.564],
      [0.132, 7e-3, -0.589, -0.608],
      [0.115, 0.012, -0.639, -0.666],
      [0.04, 3e-3, -0.698, -0.764],
      [-0.046, -2e-3, -0.847, -0.787],
      [-0.172, -7e-3, -1.01, -0.925],
      [-0.278, -0.019, -1.108, -1.058],
      [-0.306, -0.032, -1.157, -1.108],
      [-0.212, -0.013, -0.902, -0.993],
      [-0.085, 0.06, -0.637, -0.713],
      [0.051, 0.07, -0.491, -0.554],
      [0.168, 0.046, -0.418, -0.524]
    ]
  }),
  camelid: Object.freeze({
    period: 1.28,
    foreTD: 0.125,
    confidence: "medium",
    frontConfidence: "medium",
    hindConfidence: "medium",
    foreConfidence: "medium",
    age: "adult",
    body: [
      [0.137, -0.08, 0.06, 0.12],
      [0.119, -0.072, 0.052, 0.102],
      [0.061, -0.023, 0.042, 0.089],
      [0.017, 0, 0.02, 0.045],
      [-9e-3, 2e-3, -5e-3, -5e-3],
      [-0.04, -0.015, -0.056, -0.053],
      [-0.013, -0.029, -0.041, -0.089],
      [-0.014, -0.043, -0.056, -0.102],
      [-0.055, 3e-3, -0.055, -0.068],
      [-0.087, 0.067, -0.026, -0.02],
      [-0.081, 0.106, 0.019, -4e-3],
      [-0.037, 0.083, 0.045, -0.016]
    ],
    front: [
      [0.187, 0.107, -1.507, -1.104],
      [0.111, 0.076, -1.6, -1.208],
      [0.036, 0.04, -1.714, -1.327],
      [-0.016, 0.021, -1.738, -1.444],
      [-0.078, 5e-3, -1.814, -1.583],
      [-0.115, -3e-3, -1.915, -1.572],
      [-0.163, -6e-3, -1.972, -1.678],
      [-0.216, 0.029, -2.067, -1.732],
      [-0.29, 0.088, -2.081, -1.959],
      [-0.235, 0.169, -1.697, -2.276],
      [-0.085, 0.177, -1.281, -2.097],
      [0.139, 0.207, -1.138, -1.503]
    ],
    hind: [
      [0.074, 0.041, -1.618, -1.3],
      [1e-3, 0.051, -1.714, -1.397],
      [-0.044, 0.044, -1.751, -1.517],
      [-0.103, 0.031, -1.862, -1.577],
      [-0.197, 5e-3, -2.057, -1.598],
      [-0.193, -0.018, -2.111, -1.554],
      [-0.233, -0.032, -2.045, -1.689],
      [-0.278, -0.028, -2.122, -1.756],
      [-0.293, 4e-3, -2.216, -1.709],
      [-0.302, 0.081, -2.307, -1.648],
      [-0.274, 0.145, -2.4, -1.488],
      [-0.055, 0.166, -2.166, -1.033]
    ]
  }),
  donkey: Object.freeze({
    period: 1,
    foreTD: 0.125,
    confidence: "high",
    frontConfidence: "high",
    hindConfidence: "high",
    foreConfidence: "high",
    age: "adult",
    body: [
      [5e-3, -0.019, -0.013, -0.09],
      [-2e-3, -0.022, -0.025, -0.052],
      [-0.019, -0.016, -0.039, -0.013],
      [-0.044, 0, -0.054, 0.028],
      [-0.032, 0.012, -0.029, 0.013],
      [-6e-3, 6e-3, -4e-3, -0.01],
      [0.035, -0.019, 0.021, -0.04],
      [0.039, -0.016, 0.027, -7e-3],
      [0.027, 1e-3, 0.032, 0.028],
      [-1e-3, 0.032, 0.034, 0.066],
      [-6e-3, 0.023, 0.022, 0.05],
      [3e-3, 0.018, 0.027, 0.027]
    ],
    front: [
      [0.241, 7e-3, -0.91, -1.44],
      [0.177, 0.029, -1.187, -1.321],
      [0.097, 0.029, -1.418, -1.35],
      [0, 8e-3, -1.603, -1.529],
      [-0.062, 0.051, -1.706, -1.643],
      [-0.129, 0.073, -1.797, -1.786],
      [-0.202, 0.073, -1.876, -1.959],
      [-0.256, 0.063, -1.947, -2.048],
      [-0.3, 0.069, -2, -2.141],
      [-0.335, 0.091, -2.035, -2.239],
      [-0.255, 0.092, -1.803, -2.209],
      [-0.128, 0.107, -1.424, -2.172]
    ],
    hind: [
      [0.148, 0.04, -1.651, -0.912],
      [0.063, 0.036, -1.777, -1.036],
      [-0.015, 0.014, -1.888, -1.174],
      [-0.085, -0.027, -1.986, -1.326],
      [-0.078, 0.021, -2.023, -1.258],
      [-0.102, 0.05, -2.05, -1.312],
      [-0.157, 0.059, -2.069, -1.489],
      [-0.237, 0.065, -2.188, -1.676],
      [-0.249, 0.07, -2.257, -1.679],
      [-0.194, 0.072, -2.277, -1.499],
      [-0.069, 0.079, -2.171, -1.172],
      [0.05, 0.088, -1.924, -1.005]
    ]
  })
});
function readPasture(track2, phase3, lane) {
  if (!track2 || !track2.length || !Number.isFinite(phase3) || !Number.isInteger(lane)) return 0;
  const n2 = track2.length;
  if (lane < 0 || lane >= track2[0].length) return 0;
  const p = (phase3 - Math.floor(phase3)) * n2;
  const i = Math.floor(p), t = p - i;
  const a = track2[(i + n2 - 1) % n2][lane];
  const b = track2[i][lane];
  const c = track2[(i + 1) % n2][lane];
  const d = track2[(i + 2) % n2][lane];
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

// ../../maxliebscher/animajs/src/hoof-tracks.js
var trotRoll = [
  [26],
  [21],
  [11],
  [22],
  [44],
  [62],
  [72],
  [70],
  [43],
  [-1],
  [-26],
  [-21],
  [-11],
  [-22],
  [-44],
  [-62],
  [-72],
  [-70],
  [-43],
  [1]
];
var horseBack = [
  [8, -14, -7, 14, -11, 7],
  [12, -23, -1, 15, -23, 13],
  [8, -19, 10, 13, -21, 12],
  [0, -3, 18, 7, -7, 4],
  [-8, 14, 16, -1, 11, -7],
  [-12, 23, 8, -7, 23, -13],
  [-8, 19, 4, -10, 21, -12],
  [0, 3, 6, -12, 7, -4],
  [8, -14, 7, -14, -11, 7],
  [12, -23, 1, -15, -23, 13],
  [8, -19, -10, -13, -21, 12],
  [0, -3, -18, -7, -7, 4],
  [-8, 14, -16, 1, 11, -7],
  [-12, 23, -8, 7, 23, -13],
  [-8, 19, -4, 10, 21, -12],
  [0, 3, -6, 12, 7, -4]
];
var horseFore = [
  [46, 3, 96, -13, -399, 371],
  [40, -3, 69, -12, -298, 377],
  [28, -6, 41, -10, -238, 379],
  [27, 4, 39, 3, -71, 384],
  [31, 21, 41, 19, 103, 300],
  [25, 22, 28, 20, 159, 149],
  [12, 5, 5, 15, 247, 87],
  [-5, -8, -28, 10, 376, 48],
  [-30, -12, -59, 4, 457, 3],
  [-55, -12, -85, 1, 579, -120],
  [-67, -11, -103, -1, 703, -538],
  [-59, -11, -89, -9, 683, -959],
  [-34, -9, -46, -12, 578, -925],
  [-8, 1, -8, -3, 361, -746],
  [14, 9, 26, -1, -66, -357],
  [34, 8, 73, -10, -405, 122]
];
var horseHind = [
  [21, -30, 99, -7, -456, 573],
  [20, -36, 79, -23, -432, 846],
  [11, -12, 49, -12, -328, 835],
  [3, 20, 24, 11, -204, 656],
  [-5, 34, 1, 20, -100, 588],
  [-10, 30, -23, 17, 18, 561],
  [-11, 23, -36, 13, 139, 535],
  [-8, 11, -38, 4, 263, 423],
  [-8, -8, -47, -13, 403, 259],
  [-11, -24, -69, -23, 459, 7],
  [-14, -23, -83, -19, 379, -247],
  [-13, -10, -71, -9, 252, -808],
  [-4, 3, -36, 0, 81, -623],
  [5, 13, 8, 9, -170, -205],
  [9, 13, 52, 18, -374, 101],
  [14, -4, 89, 14, -441, 508]
];
var horseStepF = [
  [0, 0, -638],
  [56, 50, -1020],
  [140, 59, -1310],
  [246, 58, -1380],
  [346, 53, -1240],
  [441, 48, -1120],
  [535, 46, -1040],
  [628, 48, -935],
  [723, 54, -650],
  [819, 56, -310],
  [906, 46, -12],
  [979, 24, 109],
  [1e3, 0, 0]
];
var horseStepH = [
  [0, 0, -543],
  [28, 39, -826],
  [64, 56, -1129],
  [125, 62, -1278],
  [209, 60, -1178],
  [314, 56, -967],
  [427, 53, -797],
  [535, 52, -681],
  [646, 50, -484],
  [765, 44, -248],
  [878, 31, -41],
  [968, 15, 44],
  [1e3, 0, 0]
];
var cattleCannon = [
  [-386, -382],
  [-396, -377],
  [-372, -372],
  [-317, -344],
  [-249, -283],
  [-180, -205],
  [-107, -109],
  [-34, -11],
  [41, 86],
  [118, 182],
  [198, 283],
  [275, 374],
  [367, 456],
  [520, 497],
  [750, 440],
  [773, 303],
  [564, 60],
  [108, -225],
  [-266, -370],
  [-423, -404]
];
var cattleStepF = [
  [0, 0, -432],
  [51, 47, -879],
  [164, 72, -1152],
  [307, 76, -1007],
  [452, 63, -808],
  [601, 48, -526],
  [765, 47, -213],
  [924, 36, 47],
  [1e3, 0, 0]
];
var cattleStepH = [
  [0, 0, -399],
  [39, 32, -631],
  [149, 51, -808],
  [271, 54, -841],
  [419, 47, -776],
  [578, 39, -584],
  [767, 34, -322],
  [927, 26, -67],
  [1e3, 0, 0]
];
var roeBack = [
  [127, -90, 87, -13],
  [196, -54, 90, 12],
  [232, -5, 77, 24],
  [226, 40, 35, 36],
  [210, 58, -16, 36],
  [168, 74, -37, 26],
  [85, 76, -43, 26],
  [-2, 66, -64, 14],
  [-88, 59, -66, 6],
  [-161, 58, -57, 16],
  [-223, 50, -63, 3],
  [-242, 38, -48, 1],
  [-215, -31, -30, -29],
  [-167, -102, 14, -58],
  [-121, -125, 47, -59],
  [-25, -111, 76, -41]
];
var roeFore = [
  [-408, 433, 651],
  [-392, 457, 751],
  [-382, 474, 732],
  [-344, 488, 676],
  [-253, 441, 799],
  [-140, 386, 1037],
  [-57, 348, 1136],
  [7, 331, 969],
  [59, 330, 412],
  [108, 369, -161],
  [175, 416, -437],
  [240, 446, -704],
  [272, 436, -872]
];
var roeHind = [
  [-241, 463, 691],
  [-289, 468, 689],
  [-318, 470, 678],
  [-303, 477, 586],
  [-219, 486, 343],
  [-94, 493, 23],
  [36, 478, -275],
  [111, 453, -507],
  [173, 445, -716],
  [232, 459, -868],
  [285, 463, -1038],
  [315, 439, -1223],
  [312, 430, -1273]
];
var fallowWalk = {
  period: 1.28,
  foreTD: 0.254,
  confidence: "medium",
  age: "adult",
  body: [
    [-2e-3, -1e-3, -6e-3, -0.031],
    [9e-3, -9e-3, 0, -0.05],
    [0, -4e-3, -3e-3, -0.06],
    [-0.014, 8e-3, -5e-3, -0.057],
    [-0.021, 0.018, -2e-3, -0.051],
    [-0.01, 0.015, 5e-3, -4e-3],
    [8e-3, 2e-3, 6e-3, 0.034],
    [0.022, -0.015, 6e-3, 0.037],
    [0.015, -6e-3, 8e-3, 0.045],
    [1e-3, 7e-3, 3e-3, 0.067],
    [-9e-3, 9e-3, -6e-3, 0.06],
    [-0.015, 7e-3, -0.013, 0.015]
  ],
  front: [
    [0.078, 8e-3, -0.902, -1.307],
    [0.072, -1e-3, -1.054, -1.246],
    [0.01, -7e-3, -1.212, -1.265],
    [-0.064, -9e-3, -1.328, -1.312],
    [-0.142, -5e-3, -1.398, -1.403],
    [-0.216, -4e-3, -1.512, -1.48],
    [-0.29, -4e-3, -1.634, -1.565],
    [-0.354, -3e-3, -1.72, -1.701],
    [-0.394, 5e-3, -1.672, -1.938],
    [-0.344, 0.019, -1.367, -2.156],
    [-0.177, 0.03, -1.045, -1.99],
    [-2e-3, 0.026, -0.887, -1.556]
  ],
  hind: [
    [0.375, 7e-3, -1.958, -0.928],
    [0.367, -0.01, -1.94, -0.929],
    [0.306, -0.014, -2.015, -1.016],
    [0.238, -0.012, -2.11, -1.129],
    [0.168, -0.01, -2.152, -1.24],
    [0.091, -0.01, -2.122, -1.37],
    [6e-3, -0.016, -2.172, -1.528],
    [-0.072, -0.017, -2.27, -1.673],
    [-0.122, -5e-3, -2.331, -1.775],
    [-0.107, 0.012, -2.414, -1.719],
    [0.034, 0.03, -2.413, -1.442],
    [0.242, 0.031, -2.185, -1.112]
  ]
};
var caprineRun = {
  timing: [0.201, 0.472, 0, 0.185],
  foreDuty: 0.314,
  hindDuty: 0.292,
  body: [
    [36, 6, 7, -8],
    [53, 12, 15, -12],
    [65, 10, 16, -16],
    [77, -3, 17, -21],
    [72, -18, 24, -20],
    [58, -28, 25, -13],
    [36, -30, 17, -4],
    [4, -22, 10, 5],
    [-28, -13, 5, 13],
    [-54, -3, 1, 16],
    [-61, 11, -19, 15],
    [-61, 28, -44, 14],
    [-73, 29, -37, 16],
    [-73, 17, -20, 11],
    [-47, 6, -12, 4],
    [-4, 0, -5, -2]
  ],
  fore: [
    [-429, 17, 898],
    [-422, 101, 1295],
    [-379, 144, 1445],
    [-282, 155, 1483],
    [-172, 155, 1478],
    [-76, 149, 1302],
    [22, 122, 1003],
    [137, 77, 600],
    [273, 49, 137],
    [411, 62, -226],
    [523, 62, -515],
    [569, 40, -621],
    [567, 7, -533]
  ],
  hind: [
    [-650, 5, 595],
    [-616, 30, 587],
    [-551, 33, 477],
    [-463, 38, 244],
    [-370, 68, 10],
    [-277, 86, -172],
    [-176, 94, -334],
    [-68, 89, -457],
    [37, 69, -526],
    [128, 61, -550],
    [188, 40, -541],
    [207, 12, -529],
    [192, 1, -535]
  ]
};
var ovineRun = {
  timing: [0.437, 0.594, 0.086, 0],
  foreDuty: 0.301,
  hindDuty: 0.313,
  body: [
    [23, 29, 24, 12, -41],
    [78, 28, 37, 12, -26],
    [112, 16, 50, 12, -9],
    [119, 0, 58, 5, 1],
    [102, -9, 53, -7, 17],
    [73, -8, 35, -18, 34],
    [37, -8, 10, -18, 43],
    [-7, -11, -15, -13, 45],
    [-45, -16, -33, -14, 48],
    [-69, -21, -42, -18, 49],
    [-82, -21, -49, -13, 35],
    [-90, -12, -53, 0, 2],
    [-91, -1, -48, 13, -31],
    [-82, 5, -32, 18, -49],
    [-62, 12, -9, 16, -54],
    [-27, 22, 11, 15, -51]
  ],
  fore: [
    [-363, 4, 268],
    [-380, 24, 436],
    [-368, 63, 636],
    [-327, 106, 800],
    [-283, 138, 828],
    [-204, 157, 685],
    [-85, 175, 437],
    [33, 182, 130],
    [113, 180, -171],
    [164, 171, -372],
    [193, 138, -470],
    [186, 79, -461],
    [154, 22, -409]
  ],
  hind: [
    [-96, 13, 120],
    [-102, 42, 148],
    [-99, 66, 143],
    [-96, 93, 102],
    [-68, 135, 14],
    [22, 182, -144],
    [157, 204, -340],
    [271, 193, -522],
    [332, 173, -639],
    [371, 160, -729],
    [402, 137, -759],
    [401, 83, -706],
    [366, 23, -608]
  ]
};
var lambJump = [
  [-165, -80, 571, -193, 882, -50, 128, 1050, -246],
  [-150, -62, 553, -249, 861, 101, 248, 991, -445],
  [13, -56, 514, -296, 901, 298, 269, 923, -327],
  [178, -18, 459, -273, 974, 388, 252, 930, -400],
  [328, 58, 395, -225, 1017, 438, 186, 890, -377],
  [458, 114, 365, -103, 994, 450, 92, 877, -228],
  [516, 75, 337, 6, 961, 258, -3, 928, -32],
  [480, 54, 344, 82, 834, -52, -82, 931, 147],
  [349, 59, 369, 129, 727, -254, 77, 969, -127],
  [232, 49, 376, 143, 818, -287, 345, 994, -551],
  [170, 2, 396, 125, 965, -312, 591, 1012, -788],
  [193, -68, 429, 83, 1043, -324, 620, 939, -758],
  [131, -92, 462, 0, 1046, -253, 542, 956, -744],
  [70, -58, 525, -74, 1046, -179, 414, 961, -586],
  [35, -64, 587, -184, 1010, -81, 228, 1026, -437],
  [95, -71, 590, -303, 1021, 192, 144, 1014, -361],
  [99, -88, 559, -361, 1e3, 530, 73, 1058, -294]
];
var deerJump = [
  [16, 0, 18, -388, 919, 514, 316, 843, -577],
  [101, 1, 1, -355, 851, 710, 409, 836, -747],
  [177, -2, -17, -290, 800, 776, 399, 847, -784],
  [224, -6, -25, -204, 749, 761, 296, 881, -639],
  [254, -15, -38, -68, 660, 631, 140, 919, -365],
  [279, -27, -54, 60, 564, 269, -48, 940, -62],
  [301, -40, -60, 112, 534, -154, -233, 913, 199],
  [298, -53, -62, 113, 526, -248, -350, 836, 324],
  [281, -57, -69, 141, 509, -211, -358, 762, 321],
  [257, -57, -79, 224, 516, -296, -283, 743, 302],
  [216, -63, -88, 312, 571, -512, -226, 769, 290],
  [165, -70, -88, 345, 659, -696, -238, 810, 307],
  [96, -78, -87, 317, 746, -719, -308, 858, 410],
  [3, -86, -88, 209, 829, -621, -389, 874, 516],
  [-103, -81, -79, 5, 901, -395, -419, 817, 520],
  [-182, -69, -55, -220, 935, -85, -365, 770, 368],
  [-224, -63, -39, -366, 935, 153, -298, 780, 225]
];
var roeGather = {
  timing: [0.256, 0.352, 0, 0.057],
  foreDuty: 0.234,
  hindDuty: 0.235,
  body: [
    [231, 2, 19, -40, -25],
    [297, -56, 26, -54, -4],
    [308, -96, 32, -60, 19],
    [244, -105, 29, -63, 45],
    [114, -96, 13, -64, 66],
    [-40, -86, -11, -54, 74],
    [-167, -78, -33, -26, 63],
    [-237, -58, -43, 18, 37],
    [-252, -16, -43, 59, 7],
    [-231, 40, -33, 80, -17],
    [-195, 86, -19, 77, -32],
    [-150, 108, -3, 62, -41],
    [-93, 109, 11, 45, -48],
    [-25, 102, 19, 29, -52],
    [55, 88, 20, 8, -50],
    [143, 55, 17, -17, -41]
  ],
  fore: [
    [-532, 29, 561],
    [-495, 101, 726],
    [-416, 165, 781],
    [-331, 210, 752],
    [-240, 250, 722],
    [-120, 280, 602],
    [44, 301, 297],
    [230, 323, -137],
    [376, 350, -543],
    [469, 363, -795],
    [541, 341, -963],
    [565, 233, -1003],
    [520, 70, -908]
  ],
  hind: [
    [-301, 23, 374],
    [-393, 102, 487],
    [-447, 217, 548],
    [-425, 290, 495],
    [-347, 304, 342],
    [-221, 304, 123],
    [-88, 308, -99],
    [40, 312, -323],
    [176, 306, -541],
    [306, 280, -708],
    [406, 210, -799],
    [462, 108, -809],
    [473, 27, -799]
  ]
};
var stotProfile = [
  [-207, 153, 154, 76, 82],
  [-218, 144, 182, 33, 37],
  [-178, 135, 172, -26, -4],
  [-99, 133, 123, -91, -32],
  [-16, 139, 51, -152, -45],
  [36, 150, -24, -201, -40],
  [35, 163, -85, -229, -17],
  [-12, 172, -121, -233, 19],
  [-75, 174, -134, -211, 63],
  [-121, 170, -131, -168, 109],
  [-132, 164, -119, -109, 149],
  [-110, 160, -101, -44, 177],
  [-82, 159, -72, 17, 190],
  [-76, 161, -28, 65, 185],
  [-105, 162, 32, 94, 162],
  [-159, 160, 98, 97, 126]
];
var fallowTrot = {
  timing: [0.5, 0, 0, 0.5],
  foreDuty: 0.396,
  hindDuty: 0.404,
  body: [
    [-13, 23, -7, 0, -11],
    [-23, -4, -4, -6, -6],
    [-16, -32, -3, -7, 3],
    [3, -35, -10, -2, 12],
    [19, -16, -3, 3, 13],
    [20, 6, 9, 4, 3],
    [10, 23, 8, 1, -8],
    [0, 31, -1, 1, -12]
  ],
  fore: [
    [-271, 0, 663],
    [-245, 21, 728],
    [-192, 25, 784],
    [-112, 32, 767],
    [-26, 48, 667],
    [48, 57, 516],
    [123, 62, 336],
    [216, 66, 172],
    [305, 65, 4],
    [369, 58, -177],
    [409, 54, -383],
    [409, 35, -558],
    [375, 0, -617]
  ],
  hind: [
    [-398, 0, 520],
    [-409, 39, 506],
    [-385, 56, 419],
    [-302, 61, 261],
    [-173, 60, 57],
    [-81, 51, -72],
    [-61, 32, -48],
    [29, 32, -124],
    [226, 69, -483],
    [393, 82, -763],
    [467, 61, -833],
    [478, 32, -801],
    [454, 0, -746]
  ]
};
var kidReach = [
  [-230, 930, 24, 523, 99, 28],
  [-212, 979, 74, 508, 89, 82],
  [-217, 1007, 226, 492, 83, 124],
  [-187, 987, 303, 477, 81, 140],
  [-98, 955, 204, 463, 82, 141],
  [18, 929, 7, 452, 93, 150],
  [151, 919, -254, 452, 106, 165],
  [275, 934, -508, 458, 117, 177],
  [358, 959, -644, 462, 130, 170],
  [408, 966, -715, 451, 137, 133],
  [427, 936, -769, 439, 129, 55],
  [427, 873, -788, 433, 108, -44],
  [379, 825, -749, 433, 106, -137]
];

// ../../maxliebscher/animajs/src/stock-actions.js
var jaw = [
  [1e3, 1e3, 1e3, -376, -969],
  [886, 955, 914, 316, -1e3],
  [303, 734, 698, 893, -680],
  [42, 474, 493, 1e3, -173],
  [0, 306, 361, 839, 229],
  [15, 243, 232, 582, 343],
  [48, 191, 117, 208, 432],
  [76, 113, 26, -121, 486],
  [84, 38, 0, -434, 498],
  [80, 0, 4, -767, 405],
  [45, 17, 36, -980, 453],
  [27, 67, 110, -1e3, 524],
  [65, 125, 236, -748, 429],
  [218, 323, 440, -597, 85],
  [519, 558, 676, -454, -377],
  [839, 803, 927, -295, -686]
];
function jawMotion(phase3, lane) {
  return 1e-3 * readTrack(jaw, phase3, lane, true);
}
var latch = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [-43, -13, -8, 73, 16, 7, 3, 14],
  [-41, -9, 7, 36, -57, -69, 6, -8],
  [-32, -21, 10, -71, -38, -75, 4, -18],
  [-27, -21, 4, -101, -12, -38, 8, -10],
  [-24, -21, 2, -41, 31, -110, 15, -19],
  [-32, -17, 74, 55, 88, -204, 13, -31],
  [-14, 2, 43, 0, 103, -243, 14, -23],
  [8, 10, 27, -63, 4, -305, 16, -38],
  [13, 18, 34, -22, 77, -285, 16, -47],
  [-5, 20, -42, 49, 95, -230, 16, -55],
  [-12, 27, 7, 128, 55, -287, 19, -44],
  [-21, 28, -1, 86, 75, -258, 31, -51],
  [-31, 25, 16, -4, 118, -214, 36, -57],
  [-38, 22, 10, -31, 92, -335, 34, -50],
  [-42, 19, 18, 43, 97, -331, 39, -39],
  [-45, 14, 1, 127, 57, -355, 35, -46]
];
var pull = [[979], [950], [865], [726], [558], [390], [191], [43], [0], [75], [232], [440], [685], [857], [943], [1e3]];
var wag2 = [
  [74],
  [82],
  [29],
  [69],
  [58],
  [87],
  [70],
  [63],
  [91],
  [11],
  [19],
  [89],
  [70],
  [71],
  [-24],
  [1],
  [34],
  [50],
  [79],
  [23],
  [81],
  [107],
  [99],
  [87],
  [29],
  [-14],
  [56],
  [77],
  [101],
  [73],
  [82],
  [59]
];
function milkMotion(out, family, age, amount) {
  const lane = family === "equine" ? 2 : family === "sheep" ? 4 : family === "goat" ? 6 : 0;
  const seconds = lane === 2 ? 4.8 : lane === 4 ? 5.4 : lane === 6 ? 4.08 : 5.52;
  const t = Math.max(0, age), u = Math.min(1, t / seconds);
  const x = readTrack(latch, u, lane + 1), y = readTrack(latch, u, lane);
  out.push = amount * x * (lane === 2 ? 24e-5 : lane === 4 ? -105e-6 : -56e-5);
  out.dip = amount * y * (lane === 2 ? 27e-5 : lane === 4 ? 26e-5 : 52e-5);
  out.pull = 1e-3 * readTrack(pull, 2 * t % 1, 0, true);
  out.tail = lane === 4 ? 0.0174533 * readTrack(wag2, Math.min(1, t / 6.2), 0) : 0;
  return out;
}
var scoop = [
  [0, -7, -128, -19, 2],
  [0, -5, -64, -20, -6],
  [10, 3, -123, 0, 12],
  [3, 1, -15, -19, 0],
  [6, 3, -62, -8, 0],
  [2, 2, -23, -16, 7],
  [3, 2, 2, -15, -3],
  [5, 0, -111, -11, 1],
  [7, 3, -107, -13, 2],
  [9, 3, -68, -11, -3],
  [10, 3, -148, -6, -1],
  [10, 7, -74, 0, 6],
  [9, 4, 33, 10, -3],
  [-4, -25, -28, 32, 6],
  [-4, -22, 4, 20, 4],
  [0, -20, 0, 10, 0],
  [4, -16, 21, 9, -8],
  [-9, -10, 115, 17, -2],
  [-23, -4, 204, 8, -2],
  [-23, 0, 151, 4, 2],
  [-17, -2, 112, 0, -8],
  [-21, -2, 26, 0, -4],
  [-24, 0, 328, 11, 3],
  [-18, 3, 144, 23, 3],
  [-15, 4, 228, 20, -2]
];
var forestRoot = [
  [7, 12, 0, 75],
  [4, 8, 2, 49],
  [0, 4, -9, 10],
  [-3, 3, -41, -27],
  [-6, 4, -67, -50],
  [-6, 5, -68, -49],
  [-6, 6, -57, -38],
  [-6, 7, -43, -30],
  [-5, 7, -25, -34],
  [-5, 7, -15, -45],
  [-3, 9, 18, -23],
  [0, 11, 50, 4],
  [-3, 16, 26, -11],
  [-8, 24, -9, -42],
  [-14, 36, -34, -71],
  [-18, 45, -47, -86],
  [-19, 48, -54, -97],
  [-20, 48, -60, -107],
  [-20, 47, -64, -112],
  [-19, 47, -67, -115],
  [-18, 46, -65, -108],
  [-11, 40, -66, -75],
  [-3, 23, -94, -35],
  [2, 7, -128, -10],
  [3, 1, -127, -6],
  [4, -3, -128, -6],
  [4, -4, -117, -6],
  [2, -4, -99, -4],
  [0, -3, -90, -8],
  [-1, -1, -87, -9],
  [-2, 0, -86, -10],
  [-3, -1, -67, -10],
  [-4, -2, -33, -4],
  [-8, -4, -20, -21],
  [-8, -3, -2, -12],
  [-6, -1, 14, 11],
  [-3, 1, 34, 4],
  [1, 3, 65, 6],
  [5, 1, 66, 6],
  [8, -1, 60, 14],
  [9, -2, 52, 23]
];
function boarMotion(out, phase3) {
  const u = Math.min(1, phase3 * 1.001);
  const k = Math.min(1, 12 * u, 12 * (1 - u)), a = k * k * (3 - 2 * k);
  const x = readTrack(forestRoot, u, 0);
  const lean = readTrack(forestRoot, u, 2);
  const ear = readTrack(forestRoot, u, 3);
  out.lift = a * 863e-6 * readTrack(forestRoot, u, 1);
  out.pitch = -721e-6 * a * lean;
  out.reach = -115e-5 * a * x;
  out.near = 1e-3 * a * ear;
  out.far = 0.572 * out.near;
  out.yaw = 239e-5 * a * x;
  out.bank = -27e-5 * a * lean;
  return out;
}
function rootMotion(out, phase3) {
  const u = Math.min(1, phase3 * 1.0656);
  const k = Math.min(1, 16 * u, 16 * (1 - u)), a = k * k * (3 - 2 * k);
  out.pitch = out.reach = 0;
  out.yaw = 58e-4 * a * readTrack(scoop, u, 0);
  out.lift = -138e-5 * a * readTrack(scoop, u, 1);
  out.bank = 58e-5 * a * readTrack(scoop, u, 2);
  out.near = 0.0108 * a * readTrack(scoop, u, 3);
  out.far = 0.0118 * a * readTrack(scoop, u, 4);
  return out;
}
var crossing = [
  [0, 330, 490],
  [68, 444, 420],
  [123, 216, 321],
  [226, 196, 201],
  [333, 384, 271],
  [360, 631, 462],
  [346, 853, 862],
  [304, 820, 884],
  [243, 511, 581],
  [280, 374, 367],
  [442, 261, 303],
  [556, 245, 242],
  [643, 262, 218],
  [715, 266, 318],
  [796, 372, 435],
  [884, 462, 559],
  [945, 402, 636],
  [978, 378, 599],
  [992, 334, 577],
  [1e3, 330, 490]
];
var rocking = [
  [0, 330, 490],
  [11, 259, 406],
  [72, 254, 222],
  [227, 194, 40],
  [392, 76, 20],
  [450, 142, 20],
  [400, 375, 180],
  [324, 790, 459],
  [275, 744, 270],
  [261, 371, 86],
  [310, 289, 20],
  [370, 175, 91],
  [420, 238, 244],
  [460, 228, 255],
  [463, 284, 344],
  [397, 331, 395],
  [288, 502, 396],
  [186, 669, 261],
  [101, 769, 407],
  [0, 330, 490]
];
var rising2 = [
  [282, 89, 0, 0],
  [201, 60, 0, 0],
  [81, -7, 0, 0],
  [6, -42, 0, 0],
  [-71, -71, 0, 0],
  [-132, -23, 0, 0],
  [-207, 105, 0, 0],
  [-239, 136, 0, 0],
  [-94, 141, 0, 0],
  [379, 170, 0, 0],
  [617, 302, 0, 0],
  [696, 382, 0, 0],
  [762, 414, 0, 0],
  [808, 264, 29, 0],
  [763, 95, 274, 26],
  [648, 63, 657, 137],
  [539, 19, 942, 362],
  [594, 50, 989, 728],
  [655, 32, 1e3, 962],
  [660, 0, 1e3, 1e3]
];
function horseRoll(out, t, end, release) {
  const first = t < 5.43, back3 = t >= 7.72;
  const curve = first || back3 ? crossing : rocking;
  const start = first ? 3.12 : back3 ? 7.72 : 5.43;
  const phase3 = Math.min(1, Math.max(0, (t - start) / (first ? 2.068 : back3 ? 2.015 : 1.961)));
  const turn = readTrack(curve, phase3, 0) * 1e-3;
  out.turn = release * (first ? turn : 1 - turn);
  const left = readTrack(curve, phase3, 1) * 1e-3, right = readTrack(curve, phase3, 2) * 1e-3;
  const swap = Math.min(1, Math.max(0, (t - 5.22) / 0.205));
  out.a = left + (right - left) * swap;
  out.b = right + (left - right) * swap;
  const u = Math.min(1, Math.max(0, (end - 10.423) / 3.231));
  out.poll = 1e-3 * readTrack(rising2, u, 0);
  out.nose = 1e-3 * readTrack(rising2, u, 1);
  out.fore = 1e-3 * readTrack(rising2, u, 2);
  out.hind = 1e-3 * readTrack(rising2, u, 3);
  return out;
}
var wallow = [
  [0, 0, 0, 0, 0],
  [114, 126, 0, 171, -46],
  [203, 338, 0, 332, -97],
  [315, 594, 8, 517, -127],
  [478, 821, 77, 675, -139],
  [842, 918, 185, 781, -101],
  [1438, 967, 546, 859, 19],
  [1671, 875, 792, 941, 119],
  [1460, 668, 517, 996, 192],
  [992, 419, 155, 1e3, 241],
  [665, 186, 95, 947, 347],
  [497, 71, 22, 978, 321],
  [367, 25, 0, 991, 256],
  [288, 4, 0, 921, 201],
  [165, 0, 0, 713, 186],
  [119, 0, 0, 441, 203],
  [85, 0, 0, 126, 63],
  [0, 0, 0, 0, 0]
];
var nuzzle = [
  [0, 0],
  [-68, -176],
  [-125, -194],
  [-84, -183],
  [91, -123],
  [182, 58],
  [127, 42],
  [19, 37],
  [-85, 57],
  [-125, 88],
  [-142, 93],
  [-167, 90],
  [-172, 71],
  [-162, 52],
  [-131, 20],
  [0, 0]
];
function pigRoll(out, t, release) {
  const u = Math.min(1, Math.max(0, t < 4.88 ? (t - 1.42) / 3.191 : (t - 4.88) / 2.839));
  const s = Math.min(1, Math.max(0, (t - 7.559) / 3.741));
  const weight = 1e-3 * release;
  out.turn = weight * readTrack(wallow, u, 0);
  out.a = weight * readTrack(wallow, u, 1);
  out.b = weight * readTrack(wallow, u, 2);
  out.dip = weight * readTrack(wallow, u, 3);
  out.yaw = weight * (readTrack(wallow, u, 4) + readTrack(nuzzle, s, 0));
  out.nose = weight * readTrack(nuzzle, s, 1);
  return out;
}
var bellow = [
  [0, 0, 0],
  [19, 49, 74],
  [41, 86, 257],
  [103, 136, 566],
  [174, 148, 765],
  [264, 185, 926],
  [461, 235, 978],
  [670, 284, 897],
  [848, 370, 897],
  [979, 481, 971],
  [1009, 543, 897],
  [998, 605, 890],
  [954, 716, 941],
  [885, 815, 993],
  [674, 901, 941],
  [292, 770, 551],
  [100, 593, 257],
  [19, 405, 125],
  [0, 200, 59],
  [0, 0, 0]
];
function stagCall(phase3, lane) {
  return 1e-3 * readTrack(bellow, phase3, lane);
}
var incisors = [
  [0, 0, 458],
  [50, 104, 347],
  [176, 240, 203],
  [352, 338, 25],
  [556, 461, -193],
  [768, 481, -381],
  [1e3, 460, -542],
  [950, 625, -409],
  [721, 608, -197],
  [883, 817, -148],
  [816, 980, -167],
  [751, 935, -122],
  [588, 1e3, -105],
  [314, 733, 9],
  [87, 197, 305],
  [16, 23, 458]
];
var pasture = [
  [0, 0, 0, 0, 0, 0, 0],
  [9, 6, 95, 95, 21, -23, 141],
  [-26, -6, 140, 118, -21, -19, 62],
  [-69, 21, 66, 54, -83, -17, -18],
  [-119, 12, 80, 86, -62, -30, -19],
  [-86, 20, 138, 25, 27, -31, 172],
  [-35, 22, 26, -112, 34, -44, 187],
  [-36, 12, 5, -104, 111, 18, 17],
  [-22, 21, -71, -126, 110, -3, 62],
  [-39, 24, -40, -123, 95, -24, 126],
  [21, 23, -57, -49, 99, 23, -151],
  [8, 6, -31, -105, 138, 25, -232],
  [60, 17, -180, -174, 132, 13, -160],
  [70, 9, -273, -172, 121, 4, -121],
  [24, -2, -80, -230, 115, 15, -247],
  [72, 6, -147, -106, 97, -6, -183],
  [68, 8, -247, -152, 108, 11, -5],
  [39, 1, -230, -165, 76, 47, 5],
  [38, 27, -215, -185, 36, 70, 174],
  [11, 11, -123, -141, -1, 54, 89]
];
var ewe = [
  [-13, -8, -3, 28],
  [-7, 5, 28, 20],
  [-6, 17, 12, -49],
  [1, 17, 97, -50],
  [3, 14, 40, 6],
  [-4, 7, 76, -24],
  [-10, 1, 54, -12],
  [-16, -8, 74, 5],
  [-21, -12, 53, 18],
  [-13, -1, -103, 48],
  [-7, 8, -157, 34],
  [12, 6, -51, 10],
  [24, -7, 5, -12],
  [31, -15, -17, -52],
  [29, -16, -35, -37],
  [11, -2, -71, 38]
];
var alpaca = [
  [32, 5, 91, -91],
  [26, -4, 156, -154],
  [23, -17, 198, -135],
  [23, -25, 197, -57],
  [-3, -47, -169, 198],
  [-6, -30, -136, 80],
  [-24, -18, 21, 36],
  [-19, 16, 106, -2],
  [-8, 20, -10, 35],
  [5, 19, -86, 4],
  [-3, 3, -76, -30],
  [-44, -3, -341, 187],
  [-22, 25, -141, 75],
  [-17, 19, -80, 63],
  [-8, 15, 50, -34],
  [14, 16, 128, -84]
];
var browseTurn = [
  [1, -44, 328, 59],
  [3, -48, 308, 41],
  [16, -43, 245, 16],
  [25, -30, 167, 0],
  [32, -35, 107, -27],
  [37, -43, 47, -27],
  [44, -39, -1, 25],
  [51, -30, -18, 26],
  [55, -15, -9, -18],
  [64, 9, -19, -28],
  [70, 46, 14, -132],
  [55, 71, 50, -171],
  [20, 93, -67, -188],
  [-49, 79, -147, -32],
  [-115, 39, -277, 106],
  [-149, 10, -346, 154],
  [-162, -21, -379, 197]
];
var cervidBrowse = [
  [-8, 19, 81, 70],
  [13, -2, -65, -108],
  [36, -1, -211, -61],
  [42, 1, -105, 82],
  [40, -2, -78, 69],
  [2, -7, -27, -137],
  [8, -19, -106, -137],
  [7, -30, -85, -83],
  [28, -16, -4, 159],
  [-2, -4, 165, 159],
  [-42, 20, 156, 100],
  [-40, -7, -3, -104],
  [-28, 1, 59, -107],
  [-17, 8, 61, 12],
  [-20, 8, 101, 1],
  [-10, 13, 60, 16]
];
var slopeBrowse = [
  [27, 13, -48],
  [26, 6, -7],
  [17, 11, -29],
  [-2, 34, 69],
  [7, 20, 157],
  [0, 11, 182],
  [1, -1, 79],
  [-33, 14, -68],
  [-56, 4, -91],
  [-43, -10, -99],
  [-26, -21, -44],
  [-7, -34, -38],
  [15, -30, 18],
  [1, -25, -26],
  [19, -2, -6],
  [27, -4, 0]
];
var byFamily2 = {
  equine: pasture,
  cattle: pasture,
  sheep: ewe,
  goat: browseTurn,
  camelid: alpaca,
  cervid: cervidBrowse,
  climber: slopeBrowse
};
function grazingMotion(out, u, family) {
  const curve = byFamily2[family], lane = family === "cattle" ? 4 : 0;
  const loop = curve !== browseTurn;
  const taper = loop ? 1 : Math.min(1, 9 * u, 5 * (1 - u));
  const scale = 1e-3 * taper * taper * (3 - 2 * taper);
  out.reach = scale * readTrack(curve, u, lane, loop);
  out.lift = scale * readTrack(curve, u, lane + 1, loop);
  out.face = lane ? 0 : scale * readTrack(curve, u, 2, loop);
  out.ear = curve === slopeBrowse ? 0 : scale * readTrack(curve, u, lane ? 6 : 3, loop);
}
function horseBite(phase3, lane) {
  return 1e-3 * readTrack(incisors, phase3, lane, true);
}

// ../../maxliebscher/animajs/src/ungulates.js
var bathHulls = /* @__PURE__ */ new WeakMap();
function bathHull(model) {
  const g = model.parts?.[0]?.geo ?? model.geometry;
  if (!g) return null;
  if (bathHulls.has(g)) return bathHulls.get(g);
  const { position: p, skinIndex: _id, skinWeight: _w, _bones, _blend } = g.attributes;
  const id = _id ?? _bones, w = _w ?? _blend;
  if (!id || !w) return null;
  const directions = [
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [0, 1, 1],
    [0, 1, -1],
    [0, -1, 1],
    [0, -1, -1],
    [1, 1, 0],
    [-1, 1, 0],
    [1, -1, 0],
    [-1, -1, 0],
    [1, 0, 1],
    [1, 0, -1],
    [-1, 0, 1],
    [-1, 0, -1]
  ];
  const groups = [];
  for (let j = 1; j < 24; j++) if (j % 3) directions.push([0, cos11(j * TAU / 24), sin11(j * TAU / 24)]);
  for (let i = 0; i < p.count; i++) {
    let largest = 0;
    for (let j = 1; j < 4; j++) if (w.array[4 * i + j] > w.array[4 * i + largest]) largest = j;
    const bone = id.array[4 * i + largest];
    const blend = bone === 2 || bone === 3 || bone === 11;
    const weight = w.array[4 * i + largest], total = w.array[i * 4] + w.array[i * 4 + 1] + w.array[i * 4 + 2] + w.array[i * 4 + 3];
    const slot = bone * 6 + (blend ? Math.floor(5 * weight / (total || 1)) : 0);
    const scores = groups[slot] ??= directions.map(() => ({ score: -Infinity, index: 0, bone }));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    for (let j = 0; j < directions.length; j++) {
      const d = directions[j], score = d[0] * x + d[1] * y + d[2] * z;
      if (score > scores[j].score) {
        scores[j].score = score;
        scores[j].index = i;
      }
    }
  }
  const sources = new Map(groups.flatMap((rows4) => rows4.map((r) => [r.index, r.bone])));
  const hull = [...sources].map(([i, bone]) => {
    const ids = id.array.subarray(i * 4, i * 4 + 4), weights = w.array.subarray(i * 4, i * 4 + 4);
    const sum = weights[0] + weights[1] + weights[2] + weights[3];
    return { at: new Vector329().fromBufferAttribute(p, i), bone, ids, weights, inverse: sum ? 1 / sum : 0 };
  });
  bathHulls.set(g, hull);
  return hull;
}
var { sin: sin11, cos: cos11, hypot: hypot3, sqrt: sqrt7, min: min6, max: max10, abs: abs3, atan2: atan27, PI: PI5 } = Math;
var v5 = (p) => new Vector329().fromArray(p);
var pulse3 = (a, b, t) => sin11(PI5 * clamp((t - a) / (b - a))) ** 2;
var mix4 = (a, b, t) => a + (b - a) * t;
var CYCLE = 4;
var LAUNCH = 0.97;
var hoofActions = Object.freeze(["walk", "trot", "gallop", "jump", "graze", "alert", "idle", "rest"]);
var ridingActions = Object.freeze(["walk", "trot", "canter", "gallop", "jump", "graze", "alert", "idle", "rest", "roll", "rise"]);
var rootActions = Object.freeze([...hoofActions.map((a) => a === "graze" ? "root" : a), "rise"]);
var wallowActions = Object.freeze([...rootActions, "wallow"]);
var ruminantActions = Object.freeze([...hoofActions, "ruminate", "rise"]);
var deerActions = Object.freeze([...hoofActions, "rise"]);
var stagActions = Object.freeze([...deerActions, "roar"]);
var fallowActions = Object.freeze([...deerActions, "pronk"]);
var ridingKeys = /* @__PURE__ */ new Set(["horse", "grey-horse", "draft-horse", "pony", "foal", "donkey", "haflinger", "friesian", "mule", "donkey-foal", "pony-foal"]);
var pigKeys = /* @__PURE__ */ new Set(["pig", "saddleback-pig", "piglet", "mangalica", "vietnamese-pig", "miniature-pig"]);
var deerKeys = /* @__PURE__ */ new Set(["red-hind", "red-deer-calf", "roe-deer", "roe-doe", "roe-fawn", "sika-deer", "eurasian-elk", "reindeer"]);
var chewingKeys = /* @__PURE__ */ new Set([
  "cow",
  "simmental-cow",
  "highland-cow",
  "bull",
  "calf",
  "water-buffalo",
  "sheep",
  "ram",
  "lamb",
  "goat",
  "billy-goat",
  "goat-kid",
  "alpaca",
  "llama",
  "brown-swiss",
  "angus",
  "galloway",
  "limousin",
  "jersey",
  "simmental-calf",
  "highland-calf",
  "buffalo-calf",
  "heath-sheep",
  "merino",
  "blackhead-sheep",
  "shorn-sheep",
  "pygmy-goat",
  "boer-goat",
  "alpine-goat",
  "alpaca-cria",
  "llama-cria"
]);
function hoofGaits(key) {
  if (ridingKeys.has(key)) return ridingActions;
  if (pigKeys.has(key)) return wallowActions;
  if (chewingKeys.has(key)) return ruminantActions;
  return ["wild-boar", "wild-sow", "boar-piglet"].includes(key) ? rootActions : key === "red-deer" ? stagActions : key === "fallow-deer" || key === "fallow-doe" ? fallowActions : deerKeys.has(key) ? deerActions : hoofActions;
}
var walk7 = [0.237, 0.737, 0, 0.5];
var trot3 = [0.5, 0, 0, 0.5];
var pigWalk = [0.164, 0.664, 0, 0.5];
var cattleWalk = [0.272, 0.772, 0, 0.5];
var criaWalk = [0.138, 0.638, 0, 0.5];
var alpacaFast = [0.127, 0.627, 0, 0.5];
var llamaFast = [0.084, 0.584, 0, 0.5];
var warmbloodWalk = [0.251, 0.751, 0, 0.5];
var foalWalk = [0.285, 0.785, 0, 0.5];
var fawnWalk = [0.263, 0.763, 0, 0.5];
var gallop = [0.238, 0.389, 0, 0.159];
var lope2 = [0.204, 0.417, 0, 0.204];
var pronk = [0.018, 0.018, 0, 0];
var deerRun = [0.451, 0.584, 0, 0.089];
function track(curve, t, index) {
  const x = clamp(t) * 12, i = min6(11, Math.floor(x)), f = x - i;
  const a = curve[max10(0, i - 1)][index], b = curve[i][index], c = curve[i + 1][index], d = curve[min6(12, i + 2)][index];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}
var pivot2 = [0, 0.5, 0.75, 0.25];
var TURN_START = 2.147;
var TURN_END = 3.981;
var jumpDuration = (h, amount) => sqrt7(8 * h * amount / 9.81);
function ramp(t, flight2, lead2, brake2) {
  const span = flight2 + (lead2 + brake2) * 0.5;
  return t < 0 ? max10(0, t + lead2) ** 2 / (2 * lead2 * span) : t < flight2 ? (t + 0.5 * lead2) / span : 1 - max10(0, brake2 + flight2 - t) ** 2 / (2 * brake2 * span);
}
function makeUngulate({ model, ground: ground2 = makeSurface(), path: path2, activity = "walk", phase: phase3 = 0 } = {}) {
  const { key, anchors: m, foot } = model;
  const { height: H, period: walkTime, type } = m;
  const breed = hoofBreed(type), pig = breed.family === "pig", bison = type === "bison";
  const roe = type === "roe" || type === "doe" || type === "fawn";
  const cervid = roe || ["red-deer", "red-hind", "red-deer-calf", "fallow-deer", "fallow-doe", "sika-deer", "eurasian-elk", "reindeer"].includes(key);
  const boundScale = roe ? 0.936 : type === "elk" ? 0.626 : 0.789;
  const young = breed.young || type === "fawn" || type === "calf";
  const horse = breed.family === "equine", ox = breed.family === "cattle";
  const camel = breed.family === "camelid", wool = breed.family === "sheep", goat = breed.family === "goat";
  const donkey = key === "donkey" || key === "donkey-foal" || key === "mule";
  const mountain = type === "chamois" || type === "ibex";
  const flock = goat || mountain ? caprineRun : wool || key === "mouflon" ? ovineRun : null;
  const spring2 = cervid ? roe ? 0.873 : type === "elk" ? 0.545 : 0.767 : pig ? young ? 0.844 : 0.738 : ox ? young ? 0.907 : 0.824 : bison ? 0.614 : camel ? 0.635 : flock === ovineRun ? young ? 0.94 : 0.746 : flock === caprineRun ? young ? 0.779 : 0.574 : 0;
  const collected = key === "roe-doe" || key === "roe-fawn" || key === "red-deer-calf";
  const herdRun = collected ? roeGather : pig ? pigRun : camel ? camelRun : ox ? young ? calfRun : cattleRun : goat && young ? kidBound : flock;
  const jumpGuide = camel ? camelJump : cervid ? deerJump : pig ? pigJump : ox || bison ? cattleJump : lambJump;
  const stockTrot = ox || bison ? cattleTrot : pig ? pigTrot : flock === caprineRun ? goatTrot : flock === ovineRun ? sheepTrot : null;
  const brisk = key === "llama" || key === "llama-cria" ? llamaFast : alpacaFast;
  const deerWalk = key === "fallow-deer" || key === "fallow-doe";
  const wildPig = key === "wild-boar" || key === "wild-sow" || key === "boar-piglet";
  const trace = cervid ? fallowWalk : ox && young ? pastureWalk.calf : wildPig ? pastureWalk.wildBoar : pastureWalk[donkey ? "donkey" : goat && !young ? "adultGoat" : breed.family];
  const influenceOf = (level2) => level2 === "high" ? 0.817 : level2 === "medium" ? 0.681 : 0;
  const scaleTrace = cervid && !deerWalk ? roe ? 0.61 : 0.723 : key === "mule" ? 0.629 : young && trace !== pastureWalk.calf ? 0.826 : 1;
  const influence = trace ? (influenceOf(trace.confidence) || 0.437) * scaleTrace : 0;
  const foreShare = trace ? influenceOf(trace.frontConfidence ?? trace.confidence) * scaleTrace : 0;
  const hindShare = trace ? influenceOf(trace.hindConfidence ?? trace.confidence) * scaleTrace : 0;
  const useTiming = trace && influenceOf(trace.foreConfidence ?? trace.confidence) > 0;
  const gap = useTiming ? clamp(mod(trace.foreTD, 0.5), 0.114, 0.299) : 0;
  const tracedOrder = useTiming ? [gap, gap + 0.5, 0, 0.5] : null;
  const source = cervid ? "fallow-deer" : wildPig ? "wild-boar" : donkey ? "donkey" : camel ? "alpaca" : wool ? "sheep" : goat ? "pygmy-goat" : "pig";
  const timeScale = (useTiming || trace === pastureWalk.adultGoat) && trace.age === "adult" ? clamp(trace.period / hoofMeasures[source][0], 0.75, 1.22) : 1;
  const previewWalk = trace === pastureWalk.calf ? trace.period * walkTime / hoofMeasures.calf[0] : walkTime * mix4(1, timeScale, cervid && !deerWalk ? 0 : key === source ? 1 : influence);
  const milk = { push: 0, dip: 0, pull: 0, tail: 0 }, root = { pitch: 0, reach: 0, yaw: 0, lift: 0, bank: 0, near: 0, far: 0 };
  const browse = { lift: 0, reach: 0, face: 0, ear: 0 };
  const bath = { turn: 0, dip: 0, yaw: 0, a: 0, b: 0, poll: 0, nose: 0, fore: 0, hind: 0 };
  const ponderous = ["angus", "galloway", "buffalo", "vietnamese", "mangalica"].includes(type);
  const walkFore = deerWalk ? 0.684 : ox ? young ? 0.686 : type === "jersey" ? 0.664 : ponderous ? 0.697 : 0.68 : wool ? type === "merino" ? 0.66 : 0.639 : goat ? type === "pygmy" ? 0.655 : type === "boer-goat" ? 0.648 : 0.621 : wildPig ? young ? 0.606 : 0.684 : pig ? young ? 0.594 : ponderous ? 0.661 : 0.628 : horse ? young ? 0.643 : type === "friesian" ? 0.642 : 0.625 : 0.644;
  const walkHind2 = deerWalk ? 0.669 : ox ? young ? 0.643 : type === "jersey" ? 0.62 : ponderous ? 0.654 : 0.631 : wool ? type === "merino" ? 0.639 : 0.622 : goat ? type === "boer-goat" ? 0.624 : 0.598 : wildPig ? young ? 0.575 : 0.642 : pig ? young ? 0.58 : ponderous ? 0.633 : 0.608 : horse ? young ? 0.61 : type === "friesian" ? 0.614 : 0.598 : 0.641;
  const solid = ox || bison || type === "draft" || type === "haflinger" || type === "friesian";
  const chain = m.tailChain?.map(v5);
  let bathPoints, bathSection;
  const climber = mountain;
  const grazer = climber ? "climber" : cervid ? "cervid" : bison ? "cattle" : breed.family;
  const grazingLoops = goat ? 5 : wool || camel || cervid || climber ? 2 : 1;
  const tail = v5(m.tail), jaw2 = v5(m.jaw), nose = v5(m.nose), head = v5(m.head);
  const chest = v5(m.chest), hips = v5(m.hips), neck = v5(m.neck), nape = v5(m.nape);
  const spine = hips.clone().lerp(chest, 0.536);
  const ears = m.ears.map(v5), eyes = m.eyes.map(v5), feet = m.feet.map(v5);
  const parts = m.legs.map((l) => l.map(v5));
  const shoe = m.toe ?? 0.045 * H;
  const trackSpace = feet[0].x - feet[2].x;
  const trotDelay = stockTrot?.timing[3] ?? 0.476;
  const trotBias = stockTrot ? stockTrot.advance[0] - stockTrot.advance[2] : 0.085;
  const trotSpace = horse || stockTrot ? clamp(trotDelay * trotLength(key, m.stride) + (horse ? 2.53 : 3.425) * shoe - (trackSpace + trotBias * H), 0, (horse ? 0.254 : 0.199) * H) : 0;
  const toes = feet.map((f, i) => {
    const tip = f.clone();
    tip.x += m.toe ?? (f.x - parts[i][3].x) * (horse ? 1.983 : pig ? 1.47 : 1.689);
    return tip;
  });
  const brace = feet.map((f, i) => f.clone().add(new Vector329(
    (i % 2 ? 1 : -1) * H * (i < 2 ? 0.112 : 0.063),
    0,
    (i % 2 ? 1 : -1) * H * 0.029
  )));
  const skin = Array.from({ length: m.skin }, () => new Matrix423());
  const solve = solver(skin), { delta, segment, shaft, elbow, extend } = solve;
  const paws = feet.map((f, i) => ({
    position: new Vector329(),
    up: new Vector329(),
    toe: new Vector329(),
    planted: true,
    toeDown: true,
    bindSole: f,
    bindToe: toes[i]
  }));
  const pose = Object.assign(makeFrame(), { phase: phase3, skin, transforms: { body: new Matrix423() }, paws, rise: 0, flight: 0 });
  const hip = new Vector329(), rib = hip.clone(), mid = hip.clone(), size = hip.clone();
  const poll = hip.clone(), base = hip.clone(), mane = hip.clone(), muzzle = hip.clone(), tmp = hip.clone(), dir = hip.clone();
  const A = hip.clone(), B = hip.clone(), C = hip.clone(), D = hip.clone(), K = hip.clone(), L = hip.clone();
  const u = hip.clone(), w = hip.clone(), point2 = hip.clone(), roof = hip.clone(), anchor2 = hip.clone(), target = hip.clone();
  const here = new Vector213(), before = here.clone(), after = here.clone(), then = here.clone(), sample2 = makeFrame();
  const yAxis2 = new Vector329(0, 1, 0), zAxis = new Vector329(0, 0, 1);
  const rollMatrix = new Matrix423(), rollRotation = new Matrix423();
  const flightTime = jumpDuration(H, pig ? young ? 0.325 : 0.271 : bison || ox ? 0.239 : wool && young ? 0.249 : camel ? 0.301 : climber ? 0.626 : roe ? 0.597 : horse ? 0.293 : 0.472);
  const jumpDistance = H * (pig ? 1.627 : bison || ox ? 1.51 : roe ? 2.871 : wool && young ? 1.731 : camel ? 1.871 : climber ? 2.03 : horse ? 2.523 : 2.31);
  const leadTime = horse ? 0.429 * flightTime : 0.139, brakeTime = horse ? 0.401 * flightTime : 0.188;
  const allowed = hoofGaits(key);
  let repose;
  let mode, time, heading, period, speed, radius, turn, leap2, airtime, launchAt;
  function route3(t, out) {
    if (path2) {
      path2(t, out);
      return out;
    }
    if (leap2) {
      const yaw = launchAt == null ? Math.floor(t / CYCLE) * PI5 / 2 : heading;
      const elapsed = launchAt == null ? mod(t, CYCLE) - LAUNCH : t - launchAt;
      const f = ramp(elapsed, airtime, leadTime, brakeTime) - 0.5;
      return out.set(f * cos11(yaw) + 0.5 * sin11(yaw), f * sin11(yaw) - 0.5 * cos11(yaw)).multiplyScalar(jumpDistance);
    }
    const a = phase3 + t * turn;
    return out.set(radius * sin11(a), -radius * cos11(a));
  }
  function direction(t) {
    if (!path2) return leap2 && launchAt == null ? (Math.floor(t / CYCLE) + smooth(2.254, 3.854, mod(t, CYCLE))) * PI5 / 2 : speed ? phase3 + t * turn : heading;
    route3(t - 5e-3, before);
    route3(t + 5e-3, after);
    return after.distanceToSquared(before) > 1e-14 ? atan27(after.y - before.y, after.x - before.x) : heading;
  }
  function support(t, f, out, normal, station, advance2 = 0) {
    const a = station?.heading ?? direction(t), c = cos11(a), s = sin11(a);
    if (station) then.set(station.x, station.z);
    else route3(t, then);
    const x = then.x + c * (f.x + advance2) - s * f.z, z = then.y + c * f.z + s * (f.x + advance2);
    if (!normal) return ground2.point(x, z, time, out);
    ground2.sample(x, z, time, sample2);
    normal.copy(sample2.up);
    return out.copy(sample2.position);
  }
  function local(out, world) {
    tmp.subVectors(world, pose.position);
    return out.set(tmp.dot(pose.forward), tmp.dot(pose.up), tmp.dot(pose.across));
  }
  function relative(out, n2) {
    return out.set(n2.dot(pose.forward), n2.dot(pose.up), n2.dot(pose.across));
  }
  function gaitFor(frame) {
    mode = frame.gait ?? activity;
    if (!allowed.includes(mode)) mode = pig && mode === "graze" ? "root" : "walk";
    leap2 = mode === "jump";
    airtime = frame.jumpSeconds ?? flightTime;
    if (!(Number.isFinite(airtime) && airtime > 0)) throw new RangeError("Expected positive jump duration");
    let length = 0;
    period = mode === "walk" && !path2 ? previewWalk : walkTime;
    if (mode === "walk") length = m.stride;
    if (mode === "trot") {
      period = horse ? young ? 0.621 * Math.pow(H / 1.074, 0.12) : type === "draft" || type === "haflinger" ? 0.746 : type === "friesian" ? 0.751 : type === "mule" ? 0.719 : type === "pony" ? 0.618 : 0.688 : type === "fawn" ? 0.537 : type === "calf" ? 0.571 : (solid ? 0.631 : pig ? 0.564 : wool ? 0.552 : 0.462) * Math.pow(H, 0.32);
      if (cervid) period = 0.625 * Math.pow(H / 0.941, 0.224);
      if (ox || bison) period = (young ? 0.627 : 0.748) * Math.pow(H / (young ? 0.848 : 1.482), 0.19);
      if (pig) period = young ? 0.493 : 0.624 * Math.pow(H / 0.867, 0.237);
      if (flock === caprineRun) period = 0.441 * Math.pow(H / 0.791, 0.206);
      if (flock === ovineRun) period = 0.62 * Math.pow(H / 0.719, 0.276);
      if (camel) period = 0.728 * Math.pow(H / 0.947, 0.342);
      length = trotLength(key, m.stride);
    }
    if (mode === "canter") {
      period = (type === "draft" ? 0.616 : 0.572) * Math.pow(H, 0.185);
      length = m.run * 0.747;
    }
    if (mode === "gallop") {
      period = horse ? (type === "draft" ? 0.524 : young ? 0.493 : 0.465) * Math.pow(H / 1.617, 0.191) : wool ? 0.334 * Math.pow(H / 0.416, 0.294) : cervid ? 0.469 * Math.pow(H / 0.739, 0.191) : (solid ? 0.617 : pig ? 0.406 : 0.478) * Math.pow(H, pig ? 0.132 : 0.191);
      if (herdRun === kidBound) period = 0.408;
      else if (collected) period = 0.518 * Math.pow(H / 0.716, 0.219);
      else if (camel) period = 0.442 * Math.pow(H / 0.947, 0.272);
      else if (pig) period = 0.283 * Math.pow(max10(H, 0.477) / 0.477, 0.394);
      else if (flock === caprineRun) period = 0.557 * Math.pow(H / 0.791, 0.206);
      else if (ox) period = (young ? 0.408 : 0.476) * Math.pow(H / (young ? 0.848 : 1.482), 0.184);
      else if (bison) period = 0.55 * Math.pow(H / 1.813, 0.191);
      length = gallopLength(key, m.run);
    }
    if (mode === "pronk") {
      period = 0.704 * Math.pow(H, 0.265);
      length = 1.417 * H;
    }
    if (!path2) period = 16 / Math.round(16 / period);
    speed = length / period;
    const turns = max10(1, Math.round(16 * speed / (TAU * H * (mode === "gallop" ? 4.83 : 2.619))));
    turn = turns * TAU / 16;
    radius = speed / turn;
  }
  function twistNeck(id, a, b, angle) {
    rollRotation.makeRotationAxis(dir.subVectors(b, a).normalize(), angle);
    rollRotation.setPosition(point2.copy(a).applyMatrix4(rollRotation).negate().add(a));
    skin[id].premultiply(rollRotation);
  }
  function bathe(mud, actionTime, remaining) {
    const clock = actionTime ?? time, t = mod(actionTime ?? time + phase3 * 0.14, 16);
    const out = remaining == null ? t : max10(t, 14 - 1.31 * remaining);
    const release = remaining == null ? 1 : 1 - smooth(8.76, 9.86, out);
    if (mud) pigRoll(bath, t, remaining == null ? 1 : release);
    else horseRoll(bath, t, out, release);
    const rising3 = smooth(9.43, 10.48, out);
    const down = smooth(0.41, 2.77, t) * (mud ? 1 - smooth(10.73, 13.71, out) : 1 - 0.29 * bath.fore - 0.71 * bath.hind);
    const folded = smooth(0.09, 2.06, t) * (mud ? 1 - smooth(11.02, 13.65, out) : 1 - smooth(12.49, 13.68, out));
    const fall = smooth(1.36, mud ? 2.585 : 3.19, t), up = mud ? 1 - smooth(9.71, 11.81, out) : 1 - rising3;
    const rub = pulse3(2.62, 10.36, t) * release;
    const oscill = mud ? bath.dip : sin11(PI5 * bath.turn);
    const angle = -(mud ? bath.turn : PI5 * (0.496 + 1.008 * bath.turn)) * fall * up;
    const sway = (mud ? 0.032 : 0.019) * H * sin11(2.31 * clock) * rub + angle * H * (mud ? 0.106 : 0.141);
    rollMatrix.copy(skin[4]).invert();
    A.copy(neck).applyMatrix4(skin[2]);
    B.copy(nape).applyMatrix4(skin[3]);
    C.copy(head).applyMatrix4(skin[11]);
    const push2 = H * folded * (mud ? 3e-3 - 0.028 * oscill + 0.136 * bath.nose : -0.048 + 0.119 * oscill);
    const shake = H * (mud ? -0.086 * bath.yaw : 0.036 * rub * sin11(clock * 4.43));
    const nod = push2 * cos11(angle), twist = shake - push2 * sin11(angle);
    const start = mud ? 0 : rising3, arch2 = bath.poll + 0.19 + 0.432 * max10(0, -bath.poll);
    target.set(
      A.x + neck.distanceTo(nape) * mix4(0.997, cos11(arch2), start),
      A.y + mix4(nod, neck.distanceTo(nape) * sin11(arch2), start),
      A.z + twist
    );
    B.lerp(target, folded).sub(A).setLength(neck.distanceTo(nape)).add(A);
    target.set(
      B.x + nape.distanceTo(head) * mix4(0.997, cos11(arch2 - 0.35), start),
      B.y + mix4(H * 9e-3 + nod * 0.424, nape.distanceTo(head) * sin11(arch2 - 0.35), start),
      B.z + twist * 0.653
    );
    C.lerp(target, folded).sub(B).setLength(nape.distanceTo(head)).add(B);
    segment(3, neck, nape, A, B);
    segment(11, nape, head, B, C);
    const counter = mud ? -0.714 * angle : -0.801 * sin11(angle) - 0.173 * oscill;
    twistNeck(3, A, B, counter * 0.24);
    twistNeck(11, B, C, counter * 0.72);
    delta(
      4,
      head,
      C,
      counter + 0.074 * rub * sin11(clock * 2.7),
      mud ? bath.yaw - 0.253 * bath.turn : (-0.244 + 0.321 * oscill) * fall * up,
      mud ? (-0.28 * oscill + 0.27 + bath.nose) * folded : mix4(-0.836 * (m.skullTilt ?? -0.976) - 0.193 * oscill, bath.nose, start) * folded
    );
    rollMatrix.premultiply(skin[4]);
    for (const id of [5, 6, 7, 8, 9, 12, 13]) skin[id].premultiply(rollMatrix);
    if (horse) for (let i = 0; i < 2; i++)
      delta(5 + i, ears[i], ears[i], 0, (i ? 1 : -1) * 0.18 * folded, 1.08 * folded).premultiply(skin[4]);
    for (let i = 0; i < 4; i++) {
      const fore = i < 2, sign = i % 2 ? 1 : -1, id = 18 + i * 4, [a, b, h, d] = parts[i], f = feet[i];
      A.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      B.copy(b).applyMatrix4(skin[id]);
      C.copy(h).applyMatrix4(skin[id + 1]);
      D.copy(d).applyMatrix4(skin[id + 2]);
      const offset2 = (fore ? 0 : 0.45) + sign * 0.091;
      const trail3 = fore ? bath.fore : bath.hind;
      const curl = smooth(0.147 + offset2, 1.947 + offset2, t) * (mud ? 1 - smooth(10.981 + offset2, 13.29 + offset2, out) : 1 - trail3 - sign * 0.23 * trail3 * (1 - trail3));
      const swing = i % 2 ? bath.b : bath.a, pump = 2 * swing - 1;
      const reach2 = mud ? swing * (fore ? 0.801 : 0.353) : swing * (0.64 + 0.36 * oscill) * fall * up * (fore ? 0.76 : 1);
      const kick2 = H * (mud ? 0.016 * swing : 0.029) * fall * up * pump;
      const upper = a.distanceTo(b), middle = b.distanceTo(h), lower = h.distanceTo(d);
      const plant = !mud && fore ? smooth(12.211 + sign * 0.091, 12.694 + sign * 0.091, out) : 0;
      const bend = mud ? fore ? -0.586 + 0.417 * reach2 : 0.679 - 0.473 * reach2 : fore ? -0.452 + 0.361 * reach2 - 0.243 * plant : 1.236 - 1.153 * reach2;
      const pointing = mud ? fore ? 1.046 - 0.66 * reach2 : -0.99 + 0.54 * reach2 : fore ? 1.383 - 1.356 * reach2 - 0.07 * plant + 0.437 * sin11(PI5 * plant) : -1.047 + 0.959 * reach2;
      const cannon = mud ? fore ? -1.773 + 1.231 * reach2 : 1.43 - 1.071 * reach2 : fore ? -1.825 + 1.589 * reach2 + 2.136 * plant : 1.256 - 1.207 * reach2 - 0.184 * smooth(12.229, 12.524, out);
      target.set(A.x + upper * sin11(bend), A.y - upper * cos11(bend), A.z + sign * H * (0.025 + 0.021 * reach2));
      B.lerp(target, curl).sub(A).setLength(upper).add(A);
      target.set(B.x + middle * sin11(pointing), B.y - middle * cos11(pointing), B.z + sign * H * 0.016);
      C.lerp(target, curl).sub(B).setLength(middle).add(B);
      target.set(C.x + lower * sin11(cannon), C.y - lower * cos11(cannon) + kick2, C.z + sign * H * 9e-3);
      D.lerp(target, curl).sub(C).setLength(lower).add(C);
      segment(id, a, b, A, B);
      segment(id + 1, b, h, B, C);
      segment(id + 2, h, d, C, D);
      const tilt = (fore ? -1.98 + 1.246 * reach2 + 1.836 * plant : 0.189 - 0.336 * reach2) * curl + 0.099 * rub * sin11(clock * 4.3 + i);
      delta(id + 3, d, D, 0, 0, tilt);
      target.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      delta(14 + i, a, target, 0, 0, (fore ? -0.19 : 0.14) * folded);
    }
    const center = spine.y + H * 0.026;
    rollRotation.makeRotationX(angle);
    rollMatrix.makeTranslation(0, center, 0).multiply(rollRotation);
    rollRotation.makeTranslation(0, -center, 0);
    rollMatrix.multiply(rollRotation);
    for (const matrix of skin) matrix.premultiply(rollMatrix);
    const ry = m.barrel?.[0] ?? H * 0.205, rz = m.barrel?.[1] ?? H * 0.179;
    const radiusY = sqrt7((ry * cos11(angle)) ** 2 + (rz * sin11(angle)) ** 2);
    const standing = -foot + center;
    const clearance = mud ? 8e-3 * H : 0.019 * H;
    const bodyHeight = mix4(standing, radiusY + clearance, down);
    pose.position.addScaledVector(pose.up, bodyHeight - standing);
    pose.position.addScaledVector(pose.across, sway);
    if (!mud) pose.position.addScaledVector(
      pose.forward,
      -0.414 * H * smooth(0.845, 3.019, t) * (1 - smooth(12.73, 13.535, out))
    );
    ground2.point(here.x, here.y, time, tmp);
    const floor3 = tmp.sub(pose.position).dot(pose.up);
    let low = Infinity;
    for (let i = 0; i < 4; i++) {
      target.copy(feet[i]).applyMatrix4(skin[21 + 4 * i]);
      low = min6(low, target.y - 0.027 * H * folded);
      target.copy(parts[i][2]).applyMatrix4(skin[19 + 4 * i]);
      low = min6(low, target.y - 0.032 * H);
    }
    target.copy(nose).applyMatrix4(skin[13]);
    low = min6(low, target.y - 0.039 * H);
    target.copy(head).applyMatrix4(skin[4]);
    low = min6(low, target.y - 0.071 * H);
    const correct = max10(0, floor3 - low + H * 6e-3 * folded);
    pose.position.addScaledVector(pose.up, correct);
    bathPoints ??= bathHull(model);
    let floorNow = floor3 - correct;
    if (bathPoints && folded > 0) {
      bathSection ??= new Float64Array(2 * bathPoints.length);
      let n2 = 0;
      for (const row of bathPoints) {
        if (chain && (row.bone === 10 || row.bone >= 34)) continue;
        let x = 0, y = 0;
        for (let j = 0; j < 4; j++) if (row.weights[j]) {
          const m2 = skin[row.ids[j]].elements, v7 = row.at;
          x += (m2[0] * v7.x + m2[4] * v7.y + m2[8] * v7.z + m2[12]) * row.weights[j];
          y += (m2[1] * v7.x + m2[5] * v7.y + m2[9] * v7.z + m2[13]) * row.weights[j];
        }
        bathSection[n2++] = x * row.inverse;
        bathSection[n2++] = y * row.inverse;
      }
      let slope3 = 0;
      for (let pass = 0; pass < 3; pass++) {
        let front2 = Infinity, rear2 = Infinity, fx = 0, rx = 0;
        for (let k = 0; k < n2; k += 2) {
          const x = bathSection[k], y = bathSection[k + 1] + x * slope3;
          if (x >= 0) {
            if (y < front2) {
              front2 = y;
              fx = x;
            }
          } else if (y < rear2) {
            rear2 = y;
            rx = x;
          }
        }
        if (!Number.isFinite(front2 + rear2) || fx - rx < H * 0.18) break;
        slope3 = clamp(slope3 + (rear2 - front2) / (fx - rx), -0.31, mud ? 0.31 : 0.72);
      }
      const balance = smooth(8e-3, 0.193, folded) * (1 - 0.37 * smooth(0.71, 1.51, abs3(angle)));
      const pitch = atan27(slope3, 1) * balance;
      rollRotation.makeRotationZ(pitch);
      for (const matrix of skin) matrix.premultiply(rollRotation);
      const sn = sin11(pitch), cs = cos11(pitch);
      let minimum = Infinity;
      for (let k = 0; k < n2; k += 2) minimum = min6(minimum, bathSection[k] * sn + bathSection[k + 1] * cs);
      const adjust = floorNow - minimum + H * 3e-3;
      const lift = max10(0, adjust) + min6(0, adjust) * smooth(5e-3, 0.159, folded);
      pose.position.addScaledVector(pose.up, lift);
      floorNow -= lift;
    }
    if (!mud && out > 12.437 && out < 13.75) {
      for (let i = 0; i < 2; i++) {
        const sign = i ? 1 : -1, id = 18 + i * 4, f = feet[i], [a, b, h, d] = parts[i];
        const lock = smooth(12.437 + 0.167 * i, 12.646 + 0.167 * i, out) * (1 - smooth(13.45, 13.75, out));
        if (!lock) continue;
        support(time, f, point2, paws[i].up);
        local(K, point2);
        relative(dir, paws[i].up);
        rollMatrix.copy(skin[id + 3]);
        delta(id + 3, f, K, atan27(dir.z, dir.y), 0, -atan27(dir.x, dir.y));
        A.copy(a).applyMatrix4(skin[id]);
        B.copy(b).applyMatrix4(skin[id + 1]);
        C.copy(h).applyMatrix4(skin[id + 2]);
        D.copy(d).applyMatrix4(rollMatrix);
        target.copy(d).applyMatrix4(skin[id + 3]);
        const tilt = atan27(rollMatrix.elements[1], rollMatrix.elements[0]);
        const goal = -atan27(dir.x, dir.y);
        target.lerp(D, 1 - lock);
        C.sub(D).add(target);
        extend(A, C, target, a.distanceTo(b) + b.distanceTo(h), h.distanceTo(d));
        elbow(a, b, h, A, C, tmp, true, sign, 0, false, true);
        B.lerp(tmp, lock);
        segment(id, a, b, A, B);
        segment(id + 1, b, h, B, C);
        segment(id + 2, h, d, C, target);
        delta(id + 3, d, target, lock * atan27(dir.z, dir.y), 0, mix4(tilt, goal, lock));
      }
    }
    if (chain && down > 0) {
      A.copy(chain[0]).applyMatrix4(skin[0]);
      const start2 = A.y;
      let tangent = 0;
      for (let j = 0; j < chain.length - 1; j++) {
        const id = j ? 33 + j : 10, length = chain[j].distanceTo(chain[j + 1]);
        B.copy(chain[j + 1]).applyMatrix4(skin[id]);
        const floorY = floorNow + H * (0.071 - j * 42e-4);
        const y = max10(A.y - length * 0.866, floorY + max10(0, start2 - floorY) * (1 - (j + 1) * 0.25) ** 3);
        const run3 = sqrt7(max10(length * length * 0.19, length * length - (A.y - y) ** 2));
        target.set(A.x - run3, y, A.z + H * (0.016 + 0.012 * sin11(clock * 2.7 - j)));
        B.lerp(target, down);
        B.y = max10(B.y, floorY);
        tangent = atan27(B.x - A.x, A.y - B.y);
        shaft(id, chain[j], chain[j + 1], A, B);
        A.copy(B);
      }
      delta(37, chain[4], A, 0, 0.03 * sin11(clock * 2.7), tangent);
    }
    pose.state = mud ? "wallowing" : "rolling";
    pose.action = mud ? "Wallowing" : "Rolling";
    pose.rise = pose.flight = 0;
    for (let i = 0; i < 4; i++) {
      const contact = paws[i], id = 21 + 4 * i;
      target.copy(feet[i]).applyMatrix4(skin[id]);
      offset(contact.position, pose, target.x, target.y, target.z);
      target.copy(toes[i]).applyMatrix4(skin[id]);
      offset(contact.toe, pose, target.x, target.y, target.z);
      contact.planted = contact.toeDown = folded < 2e-3 || !mud && i < 2 && out >= 12.646 + 0.167 * i;
    }
  }
  return function samplePose(frame) {
    time = frame.seconds;
    heading = frame.heading ?? phase3;
    gaitFor(frame);
    launchAt = leap2 && !path2 && frame.jumpPhase != null ? time - frame.jumpPhase * airtime : null;
    route3(time, here);
    heading = direction(time);
    const actual = path2 ? before.distanceTo(after) * 100 : speed;
    const pace = speed > 0 ? clamp(frame.strideWeight ?? smooth(3e-3 * H, 0.164 * H, actual)) : 0;
    const hostStep = frame.pathDistance;
    if (path2 && frame.strideSeconds != null && speed) period = frame.strideSeconds;
    else if (path2 && hostStep != null && speed && actual > 0.045 * H) period = clamp(speed * period / actual, period * 0.7, period * 1.52);
    const c = cos11(heading), s = sin11(heading), dx = H * 0.274, dz = H * 0.117;
    const x = here.x, z = here.y;
    ground2.point(x, z, time, pose.position);
    ground2.point(x + dx * c, z + dx * s, time, u).sub(ground2.point(x - dx * c, z - dx * s, time, tmp));
    ground2.point(x - dz * s, z + dz * c, time, w).sub(ground2.point(x + dz * s, z - dz * c, time, tmp));
    orient(pose, roof.crossVectors(w, u), u);
    const localClock = mod(time, CYCLE);
    const jump = frame.jumpPhase != null ? frame.jumpPhase * airtime : localClock - LAUNCH;
    const transfer = jump / airtime;
    const jumping = leap2 ? spring2 : 0;
    const filmed = !jumping ? 0 : camel ? (6.7 + 4.35 * transfer) / 16 : cervid ? (6 + 7 * transfer) / 16 : pig ? (5.48 + 7.61 * transfer) / 16 : jumpGuide === cattleJump ? (transfer + 1.11) / 2.77 : (6.8 + 6.2 * transfer) / 16;
    const skip = clamp(filmed);
    const jumpFit = jumping ? smooth(0, 0.163, skip) * (1 - smooth(pig ? 0.802 : 0.863, pig ? 1.158 : cervid ? 1.12 : 1, filmed)) * jumping : 0;
    const rocky = flock === caprineRun && jumpFit ? jumpFit * (young ? 0.958 : mountain ? 0.691 : 0.746) : 0;
    const stretchPhase = rocky ? clamp((transfer + 0.587) / 1.603) : 0;
    const hurdle2 = leap2 && horse;
    const clearance = hurdle2 ? clamp((transfer + 0.914) / 2.655) : 0;
    const hurdleFit = hurdle2 ? smooth(0, 0.141, clearance) * smooth(1, 0.861, clearance) * (young ? 0.886 : 1) : 0;
    const coil = leap2 ? pulse3(-0.383, 0.077, jump) : 0;
    const air = leap2 ? smooth(-0.119, 0.092, jump) * (1 - smooth(airtime - 0.062, airtime + 0.105, jump)) : 0;
    const impact = (jump - airtime) / Math.pow(H, 0.29);
    const hit = leap2 ? smooth(-0.027, 0.09, impact) * (1 - smooth(0.108, 0.451, impact)) : 0;
    const hindHit = leap2 ? smooth(0.063, 0.192, impact) * (1 - smooth(0.193, 0.474, impact)) : 0;
    const pivoting = leap2 && !path2 && launchAt == null && localClock >= TURN_START && localClock < TURN_END;
    const fastWalk = camel && mode === "trot";
    const fast = mode === "gallop", bouncy = mode === "pronk", trotNow = mode === "trot" && !fastWalk;
    const cantering = mode === "canter", drive = fast || bouncy || cantering;
    const racingHorse = horse && fast, heavy = bison && fast, bounding = cervid && fast && !herdRun;
    const stride2 = horse ? fast ? horseGallop : cantering ? horseCanter : trotNow ? horseTrot : null : heavy ? bisonGallop : trotNow ? stockTrot : null;
    const strideGain = !stride2 ? 0 : heavy ? pace : horse ? pace * (young ? 0.762 : donkey ? 0.715 : type === "draft" ? 0.814 : 0.954) : pace * (young ? 0.654 : bison || mountain ? 0.591 : stride2 === sheepTrot ? 0.574 : pig ? 0.703 : 0.851);
    const deerTrot = cervid && trotNow;
    const run3 = deerTrot ? fallowTrot : fast ? herdRun : null;
    const guidePower = run3 ? pace * (deerTrot ? deerWalk ? 0.914 : 0.641 : run3 === kidBound ? 0.891 : collected ? roe ? 0.771 : 0.611 : pig ? young ? 0.779 : 0.658 : camel ? 0.74 : ox ? young ? 0.827 : 0.671 : young && wool ? 0.918 : goat ? 0.82 : mountain ? 0.619 : 0.724) : 0;
    const weight = mode === "walk" ? pace * influence : fastWalk ? pace * influence * 0.814 : 0;
    const timing = stride2 ? stride2.timing : fastWalk ? brisk : run3 ? run3.timing : bouncy ? pronk : trotNow ? trot3 : bounding ? deerRun : fast ? solid || pig ? lope2 : gallop : tracedOrder ?? (pig ? pigWalk : ox ? cattleWalk : horse ? young ? foalWalk : warmbloodWalk : camel && young ? criaWalk : type === "fawn" || type === "calf" ? fawnWalk : walk7);
    const frontContact = run3 ? run3.foreDuty : fastWalk ? 0.559 : bouncy ? 0.27 : trotNow ? solid ? 0.519 : goat ? 0.378 : young ? 0.526 : 0.461 : bounding ? 0.247 : fast ? pig || solid ? 0.278 : 0.222 : walkFore;
    const hindContact = run3 ? run3.hindDuty : fastWalk ? 0.549 : mode === "walk" ? walkHind2 : bounding ? 0.254 : trotNow && ox ? 0.487 : frontContact;
    const cycle2 = frame.stridePhase ?? time / period + phase3 / TAU;
    const beat = TAU * cycle2, step2 = mod(cycle2, 1), launch2 = timing[1] + (stride2 ? stride2.duty[1] : frontContact);
    const guidePhase = deerTrot ? mod(step2 * 2, 1) : step2;
    const axialPhase = stride2 && trotNow ? mod(2 * step2, 1) : step2;
    const flying = drive ? max10(0, (step2 - launch2) * period) : 0;
    const suspended = bounding || run3 && fast ? max10(0, (step2 - max10(timing[2], timing[3]) - hindContact) * period) : 0;
    const airborneLegs = 4.905 * suspended * max10(0, (timing[0] - step2) * period);
    const ballistic = drive ? (airborneLegs + 4.905 * flying * max10(0, (1 - launch2) * period - flying)) * pace : leap2 ? max10(0, 4.905 * jump * (airtime - jump)) : 0;
    const ruminating = mode === "ruminate";
    const suckle = frame.suckle ?? 0, age = frame.actionTime ?? localClock;
    if (suckle) milkMotion(milk, breed.family, age, suckle);
    const kneel = wool ? suckle : 0;
    const jawCycle = ruminating ? mod(age * (ox ? 25 : wool ? 31 : goat ? 26 : 25) / 16 + phase3 / TAU, 1) : 0;
    const swallow2 = ruminating ? pulse3(10.49, 12.31, mod(age + phase3 * 0.31, 16)) : 0;
    const opening = ruminating ? clamp(jawMotion(jawCycle, ox ? 0 : wool ? 1 : 2)) * (1 - 0.92 * swallow2) : 0;
    const cross = ruminating ? jawMotion(jawCycle, 3) * (1 - swallow2) : 0;
    const soft = mode === "rest" ? 1 : ruminating ? 0.37 : 0;
    const wave = TAU * time / 16;
    pose.uv ??= new Vector213();
    pose.uv.copy(here);
    pose.heading = heading;
    const breath = sin11(wave * (young ? 8 : pig ? 7 : 5) + phase3);
    const noseWork = mode === "root", browsing = mode === "graze" || noseWork;
    if (noseWork) {
      if (wildPig) boarMotion(root, mod(age / 8, 1));
      else rootMotion(root, mod(age * 3 / 16, 1));
    }
    const pasture2 = mode === "graze" && grazer !== "wild";
    if (pasture2) grazingMotion(browse, mod(age * grazingLoops / 16 + phase3 / TAU, 1), grazer);
    const bitePhase = pasture2 ? mod(age * (horse ? 18 : wool ? 31 : goat ? 26 : 25) / 16 + phase3 / TAU, 1) : 0;
    const feed = clamp(frame.lookDown ?? (noseWork ? 0.991 - 1.91 * max10(0, root.lift) : pasture2 ? 0.993 - max10(0, browse.lift - (horse ? 0.012 : 0.018)) * 0.789 : browsing ? 0.995 - 0.034 * cos11(15 * wave) - 0.335 * pulse3(2.92, 4.317, mod(time + phase3, 16 / 3)) : 0));
    const call = mode === "roar" ? clamp((age - 0.238) * 15 / 38) : 0;
    const roar = call ? stagCall(call, 0) : 0, gape = call ? stagCall(call, 2) : 0;
    const alert = mode === "alert" ? 1 : clamp(frame.alarm ?? 0);
    const riding = horse && mode === "walk", foal = type === "foal", isFawn = type === "fawn" || type === "calf";
    const attention = (0.5 + 0.5 * sin11(wave * 3 + phase3 - 0.93)) ** 3;
    const relaxed = riding ? pace * (foal ? 0.817 : type === "draft" ? 0.819 : type === "donkey" ? 0.709 : 0.977) * (1 - 0.594 * attention) : 0;
    const frontRise = riding ? readTrack(horseBack, step2, 0, true) * 1399e-6 : 0;
    const backRise = riding ? readTrack(horseBack, step2, 1, true) * 817e-6 : 0;
    const diagonal2 = horse && trotNow;
    const cowWalk = ox && mode === "walk";
    let bob = pace * (riding ? 0.53 * frontRise + 0.47 * backRise : drive ? -(cantering ? 0.037 : 0.046) * pulse3(0.031, launch2 - 0.017, step2) : cowWalk ? 157e-5 * cos11(2 * beat) : trotNow && horse ? 0.034 * cos11(2 * beat + 0.173) : trotNow ? -0.018 * sin11(2 * beat - 1.5) : -0.0101 * sin11(beat * 2 - 0.46));
    const boundWeight = bounding ? pace * boundScale : 0;
    let push2 = pace * (riding ? (frontRise - backRise) * H / (chest.x - hips.x) : bounding ? readTrack(roeBack, step2, 0, true) * 1e-3 * boundScale : bouncy ? 629e-6 * readTrack(stotProfile, step2, 0, true) : drive ? (cantering ? 0.103 : horse ? 0.083 : 0.112) * sin11(beat + 0.491) : cowWalk ? 0.0336 * H / (chest.x - hips.x) * cos11(beat * 2 + 0.047) : trotNow ? 0.018 * sin11(beat * 2) : 0.024 * sin11(beat + 0.32));
    if (run3) {
      const elevation = readTrack(run3.body, guidePhase, 1, true) * 1e-3;
      bob = mix4(bob, pace * (deerTrot ? 0.816 * elevation : elevation - 0.016), guidePower);
      push2 = mix4(push2, pace * readTrack(run3.body, guidePhase, 0, true) * 1e-3, guidePower);
    }
    if (stride2) {
      const level2 = 1e-3 * readTrack(stride2.body, axialPhase, 1, true);
      if (heavy) bob = pace * level2 - ballistic / H;
      else if (!trotNow) bob = mix4(bob, pace * (level2 - 0.017) - ballistic / H, 0.813 * strideGain);
      else if (!horse) bob = mix4(bob, pace * level2, strideGain);
      push2 = mix4(push2, 1e-3 * readTrack(stride2.body, axialPhase, 0, true) * pace, heavy ? 1 : 0.812 * strideGain);
    }
    let faceTravel = 0;
    if (weight) {
      const pelvis = readPasture(trace.body, step2, PASTURE_BODY.pelvisY);
      const shoulder = readPasture(trace.body, step2, PASTURE_BODY.shoulderY);
      const noseLift = readPasture(trace.body, step2, PASTURE_BODY.noseY);
      const gain = trace.age === "juvenile" && !young ? 0.757 : 1;
      const lean = readPasture(trace.body, step2, PASTURE_BODY.pitch);
      const pitchGuide = 0.5 * ((shoulder - pelvis) * H / (chest.x - hips.x) + lean);
      bob += weight * (0.032 * Math.tanh((0.53 * shoulder + 0.47 * pelvis) * gain / 0.038) - bob);
      push2 += weight * (0.069 * Math.tanh(pitchGuide * gain / 0.085) - push2);
      faceTravel = 0.074 * Math.tanh((noseLift - shoulder) * gain / 0.094);
    }
    const bow = air * (0.292 - 0.556 * smooth(-0.04, 1.04, transfer)) + 0.079 * coil - 0.104 * hit + 0.046 * hindHit;
    let stance = hurdleFit ? mix4(bow, 1e-3 * readTrack(horseJump.body, clearance, 0), hurdleFit) : jumpFit ? mix4(bow, readTrack(jumpGuide, skip, 0) * 1e-3 - (jumpGuide === lambJump ? 0.058 : 0) - 0.049 * hit, jumpFit) : bow;
    if (rocky) stance = mix4(stance, 1e-3 * track(kidReach, stretchPhase, 5), 0.418 * rocky);
    const pitch = push2 + stance - 0.056 * feed - (suckle ? milk.dip + 0.29 * kneel : 0) * H / (chest.x - hips.x);
    const rocking2 = diagonal2 ? pace * (foal ? 0.793 : type === "draft" ? 0.86 : 1) : 0;
    const tuck = rocking2 * (0.079 * sin11(2 * beat - 0.411) - 0.012 * sin11(4 * beat + 0.041));
    const rock = diagonal2 ? readTrack(trotRoll, step2, 0, true) * 1e-3 * rocking2 : riding ? readTrack(horseBack, step2, 2, true) * 37e-4 * pace : cowWalk ? 0.036 * pace * sin11(beat - 0.234) : 0.0285 * pace * sin11(beat + 0.558);
    const bend = diagonal2 ? -0.042 * rocking2 * cos11(beat + 0.097) : riding ? -readTrack(horseBack, step2, 3, true) * 34e-4 * pace : cowWalk ? -0.041 * pace * cos11(beat + 0.337) : (drive ? 0.054 : 0.026) * pace * sin11(beat + 0.229);
    const thrust = jumping ? smooth(-0.23, -6e-3, jump) * (1 - smooth(0.019, airtime * 0.82, jump)) : 0;
    const loadTime = airtime * 0.194;
    const springRise = hurdle2 ? 2.4525 * airtime * loadTime * clamp(1 + min6(jump, airtime - jump) / loadTime) ** 2 : 0;
    const braceRise = pig && leap2 ? max10(0, -sin11(pitch)) * 0.29 * (chest.x - hips.x) * smooth(0.806, 1.121, transfer) * smooth(1.622, 1.229, transfer) : 0;
    const settle = springRise + braceRise + H * (0.163 * jumping * thrust + 28e-4 * breath + bob - (hurdle2 ? 0.052 : 0.094) * coil - (hurdle2 ? 0.027 : 0.063) * hit - (hurdle2 ? 9e-3 : 0.042) * hindHit - 0.026 * feed - 8e-3 * soft);
    const rise2 = ballistic + settle - H * (suckle ? 0.53 * milk.dip + 0.144 * kneel : 0);
    pose.position.addScaledVector(pose.up, -foot + rise2);
    pose.rise = ballistic;
    pose.flight = ballistic > 1e-6 ? 1 : 0;
    pose.seconds = time;
    pose.state = leap2 ? jump < 0 && coil > 0.12 ? "gathering" : jump >= 0 && jump < airtime ? "leaping" : hit > 0.025 ? "landing" : pivoting ? "turning" : "alert" : { walk: "walking", trot: "trotting", canter: "cantering", gallop: "galloping", pronk: "pronking", rest: "resting", root: "rooting", graze: "grazing", roar: "roaring", ruminate: "ruminating", idle: "watching" }[mode] ?? "alert";
    if (fastWalk) pose.state = "walking";
    if (mode === "rise") pose.state = "standing";
    pose.action = fastWalk ? "Fast walk" : pose.state[0].toUpperCase() + pose.state.slice(1);
    const axis = (lane) => heavy ? pace * readTrack(stride2.body, step2, lane, true) * 1e-3 : 0;
    const tuckUnder = axis(4), chestTilt = axis(5), croupShift = axis(6), chestShift = axis(7);
    const spread = heavy ? H * (chestShift - croupShift) : H * ((run3 === roeGather || run3 === pigRun || run3 === ovineRun || run3 === kidBound || deerTrot ? 418e-6 * guidePower * readTrack(run3.body, guidePhase, 4, true) : bounding ? 493e-6 * boundWeight * readTrack(roeBack, step2, 1, true) : drive ? 0.038 * sin11(beat + 1.559) * pace : 0) + air * 0.027 - 0.029 * coil) - (jumpFit + hurdleFit) * (chest.x - hips.x) * (1 - cos11(pitch));
    hip.copy(hips);
    rib.copy(chest);
    if (heavy) {
      hip.x += H * croupShift;
      rib.x += H * chestShift;
    } else {
      hip.x -= spread * 0.42;
      rib.x += spread * 0.58;
    }
    if (suckle) {
      hip.x += H * 0.63 * milk.push;
      rib.x += H * milk.push;
    }
    hip.y -= 0.53 * (chest.x - hips.x) * sin11(pitch);
    rib.y += 0.47 * (chest.x - hips.x) * sin11(pitch);
    rib.z += rock * H * (diagonal2 ? 0.138 : 0.44);
    hip.z -= rock * H * (diagonal2 ? 0.236 : 0.42);
    mid.copy(hip).lerp(rib, 0.536);
    mid.y += H * (0.019 * coil + 5e-3 * breath + pace * (cowWalk ? 74e-4 * cos11(2 * beat + 0.831) : 8e-3 * cos11(beat + 0.597)));
    if (bouncy) mid.y += H * pace * 343e-6 * (readTrack(stotProfile, step2, 1, true) - 91);
    if (cowWalk) mid.z += 0.019 * H * pace * sin11(beat + 0.159);
    delta(0, hips, hip, rock, bend, pitch * (heavy ? 1 : 0.802) - 0.09 * coil + tuck + tuckUnder);
    delta(1, spine, mid, rock * 0.5, bend * 0.186, pitch, size.set(1 + spread / (chest.x - hips.x), 1 + 0.011 * breath, 1 + 0.012 * breath));
    delta(2, chest, rib, diagonal2 ? -0.337 * rock : -rock, -bend, pitch * (heavy ? 1 : 0.879) + chestTilt);
    let lying = null;
    if (mode === "rise" || mode === "rest" && frame.actionRemaining != null && allowed.includes("rise")) {
      repose ??= makeRepose({ m, key, cervid, pose, feet, toes, parts, hips, chest, spine, chain, solve, support, local, relative });
      lying = repose?.(time, mode, age, frame.actionRemaining);
    }
    base.copy(neck).applyMatrix4(skin[2]);
    const search2 = sin11(wave * 2 + phase3) * 0.121 + sin11(wave * 6 + 0.7 * phase3) * 0.093 + (call ? 0.359 * stagCall(call, 1) : 0);
    let scan = (1 - suckle) * (frame.lookYaw ?? (noseWork ? root.yaw : pasture2 ? (horse ? 0.482 : 0.171) * search2 + (horse ? 0.4 : goat || climber ? 0.889 : camel ? 0.52 : -1.207) * browse.reach : (0.943 - 0.644 * pace) * search2 + alert * 0.244 * sin11(5 * wave + phase3) + 0.087 * feed * sin11(wave * 7)));
    const nod = (cantering ? -0.073 * sin11(beat - 1.973) : -0.055 * cos11(2 * beat + 0.792) + 0.032 * sin11(beat)) * pace * (pig ? 0.646 : trotNow ? 0.316 : horse ? 1.219 : 1);
    let pitchHead = (0.024 * sin11(wave * 4 + phase3) + nod + 0.14 * alert + 0.811 * roar - 0.163 * soft - 0.089 * air - 0.149 * pace * Number(drive) + 0.128 * pitch) * (1 - feed) - feed * (pig ? 0.318 : bison ? 0.365 : ox ? 0.504 : horse ? 0.337 : camel ? 1.007 : 0.789);
    if (pasture2) pitchHead += feed * (horse ? 0.423 * browse.face : ox || bison ? 0.264 * browse.ear : (camel ? 0.291 : wool ? 0.372 : 0.276) * browse.face);
    if (ruminating) pitchHead += -0.041 + 0.014 * (opening - 0.5) + 0.034 * swallow2;
    if (riding) pitchHead = mix4(pitchHead, (foal ? -0.166 : -0.259) + 0.027 * cos11(2 * beat - 0.343) + 0.074 * alert, relaxed);
    const lift = 0.044 * sin11(wave * 3 + phase3) + 0.049 * (trotNow ? 0.38 : horse ? 1.263 : 1) * pace * cos11(2 * beat + 0.831) + 0.196 * alert - (racingHorse ? 0.426 : cantering ? 0.172 : 0.303) * pace * Number(drive) - 0.126 * soft + 0.149 * roar + pitch * 0.45 - 0.208 * air - 0.056 * coil;
    const span = neck.distanceTo(nape) + nape.distanceTo(head);
    const restAngle = atan27(head.y - neck.y, head.x - neck.x);
    let neckAngle = restAngle + lift, extension = 1;
    if (bouncy) {
      const dip2 = 1e-3 * readTrack(stotProfile, step2, 2, true);
      neckAngle = mix4(neckAngle, restAngle - 0.553 + 0.81 * dip2, pace);
      pitchHead += pace * (-0.271 + 0.745 * dip2 - 0.417 * pitch);
    }
    if (hurdleFit) {
      const high = 1e-3 * readTrack(horseJump.body, clearance, 1);
      neckAngle = mix4(neckAngle, restAngle - 0.163 + high, hurdleFit);
      extension += hurdleFit * 1e-3 * readTrack(horseJump.body, clearance, 2);
      pitchHead = mix4(pitchHead, 1e-3 * readTrack(horseJump.body, clearance, 3), hurdleFit);
    }
    if (jumpFit) {
      const high = readTrack(jumpGuide, skip, 1) * 1e-3;
      const length = readTrack(jumpGuide, skip, 2) * 1e-3;
      if (jumpGuide === pigJump) {
        neckAngle = mix4(neckAngle, restAngle + 0.391 * high * H / span, jumpFit);
        pitchHead += jumpFit * (0.736 * high - 0.278 * pitch);
        extension += jumpFit * 0.271 * length;
      } else if (jumpGuide === camelJump) {
        neckAngle = mix4(neckAngle, restAngle - 0.163 + high, jumpFit);
        pitchHead += jumpFit * (0.716 * high - 0.129 * pitch);
        extension += jumpFit * 0.327 * length;
      } else if (jumpGuide === deerJump) {
        neckAngle = mix4(neckAngle, restAngle - 0.163 + high * H / span, jumpFit);
        pitchHead += jumpFit * (0.587 * high - 0.297 * pitch);
        extension += jumpFit * 0.319 * length;
      } else if (jumpGuide === cattleJump) {
        neckAngle = mix4(neckAngle, restAngle - 0.231 + high * H / span, jumpFit);
        extension += 0.317 * length * jumpFit;
        pitchHead += jumpFit * (high - 0.243 * pitch);
      } else {
        const shortened = 0.553 - length;
        neckAngle = mix4(neckAngle, restAngle - 0.151 + 1.068 * high + 0.687 * shortened, jumpFit);
        extension -= 0.439 * shortened * jumpFit;
        pitchHead += jumpFit * (0.741 * high - 0.297 * pitch);
      }
      if (rocky) {
        const ahead = 1e-3 * track(kidReach, stretchPhase, 3);
        const lowered = 1e-3 * track(kidReach, stretchPhase, 4);
        neckAngle = mix4(neckAngle, restAngle - 0.124 - lowered, rocky);
        extension += 0.586 * rocky * (ahead - 0.455);
      }
    }
    if (bounding) {
      const high = readTrack(roeBack, step2, 2, true) * 1e-3;
      const reach2 = readTrack(roeBack, step2, 3, true) * 1e-3;
      neckAngle = mix4(neckAngle, restAngle - 0.27 + high * 1.387, boundWeight);
      extension -= reach2 * 0.632 * boundWeight;
      pitchHead += boundWeight * (0.063 - 0.49 * pitch + 0.337 * high);
    } else if (run3) {
      const high = readTrack(run3.body, guidePhase, 2, true) * 1e-3;
      const forward = readTrack(run3.body, guidePhase, 3, true) * 1e-3;
      neckAngle = mix4(neckAngle, restAngle + (deerTrot ? 0.039 : pig ? -0.109 : -0.245) + high * H / span * (pig ? 0.541 : 1), guidePower);
      pitchHead += guidePower * ((deerTrot ? 0.021 : 0.051) - 0.417 * pitch + 0.514 * high);
      extension += guidePower * 0.397 * forward;
    }
    if (riding) {
      const vertical = readTrack(horseBack, step2, 4, true) * 1e-3;
      const length = readTrack(horseBack, step2, 5, true) * 1e-3;
      neckAngle = mix4(neckAngle, (foal ? 0.379 : 0.164) + (vertical - frontRise) * H / span + 0.066 * alert, relaxed);
      extension += (length * 0.796 - (foal ? 0.042 : 0.076)) * relaxed;
    } else if (cowWalk) {
      const look = (1 - 0.401 * attention * attention) * (1 - alert) * pace;
      const relaxedAngle = (young ? 0.239 : type === "highland" ? 0.148 : 0.086) + 8e-3 * cos11(2 * beat + 0.874);
      neckAngle = mix4(neckAngle, relaxedAngle, look);
      pitchHead = mix4(pitchHead, -0.092 + 0.041 * cos11(2 * beat - 0.181) + 0.026 * sin11(beat + 0.7), look);
      extension += look * (young ? 0.037 : 0.059);
    } else if (diagonal2) {
      neckAngle -= pace * (foal ? 0.087 : 0.173);
      pitchHead -= pace * (foal ? 0.038 : 0.103);
    }
    if (stride2) {
      const high = 1e-3 * readTrack(stride2.body, axialPhase, 2, true);
      const reach2 = heavy ? 0 : 1e-3 * readTrack(stride2.body, axialPhase, 3, true);
      const head2 = 1e-3 * readTrack(stride2.body, axialPhase, heavy ? 3 : 4, true);
      const tilt2 = !horse ? ox || bison ? -0.241 : pig ? -0.086 : -0.12 : racingHorse ? -0.404 : cantering ? -0.138 : -0.164;
      neckAngle = mix4(neckAngle, heavy ? restAngle + 0.19 + high : restAngle + tilt2 + high * H / span, strideGain);
      extension += strideGain * 0.61 * reach2;
      pitchHead = mix4(pitchHead, (heavy ? 0 : trotNow ? -0.081 : -0.128) + head2, strideGain);
    }
    if (weight) {
      const neutral = horse ? mix4(restAngle, 0.201, relaxed) : cowWalk ? neckAngle : restAngle;
      const follow = weight * (1 - 0.65 * attention) * (1 - alert) * (wool ? 0.46 : 1);
      neckAngle = mix4(neckAngle, neutral + faceTravel * H / span, follow);
      pitchHead += follow * (0.628 * faceTravel - 0.21 * pitch);
    }
    if (feed > 0) {
      if (noseWork) {
        pitchHead += feed * root.pitch;
        base.x += H * feed * root.reach;
      }
      const projected = (pig ? 0.849 : solid ? 0.84 : horse ? 1.031 : 0.94) * H;
      ground2.point(x + c * projected, z + s * projected, time, tmp);
      const floor3 = tmp.sub(pose.position).dot(pose.up);
      if (ox || horse) {
        base.x += H * feed * ((ox ? 0.063 : 0.052) + (pasture2 ? (ox ? 0.119 : 0.375) * browse.reach : 0));
        base.y -= H * feed * (ox ? 0.067 : 0.041);
        if (ox) pitchHead += feed * 0.138;
      }
      muzzle.subVectors(nose, head).applyAxisAngle(zAxis, pitchHead);
      const height = floor3 + H * ((m.muzzleClearance ?? (pig ? 0.057 : bison ? 0.081 : 0.039)) + (noseWork ? 0.58 * root.lift : pasture2 ? 0.496 * browse.lift : 0.012 * sin11(15 * wave))) - muzzle.y - base.y;
      const forward = ox ? 0.305 * H : horse ? 0.348 * H : 0;
      const stretch2 = max10(1, abs3(height) / (span * 0.962), sqrt7(height * height + forward * forward) / span);
      const reach2 = min6(ox ? 1.235 : 1.181, stretch2);
      const angle = Math.asin(clamp(height / (span * reach2), -0.987, 0.989));
      neckAngle = mix4(neckAngle, angle, feed);
      extension = mix4(1, reach2, feed);
    }
    if (lying) {
      const blend = lying.weight;
      neckAngle = mix4(neckAngle, restAngle + lying.neck + 0.027 * sin11(wave * 5 + phase3), blend);
      pitchHead = mix4(pitchHead, lying.face + 0.019 * sin11(wave * 3 + phase3), blend);
      scan = mix4(scan, lying.turn + 0.12 * scan, blend);
      const reaching = cervid || horse;
      if (lying.grazing > 0 || reaching) {
        muzzle.subVectors(nose, head).applyAxisAngle(zAxis, pitchHead).applyAxisAngle(yAxis2, scan);
        const reach2 = span * cos11(neckAngle);
        const X4 = base.x + reach2 * cos11(0.63 * scan) + muzzle.x, Z6 = base.z - reach2 * sin11(0.63 * scan) + muzzle.z;
        ground2.point(x + c * X4 - s * Z6, z + s * X4 + c * Z6, time, tmp);
        const floor3 = tmp.sub(pose.position).dot(pose.up);
        const dy = floor3 + 0.092 * H - muzzle.y - base.y;
        const grazing = Math.asin(clamp(dy / span, -0.935, 0.939));
        if (reaching) neckAngle = greater(neckAngle, mix4(-1.5, grazing, smooth(0, 0.41, blend)), 0.071);
        else {
          const guide = mix4(neckAngle, grazing, 0.758 * lying.grazing);
          neckAngle = greater(guide, grazing - 0.044 - 0.86 * (1 - lying.grazing), 0.092);
        }
      }
    }
    const tilt = neckAngle - restAngle;
    const headLean = noseWork ? root.bank : (0.092 * scan + 0.032 * sin11(5 * wave + phase3)) * (1 - suckle);
    let yawHead = scan;
    const flex = noseWork ? 0.37 * root.bank - 0.52 * root.lift : 0.024 * feed * sin11(wave * 9);
    mane.subVectors(nape, neck).multiplyScalar(extension).applyAxisAngle(zAxis, tilt + flex).applyAxisAngle(yAxis2, 0.472 * scan).add(base);
    poll.subVectors(head, nape).multiplyScalar(extension).applyAxisAngle(zAxis, tilt - flex).applyAxisAngle(yAxis2, 0.747 * scan).add(mane);
    if (suckle > 0 && frame.milkPoint) {
      const suck = milk.pull;
      const height = frame.milkPoint.y + foot - rise2 - base.y;
      const length = nose.distanceTo(head);
      let pitch2 = nursingPitch(height, span, length) + 0.026 * (suck - 0.5);
      const turn2 = clamp(1.38 * atan27(frame.milkPoint.z, frame.milkPoint.x - base.x), -0.471, 0.471);
      yawHead = mix4(scan, -turn2, suckle);
      if (kneel) {
        const x2 = frame.milkPoint.x - base.x, z2 = frame.milkPoint.z - base.z;
        const y = height - H * (0.018 - 0.011 * suck);
        const along = x2 * cos11(yawHead) - z2 * sin11(yawHead);
        const ratio = (x2 * x2 + y * y + z2 * z2 + length * length - (0.896 * span) ** 2) / (2 * length * max10(1e-3, hypot3(along, y)));
        pitch2 = max10(pitch2, min6(1.16, atan27(y, along) + Math.acos(clamp(ratio, -1, 1))));
      }
      pitchHead = mix4(pitchHead, pitch2 - atan27(nose.y - head.y, nose.x - head.x), suckle);
      muzzle.subVectors(nose, head).applyAxisAngle(zAxis, pitchHead).applyAxisAngle(yAxis2, yawHead);
      target.copy(frame.milkPoint);
      target.y -= -foot + rise2 + H * (0.018 - 0.011 * suck);
      target.sub(muzzle);
      const reach2 = target.distanceTo(base);
      if (reach2 > span * 1.14) target.sub(base).setLength(span * 1.14).add(base);
      poll.lerp(target, suckle);
      target.copy(base).lerp(poll, 0.498);
      target.y -= H * (0.047 + 0.017 * suck);
      mane.lerp(target, suckle);
    }
    const cervical = suckle ? shaft : segment;
    cervical(3, neck, nape, base, mane);
    cervical(11, nape, head, mane, poll);
    delta(4, head, poll, headLean, yawHead, pitchHead);
    skin[12].copy(skin[4]);
    delta(13, nose, nose, 0, 0.018 * sin11(23 * wave), 0.124 * flex).premultiply(skin[4]);
    const cropping = pasture2 && horse;
    const chewing = suckle ? suckle * (0.16 + 0.42 * milk.pull) : ruminating ? opening : feed * (cropping ? clamp(horseBite(bitePhase, 0)) : pasture2 ? clamp(jawMotion(bitePhase, ox || bison ? 0 : wool ? 1 : 2)) : 0.5 + 0.5 * cos11(wave * (pig ? 37 : 18)));
    const grind = ruminating ? (goat ? 0.074 : wool ? 0.051 : 0.038) * cross : cropping ? 0.034 * feed * horseBite(bitePhase, 1) : 0.028 * chewing;
    target.copy(jaw2);
    if (cropping) target.x += H * 8e-3 * feed * horseBite(bitePhase, 2);
    if (ruminating) {
      target.z += H * 47e-4 * cross;
      target.x -= H * 53e-4 * jawMotion(jawCycle, 4) * (1 - swallow2);
    }
    delta(9, jaw2, target, 0.021 * cross, grind, -(ruminating ? goat ? 0.119 : wool ? 0.096 : 0.085 : 0.066) * chewing - 0.321 * gape - 6e-3).premultiply(skin[4]);
    const blink = max10(lying?.eyes ?? 0, pulse3(0, 0.162, mod(time + phase3 + 0.348, 4)), pulse3(0, 0.185, mod(time + phase3 + 1.528, 16 / 3)));
    for (let i = 0; i < 2; i++) {
      const side2 = i * 2 - 1, listen2 = pulse3(0.068, 0.552, mod(time + phase3 + i * 1.456, 4));
      delta(
        5 + i,
        ears[i],
        ears[i],
        side2 * (0.08 * sin11(10 * wave + i) + alert * 0.127 - 0.228 * air),
        side2 * (0.47 * listen2 - 0.39 * alert - 0.271 * feed) + 0.203 * cos11(wave * 7 + 3.99 * i),
        (noseWork ? i ? root.near : root.far : pasture2 ? 0.263 * listen2 + 0.67 * browse.ear * feed : listen2 * 0.414) - 0.114 * alert + 0.473 * air + 0.184 * pace * Number(drive)
      ).premultiply(skin[4]);
      delta(7 + i, eyes[i], eyes[i], 0, 0, 0, size.set(1, 1 - 0.963 * blink, 1)).premultiply(skin[4]);
    }
    const flick = pulse3(0.15, 0.691, mod(time + 0.62 * phase3, 3.2));
    if (chain) {
      target.copy(chain[0]).applyMatrix4(skin[0]);
      const fan2 = leap2 ? smooth(-0.421, -0.134, jump) * (1 - smooth(0.039, 0.342, jump)) : 0;
      const trailing = (drive ? cantering ? 0.746 : horse ? 1.061 : 0.814 : trotNow ? 0.33 : 0.111) * pace + 0.562 * air + 0.411 * hit + (horse ? 0.578 : 0.783) * fan2;
      for (let j = 0; j < chain.length; j++) {
        const id = j ? 33 + j : 10, f = j / (chain.length - 1);
        const delay = 0.189 * f;
        const swish = pulse3(0.15, 0.691, mod(time + 0.62 * phase3 - delay, 3.2));
        const counter = pulse3(0.551, 1.076, mod(time + 0.62 * phase3 - delay, 3.2));
        const roll = (0.11 + 0.283 * f) * (sin11(10 * wave - 1.837 * f) * 0.49 + pace * 0.536 * cos11(beat - 1.12 * f)) + (0.344 + 0.539 * f) * (swish - 0.622 * counter);
        const sweep2 = horse ? 0.692 + 0.347 * smooth(0, 0.646, f) : 1 - 0.277 * f;
        let trail3 = (-0.171 * swish + 0.049 * sin11(beat - 1.814 * f) * pace - trailing * sweep2 - 0.233 * alert) * (horse ? 1 : 0.709);
        if (hurdle2) {
          const follow = clamp(clearance - 0.146 * f);
          const swing = 1e-3 * readTrack(horseJump.body, follow, 4);
          const carry = smooth(0, 0.224, follow) * smooth(1, 0.847, clearance);
          const dock = min6(1.429, swing * (0.683 + 0.173 * sin11(f * PI5)));
          trail3 = mix4(trail3, -dock + 0.397 * f * f, carry);
        }
        delta(id, chain[j], target, roll, bend * (1 - f), trail3 + 0.047 * sin11(wave * 8 - 1.162 * f));
        if (j + 1 < chain.length) target.copy(chain[j + 1]).applyMatrix4(skin[id]);
      }
    } else {
      target.copy(tail).applyMatrix4(skin[0]);
      const liftTail = kneel * (1.015 + 0.758 * milk.tail);
      delta(
        10,
        tail,
        target,
        0.13 * sin11(wave * 10) + 0.469 * flick,
        kneel * 0.38 * sin11(13 * age),
        -0.139 * flick - (pig ? 0.531 : 0.26) * alert - 0.188 * air - liftTail + (lying?.dock ?? 0)
      );
    }
    if (lying) {
      lying.legs(time);
      return pose;
    }
    for (let i = 0; i < 4; i++) {
      const fore = i < 2, sign = i % 2 ? 1 : -1, id = 18 + i * 4;
      const [a, b, h, d] = parts[i], f = feet[i], contact = paws[i];
      const carpus = fore && kneel ? kneel + sign * 0.214 * sin11(PI5 * kneel) : 0;
      const gaitPhase = mod(cycle2 - timing[i], 1);
      const share = weight ? (fore ? foreShare : hindShare) * pace : 0;
      const limb2 = share ? fore ? trace.front : trace.hind : null;
      const duty = stride2 ? stride2.duty[i] : fore ? frontContact : hindContact;
      const spreadPrint = trotNow && stride2 ? trotSpace : pig && fast ? 0.047 * H : riding && young ? (foal ? 0.145 : 0.094) * H : mode === "walk" && cervid ? 0.058 * H : 0;
      const advance2 = (stride2 ? H * stride2.advance[i] : 0) + spreadPrint * (fore ? 0.578 : -0.422);
      const stroke2 = stride2?.limbs[i];
      const station = time + (0.5 * duty - gaitPhase) * period;
      const pin = pace > 0 && !leap2 ? path2?.stance?.(i, gaitPhase, duty, station) : null;
      let roll = 0, flex2 = 0, planted = true, liftFoot = 0, fold = 0, free = 0, yaw = 0, tipRoll = 0, swing = 0;
      let arc = 0, arcTime = 0;
      const jointTrack = hurdle2 ? fore ? horseJump.fore : horseJump.hind : null;
      const flightPhase = hurdle2 ? clamp(fore ? (transfer + 0.794) / 1.864 : (transfer + 0.052) / 1.674) : 0;
      let reaching = 0;
      if (leap2 && !path2 && launchAt == null && localClock >= TURN_END) {
        support(time, f, point2, contact.up);
        local(K, point2);
      } else if (pivoting) {
        const lap = time - localClock, span2 = 0.551, stepTime = TURN_START + span2 * pivot2[i];
        const q = (localClock - stepTime) / span2, index = Math.floor(q);
        const at2 = index <= 0 ? TURN_START : index >= 3 ? TURN_END : stepTime + span2 * (index - 0.275);
        support(lap + at2, f, point2, contact.up);
        if (q >= 0 && q < 3 && q - index < 0.49) {
          const to = index === 2 ? TURN_END : stepTime + span2 * (index + 0.725);
          const swing2 = (q - index) / 0.49, a2 = smooth(0, 1, swing2);
          support(lap + to, f, target, dir);
          point2.lerp(target, a2);
          contact.up.lerp(dir, a2).normalize();
          fold = sin11(swing2 * PI5) ** 1.5;
          liftFoot = H * 0.055 * fold;
          fold *= 0.28;
          roll = -0.24 * fold;
          planted = false;
        } else if (q >= 0 && q < 3) {
          const to = index === 2 ? TURN_END : stepTime + span2 * (index + 0.725);
          support(lap + to, f, point2, contact.up);
        }
        local(K, point2);
      } else if (leap2) {
        const off = hurdle2 ? (fore ? -0.726 + 0.057 * sign : -0.026 + 0.026 * sign) * airtime : fore ? mix4(-0.171 + 0.012 * sign, (-0.628 + 0.067 * sign) * airtime, jumping) : 0;
        const lag = fore ? 0.024 * (1 + sign) : (pig ? 0.529 : cervid ? 0.483 : camel ? 0.382 : 0.157) + 0.036 * sign;
        const land2 = airtime + (hurdle2 ? (fore ? 0.047 * (1 + sign) : 0.472 + 0.041 * sign) * airtime : mix4(fore ? 0 : 0.131 + 0.013 * sign, lag * airtime, jumping));
        const part = clamp((jump - off) / (land2 - off));
        const lift2 = smooth(0, fore ? 0.231 : 0.181 + 0.103 * jumping, part), place = smooth(fore ? 0.819 : 0.759, 1, part);
        const launchTime = time - jump;
        support(launchTime - leadTime, f, point2, contact.up);
        local(K, point2);
        if (part > 0 && part < 1) {
          const gather = pulse3(0.023, 1.031, part), reach3 = smooth(0.517 + 0.025 * sign, 0.949, part);
          const draw = smooth(0.256 + 0.039 * sign, 0.801, part);
          const limb3 = a.y - foot;
          fold = (fore ? 0.89 * gather : 0.51 * lift2 * (1 - draw)) * (1 - place);
          const extension2 = fore ? mix4(-0.031, 0.461, reach3) : mix4(-0.608, 0.196, draw);
          const depth = fore ? 0.867 - 0.171 * gather + 0.023 * reach3 : 0.845 - 0.133 * pulse3(0.294, 0.901, part);
          A.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
          target.set((extension2 + 0.038 * sign * gather) * limb3, -depth * limb3, sign * 0.012 * H).add(A);
          if (jumpFit) {
            const lane = fore ? 3 : 6;
            const stride3 = readTrack(jumpGuide, skip, lane) * 1e-3;
            const depth2 = readTrack(jumpGuide, skip, lane + 1) * 1e-3;
            target.x = mix4(target.x, A.x + stride3 * (chest.x - hips.x) + sign * 0.036 * H * gather, jumpFit);
            const below = pig ? 1 - (1 - depth2) * (fore ? 0.73 : 0.719) : cervid && fore ? 0.261 + 0.739 * depth2 : depth2;
            target.y = mix4(target.y, A.y - limb3 * below, jumpFit);
            if (rocky && fore) {
              reaching = part;
              const x2 = 1e-3 * track(kidReach, part, 0);
              const y = 1e-3 * track(kidReach, part, 1);
              target.x = mix4(target.x, A.x + (chest.x - hips.x) * x2 + sign * 0.026 * H * gather, rocky);
              target.y = mix4(target.y, A.y - limb3 * y, rocky);
            }
          }
          if (jointTrack) {
            const along = readTrack(jointTrack, flightPhase, 0) + sign * readTrack(jointTrack, flightPhase, 4);
            const below = readTrack(jointTrack, flightPhase, 1) + sign * readTrack(jointTrack, flightPhase, 5);
            const tuck2 = fore ? 0 : smooth(0.708, 0.414, below * 1e-3);
            target.x = mix4(target.x, A.x + (along * 1e-3 - 0.065 * tuck2) * H, hurdleFit);
            target.y = mix4(target.y, A.y - limb3 * (below * 1e-3 + 0.069 * tuck2), hurdleFit);
          }
          K.lerp(target, lift2);
          roll = fore ? -0.79 * fold + 0.161 * reach3 * (1 - place) : -0.987 * lift2 * (1 - place) * (1 - 0.743 * draw);
          planted = false;
          free = smooth(0, 0.055, min6(land2 - jump, jump - off));
          if (jointTrack) roll = mix4(roll, 1e-3 * readTrack(jointTrack, flightPhase, 3), hurdleFit) * lift2 * (1 - place);
          liftFoot = H * 0.011 * (pulse3(0, 1, lift2) + pulse3(0, 1, place));
        }
        if (part >= 0.699) {
          support(launchTime + airtime + brakeTime, f, point2, contact.up);
          local(L, point2);
          K.lerp(L, place);
        }
      } else if (pace > 0) {
        support(station, f, point2, contact.up, pin, advance2);
        const begin = pin?.heading ?? direction(station);
        const end = (riding ? fore ? 0.638 : 0.543 : cowWalk ? fore ? 0.432 : 0.399 : (fore ? 0.31 : 0.422) * (drive ? 1.46 : trotNow ? 1.19 : 1)) * pace;
        const release = smooth(duty * (riding ? fore ? 0.892 : 0.929 : drive ? horse ? fast ? 0.704 : 0.793 : 0.84 : 0.822), duty, gaitPhase);
        yaw = heading - begin;
        roll = -end * release;
        tipRoll = release > 0 ? 1 : 0;
        if (release > 0) planted = false;
        if (gaitPhase > duty) {
          const t = (gaitPhase - duty) / (1 - duty);
          const measured = cowWalk ? fore ? cattleStepF : cattleStepH : fore ? horseStepF : horseStepH;
          swing = riding || cowWalk ? readTrack(measured, t, 0) * 1e-3 : smooth(0, 1, t);
          if (stroke2) swing = mix4(swing, 1e-3 * readTrack(stroke2, t, 0), strideGain);
          if (limb2) {
            const start = readPasture(limb2, duty, PASTURE_LIMB.reach), span2 = limb2[0][PASTURE_LIMB.reach] - start;
            const x2 = readPasture(limb2, gaitPhase, PASTURE_LIMB.reach);
            const p = t * (1 - duty) + duty * clamp((x2 - start) / max10(0.14, span2));
            swing = mix4(swing, p, 0.637 * share * sin11(PI5 * t) ** 2);
          }
          const swingAngle = direction(station + period) - begin;
          yaw -= swing * Math.atan2(sin11(swingAngle), cos11(swingAngle));
          tipRoll = 1 - smooth(0.011, 0.413, t);
          support(station + period, f, target, dir, null, advance2);
          point2.lerp(target, swing);
          contact.up.lerp(dir, swing).normalize();
          flex2 = sin11(t * PI5) ** 1.493;
          fold = flex2 * (1 - 0.83 * smooth(0.28, 0.92, t));
          roll = roll * tipRoll + (fore ? -0.881 : -1.043) * fold + 0.216 * flex2 * smooth(0.49, 0.8, t);
          const cattleRunNow = fast && (ox || bison);
          const height = bouncy ? 0.041 : cattleRunNow ? fore ? 0.182 : 0.139 : fast ? fore ? 0.268 : 0.235 : cantering ? fore ? 0.214 : 0.174 : trotNow ? 0.131 : 0.076;
          const liftPhase = pig ? t - (fast ? 0.092 : trotNow ? 0.226 : 0.486) * t * (1 - t) : t;
          const clearance2 = pig ? sin11(PI5 * liftPhase) ** 1.493 : flex2;
          liftFoot = H * height * clearance2 * (pig ? 0.748 : 1) * pace + (bouncy ? ballistic : 0);
          if (riding || cowWalk) {
            tipRoll = 1 - smooth(0.012, 0.311, t);
            roll = readTrack(measured, t, 2) * 1e-3 * pace;
            const under = (fore ? 0.045 : 0.046) * max10(0, -sin11(roll));
            const flightArc = readTrack(measured, t, 1) * 1e-3 * (foal ? 1.281 : type === "friesian" ? 1.18 : type === "mule" ? 0.91 : 1);
            liftFoot = H * max10(under, flightArc) * pace * (1 - tipRoll);
          }
          if (limb2) {
            const baseline = mix4(readPasture(limb2, duty, PASTURE_LIMB.clearance), limb2[0][PASTURE_LIMB.clearance], t);
            const dy = readPasture(limb2, gaitPhase, PASTURE_LIMB.clearance) - baseline;
            const lift2 = 0.108 * Math.tanh(max10(0, dy) / 0.118);
            liftFoot += H * share * lift2 * flex2 * (1 - tipRoll) * 0.572;
          }
          if (bounding) {
            const curve = fore ? roeFore : roeHind;
            arcTime = t;
            arc = smooth(0, 0.271, t) * smooth(1, 0.739, t) * boundWeight;
            const depth = 1e-3 * track(curve, t, 1);
            const groundLift = max10(0.049, 0.15 + 0.858 * (0.472 - depth)) * H;
            liftFoot = mix4(liftFoot, groundLift, 0.706 * arc);
          } else if (run3) {
            const curve = fore ? run3.fore : run3.hind;
            arcTime = t;
            arc = smooth(0, 0.204, t) * smooth(1, 0.786, t) * guidePower;
            const floor3 = H * 0.055 * abs3(sin11(roll));
            const gain = cattleRunNow ? bison ? 0.418 : fore ? 0.543 : 0.561 : pig ? 0.716 : collected ? 0.821 : 1;
            liftFoot = mix4(liftFoot, max10(floor3, gain * 1e-3 * H * track(curve, t, 1)), 0.782 * arc);
            if (fore && run3 === ovineRun) liftFoot += H * 0.018 * pace * pulse3(0, 0.326, t);
          } else if (stroke2) {
            arcTime = t;
            arc = smooth(0, 0.176, t) * smooth(1, 0.839, t) * strideGain;
            roll = mix4(roll, readTrack(stroke2, t, 2) * 1e-3, arc);
            const clear = max10(0.051 * abs3(sin11(roll)), 1e-3 * readTrack(stroke2, t, 1));
            liftFoot = mix4(liftFoot, clear * H, arc);
          }
          if (bouncy) {
            fold *= 0.174;
            roll *= 0.341;
          }
          planted = false;
        }
        local(K, point2);
      } else {
        let rest = browsing && !path2 ? brace[i] : f;
        if (suckle) {
          const step3 = horse && i === 0 ? smooth(1.284, 1.606, age) * suckle : goat && !fore ? suckle : carpus;
          if (step3) {
            rest = tmp.copy(f);
            if (kneel) {
              rest.x -= 0.206 * H * step3;
              rest.z += sign * 0.023 * H * step3;
              roll = -1.98 * step3;
              liftFoot = H * (0.095 * step3 + 0.037 * sin11(PI5 * step3));
            } else {
              rest.x += H * step3 * (fore ? 0.115 : sign > 0 ? -0.099 : -0.129);
              liftFoot = 0.051 * H * sin11(PI5 * step3);
            }
            planted = step3 === 1 && !kneel;
          }
        }
        support(time, rest, point2, contact.up);
        local(K, point2);
      }
      K.y += liftFoot;
      if (!planted && !tipRoll) {
        ground2.point(x + c * K.x - s * K.z, z + s * K.x + c * K.z, time, anchor2);
        const low = anchor2.sub(pose.position).dot(pose.up) + H * 0.058 * abs3(sin11(roll));
        K.y = max10(K.y, low);
      }
      if (swing > 0) {
        const lateral = smooth(0, 0.134, swing) * smooth(1, 0.866, swing);
        const outward = !fore && isFawn ? 0.071 : !fore && foal ? 0.054 : fore ? 0.011 : 0.018;
        const freePhase = (gaitPhase - duty) / (1 - duty);
        const inside = fore && !horse ? H * (cervid ? 0.038 : wool ? 0.055 : pig && fast ? 0.057 : 0.031) * smooth(0, 0.134, freePhase) * smooth(0.651, 0.193, freePhase) * pace : 0;
        K.z = mix4(K.z, f.z + sign * H * outward * flex2, lateral) - sign * inside;
        if ((!horse || !riding || young) && !fore) {
          local(L, paws[i - 2].position);
          const side2 = sign * (K.z - L.z);
          const near = horse ? smooth(0.317, 0.092, abs3(K.x - L.x) / H) * smooth(0.323, 0.119, abs3(K.y - L.y) / H) : smooth(0.437, 0.109, abs3(K.x - L.x) / H) * smooth(0.35, 0.113, abs3(K.y - L.y) / H);
          const passage = horse ? smooth(0, 0.204, freePhase) * smooth(1, 0.876, freePhase) : smooth(0, 0.211, freePhase) * smooth(1, 0.882, freePhase);
          K.z += sign * clamp((horse ? 2.35 : 2.656) * shoe - side2, 0, 0.137 * H) * near * pace * passage;
        }
        if (bouncy) {
          const reach3 = H * 782e-6 * readTrack(stotProfile, step2, fore ? 3 : 4, true);
          const steer = smooth(0, 0.29, freePhase) * smooth(1, 0.719, freePhase);
          K.x = mix4(K.x, f.x + reach3, 0.871 * pace * steer);
        }
        if (arc > 0 && !stroke2) {
          if (bounding) {
            const ref = fore ? neck.x : hips.x;
            const along = 1e-3 * track(fore ? roeFore : roeHind, arcTime, 0);
            K.x = mix4(K.x, ref + (neck.x - hips.x) * along, 0.729 * arc);
          } else if (run3) {
            const projection = run3 === ovineRun || deerTrot ? chest.x - hips.x : H;
            const along = track(fore ? run3.fore : run3.hind, arcTime, 0) * 1e-3;
            if (!fore && (ox || bison)) {
              const guided = hips.x + H * (along <= 0.321 ? along : 0.321 + 0.056 * (1 - Math.exp((0.321 - along) / 0.056)));
              K.x = mix4(K.x, guided, 0.837 * arc);
            } else
              K.x = mix4(K.x, (deerTrot ? f.x : fore ? chest.x : hips.x) + projection * along, (pig && fore ? 0.536 : 0.697) * arc);
          }
        }
      }
      const n2 = relative(dir, contact.up);
      const slopeX = atan27(n2.z, n2.y), slopeZ = -atan27(n2.x, n2.y);
      if (tipRoll) {
        support(station, toes[i], target, null, pin, advance2);
        local(L, target);
        delta(id + 3, toes[i], L, slopeX, yaw, slopeZ + roll);
        u.copy(f).applyMatrix4(skin[id + 3]);
        support(station, f, target, null, pin, advance2);
        local(L, target);
        K.addScaledVector(u.sub(L), tipRoll);
      }
      delta(id + 3, f, K, slopeX, yaw, slopeZ + roll);
      D.copy(d).applyMatrix4(skin[id + 3]);
      if (m.coronet && pace > 0) {
        const rest = atan27(f.x - d.x, d.y - f.y);
        let angle2;
        if (riding) {
          const observed = readTrack(fore ? horseFore : horseHind, gaitPhase, 5, true) * 1e-3;
          angle2 = clamp(((observed - rest) * pace - roll) * 1.448, -0.887, 0.937);
        } else {
          if (leap2) angle2 = 0;
          else {
            const u2 = clamp(gaitPhase / duty);
            const load2 = sin11(PI5 * u2) ** 1.813;
            angle2 = pace * (0.273 * load2 - 0.117 * smooth(0.53, 1, u2) * (u2 < 1 ? 1 : tipRoll) + 0.389 * fold);
          }
        }
        tmp.copy(f).lerp(d, m.coronet / (d.y - f.y));
        D.copy(d).sub(tmp).applyAxisAngle(zAxis, angle2).add(tmp).applyMatrix4(skin[id + 3]);
      }
      A.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      const reach2 = a.distanceTo(b) + b.distanceTo(h), lower = h.distanceTo(d);
      const stiff = bouncy ? smooth(0.27, 0.463, step2) * smooth(1, 0.773, step2) * pace : 0;
      if (stiff && swing > 0) {
        const span2 = (reach2 + lower) * (fore ? 0.996 : 0.957);
        const height = sqrt7(max10(0, span2 * span2 - (A.x - D.x) ** 2 - (A.z - D.z) ** 2));
        ground2.point(x + c * K.x - s * K.z, z + s * K.x + c * K.z, time, anchor2);
        const space = K.y - anchor2.sub(pose.position).dot(pose.up) - H * 0.062 * abs3(sin11(roll));
        const drop = max10(0, min6(space, height + D.y - A.y)) * stiff;
        K.y -= drop;
        D.y -= drop;
        delta(id + 3, f, K, slopeX, yaw, slopeZ + roll);
      }
      const load = clamp((D.x - d.x) / H, -0.42, 0.42);
      const reachPhase = mod(cycle2 - timing[i], 1) * TAU;
      if (riding) {
        const curve = fore ? horseFore : horseHind;
        const reachX = readTrack(curve, gaitPhase, 0, true) * 1e-3;
        const reachY = readTrack(curve, gaitPhase, 1, true) * 1e-3;
        const share2 = pace * (foal ? 0.819 : 0.947);
        A.x = mix4(A.x, a.x + reachX * H, share2);
        A.y = mix4(A.y, a.y + reachY * H - rise2, share2);
        A.z += sign * H * (fore ? 0.014 : 9e-3) * fold;
      } else {
        const slide = fore ? horse ? hurdle2 ? 0.158 : 0.244 : 0.216 : 0.076;
        A.x += H * load * slide;
        A.y += H * pace * (fore ? 0.018 : 9e-3) * sin11(reachPhase - 2.27);
        A.z += sign * H * (fore ? 0.01 : 8e-3) * fold;
      }
      if (limb2) {
        const tilt2 = readPasture(limb2, gaitPhase, PASTURE_LIMB.upperAngle) - readPasture(limb2, duty * 0.5, PASTURE_LIMB.upperAngle);
        A.x += H * share * (fore ? 0.041 : 0.022) * Math.tanh(tilt2 * 1.72);
      }
      if (free > 0) {
        const span2 = reach2 + lower - H * 9e-3, distance = D.distanceTo(A);
        const margin = hurdle2 ? 0.051 * H : pig ? 0.039 * H : cervid || camel ? 0.05 * H : 0, extra = distance - span2 + margin;
        if (extra > 0) {
          const excess = margin ? extra - margin * (1 - Math.exp(-extra / margin)) : extra;
          target.subVectors(A, D).multiplyScalar(free * excess / distance);
          D.add(target);
          K.add(target);
          delta(id + 3, f, K, slopeX, 0, slopeZ + roll);
        }
      }
      let angle = atan27(h.x - d.x, h.y - d.y) + (fore ? 1.09 : -0.83) * fold - (fore ? 1.748 : 0.991) * load;
      if (carpus) angle = mix4(angle, 1.938, carpus);
      if (!fore && thrust) angle += 0.331 * jumping * thrust * (1 - free);
      if (free && jointTrack) {
        const measured = 1e-3 * readTrack(jointTrack, flightPhase, 2);
        angle = mix4(angle, measured, 0.914 * free * hurdleFit);
      }
      if (free && jumpFit) {
        const measured = 1e-3 * readTrack(jumpGuide, skip, fore ? 5 : 8);
        angle = mix4(angle, measured, 0.791 * free * jumpFit);
        if (reaching) angle = mix4(angle, 1e-3 * track(kidReach, reaching, 2), free * rocky);
      }
      if (riding) angle = mix4(angle, readTrack(fore ? horseFore : horseHind, gaitPhase, 4, true) * 1e-3, pace);
      if (cowWalk) {
        const arc2 = readTrack(cattleCannon, gaitPhase, fore ? 0 : 1, true) * 1e-3;
        const reach3 = fore ? 0.139 * pulse3(0.602, 0.856, gaitPhase) : 0.044 * pulse3(0.498, 0.795, gaitPhase);
        angle = mix4(angle, (fore ? -8e-3 : -0.086) + arc2 + reach3, pace);
      }
      if (limb2) {
        const mid2 = readPasture(limb2, 0.5 * duty, PASTURE_LIMB.lowerAngle);
        const drift = mid2 - readPasture(limb2, gaitPhase, PASTURE_LIMB.lowerAngle);
        const targetAngle = atan27(h.x - d.x, h.y - d.y) + 0.647 * Math.tanh(drift / 0.712);
        angle = mix4(angle, targetAngle, share * (fore ? 0.72 : 0.607));
      }
      if (arc > 0) angle = run3 ? mix4(angle, 1e-3 * track(fore ? run3.fore : run3.hind, arcTime, 2), 0.738 * arc) : bounding ? mix4(angle, 1e-3 * track(fore ? roeFore : roeHind, arcTime, 2), 0.772 * arc) : mix4(angle, 1e-3 * readTrack(stroke2, arcTime, 3), arc);
      if (stiff) angle = mix4(angle, atan27(A.x - D.x, A.y - D.y), stiff * (fore ? 0.791 : 0.439));
      C.set(sin11(angle) * lower, cos11(angle) * lower, h.z - d.z).add(D);
      if (riding) {
        const curve = fore ? horseFore : horseHind;
        target.copy(b);
        target.x += H * 1e-3 * readTrack(curve, gaitPhase, 2, true);
        target.y += H * 1e-3 * readTrack(curve, gaitPhase, 3, true) - rise2;
        target.sub(A).setLength(a.distanceTo(b)).add(A);
        elbow(b, h, d, target, D, tmp, !fore, sign, 0, false, true);
        const ready = smooth(1.039, 0.924, D.distanceTo(target) / (lower + h.distanceTo(b)));
        const mixIn = pace * ready * (fore ? 0.217 : 0.532);
        C.lerp(tmp, mixIn).sub(D).setLength(lower).add(D);
      }
      extend(A, C, D, reach2, lower);
      elbow(a, b, h, A, C, B, fore, sign, 0.19, false, true);
      if (!fore && !racingHorse && !riding && !cowWalk && (jumpFit || hurdleFit || drive || trotNow || mode === "walk")) {
        const thigh = a.distanceTo(b), swingMax = horse ? 0.876 : pig ? 0.912 : 0.9;
        const reachAngle = atan27(B.x - A.x, A.y - B.y);
        const angle2 = clamp(reachAngle, hurdle2 ? 0.098 - 0.563 * free : 0.098, swingMax);
        const limit = smooth(0, 0.27, abs3(angle2 - reachAngle));
        if (limit > 0) {
          const z2 = B.z - A.z, flat = sqrt7(max10(0, thigh * thigh - z2 * z2));
          target.set(flat * sin11(angle2), -flat * cos11(angle2), z2).add(A);
          elbow(b, h, d, target, D, tmp, true, sign, 0, false, true);
          const prepared = 1 - smooth(0.796, 0.987, D.distanceTo(target) / (lower + h.distanceTo(b)));
          if (tmp.y > D.y && prepared > 0) {
            C.lerp(tmp, prepared * limit * smooth(0, 0.116 * H, tmp.y - D.y)).sub(D).setLength(lower).add(D);
            elbow(a, b, h, A, C, B, fore, sign, 0.19, false, true);
          }
        }
      }
      u.copy(a).applyMatrix4(skin[fore ? 2 : 0]);
      u.lerp(A, fore ? 0.846 : 0.661);
      u.y += H * (fore ? 0.017 : 0.01) * fold;
      delta(
        14 + i,
        a,
        u,
        fore ? diagonal2 ? -0.337 * rock : -rock : rock,
        fore ? -bend : bend,
        pitch * 0.826 + (fore ? 0.55 : 0.264) * load + (fore ? chestTilt : 0.56 * tuck + tuckUnder)
      );
      segment(id, a, b, A, B);
      segment(id + 1, b, h, B, C);
      segment(id + 2, h, d, C, D);
      contact.planted = planted;
      contact.toeDown = planted || tipRoll > 0 && gaitPhase <= duty;
      target.copy(toes[i]).applyMatrix4(skin[id + 3]);
      offset(contact.toe, pose, target.x, target.y, target.z);
      offset(contact.position, pose, K.x, K.y, K.z);
    }
    if (mode === "roll" || mode === "wallow") bathe(mode === "wallow", frame.actionTime, frame.actionRemaining);
    return pose;
  };
}

// ../../maxliebscher/animajs/src/reptiles.js
import { Matrix4 as Matrix424, Quaternion as Quaternion9, Vector2 as Vector214, Vector3 as Vector330 } from "three";
var { sin: sin12, cos: cos12, hypot: hypot4, sqrt: sqrt8, max: max11, min: min7, atan2: atan28, abs: abs4, floor: floor2 } = Math;
var lizardStride = 0.72;
var lizardDuty = (v7) => 0.8913 * clamp(v7, 2, 12.75) ** -0.25;
var peel = { fore: 1.02, hind: 0.79 };
var girdleLead = 0.48;
var style2 = {
  // The second entry is in SVL for lizards, in metres for the limbless.
  "sand-lizard": [0.104, lizardStride, 0.25, 3.21],
  "wall-lizard": [0.14, lizardStride, 0.29, 2.88],
  "slow-worm": [0.043, 0.044, 0.52, 3.71],
  "grass-snake": [0.266, 0.071, 0.962, 4.59],
  "smooth-snake": [0.139, 0.066, 0.829, 3.86],
  // Calibrated against the segmented 13-frame midline series from
  // the adder clip in docs/MOTION.md. Mean and peak offsets are .026 and .095 body lengths.
  adder: [0.128, 0.054, 0.39, 4.04]
};
var v6 = (a) => new Vector330(...a);
var angular = (a) => atan28(sin12(a), cos12(a));
var working = (t, active) => {
  const cycle2 = active + 1.482, ramp2 = 0.311;
  const lap = floor2(t / cycle2), u = mod(t, cycle2);
  const leading = max11(0, ramp2 - u);
  const trailing = max11(0, u - active + ramp2);
  return lap * (active - ramp2) + (u >= active ? active - ramp2 : u - 0.5 * ramp2 + (leading * leading - trailing * trailing) / (2 * ramp2));
};
var wallHeadTrack = [
  [0, -0.27],
  [0.65, 0.18],
  [1, 0.38],
  [2, 0.34],
  [2.75, 0.05],
  [3.3, -0.28],
  [4, -0.32],
  [4.65, 0.13],
  [5.1, 0.38],
  [6, 0.34],
  [6.75, 0.05],
  [7.3, -0.25],
  [8, -0.27]
];
var slowHeadTrack = [[0, 0], [7, 0], [9, 0.15], [10, 0.47], [12, 0.78], [14, 0.76], [16, 0.42], [18, 0.04], [22, 0], [24, 0]];
function sampleTrack(points, time, period) {
  const u = mod(time, period);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (u <= b[0]) return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], u);
  }
  return points.at(-1)[1];
}
function makeReptile({ model, ground: ground2, path: path2, phase: phase3 = 0 } = {}) {
  const anchors = model?.anchors, tuning = style2[model?.key];
  if (!tuning || !Number.isFinite(phase3) || !ground2?.sample || !ground2.point || path2 != null && typeof path2 !== "function")
    throw new TypeError("Expected a reptile, finite phase, terrain and an optional path");
  const [speed, length, curve, active] = tuning;
  const { spineCount: n2, skin: count, skinPoints, limbs, headBone, jawBone, tongueBone, lidBones } = anchors;
  if (!(n2 >= 32 && count === skinPoints.length && n2 + 4 + 3 * limbs.length === count))
    throw new TypeError("Incomplete reptile skeleton");
  const rest = skinPoints.map(v6), skin = Array.from({ length: count }, () => new Matrix424());
  const { delta, segment } = solver(skin), span = model.span, foot = model.foot;
  const lizard = limbs.length > 0, slow = model.key === "slow-worm";
  const svl = anchors.snout[0] - anchors.tailBase[0], step2 = lizard ? length * svl : length;
  const legs = limbs.map((l) => {
    const tip = l.toes.reduce((a, b) => b[0] > a[0] ? b : a), [x2, y] = l.rest[2];
    return {
      ...l,
      rest: l.rest.map(v6),
      lead: l.front ? 0.284 : 0.332,
      peel: l.front ? peel.fore : peel.hind,
      toe: tip[0] - x2,
      rise: y - tip[1]
    };
  });
  const pose = Object.assign(makeFrame(), {
    phase: phase3,
    seconds: 0,
    flight: 0,
    bank: 0,
    pitch: 0,
    stride: 0,
    skin,
    uv: new Vector214(),
    state: "resting",
    action: "Resting"
  });
  const front2 = anchors.headX, neck = anchors.head[0];
  const pivots = rest.slice(0, n2).map((p) => p.clone());
  const turns = new Float64Array(n2 - 1);
  const [hipX, shoulderX] = lizard ? [false, true].map((f) => limbs.find((l) => l.front === f).rest[0][0]) : [0, 0];
  const center = rest.slice(0, n2).findIndex((p) => p.x >= hipX);
  const base = makeFrame(), sole = makeFrame(), uv = new Vector214(), before = uv.clone(), after = uv.clone();
  const spot = uv.clone();
  const at2 = new Vector330(), direction = at2.clone(), local = at2.clone(), world = at2.clone(), tmp = at2.clone(), scale = at2.clone();
  const axis = at2.clone(), normal = at2.clone(), pole = at2.clone(), A = at2.clone(), B = at2.clone(), C = at2.clone();
  const parent = new Matrix424(), m = new Matrix424(), groundQ = new Quaternion9();
  const travel3 = (t) => working(t + phase3 * 0.192 + 0.221, active) * speed;
  const radius = lizard ? 0.156 : min7(0.315, span * 0.597);
  function circuit2(s, out) {
    const a = phase3 + s / radius;
    return out.set(radius * sin12(a), radius * ((lizard ? 1 : 0.246) - cos12(a)));
  }
  function route3(t, out) {
    if (!path2) return circuit2(travel3(t), out);
    const result = path2(t, out);
    if (result && result !== out) {
      if (Array.isArray(result)) out.fromArray(result);
      else out.copy(result);
    }
    if (!Number.isFinite(out.x + out.y)) throw new RangeError("Reptile path must return finite metre coordinates");
    return out;
  }
  function heading(t, fallback) {
    route3(t - 5e-3, before);
    route3(t + 5e-3, after);
    if (after.distanceToSquared(before) < 1e-14) return fallback;
    return atan28(after.y - before.y, after.x - before.x);
  }
  function toPose(p, out) {
    tmp.subVectors(p, pose.position);
    return out.set(tmp.dot(pose.forward), tmp.dot(pose.up), tmp.dot(pose.across));
  }
  let x, z, dx, dz, time, course;
  function onGround(u, w, y, out) {
    ground2.point(x + u * dx - w * dz, z + u * dz + w * dx, time, world);
    toPose(world, out);
    out.y += y - foot;
  }
  let pace;
  function locate(distance, out) {
    const want = abs4(distance), way = distance < 0 ? -1 : 1, limit = 6;
    let lo = 0, hi = limit, near = 0, far = 0, t = min7(limit, want / max11(pace, 1e-6)), left = want;
    for (let i = 0; i < 12 && want > 0; i++) {
      route3(time + way * t, out);
      const u = out.x - x, w = out.y - z, chord = hypot4(u, w);
      const bend = chord > 1e-9 ? (u * dz - w * dx) / chord : 0, d = chord * (1 + bend * bend / 6);
      left = want - d;
      if (abs4(left) < 1e-7 || left > 0 && t === limit) break;
      if (left > 0) {
        lo = t;
        near = d;
      } else {
        hi = t;
        far = d;
      }
      const k = far ? clamp((want - near) / (far - near), 0.06, 0.94) : 0;
      t = far ? lo + (hi - lo) * k : min7(limit, t * min7(4, want / max11(d, 1e-9)));
    }
    if (!want) out.set(x, z);
    const a = heading(time + way * t, course);
    out.x += way * left * cos12(a);
    out.y += way * left * sin12(a);
    return a;
  }
  function support(progress2, distance, w, out) {
    let a;
    if (path2) a = locate(distance - progress2, spot);
    else {
      a = phase3 + distance / radius;
      circuit2(distance, spot);
    }
    ground2.sample(spot.x - sin12(a) * w, spot.y + cos12(a) * w, time, sole);
    out.copy(sole.position);
    return a;
  }
  function lizardYaw(x2, wave, weight) {
    const u = (front2 - x2) / span, tail = smooth(0.4, 0.99, u);
    return (0.13 + 0.87 * weight) * curve * (1 + 1.89 * tail) * sin12(wave - TAU * u * 1.61) + tail * 0.335 * sin12(0.838 * wave - 5.31 * u + phase3);
  }
  return (input) => {
    time = input?.seconds;
    if (!Number.isFinite(time)) throw new TypeError("Expected finite elapsed seconds");
    route3(time, uv);
    pose.uv.copy(uv);
    x = uv.x;
    z = uv.y;
    course = path2 ? heading(time, input.heading ?? phase3) : phase3 + travel3(time) / radius;
    pace = path2 ? after.distanceTo(before) * 100 : 100 * (travel3(time + 5e-3) - travel3(time - 5e-3));
    const weight = smooth(2e-4, 0.028, pace);
    const moving2 = pace > 7e-4;
    const progress2 = path2 ? input.pathDistance ?? time * speed : travel3(time);
    const cycle2 = progress2 / step2;
    const breath = 0.5 + 0.5 * sin12(TAU * time * (lizard ? 0.17 : slow ? 0.12 : 0.105) + phase3);
    const breathing = 2 * breath - 1;
    const phaseTurn = phase3 / TAU * (lizard ? 8 : 24);
    const scan = lizard ? sampleTrack(wallHeadTrack, time + phaseTurn, 8) * (model.key === "sand-lizard" ? 0.72 : 1) : sin12(TAU * time / 14 + phase3) * 0.078 + 0.035 * sin12(TAU * time / 7.8 + phase3 * 0.57);
    const alert = clamp(input.alarm ?? 0);
    const watch2 = 1 - weight;
    const look = scan * (0.273 + 0.87 * watch2) * (1 - 0.9 * alert);
    const headLift = slow ? 0.235 * sampleTrack(slowHeadTrack, time + phaseTurn, 24) : 0;
    const lift = smooth(0.036, 0.395, watch2) * (0.051 + 0.068 * breath) + headLift + 0.11 * alert;
    const nudge = clamp(input.bite ?? 0);
    const nod = lift + 0.018 * breathing - 0.243 * nudge;
    pose.seconds = time;
    pose.breath = breath;
    pose.headLook = look;
    pose.stride = weight;
    pose.state = moving2 ? lizard ? "walking" : "slithering" : "resting";
    pose.action = moving2 ? lizard ? "Scuttling" : "Slithering" : "Pausing";
    dx = cos12(course);
    dz = sin12(course);
    ground2.sample(x, z, time, base);
    direction.copy(base.forward).multiplyScalar(dx).addScaledVector(base.across, dz);
    orient(pose, base.up, direction);
    pose.position.copy(base.position).addScaledVector(pose.up, -foot);
    parent.makeBasis(pose.forward, pose.up, pose.across).setPosition(pose.position).invert();
    const wave = lizard ? TAU * (cycle2 + girdleLead) : phase3 + TAU * (progress2 / (span * (slow ? 0.716 : 0.517)));
    const neckRow = rest.findIndex((p) => p.x >= neck);
    let sway = 0;
    if (lizard) {
      let rows4 = 0;
      for (let i = 0; i < n2 - 1; i++) {
        const x2 = 0.5 * (rest[i].x + rest[i + 1].x);
        if (x2 > hipX && x2 < shoulderX) {
          sway += lizardYaw(x2, wave, weight);
          rows4++;
        }
      }
      sway /= rows4;
    }
    for (let i = 0; i < n2 - 1; i++) {
      const along = 0.5 * (rest[i].x + rest[i + 1].x);
      const u = (front2 - along) / span;
      const window = 1 - smooth(neck - span * 0.121, neck, along);
      let yaw;
      if (lizard) {
        yaw = lizardYaw(along, wave, weight) - sway;
      } else {
        const flip = slow ? 1.39 : 1.829;
        const phaseLag = TAU * u * flip;
        const ripple = sin12(wave - phaseLag + 0.246 * sin12(0.716 * wave - 3.1 * u));
        yaw = curve * (0.68 + 0.304 * weight) * ripple * (0.496 + 0.504 * smooth(0.06, 0.27, u));
        yaw += 0.18 * sin12(0.34 * wave - u * 4.43);
      }
      const offset2 = path2 && moving2 ? clamp(along / pace, -2.14, 2.14) : 0;
      const tangent = path2 && moving2 ? clamp(angular(heading(time + offset2, course) - course), -0.638, 0.638) : lizard && !path2 ? clamp(along / radius, -0.638, 0.638) : 0;
      turns[i] = window * (yaw + tangent) + (1 - window) * look;
    }
    pivots[center].set(rest[center].x, 0, 0);
    for (const dir of [-1, 1]) {
      for (let j = center + dir; j >= 0 && j < n2; j += dir) {
        const prev = j - dir, t = turns[min7(prev, j)], length2 = rest[j].x - rest[prev].x;
        pivots[j].set(pivots[prev].x + length2 * cos12(t), 0, pivots[prev].z + length2 * sin12(t));
      }
    }
    for (let i = 0; i < n2; i++) {
      const r = rest[i], p = pivots[i];
      const middle = lizard ? smooth(-0.041, 0.014, r.x) : 0.34;
      const rise2 = middle * (lizard ? 107e-5 : 53e-5) * breathing + smooth(neck - span * 0.117, neck, r.x) * lift * (lizard ? 0.017 : 0.023);
      onGround(p.x, p.z, r.y + rise2, p);
    }
    const anchor2 = max11(1, neckRow - 1);
    for (let i = 0; i < n2; i++) {
      const r = rest[i], p = pivots[i];
      if (i >= anchor2) {
        if (i === anchor2) delta(anchor2, r, p, 0, -look, nod);
        else skin[i].copy(skin[anchor2]);
        continue;
      }
      const a = pivots[max11(0, i - 1)], b = pivots[i + 1], a0 = rest[max11(0, i - 1)], b0 = rest[i + 1];
      const tilt = atan28(b.y - a.y, hypot4(b.x - a.x, b.z - a.z)) - atan28(b0.y - a0.y, b0.x - a0.x);
      const turn = atan28(b.z - a.z, b.x - a.x);
      delta(i, r, p, 0, -turn, tilt, scale.set(1, 1 + 8e-3 * breathing, 1 + 0.014 * breathing));
    }
    const skull = skin[headBone];
    const jaw2 = rest[jawBone];
    delta(jawBone, jaw2, jaw2, 0, 0, -0.013 * breath - 0.094 * nudge).premultiply(skull);
    const flickAt = mod(time + phase3 * 0.389, lizard ? 4.439 : 2.983);
    const flick = smooth(0.19, 0.254, flickAt) * (1 - smooth(0.393, 0.513, flickAt));
    const fork = rest[tongueBone];
    delta(
      tongueBone,
      fork,
      fork,
      0,
      0.099 * flick * sin12(37 * time),
      flick * (-0.071 + 0.176 * sin12(53 * time)),
      scale.set(0.01 + 0.99 * flick, 0.48 + 0.52 * flick, 0.117 + 0.883 * flick)
    ).premultiply(skull);
    const turnAt = mod(time + 0.561 * phase3, 4.813);
    const blink = lizard || slow ? smooth(0.674, 0.727, turnAt) * (1 - smooth(0.743, 0.806, turnAt)) : 0;
    for (const id of lidBones) {
      const p = rest[id];
      delta(id, p, p, 0, 0, 0, scale.set(1, 1 - 0.93 * blink, 1)).premultiply(skull);
    }
    const duty = lizardDuty(pace / svl), still2 = path2 && !moving2 && input.pathDistance == null;
    for (const l of legs) {
      const [a, b, c] = l.rest, [upper, lower, pad] = l.bones;
      const slot = clamp((a.x - rest[0].x) / span, 0, 1) * (n2 - 1), lo = min7(n2 - 2, floor2(slot));
      A.copy(a).applyMatrix4(skin[lo]).lerp(at2.copy(a).applyMatrix4(skin[lo + 1]), slot - lo);
      const beat = mod(cycle2 + l.phase, 1), swing = smooth(duty, 1, beat);
      let roll = 0, yaw;
      if (still2) yaw = support(progress2, progress2 + c.x, c.z, world);
      else {
        const distance = progress2 + c.x + (l.lead - beat) * step2;
        yaw = support(progress2, distance, c.z, world);
        roll = beat > duty ? 1 - smooth(0, 0.73, swing) : smooth(0.54 * duty, duty, beat);
        if (beat > duty) {
          normal.copy(sole.up);
          const next = support(progress2, distance + step2, c.z, at2);
          sole.up.lerpVectors(normal, sole.up, swing).normalize();
          world.lerp(at2, swing);
          yaw += angular(next - yaw) * swing;
          const clear = weight * sin12(Math.PI * swing);
          world.addScaledVector(sole.up, step2 * (0.2 - 0.17 * duty) * clear);
          world.addScaledVector(pose.across, l.side * step2 * 0.107 * clear);
        }
      }
      direction.copy(sole.forward).multiplyScalar(cos12(yaw)).addScaledVector(sole.across, sin12(yaw));
      const tilt = l.peel * roll;
      orient(sole, sole.up, direction);
      world.addScaledVector(sole.forward, l.toe * (1 - cos12(tilt)) + l.rise * sin12(tilt)).addScaledVector(sole.up, l.toe * sin12(tilt) + l.rise * cos12(tilt) + c.y - foot - l.rise);
      orient(sole, sole.up, sole.forward, 0, -tilt);
      toPose(world, C);
      const ab = a.distanceTo(b), bc = b.distanceTo(c);
      axis.subVectors(C, A);
      const length2 = max11(1e-6, axis.length());
      axis.divideScalar(length2);
      const d = clamp(length2, abs4(ab - bc) + 1e-4, ab + bc - 1e-4);
      const reach2 = (ab * ab - bc * bc + d * d) / (2 * d);
      pole.set(l.front ? -1 : 1, 0.233, l.side * 0.53).projectOnPlane(axis).normalize();
      B.copy(A).addScaledVector(axis, reach2 * length2 / d).addScaledVector(pole, sqrt8(max11(0, ab * ab - reach2 * reach2)));
      segment(upper, a, b, A, B);
      segment(lower, b, c, B, C);
      m.makeBasis(sole.forward, sole.up, sole.across).premultiply(parent);
      groundQ.setFromRotationMatrix(m);
      local.copy(C).sub(at2.copy(c).applyQuaternion(groundQ));
      skin[pad].makeRotationFromQuaternion(groundQ).setPosition(local);
    }
    return pose;
  };
}

// ../../maxliebscher/animajs/src/frogs.js
import { Matrix4 as Matrix425, Quaternion as Quaternion10, Vector2 as Vector215, Vector3 as Vector331 } from "three";
var Z4 = new Vector331(0, 0, 1);
var Y3 = new Vector331(0, 1, 0);
var route2 = 0.17;
var profiles = {
  "common-frog": { period: 5.4, hop: 0.102, height: 0.035, duration: 0.52, settle: 0.13 },
  "tree-frog": { period: 4.8, hop: 0.083, height: 0.034, duration: 0.42, settle: 0.11 },
  "marsh-frog": { period: 6.1, hop: 0.142, height: 0.046, duration: 0.59, settle: 0.17 }
};
var hop2 = [
  [530, 320, -760, 830, -50, 420],
  [482, 368, -928, 550, 30, 380],
  [478, 500, -902, 210, 110, 348],
  [435, 638, -842, 75, 392, 363],
  [398, 865, -747, -150, 630, 385],
  [330, 850, -660, -270, 840, 430],
  [257, 903, -627, -530, 830, 367],
  [190, 843, -560, -630, 783, 407],
  [130, 570, -430, -670, 770, 400],
  [70, 497, -273, -247, 663, 510],
  [-50, 363, -93, -7, 697, 537],
  [-100, 280, 210, 290, 830, 610],
  [-217, 230, 267, 447, 633, 440],
  [-210, 223, 133, 647, 573, 347],
  [-110, 270, -320, 830, 110, 280]
];
function limb(pivots, transforms, first, second, last) {
  const root = pivots[first], hinge = pivots[second], end = pivots[last];
  const u = hinge.clone().sub(root), v7 = end.clone().sub(hinge);
  const l = u.length(), r = v7.length();
  u.normalize();
  v7.normalize();
  const ray = new Vector331(), pole = ray.clone(), joint = ray.clone(), to = ray.clone();
  const q = new Quaternion10();
  return (goal, fold) => {
    ray.subVectors(goal, root);
    const dLen = Math.max(ray.length(), Math.abs(l - r) + 1e-6);
    const cap = (l + r) * 0.996, zone = 0.108 * cap;
    const length = dLen > cap - zone ? cap - zone * Math.exp((cap - zone - dLen) / zone) : dLen;
    ray.normalize();
    goal.copy(root).addScaledVector(ray, length);
    pole.copy(u);
    pole.y += fold;
    pole.projectOnPlane(ray).normalize();
    const mid = (l * l - r * r + length * length) / (2 * length);
    joint.copy(root).addScaledVector(ray, mid).addScaledVector(pole, Math.sqrt(Math.max(0, l * l - mid * mid)));
    q.setFromUnitVectors(u, to.subVectors(joint, root).normalize());
    transforms[first].makeRotationFromQuaternion(q).setPosition(root);
    q.setFromUnitVectors(v7, to.subVectors(goal, joint).normalize());
    transforms[second].makeRotationFromQuaternion(q).setPosition(joint);
  };
}
function legsFor(name, side2, pivots, transforms, size) {
  const hind = "hind-" + name, ankle = "hindfoot-" + name;
  const fore = "fore-" + name, palm = "palm-" + name;
  const rear2 = limb(pivots, transforms, hind, "shank-" + name, ankle);
  const arm = pivots[palm] && limb(pivots, transforms, fore, "radius-" + name, palm);
  const hip = pivots[hind], shoulder = pivots[fore], end = new Vector331(), rotation = new Matrix425();
  const wrist = arm && pivots[palm].clone().sub(shoulder);
  const pin = end.clone(), toeOffset = new Vector331(0.03687, -325e-5, side2 * 693e-5).multiplyScalar(size);
  const contact = toeOffset.clone().add(pivots[ankle]);
  return (guide, backGround, frontGround) => {
    const { stretch: stretch2, slope: slope3, toe, swing, reach: reach2, pitch, weight, drop, release, catching } = guide;
    const c = Math.cos(pitch), s = Math.sin(pitch);
    end.copy(pivots[ankle]);
    const distance = size * (0.0136 + 0.045 * stretch2);
    end.x += (hip.x - distance * Math.cos(slope3) - end.x) * weight;
    end.y += (hip.y - distance * (1 - 0.241 * release) * Math.sin(slope3) - end.y) * weight + backGround;
    end.z -= side2 * size * 0.0104 * stretch2;
    if (release < 1) {
      const turn = guide.depart;
      const x = guide.flat ? contact.x - guide.depart : contact.x * Math.cos(turn) - (route2 - contact.z) * Math.sin(turn);
      const z = guide.flat ? contact.z : contact.z + (route2 - contact.z) * (1 - Math.cos(turn)) - contact.x * Math.sin(turn);
      pin.set(x, contact.y + backGround - guide.rise, z).sub(toeOffset).applyAxisAngle(Z4, -pitch);
      end.lerp(pin, 1 - release);
    }
    end.y = Math.max(end.y, (backGround - drop + 387e-5 * size - s * end.x) / c);
    rear2(end, 0.49 * stretch2);
    const room = drop + s * end.x + c * end.y - backGround;
    const swingClearance = 1 - 0.64 * smooth(0.274, 0.551, guide.phase) * smooth(0.795, 0.587, guide.phase);
    const flex = Math.min(0.531 * toe, 0.956, Math.asin(clamp((room / size - 386e-5) / 0.04, 0, 0.891))) * swingClearance;
    const yaw = release * toe * (1.076 - 0.413 * smooth(0.513, 0.877, guide.phase));
    transforms[ankle].makeRotationZ(-pitch).multiply(rotation.makeRotationY(-side2 * yaw)).multiply(rotation.makeRotationZ(-flex)).setPosition(end);
    if (!arm) {
      transforms[fore].makeRotationZ(0.51 * swing).setPosition(end.copy(shoulder).addScaledVector(Y3, frontGround));
      return;
    }
    end.copy(wrist).applyAxisAngle(Z4, swing);
    end.x *= reach2;
    end.y *= reach2;
    end.add(shoulder);
    if (catching > 0) {
      const turn = guide.arrive;
      const x = guide.flat ? pivots[palm].x + guide.arrive : pivots[palm].x * Math.cos(turn) + (route2 - pivots[palm].z) * Math.sin(turn);
      const z = guide.flat ? pivots[palm].z : pivots[palm].z + (route2 - pivots[palm].z) * (1 - Math.cos(turn)) + pivots[palm].x * Math.sin(turn);
      pin.set(x, pivots[palm].y + frontGround - guide.rise, z).applyAxisAngle(Z4, -pitch);
      end.lerp(pin, catching);
    }
    const floor3 = (frontGround - drop + 179e-5 * size - s * end.x) / c;
    end.y = Math.max(floor3, end.y + frontGround * (1 - catching));
    arm(end, 0);
    const clearance = drop + s * end.x + c * end.y - frontGround;
    const point2 = Math.min(0.59 * weight, Math.max(0, (clearance / size - 179e-5) / 0.015));
    transforms[palm].makeRotationZ(-pitch - point2).setPosition(end);
  };
}
function makeFrog({ model, ground: ground2, phase: phase3 = 0 } = {}) {
  const spec = profiles[model?.key];
  if (!spec || !Number.isFinite(phase3) || !Number.isFinite(model.foot) || typeof ground2?.sample !== "function")
    throw new TypeError("Expected a frog, a sampled ground surface and a finite phase");
  const pivots = {}, transforms = {};
  for (const p of model.parts) {
    if (!p.pivot?.isVector3) throw new TypeError("Invalid frog pivot");
    pivots[p.part] = p.pivot;
    transforms[p.part] = new Matrix425().setPosition(p.pivot);
  }
  const size = model.span / 0.084;
  const pose = { ...makeFrame(), seconds: 0, phase: phase3, flight: 0, rise: 0, pitch: 0, bank: 0, transforms, uv: new Vector215() };
  const base = makeFrame(), sample2 = makeFrame(), heading = new Vector331(), temp = new Vector331();
  const guide = {
    pitch: 0,
    weight: 0,
    slope: 0,
    stretch: 0,
    toe: 0,
    swing: 0,
    reach: 0,
    drop: 0,
    phase: 0,
    flat: false,
    depart: 0,
    arrive: 0,
    rise: 0,
    release: 0,
    catching: 0
  };
  const legs = [-1, 1].map((side2) => legsFor(side2 < 0 ? "left" : "right", side2, pivots, transforms, size));
  const start = 0.34, duration = spec.duration / spec.period, end = start + duration;
  return (frame) => {
    const t = pose.seconds = frame.seconds;
    if (!Number.isFinite(t)) throw new TypeError("Expected finite frame seconds");
    const clock = t / spec.period + phase3 / TAU, u = frame.hopPhase == null ? mod(clock, 1) : start + clamp(frame.hopPhase, -0.79, 1.44) * duration;
    const travel3 = clamp((u - start) / duration), air = 4 * travel3 * (1 - travel3);
    const angle = (Math.floor(clock) + travel3) * spec.hop / route2 + phase3;
    const cs = Math.cos(angle), sn = Math.sin(angle);
    pose.uv.set(route2 * sn, route2 * (1 - cs));
    ground2.sample(pose.uv.x, pose.uv.y, t, base);
    heading.copy(base.forward).multiplyScalar(cs).addScaledVector(base.across, sn);
    orient(pose, base.up, heading);
    const prep = smooth(start - 0.084, start, u) * (1 - smooth(start, start + 0.037, u));
    const land2 = smooth(end - 0.015, end, u) * (1 - smooth(end, end + spec.settle, u));
    const crouch = 25e-4 * size * (prep + land2);
    pose.rise = frame.hopRise ?? spec.height * air;
    pose.flight = air;
    const weight = smooth(0, 0.106, travel3) * smooth(1, 0.831, travel3);
    const pitch = pose.pitch = weight * 0.704 * (1e-3 * readTrack(hop2, travel3, 0) - 0.311);
    guide.pitch = pitch;
    guide.weight = weight;
    guide.stretch = weight * clamp((readTrack(hop2, travel3, 1) - 320) / 583);
    guide.slope = -1e-3 * readTrack(hop2, travel3, 2) - pitch;
    guide.toe = weight * (Math.PI * 0.5 - 1e-3 * readTrack(hop2, travel3, 3));
    guide.swing = weight * (1e-3 * readTrack(hop2, travel3, 4) + 0.05);
    guide.reach = 1 + weight * clamp((readTrack(hop2, travel3, 5) - 420) / 510, -0.19, 0.318);
    guide.drop = pose.rise - model.foot;
    guide.phase = travel3;
    guide.flat = frame.hopDistance != null;
    const path2 = guide.flat ? frame.hopDistance : spec.hop / route2;
    guide.depart = travel3 * path2;
    guide.arrive = (1 - travel3) * path2;
    guide.rise = pose.rise;
    guide.release = smooth(0.192, 0.462, travel3);
    guide.catching = smooth(0.719, 0.906, travel3);
    pose.position.copy(base.position).addScaledVector(base.up, guide.drop);
    const breath = Math.sin(3.21 * t + phase3);
    transforms.body.makeScale(1, 1 + 0.017 * breath, 1).setPosition(0, -crouch, 0);
    transforms.throat.makeScale(1, 1 + 0.135 * breath, 1 + 0.036 * breath).setPosition(temp.copy(pivots.throat).addScaledVector(Y3, -crouch));
    transforms.head.makeRotationZ(0.033 * Math.sin(t * 2.56 + phase3) + 0.085 * prep - 0.071 * land2).setPosition(temp.copy(pivots.head).addScaledVector(Y3, -crouch));
    function height(x, z) {
      ground2.sample(pose.uv.x + cs * x - sn * z, pose.uv.y + sn * x + cs * z, t, sample2);
      return temp.subVectors(sample2.position, base.position).dot(base.up) * (1 - air);
    }
    for (let i = 0; i < 2; i++) {
      const side2 = i * 2 - 1;
      legs[i](guide, height(-0.027 * size, side2 * 0.031 * size), height(0.019 * size, side2 * 0.023 * size));
    }
    pose.state = air > 0 ? "leaping" : prep > 0.42 ? "crouching" : land2 > 0.31 ? "landing" : "resting";
    pose.action = air > 0 ? "Leaping" : prep > 0.42 ? "Crouching" : land2 > 0.31 ? "Settling" : "Watching";
    return pose;
  };
}

// ../../maxliebscher/animajs/src/salamanders.js
import { Matrix4 as Matrix426, Quaternion as Quaternion11, Vector2 as Vector216, Vector3 as Vector332 } from "three";
var bends2 = [
  [164, -226, -9, 8],
  [210, -300, 158, 8],
  [208, -263, 100, -4],
  [47, -105, 107, -4],
  [-164, 226, 9, -20],
  [-210, 300, -158, 7],
  [-208, 263, -100, 11],
  [-47, 105, -107, -8]
];
function progress(t) {
  if (t <= 0) return 0;
  if (t >= 0.088) return t - 0.044;
  const p = t / 0.088;
  return 0.088 * p * p * p * (1 - 0.5 * p);
}
var Y4 = new Vector332(0, 1, 0);
var Z5 = new Vector332(0, 0, 1);
var charts = {
  "fire-salamander": { period: 5.7, stride: 0.0186, lift: 31e-4, tailWave: 0.332 },
  "alpine-salamander": { period: 6.4, stride: 0.0112, lift: 21e-4, tailWave: 0.303 }
};
function makeSalamander({ model, ground: ground2, phase: phase3 = 0 } = {}) {
  const spec = charts[model?.key];
  if (!spec || !Number.isFinite(phase3) || typeof ground2?.sample !== "function")
    throw new TypeError("Expected a salamander and a sampled ground surface");
  const transforms = {}, pivots = {};
  for (const p of model.parts) {
    transforms[p.part] = new Matrix426().setPosition(p.pivot);
    pivots[p.part] = p.pivot;
  }
  const pose = { ...makeFrame(), seconds: 0, phase: phase3, flight: 0, bank: 0, pitch: 0, uv: new Vector216(), transforms };
  const feet = ["foreRight", "foreLeft", "hindRight", "hindLeft"].map((name, i) => {
    const start = pivots[name], toe = new Vector332().fromArray(model.anchors[name + "Toe"]);
    const axis = toe.clone().sub(start);
    return { start, axis, toe, name, frame: makeFrame(), phase: [0, 0.5, 0.386, -0.114][i] };
  });
  const frame = makeFrame(), delta = new Vector332(), target = new Vector332(), hip = new Vector332();
  const bodyOffset = new Vector332(), origin = new Vector332(), q = new Quaternion11();
  const { shaft } = solver(transforms);
  const bodyQ = new Quaternion11(), yaw = new Quaternion11(), tailQ = new Quaternion11();
  const { stride: stride2, lift, tailWave, period } = spec, radius = 0.235;
  return (input) => {
    const time = pose.seconds = input.seconds;
    if (!Number.isFinite(time)) throw new TypeError("Expected finite frame seconds");
    const clock = time / period + phase3 / TAU, u = mod(clock, 1);
    const elapsed = u - 0.035;
    const active = smooth(0, 0.088, elapsed) * (1 - smooth(0.632, 0.72, elapsed));
    const cycle2 = (Math.floor(clock) + (progress(elapsed) - progress(elapsed - 0.632)) / 0.632) * 3;
    const a = cycle2 * stride2 / radius;
    pose.uv.set(radius * Math.sin(a), radius * (1 - Math.cos(a)));
    ground2.sample(pose.uv.x, pose.uv.y, time, frame);
    orient(pose, frame.up, delta.copy(frame.forward).multiplyScalar(Math.cos(a)).addScaledVector(frame.across, Math.sin(a)));
    const beat = mod(cycle2, 1), wave = beat * TAU;
    const bend = 1e-3 * readTrack(bends2, beat, 0, true) * active;
    let level2 = 0;
    for (const limb2 of feet) {
      const offset2 = cycle2 + limb2.phase;
      const step2 = Math.floor(offset2), beat2 = offset2 - step2, swing = smooth(0.654, 1, beat2);
      const at2 = (step2 + 0.327 + swing - limb2.phase) * stride2 / radius;
      const c = Math.cos(at2), s = Math.sin(at2);
      const { x, z } = limb2.toe;
      const xToe = radius * s + x * c - z * s, zToe = radius * (1 - c) + x * s + z * c;
      ground2.sample(xToe, zToe, time, limb2.frame);
      level2 += delta.subVectors(limb2.frame.position, frame.position).dot(frame.up);
      limb2.frame.position.addScaledVector(limb2.frame.up, lift * Math.sin(Math.PI * swing) ** 2);
    }
    pose.position.copy(frame.position).addScaledVector(pose.up, level2 * 0.25 - model.foot);
    pose.stride = active;
    pose.state = active > 0.045 ? "walking" : "resting";
    pose.action = pose.state === "walking" ? "Stepping" : "Resting";
    bodyOffset.set(0, stride2 * 0.016 * Math.sin(wave * 2) * active, stride2 * 0.054 * Math.sin(wave + 0.65) * active);
    bodyQ.setFromAxisAngle(Y4, 0.593 * bend);
    transforms.body.makeRotationFromQuaternion(bodyQ).setPosition(bodyOffset);
    target.copy(pivots.head).applyQuaternion(bodyQ).add(bodyOffset);
    q.setFromAxisAngle(Y4, bend).multiply(yaw.setFromAxisAngle(Z5, 0.019 * (1 - active) * Math.cos(time * 2.83 + phase3) + 1e-3 * active * readTrack(bends2, beat, 3, true)));
    transforms.head.makeRotationFromQuaternion(q).setPosition(target);
    target.copy(pivots.tail).applyQuaternion(bodyQ).add(bodyOffset);
    tailQ.copy(bodyQ).multiply(yaw.setFromAxisAngle(Y4, tailWave * active * readTrack(bends2, beat, 1, true) / 300));
    transforms.tail.makeRotationFromQuaternion(tailQ).setPosition(target);
    target.copy(pivots.tip).sub(pivots.tail).applyMatrix4(transforms.tail);
    q.copy(tailQ).multiply(yaw.setFromAxisAngle(Y4, 1e-3 * active * readTrack(bends2, beat, 2, true)));
    transforms.tip.makeRotationFromQuaternion(q).setPosition(target);
    for (const leg of feet) {
      hip.copy(leg.start).applyQuaternion(bodyQ).add(bodyOffset);
      delta.subVectors(leg.frame.position, pose.position);
      target.set(delta.dot(pose.forward), delta.dot(pose.up), delta.dot(pose.across));
      shaft(leg.name, origin, leg.axis, hip, target);
    }
    return pose;
  };
}

// ../../maxliebscher/animajs/src/visitors.js
import { Vector2 as Vector217, Vector3 as Vector333 } from "three";
function makePercher({ model, perch, phase: phase3 = 0, period = 7.6 }, roof) {
  if (!model || !perch || !(period > 0)) throw new TypeError("Expected model, perch and positive period");
  const pose = { ...makeFrame(), phase: phase3, contact: new Vector333(roof ? -7e-4 : 0.0134, model.foot, 0) };
  const heading = new Vector333();
  return function excursion(frame) {
    const { seconds: t, wind } = frame;
    const base = perch(frame);
    if (!base) return null;
    const u = mod(t / period + phase3 / TAU, 1);
    const leave = smooth(0.055, 0.17, u), returnToReed = smooth(0.4, 0.56, u);
    const loose = leave * (1 - returnToReed);
    const angle = TAU * smooth(0.06, 0.56, u);
    pose.flight = smooth(0.02, 0.075, u) * (1 - smooth(0.55, 0.614, u));
    const reach2 = roof ? 0.085 : 0.135;
    const lateral = roof ? 0.054 : 0.106;
    offset(
      pose.position,
      base,
      loose * reach2 * Math.sin(angle),
      loose * ((roof ? 0.083 : 0.048) + 0.012 * Math.sin(2 * angle)),
      loose * lateral * (Math.cos(angle) - 1)
    );
    if (wind) pose.position.addScaledVector(wind, 4e-3 * loose * Math.sin(3 * t + phase3));
    heading.copy(base.forward).multiplyScalar(Math.cos(angle)).addScaledVector(base.across, -Math.sin(angle));
    orient(pose, base.up, heading);
    pose.seconds = t;
    pose.bank = -0.25 * loose;
    pose.pitch = 0.17 * loose * Math.cos(2 * angle);
    pose.landed = loose === 0;
    pose.state = pose.landed ? roof ? "roof" : "folded" : "excursion";
    return pose;
  };
}
var makeDamselfly = (options) => makePercher(options, false);
var makeCaddisfly = (options) => makePercher(options, true);
function makeNectarVisitor({ model, flower, home, phase: phase3 = 0, period = 6.8 }, proboscis) {
  if (!model || !flower || !home || !(period > 0)) throw new TypeError("Expected model, flower and refuge");
  if (proboscis && model.anchors?.proboscis?.length !== 3) throw new Error("Missing proboscis anchor");
  const pose = {
    ...makeFrame(),
    phase: phase3,
    flight: 1,
    contact: proboscis ? new Vector333().fromArray(model.anchors.proboscis) : null
  };
  const escape = new Vector333(), heading = new Vector333(), previous = makeFrame();
  let present = null, changed = -Infinity, last = -Infinity, lastPitch = 0, lastBank = 0;
  function visit(frame) {
    const { seconds: t, wind } = frame;
    if (t < last) visit.reset();
    last = t;
    const target = flower(frame);
    if (present !== null && present !== !!target) {
      previous.position.copy(pose.position);
      previous.forward.copy(pose.forward);
      previous.up.copy(pose.up);
      lastPitch = pose.pitch;
      lastBank = pose.bank;
      changed = t;
    }
    present = !!target;
    const site = target || home;
    const u = mod(t / period + phase3 / TAU, 1);
    const ease2 = smooth(0.05, 0.32, u) * (1 - smooth(0.71, 0.96, u));
    const free = target ? 1 - ease2 : 1;
    const side2 = Math.sin(TAU * u);
    const dart3 = smooth(0.36, 0.4, u) - smooth(0.52, 0.555, u) - 0.75 * (smooth(0.58, 0.608, u) - smooth(0.686, 0.721, u));
    if (proboscis) {
      offset(pose.position, site, -0.099 * free, (0.046 + 8e-3 * Math.cos(5 * t)) * free, 0.05 * side2 * free);
      pose.pitch = -0.276 + 0.039 * Math.sin(4.5 * t) + 0.17 * free;
      pose.bank = 0.055 * Math.sin(6 * t);
    } else {
      offset(
        pose.position,
        site,
        -9e-3 - 0.082 * free,
        0.023 + 0.026 * free + 8e-4 * Math.sin(7 * t),
        0.038 * side2 * free + 0.011 * dart3
      );
      pose.pitch = 0.03 + 0.07 * Math.cos(3.2 * t);
      pose.bank = -0.14 * dart3;
    }
    if (wind) pose.position.addScaledVector(wind, 28e-4 * free * Math.sin(4.3 * t));
    const correction = proboscis ? mothAim(t / 1.28 + phase3 / TAU) * ease2 : dart3 * 0.27;
    heading.copy(site.forward).addScaledVector(site.across, -side2 * free * 0.32 - correction);
    const blend = smooth(0, 0.78, t - changed);
    pose.up.copy(site.up);
    if (blend !== 1) {
      pose.pitch = lastPitch + (pose.pitch - lastPitch) * blend;
      pose.bank = lastBank + (pose.bank - lastBank) * blend;
      escape.copy(previous.up).multiplyScalar(0.032 * Math.sin(blend * Math.PI));
      pose.position.lerpVectors(previous.position, pose.position, blend).add(escape);
      pose.up.lerpVectors(previous.up, pose.up, blend);
      if (pose.up.lengthSq() < 1e-10) pose.up.copy(site.up);
      heading.lerpVectors(previous.forward, heading, blend);
    }
    orient(pose, pose.up, heading);
    pose.seconds = t;
    pose.state = !present ? "escape" : free > 0 || blend < 1 ? "approach" : proboscis ? "feeding" : "hover";
    return pose;
  }
  visit.reset = () => {
    changed = last = -Infinity;
    present = null;
  };
  return visit;
}
var makeHoverfly = (options) => makeNectarVisitor(options, false);
var makeHawkMoth = (options) => makeNectarVisitor(options, true);
function makeWhirligig({ model, water: water3, phase: phase3 = 0, period = 3.25, radius = 0.049 } = {}) {
  const { lowerEye, upperEye } = model?.anchors ?? {};
  if (!lowerEye || !upperEye || !water3 || !(radius > 0 && period > 0)) throw new TypeError("Missing eye pair or water");
  const contact = new Vector333().fromArray(upperEye).lerp(new Vector333().fromArray(lowerEye), 0.5);
  contact.z = 0;
  const pose = { ...makeFrame(), phase: phase3, contact, uv: new Vector217(), flight: 0, state: "skimming", stride: 43e-5 };
  const sample2 = makeFrame(), heading = new Vector333();
  return function skim({ seconds: t }) {
    const a = TAU * t / period + phase3, turn = a + 0.12 * Math.sin(3 * a);
    const sx = Math.sin(turn), cz = Math.cos(turn);
    pose.uv.set(radius * sx, 0.72 * radius * Math.sin(2 * turn));
    water3.sample(pose.uv.x, pose.uv.y, t, sample2);
    heading.copy(sample2.forward).multiplyScalar(cz).addScaledVector(sample2.across, 1.44 * Math.cos(2 * turn));
    orient(pose, sample2.up, heading);
    pose.position.copy(sample2.position);
    pose.seconds = t;
    return pose;
  };
}

// ../../maxliebscher/animajs/src/animal-motion.js
var factories = {
  dragonfly: makeDragonfly,
  bumblebee: makeBumblebee,
  "ground-beetle": makeGroundBeetle,
  damselfly: makeDamselfly,
  hoverfly: makeHoverfly,
  "hawk-moth": makeHawkMoth,
  "whirligig-beetle": makeWhirligig,
  caddisfly: makeCaddisfly
};
function makeAnimalMotion(options = {}) {
  const { model, phase: phase3 = 0 } = options, key = model?.key;
  if (!model?.parts || !Object.hasOwn(animalSpecies, key) || !Number.isFinite(phase3)) throw new TypeError("Expected an animal model and a finite phase");
  const { pack, kind, motion } = animalSpecies[key];
  if (pack === "riverbank" || pack === "farmSmall" || pack === "burrows" && motion === "amble") return makeBankMammal(options);
  if (pack === "mustelids") return makeMustelid(options);
  if (motion === "hoof") return makeUngulate(options);
  if (kind === "bird") return makeBird(options);
  if (pack === "twilight") return makeTwilight(options);
  if (pack === "freshwater") return makeFreshwater(options);
  if (pack === "gastropods") return makeGastropod(options);
  if (motion === "stride") return makeCarnivore(options);
  if (pack === "woodlandEdge" || motion === "bound") return makeWoodland(options);
  if (pack === "reptiles") return makeReptile(options);
  if (pack === "mammals") return makeMammal(options);
  if (pack === "litter") return makeLitter(options);
  if (animalSpecies[key].motion === "hop") return makeFrog(options);
  if (animalSpecies[key].motion === "crawl") return makeSalamander(options);
  if (pack === "core") return factories[key](options);
  return makeFieldInsect(options);
}

// ../../maxliebscher/animajs/src/loader.js
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
async function loadInsectWorld(url, distantUrl = null, manager) {
  const loader = new GLTFLoader(manager);
  const [near, far] = await Promise.all([
    loader.loadAsync(String(url)),
    distantUrl ? loader.loadAsync(String(distantUrl)) : null
  ]);
  return insectLibrary(near, far);
}
function loadAnimalPack(base, pack, manager) {
  const { near, far } = animalPackFiles(pack);
  const prefix = String(base).replace(/\/?$/, "/");
  return loadInsectWorld(prefix + near, prefix + far, manager);
}
var sculptKeys = Object.freeze(["domestic-cat", "kitten", "persian-cat", "norwegian-forest-cat", "siamese-cat", "horse", "foal", "cow", "roe-fawn", "brown-hare", "european-bison", "brown-bear"]);
export {
  loadAnimalPack,
  makeAnimalGroup,
  makeAnimalMotion,
  makeInsectView as makeAnimalView,
  makeSurface
};
