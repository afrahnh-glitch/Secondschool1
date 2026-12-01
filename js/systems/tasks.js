// مدير المهام التسع: الاقتراح التالي، المنارة، التفاعل مع الأجسام والشخصيات، تغيّرات البيئة عند النجاح
import * as THREE from 'three';
import { wiresGame, energyGame, robotGame, patternGame, teamGame, inclineGame, showCertificate } from '../ui/minigames.js';
import { MarkerSet } from '../world/markers.js';
import { BADGES } from './progress.js';
import { canvasTex, FONT } from '../world/text.js';

// حوارات قصيرة لكل شخصية: قبل المهمة وبعدها
export const DIALOG = {
  noura: { task: 'team', ask: 'رزان، ساعديني في تنظيم الفريق!', thanks: 'لوحة الفريق مكتملة… شكرًا رزان!' },
  lin: { task: 'board', ask: 'رزان، ساعديني في إصلاح السبورة!', thanks: 'السبورة تعمل الآن… أنتِ رائعة!' },
  jood: { task: 'reactor', ask: 'هيا نشغّل الطاقة النظيفة! اقتربي من المفاعل.', thanks: 'المفاعل يعمل بطاقة الشمس!' },
  sara: { task: 'robot', ask: 'هل تستطيعين تحريك الروبوت؟ اقتربي منه.', thanks: 'وصل الروبوت للهدف… برمجة ممتازة!' },
  lama: { task: 'library', ask: 'اختاري الشكل الصحيح! اقتربي من النواة.', thanks: 'أضاءت النواة… تفكير مبدع!' },
  dana: { task: 'explore', ask: 'تعالي نستكشف الساحة! اجمعي العلامات المضيئة.', thanks: 'استكشفنا الساحة كلها!' },
  teacher: { task: 'physics', ask: 'جاهزة لتجربة فيزيائية؟', thanks: 'أحسنتِ! كلما زاد الميل زاد التسارع.' },
  principal: { task: 'tour', ask: 'تجوّلي في مرافق المدرسة: الشرفة والمكتبة وفصلكِ.', thanks: 'بانتظار إنجازات فريقنا!' },
};

export class TaskManager {
  constructor(ctx) {
    Object.assign(this, ctx);            // world, player, progress, hud, sfx, voices, input, burst
    const W = this.world, R = W.rooms, cast = W.cast;
    this.busy = false; this.markers = null; this.markerTask = null;
    this.list = [
      { id: 'team', name: 'تنظيم الفريق', where: 'البهو • نورة', icon: 'list-checks', npc: 'noura', target: () => cast.noura.position },
      { id: 'library', name: 'لغز المكتبة', where: 'المكتبة • لمى', icon: 'sparkles', obj: R.aiCore.pos, radius: 2.3, prompt: 'حلّي لغز النواة', target: () => R.aiCore.pos },
      { id: 'reactor', name: 'تشغيل الطاقة النظيفة', where: 'المختبر • جود', icon: 'zap', badge: 'scientist', obj: R.reactor.pos, radius: 2.3, prompt: 'شغّلي المفاعل', target: () => R.reactor.pos },
      { id: 'robot', name: 'تحريك الروبوت', where: 'الورشة • سارة', icon: 'bot', badge: 'coder', obj: R.robotPad.start, radius: 2.0, prompt: 'برمجي الروبوت', target: () => R.robotPad.start },
      { id: 'explore', name: 'استكشاف الساحة', where: 'الساحة • دانة', icon: 'trees', badge: 'eco', npc: 'dana', target: () => cast.dana.position },
      { id: 'meal', name: 'وجبة من المقصف', where: 'المقصف', icon: 'utensils-crossed', target: () => W.canteen.counter },
      { id: 'board', name: 'إصلاح السبورة الذكية', where: 'ثاني ثانوي 3 • لين', icon: 'gauge', badge: 'tech', obj: R.classes[3].pos, radius: 2.8, prompt: 'أصلحي السبورة', target: () => R.classes[3].pos },
      { id: 'physics', name: 'تجربة المعلمة أفراح', where: 'المختبر والممر', icon: 'graduation-cap', npc: 'teacher', target: () => cast.teacher.position },
      { id: 'tour', name: 'جولة المديرة', where: 'مكتب المديرة', icon: 'map-pin', badge: 'explorer', npc: 'principal', target: () => cast.principal.position },
    ];
    this.byId = Object.fromEntries(this.list.map(t => [t.id, t]));
    this.buildTeamBoard();
    this.applyDoneStates(true);
  }

