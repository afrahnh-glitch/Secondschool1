// بناء الملابس المحتشمة وتجليدها على هيكل الشخصية (Mixamo rig)
// كل قطعة تُبنى في وضعية الراحة (T-Pose) ثم تُربط بعظام الهيكل لتتحرك مع الأنيميشن.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- loft: مقاطع بيضاوية متتالية تكوّن سطحًا ناعمًا ----------
// rings: [{c:Vector3, u:Vector3, v:Vector3, ru, rv, (opt) zOff}]
export function loftGeometry(rings, radial = 28, capStart = false, capEnd = false) {
  const pos = [], uv = [], idx = [];
  const n = rings.length;
  for (let i = 0; i < n; i++) {
    const r = rings[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      // shape: ellipse with optional front/back bias (rv front vs rvb back)
      const rv = sa >= 0 ? r.rv : (r.rvb ?? r.rv);
      const p = r.c.clone()
        .addScaledVector(r.u, ca * r.ru)
        .addScaledVector(r.v, sa * rv);
      pos.push(p.x, p.y, p.z);
      uv.push(j / radial, i / (n - 1));
    }
  }
  const row = radial + 1;
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * row + j, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const addCap = (ringIndex, flip) => {
    const r = rings[ringIndex];
    const ci = pos.length / 3;
    pos.push(r.c.x, r.c.y, r.c.z); uv.push(0.5, 0.5);
    for (let j = 0; j < radial; j++) {
      const a = ringIndex * row + j, b = a + 1;
      if (flip) idx.push(ci, b, a); else idx.push(ci, a, b);
    }
  };
  if (capStart) addCap(0, true);
  if (capEnd) addCap(n - 1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- تجليد تلقائي: أوزان حسب المسافة من قطع العظام ----------
function segDist(p, a, b) {
  const ab = b.clone().sub(a), ap = p.clone().sub(a);
  const t = THREE.MathUtils.clamp(ap.dot(ab) / ab.lengthSq(), 0, 1);
  return a.clone().addScaledVector(ab, t).distanceTo(p);
}

// أسماء العظام المنطقية ← أسماء هيكل Quaternius (UAL)
export const UAL_MAP = {
  Hips: 'pelvis', Spine: 'spine_01', Spine1: 'spine_02', Spine2: 'spine_03', Neck: 'neck_01', Head: 'Head',
  LeftShoulder: 'clavicle_l', LeftArm: 'upperarm_l', LeftForeArm: 'lowerarm_l', LeftHand: 'hand_l', LeftHandMiddle1: 'middle_01_l',
  RightShoulder: 'clavicle_r', RightArm: 'upperarm_r', RightForeArm: 'lowerarm_r', RightHand: 'hand_r', RightHandMiddle1: 'middle_01_r',
  LeftUpLeg: 'thigh_l', LeftLeg: 'calf_l', LeftFoot: 'foot_l', LeftToeBase: 'ball_l',
  RightUpLeg: 'thigh_r', RightLeg: 'calf_r', RightFoot: 'foot_r', RightToeBase: 'ball_r',
};

export class Rig {
  constructor(root, map = UAL_MAP, bodyName = null) {
    this.root = root;
    root.updateMatrixWorld(true);
    this.body = null;
    root.traverse(o => { if (o.isSkinnedMesh && (bodyName ? o.name === bodyName : (!this.body || o.skeleton.bones.length > this.body.skeleton.bones.length))) this.body = o; });
    this.skeleton = this.body.skeleton;
    const idx = new Map(this.skeleton.bones.map((b, i) => [b.name, i]));
    this.bones = {};
    for (const k in map) { const i = idx.get(map[k]); if (i !== undefined) this.bones[k] = { bone: this.skeleton.bones[i], i }; }
    this.restPos = {};
    for (const k in this.bones) this.restPos[k] = this.bones[k].bone.getWorldPosition(new THREE.Vector3());
    this.restPos.HeadTop_End = this.restPos.Head.clone().add(new THREE.Vector3(0, 0.2, 0));
    this.segments = {};
    const seg = (name, from, to) => { this.segments[name] = { i: this.bones[from].i, a: this.restPos[from], b: this.restPos[to] }; };
    seg('Hips', 'Hips', 'Spine'); seg('Spine', 'Spine', 'Spine1'); seg('Spine1', 'Spine1', 'Spine2');
    seg('Spine2', 'Spine2', 'Neck'); seg('Neck', 'Neck', 'Head'); seg('Head', 'Head', 'HeadTop_End');
    for (const s of ['Left', 'Right']) {
      seg(s + 'Shoulder', s + 'Shoulder', s + 'Arm'); seg(s + 'Arm', s + 'Arm', s + 'ForeArm');
      seg(s + 'ForeArm', s + 'ForeArm', s + 'Hand'); seg(s + 'Hand', s + 'Hand', s + 'HandMiddle1'); seg(s + 'UpLeg', s + 'UpLeg', s + 'Leg');
      seg(s + 'Leg', s + 'Leg', s + 'Foot'); seg(s + 'Foot', s + 'Foot', s + 'ToeBase');
      if (this.bones[s + 'ToeBase']) this.segments[s + 'ToeBase'] = { i: this.bones[s + 'ToeBase'].i, a: this.restPos[s + 'ToeBase'], b: this.restPos[s + 'ToeBase'].clone().add(new THREE.Vector3(0, 0, 0.08)) };
    }
  }
  // geo in rest-world space -> SkinnedMesh bound to this rig
  skin(geo, material, segNames, power = 4, maxInf = 3) {
    return this.meshFromSkinned(this.skinGeo(geo, segNames, power, maxInf), material);
  }
  meshFromSkinned(geo, material) {
    const m = new THREE.SkinnedMesh(geo, material);
    m.position.copy(this.body.position); m.quaternion.copy(this.body.quaternion); m.scale.copy(this.body.scale);
    this.body.parent.add(m);
    m.bind(this.skeleton, this.body.bindMatrix);
    m.castShadow = true; m.frustumCulled = false;
    return m;
  }
  skinGeo(geo, segNames, power = 4, maxInf = 3) {
    const P = geo.attributes.position, n = P.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    const v = new THREE.Vector3();
    const segs = segNames.map(s => this.segments[s]);
    for (let k = 0; k < n; k++) {
      v.fromBufferAttribute(P, k);
      const ws = segs.map(s => ({ i: s.i, w: 1 / Math.pow(Math.max(segDist(v, s.a, s.b), 0.01), power) }));
      ws.sort((a, b) => b.w - a.w);
      const top = ws.slice(0, maxInf); let sum = 0; top.forEach(t => sum += t.w);
      top.forEach((t, j) => { si[k * 4 + j] = t.i; sw[k * 4 + j] = t.w / sum; });
    }
    // move to body-local space
    // فضاء الربط للجسم = bindMatrix (في Xbot هو مصفوفة الوحدة)
    geo.applyMatrix4(this.body.bindMatrix.clone().invert());
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    geo.computeVertexNormals();
    return geo;
  }
  // rigid attachment that keeps its rest-world transform
  attach(obj, boneName) {
    this.root.add(obj); obj.updateMatrixWorld(true);
    this.bones[boneName].bone.attach(obj);
    obj.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return obj;
  }
}

// دمج مجموعة قطع ثابتة في مجسم واحد بألوان رؤوس (لتقليل Draw Calls)
export function mergeColored(group, extraMat = {}) {
  group.updateMatrixWorld(true);
  const geos = [];
  group.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(o.matrixWorld);
    const c = o.material.color ?? new THREE.Color(1, 1, 1), n = g.attributes.position.count;
    const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  });
  const merged = mergeGeometries(geos);
  return new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, ...extraMat }));
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

