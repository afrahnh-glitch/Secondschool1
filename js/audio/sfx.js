// مؤثرات صوتية مولّدة عبر Web Audio API (بدون ملفات خارجية)
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.musicOn = false; this.music = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.8; this.master.connect(this.ctx.destination);
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05); }
  tone(freq, dur, { type = 'sine', vol = 0.2, at = 0, attack = 0.01, glide = null } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { vol = 0.15, freq = 1200, q = 0.8, at = 0, sweep = null } = {}) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at, n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
  }
  door() { this.noise(0.55, { vol: 0.12, freq: 600, sweep: 2400, q: 1.2 }); this.tone(880, 0.12, { vol: 0.05, at: 0.02, type: 'triangle' }); }
  click() { this.tone(1200, 0.06, { vol: 0.08, type: 'triangle' }); }
  open() { this.tone(660, 0.12, { vol: 0.08, type: 'triangle' }); this.tone(990, 0.16, { vol: 0.07, at: 0.06, type: 'triangle' }); }
  step(run) { this.noise(0.07, { vol: run ? 0.05 : 0.03, freq: 380 + Math.random() * 120, q: 2 }); }
  pickup() { this.tone(520, 0.12, { vol: 0.1, type: 'triangle' }); this.tone(780, 0.18, { vol: 0.09, at: 0.08, type: 'triangle' }); }
  success() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.45, { vol: 0.11, at: i * 0.09, type: 'triangle' }));
    this.tone(1567.98, 0.8, { vol: 0.05, at: 0.36 });
  }
  objective() { this.tone(740, 0.15, { vol: 0.07, type: 'sine' }); this.tone(1110, 0.25, { vol: 0.06, at: 0.1 }); }
  // موسيقى هادئة اختيارية (نغمات متكررة ناعمة)
  toggleMusic(on) {
    this.musicOn = on; if (!this.ctx) return;
    clearInterval(this.music);
    if (!on) return;
    const chords = [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 329.6], [196.0, 246.9, 293.7, 392.0]];
    let i = 0;
    const play = () => {
      const c = chords[i++ % chords.length];
      c.forEach((f, k) => this.tone(f, 3.6, { vol: 0.025, at: k * 0.02, attack: 0.9, type: 'sine' }));
      [0, 0.9, 1.8, 2.7].forEach((a, k) => this.tone(c[(k + i) % 4] * 2, 0.7, { vol: 0.018, at: a, type: 'triangle' }));
    };
    play(); this.music = setInterval(play, 3600);
  }
}
