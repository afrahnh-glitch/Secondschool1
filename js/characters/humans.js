// الشخصيات البشرية: شخصيات Quaternius شبه الواقعية + حركات UAL + زي مدرسي محتشم يُبنى ويُجلَّد على الهيكل
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rig, mergeColored, loftGeometry } from './garments.js';
import * as U from './uniform.js';
import { makeLabel } from '../world/text.js';

let base = null; const hairs = {}; const clips = {};
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _up = new THREE.Vector3();
export const MODEL_EXT = 'glb';

const CLIP = { idle: 'Idle_Loop', walk: 'Walk_Loop', run: 'Jog_Fwd_Loop', talk: 'Idle_Talking_Loop', interact: 'Interact', pickup: 'PickUp_Table', dance: 'Dance_Loop', cheer: 'Cheer_Upper', sit: 'Sitting_Idle_Loop', sitTalk: 'Sitting_Talking_Loop', formal: 'Walk_Formal_Loop' };

export async function loadHumanBase(manager) {
  const L = new GLTFLoader(manager), f = (n) => `assets/models/${n}.${MODEL_EXT}`;
  const [b, hl, hb, hp, an] = await Promise.all(['ubc_female', 'hair_long', 'hair_buns', 'hair_parted', 'ual_anims'].map(n => L.loadAsync(f(n))));
  base = b.scene; hairs.long = hl.scene; hairs.buns = hb.scene; hairs.parted = hp.scene;
  for (const c of an.animations) {
    for (const t of c.tracks) if (t.name === 'root.position') { const v = t.values; for (let i = 0; i < v.length; i += 3) { v[i] = 0; v[i + 1] = 0; v[i + 2] = 0; } }
    clips[c.name] = c;
  }
  // احتفال بالجزء العلوي فقط (من رقصة الفرح): الساقان والحوض تبقى على حركتها الطبيعية
  const UPPER = /^(spine_02|spine_03|neck_01|Head|clavicle_|upperarm_|lowerarm_|hand_|index_|middle_|ring_|pinky_|thumb_)/;
  const d = clips.Dance_Loop;
  if (d) clips.Cheer_Upper = new THREE.AnimationClip('Cheer_Upper', d.duration, d.tracks.filter(t => UPPER.test(t.name.split('.')[0])).map(t => t.clone()));
}

const COVER = /* glsl */`uniform float uHijab; uniform float uHem; uniform vec3 uSock; uniform vec3 uShoe; varying vec3 vRest;\n`;
function bodyMaterial(src, skin, hijab, hem = 0.0, sock = 0xffffff, shoe = 0x1e2030) {
  const m = src.clone();
  m.color = new THREE.Color(skin); m.roughness = 0.62; m.metalness = 0;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHijab = { value: hijab ? 1 : 0 };
    sh.uniforms.uHem = { value: hem }; sh.uniforms.uSock = { value: new THREE.Color(sock) }; sh.uniforms.uShoe = { value: new THREE.Color(shoe) };
    sh.vertexShader = COVER + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest = position;`);
    sh.fragmentShader = COVER + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (vRest.y <= uHem && abs(vRest.x) < 0.61) diffuseColor.rgb = uSock;
      if (vRest.y < 0.11) diffuseColor.rgb = uShoe;`).replace('void main() {', `void main() {
      float ax = abs(vRest.x);
      if (vRest.y < 0.085) discard;
      if (vRest.y < 1.475 && ax < 0.61 && vRest.y > uHem) discard;
      if (vRest.y > uHem && vRest.y < 1.535 && ax > 0.058 && ax < 0.61) discard;
      if (vRest.y > uHem && vRest.y < 1.515 && ax <= 0.058) discard;
      if (uHijab > 0.5 && vRest.y > 1.47 && vRest.z < 0.035) discard;
      if (uHijab > 0.5 && vRest.y > 1.47 && ax > 0.062 && vRest.z < 0.06) discard;`);
  };
  m.customProgramCacheKey = () => 'ubcbody2' + (hijab ? 'h' : 'n');
  return m;
}

// ربط شعر مُجلَّد على عظمة الرأس بهيكل الشخصية
function attachHair(src, rig, color) {
  const h = SkeletonUtils.clone(src); h.updateMatrixWorld(true);
  const out = [];
  h.traverse(o => {
    if (!o.isSkinnedMesh) return;
    const bones = o.skeleton.bones.map(b => rig.skeleton.bones.find(x => x.name === b.name) ?? rig.skeleton.bones[0]);
    const m = new THREE.SkinnedMesh(o.geometry, o.material.clone());
    m.material.color = new THREE.Color(color); m.material.roughness = 0.55;
    m.position.copy(rig.body.position); m.quaternion.copy(rig.body.quaternion); m.scale.copy(rig.body.scale);
    rig.body.parent.add(m);
    m.bind(new THREE.Skeleton(bones, o.skeleton.boneInverses), o.bindMatrix);
    m.castShadow = true; m.frustumCulled = false; out.push(m);
  });
  return out;
}

