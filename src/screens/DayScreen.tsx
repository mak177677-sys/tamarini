import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DAYS, STRETCH, WARMUP, type Exercise } from '../data/program';
import { db, today, type Draft, type Session, type SetLog } from '../db';
import { lastEntry, phaseCtx, round25, rx, type Ctx } from '../logic';
import { ExerciseCard } from '../components/ExerciseCard';
import { MoveCard } from '../components/MoveCard';
import { VideoBtn } from '../components/ImageSwap';
import { useWakeLock } from '../timer';
import type { Settings } from '../db';

const exKeyOf = (ex: Exercise, alt: boolean) => (alt ? `${ex.key}__alt` : ex.key);

function initialSets(ex: Exercise, n: number, sessions: Session[], alt: boolean): SetLog[] {
  const last = lastEntry(sessions, exKeyOf(ex, alt));
  const src = last?.e.sets.filter((s) => s.done) ?? [];
  return Array.from({ length: n }, (_, i) => {
    const p = src[Math.min(i, src.length - 1)];
    return { w: p?.w ?? '', r: p?.r ?? '', done: false };
  });
}

function fitSets(sets: SetLog[] | undefined, n: number, seed: () => SetLog[]): SetLog[] {
  if (!sets) return seed();
  if (sets.length === n) return sets;
  if (sets.length > n) return sets.slice(0, n);
  const s = seed();
  return [...sets, ...s.slice(sets.length)];
}

