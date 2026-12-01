// أصوات الحوارات: تسجيلات المعلمة (IndexedDB على هذا الجهاز) + ملفات assets/voices إن وُجدت
const DB = 'future-school-voices', STORE = 'clips';
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  return dbp;
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE, mode); const r = fn(t.objectStore(STORE)); t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); }); };

export class Voices {
  constructor() { this.cache = new Map(); this.manifest = {}; this.current = null; this.keys = new Set(); this.ready = this.init(); }
  async init() {
    try { const r = await fetch('assets/voices/voices.json', { cache: 'no-store' }); if (r.ok) this.manifest = await r.json(); } catch (e) { }
    try { const ks = await tx('readonly', s => s.getAllKeys()); (ks || []).forEach(k => this.keys.add(k)); } catch (e) { }
  }
  has(key) { return this.keys.has(key) || !!this.manifest[key]; }
  async url(key) {
    if (this.cache.has(key)) return this.cache.get(key);
    let u = null;
    if (this.keys.has(key)) { try { const b = await tx('readonly', s => s.get(key)); if (b) u = URL.createObjectURL(b); } catch (e) { } }
    if (!u && this.manifest[key]) u = 'assets/voices/' + this.manifest[key];
    if (u) this.cache.set(key, u);
    return u;
  }
  async play(key, muted) {
    if (!key || muted || !this.has(key)) return false;
    const u = await this.url(key); if (!u) return false;
    try { this.current?.pause(); this.current = new Audio(u); await this.current.play(); return true; } catch (e) { return false; }
  }
  async save(key, blob) { await tx('readwrite', s => s.put(blob, key)); this.keys.add(key); const old = this.cache.get(key); if (old?.startsWith('blob:')) URL.revokeObjectURL(old); this.cache.delete(key); }
  async remove(key) { await tx('readwrite', s => s.delete(key)); this.keys.delete(key); this.cache.delete(key); }

  // تسجيل من الميكروفون
  async startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mime = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.start();
    return () => new Promise((res) => { rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(new Blob(chunks, { type: rec.mimeType || 'audio/webm' })); }; rec.stop(); });
  }
}
