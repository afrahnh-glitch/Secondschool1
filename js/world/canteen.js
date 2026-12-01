// المقصف المدرسي: مبنى زجاجي قابل للدخول، كاونتر، ثلاجات، أرفف، قائمة عربية مضيئة
import * as THREE from 'three';
import { boxGeo, rbox, mapRect, mapLabels } from './kit.js';
import { signMesh, canvasTex, FONT } from './text.js';
import { AutoDoor } from './doors.js';
import { chair, plant } from './props.js';

export const MENU = [
  { id: 'sandwich', name: 'ساندويتش جبنة', note: 'خبز بر طازج', color: '#f2c27b' },
  { id: 'zaatar', name: 'فطيرة زعتر', note: 'مخبوزة اليوم', color: '#9cc46b' },
  { id: 'fruit', name: 'سلطة فواكه', note: 'فواكه موسمية', color: '#ff8a8a' },
  { id: 'juice', name: 'عصير برتقال', note: 'طبيعي ١٠٠٪', color: '#ffb347' },
  { id: 'yogurt', name: 'زبادي بالتوت', note: 'خفيف ومنعش', color: '#c9a7ff' },
  { id: 'water', name: 'ماء', note: 'بارد', color: '#7fd4ff' },
];

export function buildCanteen(world) {
  const { scene, B, C, M, slab, strip, wall } = world;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const X = 7, ZF = -24, ZB = -35, HT = 4.6;

  slab(-X, X, ZB, ZF, 0.0, 0.03, M.terrazzo, { cast: false });
  mapRect(-X, X, ZB, ZF, '#b48cff');
  mapLabels.push({ x: 0, z: -29.5, t: 'المقصف' });

  const cladA = new THREE.MeshStandardMaterial({ color: 0xf7f6fb, roughness: 0.4, metalness: 0.1 });
  // الجدران
  wall(-X, ZB, X, ZB, HT, 0.35, cladA);
  wall(-X, ZB, -X, ZF, HT, 0.35, cladA); wall(X, ZB, X, ZF, HT, 0.35, cladA);
  // نوافذ جانبية
  for (const s of [-1, 1]) {
    B.add(boxGeo(0.05, 1.4, 7), M.winGlass, V(s * (X + 0.19), 2.3, -29.5));
    strip(s * (X + 0.19), s * (X + 0.22), ZB, ZF, 4.0, M.stripViolet, 0.06);
  }
  // الواجهة الزجاجية
  for (const [a, b] of [[-X, -1.5], [1.5, X]]) {
    B.add(boxGeo(b - a, 3.6, 0.04), M.glass, V((a + b) / 2, 1.8, ZF), null, null, { cast: false });
    C.add(a, b, ZF - 0.15, ZF + 0.15, 0, 3.6);
    for (let x = a; x <= b + 0.01; x += (b - a) / 2) B.add(rbox(0.1, 3.6, 0.16, 0.03), M.silver, V(x, 1.8, ZF));
  }
  B.add(rbox(14.2, 1.0, 0.4, 0.05), cladA, V(0, 4.1, ZF));
  world.doors.push(new AutoDoor(world, { cx: 0, cz: ZF, width: 3.0, height: 3.4, axis: 'x' }));
  B.add(boxGeo(3.0, 0.2, 0.04), M.glass, V(0, 3.5, ZF), null, null, { cast: false });

  // السقف + مظلة أمامية بإضاءة سفلية
  slab(-X - 0.4, X + 0.4, ZB - 0.4, ZF + 2.6, HT, 0.32, M.pearl); world.ceil(-X - 0.4, X + 0.4, ZB - 0.4, ZF + 2.6, HT, 0.32);
  B.add(boxGeo(14.9, 0.12, 0.12), M.silver, V(0, HT + 0.16, ZF + 2.62));
  strip(-X, X, ZF + 2.55, ZF + 2.6, HT - 0.03, M.stripCyan, 0.05);
  for (let x = -5; x <= 5; x += 2.5) B.add(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 20), M.panelLight, V(x, HT - 0.02, ZF + 1.3), null, null, { cast: false });
  // لافتة «المقصف» المضيئة
  B.add(rbox(8.6, 1.5, 0.3, 0.12), new THREE.MeshStandardMaterial({ color: 0x1b2340, roughness: 0.3, metalness: 0.6 }), V(0, HT + 1.05, ZF + 1.4));
  const sign = signMesh('المقصف', 7.2, { w: 1536, h: 320, size: 230, color: '#ffffff', glow: '#ffcf8a', sub: 'وجبات صحية • مشروبات منعشة', subSize: 64 });
  sign.position.set(0, HT + 1.05, ZF + 1.57); scene.add(sign);
  strip(-4.3, 4.3, ZF + 1.55, ZF + 1.6, HT + 0.27, M.stripWarm, 0.06);

  // ===== الداخل =====
  const IZ = ZB + 0.2;
  // سقف داخلي بألواح إضاءة
  for (const x of [-4, 0, 4]) for (const z of [-27, -32]) B.add(rbox(2.2, 0.04, 1.2, 0.02), M.panelLight, V(x, HT - 0.02, z), null, null, { cast: false });
  // الكاونتر
  const CZ = -30.0;
  B.add(rbox(9, 1.0, 0.85, 0.06), M.pearl, V(0, 0.5, CZ));
  B.add(rbox(9.2, 0.07, 1.0, 0.03), new THREE.MeshStandardMaterial({ color: 0xd9dce6, roughness: 0.1, metalness: 0.3 }), V(0, 1.03, CZ));
  strip(-4.5, 4.5, CZ + 0.43, CZ + 0.46, 0.15, M.stripWarm, 0.05);
  B.add(boxGeo(9, 0.3, 0.02), M.violet, V(0, 0.62, CZ + 0.43));
  C.add(-4.6, 4.6, CZ - 0.5, CZ + 0.5, 0, 1.1);
  // خزانة جانبية تغلق الممر خلف الكاونتر
  for (const s of [-1, 1]) { B.add(rbox(2.4, 1.0, 0.7, 0.05), M.pearl, V(s * 5.8, 0.5, CZ - 0.2)); C.add(s * 4.6, s * 7, CZ - 0.6, CZ + 0.2, 0, 1.1); }
  // واجهة عرض زجاجية للساندويتشات
  B.add(rbox(3.2, 0.5, 0.7, 0.03), M.glass, V(-2.4, 1.32, CZ), null, null, { cast: false });
  B.add(rbox(3.2, 0.03, 0.7, 0.01), M.silver, V(-2.4, 1.58, CZ));
  B.add(rbox(3.0, 0.03, 0.6, 0.01), M.stripWarm, V(-2.4, 1.56, CZ), null, null, { cast: false });
  for (let i = 0; i < 6; i++) {
    const item = foodMesh(i % 2 ? 'sandwich' : 'zaatar'); item.position.set(-3.6 + i * 0.48, 1.12, CZ + (i % 2 ? 0.1 : -0.12)); item.scale.setScalar(0.9);
    scene.add(item);
  }
  // جهاز الدفع
  B.add(rbox(0.35, 0.03, 0.26, 0.02), M.darkMetal, V(2.4, 1.08, CZ));
  const pos = new THREE.Mesh(rbox(0.32, 0.22, 0.02, 0.01), new THREE.MeshBasicMaterial({ map: canvasTex(256, 180, (ctx, w, h) => { ctx.fillStyle = '#16204a'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#7fe0ff'; ctx.font = `700 46px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('أهلًا!', w / 2, h / 2 + 15); }), toneMapped: false }));
  pos.position.set(2.4, 1.24, CZ + 0.05); pos.rotation.x = -0.4; scene.add(pos);
  // صينية الاستلام
  B.add(rbox(0.6, 0.03, 0.4, 0.02), M.silver, V(0.4, 1.08, CZ + 0.18));

  // لوحة القائمة المضيئة على الجدار الخلفي
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.9), new THREE.MeshBasicMaterial({ map: menuTexture(), toneMapped: false }));
  menu.position.set(0, 3.15, IZ + 0.05); scene.add(menu);
  B.add(rbox(6.6, 2.1, 0.08, 0.05), M.darkMetal, V(0, 3.15, IZ));

  // ثلاجات المشروبات
  for (const fxp of [2.6, 4.6]) fridge(world, fxp, IZ + 0.45);
  C.add(1.5, 6.9, ZB, IZ + 0.95, 0, 2.3);
  // أرفف الوجبات الخفيفة
  shelves(world, -4.4, IZ + 0.3);
  C.add(-6.9, -1.9, ZB, IZ + 0.75, 0, 2.3);
  // طاولات جلوس داخلية (كل كرسي مقعد يمكن الجلوس عليه)
  const seats = (world.seats ??= []);
  for (const s of [-1, 1]) {
    const tx = s * 4.8, tz = -26.4;
    B.add(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 32), M.wood, V(tx, 0.76, tz));
    B.add(new THREE.CylinderGeometry(0.05, 0.22, 0.74, 16), M.silver, V(tx, 0.37, tz));
    for (const a of [0.6, 2.2, 3.8, 5.4]) {
      const cx = tx + Math.cos(a) * 0.95, cz = tz + Math.sin(a) * 0.95;
      chair(world, cx, cz, -a - Math.PI / 2, M.cushionViolet);
      seats.push({ x: cx, z: cz, yaw: -a - Math.PI / 2, tx, tz, top: 0.79, taken: false });
    }
    C.add(tx - 0.7, tx + 0.7, tz - 0.7, tz + 0.7, 0, 0.8);
    plant(world, s * 6.4, 0.03, -24.8, 0.7);
  }
  // مصباحان معلقان دافئان
  for (const s of [-1, 1]) {
    const pend = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.stripWarm);
    pend.rotation.x = Math.PI; pend.position.set(s * 4.8, 2.9, -26.4); scene.add(pend);
    B.add(new THREE.CylinderGeometry(0.006, 0.006, 1.7, 4), M.darkMetal, V(s * 4.8, 3.75, -26.4), null, null, { cast: false });
  }
  const light = new THREE.PointLight(0xffd9a8, 14, 16, 1.6); light.position.set(0, 3.7, -28.5); scene.add(light);

  world.canteen = {
    counter: new THREE.Vector3(0, 0, CZ + 1.45),
    zoneRadius: 2.4,
    trayPos: new THREE.Vector3(0.4, 1.12, CZ + 0.18),
    sellerPos: new THREE.Vector3(0, 0, CZ - 1.0),
    inside: (p) => p.x > -X && p.x < X && p.z > ZB && p.z < ZF,
    seats,
  };
}

