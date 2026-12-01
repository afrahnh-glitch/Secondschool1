// سلوك الشخصيات غير القابلة للتحكم: تجوّل، توقف، التفات نحو رزان، إيماءات
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { makeLabel } from '../world/text.js';

const _v = new THREE.Vector3();
const _sph = new THREE.Sphere(new THREE.Vector3(), 1.3);

export class NPC {
  /**
   * ch: كائن من createHuman أو createRobot
   * opts: {pos, yaw, path:[[x,z]...], speed, lines:[...], interactRadius, onInteract}
   */
  constructor(world, ch, opts) {
    this.world = world; this.ch = ch; this.opts = opts;
    this.root = ch.root;
    this.root.position.set(opts.pos[0], opts.y ?? 0, opts.pos[1]);
    this.yaw = opts.yaw ?? 0; this.root.rotation.y = this.yaw;
    this.path = opts.path ?? null; this.pi = 0; this.wait = Math.random() * 2;
    this.speed = 0; this.maxSpeed = opts.speed ?? 1.15;
    this.lines = opts.lines ?? []; this.li = 0;
    this.interactRadius = opts.interactRadius ?? 2.2;
    this.name = opts.name ?? '';
    this.nextGesture = 4 + Math.random() * 6;
    this.talking = 0;
    if (opts.sit) ch.sit(true);
    world.scene.add(this.root);
    world.npcs.push(this);
  }
  get position() { return this.root.position; }
  update(dt, t, player, camPos, frustum) {
    const p = this.root.position;
    if (this.hidden) { this.root.visible = false; return; }
    if (this.scripted) {   // حركة مبرمجة (مثل الروبوت في مهمة البرمجة)
      this.root.visible = true; this.root.rotation.y = this.yaw;
      this.ch.setLocomotion(this.scriptSpeed ?? 0); this.ch.update(dt, camPos); return;
    }
    // إخفاء الشخصيات البعيدة أو خارج مجال الرؤية لتوفير الأداء
    _sph.center.set(p.x, 1, p.z);
    const dCam = camPos ? camPos.distanceTo(_sph.center) : 0;
    const vis = dCam < 48 && (!frustum || frustum.intersectsSphere(_sph));
    this.root.visible = vis;
    if (vis !== this._shadowVis || (dCam < 18) !== this._near) {
      this._near = dCam < 18; this._shadowVis = vis;
      this.root.traverse(o => { if (o.isMesh) o.castShadow = this._near; });
    }
    const dPlayer = p.distanceTo(player.position);
    const near = dPlayer < 4.2;
    let targetSpeed = 0;
    if (this.path && !(near && dPlayer < 2.2) && this.talking <= 0) {
      if (this.wait > 0) this.wait -= dt;
      else {
        const [tx, tz] = this.path[this.pi];
        _v.set(tx - p.x, 0, tz - p.z);
        const d = _v.length();
        if (d < 0.3) { this.pi = (this.pi + 1) % this.path.length; this.wait = this.opts.pause ?? (1.5 + Math.random() * 2.5); }
        else {
          targetSpeed = this.maxSpeed;
          const want = Math.atan2(_v.x, _v.z);
          this.yaw = lerpAngle(this.yaw, want, Math.min(1, dt * 5));
        }
      }
    }
    if (near && targetSpeed === 0 && !this.opts.sit) {
      // الالتفات بالجسم نحو رزان عند الوقوف
      const want = Math.atan2(player.position.x - p.x, player.position.z - p.z);
      if (dPlayer < 3.0) this.yaw = lerpAngle(this.yaw, want, Math.min(1, dt * 2.5));
    }
    this.speed = THREE.MathUtils.damp(this.speed, targetSpeed, 6, dt);
    if (this.speed > 0.02) {
      p.x += Math.sin(this.yaw) * this.speed * dt; p.z += Math.cos(this.yaw) * this.speed * dt;
    }
    this.root.rotation.y = this.yaw;
    this.ch.lookTarget = near ? _v.copy(player.position).setY(player.position.y + 1.45).clone() : null;
    this.ch.setLocomotion(this.speed);
    if (this.talking > 0) this.talking -= dt;
    this.nextGesture -= dt;
    if (this.nextGesture < 0 && this.speed < 0.1) { this.nextGesture = 6 + Math.random() * 8; if (this.opts.gestures !== false) this.ch.gesture(this.ch.isRobot ? 'Yes' : 'talk'); }
    if (vis) this.ch.update(dt, camPos); else this._skipDt = (this._skipDt ?? 0) + dt;
  }
  talk() {
    this.talking = 3;
    this.ch.gesture(this.ch.isRobot ? 'Wave' : 'talk');
    const line = this.lines.length ? this.lines[this.li % this.lines.length] : '';
    this.li++;
    return line;
  }
}

export function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

// ---------------- الروبوت المساعد ----------------
let robotGltf = null;
export async function loadRobot(manager) {
  robotGltf = await new GLTFLoader(manager).loadAsync('assets/models/RobotExpressive.glb');
}

export function createRobot({ name = 'روبوت المساعدة', scale = 0.42, tint = 0xf4f6fb, sub } = {}) {
  const root = SkeletonUtils.clone(robotGltf.scene);
  const mats = {
    Main: new THREE.MeshStandardMaterial({ color: tint, roughness: 0.25, metalness: 0.35 }),
    Grey: new THREE.MeshStandardMaterial({ color: 0xa8b0c2, roughness: 0.25, metalness: 0.85 }),
    Black: new THREE.MeshStandardMaterial({ color: 0x1a2238, roughness: 0.15, metalness: 0.5, emissive: 0x2bc4ff, emissiveIntensity: 0.25 }),
  };
  root.traverse(o => { if (o.isMesh) { o.material = mats[o.material.name] ?? mats.Main; o.castShadow = true; } });
  const holder = new THREE.Group(); root.scale.setScalar(scale); holder.add(root);
  const label = makeLabel(name, '#ffffff', sub); label.position.set(0, 2.85 * scale / 0.42 * 0.55, 0); holder.add(label);
  const mixer = new THREE.AnimationMixer(root);
  const act = {}; for (const c of robotGltf.animations) act[c.name] = mixer.clipAction(c);
  act.Idle.play(); act.Walking.play(); act.Walking.setEffectiveWeight(0);
  let busy = false;
  return {
    root: holder, label, isRobot: true, lookTarget: null,
    setLocomotion(s) { this.speed = s; },
    gesture(n = 'Wave') {
      const a = act[n] ?? act.Wave; if (busy) return; busy = true;
      a.reset(); a.setLoop(THREE.LoopOnce, 1); a.setEffectiveWeight(1); a.fadeIn(0.2).play();
      setTimeout(() => { a.fadeOut(0.3); busy = false; }, a.getClip().duration * 1000 - 300);
    },
    update(dt, camPos) {
      const s = this.speed ?? 0, w = THREE.MathUtils.clamp(s / 0.9, 0, 1);
      act.Idle.setEffectiveWeight(1 - w); act.Walking.setEffectiveWeight(w); act.Walking.timeScale = THREE.MathUtils.clamp(s / 1.1, 0.5, 1.5);
      mixer.update(dt);
      mats.Black.emissiveIntensity = 0.25 + Math.sin(performance.now() * 0.004) * 0.12;
      if (camPos) { const d = camPos.distanceTo(holder.position); label.material.opacity = THREE.MathUtils.clamp((16 - d) / 5, 0, 1); label.visible = label.material.opacity > 0.01; }
    },
  };
}