  // ---------- الحالة البصرية للمهام المنجزة ----------
  applyDoneStates(instant = false) {
    const R = this.world.rooms, p = this.progress;
    const anim = (obj, key, v) => instant || !window.gsap ? (obj[key] = v) : gsap.to(obj, { [key]: v, duration: 1.6, ease: 'power2.out' });
    if (p.done('reactor')) anim(R.reactor, 'on', 1);
    if (p.done('library')) anim(R.aiCore, 'on', 1);
    if (p.done('board')) this.boardOn(instant);
    if (p.done('robot')) { const rb = this.world.cast.robot; rb.root.position.set(R.robotPad.target.x, 0, R.robotPad.target.z); rb.yaw = Math.PI / 2; rb.root.rotation.y = rb.yaw; }
    this.drawTeamBoard();
  }
  boardOn(instant) {
    const b = this.world.rooms.board, holo = this.world.rooms.classes[3].holo;
    b.material.map = canvasTex(1024, 490, (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f2a55'); g.addColorStop(1, '#3a2a7a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = `800 70px ${FONT}`; ctx.fillText('فيزياء ٢ • حفظ الطاقة', W / 2, 110);
      ctx.font = `600 48px ${FONT}`; ctx.fillStyle = '#9fe3ff'; ctx.fillText('ط ح + ط و = ثابت', W / 2, 210);
      ctx.strokeStyle = '#ffcf8a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(140, 420); ctx.quadraticCurveTo(512, 140, 884, 420); ctx.stroke();
      ctx.fillStyle = '#ffcf8a'; ctx.beginPath(); ctx.arc(300, 318, 20, 0, 7); ctx.fill();
      ctx.font = `500 34px ${FONT}`; ctx.fillStyle = '#d9d2ff'; ctx.fillText('أهلًا ثاني ثانوي 3', W / 2, 465);
    });
    b.material.emissive.set(0xffffff); b.material.emissiveMap = b.material.map; b.material.emissiveIntensity = 0.9; b.material.needsUpdate = true;
    holo.material.opacity = instant ? 0.16 : 0;
    if (!instant && window.gsap) gsap.to(holo.material, { opacity: 0.16, duration: 1.4 });
    if (!this.holoModel) {
      const m = new THREE.Mesh(new THREE.TorusKnotGeometry(0.32, 0.09, 96, 12), new THREE.MeshStandardMaterial({ color: 0x9fe3ff, emissive: 0x52d6ff, emissiveIntensity: 1.2, transparent: true, opacity: 0.8, toneMapped: false }));
      m.position.copy(holo.position).add(new THREE.Vector3(0, -0.6, 0)); this.world.scene.add(m); this.holoModel = m;
      this.world.anim.push((t, dt) => { m.rotation.y += dt; m.rotation.x = Math.sin(t) * 0.3; });
    }
  }

