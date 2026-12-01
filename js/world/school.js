// المبنى المدرسي: الساحة الأمامية، الواجهة، البهو، الممر، والواجهة المطلة على الساحة الداخلية
import * as THREE from 'three';
import { boxGeo, rbox, mapRect, mapLabels } from './kit.js';
import { signMesh, canvasTex, FONT } from './text.js';
import { AutoDoor, closedDoor } from './doors.js';
import { plant, tree } from './props.js';

export function buildSchool(world) {
  const { scene, B, C, M } = world;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // جدار محوري مع تصادم
  const wall = (x1, z1, x2, z2, h, t, mat, { y0 = 0, collide = true, cam = true, cast = true } = {}) => {
    const alongX = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
    const len = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const g = alongX ? boxGeo(len, h, t) : boxGeo(t, h, len);
    B.add(g, mat, V((x1 + x2) / 2, y0 + h / 2, (z1 + z2) / 2), null, null, { cast });
    if (collide) {
      const b = alongX ? C.add(x1, x2, z1 - t / 2, z1 + t / 2, y0, y0 + h) : C.add(x1 - t / 2, x1 + t / 2, z1, z2, y0, y0 + h);
      if (!cam) b.noCam = true;
      return b;
    }
  };
  const slab = (minX, maxX, minZ, maxZ, y, t, mat, opts = {}) => {
    B.add(boxGeo(maxX - minX, t, maxZ - minZ), mat, V((minX + maxX) / 2, y + t / 2, (minZ + maxZ) / 2), null, null, opts);
  };
  const strip = (minX, maxX, minZ, maxZ, y, mat, t = 0.05) => B.add(boxGeo(Math.max(maxX - minX, 0.04), t, Math.max(maxZ - minZ, 0.04)), mat, V((minX + maxX) / 2, y, (minZ + maxZ) / 2), null, null, { cast: false, receive: false });
  // أسقف تمنع الكاميرا من الخروج فوقها
  const ceil = (minX, maxX, minZ, maxZ, y, t = 0.5) => C.add(minX, maxX, minZ, maxZ, y, y + t);
  world.wall = wall; world.slab = slab; world.strip = strip; world.ceil = ceil;

  const H = 9.6;                 // ارتفاع المبنى
  // ================= الأرض المحيطة والساحة الأمامية =================
  slab(-80, 80, -90, 90, -0.12, 0.1, new THREE.MeshStandardMaterial({ color: 0xcfd6c4, roughness: 1 }), { cast: false });
  slab(-24, 24, 26, 46, -0.02, 0.02, M.paver, { cast: false });
  mapRect(-24, 24, 26, 46, '#3a4466');
  // ممر الدخول المضيء
  slab(-2.2, 2.2, 26, 46, 0.0, 0.03, M.path, { cast: false });
  for (const s of [-1, 1]) strip(s * 2.25 - 0.04, s * 2.25 + 0.04, 27, 46, 0.035, M.stripCyan, 0.02);
  // أحواض نباتات ومقاعد في الساحة الأمامية
  for (const s of [-1, 1]) {
    for (const z of [32, 39]) {
      B.add(rbox(5, 0.55, 2.2, 0.12), M.pearl, V(s * 8, 0.275, z));
      slab(s * 8 - 2.3, s * 8 + 2.3, z - 0.9, z + 0.9, 0.5, 0.06, M.grass, { cast: false });
      C.add(s * 8 - 2.5, s * 8 + 2.5, z - 1.1, z + 1.1, 0, 0.6);
      plant(world, s * 8 - 1.2, 0.56, z, 0.9); plant(world, s * 8 + 1.3, 0.56, z, 0.75);
    }
    tree(world, s * 18, 30, 1.15); tree(world, s * 20, 40, 1.0); tree(world, s * 13, 44, 0.9);
  }
  // سياج خارجي منخفض
  wall(-24, 46, 24, 46, 1.1, 0.25, M.pearl);
  wall(-24, 26, -24, 46, 1.1, 0.25, M.pearl); wall(24, 26, 24, 46, 1.1, 0.25, M.pearl);
  wall(-24, 26, -16, 26, 2.6, 0.3, M.pearl); wall(16, 26, 24, 26, 2.6, 0.3, M.pearl);

  // ================= الواجهة الأمامية =================
  const FZ = 26;
  wall(-16, FZ, -10, FZ, H, 0.5, M.pearl);
  wall(10, FZ, 16, FZ, H, 0.5, M.pearl);
  wall(-10, FZ, 10, FZ, H - 7.6, 0.5, M.pearl, { y0: 7.6 });
  // نوافذ داكنة على الأجزاء المصمتة
  for (const s of [-1, 1]) for (const y of [1.2, 5.0]) B.add(boxGeo(4.4, 2.6, 0.06), M.winGlass, V(s * 13, y + 1.3, FZ + 0.27));
  for (const s of [-1, 1]) strip(s * 15.8, s * 10.2, FZ + 0.3, FZ + 0.34, 4.25, M.stripCyan, 0.05);
  // جدار زجاجي بإطارات فضية
  for (let x = -10; x <= 10.01; x += 2.5) {
    if (Math.abs(x) < 1.7) B.add(rbox(0.12, 7.6 - 3.45, 0.22, 0.03), M.silver, V(x, 3.45 + (7.6 - 3.45) / 2, FZ));
    else B.add(rbox(0.12, 7.6, 0.22, 0.03), M.silver, V(x, 3.8, FZ));
  }
  B.add(rbox(20, 0.14, 0.24, 0.03), M.silver, V(0, 3.75, FZ));
  for (const [a, b] of [[-10, -1.6], [1.6, 10]]) {
    B.add(boxGeo(b - a, 7.5, 0.04), M.glass, V((a + b) / 2, 3.8, FZ), null, null, { cast: false });
    C.add(a, b, FZ - 0.15, FZ + 0.15, 0, 7.6);
  }
  B.add(boxGeo(3.2, 4.2, 0.04), M.glass, V(0, 3.3 + 2.15, FZ), null, null, { cast: false });
  world.doors.push(new AutoDoor(world, { cx: 0, cz: FZ, width: 3.2, height: 3.3, axis: 'x' }));
  // مظلة المدخل
  B.add(rbox(10.4, 0.32, 4, 0.1), M.pearl, V(0, 4.35, FZ + 2.0)); ceil(-5.2, 5.2, FZ, FZ + 4, 4.19, 0.32);
  strip(-5, 5, FZ + 3.95, FZ + 4.02, 4.3, M.stripCyan, 0.08);
  for (const s of [-1, 1]) { B.add(new THREE.CylinderGeometry(0.11, 0.11, 4.2, 20), M.silver, V(s * 4.7, 2.1, FZ + 3.6)); C.add(s * 4.7 - 0.15, s * 4.7 + 0.15, FZ + 3.45, FZ + 3.75, 0, 4.2); }
  for (let x = -4; x <= 4; x += 2) B.add(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24), M.panelLight, V(x, 4.18, FZ + 2), null, null, { cast: false });
  // اللوحة المضيئة الكبيرة
  const sign = signMesh('الثانوية الثانية بالمستقبل', 15.5, { size: 168, color: '#ffffff', glow: '#6fd8ff' });
  sign.position.set(0, 8.6, FZ + 0.29); scene.add(sign);
  const sub = signMesh('مدينة المستقبل', 5, { size: 150, weight: 500, color: '#dff6ff', glow: '#9a8cff' });
  sub.position.set(0, 4.85, FZ + 4.03); scene.add(sub);
  B.add(rbox(17, 1.7, 0.12, 0.05), new THREE.MeshStandardMaterial({ color: 0x1b2340, roughness: 0.3, metalness: 0.6 }), V(0, 8.6, FZ + 0.22));
  mapLabels.push({ x: 0, z: 30, t: 'المدخل' });

  // ================= البهو =================
  const LZ0 = 12, LZ1 = FZ, LX = 12, LH = 7.6;
  slab(-LX, LX, LZ0, LZ1, -0.02, 0.04, M.marble, { cast: false });
  mapRect(-LX, LX, LZ0, LZ1, '#5f6fa8');
  wall(-LX, LZ0, -LX, LZ1, LH, 0.4, M.wall); wall(LX, LZ0, LX, LZ1, LH, 0.4, M.wall);
  wall(-LX, LZ0, -2.6, LZ0, LH, 0.4, M.wall); wall(2.6, LZ0, LX, LZ0, LH, 0.4, M.wall);
  // فوق مدخل الممر: حافة البلاطة + ممر مفتوح للطابق الثاني
  wall(-2.6, LZ0, 2.6, LZ0, 0.4, 0.4, M.wall, { y0: 4.2 });
  wall(-2.6, LZ0, -1.5, LZ0, LH - 4.6, 0.4, M.wall, { y0: 4.6 }); wall(1.5, LZ0, 2.6, LZ0, LH - 4.6, 0.4, M.wall, { y0: 4.6 });
  // السقف مع منور زجاجي
  slab(-LX, LX, LZ0, 15, LH, 0.5, M.ceiling); slab(-LX, LX, 22, LZ1, LH, 0.5, M.ceiling);
  slab(-LX, -5, 15, 22, LH, 0.5, M.ceiling); slab(5, LX, 15, 22, LH, 0.5, M.ceiling);
  B.add(boxGeo(10, 0.05, 7), M.glass, V(0, LH + 0.3, 18.5), null, null, { cast: false });
  ceil(-LX, LX, LZ0, LZ1, LH);
  for (let x = -5; x <= 5; x += 2.5) B.add(boxGeo(0.1, 0.12, 7), M.silver, V(x, LH + 0.3, 18.5), null, null, { cast: false });
  // إضاءة مخفية في الجدران
  for (const s of [-1, 1]) strip(s * (LX - 0.22), s * (LX - 0.26), LZ0 + 0.3, LZ1 - 0.6, LH - 0.4, M.stripCyan, 0.06);
  for (const [a, b] of [[-LX + 0.3, -1.6], [1.6, LX - 0.3]]) strip(a, b, LZ0 + 0.22, LZ0 + 0.26, LH - 0.4, M.stripCyan, 0.06);
  for (const s of [-1, 1]) strip(s * (LX - 0.22), s * (LX - 0.26), LZ0 + 0.3, LZ1 - 0.6, 0.06, M.stripViolet, 0.04);
  // حلقة ضوء معلقة
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.06, 12, 96), M.stripCyan);
  ring.rotation.x = Math.PI / 2; ring.position.set(0, 5.9, 18.5); scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.04, 12, 80), M.stripViolet);
  ring2.rotation.x = Math.PI / 2; ring2.position.set(0, 5.6, 18.5); scene.add(ring2);
  world.anim.push((t) => { ring.position.y = 5.9 + Math.sin(t * 0.8) * 0.06; ring2.rotation.z = t * 0.2; });
  for (const a of [0, 2.1, 4.2]) B.add(new THREE.CylinderGeometry(0.008, 0.008, 1.7, 4), M.silver, V(Math.cos(a) * 2.4, 6.75, 18.5 + Math.sin(a) * 2.4), null, null, { cast: false });
  // شعار أرضي
  const emb = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.45, 96), new THREE.MeshStandardMaterial({ color: 0x9aa6c8, metalness: 0.9, roughness: 0.2 }));
  emb.rotation.x = -Math.PI / 2; emb.position.set(0, 0.025, 18.5); emb.receiveShadow = true; scene.add(emb);

  // شرفة الطابق الثاني (مرئية؛ الوصول في المرحلة الثانية)
  slab(-LX, LX, LZ0, 14.6, 4.2, 0.4, M.pearl); ceil(-LX, LX, LZ0, 14.6, 4.2, 0.4);
  strip(-LX + 0.2, LX - 0.2, 14.58, 14.64, 4.2, M.stripCyan, 0.05);
  world.L2 = 4.6;
  // درابزين زجاجي للشرفة مع فتحتين: للدرج (غربًا) ولمنصة المصعد (شرقًا)
  const rail = (x1, z1, x2, z2, y = 4.6) => {
    const alongX = Math.abs(x2 - x1) > Math.abs(z2 - z1), len = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    B.add(boxGeo(alongX ? len : 0.03, 1.0, alongX ? 0.03 : len), M.glass, V(cx, y + 0.5, cz), null, null, { cast: false });
    B.add(rbox(alongX ? len : 0.08, 0.06, alongX ? 0.08 : len, 0.02), M.silver, V(cx, y + 1.02, cz));
    const b = alongX ? C.add(x1, x2, cz - 0.08, cz + 0.08, y, y + 1.1) : C.add(cx - 0.08, cx + 0.08, z1, z2, y, y + 1.1); b.noCam = true;
  };
  world.rail = rail;
  rail(-9.8, 14.5, 7.4, 14.5); rail(9.6, 14.5, LX - 0.2, 14.5);

  // مكتب الاستقبال المنحني
  const desk = new THREE.Group();
  const arc = new THREE.Shape(); const R0 = 1.7, R1 = 2.25, a0 = -1.15, a1 = 1.15;
  arc.absarc(0, 0, R1, a0, a1, false); arc.absarc(0, 0, R0, a1, a0, true);
  const deskGeo = new THREE.ExtrudeGeometry(arc, { depth: 1.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, curveSegments: 32 });
  deskGeo.rotateX(-Math.PI / 2);
  const deskMesh = new THREE.Mesh(deskGeo, M.pearl); deskMesh.castShadow = deskMesh.receiveShadow = true;
  const topGeo = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absarc(0, 0, R1 + 0.08, a0 - 0.03, a1 + 0.03, false); s.absarc(0, 0, R0 - 0.06, a1 + 0.03, a0 - 0.03, true); return s; })(), { depth: 0.06, bevelEnabled: false, curveSegments: 32 });
  topGeo.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(topGeo, M.silver); top.position.y = 1.08; top.castShadow = true;
  const glowGeo = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absarc(0, 0, R1 + 0.01, a0, a1, false); s.absarc(0, 0, R1 - 0.01, a1, a0, true); return s; })(), { depth: 0.05, bevelEnabled: false, curveSegments: 32 });
  glowGeo.rotateX(-Math.PI / 2);
  const gl = new THREE.Mesh(glowGeo, M.stripViolet); gl.position.y = 0.55;
  desk.add(deskMesh, top, gl);
  desk.position.set(7.2, 0, 19.5); desk.rotation.y = Math.PI; scene.add(desk);
  C.add(4.9, 7.4, 17.4, 21.6, 0, 1.1);
  // شاشة الاستقبال خلف المكتب
  const deskScreen = screenMesh(world, 3.2, 1.8, 'reception'); deskScreen.position.set(11.75, 2.7, 19.5); deskScreen.rotation.y = -Math.PI / 2; scene.add(deskScreen);

  // شاشة المعلومات الكبيرة
  const info = screenMesh(world, 3.8, 2.15, 'info'); info.position.set(-6.2, 2.15, LZ0 + 0.26); scene.add(info);

  // جلسة انتظار
  const sofa = (x, z, ry, len = 2.4) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(rbox(len, 0.42, 0.9, 0.12), M.cushion); base.position.y = 0.25;
    const back = new THREE.Mesh(rbox(len, 0.55, 0.22, 0.1), M.cushion); back.position.set(0, 0.68, -0.36);
    const leg = new THREE.Mesh(rbox(len - 0.1, 0.06, 0.8, 0.02), M.silver); leg.position.y = 0.05;
    g.add(base, back, leg); g.position.set(x, 0, z); g.rotation.y = ry;
    g.updateMatrixWorld(true);
    g.traverse(o => { if (o.isMesh) B.addMatrix(o.geometry, o.material, o.matrixWorld); });
    const hw = (ry % Math.PI === 0) ? len / 2 : 0.5, hd = (ry % Math.PI === 0) ? 0.5 : len / 2;
    C.add(x - hw, x + hw, z - hd, z + hd, 0, 1.0);
  };
  sofa(-6, 21.8, Math.PI); sofa(-6, 16.4, 0); sofa(-8.7, 19.1, Math.PI / 2, 2.0);
  B.add(new THREE.CylinderGeometry(0.75, 0.75, 0.05, 40), M.silver, V(-6, 0.42, 19.1));
  B.add(new THREE.CylinderGeometry(0.1, 0.14, 0.4, 16), M.silver, V(-6, 0.2, 19.1));
  C.add(-6.7, -5.3, 18.4, 19.8, 0, 0.5);
  B.add(new THREE.CylinderGeometry(2.3, 2.3, 0.015, 48), M.cushionViolet, V(-6.4, 0.01, 19.1), null, null, { cast: false });
  for (const p of [[-8.6, 13.1], [6.2, 13.1], [-8.6, 25.1], [11, 25]]) { plant(world, p[0], 0, p[1], 1.1); C.add(p[0] - 0.45, p[0] + 0.45, p[1] - 0.45, p[1] + 0.45, 0, 1); }
  mapLabels.push({ x: 0, z: 18.5, t: 'البهو' });

  // ================= الممر =================
  const CZ0 = -2, CZ1 = LZ0, CX = 2.6, CH = 4.2;
  slab(-CX, CX, CZ0, CZ1, -0.02, 0.04, M.marble, { cast: false });
  mapRect(-CX, CX, CZ0, CZ1, '#5f6fa8');
  // جدران الممر بفتحات أبواب الغرف (عرض 1.8م)
  const DW = 0.9, DH = 3.0;
  for (const sx of [-CX, CX]) {
    let z0 = CZ0;
    for (const dz of [3.0, 8.2]) { wall(sx, z0, sx, dz - DW, CH, 0.3, M.wall); wall(sx, dz - DW, sx, dz + DW, CH - DH, 0.3, M.wall, { y0: DH }); z0 = dz + DW; }
    wall(sx, z0, sx, CZ1, CH, 0.3, M.wall);
  }
  // سقف الطابق الأرضي = أرضية الطابق الثاني
  slab(-16, 16, CZ0, CZ1, CH, 0.4, M.ceiling); ceil(-16, 16, CZ0, CZ1, CH, 0.4);
  strip(-0.5, 0.5, CZ0 + 0.3, CZ1 - 0.2, CH - 0.04, M.panelLight, 0.04);
  for (const s of [-1, 1]) {
    strip(s * (CX - 0.16), s * (CX - 0.2), CZ0 + 0.2, CZ1, 0.08, M.stripCyan, 0.03);
    strip(s * (CX - 0.16), s * (CX - 0.2), CZ0 + 0.2, CZ1, CH - 0.25, M.stripViolet, 0.04);
  }
  const rooms = [['مكتب المديرة', -1, 8.2], ['المختبر العلمي', 1, 8.2], ['المكتبة الرقمية', -1, 3.0], ['ورشة الروبوتات', 1, 3.0]];
  for (const [name, side, z] of rooms) {
    const lab = signMesh(name, 1.9, { w: 1024, h: 200, size: 108, color: '#ffffff', glow: '#6fd8ff', bg: 'rgba(20,28,52,0.85)' });
    lab.position.set(side * (CX - 0.17), 3.55, z); lab.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(lab);
    world.doors.push(new AutoDoor(world, { cx: side * CX, cz: z, width: 1.8, height: DH, axis: 'z' }));
  }
  // لوحات جدارية رقمية في الممر
  const holo = screenMesh(world, 1.8, 1.1, 'corridor');
  holo.position.set(-CX + 0.17, 2.0, 5.6); holo.rotation.y = Math.PI / 2; scene.add(holo);
  const holo2 = screenMesh(world, 1.8, 1.1, 'courtyardHint');
  holo2.position.set(CX - 0.17, 2.0, 5.6); holo2.rotation.y = -Math.PI / 2; scene.add(holo2);
  mapLabels.push({ x: 0, z: 5, t: 'الممر' });

  // ================= الواجهة الشمالية المطلة على الساحة =================
  const NZ = -2;
  wall(-16, NZ, -CX, NZ, H, 0.5, M.pearl); wall(CX, NZ, 16, NZ, H, 0.5, M.pearl);
  wall(-CX, NZ, CX, NZ, 0.4, 0.5, M.pearl, { y0: CH });
  wall(-CX, NZ, CX, NZ, H - 7.8, 0.5, M.pearl, { y0: 7.8 });
  for (const s of [-1, 1]) { B.add(boxGeo(1.2, 3.2, 0.04), M.glass, V(s * 2.0, 4.6 + 1.6, NZ), null, null, { cast: false }); C.add(s > 0 ? 1.4 : -CX, s > 0 ? CX : -1.4, NZ - 0.15, NZ + 0.15, 4.6, 7.8); }
  world.doors.push(new AutoDoor(world, { cx: 0, cz: NZ, width: 2.8, height: 3.2, axis: 'x', y0: 4.6 }));
  B.add(boxGeo(1.2, CH, 0.04), M.glass, V(-2.0, CH / 2, NZ), null, null, { cast: false });
  B.add(boxGeo(1.2, CH, 0.04), M.glass, V(2.0, CH / 2, NZ), null, null, { cast: false });
  C.add(-CX, -1.4, NZ - 0.15, NZ + 0.15, 0, CH); C.add(1.4, CX, NZ - 0.15, NZ + 0.15, 0, CH);
  B.add(boxGeo(2.8, CH - 3.2, 0.04), M.glass, V(0, 3.2 + (CH - 3.2) / 2, NZ), null, null, { cast: false });
  world.doors.push(new AutoDoor(world, { cx: 0, cz: NZ, width: 2.8, height: 3.2, axis: 'x' }));
  for (const s of [-1, 1]) for (const y of [1.0, 5.2]) {
    B.add(boxGeo(11.6, 2.4, 0.06), M.winGlass, V(s * 9.3, y + 1.2, NZ - 0.27));
    for (let x = 3.6; x < 15.5; x += 2.3) B.add(boxGeo(0.08, 2.4, 0.1), M.silver, V(s * x, y + 1.2, NZ - 0.3));
  }
  strip(-16, 16, NZ - 0.3, NZ - 0.34, H - 0.3, M.stripCyan, 0.06);
  strip(-16, 16, NZ - 0.3, NZ - 0.34, 4.55, M.stripViolet, 0.05);
  const yard = signMesh('الساحة المدرسية', 4.2, { w: 1024, h: 160, size: 100, color: '#ffffff', glow: '#6fd8ff' });
  yard.position.set(0, 8.7, NZ - 0.3); yard.rotation.y = Math.PI; scene.add(yard);
  const yardIn = signMesh('إلى الساحة والمقصف', 2.6, { w: 1024, h: 160, size: 96, color: '#ffffff', glow: '#6fd8ff' });
  yardIn.position.set(0, 3.7, NZ + 0.05); scene.add(yardIn);

  // كتلة المبنى (جوانب وسقف)
  wall(-16, NZ, -16, FZ, H, 0.5, M.pearl); wall(16, NZ, 16, FZ, H, 0.5, M.pearl);
  slab(-16, 16, NZ, LZ0, H - 0.1, 0.4, M.pearl);
  slab(-16, -LX, LZ0, FZ, H - 0.1, 0.4, M.pearl); slab(LX, 16, LZ0, FZ, H - 0.1, 0.4, M.pearl);
  // جوانب البهو المصمتة (مساحات خلفية) — تصادم
  C.add(-16, -LX - 0.2, LZ0, FZ, 0, H); C.add(LX + 0.2, 16, LZ0, FZ, 0, H);
  for (const s of [-1, 1]) {
    for (const z of [3, 12, 21]) B.add(boxGeo(0.06, 5.5, 6.5), M.winGlass, V(s * 16.27, 4.4, z));
    strip(s * 16.27, s * 16.31, NZ, FZ, H - 0.3, M.stripCyan, 0.06);
  }
  mapRect(-16, 16, NZ, FZ, '#2a3150', 'base');
}

