// الواجهة: معلومات اللاعبة، الهدف الحالي، الخريطة، الحوار، الإشعارات، القوائم
import { icon } from './icons.js';
import { BADGES, TOTAL_TASKS } from '../systems/progress.js';
import { showCertificate } from './minigames.js';
import { mapShapes, mapLabels } from '../world/kit.js';

const $ = (id) => document.getElementById(id);

// رسوم الوجبات (SVG مخصص بنفس الأسلوب)
export function foodSVG(id) {
  const wrap = (inner) => `<svg viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="g_${id}" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="40" cy="40" r="36" fill="rgba(255,255,255,.07)"/><circle cx="40" cy="40" r="36" fill="url(#g_${id})"/>${inner}</svg>`;
  switch (id) {
    case 'sandwich': return wrap(`<path d="M16 46 Q40 30 64 46 L60 52 Q40 44 20 52Z" fill="#e2b06a"/><path d="M18 50 Q40 40 62 50 L62 54 Q40 46 18 54Z" fill="#7cc35a"/><path d="M19 53 Q40 45 61 53 L60 56 Q40 49 20 56Z" fill="#ffd966"/><path d="M18 56 Q40 48 62 56 L60 62 Q40 56 20 62Z" fill="#d79b52"/>`);
    case 'zaatar': return wrap(`<ellipse cx="40" cy="48" rx="25" ry="12" fill="#d9a35f"/><ellipse cx="40" cy="45" rx="21" ry="9" fill="#6c8a3a"/><g fill="#a8c46a"><circle cx="32" cy="44" r="1.6"/><circle cx="42" cy="42" r="1.4"/><circle cx="48" cy="47" r="1.6"/><circle cx="37" cy="48" r="1.3"/></g>`);
    case 'fruit': return wrap(`<path d="M22 40 H58 L53 62 H27Z" fill="rgba(255,255,255,.55)"/><circle cx="32" cy="38" r="6" fill="#ff5d5d"/><circle cx="42" cy="35" r="6" fill="#ffb347"/><circle cx="50" cy="39" r="5.5" fill="#9be15d"/><circle cx="38" cy="42" r="5" fill="#c9a7ff"/><circle cx="47" cy="44" r="4.5" fill="#ffe066"/>`);
    case 'juice': return wrap(`<rect x="31" y="28" width="18" height="36" rx="5" fill="#ff9f1c"/><rect x="35" y="20" width="10" height="10" rx="3" fill="#ff9f1c"/><rect x="34" y="16" width="12" height="6" rx="2" fill="#2f9e44"/><rect x="31" y="40" width="18" height="10" fill="#fff" opacity=".9"/><circle cx="40" cy="45" r="3" fill="#ff9f1c"/>`);
    case 'yogurt': return wrap(`<path d="M26 34 H54 L50 62 H30Z" fill="#f6f2ff"/><rect x="24" y="30" width="32" height="6" rx="3" fill="#b388ff"/><circle cx="35" cy="48" r="3" fill="#7b5cff"/><circle cx="44" cy="52" r="3" fill="#9b7dff"/><circle cx="42" cy="44" r="2.4" fill="#7b5cff"/>`);
    case 'water': return wrap(`<rect x="31" y="28" width="18" height="36" rx="6" fill="#9fe3ff" opacity=".85"/><rect x="35" y="20" width="10" height="10" rx="3" fill="#9fe3ff"/><rect x="34" y="16" width="12" height="6" rx="2" fill="#2b6cb0"/><path d="M34 34 Q40 38 46 34" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`);
  }
  return wrap('');
}