  // لوحة الفريق في البهو
  buildTeamBoard() {
    const g = new THREE.Group();
    this.teamMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9), this.teamMat); g.add(m);
    const f = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.0, 0.05), this.world.M.darkMetal); f.position.z = -0.04; g.add(f);
    g.position.set(4.6, 2.15, 12.27); this.world.scene.add(g);
  }
  drawTeamBoard() {
    const p = this.progress, organized = p.done('team');
    const rows = [['رزان', 'قائدة الفريق', null], ['لين', 'السبورة الذكية', 'board'], ['جود', 'الطاقة النظيفة', 'reactor'], ['سارة', 'برمجة الروبوت', 'robot'], ['لمى', 'لغز المكتبة', 'library'], ['دانة', 'استكشاف الساحة', 'explore']];
    const old = this.teamMat.map;
    this.teamMat.map = canvasTex(1024, 572, (ctx, W, H) => {
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f1a3a'); g.addColorStop(1, '#261a4f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = organized ? 'rgba(120,255,190,.7)' : 'rgba(110,210,255,.5)'; ctx.lineWidth = 6; ctx.strokeRect(10, 10, W - 20, H - 20);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = `800 56px ${FONT}`; ctx.fillText('لوحة الفريق', W / 2, 78);
      rows.forEach(([n, t, id], i) => {
        const y = 150 + i * 70; const done = id && p.done(id);
        ctx.globalAlpha = organized ? 1 : 0.45;
        ctx.textAlign = 'right'; ctx.font = `700 40px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(n, W - 60, y);
        ctx.font = `500 34px ${FONT}`; ctx.fillStyle = organized ? '#9fe3ff' : '#8b93b8'; ctx.fillText(organized ? t : '— ؟ —', W - 240, y);
        ctx.textAlign = 'left'; ctx.font = `700 34px ${FONT}`; ctx.fillStyle = done ? '#6dffb0' : 'rgba(255,255,255,.35)';
        ctx.fillText(id ? (done ? '✔ تم' : '…') : '★', 60, y);
        ctx.globalAlpha = 1;
      });
    });
    old?.dispose?.();
  }

  // ---------- الاقتراح التالي ----------
  get next() { return this.list.find(t => !this.progress.done(t.id)); }
  objective() {
    if (!this.progress.s.entered) return { text: 'ادخلي المدرسة', icon: 'door-open', target: new THREE.Vector3(0, 0, 19) };
    if (this.markers) {
      const n = this.markers.nearest(this.player.position);
      const total = this.markers.items.length, got = total - this.markers.remaining;
      return { text: `${this.markerTask === 'tour' ? 'جولة المديرة' : 'اجمعي العلامات'} (${got}/${total})`, icon: 'map-pin', target: n?.g.position };
    }
    const t = this.next;
    if (!t) return { text: 'أنجزتِ كل المهام! استكشفي بحرية', icon: 'star', target: null };
    return { text: t.name, icon: t.icon, target: t.target() };
  }

  // ---------- التفاعل ----------
  focus(p) {
    if (this.busy) return null;
    for (const t of this.list) {
      if (!t.obj || this.progress.done(t.id)) continue;
      if (Math.abs(p.y - t.obj.y) < 1.2 && Math.hypot(p.x - t.obj.x, p.z - t.obj.z) < t.radius) return { kind: 'task', id: t.id, text: t.prompt };
    }
    return null;
  }
  async start(id) {
    if (this.busy) return;
    const t = this.byId[id]; this.busy = true; this.input.enabled = false; this.hud.prompt(null); this.hud.hideDialog();
    let ok = false;
    try {
      if (id === 'board') ok = await wiresGame();
      else if (id === 'reactor') ok = await energyGame();
      else if (id === 'library') ok = await patternGame();
      else if (id === 'team') ok = await teamGame();
      else if (id === 'physics') ok = await inclineGame();
      else if (id === 'robot') ok = await this.robotFlow();
    } finally { this.busy = false; this.input.enabled = true; }
    if (ok) this.complete(t);
  }
  // الحديث مع شخصية مرتبطة بمهمة؛ يعيد true إن تولّى الحوار
  onTalk(npc) {
    const d = DIALOG[npc.key]; if (!d) return false;
    const done = this.progress.done(d.task);
    const say = (txt, key) => { this.hud.dialog(npc.name, txt); this.voices?.play(`${npc.key}:${key}`, this.progress.s.muted); };
    npc.talking = 3; npc.engaged = 6; npc.ch.gesture(npc.ch.isRobot ? 'Wave' : 'talk');
    if (done) { if (npc.lines?.length && Math.random() < 0.6) return false; say(d.thanks, 'thanks'); return true; }
    say(d.ask, 'ask');
    if (d.task === 'team' || d.task === 'physics') setTimeout(() => this.start(d.task), 900);
    if (d.task === 'explore' && !this.markers) this.startMarkers('explore');
    if (d.task === 'tour' && !this.markers) this.startMarkers('tour');
    return true;
  }
  startMarkers(kind) {
    const L2 = this.world.L2;
    const pts = kind === 'explore'
      ? [{ x: -12, z: -21 }, { x: 15, z: -8.5 }, { x: 14.3, z: -30.5 }]
      : [{ x: 0, z: -3.9, y: L2, label: 'الشرفة' }, { x: -12.5, z: 0.4, label: 'المكتبة' }, { x: 9.3, z: 6.4, y: L2, label: 'ثاني ثانوي 3' }];
    this.markerTask = kind;
    this.markers = new MarkerSet(this.world, pts, {
      color: kind === 'explore' ? 0x9be15d : 0xffcf8a,
      onCollect: (it, left) => { this.sfx.pickup(); this.burst(it.g.position.clone().add(new THREE.Vector3(0, 1.2, 0)), kind === 'explore' ? 0x9be15d : 0xffcf8a, 30); if (left) this.hud.toast(`علامة ${3 - left}/3`, it.p.label ?? ''); },
      onDone: () => { const t = this.byId[kind]; this.markers = null; this.markerTask = null; setTimeout(() => this.complete(t), 400); },
    });
    this.sfx.objective();
  }

  // ---------- الروبوت ----------
  async robotFlow(hint) {
    const order = await robotGame(hint);
    if (!order) return false;
    const R = this.world.rooms, rb = this.world.cast.robot, pad = R.robotPad;
    rb.scripted = true;
    const pos = rb.root.position;
    const tween = (o, v, d) => new Promise(r => gsap.to(o, { ...v, duration: d, ease: 'sine.inOut', onComplete: r }));
    // العودة إلى نقطة البداية
    pos.set(pad.start.x, 0, pad.start.z); rb.yaw = Math.PI; rb.root.rotation.y = rb.yaw;
    if (order[0] !== 'start') { rb.ch.gesture('No'); this.hud.toast('الروبوت لا يعمل!', 'ابدئي بأمر التشغيل'); await new Promise(r => setTimeout(r, 1600)); rb.scripted = false; return this.robotFlow('ابدئي بأمر التشغيل أولًا'); }
    this.sfx.tone(520, 0.2, { type: 'triangle', vol: 0.08 }); rb.ch.gesture('Yes');
    await new Promise(r => setTimeout(r, 900));
    let yaw = Math.PI;
    for (const c of order.slice(1)) {
      if (c === 'right') { yaw -= Math.PI / 2; await tween(rb, { yaw }, 0.5); rb.root.rotation.y = rb.yaw; }
      const dx = Math.round(Math.sin(yaw)) * 3, dz = Math.round(Math.cos(yaw)) * 3;
      rb.scriptSpeed = 1; await tween(pos, { x: pos.x + dx, z: pos.z + dz }, 1.6); rb.scriptSpeed = 0;
    }
    const okPos = Math.hypot(pos.x - pad.target.x, pos.z - pad.target.z) < 0.5;
    if (okPos) { rb.ch.gesture('Dance'); rb.scripted = false; rb.path = null; return true; }
    rb.ch.gesture('No'); this.hud.toast('لم يصل للهدف', 'جرّبي ترتيبًا آخر');
    await new Promise(r => setTimeout(r, 1500));
    pos.set(pad.start.x, 0, pad.start.z); rb.yaw = Math.PI; rb.root.rotation.y = rb.yaw; rb.scripted = false;
    return this.robotFlow('الهدف للأمام ثم لليمين');
  }

  // ---------- عند النجاح ----------
  complete(t) {
    if (!this.progress.completeTask(t)) return;
    const R = this.world.rooms;
    if (t.id === 'reactor') gsap.to(R.reactor, { on: 1, duration: 2 });
    if (t.id === 'library') gsap.to(R.aiCore, { on: 1, duration: 2 });
    if (t.id === 'board') this.boardOn(false);
    this.drawTeamBoard();
    this.sfx.success();
    this.burst(this.player.position.clone().add(new THREE.Vector3(0, 1.6, 0)), 0x8be6ff, 70);
    const badge = t.badge && BADGES.find(b => b.id === t.badge);
    this.hud.toast('تم الإنجاز!', `${t.name} • +50 XP${badge ? ' • وسام ' + badge.name : ''}`);
    setTimeout(() => this.player.ch.gesture('cheer'), 300);
    const npcKey = Object.keys(DIALOG).find(k => DIALOG[k].task === t.id);
    const npc = npcKey && this.world.cast[npcKey];
    if (npc) setTimeout(() => { this.hud.dialog(npc.name, DIALOG[npcKey].thanks); this.voices?.play(`${npcKey}:thanks`, this.progress.s.muted); }, 1400);
  }
  onAllDone() {
    setTimeout(() => {
      this.hud.dialog('المديرة هيفاء', 'أكملتِ كل المهام! أنتِ نجمة المدرسة.');
      this.sfx.success();
      const names = BADGES.filter(b => this.progress.s.badges.includes(b.id)).map(b => b.name);
      setTimeout(() => { this.input.enabled = false; showCertificate(this.progress.playerName, names).then(() => { this.input.enabled = true; }); }, 2600);
    }, 2800);
  }

  update(dt, t) { this.markers?.update(dt, t, this.player); }
  reset() { this.markers?.dispose(); this.markers = null; this.markerTask = null; }
}
