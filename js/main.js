// مدينة المستقبل – الثانوية الثانية بالمستقبل | المرحلة الأولى (نموذج قابل للعب)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';

import { makeMaterials, Batcher, Colliders } from './world/kit.js';
import { buildSchool } from './world/school.js';
import { buildCourtyard } from './world/courtyard.js';
import { buildCanteen, MENU, foodMesh } from './world/canteen.js';
import { buildRooms } from './world/rooms.js';
import { Elevator } from './world/elevator.js';
import { loadHumanBase, createHuman } from './characters/humans.js';
import { NPC, loadRobot, createRobot } from './characters/npc.js';
import { Input } from './controls/input.js';
import { Player } from './controls/player.js';
import { Sfx } from './audio/sfx.js';
import { Progress } from './systems/progress.js';
import { Hud } from './ui/hud.js';
import { TaskManager } from './systems/tasks.js';
import { Bell } from './systems/bell.js';
import { Voices } from './systems/voices.js';
import { setGameSfx } from './ui/minigames.js';
import { openTeacherPanel } from './ui/teacher.js';
import { icon } from './ui/icons.js';

const $ = (id) => document.getElementById(id);
gsap.ticker.lagSmoothing(0);
const progress = new Progress();
const sfx = new Sfx(); sfx.muted = progress.s.muted;

// ---------------- الجودة ----------------
const isTouch = matchMedia('(pointer: coarse)').matches;
const QUALITY = new URLSearchParams(location.search).get('q') ?? progress.s.quality ?? (isTouch ? 'medium' : 'high');
const QS = {
  low: { pr: 1, shadows: false, shadowSize: 0, aa: false },
  medium: { pr: Math.min(devicePixelRatio, 1.5), shadows: true, shadowSize: 1024, aa: true },
  high: { pr: Math.min(devicePixelRatio, 2), shadows: true, shadowSize: 2048, aa: true },
}[QUALITY];

// ---------------- المحرك ----------------
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: QS.aa, powerPreference: 'high-performance' });
renderer.setPixelRatio(QS.pr);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
renderer.shadowMap.enabled = QS.shadows;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9d6ea, 70, 210);
const camera = new THREE.PerspectiveCamera(isTouch ? 62 : 56, innerWidth / innerHeight, 0.1, 400);
camera.position.set(0, 20, 70);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

// السماء والشمس
const sky = new Sky(); sky.scale.setScalar(1000); scene.add(sky);
const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(52), THREE.MathUtils.degToRad(38));
const su = sky.material.uniforms;
su.turbidity.value = 4; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8; su.sunPosition.value.copy(sunDir);

const sun = new THREE.DirectionalLight(0xfff3e2, 2.6);
sun.castShadow = QS.shadows;
if (QS.shadows) {
  sun.shadow.mapSize.set(QS.shadowSize, QS.shadowSize);
  const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 140;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
}
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xdfefff, 0x8a8f9c, 0.75));
const lobbyLight = new THREE.PointLight(0xdbe9ff, 10, 18, 1.6); lobbyLight.position.set(0, 5, 19); scene.add(lobbyLight);

const composer = null;

// ---------------- العالم ----------------
const input = new Input(canvas);
const world = {
  scene, B: new Batcher(), C: new Colliders(), M: null, doors: [], npcs: [], anim: [],
  input, sfx, colliders: null,
};
world.colliders = world.C;

const manager = new THREE.LoadingManager();
let assetProgress = 0;
manager.onProgress = (_, l, t) => { assetProgress = l / t; setLoad(0.25 + assetProgress * 0.45, 'نحمّل الشخصيات…'); };

function setLoad(f, note) { $('loadBar').style.width = Math.round(f * 100) + '%'; if (note) $('loadNote').textContent = note; }
const frame = () => new Promise(r => requestAnimationFrame(() => r()));

let player, razan, hud, beacon, seller, tasks, bell;
const voices = new Voices();