export class Hud {
  constructor(progress, sfx) {
    this.p = progress; this.sfx = sfx;
    this.mm = $('minimap').getContext('2d');
    this.mmT = 0;
    $('btnAch').innerHTML = icon('trophy', 24); $('btnSet').innerHTML = icon('settings', 24);
    $('actIco').innerHTML = icon('hand', 30); $('runIco').innerHTML = icon('footprints', 24);
    $('dlgClose').innerHTML = icon('x', 18); $('menuIco').innerHTML = icon('utensils-crossed', 26);
    $('achIco').innerHTML = icon('trophy', 26); $('setIco').innerHTML = icon('settings', 26);
    $('resetBtn').innerHTML = icon('rotate-ccw', 18) + 'إعادة';
    $('teacherBtn').innerHTML = icon('graduation-cap', 18) + 'فتح';
    $('certBtn').innerHTML = icon('award', 18) + 'عرض شهادة الإنجاز';
    $('certBtn').onclick = () => { this.closePanels(true); showCertificate(this.p.playerName, BADGES.filter(b => this.p.s.badges.includes(b.id)).map(b => b.name)); };
    this.setPlayerName(this.p.s.name);
    document.querySelectorAll('[data-close]').forEach(b => { b.innerHTML = icon('x', 22); b.onclick = () => this.closePanels(); });
    document.querySelectorAll('.panel').forEach(p => p.addEventListener('pointerdown', (e) => { if (e.target === p) this.closePanels(); }));
    $('dlgClose').onclick = () => this.hideDialog();
    this.updateSound();
    this.stats();
  }
  setPlayerName(n) { $('pname').textContent = n ? `اللاعبة: ${n}` : ''; }
  updateSound() { $('btnSnd').innerHTML = icon(this.p.s.muted ? 'volume-x' : 'volume-2', 24); $('musicBtn').innerHTML = icon('music', 18) + (this.p.s.music ? 'تعمل' : 'متوقفة'); }
  stats() {
    const xp = this.p.s.xp, lv = this.p.level, into = xp % 100;
    $('lvl').textContent = `المستوى ${lv}`;
    $('xpBar').style.width = into + '%';
    $('xpTxt').textContent = `${into} / 100 XP`;
    $('stLvl').textContent = lv; $('stXp').textContent = xp; $('stTasks').textContent = `${this.p.s.tasks.length}/${TOTAL_TASKS}`;
    if (this.tasks) $('taskList').innerHTML = this.tasks.list.map(t => {
      const d = this.p.done(t.id);
      return `<div class="task-item ${d ? 'done' : ''}"><span class="ti">${icon(d ? 'check' : t.icon, 20)}</span><div><b>${t.name}</b><small>${t.where}</small></div></div>`;
    }).join('');
    $('certBtn').hidden = !this.p.s.badges.includes('star');
    $('badges').innerHTML = BADGES.map(b => {
      const got = this.p.s.badges.includes(b.id);
      return `<div class="bdg ${got ? 'got' : ''}"><div class="medal">${icon(got ? 'award' : 'lock', 28)}</div><b>${b.name}</b><small>${got ? 'حصلتِ عليه!' : b.how}</small></div>`;
    }).join('');
  }
  objective(o, pulse = true) {
    $('objIco').innerHTML = icon(o.icon, 22);
    $('objText').textContent = o.text;
    $('objDist').textContent = '';
    if (pulse) { const el = $('obj'); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); }
  }
  distance(d) { $('objDist').textContent = d == null ? '' : `${Math.max(1, Math.round(d))} م`; }
  prompt(text) {
    const el = $('prompt');
    if (text) { $('promptText').textContent = text; el.classList.add('show'); $('btnAct').classList.add('ready'); }
    else { el.classList.remove('show'); $('btnAct').classList.remove('ready'); }
  }
  dialog(who, say) {
    $('dlgWho').textContent = who; $('dlgSay').textContent = say;
    const d = $('dialog'); d.classList.add('show');
    clearTimeout(this._dt); this._dt = setTimeout(() => this.hideDialog(), 4200);
  }
  hideDialog() { $('dialog').classList.remove('show'); }
  toast(title, sub) {
    $('toastTitle').textContent = title; $('toastSub').textContent = sub ?? '';
    const t = $('toast'); t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2400);
  }
  openMenu(items, onPick) {
    $('menuGrid').innerHTML = items.map(it => `<button class="food" data-id="${it.id}">${foodSVG(it.id)}<b>${it.name}</b><small>${it.note}</small></button>`).join('');
    $('menuGrid').querySelectorAll('.food').forEach(b => b.onclick = () => { this.closePanels(); onPick(items.find(i => i.id === b.dataset.id)); });
    this.openPanel('menuPanel');
  }
  openPanel(id) { this.closePanels(true); $(id).hidden = false; this.sfx.open(); this.panelOpen = true; if (window.gsap) gsap.fromTo(`#${id} .card`, { y: 24, opacity: 0, scale: .97 }, { y: 0, opacity: 1, scale: 1, duration: .35, ease: 'power3.out' }); }
  closePanels(silent) { document.querySelectorAll('.panel').forEach(p => p.hidden = true); this.panelOpen = false; if (!silent) this.sfx.click(); }

  // الخريطة المصغرة (تُرسم بمعدل منخفض لتوفير الأداء)
  minimap(player, target, npcs, dt) {
    this.mmT -= dt; if (this.mmT > 0) return; this.mmT = 0.08;
    const c = this.mm, S = 300, scale = 4.2;
    const px = player.position.x, pz = player.position.z, rot = player.camYaw;
    c.clearRect(0, 0, S, S);
    c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, 7); c.clip();
    c.fillStyle = '#141a33'; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.rotate(rot); c.scale(scale, scale); c.translate(-px, -pz);
    const up = player.position.y > 2;
    for (const r of mapShapes) {
      if (r.kind === 'upper' && !up) continue;
      c.fillStyle = r.color; c.globalAlpha = r.kind === 'base' ? 0.9 : (up && r.kind !== 'upper' ? 0.35 : 0.85);
      c.fillRect(r.minX, r.minZ, r.maxX - r.minX, r.maxZ - r.minZ);
    }
    c.globalAlpha = 1;
    for (const n of npcs) { c.fillStyle = n.ch.isRobot ? '#9fe3ff' : '#c9bfff'; c.beginPath(); c.arc(n.position.x, n.position.z, 0.7, 0, 7); c.fill(); }
    if (target) {
      c.strokeStyle = '#ffcf8a'; c.lineWidth = 0.5; c.beginPath(); c.arc(target[0], target[1], 2.2, 0, 7); c.stroke();
      c.fillStyle = '#ffcf8a'; c.beginPath(); c.arc(target[0], target[1], 1, 0, 7); c.fill();
    }
    c.restore();
    // التسميات بخط عمودي ثابت
    c.save(); c.font = '700 22px Tajawal'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.9)';
    for (const l of mapLabels) {
      if (!!l.upper !== up && (l.upper || ['مكتب المديرة', 'المختبر', 'المكتبة', 'الورشة'].includes(l.t))) continue;
      const dx = l.x - px, dz = l.z - pz;
      const x = (dx * Math.cos(rot) - dz * Math.sin(rot)) * scale + S / 2, y = (dx * Math.sin(rot) + dz * Math.cos(rot)) * scale + S / 2;
      if (Math.hypot(x - S / 2, y - S / 2) < S / 2 - 24) c.fillText(l.t, x, y);
    }
    c.restore();
    // مؤشر رزان
    c.save(); c.translate(S / 2, S / 2); c.rotate(rot - player.yaw + Math.PI);
    c.fillStyle = '#5fd2ff'; c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -16); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.fill(); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(170,220,255,.5)'; c.lineWidth = 4; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2, 0, 7); c.stroke();
  }
}
