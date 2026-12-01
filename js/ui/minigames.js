// الألعاب المصغّرة للمهام: قصيرة، بصرية، تعمل باللمس والفأرة
import { icon } from './icons.js';

let sfx = null;
export function setGameSfx(s) { sfx = s; }

// ---------- لوحة عامة ----------
export function openGame({ title, sub, ico = 'sparkles', render, wide = false }) {
  return new Promise((resolve) => {
    const panel = document.createElement('div');
    panel.className = 'panel game-panel';
    panel.innerHTML = `<div class="card glass game-card ${wide ? 'wide' : ''}">
      <div class="card-head"><div><h3>${icon(ico, 26)}<span></span></h3><p class="sub"></p></div><button class="ibtn glass gclose" aria-label="إغلاق">${icon('x', 22)}</button></div>
      <div class="game-body"></div><div class="game-msg" aria-live="polite"></div></div>`;
    panel.querySelector('h3 span').textContent = title;
    panel.querySelector('.sub').textContent = sub ?? '';
    document.body.appendChild(panel);
    const card = panel.querySelector('.card'), body = panel.querySelector('.game-body'), msg = panel.querySelector('.game-msg');
    if (window.gsap) gsap.fromTo(card, { y: 24, opacity: 0, scale: .97 }, { y: 0, opacity: 1, scale: 1, duration: .35, ease: 'power3.out' });
    sfx?.open();
    let closed = false;
    const close = (ok, delay = 0) => {
      if (closed) return; closed = true;
      setTimeout(() => { panel.remove(); resolve(ok); }, delay);
    };
    const api = {
      body, card,
      say(t, kind = '') { msg.textContent = t; msg.className = 'game-msg show ' + kind; },
      shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); sfx?.tone?.(180, 0.18, { type: 'square', vol: 0.05 }); },
      ok() { sfx?.click(); },
      win(text = 'أحسنتِ!', delay = 1100) {
        api.say(text, 'good'); sfx?.success?.();
        card.classList.add('won');
        close(true, delay);
      },
      close,
    };
    panel.querySelector('.gclose').onclick = () => { sfx?.click(); close(false); };
    render(api);
  });
}

const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const svgNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };

// ---------- 1) إصلاح السبورة: توصيل الأسلاك ----------
const WIRE_ICONS = {
  power: '<path d="M4 -14 L-6 2 L0 2 L-4 14 L7 -3 L1 -3 Z" fill="#1b1f33"/>',
  data: '<path d="M-12 4 Q-6 -8 0 4 T12 4" stroke="#1b1f33" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="0" cy="-8" r="2.5" fill="#1b1f33"/>',
  screen: '<rect x="-12" y="-9" width="24" height="15" rx="3" fill="none" stroke="#1b1f33" stroke-width="3.5"/><path d="M-5 11 H5" stroke="#1b1f33" stroke-width="3.5" stroke-linecap="round"/>',
};
export function wiresGame() {
  return openGame({
    title: 'إصلاح السبورة الذكية', sub: 'صِلي كل سلك بالمنفذ الذي يحمل لونه ورمزه', ico: 'gauge', wide: true,
    render(api) {
      const items = [{ id: 'power', label: 'الطاقة', c: '#ffd166' }, { id: 'data', label: 'البيانات', c: '#5fd2ff' }, { id: 'screen', label: 'الشاشة', c: '#b388ff' }];
      let L = shuffle(items), R = shuffle(items);
      while (R.every((r, i) => r.id === L[i].id)) R = shuffle(items);
      const svg = el('svg', { viewBox: '0 0 600 350', class: 'wire-svg' }); api.body.appendChild(svg);
      el('rect', { x: 395, y: 15, width: 190, height: 320, rx: 22, fill: 'rgba(10,16,40,.55)', stroke: 'rgba(160,220,255,.35)' }, svg);
      const wiresG = el('g', {}, svg), temp = el('path', { stroke: '#fff', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round', opacity: 0 }, svg);
      const Y = [58, 172, 286], plugs = [], sockets = [];
      L.forEach((it, i) => {
        const g = el('g', { transform: `translate(110 ${Y[i]})`, class: 'plug', tabindex: 0 }, svg);
        el('circle', { r: 30, fill: it.c, stroke: '#fff', 'stroke-width': 3 }, g); g.insertAdjacentHTML('beforeend', WIRE_ICONS[it.id]);
        const t = el('text', { y: 50, 'text-anchor': 'middle', fill: '#e6f2ff', 'font-size': 18, 'font-weight': 700 }, g); t.textContent = it.label;
        plugs.push({ it, g, x: 110, y: Y[i], done: false });
      });
      R.forEach((it, i) => {
        const g = el('g', { transform: `translate(490 ${Y[i]})`, class: 'socket' }, svg);
        el('rect', { x: -44, y: -30, width: 88, height: 60, rx: 16, fill: 'rgba(255,255,255,.08)', stroke: it.c, 'stroke-width': 4, 'stroke-dasharray': '8 6' }, g);
        const ic = el('g', { transform: 'scale(1.1)', opacity: 0.9 }, g); ic.innerHTML = WIRE_ICONS[it.id].replaceAll('#1b1f33', it.c);
        sockets.push({ it, g, x: 490, y: Y[i], done: false });
      });
      const pt = (e) => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
      const curve = (a, b) => `M${a.x} ${a.y} C${a.x + 140} ${a.y} ${b.x - 140} ${b.y} ${b.x} ${b.y}`;
      let sel = null, dragging = false, start = null;
      const select = (p) => { plugs.forEach(q => q.g.classList.toggle('sel', q === p)); sel = p; };
      const tryConnect = (s) => {
        if (!sel || s.done) return;
        if (s.it.id === sel.it.id) {
          el('path', { d: curve({ x: sel.x + 34, y: sel.y }, { x: s.x - 44, y: s.y }), stroke: s.it.c, 'stroke-width': 9, fill: 'none', 'stroke-linecap': 'round', class: 'wire-on' }, wiresG);
          sel.done = s.done = true; sel.g.classList.add('done'); s.g.classList.add('done'); api.ok();
          select(null);
          if (plugs.every(p => p.done)) api.win('تعمل السبورة الآن! أحسنتِ!');
          else api.say('رائع! بقي ' + plugs.filter(p => !p.done).length);
        } else { api.shake(s.g); api.say('هذا المنفذ لا يناسب هذا السلك'); }
      };
      plugs.forEach(p => p.g.addEventListener('pointerdown', (e) => { if (p.done) return; e.preventDefault(); select(p); dragging = true; start = pt(e); svg.setPointerCapture(e.pointerId); }));
      svg.addEventListener('pointermove', (e) => { if (!dragging || !sel) return; const q = pt(e); temp.setAttribute('d', curve({ x: sel.x + 34, y: sel.y }, q)); temp.setAttribute('stroke', sel.it.c); temp.setAttribute('opacity', 0.85); });
      svg.addEventListener('pointerup', (e) => {
        temp.setAttribute('opacity', 0);
        if (!dragging) return; dragging = false;
        const q = pt(e); const s = sockets.find(s => Math.hypot(s.x - q.x, s.y - q.y) < 55);
        if (s) tryConnect(s);
      });
      sockets.forEach(s => s.g.addEventListener('pointerdown', (e) => { if (sel && !dragging) { e.preventDefault(); tryConnect(s); } }));
      api.say('اسحبي السلك أو المسيه ثم المسي المنفذ');
    },
  });
}

// ---------- 2) الطاقة النظيفة ----------
const ENERGY_SVG = {
  sun: '<circle cx="40" cy="40" r="15" fill="#ffd166"/><g stroke="#ffd166" stroke-width="4" stroke-linecap="round">' + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<line x1="${40 + Math.cos(a) * 21}" y1="${40 + Math.sin(a) * 21}" x2="${40 + Math.cos(a) * 29}" y2="${40 + Math.sin(a) * 29}"/>`; }).join('') + '</g>',
  coal: '<path d="M14 56 L22 38 L34 44 L44 28 L58 40 L66 56 Z" fill="#3a3f4e"/><path d="M30 26 Q28 16 36 12 Q34 20 40 22" stroke="#8a8f9e" stroke-width="3" fill="none"/>',
  oil: '<rect x="24" y="18" width="32" height="44" rx="5" fill="#5a4a7a"/><rect x="24" y="30" width="32" height="5" fill="#2c2440"/><rect x="24" y="46" width="32" height="5" fill="#2c2440"/><path d="M58 22 q6 8 0 12 q-6 -4 0 -12" fill="#1b1f33"/>',
};
export function energyGame() {
  return openGame({
    title: 'تشغيل الطاقة النظيفة', sub: 'اختاري مصدر الطاقة النظيف ثم شغّلي المفاعل', ico: 'zap',
    render(api) {
      const opts = shuffle([{ id: 'sun', t: 'الشمس', ok: true }, { id: 'coal', t: 'الفحم' }, { id: 'oil', t: 'النفط' }]);
      api.body.innerHTML = `<div class="choice-row">${opts.map(o => `<button class="choice" data-id="${o.id}"><svg viewBox="0 0 80 80">${ENERGY_SVG[o.id]}</svg><b>${o.t}</b></button>`).join('')}</div>
        <div class="start-wrap" hidden><button class="power-btn" aria-label="تشغيل"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="ring-bg"/><circle cx="60" cy="60" r="52" class="ring"/></svg><span>${icon('zap', 40, 2.4)}</span></button><div class="hint-line">اضغطي مطولًا على زر التشغيل</div></div>`;
      api.body.querySelectorAll('.choice').forEach(b => b.onclick = () => {
        const o = opts.find(x => x.id === b.dataset.id);
        if (!o.ok) { api.shake(b); api.say(o.id === 'coal' ? 'الفحم يلوّث الهواء… جرّبي مصدرًا آخر' : 'النفط ينفد ويلوّث… جرّبي مصدرًا آخر'); return; }
        api.ok(); b.classList.add('picked');
        api.say('ممتاز! الطاقة الضوئية ستتحول إلى طاقة كهربائية', 'good');
        setTimeout(() => { api.body.querySelector('.choice-row').classList.add('dim'); api.body.querySelector('.start-wrap').hidden = false; }, 500);
      });
      const btn = api.body.querySelector('.power-btn'), ring = api.body.querySelector('.ring');
      let t0 = 0, raf = 0, done = false;
      const C = 2 * Math.PI * 52; ring.style.strokeDasharray = C; ring.style.strokeDashoffset = C;
      const tick = () => {
        const k = Math.min(1, (performance.now() - t0) / 900); ring.style.strokeDashoffset = C * (1 - k);
        if (k >= 1) { done = true; btn.classList.add('on'); api.win('يعمل المفاعل! الطاقة لا تفنى… بل تتحول', 1500); return; }
        raf = requestAnimationFrame(tick);
      };
      btn.addEventListener('pointerdown', (e) => { if (done) return; e.preventDefault(); t0 = performance.now(); sfx?.tone?.(220, 0.9, { type: 'sawtooth', vol: 0.03, glide: 660 }); tick(); });
      const stop = () => { if (done) return; cancelAnimationFrame(raf); ring.style.strokeDashoffset = C; };
      btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('pointercancel', stop);
    },
  });
}

// ---------- 3) برمجة الروبوت ----------
export const ROBOT_CMDS = { start: 'تشغيل', forward: 'أمام', right: 'يمين' };
export function robotGame(hint) {
  return new Promise((resolve) => {
    openGame({
      title: 'تحريك الروبوت', sub: 'رتّبي الأوامر الثلاثة ليصل الروبوت إلى الهدف', ico: 'bot',
      render(api) {
        const ico = { start: 'zap', forward: 'footprints', right: 'rotate-ccw' };
        api.body.innerHTML = `<div class="robot-layout">
          <svg viewBox="0 0 150 150" class="mini-grid">${Array.from({ length: 9 }, (_, i) => `<rect x="${(i % 3) * 50 + 3}" y="${Math.floor(i / 3) * 50 + 3}" width="44" height="44" rx="8" fill="rgba(95,210,255,.12)" stroke="rgba(95,210,255,.5)"/>`).join('')}
            <circle cx="125" cy="25" r="14" fill="none" stroke="#ffcf8a" stroke-width="5"/><g transform="translate(25 125)"><rect x="-13" y="-13" width="26" height="26" rx="7" fill="#e9f2ff"/><path d="M0 -20 L7 -10 H-7 Z" fill="#5fd2ff"/></g></svg>
          <div><div class="slots">${[0, 1, 2].map(i => `<button class="slot" data-i="${i}"><small>${i + 1}</small></button>`).join('')}</div>
          <div class="tray">${shuffle(Object.keys(ROBOT_CMDS)).map(k => `<button class="cmd" data-k="${k}">${icon(ico[k], 22)}<b>${ROBOT_CMDS[k]}</b></button>`).join('')}</div>
          <button class="start-btn small run-btn" disabled>${icon('sparkles', 20)}نفّذي الأوامر</button></div></div>`;
        const slots = [...api.body.querySelectorAll('.slot')], order = [null, null, null], runBtn = api.body.querySelector('.run-btn');
        const refresh = () => {
          slots.forEach((s, i) => { s.innerHTML = order[i] ? `${icon(ico[order[i]], 22)}<b>${ROBOT_CMDS[order[i]]}</b>` : `<small>${i + 1}</small>`; s.classList.toggle('full', !!order[i]); });
          api.body.querySelectorAll('.cmd').forEach(b => b.classList.toggle('used', order.includes(b.dataset.k)));
          runBtn.disabled = order.includes(null);
        };
        api.body.querySelectorAll('.cmd').forEach(b => b.onclick = () => { if (order.includes(b.dataset.k)) return; const i = order.indexOf(null); if (i < 0) return; order[i] = b.dataset.k; api.ok(); refresh(); });
        slots.forEach((s, i) => s.onclick = () => { order[i] = null; refresh(); });
        runBtn.onclick = () => { api.close(true); resolve(order.slice()); };
        api.body.querySelector('.gclose');
        if (hint) api.say(hint, 'warn'); else api.say('الروبوت يتجه للأعلى… والهدف أعلى اليمين');
        refresh();
      },
    }).then(ok => { if (!ok) resolve(null); });
  });
}

// ---------- 4) لغز المكتبة: الشكل الناقص ----------
const SHAPE = (k, c) => ({
  c: `<circle cx="30" cy="30" r="18" fill="${c}"/>`,
  t: `<path d="M30 10 L50 48 H10 Z" fill="${c}"/>`,
  s: `<rect x="12" y="12" width="36" height="36" rx="6" fill="${c}"/>`,
}[k]);
export function patternGame() {
  return openGame({
    title: 'لغز النواة الذكية', sub: 'اختاري الشكل الناقص لإكمال النمط', ico: 'sparkles',
    render(api) {
      const C = { cy: '#5fd2ff', vi: '#b388ff', go: '#ffcf8a' };
      const rounds = [
        { seq: [['c', C.cy], ['t', C.vi], ['s', C.go], ['c', C.cy], ['t', C.vi]], opts: [['s', C.go, 1], ['c', C.cy], ['t', C.go]] },
        { seq: [['t', C.vi], ['t', C.vi], ['c', C.cy], ['t', C.vi], ['t', C.vi]], opts: [['c', C.cy, 1], ['t', C.vi], ['s', C.cy]] },
      ];
      let r = 0;
      const draw = () => {
        const R = rounds[r];
        api.body.innerHTML = `<div class="round">الجولة ${r + 1} من ${rounds.length}</div>
          <div class="seq">${R.seq.map(([k, c]) => `<div class="cell"><svg viewBox="0 0 60 60">${SHAPE(k, c)}</svg></div>`).join('')}<div class="cell q">؟</div></div>
          <div class="choice-row">${shuffle(R.opts).map(([k, c, ok]) => `<button class="choice sm" data-ok="${ok ? 1 : 0}"><svg viewBox="0 0 60 60">${SHAPE(k, c)}</svg></button>`).join('')}</div>`;
        api.body.querySelectorAll('.choice').forEach(b => b.onclick = () => {
          if (b.dataset.ok !== '1') { api.shake(b); api.say('ليس هذا… انظري للتكرار'); return; }
          api.ok(); b.classList.add('picked'); api.body.querySelector('.q').innerHTML = b.innerHTML; api.body.querySelector('.q').classList.add('filled');
          if (++r < rounds.length) { api.say('صحيح! جولة أخيرة', 'good'); setTimeout(draw, 750); }
          else api.win('أضاءت نواة الذكاء الاصطناعي!');
        });
      };
      draw(); api.say('ابحثي عن النمط المتكرر');
    },
  });
}

// ---------- 5) تنظيم الفريق ----------
export function teamGame() {
  return openGame({
    title: 'تنظيم الفريق', sub: 'صِلي كل طالبة بمهمتها', ico: 'star', wide: true,
    render(api) {
      const pairs = [['لين', 'السبورة الذكية', '#5fd2ff'], ['جود', 'الطاقة النظيفة', '#9be15d'], ['سارة', 'برمجة الروبوت', '#ffcf8a'], ['لمى', 'لغز المكتبة', '#b388ff'], ['دانة', 'استكشاف الساحة', '#ff8a8a']];
      api.body.innerHTML = `<div class="match"><div class="col names">${shuffle(pairs).map(p => `<button class="m-item" data-n="${p[0]}">${p[0]}</button>`).join('')}</div>
        <div class="col tasks">${shuffle(pairs).map(p => `<button class="m-item" data-t="${p[1]}">${p[1]}</button>`).join('')}</div></div>`;
      let sel = null, left = pairs.length;
      api.body.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { if (b.classList.contains('done')) return; api.body.querySelectorAll('[data-n]').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; });
      api.body.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
        if (!sel || b.classList.contains('done')) { if (!sel) api.say('اختاري اسم الطالبة أولًا'); return; }
        const p = pairs.find(p => p[0] === sel.dataset.n);
        if (p[1] !== b.dataset.t) { api.shake(b); api.say('ليست مهمتها… جرّبي غيرها'); return; }
        for (const x of [sel, b]) { x.classList.remove('sel'); x.classList.add('done'); x.style.setProperty('--mc', p[2]); }
        sel = null; api.ok();
        if (--left === 0) api.win('اكتملت لوحة الفريق!'); else api.say(`أحسنتِ! بقي ${left}`, 'good');
      });
      api.say('المسي اسم الطالبة ثم مهمتها');
    },
  });
}

// ---------- 8) تجربة المستوى المائل (المعلمة أفراح) ----------
export function inclineGame() {
  return openGame({
    title: 'تجربة المستوى المائل', sub: 'أي زاوية تجعل الكرة تصل إلى الأسفل أسرع؟ (طول السطح 2 م)', ico: 'gauge', wide: true,
    render(api) {
      api.body.innerHTML = `<svg viewBox="0 0 640 300" class="incline-svg"></svg>
        <div class="angle-row">${[15, 30, 45].map(a => `<button class="choice sm angle" data-a="${a}"><b>${a}°</b></button>`).join('')}</div>
        <div class="results"></div>`;
      const svg = api.body.querySelector('svg'), res = api.body.querySelector('.results');
      const g = 9.8, L = 2, k = 5 / 7;   // كرة مصمتة تتدحرج: a = (5/7) g sinθ
      let busy = false; const tried = {};
      const drawRamp = (deg) => {
        const th = deg * Math.PI / 180, len = 470, x0 = 70, yb = 260, x1 = x0 + len * Math.cos(th), ytop = yb - len * Math.sin(th);
        svg.innerHTML = `<defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#5fd2ff" stop-opacity=".35"/><stop offset="1" stop-color="#b388ff" stop-opacity=".35"/></linearGradient></defs>
          <line x1="20" y1="${yb}" x2="620" y2="${yb}" stroke="rgba(255,255,255,.35)" stroke-width="3"/>
          <path d="M${x0} ${yb} L${x1} ${yb} L${x1} ${ytop} Z" fill="url(#rg)" stroke="#9fe3ff" stroke-width="3"/>
          <path d="M${x0 + 60} ${yb} A60 60 0 0 0 ${x0 + 60 * Math.cos(th)} ${yb - 60 * Math.sin(th)}" stroke="#ffcf8a" stroke-width="3" fill="none"/>
          <text x="${x0 + 74}" y="${yb - 12}" fill="#ffcf8a" font-size="20" font-weight="700">${deg}°</text>
          <rect x="${x0 - 10}" y="${yb - 40}" width="8" height="40" fill="#ffcf8a"/>
          <circle class="ball" r="16" fill="#ffffff" stroke="#5fd2ff" stroke-width="4"/>`;
        return { th, x0, x1, yb, ytop };
      };
      let geo = drawRamp(30); const place = (s) => { const b = svg.querySelector('.ball'); const px = geo.x1 - (geo.x1 - geo.x0) * s, py = geo.ytop + (geo.yb - geo.ytop) * s; const nx = -Math.sin(geo.th) * 17, ny = -Math.cos(geo.th) * 17; b.setAttribute('cx', px + nx); b.setAttribute('cy', py + ny); };
      place(0);
      const run = (deg) => {
        busy = true; geo = drawRamp(deg); place(0);
        const a = k * g * Math.sin(geo.th), T = Math.sqrt(2 * L / a), v = a * T;
        const t0 = performance.now();
        const step = () => {
          const t = (performance.now() - t0) / 1000, s = Math.min(1, 0.5 * a * t * t / L);
          place(s);
          if (s < 1) return requestAnimationFrame(step);
          busy = false; tried[deg] = { T, v };
          res.innerHTML = Object.keys(tried).sort((x, y) => x - y).map(d => `<div class="res ${+d === 45 ? 'best' : ''}"><b>${d}°</b><span>الزمن ${tried[d].T.toFixed(2)} ث</span><span>السرعة ${tried[d].v.toFixed(1)} م/ث</span></div>`).join('');
          sfx?.click();
          if (deg === 45) api.win('صحيح! كلما زاد الميل زاد التسارع', 1900);
          else api.say('وصلت… هل توجد زاوية أسرع؟ جرّبي أخرى');
        };
        requestAnimationFrame(step);
      };
      api.body.querySelectorAll('.angle').forEach(b => b.onclick = () => { if (busy) return; api.body.querySelectorAll('.angle').forEach(x => x.classList.toggle('picked', x === b)); run(+b.dataset.a); });
      api.say('اختاري زاوية وشاهدي حركة الكرة');
    },
  });
}

// ---------- الشهادة ----------
export function drawCertificate(name, badges) {
  const W = 1600, H = 1130, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d'); c.direction = 'rtl';
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#121838'); g.addColorStop(1, '#2b2a6e');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#8be6ff'; c.lineWidth = 10; c.strokeRect(40, 40, W - 80, H - 80);
  c.strokeStyle = 'rgba(198,188,255,.6)'; c.lineWidth = 3; c.strokeRect(64, 64, W - 128, H - 128);
  c.textAlign = 'center'; c.fillStyle = '#fff';
  // شعار
  c.save(); c.translate(W / 2, 190); c.strokeStyle = '#8be6ff'; c.lineWidth = 6; c.beginPath();
  for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); } c.closePath(); c.stroke();
  c.fillStyle = '#ffcf8a'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 40, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore();
  c.font = '800 84px Tajawal'; c.fillStyle = '#ffffff'; c.fillText('شهادة إنجاز', W / 2, 350);
  c.font = '500 40px Tajawal'; c.fillStyle = '#bfeaff'; c.fillText('تمنح الثانوية الثانية بالمستقبل هذه الشهادة للطالبة', W / 2, 440);
  c.font = '800 96px Tajawal'; const ng = c.createLinearGradient(W / 2 - 300, 0, W / 2 + 300, 0); ng.addColorStop(0, '#8be6ff'); ng.addColorStop(1, '#c6bcff'); c.fillStyle = ng; c.fillText(name, W / 2, 570);
  c.font = '500 40px Tajawal'; c.fillStyle = '#e6f2ff'; c.fillText('لإكمالها مهام مدينة المستقبل التسع بتميّز مع فريق ثاني ثانوي 3', W / 2, 660);
  c.font = '700 44px Tajawal'; c.fillStyle = '#ffcf8a'; c.fillText('وسام نجمة المدرسة', W / 2, 750);
  c.font = '500 30px Tajawal'; c.fillStyle = 'rgba(230,242,255,.85)'; c.fillText(badges.join('  •  '), W / 2, 820);
  c.font = '500 32px Tajawal'; c.fillStyle = '#bfeaff';
  c.fillText('المديرة هيفاء', W * 0.27, 960); c.fillText('المعلمة أفراح', W * 0.73, 960);
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; for (const x of [W * 0.27, W * 0.73]) { c.beginPath(); c.moveTo(x - 150, 905); c.lineTo(x + 150, 905); c.stroke(); }
  c.font = '500 26px Tajawal'; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText(new Date().toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }), W / 2, 1040);
  return cv;
}

export function showCertificate(name, badges) {
  return openGame({
    title: 'شهادة الإنجاز', sub: 'أكملتِ جميع المهام!', ico: 'award', wide: true,
    render(api) {
      const cv = drawCertificate(name, badges);
      const img = new Image(); img.src = cv.toDataURL('image/png'); img.className = 'cert-img'; img.alt = 'شهادة الإنجاز';
      api.body.appendChild(img);
      const row = document.createElement('div'); row.className = 'cert-row';
      row.innerHTML = `<button class="start-btn small">${icon('award', 20)}حفظ الشهادة</button>`;
      api.body.appendChild(row);
      row.querySelector('button').onclick = async () => {
        try {
          const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
          const file = new File([blob], 'شهادة-مدينة-المستقبل.png', { type: 'image/png' });
          if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'شهادة الإنجاز' }); return; }
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
          api.say('تم حفظ الشهادة', 'good');
        } catch (e) { api.say('اضغطي مطولًا على الصورة لحفظها', 'warn'); }
      };
      api.say('اضغطي مطولًا على الصورة أو على زر الحفظ');
    },
  });
}