// ---------------- شاشات رقمية بمحتوى عربي ----------------
export function screenMesh(world, w, h, kind) {
  const tex = canvasTex(1024, Math.round(1024 * h / w), (ctx, W, Hh) => {
    const g = ctx.createLinearGradient(0, 0, W, Hh);
    g.addColorStop(0, '#0f1a3a'); g.addColorStop(1, '#261a4f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    ctx.strokeStyle = 'rgba(110,210,255,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, W - 20, Hh - 20);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    const line = (t, y, s, wgt = 700, c = '#fff') => { ctx.font = `${wgt} ${s}px ${FONT}`; ctx.fillStyle = c; ctx.fillText(t, W / 2, y); };
    if (kind === 'info') {
      line('أهلًا بكِ في مدرسة المستقبل', Hh * 0.2, 64);
      line('الفصل: ثاني ثانوي 3', Hh * 0.36, 46, 500, '#9fe3ff');
      const items = [['مكتب المديرة • المختبر • المكتبة • الورشة', 'الأرضي'], ['فصول ثاني ثانوي 1 • 2 • 3', 'الطابق الثاني'], ['الساحة والمقصف', 'نهاية الممر']];
      items.forEach(([a, b], i) => { const y = Hh * (0.55 + i * 0.13); ctx.font = `700 40px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText(a, W * 0.88, y); ctx.textAlign = 'left'; ctx.fillStyle = '#b9b0ff'; ctx.font = `500 36px ${FONT}`; ctx.fillText(b, W * 0.12, y); });
    } else if (kind === 'reception') {
      line('الاستقبال', Hh * 0.3, 80);
      line('الثانوية الثانية بالمستقبل', Hh * 0.55, 48, 500, '#9fe3ff');
      line('نسعد بخدمتكِ', Hh * 0.78, 44, 500, '#d6d0ff');
    } else if (kind === 'corridor') {
      line('الطابق الأرضي', Hh * 0.35, 76);
      line('المديرة • المختبر • المكتبة • الورشة', Hh * 0.62, 44, 500, '#9fe3ff');
    } else if (kind === 'courtyardHint') {
      line('الساحة والمقصف', Hh * 0.35, 76);
      line('تابعي الممر للأمام', Hh * 0.62, 50, 500, '#9fe3ff');
    } else if (kind === 'yard') {
      line('ساحة المستقبل', Hh * 0.3, 80);
      line('المقصف أمامكِ مباشرة', Hh * 0.55, 52, 500, '#9fe3ff');
      line('وجبات صحية • مشروبات منعشة', Hh * 0.78, 42, 500, '#d6d0ff');
    }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const g = new THREE.Group(); g.add(m);
  const frame = new THREE.Mesh(rbox(w + 0.1, h + 0.1, 0.06, 0.03), world.M.darkMetal); frame.position.z = -0.04; g.add(frame);
  return g;
}
