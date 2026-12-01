// جرس المدرسة: كل بضع دقائق تبدأ الفسحة فتخرج طالبات إلى الساحة، ثم يعدن إلى الفصول
export class Bell {
  constructor({ sfx, hud, classNpcs = [], breakNpcs = [], every = 240, duration = 55, first = 150 }) {
    Object.assign(this, { sfx, hud, classNpcs, breakNpcs, every, duration });
    this.t = every - first; this.onBreak = false; this.breakT = 0;
    this.setBreak(false, true);
  }
  setBreak(on, silent = false) {
    this.onBreak = on;
    this.classNpcs.forEach(n => n.hidden = on);
    this.breakNpcs.forEach(n => n.hidden = !on);
    if (silent) return;
    this.ring();
    this.hud.toast(on ? 'وقت الفسحة!' : 'انتهت الفسحة', on ? 'الطالبات في الساحة' : 'عودة إلى الفصول');
  }
  ring() {
    const s = this.sfx; if (!s?.ctx) return;
    [[784, 0], [659, 0.32], [784, 0.64], [659, 0.96]].forEach(([f, at]) => { s.tone(f, 0.9, { type: 'sine', vol: 0.09, at }); s.tone(f * 2.01, 0.6, { type: 'sine', vol: 0.025, at }); });
  }
  now() {
    if (this.onBreak) { this.t = 0; this.setBreak(false); }
    else { this.t = 0; this.breakT = this.duration; this.setBreak(true); }
  }
  update(dt) {
    if (this.onBreak) { this.breakT -= dt; if (this.breakT <= 0) this.setBreak(false); return; }
    this.t += dt;
    if (this.t >= this.every) { this.t = 0; this.breakT = this.duration; this.setBreak(true); }
  }
}