async function boot() {
  setLoad(0.05, 'نجهّز الخطوط…');
  try { await Promise.all(['700 40px Tajawal', '800 40px Tajawal', '500 40px Tajawal'].map(f => document.fonts.load(f, 'أب'))); } catch (e) { }
  setLoad(0.15, 'نبني المدرسة…'); await frame();
  world.M = makeMaterials();
  buildSchool(world); setLoad(0.2); await frame();
  buildRooms(world); world.elevator = new Elevator(world);
  buildCourtyard(world); buildCanteen(world); await frame();
  // ارتفاع الأرضية: الدرج منحدر بين الطابقين، وغير ذلك تبقى في طابقها
  world.groundAt = (x, z, y) => {
    const st = world.stairs;
    if (x > st.x0 && x < st.x1 && z > st.zTop - 0.3 && z < st.zBot + 0.3) {
      const r = THREE.MathUtils.clamp((st.zBot - z) / (st.zBot - st.zTop), 0, 1) * st.H;
      if (Math.abs(y - r) < 1.2) return r;
    }
    return y;
  };

  setLoad(0.25, 'نحمّل الشخصيات…');
  await Promise.all([loadHumanBase(manager), loadRobot(manager)]);

  setLoad(0.72, 'نُلبس الطالبات الزي المدرسي…'); await frame();
  world.B.build(scene);
  scene.traverse(o => { if (o.isMesh && o.material?.transparent) o.castShadow = false; });

  // ===== الشخصيات =====
  // زي الطالبات: قميص أبيض وتنورة كحلية إلى منتصف الساق
  const uni = { top: 0xf4f6fb, shirt: 0xf4f6fb, skirt: 0x1f2a4a, belt: 0x1f2a4a, cuff: 0xf4f6fb, accent: 0x5ad1ff, hem: 0.33, socks: 0xf2f3f6, shoe: 0x1c1f2c };
  razan = createHuman({ name: 'رزان', skin: 0xfff0e6, hair: 'long', hairColor: 0x24160f, ...uni, leader: true, scale: 0.92 });
  razan.label.visible = false; razan.label.material.opacity = 0;
  razan.update = ((u) => function (dt) { u.call(this, dt, null); this.label.visible = false; })(razan.update);
  player = new Player(world, razan, camera);

  const mk = (o) => createHuman({ ...uni, scale: 0.9 + Math.random() * 0.04, ...o });
  // مقعد/كرسي: الجذر يتقدم 0.3م أمام المقعد ليستقر الحوض عليه
  const seatAt = (x, z, yaw) => [x + Math.sin(yaw) * 0.3, z + Math.cos(yaw) * 0.3];
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  world.cast = {};

  // ===== الروبوتات =====
  new NPC(world, createRobot({ name: 'المساعد الذكي', sub: 'اضغطي للتحدث' }), {
    pos: [-3.6, 21.2], yaw: Math.PI * 0.85, name: 'المساعد الذكي', interactRadius: 2.6, isGuide: true,
  });
  new NPC(world, createRobot({ name: 'روبوت الساحة', scale: 0.36, tint: 0xe9ecff }), {
    pos: [-4.6, -5], name: 'روبوت الساحة', path: [[-4.6, -5], [-4.6, -21.5]], speed: 0.8, pause: 2.5,
    lines: ['أحافظ على نظافة الساحة!', 'استمتعي بيومكِ!'],
  });
  world.cast.robot = new NPC(world, createRobot({ name: 'روبوت البرمجة', scale: 0.22, tint: 0xd9f3ff }), {
    pos: [world.rooms.robotPad.start.x, world.rooms.robotPad.start.z], yaw: Math.PI, name: 'روبوت البرمجة', interactRadius: 0, gestures: false,
  });

  // ===== فريق رزان =====
  world.cast.noura = new NPC(world, mk({ name: 'نورة', labelSub: 'منظمة الفريق', skin: 0xf3d6c0, hair: 'buns', hairColor: 0x1c120d }), {
    pos: [5.6, 14.0], yaw: -2.6, name: 'نورة', lines: ['أنا نورة، أنظّم مهام الفريق.', 'كل طالبة في غرفتها… مرّي عليهن!', 'المقصف في الساحة، أمام باب الممر.'],
  });
  world.cast.lin = new NPC(world, mk({ name: 'لين', labelSub: 'مهتمة بالتقنية', skin: 0xf6dccb, hair: 'parted', hairColor: 0x2b1b12 }), {
    pos: [7.4, 5.6], y: world.L2, yaw: face(7.4, 5.6, 2.6, 8), name: 'لين', lines: ['أنا لين، أحب التقنية!', 'السبورة الذكية تحتاج إصلاحًا… قريبًا نصلحها معًا.'],
  });
  world.cast.jood = new NPC(world, mk({ name: 'جود', labelSub: 'تحب العلوم', skin: 0xecc7ad, hair: 'long', hairColor: 0x241510 }), {
    pos: [6.6, 8.5], yaw: face(6.6, 8.5, 2.6, 8.2), name: 'جود', lines: ['أنا جود، أحب التجارب العلمية!', 'هذا مفاعل الطاقة النظيفة… ينتظر من يشغّله.'],
  });
  world.cast.sara = new NPC(world, mk({ name: 'سارة', labelSub: 'الروبوتات والبرمجة', skin: 0xfbe3d3, hair: 'buns', hairColor: 0x3a2418 }), {
    pos: [9.6, 3.9], yaw: face(9.6, 3.9, 7.5, 2.8), name: 'سارة', lines: ['أنا سارة، أبرمج الروبوتات.', 'منطقة الاختبار جاهزة… قريبًا نحرّك الروبوت معًا.'],
  });
  world.cast.lama = new NPC(world, mk({ name: 'لمى', labelSub: 'التصميم والابتكار', skin: 0xf0cdb4, hair: 'long', hairColor: 0x4a2d1c }), {
    pos: [-7.8, 3.0], yaw: face(-7.8, 3.0, -2.6, 3.0), name: 'لمى', lines: ['أنا لمى، أحب التصميم والابتكار.', 'نواة الذكاء الاصطناعي تحتاج لغزًا بصريًا لتضيء.'],
  });
  world.cast.dana = new NPC(world, mk({ name: 'دانة', labelSub: 'محبة للاستكشاف', skin: 0xffe6d6, hair: 'parted', hairColor: 0x3a2618 }), {
    pos: [4.9, -9.6], yaw: -1.9, name: 'دانة', lines: ['تعالي نستكشف الساحة!', 'المقصف أمامكِ مباشرة، جرّبي الساندويتش!', 'النافورة أجمل مكان وقت الاستراحة.'],
  });

  // ===== المعلمة أفراح: تتنقل بين المختبر والممر والفصل =====
  // المعلمة أفراح: قميص سماوي وتنورة سوداء إلى منتصف الساق
  world.cast.teacher = new NPC(world, createHuman({ name: 'المعلمة أفراح', labelSub: 'معلمة الفيزياء', skin: 0xf6dccb, hair: 'buns', hairColor: 0x24160f,
    top: 0x87ceeb, shirt: 0x87ceeb, cuff: 0x87ceeb, skirt: 0x15161b, belt: 0x15161b, accent: 0x87ceeb, hem: 0.33, socks: 0x1b1b20, shoe: 0x111111,
    scale: 0.97, formalWalk: true, labelColor: '#bff0ff' }), {
    pos: [5.5, 7.4], name: 'المعلمة أفراح', path: [[5.5, 7.4], [1.2, 8.2], [0, 5.5], [-1.2, 3.0], [-4.6, 2.4], [-1.2, 3.0], [0, 5.5], [1.2, 8.2]], speed: 1.0, pause: 3.5,
    lines: ['جاهزة لتجربة فيزيائية؟', 'الطاقة لا تفنى… بل تتحول من شكل إلى آخر!', 'كلما زاد ميل السطح زاد تسارع الكرة.', 'الاحتكاك يقاوم الحركة… ولولاه ما استطعنا المشي!'],
  });

  // ===== المديرة هيفاء: تستقبل رزان في البهو ثم تعود لمكتبها =====
  world.cast.principal = new NPC(world, createHuman({ name: 'المديرة هيفاء', labelSub: 'مديرة المدرسة', skin: 0xf3d6c0, hair: 'long', hairColor: 0x1e120c,
    dress: 0x232845, shirt: 0x2f3560, accent: 0xd8b25a, coat: 0x343b6a, coatBottom: 0.82, coatOpen: 0.26, scale: 0.97, formalWalk: true, labelColor: '#ffe3a6' }), {
    pos: [1.8, 20.6], yaw: face(1.8, 20.6, 0, 26), name: 'المديرة هيفاء', gestures: false,
    lines: ['أهلًا بكِ يا رزان في مدرستنا!', 'بانتظار إنجازات فريقنا!', 'أتابع تقدم الفريق… استمري يا بطلة!'],
  });

  // ===== طالبات أخريات في الساحة والمقصف والفصل =====
  new NPC(world, mk({ name: 'طالبة', skin: 0xf6dccb, hair: 'parted', hairColor: 0x2b1b12 }), {
    pos: seatAt(3.5, -8, -Math.PI / 2), yaw: -Math.PI / 2, sit: true, name: 'طالبة', lines: ['الجلسة هنا هادئة وجميلة.'],
  });
  new NPC(world, mk({ name: 'طالبة', skin: 0xf0cdb4, hair: 'buns', hairColor: 0x4a2d1c }), {
    pos: seatAt(-3.5, -15.5, Math.PI / 2), yaw: Math.PI / 2, sit: true, name: 'طالبة', lines: ['انظري لشكل النافورة!'],
  });
  new NPC(world, mk({ name: 'طالبة', skin: 0xecc7ad, hair: 'long', hairColor: 0x241510 }), {
    pos: [5, -16], name: 'طالبة', path: [[5, -16], [7.2, -23.2], [14, -21.6], [8.6, -15]], speed: 1.0, lines: ['العصير الطبيعي اختيار ممتاز.'],
  });
  { const tx = -4.8, tz = -26.4, a = 0.6, cx = tx + Math.cos(a) * 0.95, cz = tz + Math.sin(a) * 0.95, yaw = Math.atan2(tx - cx, tz - cz);
    new NPC(world, mk({ name: 'طالبة', skin: 0xfbe3d3, hair: 'parted', hairColor: 0x2b1b12 }), {
      pos: seatAt(cx, cz, yaw), yaw, sit: true, name: 'طالبة', lines: ['الطابور سريع اليوم!'],
    });
    const taken = world.seats.find(st => Math.hypot(st.x - cx, st.z - cz) < 0.05); if (taken) taken.taken = true; }
  for (const [cls, i, hair, skin] of [[3, 1, 'long', 0xf3d6c0], [3, 5, 'buns', 0xf0cdb4], [1, 4, 'parted', 0xf6dccb], [2, 2, 'long', 0xecc7ad], [2, 7, 'buns', 0xfbe3d3]]) {
    const [x, z] = world.rooms.classes[cls].seats[i];
    new NPC(world, mk({ name: 'طالبة', skin, hair, hairColor: 0x2a1a12 }), { pos: seatAt(x, z, Math.PI), y: world.L2, yaw: Math.PI, sit: true, name: 'طالبة', lines: cls === 3 ? ['الحصة القادمة فيزياء!', 'فصلنا أجمل فصل!'] : ['مرحبًا! هذا فصل ثاني ثانوي ' + cls + '.'] });
  }

  seller = new NPC(world, createHuman({ name: 'موظفة المقصف', skin: 0xf2d2bc, hair: 'hijab', hijabColor: 0x3a3456, dress: 0x2f3a4a, shirt: 0xf3f3f3, accent: 0xffb347, apron: 0xf7f7f7, scale: 0.95 }), {
    pos: [world.canteen.sellerPos.x, world.canteen.sellerPos.z], yaw: 0, name: 'موظفة المقصف', gestures: false, interactRadius: 0,
    lines: ['أهلًا وسهلًا! ماذا تختارين اليوم؟'],
  });

  for (const k in world.cast) world.cast[k].key = k;
  // طالبات الفسحة (يظهرن في الساحة عند الجرس)
  const breakNpcs = [
    new NPC(world, mk({ name: 'طالبة', skin: 0xf3d6c0, hair: 'long', hairColor: 0x2a1a12 }), { pos: [-6.5, -13], name: 'طالبة', path: [[-6.5, -13], [-6.5, -7], [-15, -6.5], [-15, -15.6]], speed: 1.1, lines: ['الفسحة أجمل وقت!'] }),
    new NPC(world, mk({ name: 'طالبة', skin: 0xecc7ad, hair: 'buns', hairColor: 0x241510 }), { pos: [8.5, -24.5], yaw: 1.2, name: 'طالبة', lines: ['هيا إلى المقصف!'] }),
    new NPC(world, mk({ name: 'طالبة', skin: 0xfbe3d3, hair: 'parted', hairColor: 0x2b1b12 }), { pos: [9.6, -23.6], yaw: -2.2, name: 'طالبة', lines: ['جرّبي سلطة الفواكه!'] }),
    new NPC(world, mk({ name: 'طالبة', skin: 0xf0cdb4, hair: 'long', hairColor: 0x4a2d1c }), { pos: seatAt(3.5, -15.5, -Math.PI / 2), yaw: -Math.PI / 2, sit: true, name: 'طالبة', lines: ['الجو جميل اليوم.'] }),
  ];
  const classNpcs = world.npcs.filter(n => n.opts.y === world.L2 && n.opts.sit);
  bell = new Bell({ sfx, hud: { toast: (a, b) => hud?.toast(a, b) }, classNpcs, breakNpcs });

  // المديرة: إن سبق الترحيب فهي في مكتبها
  if (progress.s.greeted) sendPrincipalToOffice();

  // منارة الهدف (عمود ضوء + حلقة)
  beacon = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x8be6ff, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 7, 32, 1, true), beamMat); beam.position.y = 3.5;
  const ringM = new THREE.MeshBasicMaterial({ color: 0xbff3ff, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 48), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
  beacon.add(beam, ring); scene.add(beacon);
  world.anim.push((t) => { ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12); beamMat.opacity = 0.16 + Math.sin(t * 2) * 0.05; });

  // ===== الواجهة والمهام =====
  hud = new Hud(progress, sfx);
  setGameSfx(sfx);
  tasks = new TaskManager({ world, player, progress, hud, sfx, voices, input, burst });
  hud.tasks = tasks;
  progress.on((ev) => {
    hud.stats();
    if (ev.type === 'xp' && ev.levelUp) setTimeout(() => hud.toast(`المستوى ${progress.level}!`, 'تقدّم رائع'), 2600);
    if (ev.type === 'allDone') tasks.onAllDone();
    if (ev.type === 'reset') { tasks.reset(); }
  });
  bindUi();

  setLoad(0.9, 'نجهّز المشهد…');
  player.spawn(0, 38, Math.PI);
  renderer.compile(scene, camera);
  await frame();
  setLoad(1, 'جاهزة!');
  $('loadPhase').hidden = true; $('startPhase').hidden = false; $('loading').classList.add('ready');
  $('startIco').innerHTML = icon('sparkles', 24);
  started = false;
  requestAnimationFrame(loop);
}

