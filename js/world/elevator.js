// المصعد الزجاجي في البهو: يُستدعى تلقائيًا عند الاقتراب، ويتحرك بين الطابقين بزر التفاعل
import * as THREE from 'three';
import { boxGeo, rbox, mapRect, mapLabels } from './kit.js';
import { signMesh } from './text.js';

export class Elevator {
  constructor(world) {
    const { scene, B, C, M, rail, slab, strip } = world;
    this.world = world;
    const L2 = world.L2, x0 = 9.6, x1 = 11.8, z0 = 14.6, z1 = 16.8, top = 9.2;
    Object.assign(this, { x0, x1, z0, z1, L2 });
    this.levels = [0, L2]; this.level = 0; this.cabY = 0; this.moving = false; this.riding = false;
    this.doorOpen = [0, 0];
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, V = (a, b, c) => new THREE.Vector3(a, b, c);

    // منصة الوصول في الطابق الثاني (تتصل بشرفة البهو)
    slab(7.4, x0, z0, z1, 4.2, 0.4, M.pearl); world.ceil(7.4, x0, z0, z1, 4.2, 0.4);
    strip(7.4, x0, z1 - 0.02, z1 + 0.02, 4.2, M.stripCyan, 0.05);
    rail(7.4, z1, x0, z1); rail(7.4, z0 + 0.1, 7.4, z1);

    // البئر الزجاجي
    for (const [px, pz] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) B.add(rbox(0.1, top, 0.1, 0.03), M.silver, V(px, top / 2, pz));
    B.add(boxGeo(x1 - x0, top, 0.03), M.glass, V(cx, top / 2, z0), null, null, { cast: false });
    B.add(boxGeo(x1 - x0, top, 0.03), M.glass, V(cx, top / 2, z1), null, null, { cast: false });
    B.add(boxGeo(0.03, top, z1 - z0), M.glass, V(x1, top / 2, cz), null, null, { cast: false });
    for (const y of [L2 - 0.2, top]) B.add(rbox(x1 - x0 + 0.1, 0.12, z1 - z0 + 0.1, 0.03), M.silver, V(cx, y, cz));
    for (const b of [C.add(x0, x1, z0 - 0.08, z0 + 0.08, 0, top), C.add(x0, x1, z1 - 0.08, z1 + 0.08, 0, top), C.add(x1 - 0.08, x1 + 0.08, z0, z1, 0, top)]) b.noCam = true;
    // فوق الأبواب
    for (const y of [3.0, L2 + 3.0]) B.add(boxGeo(0.06, 1.2, z1 - z0), M.glass, V(x0, y + 0.6, cz), null, null, { cast: false });

    // الكابينة
    this.cab = new THREE.Group();
    const floor = new THREE.Mesh(rbox(x1 - x0 - 0.12, 0.1, z1 - z0 - 0.12, 0.03), M.darkMetal); floor.position.y = 0.05;
    const ceilM = new THREE.Mesh(rbox(x1 - x0 - 0.12, 0.08, z1 - z0 - 0.12, 0.03), M.pearl); ceilM.position.y = 2.95;
    const lightP = new THREE.Mesh(rbox(1.2, 0.02, 1.2, 0.01), M.panelLight); lightP.position.y = 2.9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.02, 6, 48), M.stripCyan); ring.rotation.x = Math.PI / 2; ring.position.y = 0.12;
    const backG = new THREE.Mesh(boxGeo(0.02, 2.8, z1 - z0 - 0.2), M.glass); backG.position.set((x1 - x0) / 2 - 0.1, 1.5, 0);
    const bar = new THREE.Mesh(rbox(0.05, 0.05, 1.6, 0.02), M.silver); bar.position.set((x1 - x0) / 2 - 0.18, 1.0, 0);
    this.panelMat = new THREE.MeshStandardMaterial({ color: 0x9ee8ff, emissive: 0x52d6ff, emissiveIntensity: 1.2, toneMapped: false });
    const panel = new THREE.Mesh(rbox(0.04, 0.4, 0.22, 0.01), this.panelMat); panel.position.set((x1 - x0) / 2 - 0.13, 1.3, (z1 - z0) / 2 - 0.35);
    this.cab.add(floor, ceilM, lightP, ring, backG, bar, panel);
    this.cab.position.set(cx, 0, cz); scene.add(this.cab);
    this.cab.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; if (o.material.transparent) o.renderOrder = 1; } });

    // أبواب منزلقة على الوجه الغربي لكل طابق
    this.doors = this.levels.map((y, i) => {
      const g = new THREE.Group(); g.position.set(x0, y, cz);
      const panels = [-1, 1].map(s => { const p = new THREE.Mesh(rbox(0.05, 2.9, (z1 - z0) / 2 - 0.05, 0.02), M.glass); p.renderOrder = 1; p.position.set(0, 1.5, s * (z1 - z0) / 4); p.userData.s = s; g.add(p); return p; });
      const head = new THREE.Mesh(rbox(0.25, 0.18, z1 - z0 + 0.2, 0.04), M.silver); head.position.y = 3.05; g.add(head);
      scene.add(g);
      const box = C.add(x0 - 0.1, x0 + 0.1, z0, z1, y, y + 3); box.noCam = true;
      return { g, panels, box };
    });
    const sg = signMesh('المصعد', 1.2, { w: 768, h: 180, size: 110, color: '#ffffff', glow: '#6fd8ff' });
    sg.position.set(x0 - 0.15, 3.45, cz); sg.rotation.y = -Math.PI / 2; scene.add(sg);
    mapRect(x0, x1, z0, z1, '#6fd8ff'); mapLabels.push({ x: 10.7, z: 17.6, t: 'المصعد' });
    this.center = new THREE.Vector3(cx, 0, cz);
  }

  inCab(p) { return p.x > this.x0 + 0.05 && p.x < this.x1 - 0.05 && p.z > this.z0 + 0.05 && p.z < this.z1 - 0.05; }
  playerLevel(p) { return p.y > this.L2 * 0.5 ? 1 : 0; }

  // نداء المصعد أو التنقل
  go(toLevel, player) {
    if (this.moving || toLevel === this.level) return;
    this.moving = true; this.target = toLevel; this.closing = 0.6;
    this.riding = player && this.inCab(player.position) && this.playerLevel(player.position) === this.level;
    if (this.riding) player.frozen = true;
    this.world.sfx?.door();
  }

  update(dt, player) {
    const p = player.position, lvl = this.playerLevel(p);
    const nearDoor = Math.abs(p.y - this.levels[lvl]) < 1 && p.x > this.x0 - 2.4 && p.x < this.x1 && p.z > this.z0 - 0.4 && p.z < this.z1 + 0.4;
    if (!this.moving && nearDoor && !this.inCab(p) && this.level !== lvl) this.go(lvl, null);   // استدعاء تلقائي

    if (this.moving) {
      if (this.closing > 0) this.closing -= dt;
      else {
        const goal = this.levels[this.target], d = goal - this.cabY, sp = 1.6;
        const step = Math.sign(d) * Math.min(Math.abs(d), sp * dt * (0.35 + Math.min(1, Math.abs(d) / 0.8) * 0.65));
        this.cabY += step;
        if (Math.abs(goal - this.cabY) < 0.002) {
          this.cabY = goal; this.level = this.target; this.moving = false;
          if (this.riding) { p.y = goal; player.frozen = false; this.riding = false; this.world.sfx?.objective(); }
        }
      }
      if (this.riding) p.y = this.cabY;
    }
    this.cab.position.y = this.cabY;
    // الأبواب: تفتح عند وجود الكابينة في الطابق وقرب اللاعبة منها
    for (let i = 0; i < 2; i++) {
      const want = !this.moving && this.level === i && (nearDoor && lvl === i || (this.inCab(p) && lvl === i)) ? 1 : 0;
      this.doorOpen[i] = THREE.MathUtils.damp(this.doorOpen[i], want, 7, dt);
      const D = this.doors[i];
      for (const pn of D.panels) pn.position.z = pn.userData.s * ((this.z1 - this.z0) / 4 + this.doorOpen[i] * ((this.z1 - this.z0) / 2 - 0.1));
      D.box.active = this.doorOpen[i] < 0.8;
    }
    this.panelMat.emissive.setHex(this.moving ? 0xffcf8a : 0x52d6ff);
  }

  // للتفاعل: داخل الكابينة؟
  prompt(p) {
    if (this.moving || !this.inCab(p)) return null;
    const lvl = this.playerLevel(p);
    if (this.level !== lvl) return null;
    return lvl === 0 ? 'اصعدي للطابق الثاني' : 'انزلي للطابق الأرضي';
  }
}
