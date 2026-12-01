// قطع الزي المدرسي المحتشم مُقاسة على جسم شخصيات Quaternius (وضعية T، بالأمتار)
import * as THREE from 'three';
import { loftGeometry, capGeometry } from './garments.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const ring = (y, ru, rv, rvb, z = -0.012) => ({ c: V(0, y, z), u: X, v: Z, ru, rv, rvb });

// الجزء العلوي (المريول) من الورك حتى الياقة
export function bodiceGeo() {
  return loftGeometry([
    ring(0.97, 0.200, 0.110, 0.150), ring(1.04, 0.178, 0.112, 0.135), ring(1.11, 0.160, 0.110, 0.110),
    ring(1.19, 0.155, 0.128, 0.100), ring(1.27, 0.162, 0.140, 0.112), ring(1.34, 0.170, 0.132, 0.130),
    ring(1.395, 0.205, 0.110, 0.138), ring(1.44, 0.195, 0.088, 0.132), ring(1.47, 0.125, 0.070, 0.115),
    ring(1.495, 0.070, 0.052, 0.085, -0.03), ring(1.525, 0.062, 0.056, 0.074, -0.03),
  ], 40);
}

// تنورة بانسدال ناعم؛ hem = ارتفاع الحافة (0.33 ≈ منتصف الساق، 0.065 = الكاحل)
export function skirtGeo(hem = 0.065) {
  const R = [], n = 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = 1.0 + (hem - 1.0) * t;
    const f = Math.pow((1.0 - y) / 0.935, 1.2);
    R.push(ring(y, 0.205 + 0.13 * f, 0.118 + 0.17 * f, 0.155 + 0.13 * f, -0.03));
  }
  return loftGeometry(R, 44);
}

export function sleeveGeo(side = 1, end = 0.615) {
  const xs = [0.07, 0.13, 0.2, 0.28, 0.36, 0.44, 0.52, end];
  const rs = [0.082, 0.074, 0.066, 0.060, 0.056, 0.052, 0.048, 0.045];
  return loftGeometry(xs.map((x, i) => ({ c: V(side * x, 1.418 - (i === 0 ? 0.01 : 0), -0.055), u: Y, v: Z, ru: rs[i], rv: rs[i] * 1.05 })), 22);
}
export function cuffGeo(side = 1, at = 0.615) {
  return loftGeometry([0, 0.028].map(d => ({ c: V(side * (at - 0.012 + d), 1.418, -0.055), u: Y, v: Z, ru: 0.048, rv: 0.05 })), 22);
}
export function collarGeo() {
  return loftGeometry([ring(1.468, 0.09, 0.075, 0.1, -0.03), ring(1.505, 0.066, 0.06, 0.078, -0.03), ring(1.535, 0.062, 0.058, 0.074, -0.03)], 32);
}
export function beltGeo() {
  return loftGeometry([ring(0.955, 0.214, 0.124, 0.162), ring(1.035, 0.192, 0.118, 0.146)], 40);
}

// حجاب: يكشف الوجه فقط
const HEAD_C = V(0, 1.665, -0.012);
export function hijab(mat) {
  const cap = capGeometry(0.122, 0.82, 1.0, Math.PI * 0.8, (v) => -0.15 + 0.6 * Math.pow(Math.max(0, v.z), 1.5));
  const c = new THREE.Mesh(cap, mat); c.position.copy(HEAD_C).add(V(0, 0.012, 0));
  const drape = new THREE.Mesh(loftGeometry([
    ring(1.625, 0.094, 0.07, 0.112, -0.012), ring(1.565, 0.09, 0.068, 0.108, -0.016), ring(1.515, 0.11, 0.1, 0.115, -0.02),
    ring(1.465, 0.16, 0.13, 0.135, -0.025), ring(1.415, 0.235, 0.16, 0.16, -0.03), ring(1.36, 0.27, 0.178, 0.172, -0.03), ring(1.33, 0.275, 0.18, 0.175, -0.03),
  ], 40), mat);
  return { cap: c, drape };
}

export function shoe(side, mat) {
  const g = new THREE.SphereGeometry(1, 20, 12); g.scale(0.05, 0.045, 0.13);
  const m = new THREE.Mesh(g, mat); m.position.set(side * 0.111, 0.045, 0.03);
  const sole = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20), new THREE.MeshStandardMaterial({ color: 0xf2f2f2 }));
  sole.scale.set(0.053, 0.014, 0.135); sole.position.set(side * 0.111, 0.007, 0.03);
  const grp = new THREE.Group(); grp.add(m, sole); return grp;
}

// معطف/جاكيت مفتوح من الأمام (معطف المختبر للمعلمة، وجاكيت رسمي للمديرة)
export function coatGeo(bottom = 0.55, open = 0.32, flare = 0.06) {
  const rows = [[1.47, 0.13, 0.085, 0.125], [1.43, 0.215, 0.105, 0.145], [1.38, 0.222, 0.128, 0.15], [1.30, 0.188, 0.15, 0.13],
    [1.20, 0.178, 0.14, 0.118], [1.10, 0.182, 0.128, 0.128], [1.0, 0.215, 0.13, 0.165]];
  for (let y = 0.9; y >= bottom - 1e-6; y -= 0.1) { const t = (1.0 - y) / 0.5; rows.push([y, 0.225 + flare * t, 0.14 + flare * t, 0.17 + flare * t]); }
  const seg = 34, pos = [], idx = [];
  for (let i = 0; i < rows.length; i++) {
    const [y, ru, rv, rvb] = rows[i];
    for (let j = 0; j <= seg; j++) {
      // الزاوية من بعد فتحة الأمام حتى الجهة الأخرى
      const a = Math.PI / 2 + open + (j / seg) * (Math.PI * 2 - 2 * open);
      const sa = Math.sin(a), rr = sa >= 0 ? rv : rvb;
      pos.push(Math.cos(a) * ru, y, -0.012 + sa * rr);
    }
  }
  const row = seg + 1;
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * row + j, b = a + 1, c = a + row, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// حذاء مُجلَّد على عظمتي القدم ومشط القدم (يتبع الحركة بدقة)
export function shoeGeo(side) {
  const pts = [[-0.115, 0.03, 0.035, 0.03], [-0.09, 0.046, 0.05, 0.05], [-0.03, 0.05, 0.062, 0.058], [0.04, 0.05, 0.06, 0.048],
    [0.1, 0.052, 0.042, 0.036], [0.15, 0.045, 0.03, 0.03], [0.185, 0.03, 0.022, 0.022]];
  return loftGeometry(pts.map(([z, w, h, yc]) => ({ c: V(side * 0.111, yc, z), u: X, v: Y, ru: w, rv: h, rvb: Math.min(h, yc) })), 18, true, true);
}