/**
 * opts: {name, skin, hairColor, hair:'long'|'buns'|'parted'|'hijab', dress, shirt, accent, scale, leader, apron, hijabColor}
 */
export function createHuman(opts) {
  const root = SkeletonUtils.clone(base);
  root.updateMatrixWorld(true);
  const rig = new Rig(root, undefined, 'Superhero_Female');
  const hijab = opts.hair === 'hijab';

  root.traverse(o => {
    if (!o.isSkinnedMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    if (o.name === 'Superhero_Female') o.material = bodyMaterial(o.material, opts.skin, hijab, opts.hem ? opts.hem + 0.03 : 0, opts.socks ?? 0xffffff, opts.shoe ?? 0x1e2030);
    else if (o.name === 'Eyebrows') { o.material = o.material.clone(); o.material.color = new THREE.Color(opts.hairColor ?? 0x2a1a12); if (hijab) o.material.color.set(0x2a1d16); }
  });

  // الملابس: كل القطع تُجلَّد ثم تُدمج في مجسم واحد بألوان رؤوس (Draw Call واحد)
  const parts = [];
  const add = (geo, color, segs, power = 4, maxInf = 3) => {
    let g = rig.skinGeo(geo, segs, power, maxInf);
    if (g.index) g = g.toNonIndexed();
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'skinIndex', 'skinWeight'].includes(k)) g.deleteAttribute(k);
    parts.push(g);
  };
  const legs = ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'];
  add(U.bodiceGeo(), opts.top ?? opts.dress, ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm']);
  add(U.skirtGeo(opts.hem ?? 0.065), opts.skirt ?? opts.dress, legs, 2.2, 4);
  for (const [s, k] of [[1, 'Left'], [-1, 'Right']]) {
    add(U.sleeveGeo(s), opts.shirt, ['Spine2', k + 'Shoulder', k + 'Arm', k + 'ForeArm']);
    add(U.cuffGeo(s), opts.cuff ?? opts.accent, [k + 'ForeArm', k + 'Hand'], 4, 2);
  }
  add(U.collarGeo(), opts.shirt, ['Spine2', 'Neck'], 4, 2);
  for (const [sd, k] of [[1, 'Left'], [-1, 'Right']]) add(U.shoeGeo(sd), opts.shoe ?? 0x1e2030, [k + 'Foot', k + 'ToeBase'], 3, 2);
  add(U.beltGeo(), opts.belt ?? opts.accent, ['Hips', 'Spine'], 4, 2);
  if (opts.coat) add(U.coatGeo(opts.coatBottom ?? 0.55, opts.coatOpen ?? 0.32), opts.coat, ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder', 'LeftArm', 'RightArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg'], 3.2, 4);
  if (opts.apron) {
    const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
    add(loftGeometry([0.98, 0.8, 0.6, 0.4, 0.3].map((y, i) => ({ c: new THREE.Vector3(0, y, -0.02), u: X, v: Z, ru: 0.215 + i * 0.03, rv: 0.135 + i * 0.035, rvb: 0.0 })), 30), opts.apron, legs, 2.2, 4);
  }
  const clothes = rig.meshFromSkinned(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }));
  clothes.name = 'clothes';

  // الشعر أو الحجاب
  if (hijab) {
    const hm = new THREE.MeshStandardMaterial({ color: opts.hijabColor ?? 0x2b2d3f });
    const h = U.hijab(hm);
    rig.attach(mergeColored(h.cap, { roughness: 0.85, side: THREE.DoubleSide }), 'Head');
    rig.attach(mergeColored(h.drape, { roughness: 0.85, side: THREE.DoubleSide }), 'Spine2');
  } else attachHair(hairs[opts.hair] ?? hairs.long, rig, opts.hairColor ?? 0x2a1a12);


  if (opts.leader) {
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.02, 0), new THREE.MeshStandardMaterial({ color: 0x8be9ff, emissive: 0x3ad0ff, emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.2 }));
    pin.position.set(0.075, 1.33, 0.142); pin.scale.set(1, 1.3, 0.5);
    rig.attach(pin, 'Spine2');
  }

  const holder = new THREE.Group();
  holder.add(root);
  holder.scale.setScalar(opts.scale ?? 0.93);
  holder.userData.isCharacter = true;

  let label = null;
  if (opts.name) { label = makeLabel(opts.name, opts.labelColor ?? '#ffffff', opts.labelSub); label.position.set(0, 2.02, 0); holder.add(label); }

  // ---------- الحركات ----------
  const mixer = new THREE.AnimationMixer(root);
  const act = {};
  for (const k in CLIP) if (clips[CLIP[k]]) act[k] = mixer.clipAction(clips[CLIP[k]]);
  if (opts.formalWalk && act.formal) act.walk = act.formal;
  for (const n of ['idle', 'walk', 'run', 'sit']) { act[n].play(); act[n].setEffectiveWeight(n === 'idle' ? 1 : 0); }
  act.idle.time = Math.random() * 2;
  const headBone = rig.bones.Head.bone, neckBone = rig.bones.Neck.bone;
  let overlay = null, overlayW = 0, overlayT = 0, seated = 0, seatedTarget = 0, upperOnly = false;

  const ch = {
    root: holder, rig, mixer, label, speed: 0, opts, lookTarget: null,
    setLocomotion(speed) { this.speed = speed; },
    sit(on) { seatedTarget = on ? 1 : 0; if (label) label.position.y = on ? 1.5 : 2.02; },
    get seated() { return seatedTarget > 0; },
    // إيماءات: talk / interact / pickup / dance
    gesture(name = 'talk', dur) {
      const alias = { agree: 'talk', headShake: 'talk' };
      let k = alias[name] ?? name;
      if (k === 'talk' && seatedTarget) k = 'sitTalk';
      const a = act[k]; if (!a) return;
      if (overlay && overlay !== a) overlay.stop();
      overlay = a; a.reset(); a.enabled = true; upperOnly = (k === 'cheer');
      const once = (k === 'interact' || k === 'pickup');
      a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
      a.play();
      overlayT = dur ?? (once ? a.getClip().duration - 0.15 : (k === 'dance' || k === 'cheer' ? 2.0 : 3.2));
    },
    update(dt, camPos) {
      const s = this.speed;
      seated = THREE.MathUtils.damp(seated, seatedTarget, 6, dt);
      // طبقة الإيماءة فوق الحركة الأساسية
      if (overlay) { overlayT -= dt; overlayW = THREE.MathUtils.damp(overlayW, overlayT > 0 && s < 0.6 ? 1 : 0, 8, dt); if (overlayT <= 0 && overlayW < 0.02) { overlay.stop(); overlay = null; overlayW = 0; } }
      const g = overlay && !upperOnly ? overlayW : 0;
      const wIdle = THREE.MathUtils.clamp(1 - s / 1.0, 0, 1);
      const wRun = THREE.MathUtils.clamp((s - 2.4) / 1.6, 0, 1);
      const wWalk = Math.max(0, 1 - wIdle - wRun);
      const st = 1 - seated, rest = 1 - g;
      act.idle.setEffectiveWeight(wIdle * st * rest); act.walk.setEffectiveWeight(wWalk * st * (s > 0.6 ? 1 : rest)); act.run.setEffectiveWeight(wRun * st);
      act.sit.setEffectiveWeight(seated * rest);
      if (overlay) overlay.setEffectiveWeight(upperOnly ? overlayW * 9 : g);
      act.walk.timeScale = THREE.MathUtils.clamp(s / 1.35, 0.6, 1.7);
      act.run.timeScale = THREE.MathUtils.clamp(s / 3.6, 0.8, 1.35);
      mixer.update(dt);
      // التفات الرأس نحو هدف
      let yaw = 0;
      if (this.lookTarget) { const local = holder.worldToLocal(this.lookTarget.clone()); yaw = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -1.0, 1.0); }
      this._yaw = THREE.MathUtils.lerp(this._yaw ?? 0, yaw, Math.min(1, dt * 4));
      if (Math.abs(this._yaw) > 0.001) {
        for (const [b, f] of [[neckBone, 0.45], [headBone, 0.4]]) {
          b.parent.updateWorldMatrix(true, false);
          const pq = b.parent.getWorldQuaternion(_q).invert();
          b.quaternion.premultiply(_q2.setFromAxisAngle(_up.set(0, 1, 0).applyQuaternion(pq), this._yaw * f));
          b.updateMatrixWorld(true);
        }
      }
      if (label && camPos) {
        const d = camPos.distanceTo(holder.position);
        label.material.opacity = THREE.MathUtils.clamp((16 - d) / 5, 0, 1);
        label.visible = label.material.opacity > 0.01;
      }
    },
  };
  return ch;
}