// ---------------- الواجهة والتفاعل ----------------
function bindUi() {
  input.bindJoystick($('joy'), $('knob'));
  input.onInteract = () => interact();
  input.onEscape = () => { hud.closePanels(true); hud.hideDialog(); input.enabled = true; };
  $('btnAct').addEventListener('pointerdown', (e) => { e.preventDefault(); interact(); });
  $('prompt').addEventListener('pointerdown', (e) => { e.preventDefault(); interact(); });
  const run = $('btnRun');
  run.addEventListener('pointerdown', (e) => { e.preventDefault(); input.runToggle = !input.runToggle; run.classList.toggle('on', input.runToggle); });
  $('btnAch').onclick = () => { hud.stats(); hud.openPanel('achPanel'); };
  $('btnSet').onclick = () => { markQuality(); hud.openPanel('setPanel'); };
  $('teacherBtn').onclick = () => { hud.closePanels(true); openTeacherPanel({ world, player, voices, bell, sfx, input }); };
  $('btnSnd').onclick = () => { progress.set('muted', !progress.s.muted); sfx.setMuted(progress.s.muted); hud.updateSound(); };
  $('musicBtn').onclick = () => { progress.set('music', !progress.s.music); sfx.toggleMusic(progress.s.music); hud.updateSound(); };
  $('resetBtn').onclick = () => { if (!confirmReset()) return; progress.reset(); location.reload(); return; principalState = 'lobby'; { const pr = world.cast.principal; pr.opts.sit = false; pr.ch.sit(false); pr.root.position.set(1.8, 0, 20.6); } hud.stats(); hud.closePanels(); hud.toast('بداية جديدة', ''); if (heldFood) { heldFood.removeFromParent(); heldFood = null; } };
  document.querySelectorAll('#qualSeg button').forEach(b => b.onclick = () => { progress.set('quality', b.dataset.q); location.reload(); });
  addEventListener('resize', onResize);
}
let resetArm = 0;
function confirmReset() {
  const b = $('resetBtn');
  if (Date.now() - resetArm < 4000) return true;
  resetArm = Date.now(); b.innerHTML = icon('rotate-ccw', 18) + 'اضغطي مرة أخرى للتأكيد';
  setTimeout(() => { b.innerHTML = icon('rotate-ccw', 18) + 'إعادة'; }, 4000);
  return false;
}
function markQuality() { document.querySelectorAll('#qualSeg button').forEach(b => b.classList.toggle('on', b.dataset.q === QUALITY)); }
function onResize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); composer?.setSize(innerWidth, innerHeight);
}