// ---------- قطع الزي ----------
export function bodiceGeo() {
  // من الخصر حتى الياقة
  const R = [
    [0.93, 0.165, 0.125, 0.15], [1.02, 0.160, 0.130, 0.15], [1.12, 0.150, 0.125, 0.13],
    [1.22, 0.165, 0.150, 0.125], [1.31, 0.185, 0.160, 0.130], [1.38, 0.205, 0.130, 0.135],
    [1.43, 0.200, 0.105, 0.130], [1.465, 0.120, 0.080, 0.100], [1.485, 0.062, 0.058, 0.070],
    [1.515, 0.058, 0.060, 0.064],
  ];
  return loftGeometry(R.map(([y, ru, rv, rvb]) => ({ c: V(0, y, -0.015), u: X, v: Z, ru, rv, rvb })), 36);
}

export function skirtGeo(len = 0.07) {
  // تنورة طويلة بانسدال ناعم حتى الكاحل
  const R = [];
  const top = 1.0, bot = len;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, y = top + (bot - top) * t;
    const flare = 0.17 + 0.13 * Math.pow(t, 1.3);
    R.push({ c: V(0, y, 0.0), u: X, v: Z, ru: flare + 0.005, rv: flare * 0.78 + 0.02 * t, rvb: flare * 0.85 });
  }
  return loftGeometry(R, 40);
}

