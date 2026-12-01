// تحكم رزان + كاميرا الشخص الثالث (منع اختراق الجدران)
import * as THREE from 'three';
import { lerpAngle } from '../characters/npc.js';

export class Player {
  constructor(world, ch, camera) {
    this.world = world; this.ch = ch; this.camera = camera;
    this.root = ch.root; world.scene.add(this.root);
    this.position = this.root.position;
    this.yaw = Math.PI; this.speed = 0; this.radius = 0.32;
    this.camYaw = 0; this.camPitch = 0.24; this.camDist = 4.6; this.curDist = 4.6;
    this.pivot = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.cinematic = false; this.frozen = false;
    this.stepT = 0;
  }
  spawn(x, z, yaw, y = 0) {
    this.position.set(x, y, z); this.yaw = yaw; this.root.rotation.y = yaw;
    this.camYaw = yaw + Math.PI; this.snapCamera();
  }
  snapCamera() { this.curDist = this.camDist; this.updateCamera(0, true); }

  update(dt, inp, t) {
    const lookIdle = t - this.world.input.lastLookTime;
    // الكاميرا: السحب
    this.camYaw -= inp.look.dx * 0.0052;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + inp.look.dy * 0.0038, -0.15, 1.05);

    let mx = inp.x, my = inp.y;
    if (this.frozen || this.cinematic || this.seated) mx = my = 0;
    const amt = Math.hypot(mx, my);
    const target = amt > 0.05 ? (inp.run ? 4.3 : 2.05) * Math.min(1, amt * 1.15) : 0;
    this.speed = THREE.MathUtils.damp(this.speed, target, target > this.speed ? 7 : 10, dt);
    if (amt > 0.05) {
      const cy = this.camYaw;
      const fx = -Math.sin(cy), fz = -Math.cos(cy), rx = Math.cos(cy), rz = -Math.sin(cy);
      const dx = fx * my + rx * mx, dz = fz * my + rz * mx;
      this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10));
      // متابعة الكاميرا خلف رزان بلطف عند الحركة دون سحب يدوي
      if (lookIdle > 1.2 && my > 0.2) this.camYaw = lerpAngle(this.camYaw, this.yaw + Math.PI, Math.min(1, dt * 1.1 * my));
    }
    if (this.speed > 0.01) {
      this.position.x += Math.sin(this.yaw) * this.speed * dt;
      this.position.z += Math.cos(this.yaw) * this.speed * dt;
      this.world.colliders.resolve(this.position, this.radius);
      if (this.world.groundAt) this.position.y = this.world.groundAt(this.position.x, this.position.z, this.position.y);
      this.stepT += dt * this.speed * 0.95;
      if (this.stepT > 1) { this.stepT = 0; this.world.sfx?.step(this.speed > 3); }
    }
    this.root.rotation.y = this.yaw;
    this.ch.setLocomotion(this.speed);
    this.ch.update(dt);
    if (!this.cinematic) this.updateCamera(dt);
  }

  updateCamera(dt, snap = false) {
    const p = this.position;
    this.pivot.set(p.x, p.y + 1.5, p.z);
    const cp = Math.cos(this.camPitch);
    const dir = new THREE.Vector3(Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), Math.cos(this.camYaw) * cp);
    const hit = this.world.colliders.raycast(this.pivot, dir, this.camDist + 0.35);
    const want = Math.max(0.9, Math.min(this.camDist, hit - 0.35));
    this.curDist = snap ? want : (want < this.curDist ? THREE.MathUtils.damp(this.curDist, want, 22, dt) : THREE.MathUtils.damp(this.curDist, want, 3.5, dt));
    this.camPos.copy(this.pivot).addScaledVector(dir, this.curDist);
    if (this.camPos.y < 0.25) this.camPos.y = 0.25;
    this.camera.position.copy(this.camPos);
    // ننظر قليلًا فوق رأس رزان ليبقى المشهد أمامها ظاهرًا
    this.camera.lookAt(this.pivot.x, this.pivot.y + 0.3, this.pivot.z);
  }
}
