// التقدم: النقاط، المستوى، الأهداف، الأوسمة — محفوظة في LocalStorage
const KEY = 'future-school-v1';

export const BADGES = [
  { id: 'explorer', name: 'مستكشفة المستقبل', how: 'جولة المدرسة مع المديرة' },
  { id: 'tech', name: 'مهندسة التقنية', how: 'إصلاح السبورة الذكية' },
  { id: 'scientist', name: 'عالمة المستقبل', how: 'تشغيل الطاقة النظيفة' },
  { id: 'coder', name: 'مبرمجة الروبوتات', how: 'تحريك الروبوت' },
  { id: 'eco', name: 'صديقة البيئة', how: 'استكشاف الساحة' },
  { id: 'star', name: 'نجمة المدرسة', how: 'إكمال جميع المهام' },
];
export const TOTAL_TASKS = 9;

// أهداف المرحلة الأولى — خطوة واحدة واضحة في كل مرة
export const OBJECTIVES = [
  { id: 'enter', text: 'ادخلي المدرسة', icon: 'door-open', target: [0, 19], r: 4.5, xp: 10 },
  { id: 'yard', text: 'اخرجي إلى الساحة', icon: 'trees', target: [0, -6], r: 3.2, xp: 10 },
  { id: 'canteen', text: 'ادخلي المقصف', icon: 'utensils-crossed', target: [0, -27], r: 2.6, xp: 10 },
  { id: 'meal', text: 'اختاري وجبتكِ من الكاونتر', icon: 'utensils-crossed', target: [0, -28.6], r: 0, xp: 50, task: true },
  { id: 'free', text: 'استكشفي المدرسة بحرية', icon: 'sparkles', target: null },
];

export class Progress {
  constructor() {
    this.s = { xp: 0, obj: 0, tasks: [], badges: [], meal: null, points: 0, quality: null, music: false, muted: false };
    try { Object.assign(this.s, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* تخزين غير متاح */ }
    this.listeners = [];
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) { } }
  on(fn) { this.listeners.push(fn); }
  emit(ev) { this.listeners.forEach(f => f(ev, this.s)); }
  get level() { return 1 + Math.floor(this.s.xp / 100); }
  get objective() { return OBJECTIVES[Math.min(this.s.obj, OBJECTIVES.length - 1)]; }
  addXp(n) {
    const before = this.level; this.s.xp += n; this.save();
    this.emit({ type: 'xp', amount: n, levelUp: this.level > before });
  }
  completeObjective(id) {
    const o = this.objective; if (o.id !== id) return false;
    this.s.obj++; if (o.task && !this.s.tasks.includes(id)) this.s.tasks.push(id);
    this.save(); this.addXp(o.xp);
    this.emit({ type: 'objective', done: o, next: this.objective });
    return true;
  }
  set(k, v) { this.s[k] = v; this.save(); }
  reset() { const q = this.s.quality; this.s = { xp: 0, obj: 0, tasks: [], badges: [], meal: null, points: 0, quality: q, music: false, muted: false }; this.save(); this.emit({ type: 'reset' }); }
}
