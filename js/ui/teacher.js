// وضع المعلمة: تنقّل فوري بين الأماكن + تسجيل أصوات الحوارات + تشغيل الجرس
import { icon } from './icons.js';
import { DIALOG } from '../systems/tasks.js';

export function openTeacherPanel({ world, player, voices, bell, sfx, input }) {
  const L2 = world.L2;
  const places = [
    ['البهو', 0, 20, Math.PI, 0], ['مكتب المديرة', -4.5, 8.2, -Math.PI / 2, 0], ['المختبر', 4.5, 8.2, Math.PI / 2, 0],
    ['المكتبة', -4.5, 3.0, -Math.PI / 2, 0], ['ورشة الروبوتات', 4.5, 1.2, Math.PI / 2, 0], ['ثاني ثانوي 3', 4.5, 8, Math.PI / 2, L2],
    ['ثاني ثانوي 1 و2', -1.2, 5, -Math.PI / 2, L2], ['الشرفة', 0, -3.2, Math.PI, L2], ['الساحة', 0, -6, Math.PI, 0], ['المقصف', 0, -26.5, Math.PI, 0],
  ];
  const panel = document.createElement('div'); panel.className = 'panel game-panel';
  panel.innerHTML = `<div class="card glass game-card wide"><div class="card-head"><div><h3>${icon('graduation-cap', 26)}وضع المعلمة</h3><p class="sub">تنقّل سريع للعرض أمام الفصل، وتسجيل أصوات الحوارات</p></div><button class="ibtn glass gclose" aria-label="إغلاق">${icon('x', 22)}</button></div>
    <div class="t-sec">${icon('navigation', 18)} انتقلي فورًا إلى</div>
    <div class="tp-grid">${places.map((p, i) => `<button class="pill-btn tp" data-i="${i}">${p[0]}</button>`).join('')}</div>
    <div class="t-sec">${icon('bell', 18)} الجرس <button class="pill-btn" id="bellNow">رنّي جرس الفسحة الآن</button></div>
    <div class="t-sec">${icon('mic', 18)} أصوات الحوارات <small class="muted">تُحفظ على هذا الجهاز وتُسمع عند الحديث مع الشخصية</small></div>
    <div class="voice-list"></div></div>`;
  document.body.appendChild(panel);
  const close = () => { panel.remove(); input.enabled = true; };
  input.enabled = false;
  panel.querySelector('.gclose').onclick = close;
  panel.addEventListener('pointerdown', (e) => { if (e.target === panel) close(); });
  panel.querySelectorAll('.tp').forEach(b => b.onclick = () => {
    const [, x, z, yaw, y] = places[+b.dataset.i];
    player.spawn(x, z, yaw, y); sfx.click(); close();
  });
  panel.querySelector('#bellNow').onclick = () => { bell.now(); close(); };

  // قائمة الجمل القابلة للتسجيل
  const rows = [];
  for (const k of Object.keys(DIALOG)) {
    const npc = world.cast[k]; if (!npc) continue;
    rows.push([`${k}:ask`, npc.name, DIALOG[k].ask], [`${k}:thanks`, npc.name, DIALOG[k].thanks]);
    (npc.lines || []).forEach((l, i) => rows.push([`${k}:${i}`, npc.name, l]));
  }
  const list = panel.querySelector('.voice-list');
  list.innerHTML = rows.map(([key, who, line]) => `<div class="v-row" data-k="${key}"><div><b>${who}</b><span>${line}</span></div>
    <div class="v-btns"><button class="ibtn glass v-rec" title="تسجيل">${icon('mic', 18)}</button><button class="ibtn glass v-play" title="تشغيل">${icon('play', 18)}</button><button class="ibtn glass v-del" title="حذف">${icon('trash-2', 18)}</button></div></div>`).join('');
  const refresh = () => list.querySelectorAll('.v-row').forEach(r => r.classList.toggle('has', voices.has(r.dataset.k)));
  voices.ready.then(refresh);
  let stopFn = null, recBtn = null;
  list.querySelectorAll('.v-row').forEach(r => {
    const key = r.dataset.k;
    r.querySelector('.v-rec').onclick = async (e) => {
      const b = e.currentTarget;
      if (stopFn && recBtn === b) { const blob = await stopFn(); stopFn = null; recBtn = null; b.classList.remove('rec'); b.innerHTML = icon('mic', 18); await voices.save(key, blob); refresh(); sfx.click(); return; }
      if (stopFn) return;
      try { stopFn = await voices.startRecording(); recBtn = b; b.classList.add('rec'); b.innerHTML = icon('square', 18); }
      catch (err) { alertRow(r, 'الميكروفون غير متاح هنا. افتحي اللعبة من رابط GitHub على الآيباد للتسجيل.'); }
    };
    r.querySelector('.v-play').onclick = () => voices.play(key, false);
    r.querySelector('.v-del').onclick = async () => { await voices.remove(key); refresh(); };
  });
  function alertRow(r, t) { let m = r.querySelector('.v-msg'); if (!m) { m = document.createElement('div'); m.className = 'v-msg'; r.appendChild(m); } m.textContent = t; }
}
