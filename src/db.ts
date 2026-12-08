import Dexie, { type Table } from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';

export interface SetLog { w: string; r: string; done: boolean }
export interface EntryLog { exKey: string; base: string; alt: boolean; sets: SetLog[] }
export interface Session { id?: number; date: string; ts: number; day: number; phase: number; deload: boolean; entries: EntryLog[] }
export interface Draft { day: number; useAlt: Record<string, boolean>; sets: Record<string, SetLog[]>; updated: number }
export interface Reading { id?: number; date: string; weight?: number; fat?: number; visceral?: number; lean?: number; waist?: number }
export interface Profile {
  age?: number; height?: number; goal?: string;
  wMin?: number; wMax?: number;   // الوزن المستهدف
  fMin?: number; fMax?: number;   // نسبة الدهون المستهدفة
  protein?: string;
}
export interface Settings {
  phase: 1 | 2;
  startDate: string;      // بداية البرنامج
  phase2Start?: string;   // بداية المرحلة 2
  kcal?: number;          // السعرات اليومية
  profile?: Profile;      // بيانات صاحب البرنامج (تُدخل من الإعدادات)
  seeded: boolean;
  coachDismissed?: boolean;
}
interface KV { k: string; v: unknown }

class DB extends Dexie {
  sessions!: Table<Session, number>;
  drafts!: Table<Draft, number>;
  readings!: Table<Reading, number>;
  kv!: Table<KV, string>;
  constructor() {
    super('tamarini');
    this.version(1).stores({
      sessions: '++id, date, ts, day',
      drafts: 'day',
      readings: '++id, date',
      kv: 'k',
    });
  }
}
export const db = new DB();

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const DEFAULTS: Settings = { phase: 1, startDate: today(), seeded: false };

export async function getSettings(): Promise<Settings> {
  const row = await db.kv.get('settings');
  return { ...DEFAULTS, ...(row?.v as Partial<Settings> | undefined) };
}
export async function saveSettings(patch: Partial<Settings>) {
  const s = await getSettings();
  await db.kv.put({ k: 'settings', v: { ...s, ...patch } });
}
export function useSettings(): Settings | undefined {
  return useLiveQuery(async () => {
    const row = await db.kv.get('settings');
    return row ? { ...DEFAULTS, ...(row.v as Partial<Settings>) } : undefined;
  });
}

/** أول تشغيل: حفظ الإعدادات الافتراضية */
export async function initDb() {
  await db.transaction('rw', db.kv, db.readings, async () => {
    const s = await getSettings();
    if (!s.seeded) {
      await db.kv.put({ k: 'settings', v: { ...s, seeded: true } });
    }
  });
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
}

export async function exportAll() {
  return {
    app: 'tamarini', version: 1, exportedAt: new Date().toISOString(),
    settings: await getSettings(),
    sessions: await db.sessions.toArray(),
    readings: await db.readings.toArray(),
    drafts: await db.drafts.toArray(),
  };
}

export async function importAll(data: any) {
  if (!data || data.app !== 'tamarini' || !Array.isArray(data.sessions) || !Array.isArray(data.readings)) {
    throw new Error('ملف غير صالح');
  }
  await db.transaction('rw', [db.sessions, db.readings, db.drafts, db.kv], async () => {
    await Promise.all([db.sessions.clear(), db.readings.clear(), db.drafts.clear()]);
    await db.sessions.bulkAdd(data.sessions);
    await db.readings.bulkAdd(data.readings);
    if (Array.isArray(data.drafts)) await db.drafts.bulkAdd(data.drafts);
    if (data.settings) await db.kv.put({ k: 'settings', v: { ...DEFAULTS, ...data.settings, seeded: true } });
  });
}
