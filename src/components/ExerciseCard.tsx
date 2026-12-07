import type { Exercise } from '../data/program';
import type { EntryLog, Session, SetLog } from '../db';
import { fmt, rx, suggestion, type Ctx, unitOf, dateLabel } from '../logic';
import { HoldTimer, useRest } from '../timer';
import { ImageSwap, VideoBtn } from './ImageSwap';

interface Props {
  ex: Exercise; ctx: Ctx; useAlt: boolean; onToggleAlt: () => void;
  sets: SetLog[]; onSets: (s: SetLog[]) => void;
  last: { s: Session; e: EntryLog } | null;
}

const fieldW = (k: Exercise['kind']) => (k === 'assist' ? 'مساعدة كغ' : k === 'distance' ? 'كغ/يد' : 'كغ');
const fieldR = (k: Exercise['kind']) => (k === 'time' ? 'ثانية' : k === 'distance' ? 'متر' : 'تكرار');

export function setsSummary(e: EntryLog, kind: Exercise['kind']) {
  return e.sets.filter((s) => s.done).map((s) =>
    kind === 'time' ? `${s.r}ث` : kind === 'distance' ? `${s.w || 0}كغ×${s.r}م` : `${s.w || 0}×${s.r}`).join(' · ');
}

export function ExerciseCard({ ex, ctx, useAlt, onToggleAlt, sets, onSets, last }: Props) {
  const r = rx(ex, ctx);
  const rest = useRest();
  const name = useAlt ? ex.alt.nameAr : ex.nameAr;
  const en = useAlt ? ex.alt.nameEn : ex.nameEn;
  const file = useAlt ? `${ex.key}__alt` : ex.key;
  const hasImg = useAlt ? ex.alt.hasImg : true;
  const sug = suggestion(ex, last?.e ?? null, ctx);
  const unit = unitOf(ex.kind);
  const doneCount = sets.filter((s) => s.done).length;

  const upd = (i: number, p: Partial<SetLog>) => onSets(sets.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const tick = (i: number) => {
    const was = sets[i].done;
    upd(i, { done: !was });
    if (!was) rest.start(r.rest, `${name} – مجموعة ${i + 1}`);
  };
  const apply = () => {
    if (!sug) return;
    onSets(sets.map((s) => {
      const v = parseFloat(s[sug.field]);
      return Number.isFinite(v) ? { ...s, [sug.field]: fmt(Math.max(0, v + sug.delta)) } : s;
    }));
  };
  const holdDone = (sec: number) => {
    const i = sets.findIndex((s) => !s.done);
    if (i < 0) return;
    onSets(sets.map((s, j) => (j === i ? { ...s, r: String(sec), done: true } : s)));
    rest.start(r.rest, `${name} – مجموعة ${i + 1}`);
  };

  return (
    <article className={`card ex ${doneCount >= r.sets ? 'complete' : ''}`} id={`ex-${ex.key}`}>
      <header className="ex-h">
        <div>
          <h3>{name}{useAlt && <span className="tag">بديل</span>}</h3>
          <div className="en" dir="ltr">{en}</div>
          <div className="muscles">💪 {ex.muscles}</div>
        </div>
        <span className="count num">{doneCount}/{r.sets}</span>
      </header>

      {hasImg ? <ImageSwap file={file} alt={name} /> : <div className="noimg">لا توجد صورة لهذه الحركة – شاهد الفيديو</div>}

      <div className="rx">
        <div><small>المجموعات</small><b className="num">{r.sets}</b></div>
        <div><small>{unit}</small><b className="num">{r.reps}{ex.perSide ? ' /رجل' : ''}</b></div>
        <div><small>الراحة</small><b className="num">{r.rest} ث</b></div>
        <div><small>في الخزان</small><b className="num">{r.rir}</b></div>
      </div>
      {ctx.deload && <p className="note">أسبوع تخفيف: نصف عدد المجموعات.</p>}
      <p className="start"><small>وزن البداية المقترح:</small> {useAlt ? 'اختر وزناً مناسباً للبديل' : ex.start}</p>

      <div className="row-btns">
        <VideoBtn q={en} />
        <button className="btn ghost" onClick={onToggleAlt}>{useAlt ? '↩ ارجع للأساسي' : '⇄ استخدم البديل اليوم'}</button>
      </div>

      {sug && (
        <div className="sugg">
          <span>⬆ {sug.text}</span>
          <button className="btn sm" onClick={apply}>طبّق</button>
        </div>
      )}

      {last && <p className="last">آخر مرة ({dateLabel(last.s.date)}): <span className="num" dir="ltr">{setsSummary(last.e, ex.kind)}</span></p>}

      {ex.kind === 'time' && <HoldTimer seconds={parseInt(sets.find((s) => !s.done)?.r || '') || parseInt(r.reps)} onDone={holdDone} label="مؤقت البلانك" />}

      <div className="sets">
        {sets.map((s, i) => (
          <div key={i} className={`set ${s.done ? 'done' : ''}`}>
            <span className="set-n num">{i + 1}</span>
            {ex.kind !== 'time' && (
              <label className="inp">
                <input inputMode="decimal" enterKeyHint="next" value={s.w} placeholder="–" onChange={(e) => upd(i, { w: e.target.value })} />
                <small>{fieldW(ex.kind)}</small>
              </label>
            )}
            {ex.kind !== 'time' && <span className="x">×</span>}
            <label className="inp">
              <input inputMode="numeric" enterKeyHint="done" value={s.r} placeholder={r.reps} onChange={(e) => upd(i, { r: e.target.value })} />
              <small>{fieldR(ex.kind)}</small>
            </label>
            <button className="tick" onClick={() => tick(i)} aria-label={`تم المجموعة ${i + 1}`}>{s.done ? '✓' : '○'}</button>
          </div>
        ))}
      </div>

      <details className="how">
        <summary>طريقة الأداء والأخطاء الشائعة</summary>
        <ol>{(useAlt ? ex.alt.steps : ex.steps).map((t, i) => <li key={i}>{t}</li>)}</ol>
        {!useAlt && <><h4>أخطاء شائعة</h4><ul className="bad">{ex.mistakes.map((t, i) => <li key={i}>{t}</li>)}</ul></>}
      </details>

      {!useAlt && (
        <details className="alt">
          <summary>البديل: {ex.alt.nameAr}</summary>
          <div className="en" dir="ltr">{ex.alt.nameEn}</div>
          {ex.alt.hasImg ? <ImageSwap file={`${ex.key}__alt`} alt={ex.alt.nameAr} compact /> : <div className="noimg">لا توجد صورة – شاهد الفيديو</div>}
          <ol>{ex.alt.steps.map((t, i) => <li key={i}>{t}</li>)}</ol>
          <div className="row-btns">
            <VideoBtn q={ex.alt.nameEn} />
            <button className="btn" onClick={onToggleAlt}>استخدم البديل اليوم</button>
          </div>
          <p className="muted small">أوزان البديل تُسجَّل منفصلة عن التمرين الأساسي.</p>
        </details>
      )}
    </article>
  );
}
