// علامات مضيئة تُجمع بالاقتراب (مهمة دانة وجولة المديرة)
import * as THREE from 'three';
import { makeLabel } from './text.js';

export class MarkerSet {
  constructor(world, points, { color = 0x8be6ff, onCollect, onDone } = {}) {
    this.world = world; this.onCollect = onCollect; this.onDone = onDone;
    this.items = points.map((p) => {
      const g = new THREE.Group(); g.position.set(p.x, p.y ?? 0, p.z);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 10, 48), mat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6, toneMapped: false, metalness: 0.3, roughness: 0.2 }));
      gem.position.y = 1.2;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      beam.position.y = 1.5;
      g.add(ring, gem, beam);
      if (p.label) { const l = makeLabel(p.label, '#ffffff'); l.position.y = 2.0; l.scale.set(1.0, 0.31, 1); g.add(l); }
      world.scene.add(g);
      return { g, gem, ring, p, got: false };
    });
  }
  get remaining() { return this.items.filter(i => !i.got).length; }
  update(dt, t, player) {
    for (const it of this.items) {
      if (it.got) continue;
      it.gem.rotation.y += dt * 2; it.gem.position.y = 1.2 + Math.sin(t * 2.5 + it.p.x) * 0.12;
      it.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.1);
      const pp = player.position;
      if (Math.abs(pp.y - it.g.position.y) < 1.2 && Math.hypot(pp.x - it.g.position.x, pp.z - it.g.position.z) < 1.1) {
        it.got = true;
        const g = it.g;
        if (window.gsap) gsap.to(g.scale, { x: 0.01, y: 2.2, z: 0.01, duration: 0.45, ease: 'power2.in', onComplete: () => g.removeFromParent() }); else g.removeFromParent();
        this.onCollect?.(it, this.remaining);
        if (this.remaining === 0) this.onDone?.();
      }
    }
  }
  nearest(p) {
    let best = null, bd = 1e9;
    for (const it of this.items) if (!it.got) { const d = p.distanceTo(it.g.position); if (d < bd) { bd = d; best = it; } }
    return best;
  }
  dispose() { this.items.forEach(i => i.g.removeFromParent()); this.items = []; }
}