// أقرب عنصر تفاعلي
let focus = null;
function findFocus() {
  if (!started || cine || hud.panelOpen || buying || tasks.busy || !input.enabled) return null;
  const p = player.position;
  if (seat) return { kind: 'stand', text: 'قومي من المقعد' };
  const tf = tasks.focus(p);
  if (tf) return tf;
  const c = world.canteen;
  if (p.distanceTo(c.counter) < c.zoneRadius && p.z < -26.5 && c.inside(p)) return { kind: 'counter', text: 'اطلبي من المقصف' };
  if (p.y < 1) {
    let bs = null, bd2 = 0.85;
    for (const st of world.seats) { if (st.taken) continue; const d = Math.hypot(p.x - st.x, p.z - st.z); if (d < bd2) { bd2 = d; bs = st; } }
    if (bs) return { kind: 'seat', seat: bs, text: heldFood ? 'اجلسي وتناولي وجبتكِ' : 'اجلسي على المقعد' };
  }
  let best = null, bd = 1e9;
  for (const n of world.npcs) {
    if (!n.interactRadius) continue;
    const d = n.position.distanceTo(p);
    if (d < n.interactRadius && d < bd) { bd = d; best = n; }
  }
  if (best) return { kind: 'npc', npc: best, text: `تحدّثي مع ${best.name}` };
  const ep = world.elevator.prompt(p);
  if (ep) return { kind: 'elevator', text: ep };
  return null;
}

