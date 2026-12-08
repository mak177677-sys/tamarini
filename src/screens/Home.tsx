import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DAYS } from '../data/program';
import { db, saveSettings, today, type Settings } from '../db';
import { dateLabel, hasProfile, nextDay, phaseCtx, rangeTxt, rx } from '../logic';

export function Home({ settings, go, saved }: { settings: Settings; go: (h: string) => void; saved: boolean }) {
  const sessions = useLiveQuery(() => db.sessions.orderBy('ts').toArray(), []);
  const drafts = useLiveQuery(() => db.drafts.toArray(), []);
  const next = sessions ? nextDay(sessions) : 1;
  const [tab, setTab] = useState<number | null>(null);
  const sel = tab ?? next;
  const day = DAYS.find((d) => d.id === sel)!;
  const ctx = phaseCtx(settings);
  const [toast, setToast] = useState(saved);
  useEffect(() => { if (saved) { const t = setTimeout(() => setToast(false), 3500); return () => clearTimeout(t); } }, [saved]);

  const lastOf = (id: number) => sessions?.filter((s) => s.day === id).at(-1);
  const hasDraft = drafts?.some((d) => d.day === sel && Object.values(d.sets).some((ss) => ss.some((s) => s.done)));

  const setPhase = (p: 1 | 2) => saveSettings({ phase: p, ...(p === 2 && !settings.phase2Start ? { phase2Start: today() } : {}) });

  return (
    <div className="screen">
      <header className="home-h">
        <div>
          <h1>تماريني</h1>
          <p className="muted">الأسبوع <span className="num">{ctx.week}</span> · المرحلة {ctx.phase}{ctx.phase === 2 && <> · أسبوع <span className="num">{ctx.p2week}</span> من مرحلة القوة</>}</p>
        </div>
        <img src={`${import.meta.env.BASE_URL}pwa-192.png`} alt="" width={48} height={48} className="logo" />
      </header>

      {toast && <div className="toast">✓ تم حفظ الحصة</div>}

      {ctx.week <= 2 && !settings.coachDismissed && (
        <div className="alert info">
          <span>👨‍🏫 اطلب من مدرب النادي مراجعة السكوات والرفعة الميتة والضغط.</span>
          <button className="btn sm ghost" onClick={() => saveSettings({ coachDismissed: true })}>حسناً</button>
        </div>
      )}
      {ctx.phase === 1 && ctx.week >= 5 && (
        <div className="alert warn">
          <span>بدأ الأسبوع <span className="num">{ctx.week}</span>: حان وقت المرحلة 2 (القوة).</span>
          <button className="btn sm" onClick={() => setPhase(2)}>انتقل</button>
        </div>
      )}
      {ctx.deload && <div className="alert warn"><span>هذا أسبوع تخفيف: نصف عدد المجموعات بنفس الأوزان تقريباً.</span></div>}

      <div className="seg" role="radiogroup" aria-label="المرحلة">
        {([1, 2] as const).map((p) => (
          <button key={p} role="radio" aria-checked={settings.phase === p} className={settings.phase === p ? 'on' : ''} onClick={() => setPhase(p)}>
            <b>المرحلة {p}</b><small>{p === 1 ? 'الأسابيع 1–4 · إتقان الحركة' : 'من الأسبوع 5 · القوة'}</small>
          </button>
        ))}
      </div>

      <div className="tabs" role="tablist">
        {DAYS.map((d) => (
          <button key={d.id} role="tab" aria-selected={sel === d.id} className={sel === d.id ? 'on' : ''} onClick={() => setTab(d.id)}>
            <b>اليوم <span className="num">{d.id}</span></b>
            <small>{d.title}</small>
            {d.id === next && <span className="next">التالي</span>}
          </button>
        ))}
      </div>

      <div className="card day-card">
        <h2>{day.title}: {day.focus}</h2>
        <p className="muted">⏱ <span className="num">{day.duration}</span>
          {lastOf(day.id) && <> · آخر حصة: {dateLabel(lastOf(day.id)!.date)}</>}</p>
        {sel === next && sessions && sessions.length > 0 && <p className="hint">مقترح اليوم حسب آخر حصة محفوظة (اليوم {sessions.at(-1)!.day}).</p>}
        <ul className="ex-list">
          {day.exercises.map((ex) => {
            const r = rx(ex, ctx);
            return (
              <li key={ex.key}>
                <span>{ex.nameAr}</span>
                <span className="num muted" dir="ltr">{r.sets}×{r.reps}{ex.kind === 'time' ? 's' : ex.kind === 'distance' ? 'm' : ''}</span>
              </li>
            );
          })}
        </ul>
        <p className="muted small">اترك {ctx.phase === 1 ? '3 تكرارات' : '1–2 تكرار'} في الخزان{ctx.phase === 2 ? '، ولا تصل للفشل في الرفعات الثقيلة' : ''}.</p>
        <button className="btn primary block" onClick={() => go(`#/day/${day.id}`)}>{hasDraft ? '▶ تابع الحصة' : `▶ ابدأ اليوم ${day.id}`}</button>
      </div>

      {hasProfile(settings.profile) || settings.kcal ? (
        <div className="card">
          <h3>الهدف والتغذية</h3>
          <div className="grid2">
            {settings.profile?.goal && <div><small>الهدف</small><b>{settings.profile.goal}</b></div>}
            {rangeTxt(settings.profile?.wMin, settings.profile?.wMax) && <div><small>الوزن المستهدف</small><b className="num">{rangeTxt(settings.profile?.wMin, settings.profile?.wMax)} كغ</b></div>}
            {rangeTxt(settings.profile?.fMin, settings.profile?.fMax) && <div><small>الدهون المستهدفة</small><b className="num">{rangeTxt(settings.profile?.fMin, settings.profile?.fMax, '%')}</b></div>}
            {settings.kcal && <div><small>السعرات اليومية</small><b className="num">{settings.kcal}</b></div>}
            {settings.profile?.protein && <div><small>البروتين</small><b className="num">{settings.profile.protein} غ</b></div>}
          </div>
        </div>
      ) : (
        <div className="alert info">
          <span>أدخل بياناتك وأهدافك وسعراتك في الإعدادات لتظهر هنا.</span>
          <button className="btn sm" onClick={() => go('#/settings')}>الإعدادات</button>
        </div>
      )}

      <div className="card">
        <h3>قاعدة وزن البداية</h3>
        <p>اختر وزناً تنجز به أعلى رقم في نطاق التكرارات وتبقى قادراً على 2–3 تكرارات إضافية.</p>
      </div>
    </div>
  );
}