function fridge(world, x, z) {
  const { B, M, scene } = world;
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  B.add(rbox(1.9, 2.3, 0.9, 0.05), M.silver, V(x, 1.15, z));
  B.add(rbox(1.7, 1.9, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: 0xeaf6ff, emissive: 0xbfe9ff, emissiveIntensity: 0.9 }), V(x, 1.2, z + 0.4), null, null, { cast: false });
  // زجاجات ملونة (InstancedMesh)
  const cols = [0xff9f43, 0x7fd4ff, 0xff6b81, 0x9be15d, 0xc9a7ff, 0xffe066];
  const bottle = new THREE.CylinderGeometry(0.045, 0.045, 0.26, 10);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1 });
  const im = new THREE.InstancedMesh(bottle, mat, 4 * 11);
  const m = new THREE.Matrix4(); let i = 0;
  for (let row = 0; row < 4; row++) for (let k = 0; k < 11; k++) {
    m.makeTranslation(x - 0.75 + k * 0.15, 0.55 + row * 0.45, z + 0.47);
    im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(cols[(row * 2 + k) % cols.length])); i++;
  }
  scene.add(im);
  for (let row = 0; row < 4; row++) B.add(boxGeo(1.7, 0.02, 0.1), M.glass, V(x, 0.41 + row * 0.45, z + 0.47), null, null, { cast: false });
  // حافة زجاجية أمامية
  const door = new THREE.Mesh(boxGeo(1.75, 1.95, 0.02), M.glass); door.position.set(x, 1.2, z + 0.56); door.renderOrder = 1; scene.add(door);
  B.add(rbox(0.04, 0.8, 0.05, 0.01), M.darkMetal, V(x, 1.3, z + 0.6));
}