const GUIDE_LINES = {
  enter: ['مرحبًا رزان! أنا المساعد الذكي.', 'تابعي عمود الضوء… هو يدلّكِ على هدفكِ.'],
  yard: ['الساحة في نهاية الممر، أمامكِ مباشرة.', 'اسحبي الشاشة لتدوير الكاميرا.'],
  canteen: ['المقصف أمام باب الساحة، تابعي الممر المضيء.', 'لافتة «المقصف» المضيئة تدلّكِ عليه.'],
  meal: ['اقتربي من الكاونتر واختاري وجبتكِ.', 'العصير الطبيعي والزبادي خيار صحي.'],
  class: ['فصلكِ ثاني ثانوي 3 في الطابق الثاني.', 'المصعد الزجاجي بجانب الاستقبال، والدرج على يسار المدخل.'],
  free: ['فصول ثاني ثانوي 1 و2 و3 في الطابق الثاني.', 'مكتب المديرة في الطابق الأرضي عند بداية الممر.', 'من الشرفة العلوية ترين الساحة والمقصف كاملين.'],
};
let guideI = 0;
function controlsLine() { return isTouch ? 'العصا للحركة، وزر اليد للتفاعل.' : 'W A S D للحركة، E للتفاعل، Shift للركض.'; }

function interact() {
  sfx.init();
  if (!focus) return;
  if (focus.kind === 'counter') return openCanteen();
  if (focus.kind === 'seat') return sitDown(focus.seat);
  if (focus.kind === 'stand') return standUp();
  if (focus.kind === 'elevator') { world.elevator.go(world.elevator.level ? 0 : 1, player); hud.prompt(null); return; }
  if (focus.kind === 'task') { tasks.start(focus.id); return; }
  const n = focus.npc;
  sfx.click();
  if (n.key === 'principal' && principalState !== 'office' && !progress.s.greeted) { progress.set('greeted', true); principalState = 'greeted'; }
  if (tasks.onTalk(n)) return;
  let line, vkey = null;
  if (n.opts.isGuide) {
    const nx = tasks.next;
    const set = nx ? [`المهمة التالية: ${nx.name} (${nx.where}).`, 'تابعي عمود الضوء… يدلّكِ على مهمتكِ.', ...GUIDE_LINES.free] : GUIDE_LINES.free;
    line = guideI % 3 === 1 ? controlsLine() : set[guideI % set.length];
    guideI++; n.talk();
  } else { line = n.talk(); if (n.key) vkey = `${n.key}:${(n.li - 1) % n.lines.length}`; }
  hud.dialog(n.name, line);
  if (vkey) voices.play(vkey, progress.s.muted);
}

