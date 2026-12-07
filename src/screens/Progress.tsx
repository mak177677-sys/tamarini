import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DAYS, type Exercise } from '../data/program';
import { db } from '../db';
import { dateLabel, fmt, improvement, metric, metricLabel, toTime } from '../logic';
import { Chart } from '../components/Chart';
import { setsSummary } from '../components/ExerciseCard';

interface Opt { k: string; ex: Exercise; alt: boolean; label: string }

export function Progress() {
  const sessions = useLiveQuery(() => db.sessions.orderBy('ts').toArray(), []);
  const opts: Opt[] = useMemo(() => DAYS.flatMap((d) => d.exercises.flatMap((ex) => [
    { k: ex.key, ex, alt: false, label: ex.nameAr },
    { k: `${ex.key}__alt`, ex, alt: true, label: `${ex.alt.nameAr} (بديل)` },
  ])), []);
  const used = useMemo(() => new Set(sessions?.flatMap((s) => s.entries.map((e) => e.exKey)) ?? []), [sessions]);
  const [k, setK] = useState('bench');
  const opt = opts.find((o) => o.k === k)!;

  if (!sessions) return <div className="screen" />;

  const rows = sessions.flatMap((s) => {
    const e = s.entries.find((x) => x.exKey === k);
    if (!e) return [];
    const m = metric(e, opt.ex.kind);
    return m == null ? [] : [{ s, e, m }];
  });
  const first = rows[0]?.m, last = rows.at(-1)?.m;
  const imp = rows.length > 1 && first != null && last != null ? improvement(first, last, opt.ex.kind) : null;
  const unit = opt.ex.kind === 'time' ? 'ث' : opt.ex.kind === 'distance' ? 'م' : 'كغ';

  return (
    <div className="screen">
      <h1>التطور</h1>
      <label className="field">
        <span>التمرين</span>
        <select value={k} onChange={(e) => setK(e.target.value)}>
          {DAYS.map((d) => (
            <optgroup key={d.id} label={`اليوم ${d.id} — ${d.title}`}>
              {opts.filter((o) => d.exercises.includes(o.ex) && (!o.alt || used.has(o.k))).map((o) => (
                <option key={o.k} value={o.k}>{o.label}{used.has(o.k) ? ' ●' : ''}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <div className="card">
        <h3>{metricLabel(opt.ex.kind)}</h3>
        {opt.ex.kind === 'weight' && <p className="muted small">صيغة Epley: الوزن × (1 + التكرار/30)، والتكرار بحد أقصى 12.</p>}
        {opt.ex.kind === 'assist' && <p className="muted small">بالجهاز المساعد: التحسن يعني أن وزن المساعدة نقص.</p>}
        <Chart pts={rows.map((r) => ({ x: toTime(r.s.date), y: r.m, label: dateLabel(r.s.date) }))} unit={unit} lowerBetter={opt.ex.kind === 'assist'} />
        {imp != null && (
          <div className={`imp ${imp >= 0 ? 'up' : 'down'}`}>
            {imp >= 0 ? '▲' : '▼'} التحسن منذ البداية: <b className="num" dir="ltr">{imp >= 0 ? '+' : ''}{fmt(imp, 1)}%</b>
            <span className="muted small num"> ({fmt(first!, 1)} → {fmt(last!, 1)} {unit})</span>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <div className="card">
          <h3>جدول الحصص</h3>
          <table className="tbl">
            <thead><tr><th>التاريخ</th><th>المجموعات</th><th>{opt.ex.kind === 'weight' ? '1RM' : 'المقياس'}</th></tr></thead>
            <tbody>
              {[...rows].reverse().map((r) => (
                <tr key={r.s.id}>
                  <td>{dateLabel(r.s.date)}</td>
                  <td className="num"><bdi dir="ltr">{setsSummary(r.e, opt.ex.kind)}</bdi></td>
                  <td className="num">{fmt(r.m, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length === 0 && <p className="muted center">احفظ أول حصة فيها هذا التمرين ليظهر تطوّرك هنا.</p>}
    </div>
  );
}