function shelves(world, x, z) {
  const { B, M, scene } = world;
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  for (let k = 0; k < 5; k++) B.add(rbox(4.6, 0.05, 0.5, 0.02), M.pearl, V(x, 0.3 + k * 0.48, z));
  for (const s of [-1, 1]) B.add(rbox(0.06, 2.3, 0.5, 0.02), M.silver, V(x + s * 2.3, 1.15, z));
  const cols = [0xff6b6b, 0xffd166, 0x06d6a0, 0x4cc9f0, 0xb388ff, 0xf4a261];
  const snack = rbox(0.22, 0.3, 0.1, 0.03, 2);
  const im = new THREE.InstancedMesh(snack, new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.15 }), 4 * 16);
  const m = new THREE.Matrix4(); let i = 0;
  for (let row = 0; row < 4; row++) for (let k = 0; k < 16; k++) {
    m.makeRotationY((k % 3 - 1) * 0.06).setPosition(x - 2.05 + k * 0.27, 0.49 + row * 0.48, z + (k % 2) * 0.08);
    im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(cols[(row + Math.floor(k / 4)) % cols.length])); i++;
  }
  im.castShadow = true; scene.add(im);
}

function menuTexture() {
  return canvasTex(2048, 608, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#141c3d'); g.addColorStop(1, '#2a1d52');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = `800 96px ${FONT}`;
    ctx.fillText('قائمة اليوم', W / 2, 120);
    ctx.fillStyle = 'rgba(255,207,138,0.9)'; ctx.fillRect(W / 2 - 160, 150, 320, 6);
    MENU.forEach((it, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const cx = W - 340 - col * 680, cy = 290 + row * 190;
      ctx.fillStyle = it.color; ctx.beginPath(); ctx.arc(cx + 230, cy - 18, 34, 0, 7); ctx.fill();
      ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = `700 64px ${FONT}`; ctx.fillText(it.name, cx + 170, cy);
      ctx.fillStyle = '#b8c6ff'; ctx.font = `500 42px ${FONT}`; ctx.fillText(it.note, cx + 170, cy + 56);
    });
  });
}