// ---------------- المديرة هيفاء: ترحيب ثم المكتب ----------------
let principalState = 'lobby';
const isVisible = (n) => n.root.visible && n.position.distanceTo(camera.position) < 30;
function sendPrincipalToOffice() {
  const pr = world.cast.principal, c = world.rooms.principalSpot, yaw = world.rooms.principalYaw;
  // كرسي المكتب: يتقدم الجذر 0.3م ليستقر الحوض على المقعد
  pr.root.position.set(c.x + Math.sin(yaw) * 0.3, c.y, c.z + Math.cos(yaw) * 0.3); pr.yaw = yaw; pr.root.rotation.y = yaw;
  pr.opts.sit = true; pr.ch.sit(true); pr.path = null; principalState = 'office';
}
function updatePrincipal() {
  const pr = world.cast.principal; if (!pr || principalState === 'office') return;
  const d = pr.position.distanceTo(player.position);
  if (principalState === 'lobby' && !progress.s.greeted && d < 6.5) {
    principalState = 'greeted'; progress.set('greeted', true);
    pr.ch.gesture('talk', 3);
    hud.dialog('المديرة هيفاء', 'أهلًا بكِ يا رزان في مدرستنا! بانتظار إنجازات فريقنا!'); voices.play('principal:0', progress.s.muted);
    sfx.objective();
  }
  // بعد أن تبتعد رزان عن البهو تعود المديرة إلى مكتبها في الطابق الثاني
  if (principalState === 'greeted' && (d > 15 || player.position.y > 2) && !isVisible(pr)) sendPrincipalToOffice();
}

// ---------------- المقصف: اختيار الوجبة ----------------
let buying = false, heldFood = null, tableFood = null, seat = null;

// ---------------- الجلوس في المقصف ----------------
function sitDown(st) {
  seat = st; st.taken = true; hud.hideDialog(); sfx.click();
  const sx = st.x + Math.sin(st.yaw) * 0.3, sz = st.z + Math.cos(st.yaw) * 0.3;
  player.seated = true; player.speed = 0;
  gsap.to(player, { yaw: player.yaw + Math.atan2(Math.sin(st.yaw - player.yaw), Math.cos(st.yaw - player.yaw)), duration: 0.3 });
  gsap.to(player.position, { x: sx, z: sz, duration: 0.35, ease: 'power2.out' });
  razan.sit(true);
  // إن كانت تحمل وجبة: تضعها على الطاولة أمامها
  if (heldFood) {
    if (tableFood) tableFood.removeFromParent();
    const f = heldFood; heldFood = null; tableFood = f;
    scene.attach(f);
    const dx = st.x - st.tx, dz = st.z - st.tz, L = Math.hypot(dx, dz);
    gsap.to(f.position, { x: st.tx + dx / L * 0.34, y: st.top, z: st.tz + dz / L * 0.34, duration: 0.6, delay: 0.35, ease: 'power2.inOut' });
    gsap.to(f.rotation, { x: 0, y: st.yaw, z: 0, duration: 0.6, delay: 0.35 });
    setTimeout(() => { hud.toast('بالعافية!', 'استمتعي بوجبتكِ'); sfx.pickup(); }, 900);
  }
}
function standUp(snap = false) {
  const st = seat; if (!st) return; seat = null; st.taken = false;
  player.seated = false; razan.sit(false);
  if (snap) return;
  const back = { x: st.x - Math.sin(st.yaw) * 0.4, z: st.z - Math.cos(st.yaw) * 0.4 };
  gsap.to(player.position, { ...back, duration: 0.35, ease: 'power2.out', onComplete: () => world.colliders.resolve(player.position, player.radius) });
}
function openCanteen() {
  input.enabled = false;
  seller.ch.lookTarget = player.position.clone().setY(1.5);
  hud.dialog('موظفة المقصف', 'أهلًا وسهلًا! ماذا تختارين اليوم؟'); seller.ch.gesture('talk', 2.5);
  hud.openMenu(MENU, (item) => buyMeal(item));
  const restore = () => { if (!buying) input.enabled = true; };
  document.querySelectorAll('#menuPanel [data-close]').forEach(b => b.addEventListener('click', restore, { once: true }));
  $('menuPanel').addEventListener('pointerdown', (e) => { if (e.target === $('menuPanel')) restore(); }, { once: true });
}

