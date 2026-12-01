// المرحلة الثانية: الفصل، المختبر، المكتبة، الورشة، الطابق الثاني (ممر علوي، مكتب المديرة، شرفة)، والدرج
import * as THREE from 'three';
import { boxGeo, rbox, mapRect, mapLabels } from './kit.js';
import { signMesh, canvasTex, FONT } from './text.js';
import { AutoDoor, closedDoor } from './doors.js';
import { plant, chair } from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildRooms(world) {
  const { scene, B, C, M, wall, slab, strip, ceil, rail } = world;
  const L2 = world.L2 = 4.6;
  const R = world.rooms = {};

  // ---------- خامات إضافية ----------
  const wood2 = M.wood, techFloor = new THREE.MeshStandardMaterial({ color: 0x2f3650, roughness: 0.55, metalness: 0.3 });
  const deskTop = new THREE.MeshStandardMaterial({ color: 0xf3f4f8, roughness: 0.3 });
  const glow = (c, i = 1.6) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, toneMapped: false });

  // ---------- جدران فاصلة ----------
  for (const s of [-1, 1]) {
    wall(s * 2.6, 5, s * 16, 5, 4.2, 0.3, M.wall);                // بين الغرفتين في كل جناح
    wall(s * 12, 12, s * 16, 12, 9.6, 0.4, M.wall);                // جدار جنوبي للغرف الخلفية
  }
  // نوافذ داخلية مضيئة على الجدران الخارجية (x=±16)
  const winTex = canvasTex(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fd3ff'); g.addColorStop(0.65, '#e6f3ff'); g.addColorStop(1, '#bfe0b0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(80,140,90,.55)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(30 + i * 60, h * 0.78, 34 + (i % 3) * 8, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(w / 2 - 3, 0, 6, h); ctx.fillRect(0, h / 2 - 3, w, 6);
  });
  const winMat = new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false });
  const innerWindow = (x, z, y, w, h, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), winMat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    B.add(rbox(ry === 0 || Math.abs(ry) === Math.PI ? w + 0.12 : 0.08, h + 0.12, ry === 0 || Math.abs(ry) === Math.PI ? 0.08 : w + 0.12, 0.02), M.silver, V(x - Math.sin(ry) * 0.04, y, z - Math.cos(ry) * 0.04));
  };

  const ceilingLights = (x0, x1, z0, z1, y = 4.18) => {
    for (let x = x0 + 2; x < x1 - 1; x += 3.2) for (let z = z0 + 1.6; z < z1 - 1; z += 2.6)
      B.add(rbox(1.6, 0.04, 0.7, 0.02), M.panelLight, V(x, y, z), null, null, { cast: false });
  };

  // ======================================================
  // 1) مكتب المديرة — الطابق الأرضي (x -16..-2.6 , z 5..12)
  // ======================================================
  {
    const oy = 0;
    slab(-15.8, -2.75, 5.15, 11.8, oy, 0.025, M.wood, { cast: false });
    mapRect(-16, -2.6, 5, 12, '#ffcf8a'); mapLabels.push({ x: -9.3, z: 8.5, t: 'مكتب المديرة' });
    ceilingLights(-16, -2.6, 5, 12);
    for (const z of [6.6, 10.2]) innerWindow(-15.74, z, 2.2, 2.6, 1.9, Math.PI / 2);
    // مكتب تنفيذي (المديرة تجلس خلفه وتواجه الباب)
    const dx = -12.4, dz = 8.2;
    B.add(rbox(1.0, 0.07, 2.4, 0.03), M.wood, V(dx, oy + 0.78, dz));
    B.add(rbox(0.9, 0.74, 2.3, 0.04), M.pearl, V(dx - 0.05, oy + 0.39, dz));
    B.add(boxGeo(0.02, 0.06, 2.2), M.stripWarm, V(dx + 0.42, oy + 0.6, dz), null, null, { cast: false });
    B.add(rbox(0.04, 0.4, 0.62, 0.02), M.black, V(dx - 0.2, oy + 1.05, dz - 0.5), new THREE.Euler(0, 0, 0.1));
    B.add(rbox(0.3, 0.04, 0.4, 0.01), M.silver, V(dx + 0.1, oy + 0.83, dz + 0.5));
    C.add(dx - 0.55, dx + 0.55, dz - 1.25, dz + 1.25, oy, oy + 1);
    const ec = new THREE.Group();
    const seat = new THREE.Mesh(rbox(0.6, 0.12, 0.6, 0.05), M.black); seat.position.y = 0.5;
    const back = new THREE.Mesh(rbox(0.6, 0.8, 0.12, 0.06), M.black); back.position.set(0, 0.95, -0.28);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 8), M.silver); leg.position.y = 0.25;
    const ft = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20), M.silver); ft.position.y = 0.03;
    ec.add(seat, back, leg, ft); ec.position.set(dx - 0.95, oy, dz); ec.rotation.y = Math.PI / 2; ec.updateMatrixWorld(true);
    ec.traverse(o => { if (o.isMesh) B.addMatrix(o.geometry, o.material, o.matrixWorld); });
    R.principalSpot = V(dx - 0.95, oy, dz); R.principalYaw = Math.PI / 2;
    const plate = signMesh('المديرة هيفاء', 0.9, { w: 1024, h: 220, size: 120, color: '#ffffff', glow: '#ffcf8a', bg: 'rgba(30,30,50,0.95)' });
    plate.position.set(dx + 0.52, oy + 0.95, dz); plate.rotation.y = Math.PI / 2; scene.add(plate);
    // خزانة الأوسمة والكؤوس على الجدار الشمالي
    const cx = -8.6, cz = 5.4;
    B.add(rbox(3.2, 2.4, 0.5, 0.04), M.pearl, V(cx, oy + 1.2, cz));
    B.add(boxGeo(3.0, 2.1, 0.02), M.glass, V(cx, oy + 1.25, cz + 0.26), null, null, { cast: false });
    for (let k = 0; k < 3; k++) B.add(boxGeo(3.0, 0.03, 0.42), M.silver, V(cx, oy + 0.5 + k * 0.7, cz + 0.03));
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc95c, metalness: 0.9, roughness: 0.25 });
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
      const x = cx - 1.1 + i * 0.72, y = oy + 0.53 + k * 0.7;
      if ((i + k) % 2) { B.add(new THREE.CylinderGeometry(0.08, 0.04, 0.2, 16), gold, V(x, y + 0.2, cz + 0.05)); B.add(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 12), M.darkMetal, V(x, y + 0.05, cz + 0.05)); }
      else B.add(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 24), gold, V(x, y + 0.13, cz + 0.1), new THREE.Euler(Math.PI / 2, 0, 0));
    }
    C.add(cx - 1.6, cx + 1.6, 5, cz + 0.3, oy, oy + 2.5);
    // جلسة استقبال قرب الباب
    const sofaM = new THREE.MeshStandardMaterial({ color: 0x5b5f8f, roughness: 0.85 });
    B.add(rbox(2.4, 0.42, 0.85, 0.12), sofaM, V(-6.6, oy + 0.25, 11.15)); B.add(rbox(2.4, 0.55, 0.2, 0.1), sofaM, V(-6.6, oy + 0.65, 11.55));
    B.add(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 32), M.silver, V(-6.6, oy + 0.42, 9.85)); B.add(new THREE.CylinderGeometry(0.08, 0.12, 0.4, 12), M.silver, V(-6.6, oy + 0.2, 9.85));
    C.add(-7.85, -5.35, 10.7, 11.8, oy, oy + 1); C.add(-7.15, -6.05, 9.3, 10.4, oy, oy + 0.5);
    plant(world, -15.2, oy, 5.6, 1.0); plant(world, -15.2, oy, 11.3, 0.9);
    const vision = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({ map: visionTex(), toneMapped: false }));
    vision.position.set(-11.8, oy + 2.2, 11.83); vision.rotation.y = Math.PI; scene.add(vision);
  }

  // ======================================================
  // 2) المختبر العلمي (x 2.6..16 , z 5..12)
  // ======================================================
  {
    slab(2.75, 15.8, 5.15, 11.8, 0.0, 0.025, M.terrazzo, { cast: false });
    mapRect(2.6, 16, 5, 12, '#4fb3d9'); mapLabels.push({ x: 9.3, z: 8.5, t: 'المختبر' });
    ceilingLights(2.6, 16, 5, 12);
    for (const z of [6.9, 10.1]) innerWindow(15.74, z, 2.2, 2.6, 1.9, -Math.PI / 2);
    // طاولات تجارب
    for (const z of [6.6, 10.4]) {
      B.add(rbox(5.2, 0.9, 1.1, 0.05), M.pearl, V(7.0, 0.45, z)); B.add(rbox(5.3, 0.06, 1.2, 0.02), M.black, V(7.0, 0.93, z));
      C.add(4.35, 9.65, z - 0.6, z + 0.6, 0, 1);
      const cols = [0x5ad1ff, 0x9be15d, 0xff8a8a, 0xc9a7ff, 0xffd166];
      for (let i = 0; i < 5; i++) {
        const x = 5.0 + i * 1.0;
        B.add(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 16), M.glass, V(x, 1.07, z - 0.2), null, null, { cast: false });
        B.add(new THREE.CylinderGeometry(0.055, 0.065, 0.12, 16), glow(cols[i], 0.6), V(x, 1.02, z - 0.2), null, null, { cast: false });
        B.add(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 6), M.silver, V(x + 0.3, 1.13, z + 0.25));
      }
      // جهاز قياس بشاشة
      B.add(rbox(0.6, 0.35, 0.3, 0.03), M.darkMetal, V(8.9, 1.14, z + 0.2));
      B.add(boxGeo(0.48, 0.22, 0.01), glow(0x52d6ff, 0.9), V(8.9, 1.16, z + 0.04), null, null, { cast: false });
    }
    // المفاعل الافتراضي (مطفأ حتى تشغيل الطاقة النظيفة)
    const rx = 12.6, rz = 8.5;
    B.add(new THREE.CylinderGeometry(1.0, 1.15, 0.35, 40), M.darkMetal, V(rx, 0.18, rz));
    B.add(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 40), M.silver, V(rx, 3.2, rz));
    B.add(new THREE.CylinderGeometry(0.62, 0.62, 2.8, 40, 1, true), M.glass, V(rx, 1.75, rz), null, null, { cast: false });
    const coreMat = new THREE.MeshStandardMaterial({ color: 0x223355, emissive: 0x2bc4ff, emissiveIntensity: 0.15, roughness: 0.3 });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 3), coreMat); core.position.set(rx, 1.75, rz); scene.add(core);
    const rings = [];
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.5 + i * 0.07, 0.015, 8, 64), new THREE.MeshStandardMaterial({ color: 0x8090b0, metalness: 0.8, roughness: 0.3, emissive: 0x52d6ff, emissiveIntensity: 0 })); r.position.copy(core.position); r.rotation.set(i, i * 0.7, 0); scene.add(r); rings.push(r); }
    C.add(rx - 1.15, rx + 1.15, rz - 1.15, rz + 1.15, 0, 3.3);
    R.reactor = { core, coreMat, rings, on: 0, pos: V(rx, 0, rz) };
    world.anim.push((t, dt) => { rings.forEach((r, i) => { r.rotation.y += dt * (0.2 + R.reactor.on * 1.5) * (i % 2 ? 1 : -1); r.rotation.x += dt * 0.1; }); core.rotation.y += dt * 0.3; coreMat.emissiveIntensity = 0.15 + R.reactor.on * (1.6 + Math.sin(t * 4) * 0.3); });
    // مجسمات الطاقة: لوح شمسي + توربين رياح + بطارية
    B.add(rbox(1.6, 0.9, 0.5, 0.03), M.pearl, V(14.9, 0.45, 11.0));
    const solar = new THREE.Group();
    const panel = new THREE.Mesh(rbox(0.8, 0.03, 0.5, 0.01), new THREE.MeshStandardMaterial({ color: 0x1d3a7a, metalness: 0.7, roughness: 0.2 }));
    panel.rotation.x = -0.5; panel.position.y = 0.25; solar.add(panel, new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.25, 6), M.silver));
    solar.position.set(14.5, 1.03, 11.0); scene.add(solar);
    const turbine = new THREE.Group(); const blades = new THREE.Group();
    turbine.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.7, 8), M.pearl)); turbine.children[0].position.y = 0.35;
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(rbox(0.04, 0.32, 0.01, 0.005), M.pearl); b.position.y = 0.16; const p = new THREE.Group(); p.add(b); p.rotation.z = i * 2.094; blades.add(p); }
    blades.position.set(0, 0.7, 0.03); turbine.add(blades); turbine.position.set(15.3, 0.9, 11.0); scene.add(turbine);
    world.anim.push((t, dt) => { blades.rotation.z += dt * (1.5 + R.reactor.on * 5); });
    const bat = new THREE.Mesh(rbox(0.18, 0.32, 0.18, 0.03), glow(0x9be15d, 0.5)); bat.position.set(14.95, 1.06, 10.6); scene.add(bat);
    C.add(14.1, 15.75, 10.7, 11.3, 0, 1);
    const scr = labScreen(world); scr.position.set(9.3, 2.5, 5.17); scene.add(scr);
    plant(world, 3.3, 0, 11.3, 0.8);
  }

  // ======================================================
  // 3) المكتبة الرقمية (x -16..-2.6 , z -2..5)
  // ======================================================
  {
    slab(-15.8, -2.75, -1.8, 4.85, 0.0, 0.025, wood2, { cast: false });
    mapRect(-16, -2.6, -2, 5, '#9a8cff'); mapLabels.push({ x: -9.3, z: 1.5, t: 'المكتبة' });
    ceilingLights(-16, -2.6, -2, 5);
    // رفوف على الجدار الغربي والشمالي
    const bookCols = [0x5c6bc0, 0x26a69a, 0xef5350, 0xffca28, 0x8d6e63, 0xab47bc, 0x42a5f5, 0x66bb6a, 0xf5f5f5];
    const shelfUnit = (x, z, ry, w = 2.6) => {
      const g = new THREE.Group();
      for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(rbox(w, 0.04, 0.38, 0.01), M.pearl); s.position.y = 0.12 + k * 0.5; g.add(s); }
      for (const sx of [-1, 1]) { const p = new THREE.Mesh(rbox(0.05, 2.75, 0.4, 0.01), M.silver); p.position.set(sx * w / 2, 1.37, 0); g.add(p); }
      const back = new THREE.Mesh(boxGeo(w, 2.7, 0.02), M.violet); back.position.set(0, 1.37, -0.19); g.add(back);
      g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true);
      g.traverse(o => { if (o.isMesh) B.addMatrix(o.geometry, o.material, o.matrixWorld); });
      // كتب (InstancedMesh)
      const n = 5 * 14, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), n);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(); let i = 0;
      for (let row = 0; row < 5; row++) { let bx = -w / 2 + 0.12; for (let k = 0; k < 14 && bx < w / 2 - 0.1; k++) {
        const bw = 0.05 + ((row * 7 + k * 3) % 5) * 0.012, bh = 0.3 + ((row + k) % 4) * 0.035;
        p.set(bx + bw / 2, 0.14 + row * 0.5 + bh / 2, -0.02).applyMatrix4(g.matrixWorld); q.setFromEuler(new THREE.Euler(0, ry, (k % 7 === 6) ? 0.15 : 0)); sc.set(bw, bh, 0.26);
        im.setMatrixAt(i, m.compose(p, q, sc)); im.setColorAt(i, new THREE.Color(bookCols[(row * 3 + k) % bookCols.length])); i++; bx += bw + 0.015; } }
      im.count = i; im.castShadow = true; scene.add(im);
    };
    for (const z of [-0.4, 2.3]) { shelfUnit(-15.55, z + 0.3, Math.PI / 2, 2.5); }
    C.add(-15.8, -15.3, -1.8, 4.8, 0, 2.8);
    for (const x of [-12.8, -10.1]) shelfUnit(x, -1.55, 0, 2.6);
    C.add(-14.2, -8.75, -1.8, -1.3, 0, 2.8);
    // نواة الذكاء الاصطناعي (تضيء بعد حل اللغز)
    const ax = -6.2, az = 1.6;
    B.add(new THREE.CylinderGeometry(0.55, 0.7, 0.9, 32), M.darkMetal, V(ax, 0.45, az));
    B.add(new THREE.TorusGeometry(0.6, 0.03, 8, 48), M.stripViolet, V(ax, 0.9, az), new THREE.Euler(Math.PI / 2, 0, 0), null, { cast: false });
    const aiMat = new THREE.MeshStandardMaterial({ color: 0x2a2450, emissive: 0x9a8cff, emissiveIntensity: 0.2, roughness: 0.2, metalness: 0.3 });
    const ai = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 4), aiMat); ai.position.set(ax, 1.75, az); scene.add(ai);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.012, 8, 80), new THREE.MeshStandardMaterial({ color: 0xc8bfff, emissive: 0x9a8cff, emissiveIntensity: 0.4, toneMapped: false }));
    orbit.position.copy(ai.position); scene.add(orbit);
    R.aiCore = { mesh: ai, mat: aiMat, on: 0, pos: V(ax, 0, az) };
    world.anim.push((t, dt) => { orbit.rotation.x = t * 0.7; orbit.rotation.y = t * 0.4; ai.position.y = 1.75 + Math.sin(t * 1.4) * 0.05; aiMat.emissiveIntensity = 0.2 + R.aiCore.on * (1.8 + Math.sin(t * 3) * 0.3); });
    C.add(ax - 0.7, ax + 0.7, az - 0.7, az + 0.7, 0, 2.2);
    // طاولات قراءة
    for (const [tx, tz] of [[-11.5, 1.9], [-11.5, 4.0]]) {
      B.add(rbox(2.2, 0.05, 0.9, 0.02), M.wood, V(tx, 0.74, tz)); B.add(rbox(0.1, 0.72, 0.6, 0.02), M.silver, V(tx, 0.36, tz));
      for (const s of [-1, 1]) chair(world, tx + s * 0.55, tz + 0.62, Math.PI, M.cushionViolet);
      B.add(rbox(0.3, 0.02, 0.22, 0.01), glow(0x52d6ff, 0.6), V(tx - 0.4, 0.78, tz), null, null, { cast: false });
      C.add(tx - 1.15, tx + 1.15, tz - 0.5, tz + 0.5, 0, 0.8);
    }
    // شاشات هولوغرافية عائمة
    for (const [hx, hz, ry] of [[-8.0, -0.6, 0.3], [-4.0, 3.9, -2.6]]) {
      const h = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshBasicMaterial({ map: holoTex('معرفة بلا حدود'), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      h.position.set(hx, 1.9, hz); h.rotation.y = ry; scene.add(h);
      world.anim.push((t) => { h.position.y = 1.9 + Math.sin(t * 1.2 + hx) * 0.05; });
    }
    plant(world, -3.4, 0, -1.3, 0.8);
  }

  // ======================================================
  // 4) ورشة الروبوتات (x 2.6..16 , z -2..5)
  // ======================================================
  {
    slab(2.75, 15.8, -1.8, 4.85, 0.0, 0.025, techFloor, { cast: false });
    mapRect(2.6, 16, -2, 5, '#5fc8a0'); mapLabels.push({ x: 9.3, z: 1.5, t: 'الورشة' });
    ceilingLights(2.6, 16, -2, 5);
    // منطقة اختبار الروبوت (شبكة أرضية وهدف)
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ map: gridTex(), transparent: true, toneMapped: false }));
    grid.rotation.x = -Math.PI / 2; grid.position.set(9.0, 0.03, 1.3); scene.add(grid);
    const target = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 40), glow(0xffcf8a, 1.4)); target.rotation.x = -Math.PI / 2; target.position.set(10.5, 0.04, -0.2); scene.add(target);
    R.robotPad = { center: V(9.0, 0, 1.3), target: target.position.clone(), start: V(7.5, 0, 2.8) };
    // طاولات عمل
    for (const [x, z] of [[5.0, 4.2], [13.6, 4.2]]) {
      B.add(rbox(2.4, 0.06, 1.0, 0.02), M.silver, V(x, 0.9, z)); B.add(rbox(2.3, 0.85, 0.9, 0.03), M.darkMetal, V(x, 0.44, z));
      C.add(x - 1.25, x + 1.25, z - 0.55, z + 0.55, 0, 1.0);
      // قطع وأدوات
      for (let i = 0; i < 4; i++) {
        B.add(new THREE.TorusGeometry(0.06 + (i % 2) * 0.03, 0.02, 6, 12), M.silver, V(x - 0.8 + i * 0.45, 0.96, z + 0.1), new THREE.Euler(Math.PI / 2, 0, 0));
        B.add(rbox(0.12, 0.08, 0.08, 0.01), glow([0x52d6ff, 0xff8a8a, 0x9be15d, 0xffd166][i], 0.5), V(x - 0.7 + i * 0.45, 0.97, z - 0.25), null, null, { cast: false });
      }
    }
    // ذراع روبوتية
    const arm = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.2, 24), M.darkMetal); base.position.y = 0.1;
    const seg1 = new THREE.Group(); seg1.position.y = 0.2;
    const l1 = new THREE.Mesh(rbox(0.12, 0.7, 0.12, 0.04), M.pearl); l1.position.y = 0.35; seg1.add(l1);
    const seg2 = new THREE.Group(); seg2.position.y = 0.7; seg1.add(seg2);
    const l2 = new THREE.Mesh(rbox(0.1, 0.55, 0.1, 0.04), M.pearl); l2.position.y = 0.27; seg2.add(l2);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), glow(0x52d6ff, 1.2)); tip.position.y = 0.58; seg2.add(tip);
    arm.add(base, seg1); arm.position.set(13.8, 0.93, 4.3); scene.add(arm);
    world.anim.push((t) => { seg1.rotation.z = Math.sin(t * 0.8) * 0.5; seg2.rotation.z = 0.6 + Math.sin(t * 1.1) * 0.5; arm.rotation.y = Math.sin(t * 0.4) * 0.8; });
    // شاشات برمجة
    for (const x of [6.4, 11.6]) { const s = codeScreen(world); s.position.set(x, 2.35, -1.68); scene.add(s); }
    // الروبوت الذي ستتم برمجته
    R.robotSpot = V(7.5, 0, 2.8);
  }

  // ======================================================
  // الطابق الثاني: ممر علوي + فصول ثاني ثانوي 1 و2 و3 + غرفة المعلمات (مغلقة) + شرفة
  // ======================================================
  const UH = 8.4;
  slab(-2.6, 2.6, -2, 12, L2, 0.02, M.marble, { cast: false });
  // جدار الممر الغربي: بابا فصلي ثاني 1 (z=1.5) وثاني 2 (z=8.2)
  { let z0 = -2; for (const dz of [1.5, 8.2]) { wall(-2.6, z0, -2.6, dz - 0.9, UH - L2, 0.3, M.wall, { y0: L2 }); wall(-2.6, dz - 0.9, -2.6, dz + 0.9, UH - L2 - 3, 0.3, M.wall, { y0: L2 + 3 }); z0 = dz + 0.9; } wall(-2.6, z0, -2.6, 12, UH - L2, 0.3, M.wall, { y0: L2 }); }
  // الجدار الشرقي: باب ثاني 3 (z=8)
  wall(2.6, -2, 2.6, 7.1, UH - L2, 0.3, M.wall, { y0: L2 }); wall(2.6, 8.9, 2.6, 12, UH - L2, 0.3, M.wall, { y0: L2 }); wall(2.6, 7.1, 2.6, 8.9, UH - L2 - 3, 0.3, M.wall, { y0: L2 + 3 });
  slab(-2.6, 2.6, -2, 12, UH, 0.2, M.ceiling); ceil(-2.6, 2.6, -2, 12, UH, 0.3);
  strip(-0.5, 0.5, -1.7, 11.8, UH - 0.03, M.panelLight, 0.03);
  for (const s of [-1, 1]) strip(s * 2.43, s * 2.47, -1.8, 11.9, L2 + 0.08, M.stripCyan, 0.03);
  const doorSign = (name, x, z, side, glowC = '#6fd8ff') => {
    const sg = signMesh(name, 1.9, { w: 1024, h: 200, size: 104, color: '#ffffff', glow: glowC, bg: 'rgba(20,28,52,0.85)' });
    sg.position.set(x - side * 0.17, L2 + 3.55, z); sg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(sg);
  };
  for (const [name, x, z, side] of [['ثاني ثانوي 1', -2.6, 1.5, -1], ['ثاني ثانوي 2', -2.6, 8.2, -1], ['ثاني ثانوي 3', 2.6, 8, 1]]) {
    world.doors.push(new AutoDoor(world, { cx: x, cz: z, width: 1.8, height: 3.0, axis: 'z', y0: L2 }));
    doorSign(name, x, z, side, name.endsWith('3') ? '#ffcf8a' : '#6fd8ff');
  }
  const trSign = signMesh('غرفة المعلمات', 1.9, { w: 1024, h: 200, size: 104, color: '#ffffff', glow: '#6fd8ff', bg: 'rgba(20,28,52,0.85)' });
  closedDoor(world, { x: 2.48, z: 1.0, facing: -1, axis: 'z', labelMesh: trSign, y: L2 });
  const upInfo = signMesh('الطابق الثاني • الفصول', 3.0, { w: 1280, h: 180, size: 96, color: '#ffffff', glow: '#9a8cff' });
  upInfo.position.set(0, L2 + 3.4, 11.75); upInfo.rotation.y = Math.PI; scene.add(upInfo);
  mapLabels.push({ x: 0, z: 10.5, t: 'الطابق ٢', upper: true });

  // جدران وأسقف الجناحين العلويين
  wall(-2.6, 5, -16, 5, UH - L2, 0.3, M.wall, { y0: L2 });
  slab(-16, -2.6, -2, 12, UH, 0.2, M.ceiling); ceil(-16, -2.6, -2, 12, UH, 0.3);
  wall(2.6, 4, 16, 4, UH - L2, 0.3, M.wall, { y0: L2 });
  wall(2.6, 12, 12, 12, UH - 7.6, 0.4, M.wall, { y0: 7.6 });
  slab(2.6, 16, 4, 12, UH, 0.2, M.ceiling); ceil(2.6, 16, 4, 12, UH, 0.3);

  R.classes = {};
  R.classes[1] = classroom(world, { side: -1, z0: -2, z1: 5, y: L2, title: 'ثاني ثانوي 1', ceilY: UH, innerWindow });
  R.classes[2] = classroom(world, { side: -1, z0: 5, z1: 12, y: L2, title: 'ثاني ثانوي 2', ceilY: UH, innerWindow });
  R.classes[3] = classroom(world, { side: 1, z0: 4, z1: 12, y: L2, title: 'ثاني ثانوي 3', ceilY: UH, innerWindow, ours: true });
  R.board = R.classes[3].board; R.classSeats = R.classes[3].seats;

  // الشرفة المطلة على الساحة
  {
    slab(-5, 5, -5.4, -2, 4.2, 0.4, M.pearl); slab(-5, 5, -5.4, -2.2, L2, 0.02, M.paver, { cast: false }); ceil(-5, 5, -5.4, -2, 4.2, 0.4);
    rail(-5, -5.4, 5, -5.4); rail(-5, -5.4, -5, -2.25); rail(5, -5.4, 5, -2.25);
    strip(-5, 5, -5.42, -5.38, 4.18, M.stripCyan, 0.05);
    for (const s of [-1, 1]) { B.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), M.stripWarm, V(s * 2, 4.18, -3.8), null, null, { cast: false }); }
    plant(world, -4.3, L2, -2.8, 0.7); plant(world, 4.3, L2, -2.8, 0.7);
    mapRect(-5, 5, -5.4, -2, '#8fa3d8', 'upper'); mapLabels.push({ x: 0, z: -3.8, t: 'الشرفة', upper: true });
    C.add(-4.7, -3.9, -3.2, -2.4, L2, L2 + 1); C.add(3.9, 4.7, -3.2, -2.4, L2, L2 + 1);
  }

  buildStairs(world);
}

