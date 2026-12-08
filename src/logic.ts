import type { Exercise, Kind } from './data/program';
import type { EntryLog, Session, Settings, Reading, Profile } from './db';

const DAY = 86400000;
const parseDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };

export function weekOf(start: string, date = new Date()) {
  const t = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.max(1, Math.floor((t - parseDate(start)) / (7 * DAY)) + 1);
}

export interface Ctx { phase: 1 | 2; week: number; p2week: number; deload: boolean }
export function phaseCtx(s: Settings): Ctx {
  const week = weekOf(s.startDate);
  const p2week = s.phase === 2 ? weekOf(s.phase2Start ?? s.startDate) : 0;
  return { phase: s.phase, week, p2week, deload: s.phase === 2 && p2week % 7 === 0 };
}

export function range(r: string): [number, number] {
  const n = r.split(/[–-]/).map((x) => parseFloat(x));
  return [n[0], n[1] ?? n[0]];
}

export interface Rx { sets: number; reps: string; rest: number; rir: string }
export function rx(ex: Exercise, c: Ctx): Rx {
  if (c.phase === 1) return { sets: 2, reps: ex.p1.reps, rest: ex.p1.rest, rir: '3' };
  const sets = c.deload ? Math.max(1, Math.ceil(ex.p2.sets / 2)) : ex.p2.sets;
  return { sets, reps: ex.p2.reps, rest: ex.p2.rest, rir: '1–2' };
}

export const unitOf = (k: Kind) => (k === 'time' ? 'ث' : k === 'distance' ? 'م' : 'تكرار');

export const epley = (w: number, r: number) => w * (1 + Math.min(r, 12) / 30);
const num = (s: string) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : NaN; };

/** مقياس الحصة لتمرين: 1RM تقديري، أو أقل مساعدة، أو أكثر ثوانٍ/أمتار */
export function metric(e: EntryLog, kind: Kind): number | null {
  const sets = e.sets.filter((s) => s.done).map((s) => ({ w: num(s.w), r: num(s.r) })).filter((s) => s.r > 0);
  if (!sets.length) return null;
  if (kind === 'weight') {
    const v = sets.filter((s) => s.w > 0).map((s) => epley(s.w, s.r));
    return v.length ? Math.max(...v) : null;
  }
  if (kind === 'assist') {
    const v = sets.filter((s) => s.w >= 0 && !Number.isNaN(s.w)).map((s) => s.w);
    return v.length ? Math.min(...v) : null;
  }
  return Math.max(...sets.map((s) => s.r));
}

export const metricLabel = (k: Kind) =>
  k === 'weight' ? 'أفضل 1RM تقديري (كغ)' : k === 'assist' ? 'أقل وزن مساعدة (كغ) – الأقل أفضل' : k === 'time' ? 'أطول ثبات (ثانية)' : 'أطول مسافة (متر)';

/** نسبة التحسن: للمساعدة التحسن = النقص */
export function improvement(first: number, last: number, kind: Kind) {
  if (!first) return kind === 'assist' && first === 0 ? 0 : null;
  return kind === 'assist' ? ((first - last) / first) * 100 : ((last - first) / first) * 100;
}

export function lastEntry(sessions: Session[], exKey: string): { s: Session; e: EntryLog } | null {
  for (let i = sessions.length - 1; i >= 0; i--) {
    const e = sessions[i].entries.find((x) => x.exKey === exKey && x.sets.some((s) => s.done));
    if (e) return { s: sessions[i], e };
  }
  return null;
}