function buyMeal(item) {
  buying = true; input.enabled = false; hud.hideDialog();
  // التفات رزان نحو الكاونتر
  player.yaw = Math.PI;
  seller.ch.gesture('interact');
  sfx.pickup();
  const food = foodMesh(item.id); food.scale.setScalar(1.6);
  const tray = world.canteen.trayPos.clone();
  food.position.copy(tray).add(new THREE.Vector3(0, 0.05, -0.6));
  scene.add(food);
  burst(tray.clone().add(new THREE.Vector3(0, 0.2, 0)), 0xffcf8a);
  if (heldFood) { heldFood.removeFromParent(); heldFood = null; }
  if (tableFood) { tableFood.removeFromParent(); tableFood = null; }
  const tl = gsap.timeline();
  tl.to(food.position, { x: tray.x, z: tray.z, duration: 0.6, ease: 'power2.out' })
    .to(food.rotation, { y: Math.PI * 2, duration: 0.9, ease: 'power1.inOut' }, 0)
    .to(food.position, { y: tray.y + 0.35, duration: 0.35, ease: 'power2.out' })
    .add(() => {
      // تنتقل الوجبة إلى يد رزان
      razan.gesture('pickup');
      const hand = razan.rig.bones.RightHand.bone;
      const target = hand.getWorldPosition(new THREE.Vector3());
      gsap.to(food.position, { x: target.x, y: target.y, z: target.z, duration: 0.45, ease: 'power2.in', onComplete: () => {
        food.scale.setScalar(1.0);
        food.position.set(0, 0, 0); food.rotation.set(0, 0, 0);
        const holder = new THREE.Group(); holder.add(food);
        holder.position.copy(hand.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(0, -0.06, 0));
        scene.add(holder); hand.attach(holder);
        heldFood = holder;
        finishMeal(item);
      } });
    });
}

function finishMeal(item) {
  const first = !progress.done('meal');
  progress.set('meal', item.id);
  progress.set('points', (progress.s.points ?? 0) + 1);
  if (first) progress.completeTask(tasks.byId.meal); else progress.addXp(5);
  sfx.success();
  burst(player.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 0x8be6ff, 70);
  hud.toast('تم الإنجاز!', first ? `${item.name} • +50 XP • نقطة إنجاز` : `${item.name} • +5 XP`);
  setTimeout(() => razan.gesture('cheer'), 700);
  setTimeout(() => { hud.dialog('موظفة المقصف', 'بالعافية يا رزان!'); buying = false; input.enabled = true; }, 900);
}

