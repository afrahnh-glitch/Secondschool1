// عناصر جمالية: أشجار، نباتات، مقاعد، أعمدة إنارة، مظلات، طاولات
import * as THREE from 'three';
import { rbox } from './kit.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 1; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// كتلة أوراق عضوية (مجسم مشوّه بالضوضاء)
function foliageGeo(rad, detail = 2) {
  const g = new THREE.IcosahedronGeometry(rad, detail);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 7.1 + seed) * Math.sin(v.y * 6.3) * Math.sin(v.z * 5.7 + 1.3);
    v.multiplyScalar(1 + n * 0.18 + (r() - 0.5) * 0.06);
    p.setXYZ(i, v.x, v.y * 0.85, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function tree(world, x, z, s = 1, { collide = true } = {}) {
  const { B, M, C } = world;
  seed = Math.floor(Math.abs(x * 131 + z * 71)) + 3;
  const h = 3.2 * s;
  B.add(new THREE.CylinderGeometry(0.09 * s, 0.2 * s, h, 10), M.bark, V(x, h / 2, z));
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + r(); const len = 1.1 * s;
    const br = new THREE.CylinderGeometry(0.04 * s, 0.08 * s, len, 6);
    B.add(br, M.bark, V(x + Math.cos(a) * 0.35 * s, h * 0.7 + k * 0.25 * s, z + Math.sin(a) * 0.35 * s), new THREE.Euler(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8));
  }
  const clusters = 6;
  for (let k = 0; k < clusters; k++) {
    const a = (k / clusters) * Math.PI * 2 + r();
    const rr = (k === 0 ? 0 : 0.85) * s;
    const y = h + (k === 0 ? 0.55 : r() * 0.6 - 0.1) * s;
    B.add(foliageGeo((0.85 + r() * 0.35) * s), k % 2 ? M.leaf : M.leaf2, V(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr));
  }
  if (collide) C.add(x - 0.25 * s, x + 0.25 * s, z - 0.25 * s, z + 0.25 * s, 0, 3);
}

// نبتة داخلية في أصيص حديث
export function plant(world, x, y, z, s = 1) {
  const { B, M } = world;
  seed = Math.floor(Math.abs(x * 97 + z * 53)) + 11;
  B.add(new THREE.CylinderGeometry(0.32 * s, 0.24 * s, 0.6 * s, 28), M.pearl, V(x, y + 0.3 * s, z));
  B.add(new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.03, 28), M.soil, V(x, y + 0.59 * s, z));
  B.add(new THREE.TorusGeometry(0.31 * s, 0.012, 6, 40), M.silver, V(x, y + 0.6 * s, z), new THREE.Euler(Math.PI / 2, 0, 0));
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4 + r(); const tilt = 0.35 + r() * 0.45; const len = (0.55 + r() * 0.45) * s;
    const leaf = new THREE.SphereGeometry(1, 10, 6); leaf.scale(0.09 * s, len / 2, 0.025 * s);
    const e = new THREE.Euler(Math.sin(a) * tilt, a, -Math.cos(a) * tilt, 'YXZ');
    const dir = V(0, len / 2, 0).applyEuler(e);
    B.add(leaf, k % 2 ? M.leaf : M.leaf2, V(x + dir.x, y + 0.6 * s + dir.y, z + dir.z), e);
  }
}

export function bench(world, x, z, ry = 0, len = 2.2) {
  const { B, M, C } = world;
  const g = new THREE.Group();
  const seat = new THREE.Mesh(rbox(len, 0.08, 0.55, 0.03), M.wood); seat.position.y = 0.46;
  const back = new THREE.Mesh(rbox(len, 0.42, 0.06, 0.03), M.wood); back.position.set(0, 0.74, -0.27); back.rotation.x = -0.12;
  g.add(seat, back);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(rbox(0.07, 0.46, 0.5, 0.02), M.silver); leg.position.set(s * (len / 2 - 0.15), 0.23, 0); g.add(leg);
  }
  g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true);
  g.traverse(o => { if (o.isMesh) B.addMatrix(o.geometry, o.material, o.matrixWorld); });
  const along = Math.abs(Math.sin(ry)) < 0.5;
  const hw = along ? len / 2 : 0.32, hd = along ? 0.32 : len / 2;
  C.add(x - hw, x + hw, z - hd, z + hd, 0, 0.9);
}

export function lamp(world, x, z, h = 3.6) {
  const { B, M, C } = world;
  B.add(new THREE.CylinderGeometry(0.05, 0.07, h, 12), M.silver, V(x, h / 2, z));
  B.add(rbox(0.5, 0.08, 0.16, 0.03), M.pearl, V(x, h, z));
  B.add(rbox(0.44, 0.03, 0.1, 0.01), M.stripWarm, V(x, h - 0.05, z), null, null, { cast: false });
  B.add(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), M.darkMetal, V(x, 0.02, z));
  C.add(x - 0.1, x + 0.1, z - 0.1, z + 0.1, 0, h).noCam = true;
}

// مظلة حديثة (شراع شدّ) مع طاولة وكراسٍ
export function umbrellaSet(world, x, z, mat) {
  const { B, M, C } = world;
  // عمود
  B.add(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 12), M.silver, V(x, 1.4, z));
  // مظلة مربعة مائلة قليلًا
  const canopy = new THREE.ConeGeometry(1.9, 0.45, 4, 1, true); canopy.rotateY(Math.PI / 4);
  B.add(canopy, mat ?? M.fabricViolet, V(x, 2.85, z));
  B.add(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10), M.silver, V(x, 3.1, z));
  // طاولة
  B.add(new THREE.CylinderGeometry(0.65, 0.65, 0.05, 32), M.pearl, V(x, 0.74, z));
  B.add(new THREE.CylinderGeometry(0.05, 0.25, 0.72, 16), M.silver, V(x, 0.36, z));
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4; const cx = x + Math.cos(a) * 1.0, cz = z + Math.sin(a) * 1.0;
    chair(world, cx, cz, -a - Math.PI / 2);
    (world.seats ??= []).push({ x: cx, z: cz, yaw: -a - Math.PI / 2, tx: x, tz: z, top: 0.77, taken: false });
  }
  C.add(x - 0.75, x + 0.75, z - 0.75, z + 0.75, 0, 0.8);
}

export function chair(world, x, z, ry, mat) {
  const { B, M } = world;
  const g = new THREE.Group();
  const seat = new THREE.Mesh(rbox(0.46, 0.06, 0.44, 0.03), mat ?? M.cushion); seat.position.y = 0.45;
  const back = new THREE.Mesh(rbox(0.46, 0.4, 0.05, 0.03), mat ?? M.cushion); back.position.set(0, 0.68, -0.21);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.45, 8), M.silver); leg.position.y = 0.22;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16), M.silver); foot.position.y = 0.015;
  g.add(seat, back, leg, foot);
  g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true);
  g.traverse(o => { if (o.isMesh) B.addMatrix(o.geometry, o.material, o.matrixWorld); });
}
