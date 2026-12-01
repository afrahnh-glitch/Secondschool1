// أدوات بناء العالم: خامات إجرائية، دمج الهندسة لتقليل Draw Calls، التصادم، والخريطة المصغرة
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------- خامات إجرائية ----------------
function noiseCanvas(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'); draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function marbleTex() {
  return noiseCanvas(1024, (ctx, S) => {
    const r = rnd(7);
    ctx.fillStyle = '#eef0f4'; ctx.fillRect(0, 0, S, S);
    // عروق رخام ناعمة
    for (let i = 0; i < 14; i++) {
      ctx.strokeStyle = `rgba(${150 + r() * 40},${155 + r() * 40},${175 + r() * 40},${0.06 + r() * 0.1})`;
      ctx.lineWidth = 1 + r() * 3; ctx.beginPath();
      let x = r() * S, y = 0; ctx.moveTo(x, y);
      while (y < S) { x += (r() - 0.5) * 90; y += 30 + r() * 50; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // فواصل البلاط (2x2 في الخامة = بلاطة 1.5م)
    ctx.strokeStyle = 'rgba(160,170,190,0.55)'; ctx.lineWidth = 3;
    for (const p of [0, S / 2]) { ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke(); }
  });
}
export function paverTex() {
  return noiseCanvas(512, (ctx, S) => {
    const r = rnd(3); const n = 4, s = S / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = 214 + Math.floor(r() * 20);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`; ctx.fillRect(i * s, j * s, s, s);
      ctx.strokeStyle = 'rgba(120,125,140,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
    }
    for (let k = 0; k < 4000; k++) { ctx.fillStyle = `rgba(90,95,110,${r() * 0.08})`; ctx.fillRect(r() * S, r() * S, 2, 2); }
  });
}
export function grassTex() {
  return noiseCanvas(512, (ctx, S) => {
    const r = rnd(11);
    ctx.fillStyle = '#5f9a4a'; ctx.fillRect(0, 0, S, S);
    for (let k = 0; k < 26000; k++) {
      const g = 110 + r() * 80;
      ctx.fillStyle = `rgba(${50 + r() * 40},${g},${40 + r() * 30},0.5)`;
      ctx.fillRect(r() * S, r() * S, 1.5, 3 + r() * 4);
    }
  });
}
export function woodTex() {
  return noiseCanvas(512, (ctx, S) => {
    const r = rnd(5);
    ctx.fillStyle = '#b07a4f'; ctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 2) { ctx.fillStyle = `rgba(${90 + r() * 40},${55 + r() * 25},${30},${0.12 + r() * 0.12})`; ctx.fillRect(0, y, S, 1 + r() * 2); }
    ctx.strokeStyle = 'rgba(70,40,20,0.35)'; ctx.lineWidth = 2;
    for (let x = 0; x <= S; x += S / 4) { ctx.beginPath(); ctx.moveTo(0, x); ctx.lineTo(S, x); ctx.stroke(); }
  });
}
export function terrazzoTex() {
  return noiseCanvas(512, (ctx, S) => {
    const r = rnd(21);
    ctx.fillStyle = '#e9e6ee'; ctx.fillRect(0, 0, S, S);
    const cols = ['#b9b3d6', '#9fc6e2', '#d6d0c8', '#c9c2e6', '#a7a9b8'];
    for (let k = 0; k < 900; k++) { ctx.fillStyle = cols[Math.floor(r() * cols.length)]; ctx.beginPath(); ctx.ellipse(r() * S, r() * S, 1 + r() * 4, 1 + r() * 3, r() * 3, 0, 7); ctx.fill(); }
  });
}

export function makeMaterials() {
  const tex = { marble: marbleTex(), paver: paverTex(), grass: grassTex(), wood: woodTex(), terrazzo: terrazzoTex() };
  const M = {
    marble: new THREE.MeshStandardMaterial({ map: tex.marble, roughness: 0.16, metalness: 0.05, envMapIntensity: 1.1 }),
    paver: new THREE.MeshStandardMaterial({ map: tex.paver, roughness: 0.75 }),
    path: new THREE.MeshStandardMaterial({ color: 0xf1f0ee, roughness: 0.5 }),
    grass: new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 0.95 }),
    wood: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.55 }),
    terrazzo: new THREE.MeshStandardMaterial({ map: tex.terrazzo, roughness: 0.3 }),
    wall: new THREE.MeshStandardMaterial({ color: 0xf4f5f8, roughness: 0.62 }),        // أبيض لؤلؤي
    wallWarm: new THREE.MeshStandardMaterial({ color: 0xf6f1ea, roughness: 0.7 }),
    pearl: new THREE.MeshStandardMaterial({ color: 0xfbfbfd, roughness: 0.28, metalness: 0.15 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xf2f3f6, roughness: 0.85 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xc9ced8, roughness: 0.22, metalness: 0.9 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x3a3f4e, roughness: 0.35, metalness: 0.8 }),
    violet: new THREE.MeshStandardMaterial({ color: 0x7c74c9, roughness: 0.45, metalness: 0.2 }),
    sky: new THREE.MeshStandardMaterial({ color: 0x5cc6f2, roughness: 0.35, metalness: 0.2 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xcfeeff, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.2, depthWrite: false, envMapIntensity: 2.2, side: THREE.DoubleSide }),
    winGlass: new THREE.MeshStandardMaterial({ color: 0x6a84a8, roughness: 0.08, metalness: 0.7, envMapIntensity: 1.5 }),
    stripCyan: new THREE.MeshStandardMaterial({ color: 0x9ee8ff, emissive: 0x52d6ff, emissiveIntensity: 2.2, toneMapped: false }),
    stripWarm: new THREE.MeshStandardMaterial({ color: 0xffe3b8, emissive: 0xffc27a, emissiveIntensity: 1.6, toneMapped: false }),
    stripViolet: new THREE.MeshStandardMaterial({ color: 0xc8bfff, emissive: 0x9a8cff, emissiveIntensity: 2.0, toneMapped: false }),
    panelLight: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6ea, emissiveIntensity: 1.3 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f8f45, roughness: 0.8, flatShading: false }),
    leaf2: new THREE.MeshStandardMaterial({ color: 0x6aa851, roughness: 0.8 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x6b5241, roughness: 0.9 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x4a3a2e, roughness: 1 }),
    fabricViolet: new THREE.MeshStandardMaterial({ color: 0x8e86d6, roughness: 0.9, side: THREE.DoubleSide }),
    fabricWhite: new THREE.MeshStandardMaterial({ color: 0xf7f7fa, roughness: 0.9, side: THREE.DoubleSide }),
    water: new THREE.MeshStandardMaterial({ color: 0x5fc8f0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.85, envMapIntensity: 2 }),
    cushion: new THREE.MeshStandardMaterial({ color: 0x9aa7c7, roughness: 0.85 }),
    cushionViolet: new THREE.MeshStandardMaterial({ color: 0x8379c4, roughness: 0.85 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141821, roughness: 0.3, metalness: 0.4 }),
  };
  M.marble.map.repeat.set(1 / 3, 1 / 3);
  M.paver.map.repeat.set(1 / 3, 1 / 3);
  M.grass.map.repeat.set(1 / 4, 1 / 4);
  M.wood.map.repeat.set(1 / 2, 1 / 2);
  M.terrazzo.map.repeat.set(1 / 2.5, 1 / 2.5);
  return M;
}

// ---------------- هندسة ----------------
// صندوق بإحداثيات UV بالأمتار (لتكرار الخامات بشكل صحيح على الأسطح الكبيرة)
export function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
  }
  return g;
}
export function rbox(w, h, d, r = 0.04, seg = 2) { return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2)); }

// ---------------- الدمج ----------------
export class Batcher {
  constructor() { this.groups = new Map(); }
  add(geo, mat, pos, rot, scl, opts = {}) {
    const m = new THREE.Matrix4().compose(
      pos ?? new THREE.Vector3(), new THREE.Quaternion().setFromEuler(rot ?? new THREE.Euler()), scl ?? new THREE.Vector3(1, 1, 1));
    this.addMatrix(geo, mat, m, opts);
  }
  addMatrix(geo, mat, matrix, { cast = true, receive = true } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(matrix);
    const key = mat.uuid + (cast ? 'c' : '') + (receive ? 'r' : '');
    if (!this.groups.has(key)) this.groups.set(key, { mat, cast, receive, geos: [] });
    this.groups.get(key).geos.push(g);
  }
  build(parent) {
    for (const { mat, cast, receive, geos } of this.groups.values()) {
      const merged = mergeGeometries(geos, false);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast; mesh.receiveShadow = receive;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      if (mat.transparent) mesh.renderOrder = 1;
      parent.add(mesh);
    }
    this.groups.clear();
  }
}

// ---------------- التصادم (صناديق محورية) ----------------
export class Colliders {
  constructor() { this.boxes = []; }
  add(minX, maxX, minZ, maxZ, minY = 0, maxY = 4, tag = null) {
    const b = { minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), minY, maxY, active: true, tag };
    this.boxes.push(b); return b;
  }
  // دفع دائرة اللاعب خارج الصناديق
  resolve(p, r) {
    for (let it = 0; it < 3; it++) {
      for (const b of this.boxes) {
        if (!b.active || b.maxY < p.y + 0.45 || b.minY > p.y + 1.8) continue;
        const cx = THREE.MathUtils.clamp(p.x, b.minX, b.maxX), cz = THREE.MathUtils.clamp(p.z, b.minZ, b.maxZ);
        const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
          else {
            const pen = [p.x - b.minX + r, b.maxX - p.x + r, p.z - b.minZ + r, b.maxZ - p.z + r];
            const i = pen.indexOf(Math.min(...pen));
            if (i === 0) p.x = b.minX - r; else if (i === 1) p.x = b.maxX + r; else if (i === 2) p.z = b.minZ - r; else p.z = b.maxZ + r;
          }
        }
      }
    }
  }
  // تقاطع شعاع مع الصناديق (لمنع الكاميرا من اختراق الجدران)
  raycast(o, dir, maxT) {
    let best = maxT;
    for (const b of this.boxes) {
      if (!b.active || b.noCam) continue;
      let t0 = 0, t1 = best;
      const ax = [[o.x, dir.x, b.minX, b.maxX], [o.y, dir.y, b.minY, b.maxY], [o.z, dir.z, b.minZ, b.maxZ]];
      let ok = true;
      for (const [oo, d, mn, mx] of ax) {
        if (Math.abs(d) < 1e-6) { if (oo < mn || oo > mx) { ok = false; break; } continue; }
        let ta = (mn - oo) / d, tb = (mx - oo) / d; if (ta > tb) [ta, tb] = [tb, ta];
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 > 0.05 && t0 < best) best = t0;
    }
    return best;
  }
}

// ---------------- أشكال الخريطة المصغرة ----------------
export const mapShapes = [];
export function mapRect(minX, maxX, minZ, maxZ, color, kind = 'fill') { mapShapes.push({ minX, maxX, minZ, maxZ, color, kind }); }
export const mapLabels = [];
