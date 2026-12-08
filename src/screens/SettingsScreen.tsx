import { useRef, useState } from 'react';
import { exportAll, importAll, saveSettings, today, type Profile, type Settings } from '../db';

export function SettingsScreen({ settings }: { settings: Settings }) {
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const doExport = async () => {
    const data = await exportAll();
    const name = `tamarini-backup-${today()}.json`;
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const f = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f], title: name }); setMsg('تم التصدير'); return; } catch (e: any) { if (e?.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    setMsg('تم التصدير');
  };
  const doImport = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (!confirm(`سيُستبدل كل ما في التطبيق بمحتوى الملف (${data.sessions?.length ?? 0} حصة، ${data.readings?.length ?? 0} قراءة). متابعة؟`)) return;
      await importAll(data);
      setMsg('تم الاستيراد بنجاح');
    } catch (e: any) { setMsg('فشل الاستيراد: ' + (e?.message ?? e)); }
  };

  return (
    <div className="screen">
      <h1>الإعدادات</h1>

      <div className="card">
        <h3>المرحلة</h3>
        <div className="seg">
          {([1, 2] as const).map((p) => (
            <button key={p} className={settings.phase === p ? 'on' : ''}
              onClick={() => saveSettings({ phase: p, ...(p === 2 && !settings.phase2Start ? { phase2Start: today() } : {}) })}>
              <b>المرحلة {p}</b><small>{p === 1 ? 'مجموعتان، 3 في الخزان' : 'القوة، 1–2 في الخزان'}</small>
            </button>
          ))}
        </div>
        <label className="field"><span>تاريخ بداية البرنامج</span>
          <input type="date" value={settings.startDate} onChange={(e) => e.target.value && saveSettings({ startDate: e.target.value })} /></label>
        {settings.phase === 2 && (
          <label className="field"><span>بداية المرحلة 2 (لحساب أسبوع التخفيف كل 7 أسابيع)</span>
            <input type="date" value={settings.phase2Start ?? today()} onChange={(e) => e.target.value && saveSettings({ phase2Start: e.target.value })} /></label>
        )}
      </div>

      <div className="card">
        <h3>النسخ الاحتياطي</h3>
        <p className="muted small">البيانات محفوظة على هذا الجهاز فقط (IndexedDB). صدّر نسخة بين حين وآخر واحفظها في «الملفات» أو iCloud.</p>
        <div className="row-btns">
          <button className="btn primary" onClick={doExport}>⬇ تصدير JSON</button>
          <button className="btn" onClick={() => file.current?.click()}>⬆ استيراد JSON</button>
        </div>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = ''; }} />
        {msg && <p className="toast inline">{msg}</p>}
      </div>

      <ProfileForm settings={settings} />

      <div className="card credits">
        <h3>المصادر</h3>
        <p>صور التمارين وخطوات الأداء الأصلية من <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Free Exercise DB</a> (ملكية عامة – Unlicense)، مترجمة ومبسّطة للعربية.</p>
        <p className="muted small">هذا التطبيق لا يغني عن استشارة الطبيب أو المدرب.</p>
      </div>
    </div>
  );
}

const NUM_FIELDS: { k: keyof Profile; label: string }[] = [
  { k: 'age', label: 'العمر (سنة)' },
  { k: 'height', label: 'الطول (سم)' },
  { k: 'wMin', label: 'الوزن المستهدف – من (كغ)' },
  { k: 'wMax', label: 'الوزن المستهدف – إلى (كغ)' },
  { k: 'fMin', label: 'الدهون المستهدفة – من (%)' },
  { k: 'fMax', label: 'الدهون المستهدفة – إلى (%)' },
];

/** بيانات صاحب البرنامج: تُحفظ على الجهاز فقط */
function ProfileForm({ settings }: { settings: Settings }) {
  const p = settings.profile ?? {};
  const init = () => {
    const f: Record<string, string> = { goal: p.goal ?? '', protein: p.protein ?? '', kcal: settings.kcal ? String(settings.kcal) : '' };
    for (const n of NUM_FIELDS) f[n.k] = p[n.k] != null ? String(p[n.k]) : '';
    return f;
  };
  const [f, setF] = useState(init);
  const [ok, setOk] = useState(false);
  const set = (k: string, v: string) => { setF({ ...f, [k]: v }); setOk(false); };
  const num = (v: string) => { const x = parseFloat(v.replace(',', '.')); return Number.isFinite(x) && x > 0 ? x : undefined; };
  const save = async () => {
    const profile: Profile = { goal: f.goal.trim() || undefined, protein: f.protein.trim() || undefined };
    for (const n of NUM_FIELDS) (profile as any)[n.k] = num(f[n.k]);
    const k = num(f.kcal);
    await saveSettings({ profile, kcal: k ? Math.round(k) : undefined });
    setOk(true);
  };
  return (
    <div className="card form">
      <h3>بياناتي وأهدافي</h3>
      <p className="muted small">تُحفظ على هذا الجهاز فقط، ولا تظهر في الرابط المنشور.</p>
      <label className="field"><span>الهدف</span>
        <input value={f.goal} placeholder="مثال: قوة وجسم مهيب بدون تضخيم" onChange={(e) => set('goal', e.target.value)} /></label>
      <div className="grid2 plain">
        {NUM_FIELDS.map((n) => (
          <label key={n.k} className="field"><span>{n.label}</span>
            <input inputMode="decimal" value={f[n.k]} onChange={(e) => set(n.k, e.target.value)} /></label>
        ))}
        <label className="field"><span>السعرات اليومية</span>
          <input inputMode="numeric" value={f.kcal} onChange={(e) => set('kcal', e.target.value)} /></label>
        <label className="field"><span>البروتين (غ)</span>
          <input value={f.protein} placeholder="مثال: 190–200" onChange={(e) => set('protein', e.target.value)} /></label>
      </div>
      <button className="btn primary block" onClick={save}>حفظ البيانات</button>
      {ok && <p className="toast inline">✓ تم الحفظ</p>}
    </div>
  );
}