// ---------------- فصل دراسي (الطابق الثاني) ----------------
// side: -1 الجناح الغربي، 1 الشرقي. السبورة على الجدار الشمالي (z0) والنوافذ على الجدار الخارجي
function classroom(world, { side, z0, z1, y, title, ceilY, innerWindow, ours = false }) {
  const { scene, B, C, M, slab } = world;
  const sx = (v) => side * v, xmid = sx(9.3), depth = z1 - z0;
  const deskTop = new THREE.MeshStandardMaterial({ color: 0xf3f4f8, roughness: 0.3 });
  const bo = z0 === -2 ? 0.33 : 0.18;   // بُعد السبورة عن الجدار (الواجهة أسمك)
  slab(Math.min(sx(2.75), sx(15.8)), Math.max(sx(2.75), sx(15.8)), z0 + 0.15, z1 - 0.15, y, 0.025, M.wood, { cast: false });
  mapRect(Math.min(sx(2.6), sx(16)), Math.max(sx(2.6), sx(16)), z0, z1, ours ? '#9a8cff' : '#7c74c9', 'upper');
  mapLabels.push({ x: xmid, z: (z0 + z1) / 2, t: title.replace('ثاني ثانوي ', 'ثاني '), upper: true });
  for (let x = 4.6; x < 15; x += 3.2) for (let z = z0 + 1.6; z < z1 - 1; z += 2.6) B.add(rbox(1.6, 0.04, 0.7, 0.02), M.panelLight, V(sx(x), ceilY - 0.02, z), null, null, { cast: false });
  for (const dz of [0.3, 0.7]) innerWindow(sx(15.74), z0 + depth * dz, y + 2.2, 2.4, 1.8, side > 0 ? -Math.PI / 2 : Math.PI / 2);
  // السبورة الذكية
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshStandardMaterial({ color: 0x0e1430, roughness: 0.25, metalness: 0.4, emissive: 0x0a1030, emissiveIntensity: 0.4 }));
  board.position.set(xmid, y + 2.25, z0 + bo); scene.add(board);
  B.add(rbox(4.85, 2.45, 0.08, 0.04), M.darkMetal, V(xmid, y + 2.25, z0 + bo - 0.06));
  B.add(boxGeo(4.4, 0.03, 0.03), ours ? M.stripWarm : M.stripCyan, V(xmid, y + 1.08, z0 + bo + 0.02), null, null, { cast: false });
  const t = signMesh(title, 2.6, { w: 1024, h: 200, size: 120, color: '#ffffff', glow: ours ? '#ffcf8a' : '#6fd8ff' });
  t.position.set(xmid, y + 3.6, z0 + bo + 0.02); scene.add(t);
  B.add(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 24), M.silver, V(xmid, ceilY - 0.3, z0 + 2.0));
  const holo = new THREE.Mesh(new THREE.ConeGeometry(1.4, 2.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  holo.position.set(xmid, y + 2.85, z0 + 2.0); holo.rotation.x = Math.PI; scene.add(holo);
  // مكتب المعلمة
  const tx = sx(13.2), tz = z0 + 1.3;
  B.add(rbox(1.8, 0.06, 0.8, 0.02), deskTop, V(tx, y + 0.76, tz)); B.add(rbox(1.7, 0.7, 0.05, 0.02), M.violet, V(tx, y + 0.4, tz + 0.35));
  for (const s of [-1, 1]) B.add(rbox(0.05, 0.74, 0.7, 0.01), M.silver, V(tx + s * 0.85, y + 0.37, tz));
  B.add(rbox(0.5, 0.32, 0.03, 0.01), M.black, V(tx, y + 0.97, tz - 0.15));
  C.add(tx - 0.95, tx + 0.95, tz - 0.45, tz + 0.45, y, y + 1);
  // طاولات الطالبات (3×3) تواجه السبورة
  const seats = [], rows = depth > 7.5 ? [3.3, 5.0, 6.7] : [3.1, 4.7, 6.25];
  for (const xx of [6.4, 9.3, 12.2]) for (const r of rows) {
    const x = sx(xx), z = z0 + r;
    B.add(rbox(1.25, 0.05, 0.6, 0.02), deskTop, V(x, y + 0.74, z));
    B.add(rbox(1.2, 0.04, 0.02, 0.01), ours ? M.stripWarm : M.stripCyan, V(x, y + 0.74, z - 0.31), null, null, { cast: false });
    for (const s of [-1, 1]) B.add(rbox(0.04, 0.72, 0.5, 0.01), M.silver, V(x + s * 0.58, y + 0.36, z));
    B.add(rbox(0.34, 0.02, 0.24, 0.01), M.black, V(x - 0.25, y + 0.78, z), new THREE.Euler(-0.2, 0, 0));
    chairAt(world, x, z + 0.55, Math.PI, y, M.cushion);
    C.add(x - 0.65, x + 0.65, z - 0.32, z + 0.32, y, y + 0.8);
    seats.push([x, z + 0.55]);
  }
  plant(world, sx(15.2), y, z1 - 0.6, 0.9);
  return { board, holo, seats, pos: V(xmid, y, z0 + 1.2) };
}
function chairAt(world, x, z, ry, y, mat) {
  const { B, M } = world;
  const g = new THREE.Group();
  const seat = new THREE.Mesh(rbox(0.46, 0.06, 0.44, 0.03), mat); seat.position.y = 0.45;
  const back = new THREE.Mesh(rbox(0.46, 0.4, 0.05, 0.03), mat); back.position.set(0, 0.68, -0.21);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.45, 8), M.silver); leg.position.y = 0.22;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 16), M.silver); foot.position.y = 0.015;
  g.add(seat, back, leg, foot); g.position.set(x, y, z); g.rotation.y = ry; g.updateMatrixWorld(true);
  g.traverse(o => { if (o.isMesh) B.addMatrix(o.geometry, o.material, o.matrixWorld); });
}

