// الأبواب الزجاجية الأوتوماتيكية والأبواب المغلقة
import * as THREE from 'three';
import { rbox } from './kit.js';

export class AutoDoor {
  /**
   * axis 'x': الباب ممتد على محور X (جدار عمودي على Z)
   * cx, cz: مركز الفتحة، width: عرض الفتحة الكلي
   */
  constructor(world, { cx, cz, width = 3.0, height = 3.2, axis = 'x', name = 'door', frameMat, y0 = 0 }) {
    const { M, C, scene } = world;
    this.world = world; this.open = 0; this.target = 0; this.cx = cx; this.cz = cz; this.axis = axis; this.width = width;
    this.y0 = y0; this.group = new THREE.Group(); this.group.position.set(cx, y0, cz);
    if (axis === 'z') this.group.rotation.y = Math.PI / 2;
    scene.add(this.group);
    const half = width / 2;
    const panelGeo = rbox(half - 0.03, height - 0.08, 0.05, 0.02, 2);
    this.panels = [];
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      const glass = new THREE.Mesh(panelGeo, M.glass); glass.renderOrder = 1;
      const rail = new THREE.Mesh(rbox(half - 0.03, 0.06, 0.07, 0.02, 2), M.silver); rail.position.y = -height / 2 + 0.07;
      const rail2 = rail.clone(); rail2.position.y = height / 2 - 0.07;
      const handle = new THREE.Mesh(rbox(0.04, 0.9, 0.09, 0.015, 2), M.silver); handle.position.set(-s * (half / 2 - 0.12), 0, 0);
      p.add(glass, rail, rail2, handle);
      p.position.set(s * half / 2, height / 2, 0);
      p.userData.base = s * half / 2; p.userData.s = s;
      this.group.add(p); this.panels.push(p);
    }
    // إطار وحساس
    const head = new THREE.Mesh(rbox(width + 0.3, 0.28, 0.32, 0.04), frameMat ?? M.silver); head.position.y = height + 0.14; head.castShadow = true;
    const sensor = new THREE.Mesh(rbox(0.5, 0.05, 0.05, 0.02), M.stripCyan); sensor.position.set(0, height + 0.06, 0.17);
    this.sensorMat = sensor.material = M.stripCyan.clone();
    this.group.add(head, sensor);
    // صندوق تصادم الباب
    const t = 0.12;
    this.box = axis === 'x' ? C.add(cx - half, cx + half, cz - t, cz + t, y0, y0 + height, 'door') : C.add(cx - t, cx + t, cz - half, cz + half, y0, y0 + height, 'door');
    this.box.noCam = true;
    this.wasOpen = false;
  }
  update(dt, playerPos, others = []) {
    const lvl = (p) => Math.abs(p.y - this.y0) < 1.5;
    let near = lvl(playerPos) && Math.hypot(playerPos.x - this.cx, playerPos.z - this.cz) < 3.4;
    for (const o of others) if (lvl(o) && Math.hypot(o.x - this.cx, o.z - this.cz) < 2.4) near = true;
    this.target = near ? 1 : 0;
    this.open = THREE.MathUtils.damp(this.open, this.target, 7, dt);
    const half = this.width / 2;
    for (const p of this.panels) p.position.x = p.userData.base + p.userData.s * this.open * (half - 0.08);
    this.box.active = this.open < 0.75;
    if (near && !this.wasOpen) { this.wasOpen = true; this.world.sfx?.door(); }
    if (!near && this.wasOpen && this.open < 0.9) { this.wasOpen = false; }
    this.sensorMat.emissive.setHex(near ? 0x6dff9e : 0x52d6ff);
  }
}

// باب مغلق مع لوحة اسم (يُفتح في المراحل القادمة)
export function closedDoor(world, { x, z, facing = 1, axis = 'z', label, labelMesh, y = 0 }) {
  const { M, scene, B } = world;
  const g = new THREE.Group(); g.position.set(x, y, z);
  if (axis === 'z') g.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2; else g.rotation.y = facing > 0 ? 0 : Math.PI;
  const frame = new THREE.Mesh(rbox(1.9, 2.9, 0.16, 0.03), M.silver);
  frame.position.y = 1.45;
  const leaf = new THREE.Mesh(rbox(1.7, 2.75, 0.12, 0.02), new THREE.MeshStandardMaterial({ color: 0xdfe3ec, roughness: 0.35, metalness: 0.3 }));
  leaf.position.set(0, 1.4, 0.03);
  const win = new THREE.Mesh(rbox(0.32, 1.6, 0.13, 0.02), M.winGlass); win.position.set(0.55, 1.55, 0.04);
  const lock = new THREE.Mesh(rbox(0.06, 0.18, 0.04, 0.01), new THREE.MeshStandardMaterial({ color: 0xffb3a7, emissive: 0xff6a5c, emissiveIntensity: 1.6, toneMapped: false }));
  lock.position.set(-0.68, 1.15, 0.1);
  g.add(frame, leaf, win, lock);
  if (labelMesh) { labelMesh.position.set(0, 3.15, 0.1); g.add(labelMesh); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  scene.add(g);
  return g;
}