export function DayScreen({ dayId, settings, go }: { dayId: number; settings: Settings; go: (h: string) => void }) {
  const day = DAYS.find((d) => d.id === dayId) ?? DAYS[0];
  const ctx: Ctx = phaseCtx(settings);
  const sessions = useLiveQuery(() => db.sessions.orderBy('ts').toArray(), []);
  const stored = useLiveQuery(() => db.drafts.get(day.id).then((d) => d ?? null), [day.id]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  useWakeLock(true);

  // بناء المسودة: من المخزن أو من آخر حصة (معبّأة مسبقاً)
  useEffect(() => {
    if (!sessions || stored === undefined || draft) return;
    const base: Draft = stored ?? { day: day.id, useAlt: {}, sets: {}, updated: Date.now() };
    const sets = { ...base.sets };
    for (const ex of day.exercises) {
      const alt = !!base.useAlt[ex.key];
      const k = exKeyOf(ex, alt);
      sets[k] = fitSets(sets[k], rx(ex, ctx).sets, () => initialSets(ex, rx(ex, ctx).sets, sessions, alt));
    }
    setDraft({ ...base, sets });
  }, [sessions, stored]); // eslint-disable-line

  const persist = (d: Draft) => { setDraft(d); db.drafts.put({ ...d, updated: Date.now() }); };

  const firstEx = day.exercises[0];
  const firstW = useMemo(() => {
    if (!draft) return NaN;
    const k = exKeyOf(firstEx, !!draft.useAlt[firstEx.key]);
    return parseFloat(draft.sets[k]?.[0]?.w ?? '');
  }, [draft, firstEx]);

  if (!draft || !sessions) return <div className="screen"><p className="muted center">جارٍ التحميل…</p></div>;

  const toggleAlt = (ex: Exercise) => {
    const alt = !draft.useAlt[ex.key];
    const k = exKeyOf(ex, alt);
    const n = rx(ex, ctx).sets;
    persist({
      ...draft,
      useAlt: { ...draft.useAlt, [ex.key]: alt },
      sets: { ...draft.sets, [k]: draft.sets[k] ? fitSets(draft.sets[k], n, () => initialSets(ex, n, sessions, alt)) : initialSets(ex, n, sessions, alt) },
    });
  };

  const save = async () => {
    const entries = day.exercises.map((ex) => {
      const alt = !!draft.useAlt[ex.key];
      const k = exKeyOf(ex, alt);
      return { exKey: k, base: ex.key, alt, sets: (draft.sets[k] ?? []).filter((s) => s.done) };
    }).filter((e) => e.sets.length);
    if (!entries.length) { alert('لم تضع ✓ على أي مجموعة بعد. اضغط ✓ بعد كل مجموعة تنجزها.'); return; }
    const missing = day.exercises.length - entries.length;
    if (missing > 0 && !confirm(`${missing} تمارين بلا مجموعات منجزة. حفظ الحصة على أي حال؟`)) return;
    setSaving(true);
    await db.transaction('rw', db.sessions, db.drafts, async () => {
      await db.sessions.add({ date: today(), ts: Date.now(), day: day.id, phase: ctx.phase, deload: ctx.deload, entries });
      await db.drafts.delete(day.id);
    });
    go('#/?saved=1');
  };

  const discard = async () => {
    if (!confirm('مسح كل ما أدخلته في هذه الحصة؟')) return;
    await db.drafts.delete(day.id);
    setDraft(null);
  };

  const kind = day.upper ? 'upper' : 'lower';
  const pct = (p: number) => (Number.isFinite(firstW) && firstW > 0 ? ` (≈ ${round25(firstW * p)} كغ)` : '');

  return (
    <div className="screen">
      <div className="day-h">
        <button className="btn ghost sm" onClick={() => go('#/')}>→ رجوع</button>
        <div>
          <h2>اليوم {day.id} — {day.title}</h2>
          <p className="muted">{day.focus} · <span className="num">{day.duration}</span></p>
        </div>
      </div>
      <p className="pill-row">
        <span className="pill">المرحلة {ctx.phase}</span>
        <span className="pill">الأسبوع <span className="num">{ctx.week}</span></span>
        {ctx.deload && <span className="pill warn">أسبوع تخفيف</span>}
      </p>

      <section>
        <h2 className="sec">🔥 الإحماء <small className="num">10–12 دقيقة</small></h2>
        <div className="moves">{WARMUP[kind].map((m) => <MoveCard key={m.key} m={m} />)}</div>
        <div className="card ramp">
          <h4>مجموعات تمهيدية لأول تمرين: {firstEx.nameAr}</h4>
          <ol className="num-list">
            <li>البار أو 50% من وزن العمل × 8{pct(0.5)}</li>
            <li>70% × 5{pct(0.7)}</li>
            {ctx.phase === 2 && <li>85% × 2{pct(0.85)}</li>}
          </ol>
          <p className="muted small">النسب محسوبة من وزن المجموعة الأولى المكتوب في البطاقة.</p>
          <VideoBtn q="warm up sets before lifting" small />
        </div>
      </section>

      <section>
        <h2 className="sec">🏋️ التمارين</h2>
        {day.exercises.map((ex) => {
          const alt = !!draft.useAlt[ex.key];
          const k = exKeyOf(ex, alt);
          return (
            <ExerciseCard key={ex.key} ex={ex} ctx={ctx} useAlt={alt}
              onToggleAlt={() => toggleAlt(ex)}
              sets={draft.sets[k] ?? []}
              onSets={(s) => persist({ ...draft, sets: { ...draft.sets, [k]: s } })}
              last={lastEntry(sessions, k)} />
          );
        })}
      </section>

      <section>
        <h2 className="sec">🧘 الاستطالة <small className="num">6–8 دقائق</small></h2>
        <p className="note">إطالة ثابتة بلا ارتداد. تنفّس ببطء، والشدّ مريح وليس مؤلماً. اضغط «ابدأ» لمؤقت تنازلي.</p>
        <div className="moves">{STRETCH[kind].map((m) => <MoveCard key={m.key} m={m} />)}</div>
      </section>

      <button className="btn primary block save" onClick={save} disabled={saving}>💾 حفظ الحصة</button>
      <button className="btn ghost block" onClick={discard}>مسح مدخلات هذه الحصة</button>
    </div>
  );
}