// جزيئات احتفال خفيفة
const bursts = [];
function burst(pos, color, n = 40) {
  const g = new THREE.BufferGeometry(); const P = new Float32Array(n * 3), Vv = [];
  for (let i = 0; i < n; i++) { P.set([pos.x, pos.y, pos.z], i * 3); Vv.push(new THREE.Vector3((Math.random() - .5) * 3, Math.random() * 3 + 1, (Math.random() - .5) * 3)); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const m = new THREE.PointsMaterial({ color, size: 0.09, transparent: true, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(g, m); scene.add(pts);
  bursts.push({ pts, Vv, life: 1.2 });
}
function updateBursts(dt) {
  for (let i = bursts.length - 1; i >= 0; i--) {
    const b = bursts[i]; b.life -= dt;
    const P = b.pts.geometry.attributes.position;
    for (let k = 0; k < b.Vv.length; k++) { b.Vv[k].y -= 4.5 * dt; P.setXYZ(k, P.getX(k) + b.Vv[k].x * dt, P.getY(k) + b.Vv[k].y * dt, P.getZ(k) + b.Vv[k].z * dt); }
    P.needsUpdate = true; b.pts.material.opacity = Math.max(0, b.life / 1.2);
    if (b.life <= 0) { scene.remove(b.pts); b.pts.geometry.dispose(); bursts.splice(i, 1); }
  }
}

// ---------------- المشهد الافتتاحي ----------------
let started = false, cine = null, lastObj = '';
function startGame() {
  const nm = ($('nameInput')?.value || '').trim().slice(0, 24);
  if (nm) progress.set('name', nm);
  hud.setPlayerName(progress.s.name);
  sfx.init(); sfx.setMuted(progress.s.muted); if (progress.s.music) sfx.toggleMusic(true);
  $('loading').classList.add('fade'); setTimeout(() => $('loading').hidden = true, 650);
  started = true;
  player.cinematic = true;
  $('skipBtn').hidden = false; $('cineTitle').hidden = false;
  gsap.fromTo('#cineTitle', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.2, delay: 0.4 });
  const cam = { x: 26, y: 24, z: -50, tx: 0, ty: 3, tz: -28 };
  player.updateCamera(0, true);
  const end = player.camPos.clone();
  const endT = player.pivot.clone().add(new THREE.Vector3(0, 0.1, 0));
  cine = gsap.timeline({ onUpdate: () => { camera.position.set(cam.x, cam.y, cam.z); camera.lookAt(cam.tx, cam.ty, cam.tz); }, onComplete: endCine });
  cine.to(cam, { x: -16, y: 15, z: -14, tx: 0, ty: 2.5, tz: -27, duration: 2.6, ease: 'sine.inOut' })
    .to(cam, { x: 0, y: 16, z: 8, tx: 0, ty: 4, tz: -22, duration: 2.0, ease: 'sine.inOut' })
    .to(cam, { x: 12, y: 8, z: 52, tx: 0, ty: 5.5, tz: 26, duration: 2.6, ease: 'sine.inOut' })
    .to(cam, { x: end.x, y: end.y, z: end.z, tx: endT.x, ty: endT.y, tz: endT.z, duration: 1.8, ease: 'power2.inOut' });
  const skip = () => { if (cine) { cine.progress(1); } };
  $('skipBtn').onclick = skip;
}
function endCine() {
  cine = null; player.cinematic = false; player.snapCamera();
  $('skipBtn').hidden = true;
  gsap.to('#cineTitle', { opacity: 0, duration: 0.6, onComplete: () => $('cineTitle').hidden = true });
  $('hud').hidden = false;
  gsap.from('.hud-player, .hud-map, .hud-btns, #touch', { opacity: 0, y: -8, duration: 0.6, stagger: 0.05, clearProps: 'opacity,transform' });
  hud.objective(tasks.objective());
  // إن كانت قد اختارت وجبة سابقًا تبدأ وهي تحملها؟ لا — نكتفي بحفظ النقاط
  canvas.focus();
}

// ---------------- الحلقة الرئيسية ----------------
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4();
const timer = new THREE.Timer(); timer.connect?.(document);
let t = 0, slowT = 0, prOffset = 0;
function loop() {
  requestAnimationFrame(loop);
  timer.update(); const dt = Math.min(timer.getDelta(), 0.05); t += dt;
  const inp = input.read();
  if (seat && !cine) {
    // تحريك العصا أو المفاتيح يُنهي الجلوس، والتنقل الفوري يلغيه
    if (Math.hypot(player.position.x - seat.x, player.position.z - seat.z) > 1.2) standUp(true);
    else if (Math.hypot(inp.x, inp.y) > 0.4 && !gsap.isTweening(player.position)) standUp();
  }
  if (started) player.update(dt, cine ? { x: 0, y: 0, run: false, look: { dx: 0, dy: 0 } } : inp, t);
  else { // دوران بطيء خلف شاشة البداية
    const a = t * 0.05; camera.position.set(Math.sin(a) * 46, 24, 4 + Math.cos(a) * 46); camera.lookAt(0, 2, -6);
    player.ch.update(dt);
  }
  const others = world.npcs.map(n => n.position);
  for (const d of world.doors) d.update(dt, player.position, others);
  world.elevator.update(dt, player);
  camera.updateMatrixWorld(); _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
  for (const n of world.npcs) n.update(dt, t, player, camera.position, _fr);
  for (const f of world.anim) f(t, dt);
  updateBursts(dt);

  // الظل يتبع رزان
  sun.position.copy(player.position).addScaledVector(sunDir, 60); sun.target.position.copy(player.position);

  if (started && !cine) {
    // الأهداف
    const o = tasks.objective();
    if (o.text !== lastObj) { lastObj = o.text; hud.objective(o); }
    if (!progress.s.entered && Math.hypot(player.position.x, player.position.z - 19) < 4.5) { progress.set('entered', true); progress.addXp(10); hud.toast('أهلًا بكِ!', '+10 XP'); sfx.objective(); }
    if (o.target) {
      const d = player.position.distanceTo(o.target);
      hud.distance(d);
      beacon.visible = d > 1.8 && !tasks.markers;
      beacon.position.copy(o.target);
    } else { beacon.visible = false; hud.distance(null); }
    tasks.update(dt, t); bell.update(dt);
    updatePrincipal();
    // التفاعل
    focus = findFocus();
    if (focus?.kind === 'npc') focus.npc.engaged = Math.max(focus.npc.engaged ?? 0, 0.4);
    hud.prompt(focus?.text);
    hud.minimap(player, o.target ? [o.target.x, o.target.z] : null, world.npcs, dt);
  }

  // تكيّف الأداء: خفض الدقة إن انخفض معدل الإطارات
  if (dt > 1 / 26) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
  if (slowT > 2.5 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.25)); composer?.setPixelRatio?.(renderer.getPixelRatio()); slowT = 0; }

  if (composer) composer.render(); else renderer.render(scene, camera);
}

$('startBtn').onclick = startGame;
boot().catch((e) => {
  console.error(e);
  const el = $('loadErr'); el.hidden = false;
  el.innerHTML = 'تعذّر تحميل بعض ملفات اللعبة. تأكدي من الاتصال ثم <button class="pill-btn" onclick="location.reload()">أعيدي المحاولة</button>';
});

// للاختبار الآلي
window.__game = { get tasks() { return tasks; }, get bell() { return bell; }, voices, world, get player() { return player; }, progress, startGame, get focus() { return focus; }, interact, buyMeal, MENU, camera, renderer };