// ---------------- الدرج من البهو إلى شرفة الطابق الثاني ----------------
function buildStairs(world) {
  const { B, C, M, strip } = world;
  const x0 = -11.8, x1 = -10.0, zTop = 14.6, zBot = 24.0, H = world.L2, N = 16;
  const run = (zBot - zTop) / N, rise = H / N;
  const tread = new THREE.MeshStandardMaterial({ color: 0xf5f6fa, roughness: 0.35 });
  for (let i = 0; i < N; i++) {
    const top = (i + 1) * rise, zs = zBot - i * run, ze = zBot - (i + 1) * run;
    B.add(boxGeo(x1 - x0, top, run), i % 2 ? tread : M.pearl, V((x0 + x1) / 2, top / 2, (zs + ze) / 2));
    B.add(boxGeo(x1 - x0, 0.02, 0.04), M.stripCyan, V((x0 + x1) / 2, top + 0.005, zs - 0.03), null, null, { cast: false, receive: false });
  }
  const len = Math.hypot(zBot - zTop, H), ang = Math.atan2(H, zBot - zTop);
  B.add(boxGeo(0.03, 1.0, len), M.glass, V(x1 + 0.05, H / 2 + 0.55, (zTop + zBot) / 2), new THREE.Euler(ang, 0, 0), null, { cast: false });
  B.add(rbox(0.08, 0.06, len, 0.02), M.silver, V(x1 + 0.05, H / 2 + 1.08, (zTop + zBot) / 2), new THREE.Euler(ang, 0, 0));
  C.add(x1 - 0.02, x1 + 0.14, zTop, zBot, 0, H + 1.2).noCam = true;      // جانب الدرج
  C.add(x0, x1, zTop - 0.15, zTop + 0.12, 0, 4.15);                        // منع الدخول من تحت الدرج
  world.stairs = { x0: x0 - 0.05, x1: x1 + 0.05, zTop, zBot, H };
  mapRect(x0, x1, zTop, zBot, '#c9bfff');
  mapLabels.push({ x: -10.9, z: 22.5, t: 'الدرج' });
}