export function sleeveGeo(side = 1, cuffAt = 0.665) {
  const R = [];
  const xs = [0.09, 0.16, 0.24, 0.33, 0.42, 0.50, 0.58, cuffAt];
  const rs = [0.075, 0.066, 0.058, 0.053, 0.050, 0.046, 0.043, 0.041];
  xs.forEach((x, i) => R.push({ c: V(side * x, 1.432, -0.05), u: Y, v: Z, ru: rs[i], rv: rs[i] * 1.05 }));
  return loftGeometry(R, 20);
}

export function cuffGeo(side = 1, at = 0.665) {
  const R = [0, 0.03].map(d => ({ c: V(side * (at - 0.012 + d), 1.432, -0.05), u: Y, v: Z, ru: 0.044, rv: 0.046 }));
  return loftGeometry(R, 20);
}

export function collarGeo() {
  const R = [
    { c: V(0, 1.47, -0.02), u: X, v: Z, ru: 0.095, rv: 0.085, rvb: 0.09 },
    { c: V(0, 1.50, -0.02), u: X, v: Z, ru: 0.070, rv: 0.068, rvb: 0.074 },
    { c: V(0, 1.525, -0.02), u: X, v: Z, ru: 0.064, rv: 0.064, rvb: 0.068 },
  ];
  return loftGeometry(R, 30);
}

// ---------- الرأس: الشعر/الحجاب/ملامح الوجه ----------
const HEAD_C = V(0, 1.675, 0.0);

// قبعة شعر ناعمة بخط منبت طبيعي حول الوجه
export function capGeometry(r, sx, sz, thetaMax, hairline) {
  const g = new THREE.SphereGeometry(r, 40, 28, 0, Math.PI * 2, 0, thetaMax);
  const P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    if (v.z > 0.05) {
      const lim = hairline(v);
      if (v.y < lim) {
        const h = Math.sqrt(Math.max(0, 1 - lim * lim)), k = h / Math.max(1e-4, Math.hypot(v.x, v.z));
        v.set(v.x * k, lim, v.z * k);
      }
    }
    P.setXYZ(i, v.x * r * sx, v.y * r, v.z * r * sz);
  }
  g.computeVertexNormals();
  return g;
}

export function hairCap(color) {
  const g = capGeometry(0.124, 0.87, 1.17, Math.PI * 0.82, (v) => -0.22 + 0.42 * Math.pow(Math.max(0, v.z), 0.8));
  const m = new THREE.Mesh(g, color);
  m.position.copy(HEAD_C).add(V(0, 0.016, -0.008));
  const grp = new THREE.Group(); grp.add(m);
  return grp;
}

export function ponytail(color) {
  const R = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const y = 1.70 - t * 0.30, z = -0.125 - Math.sin(t * Math.PI * 0.6) * 0.06 + t * 0.03;
    const r = 0.035 + Math.sin(Math.min(t * 1.3, 1) * Math.PI) * 0.018 - t * 0.02;
    R.push({ c: V(0, y, z), u: X, v: Z, ru: Math.max(r, 0.008), rv: Math.max(r * 0.9, 0.008) });
  }
  const g = loftGeometry(R, 14, true, true);
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(g, color));
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.009, 8, 20), new THREE.MeshStandardMaterial({ color: 0x7c6cf0, roughness: 0.4 }));
  tie.position.set(0, 1.70, -0.125); tie.rotation.x = 1.2;
  grp.add(tie);
  return grp;
}

