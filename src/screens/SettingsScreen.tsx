import { useRef, useState } from 'react';
import { exportAll, importAll, saveSettings, today, type Settings } from '../db';
import { PROFILE } from '../data/program';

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
        <label className="field"><span>السعرات اليومية</span>
          <input inputMode="numeric" value={settings.kcal} onChange={(e) => { const v = parseInt(e.target.value); if (v > 0) saveSettings({ kcal: v }); }} /></label>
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

      <div className="card">
        <h3>صاحب البرنامج</h3>
        <p className="num">رجل، {PROFILE.age} سنة، {PROFILE.height} سم · 4 أيام أسبوعياً (علوي/سفلي)</p>
        <p>الهدف: {PROFILE.goal} — <span className="num">{PROFILE.targetWeight}</span> بدهون <span className="num">{PROFILE.targetFat}</span>.</p>
        <p className="num">التغذية: {settings.kcal} سعرة · بروتين {PROFILE.protein}</p>
      </div>

      <div className="card credits">
        <h3>المصادر</h3>
        <p>صور التمارين وخطوات الأداء الأصلية من <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Free Exercise DB</a> (ملكية عامة – Unlicense)، مترجمة ومبسّطة للعربية.</p>
        <p className="muted small">هذا التطبيق لا يغني عن استشارة الطبيب أو المدرب.</p>
      </div>
    </div>
  );
}