// ---------------- خامات الشاشات ----------------
function labScreen(world) {
  const tex = canvasTex(1024, 512, (ctx, W, H) => {
    ctx.fillStyle = '#0d1736'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(110,210,255,.5)'; ctx.lineWidth = 5; ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = `800 64px ${FONT}`; ctx.fillText('مختبر الطاقة النظيفة', W / 2, 90);
    const src = [['الشمس', '#ffd166', 0.85], ['الرياح', '#7fd4ff', 0.65], ['الماء', '#5fc8a0', 0.5]];
    src.forEach(([n, c, v], i) => { const y = 170 + i * 100; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(140, y, 640, 44); ctx.fillStyle = c; ctx.fillRect(780 - 640 * v, y, 640 * v, 44); ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.font = `700 40px ${FONT}`; ctx.fillText(n, 930, y + 36); });
  });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })));
  const f = new THREE.Mesh(rbox(3.3, 1.7, 0.05, 0.02), world.M.darkMetal); f.position.z = -0.03; g.add(f);
  return g;
}
function codeScreen(world) {
  const tex = canvasTex(768, 480, (ctx, W, H) => {
    ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, W, H);
    ctx.font = '500 30px monospace'; ctx.textAlign = 'left';
    const lines = [['#9be15d', 'robot.forward(2)'], ['#7fd4ff', 'robot.turn("right")'], ['#ffd166', 'robot.start()'], ['#c9a7ff', 'if (sensor.ok) {'], ['#ffffff', '   led.on()'], ['#c9a7ff', '}'], ['#8899aa', '// ورشة الروبوتات']];
    lines.forEach(([c, t], i) => { ctx.fillStyle = c; ctx.fillText(t, 40, 70 + i * 52); });
  });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.35), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })));
  const f = new THREE.Mesh(rbox(2.3, 1.45, 0.05, 0.02), world.M.darkMetal); f.position.z = -0.03; g.add(f);
  return g;
}
function holoTex(text) {
  return canvasTex(512, 320, (ctx, W, H) => {
    ctx.fillStyle = 'rgba(80,190,255,0.18)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(140,220,255,.9)'; ctx.lineWidth = 4; ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.fillStyle = '#e6f7ff'; ctx.textAlign = 'center'; ctx.font = `700 44px ${FONT}`; ctx.fillText(text, W / 2, 80);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(160,230,255,${0.3 + i * 0.1})`; ctx.fillRect(60, 120 + i * 36, 120 + ((i * 97) % 280), 16); }
  });
}
function gridTex() {
  return canvasTex(512, 512, (ctx, W, H) => {
    ctx.fillStyle = 'rgba(30,60,110,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(95,210,255,.85)'; ctx.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * W / 8, 0); ctx.lineTo(i * W / 8, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * H / 8); ctx.lineTo(W, i * H / 8); ctx.stroke(); }
  });
}
function visionTex() {
  return canvasTex(1024, 512, (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a2350'); g.addColorStop(1, '#3a2a6e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = `800 76px ${FONT}`; ctx.fillText('رؤيتنا', W / 2, 140);
    ctx.font = `600 52px ${FONT}`; ctx.fillStyle = '#bfeaff'; ctx.fillText('طالبة مبدعة لمستقبل مشرق', W / 2, 270);
    ctx.font = `500 40px ${FONT}`; ctx.fillStyle = '#d9d2ff'; ctx.fillText('الثانوية الثانية بالمستقبل', W / 2, 380);
  });
}