export function bun(color) {
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), color);
  s.scale.set(1, 0.85, 0.9); s.position.set(0, 1.70, -0.135);
  const grp = new THREE.Group(); grp.add(s); return grp;
}

export function longHair(color) {
  // خصلات طويلة منسدلة خلف الكتفين
  const R = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9;
    const y = 1.70 - t * 0.42;
    R.push({ c: V(0, y, -0.085 - t * 0.04 - Math.sin(t * 2.4) * 0.01), u: X, v: Z, ru: 0.105 + t * 0.02 - t * t * 0.05, rv: 0.022 + (1 - t) * 0.04, rvb: 0.035 });
  }
  const g = loftGeometry(R, 18, false, true);
  const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, color)); return grp;
}

export function hijab(mat) {
  // غطاء رأس يكشف الوجه فقط + انسدال حتى الكتفين
  const grp = new THREE.Group();
  const cap = capGeometry(0.132, 0.9, 1.1, Math.PI * 0.8, (v) => -0.55 + 0.98 * Math.pow(Math.max(0, v.z), 2.2));
  const c = new THREE.Mesh(cap, mat); c.position.copy(HEAD_C).add(V(0, 0.012, -0.004));
  grp.add(c);
  grp.add(new THREE.Group());
  const drape = loftGeometry([
    { c: V(0, 1.585, -0.01), u: X, v: Z, ru: 0.112, rv: 0.118, rvb: 0.135 },
    { c: V(0, 1.525, -0.015), u: X, v: Z, ru: 0.118, rv: 0.118, rvb: 0.14 },
    { c: V(0, 1.47, -0.02), u: X, v: Z, ru: 0.185, rv: 0.15, rvb: 0.155 },
    { c: V(0, 1.41, -0.02), u: X, v: Z, ru: 0.215, rv: 0.16, rvb: 0.16 },
  ], 36);
  grp.add(new THREE.Mesh(drape, mat));
  return grp;
}

export function face(skinColor) {
  const grp = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d1512, roughness: 0.3 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf4efe9, roughness: 0.35 });
  const brow = new THREE.MeshStandardMaterial({ color: 0x2a1d17, roughness: 0.8 });
  const lip = new THREE.MeshStandardMaterial({ color: new THREE.Color(skinColor).lerp(new THREE.Color(0xb5546a), 0.45), roughness: 0.45 });
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), white);
    w.scale.set(0.0145, 0.0072, 0.006); w.position.set(s * 0.035, 1.666, 0.113); w.rotation.y = s * 0.35;
    const iris = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), dark);
    iris.scale.set(0.0068, 0.0068, 0.004); iris.position.set(s * 0.034, 1.666, 0.1185);
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.0028, 0.022, 4, 8), brow);
    br.rotation.z = Math.PI / 2 + s * 0.12; br.position.set(s * 0.036, 1.684, 0.113); br.rotation.y = s * 0.3;
    grp.add(w, iris, br);
  }
  const l = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), lip);
  l.scale.set(0.016, 0.0052, 0.006); l.position.set(0, 1.612, 0.118);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 }));
  nose.scale.set(0.011, 0.02, 0.012); nose.position.set(0, 1.64, 0.124);
  grp.add(l, nose);
  return grp;
}

export function shoe(side, mat) {
  const g = new THREE.SphereGeometry(1, 20, 12);
  g.scale(0.048, 0.045, 0.125);
  const m = new THREE.Mesh(g, mat);
  m.position.set(side * 0.082, 0.035, 0.055);
  const sole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 }));
  sole.scale.set(0.05, 0.012, 0.13); sole.position.set(side * 0.082, 0.006, 0.055);
  const grp = new THREE.Group(); grp.add(m, sole); return grp;
}

export function beltGeo() {
  const R = [0.985, 1.025].map(y => ({ c: V(0, y, -0.012), u: X, v: Z, ru: 0.168, rv: 0.135, rvb: 0.155 }));
  return loftGeometry(R, 36);
}