export interface Suggestion { text: string; delta: number; field: 'w' | 'r' }
export function suggestion(ex: Exercise, last: EntryLog | null, c: Ctx): Suggestion | null {
  if (!last) return null;
  const done = last.sets.filter((s) => s.done);
  if (!done.length) return null;
  const reps = range(c.phase === 1 ? ex.p1.reps : ex.p2.reps);
  const top = ex.key === 'pullup' && c.phase === 1 ? 10 : reps[1];
  const allTop = done.every((s) => num(s.r) >= top);
  if (!allTop) return null;
  if (ex.kind === 'assist') return { text: `أكملت ${top} تكرارات في كل المجموعات: خفّض المساعدة 5 كغ`, delta: -5, field: 'w' };
  if (ex.kind === 'time') return { text: 'أتممت الوقت كاملاً: زِد 5 ثوانٍ', delta: 5, field: 'r' };
  if (ex.kind === 'weight' && c.phase === 2) {
    const d = ex.upper ? 2.5 : 5;
    return { text: `أكملت أعلى التكرارات في كل المجموعات: زِد ${d} كغ`, delta: d, field: 'w' };
  }
  return null;
}

export const round25 = (x: number) => Math.round(x / 2.5) * 2.5;
export const fmt = (x: number, d = 1) => String(Number(x.toFixed(d)));

export function nextDay(sessions: Session[]): number {
  if (!sessions.length) return 1;
  return (sessions[sessions.length - 1].day % 4) + 1;
}

// —— الجسم ——
export type BodyKey = 'weight' | 'fat' | 'visceral' | 'lean' | 'waist';
export const BODY_FIELDS: { k: BodyKey; label: string; unit: string }[] = [
  { k: 'weight', label: 'الوزن', unit: 'كغ' },
  { k: 'fat', label: 'نسبة الدهون', unit: '%' },
  { k: 'visceral', label: 'الدهون الحشوية', unit: '' },
  { k: 'lean', label: 'الكتلة الخالية من الدهون', unit: 'كغ' },
  { k: 'waist', label: 'محيط الخصر', unit: 'سم' },
];

export function weekStart(date: string) {
  const t = parseDate(date);
  const d = new Date(t);
  const dow = (d.getDay() + 6) % 7; // الاثنين = 0
  return t - dow * DAY;
}

export function weeklyAvg(readings: Reading[], k: BodyKey) {
  const m = new Map<number, number[]>();
  for (const r of readings) {
    const v = r[k];
    if (v == null || Number.isNaN(v)) continue;
    const w = weekStart(r.date);
    m.set(w, [...(m.get(w) ?? []), v]);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([w, v]) => ({ week: w, avg: v.reduce((a, b) => a + b, 0) / v.length, n: v.length }));
}

/** نزول المتوسط الأسبوعي أقل من 0.4 كغ لأسبوعين متتاليين */
export function slowLoss(readings: Reading[]) {
  const w = weeklyAvg(readings, 'weight');
  if (w.length < 3) return null;
  const [a, b, c] = w.slice(-3);
  if (b.week - a.week !== 7 * DAY || c.week - b.week !== 7 * DAY) return null;
  const d1 = a.avg - b.avg, d2 = b.avg - c.avg;
  return d1 < 0.4 && d2 < 0.4 ? { d1, d2 } : null;
}

export const dateLabel = (d: string | number) =>
  new Intl.DateTimeFormat('ar-u-nu-latn', { day: 'numeric', month: 'short', year: typeof d === 'number' ? undefined : 'numeric' })
    .format(typeof d === 'number' ? new Date(d) : new Date(parseDate(d)));
export const toTime = parseDate;

// —— بيانات صاحب البرنامج ——
export const rangeTxt = (a?: number, b?: number, u = '') =>
  a == null && b == null ? '' : a != null && b != null && a !== b ? `${a}–${b}${u}` : `${a ?? b}${u}`;
export function targets(p?: Profile): Partial<Record<BodyKey, [number, number]>> {
  const t: Partial<Record<BodyKey, [number, number]>> = {};
  if (p?.wMin != null || p?.wMax != null) t.weight = [p.wMin ?? p.wMax!, p.wMax ?? p.wMin!];
  if (p?.fMin != null || p?.fMax != null) t.fat = [p.fMin ?? p.fMax!, p.fMax ?? p.fMin!];
  return t;
}
export const hasProfile = (p?: Profile) => !!p && Object.values(p).some((v) => v !== undefined && v !== '');