// مجسمات الوجبات (تظهر في الكاونتر وفي يد رزان)
export function foodMesh(id) {
  const g = new THREE.Group();
  const S = (c, r = 0.5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  if (id === 'sandwich') {
    const bread = rbox(0.2, 0.045, 0.13, 0.02, 2);
    const a = new THREE.Mesh(bread, S(0xe2b06a)); a.position.y = 0.02;
    const b = new THREE.Mesh(bread, S(0xe9bd7a)); b.position.y = 0.085;
    const l = new THREE.Mesh(rbox(0.21, 0.015, 0.14, 0.006, 1), S(0x7cc35a)); l.position.y = 0.05;
    const c = new THREE.Mesh(rbox(0.19, 0.012, 0.12, 0.004, 1), S(0xffd966)); c.position.y = 0.063;
    g.add(a, b, l, c);
  } else if (id === 'zaatar') {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.105, 0.03, 28), S(0xd9a35f)); p.position.y = 0.015;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.006, 28), S(0x6c8a3a, 0.9)); t.position.y = 0.032;
    g.add(p, t);
  } else if (id === 'fruit') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.1, 24, 1, true), S(0xffffff, 0.1)); cup.position.y = 0.05;
    cup.material.transparent = true; cup.material.opacity = 0.5; cup.material.side = THREE.DoubleSide;
    g.add(cup);
    const fc = [0xff5d5d, 0xffb347, 0x9be15d, 0xc9a7ff, 0xffe066];
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), S(fc[i % 5], 0.35)); f.position.set(Math.cos(i * 2.4) * 0.035, 0.07 + (i % 3) * 0.016, Math.sin(i * 2.4) * 0.035); g.add(f); }
  } else if (id === 'juice' || id === 'water') {
    const col = id === 'juice' ? 0xff9f1c : 0x9fe3ff;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.17, 20), S(col, 0.15, 0.1)); body.position.y = 0.085;
    if (id === 'water') { body.material.transparent = true; body.material.opacity = 0.7; }
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.04, 0.05, 20), S(col, 0.15)); neck.position.y = 0.195;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.025, 16), S(id === 'juice' ? 0x2f9e44 : 0x2b6cb0, 0.4)); cap.position.y = 0.23;
    const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.0425, 0.06, 20, 1, true), S(0xffffff, 0.6)); lbl.position.y = 0.09;
    g.add(body, neck, cap, lbl);
  } else if (id === 'yogurt') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.09, 24), S(0xf6f2ff, 0.4)); cup.position.y = 0.045;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.01, 24), S(0xb388ff, 0.3, 0.5)); lid.position.y = 0.095;
    g.add(cup, lid);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
