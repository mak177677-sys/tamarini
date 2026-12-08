import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, saveSettings, today, type Reading, type Settings } from '../db';
import { BODY_FIELDS, dateLabel, fmt, rangeTxt, slowLoss, targets, toTime, weeklyAvg, type BodyKey } from '../logic';
import { Chart } from '../components/Chart';


export function Body({ settings }: { settings: Settings }) {
  const readings = useLiveQuery(() => db.readings.orderBy('date').toArray(), []);
  const [k, setK] = useState<BodyKey>('weight');
  const [form, setForm] = useState<Record<string, string>>({ date: today() });
  const [open, setOpen] = useState(false);
  if (!readings) return <div className="screen" />;

  const f = BODY_FIELDS.find((x) => x.k === k)!;
  const pts = readings.filter((r) => r[k] != null).map((r) => ({ x: toTime(r.date), y: r[k]!, label: dateLabel(r.date) }));
  const weeks = weeklyAvg(readings, k);
  const slow = slowLoss(readings);
  const latest = readings.at(-1);
  const TARGET = targets(settings.profile);
  const p = settings.profile;
  const lower = settings.kcal ? settings.kcal - 200 : null;

  const add = async () => {
    const r: Reading = { date: form.date || today() };
    for (const b of BODY_FIELDS) {
      const v = parseFloat((form[b.k] ?? '').replace(',', '.'));
      if (Number.isFinite(v)) r[b.k] = v;
    }
    if (BODY_FIELDS.every((b) => r[b.k] == null)) { alert('أدخل قيمة واحدة على الأقل'); return; }
    await db.readings.add(r);
    setForm({ date: today() }); setOpen(false);
  };

  return (
    <div className="screen">
      <h1>الجسم</h1>

      {slow && settings.kcal && lower && (
        <div className="alert warn">
          <span>نزول المتوسط الأسبوعي أقل من 0.4 كغ لأسبوعين متتاليين (<span className="num" dir="ltr">{fmt(slow.d1, 2)}، {fmt(slow.d2, 2)}</span> كغ). اقتراح: خفّض السعرات من {settings.kcal} إلى {lower}.</span>
          <button className="btn sm" onClick={() => saveSettings({ kcal: lower })}>طبّق {lower}</button>
        </div>
      )}

      {latest && (
        <div className="card">
          <h3>آخر قراءة · {dateLabel(latest.date)}</h3>
          <div className="grid2">
            {BODY_FIELDS.filter((b) => latest[b.k] != null).map((b) => (
              <div key={b.k}><small>{b.label}</small><b className="num">{fmt(latest[b.k]!, 2)} {b.unit}</b></div>
            ))}
          </div>
          {(settings.kcal || TARGET.weight || TARGET.fat) && (
            <p className="muted small">
              {settings.kcal && <>السعرات الحالية: <span className="num">{settings.kcal}</span></>}
              {TARGET.weight && <> · الهدف: <span className="num">{rangeTxt(p?.wMin, p?.wMax)}</span> كغ</>}
              {TARGET.fat && <> بدهون <span className="num">{rangeTxt(p?.fMin, p?.fMax, '%')}</span></>}
            </p>
          )}
        </div>
      )}

      {!open ? <button className="btn primary block" onClick={() => setOpen(true)}>＋ تسجيل قراءة الميزان</button> : (
        <div className="card form">
          <h3>قراءة جديدة</h3>
          <label className="field"><span>التاريخ</span><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          {BODY_FIELDS.map((b) => (
            <label key={b.k} className="field"><span>{b.label}{b.unit && ` (${b.unit})`}</span>
              <input inputMode="decimal" value={form[b.k] ?? ''} onChange={(e) => setForm({ ...form, [b.k]: e.target.value })} /></label>
          ))}
          <div className="row-btns">
            <button className="btn primary" onClick={add}>حفظ</button>
            <button className="btn ghost" onClick={() => setOpen(false)}>إلغاء</button>
          </div>
        </div>
      )}

      <div className="chips" role="tablist">
        {BODY_FIELDS.map((b) => <button key={b.k} className={k === b.k ? 'on' : ''} onClick={() => setK(b.k)}>{b.label}</button>)}
      </div>
      <div className="card">
        <h3>{f.label}{f.unit && ` (${f.unit})`}</h3>
        {TARGET[k] && <p className="muted small">المنطقة المظللة = الهدف</p>}
        <Chart pts={pts} unit={f.unit} target={TARGET[k]} />
      </div>

      {weeks.length > 0 && (
        <div className="card">
          <h3>المتوسط الأسبوعي – {f.label}</h3>
          <table className="tbl">
            <thead><tr><th>الأسبوع (يبدأ الاثنين)</th><th>المتوسط</th><th>التغيّر</th></tr></thead>
            <tbody>
              {[...weeks].reverse().map((w, i, arr) => {
                const prev = arr[i + 1];
                const ch = prev ? w.avg - prev.avg : null;
                return (
                  <tr key={w.week}>
                    <td>{dateLabel(w.week)} <span className="muted small num">({w.n})</span></td>
                    <td className="num">{fmt(w.avg, 2)}</td>
                    <td className="num"><bdi dir="ltr">{ch == null ? '–' : `${ch > 0 ? '+' : ''}${fmt(ch, 2)}`}</bdi></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <details className="card">
        <summary>كل القراءات ({readings.length})</summary>
        <table className="tbl">
          <thead><tr><th>التاريخ</th><th>كغ</th><th>%</th><th>حشوية</th><th>خالية</th><th>خصر</th><th /></tr></thead>
          <tbody>
            {[...readings].reverse().map((r) => (
              <tr key={r.id}>
                <td>{r.date}</td>
                {BODY_FIELDS.map((b) => <td key={b.k} className="num">{r[b.k] ?? '–'}</td>)}
                <td><button className="btn sm ghost" aria-label="حذف" onClick={() => confirm('حذف هذه القراءة؟') && db.readings.delete(r.id!)}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
