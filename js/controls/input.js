// الإدخال: لوحة المفاتيح، الفأرة، اللمس (عصا تحكم افتراضية + سحب الكاميرا)
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.move = { x: 0, y: 0 };
    this.joy = { x: 0, y: 0, active: false };
    this.runHeld = false; this.runToggle = false;
    this.look = { dx: 0, dy: 0 };
    this.lastLookTime = -10;
    this.onInteract = null; this.onEscape = null;
    this.enabled = true;
    this.touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

    addEventListener('keydown', (e) => {
      if (e.target.closest?.('input,textarea')) return;
      this.keys.add(e.code);
      if (e.code === 'KeyE' || e.code === 'Enter') { if (!e.repeat) this.onInteract?.(); }
      if (e.code === 'Escape') this.onEscape?.();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());

    // سحب الكاميرا (فأرة أو لمس) على مساحة اللعب
    const drags = new Map();
    canvas.addEventListener('pointerdown', (e) => {
      drags.set(e.pointerId, { x: e.clientX, y: e.clientY });
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      const d = drags.get(e.pointerId); if (!d) return;
      const k = e.pointerType === 'touch' ? 1.25 : 1;
      this.look.dx += (e.clientX - d.x) * k; this.look.dy += (e.clientY - d.y) * k;
      d.x = e.clientX; d.y = e.clientY; this.lastLookTime = performance.now() / 1000;
    });
    const end = (e) => drags.delete(e.pointerId);
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindJoystick(base, knob) {
    let id = null, cx = 0, cy = 0; const R = 52;
    const set = (e) => {
      let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy);
      if (l > R) { dx *= R / l; dy *= R / l; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.joy.x = dx / R; this.joy.y = -dy / R;
      // دفع قوي للعصا = ركض تلقائي
      this.joyRun = l > R * 1.25;
    };
    base.addEventListener('pointerdown', (e) => {
      e.preventDefault(); id = e.pointerId; base.setPointerCapture(id);
      const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      this.joy.active = true; set(e);
    });
    base.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    const up = (e) => { if (e.pointerId !== id) return; id = null; this.joy.active = false; this.joy.x = this.joy.y = 0; this.joyRun = false; knob.style.transform = ''; };
    base.addEventListener('pointerup', up); base.addEventListener('pointercancel', up);
  }

  read() {
    const k = this.keys;
    let x = 0, y = 0;
    if (this.enabled) {
      if (k.has('KeyW') || k.has('ArrowUp')) y += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) y -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
      if (this.joy.active) { x += this.joy.x; y += this.joy.y; }
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.move.x = x; this.move.y = y;
    const run = this.enabled && (k.has('ShiftLeft') || k.has('ShiftRight') || this.runToggle || this.joyRun);
    const look = { dx: this.look.dx, dy: this.look.dy }; this.look.dx = this.look.dy = 0;
    return { x, y, run, look };
  }
}
