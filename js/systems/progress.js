// التقدم: النقاط، المستوى، المهام، الأوسمة، اسم الطالبة — محفوظة في LocalStorage
const KEY = 'future-school-v2';

export const BADGES = [
  { id: 'explorer', name: 'مستكشفة المستقبل', how: 'جولة المدرسة مع المديرة' },
  { id: 'tech', name: 'مهندسة التقنية', how: 'إصلاح السبورة الذكية' },
  { id: 'scientist', name: 'عالمة المستقبل', how: 'تشغيل الطاقة النظيفة' },
  { id: 'coder', name: 'مبرمجة الروبوتات', how: 'تحريك الروبوت' },
  { id: 'eco', name: 'صديقة البيئة', how: 'استكشاف الساحة' },
  { id: 'star', name: 'نجمة المدرسة', how: 'إكمال جميع المهام' },
];
export const TOTAL_TASKS = 9;

const fresh = () => ({ xp: 0, entered: false, tasks: [], badges: [], meal: null, points: 0, quality: null, music: false, muted: false, greeted: false, name: '' });

export class Progress {
  constructor() {
    this.s = fresh();
    try { Object.assign(this.s, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* التخزين غير متاح */ }
    this.listeners = [];
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) { } }
  on(fn) { this.listeners.push(fn); }
  emit(ev) { this.listeners.forEach(f => f(ev, this.s)); }
  get level() { return 1 + Math.floor(this.s.xp / 100); }
  get playerName() { return (this.s.name || '').trim() || 'رزان'; }
  done(id) { return this.s.tasks.includes(id); }
  addXp(n) {
    const before = this.level; this.s.xp += n; this.save();
    this.emit({ type: 'xp', amount: n, levelUp: this.level > before });
  }
  completeTask(task) {
    if (this.done(task.id)) return false;
    this.s.tasks.push(task.id);
    if (task.badge && !this.s.badges.includes(task.badge)) this.s.badges.push(task.badge);
    this.save(); this.addXp(task.xp ?? 50);
    this.emit({ type: 'task', task });
    if (this.s.tasks.length >= TOTAL_TASKS && !this.s.badges.includes('star')) {
      this.s.badges.push('star'); this.save(); this.emit({ type: 'allDone' });
    }
    return true;
  }
  set(k, v) { this.s[k] = v; this.save(); }
  reset() { const keep = { quality: this.s.quality, name: this.s.name, muted: this.s.muted }; this.s = { ...fresh(), ...keep }; this.save(); this.emit({ type: 'reset' }); }
}
