import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Player from './Player';
import { CATEGORY_ICON, loadDb, qualityLabel, toM3u, type Channel, type Db, type Option, type Rating } from './data';

type Dim = 'country' | 'category' | 'language' | 'region';
type Tab = Dim | 'all' | 'fav' | 'recent' | 'adult';
type Filters = Record<Dim, string> & { rating: '' | Rating; hd: boolean; q: string };

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'country', label: 'الدول', icon: '🌍' },
  { id: 'category', label: 'الأنواع', icon: '🎬' },
  { id: 'language', label: 'اللغات', icon: '🗣️' },
  { id: 'region', label: 'المناطق', icon: '🗺️' },
  { id: 'all', label: 'كل القنوات', icon: '📺' },
  { id: 'fav', label: 'المفضلة', icon: '★' },
  { id: 'recent', label: 'شوهدت مؤخراً', icon: '🕘' },
  { id: 'adult', label: '+18', icon: '🔞' },
];
const DIMS: Dim[] = ['country', 'category', 'language', 'region'];
const DIM_LABEL: Record<Dim, string> = { country: 'الدولة', category: 'النوع', language: 'اللغة', region: 'المنطقة' };
const RATINGS: { id: '' | Rating; label: string }[] = [
  { id: '', label: 'كل الفئات' },
  { id: 'kids', label: '🧸 أطفال' },
  { id: 'general', label: '👪 عام' },
];
const EMPTY: Filters = { country: '', category: '', language: '', region: '', rating: '', hd: false, q: '' };
const PAGE = 60;

const stored = <T,>(k: string, d: T): T => {
  try { const v = localStorage.getItem('tv.' + k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
};
const store = (k: string, v: unknown) => { try { localStorage.setItem('tv.' + k, JSON.stringify(v)); } catch { /* */ } };

const valuesOf = (c: Channel, d: Dim): string[] =>
  d === 'country' ? [c.country] : d === 'category' ? c.categories : d === 'language' ? c.languages : c.regions;

const fmt = new Intl.NumberFormat('ar');

export default function App() {
  const [db, setDb] = useState<Db | null>(null);
  const [err, setErr] = useState('');
  const [progress, setProgress] = useState(0);
  const [tab, setTab] = useState<Tab>(() => stored('tab', 'country'));
  const [f, setF] = useState<Filters>(() => ({ ...EMPTY, ...stored<Partial<Filters>>('filters', {}), q: '' }));
  const [favs, setFavs] = useState<string[]>(() => stored('favs', []));
  const [recent, setRecent] = useState<string[]>(() => stored('recent', []));
  const [adult, setAdult] = useState<boolean>(() => stored('adult', false));
  const [playing, setPlaying] = useState<Channel | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [tileQ, setTileQ] = useState('');
  const [settings, setSettings] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    setErr(''); setProgress(0); setDb(null);
    loadDb((d, t) => setProgress(d / t)).then(setDb).catch((e) => setErr(String(e?.message ?? e)));
  }, []);
  useEffect(load, [load]);

  useEffect(() => store('tab', tab), [tab]);
  useEffect(() => store('filters', { ...f, q: '' }), [f]);
  useEffect(() => store('favs', favs), [favs]);
  useEffect(() => store('recent', recent), [recent]);
  useEffect(() => store('adult', adult), [adult]);
  useEffect(() => { setLimit(PAGE); }, [tab, f]);
  useEffect(() => { if (f.rating === 'adult') setF((p) => ({ ...p, rating: '' })); }, [f.rating]);
  // قسم +18 لا يُفتح إلا بعد تأكيد العمر
  useEffect(() => { if (!adult && tab === 'adult') setTab('all'); }, [adult, tab]);

  const setFilter = (patch: Partial<Filters>) => setF((p) => ({ ...p, ...patch }));

  // قنوات تطابق كل المرشحات ما عدا بُعداً واحداً (لحساب أعداد كل خيار)
  const matches = useCallback(
    (c: Channel, skip?: Dim) => {
      // قنوات البالغين في قسم منفصل فقط، ولا تظهر في بقية الأقسام
      if (tab === 'adult') { if (!adult || c.rating !== 'adult') return false; }
      else if (c.rating === 'adult') { if (!adult || (tab !== 'fav' && tab !== 'recent')) return false; }
      else if (f.rating && c.rating !== f.rating) return false;
      if (f.hd && parseInt(c.quality, 10) < 720) return false;
      for (const d of DIMS) if (d !== skip && f[d] && !valuesOf(c, d).includes(f[d])) return false;
      if (f.q) {
        const q = f.q.trim().toLowerCase();
        if (q && !c.search.includes(q)) return false;
      }
      return true;
    },
    [f, adult, tab],
  );

  const options = useMemo(() => {
    const out = {} as Record<Dim, Option[]>;
    if (!db) return out;
    for (const d of DIMS) {
      const counts = new Map<string, number>();
      for (const c of db.channels) {
        if (!matches(c, d)) continue;
        for (const v of valuesOf(c, d)) counts.set(v, (counts.get(v) ?? 0) + 1);
      }
      const name = (id: string) =>
        d === 'country' ? db.countries.get(id)?.name ?? id
          : d === 'category' ? db.categories.get(id) ?? id
            : d === 'language' ? db.languages.get(id) ?? id
              : db.regions.get(id) ?? id;
      out[d] = [...counts]
        .filter(([id]) => tab === 'adult' || id !== 'xxx')
        .map(([id, count]) => ({
          id, count, name: name(id),
          flag: d === 'country' ? db.countries.get(id)?.flag : d === 'category' ? CATEGORY_ICON[id] ?? '📺' : undefined,
        }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'ar'));
    }
    return out;
  }, [db, matches, tab]);

  const isDim = (DIMS as string[]).includes(tab);
  const showTiles = isDim && !f[tab as Dim];

  const list = useMemo(() => {
    if (!db) return [];
    if (tab === 'fav') return favs.map((id) => db.byId.get(id)).filter((c): c is Channel => !!c && matches(c));
    if (tab === 'recent') return recent.map((id) => db.byId.get(id)).filter((c): c is Channel => !!c && matches(c));
    return db.channels.filter((c) => matches(c));
  }, [db, tab, favs, recent, matches]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) setLimit((l) => l + PAGE); }, { rootMargin: '800px' });
    io.observe(el);
    return () => io.disconnect();
  }, [showTiles, list]);

  const play = (c: Channel) => {
    setPlaying(c);
    setRecent((r) => [c.id, ...r.filter((x) => x !== c.id)].slice(0, 40));
  };
  const toggleFav = (id: string) => setFavs((p) => (p.includes(id) ? p.filter((x) => x !== id) : [id, ...p]));
  const step = useCallback(
    (dir: 1 | -1) => {
      if (!playing || !list.length) return;
      const i = list.findIndex((c) => c.id === playing.id);
      const next = list[(i + dir + list.length) % list.length];
      if (next) play(next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playing, list],
  );

  const download = () => {
    if (!db) return;
    const blob = new Blob([toM3u(list, db)], { type: 'audio/x-mpegurl' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'channels.m3u';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const toggleAdult = () => {
    if (adult) setAdult(false);
    else if (confirmAge()) setAdult(true);
  };
  const confirmAge = () => confirm('قسم +18 مخصص لمن تجاوز 18 عاماً فقط. هل عمرك 18 عاماً أو أكثر؟');
  const openTab = (t: Tab) => {
    if (t === 'adult' && !adult) {
      if (!confirmAge()) return;
      setAdult(true);
    }
    setTab(t);
    setTileQ('');
  };

  const refresh = async () => {
    try { await caches.delete('iptv-api'); } catch { /* */ }
    setSettings(false);
    load();
  };

  if (err) {
    return (
      <div className="splash">
        <div className="logo">📺</div>
        <h1>تعذّر تحميل قائمة القنوات</h1>
        <p className="muted">تأكد من اتصالك بالإنترنت ثم حاول مجدداً.</p>
        <code className="small">{err}</code>
        <button onClick={load}>إعادة المحاولة</button>
      </div>
    );
  }
  if (!db) {
    return (
      <div className="splash">
        <div className="logo pulse">📺</div>
        <h1>تلفاز العالم</h1>
        <p className="muted">جارٍ تحميل آلاف القنوات من كل دول العالم…</p>
        <div className="bar"><div style={{ width: `${Math.max(6, progress * 100)}%` }} /></div>
      </div>
    );
  }

  const activeChips = DIMS.filter((d) => f[d]);
  const dimName = (d: Dim, id: string) => options[d]?.find((o) => o.id === id)?.name
    ?? (d === 'country' ? db.countries.get(id)?.name : d === 'category' ? db.categories.get(id) : d === 'language' ? db.languages.get(id) : db.regions.get(id))
    ?? id;
  const tiles = showTiles
    ? (options[tab as Dim] ?? []).filter((o) => !tileQ || o.name.includes(tileQ) || o.id.toLowerCase().includes(tileQ.toLowerCase()))
    : [];
  const total = db.channels.filter((c) => c.rating !== 'adult').length;
  const adultTotal = db.channels.length - total;

  return (
    <div className={playing ? 'app with-player' : 'app'}>
      <header className="top">
        <div className="brand">
          <span className="logo">📺</span>
          <div>
            <h1>تلفاز العالم</h1>
            <span className="small muted">{fmt.format(total)} قناة · {fmt.format(db.countries.size)} دولة</span>
          </div>
        </div>
        <input
          className="search"
          type="search"
          placeholder="ابحث عن قناة…"
          value={f.q}
          onChange={(e) => { setFilter({ q: e.target.value }); if (e.target.value && showTiles) setTab('all'); }}
        />
        <button className="icon" onClick={() => setSettings(true)} title="الإعدادات">⚙</button>
      </header>

      <nav className="tabs" aria-label="طريقة التصفح">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'tab on' : 'tab'} onClick={() => openTab(t.id)}>
            <span aria-hidden>{t.icon}</span> {t.label}
            {t.id === 'fav' && favs.length > 0 && <span className="badge">{favs.length}</span>}
            {t.id === 'adult' && !adult && <span aria-label="مقفل">🔒</span>}
          </button>
        ))}
      </nav>

      <div className="filters">
        {DIMS.map((d) => (
          <label key={d} className="sel">
            <span>{DIM_LABEL[d]}</span>
            <select value={f[d]} onChange={(e) => setFilter({ [d]: e.target.value } as Partial<Filters>)}>
              <option value="">الكل</option>
              {f[d] && !options[d]?.some((o) => o.id === f[d]) && <option value={f[d]}>{dimName(d, f[d])} (0)</option>}
              {(options[d] ?? []).map((o) => (
                <option key={o.id} value={o.id}>{o.flag ? o.flag + ' ' : ''}{o.name} ({fmt.format(o.count)})</option>
              ))}
            </select>
          </label>
        ))}
        {tab !== 'adult' && (
          <div className="seg" role="group" aria-label="تصنيف المحتوى">
            {RATINGS.map((r) => (
              <button key={r.id} className={f.rating === r.id ? 'on' : ''} onClick={() => setFilter({ rating: r.id })}>{r.label}</button>
            ))}
          </div>
        )}
        <button className={f.hd ? 'chip on' : 'chip'} onClick={() => setFilter({ hd: !f.hd })}>HD فقط</button>
        {(activeChips.length > 0 || f.rating || f.hd || f.q) && (
          <button className="chip ghost" onClick={() => setF(EMPTY)}>مسح المرشحات ✕</button>
        )}
      </div>

      <main className="layout">
        <div className="content">
          {playing && (
            <Player
              key={playing.id}
              channel={playing}
              db={db}
              fav={favs.includes(playing.id)}
              onFav={() => toggleFav(playing.id)}
              onClose={() => setPlaying(null)}
              onStep={step}
            />
          )}

          <div className="listing">
          {showTiles ? (
            <>
              <div className="bar-row">
                <h2>تصفّح حسب {DIM_LABEL[tab as Dim]} <span className="muted small">({fmt.format(tiles.length)})</span></h2>
                <input className="mini" type="search" placeholder={`ابحث عن ${DIM_LABEL[tab as Dim]}…`} value={tileQ} onChange={(e) => setTileQ(e.target.value)} />
              </div>
              <div className="tiles">
                {tiles.map((o) => (
                  <button key={o.id} className="tile" onClick={() => setFilter({ [tab as Dim]: o.id } as Partial<Filters>)}>
                    <span className="tflag">{o.flag ?? (tab === 'language' ? '🗣️' : '🗺️')}</span>
                    <span className="tname">{o.name}</span>
                    <span className="tcount">{fmt.format(o.count)} قناة</span>
                  </button>
                ))}
                {tab === 'category' && !tileQ && (
                  <button className="tile adult" onClick={() => openTab('adult')}>
                    <span className="tflag">🔞</span>
                    <span className="tname">+18 للبالغين {!adult && '🔒'}</span>
                    <span className="tcount">{fmt.format(adultTotal)} قناة · قسم منفصل</span>
                  </button>
                )}
                {tiles.length === 0 && <p className="muted">لا نتائج.</p>}
              </div>
            </>
          ) : (
            <>
              <div className="bar-row">
                <h2>
                  {isDim && (
                    <button className="back" onClick={() => setFilter({ [tab as Dim]: '' } as Partial<Filters>)} title="رجوع">→</button>
                  )}
                  {isDim ? dimName(tab as Dim, f[tab as Dim]) : TABS.find((t) => t.id === tab)?.label}
                  <span className="muted small"> ({fmt.format(list.length)} قناة)</span>
                </h2>
                {list.length > 0 && <button className="chip" onClick={download} title="لفتح القائمة في VLC أو أي مشغّل IPTV">⬇ تنزيل M3U</button>}
              </div>
              {list.length === 0 && (
                <p className="muted empty">
                  {tab === 'fav' ? 'لم تضف أي قناة للمفضلة بعد. اضغط ☆ على أي قناة.' : tab === 'recent' ? 'لم تشاهد أي قناة بعد.' : tab === 'adult' && adultTotal === 0 ? 'لا توجد قنوات +18 في قاعدة البيانات حالياً.' : 'لا توجد قنوات تطابق هذه المرشحات.'}
                </p>
              )}
              <div className="grid">
                {list.slice(0, limit).map((c) => (
                  <ChannelCard
                    key={c.id}
                    c={c}
                    db={db}
                    active={playing?.id === c.id}
                    fav={favs.includes(c.id)}
                    onPlay={() => play(c)}
                    onFav={() => toggleFav(c.id)}
                  />
                ))}
              </div>
              {limit < list.length && <div ref={sentinel} className="more">جارٍ عرض المزيد…</div>}
            </>
          )}
          </div>
        </div>
      </main>

      {settings && (
        <div className="modal" onClick={() => setSettings(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h2>الإعدادات</h2>
            <label className="switch">
              <input type="checkbox" checked={adult} onChange={toggleAdult} />
              <span>فتح قسم +18 (قنوات البالغين)</span>
            </label>
            <p className="small muted">قنوات البالغين موجودة في قسم 🔞 +18 منفصل فقط، ولا تظهر في الدول أو الأنواع أو البحث العام. القسم مقفل افتراضياً ويُفتح بعد تأكيد العمر، ويمكنك قفله مجدداً من هنا. تصنيف المحتوى في بقية الأقسام: 🧸 أطفال، 👪 عام.</p>
            <button onClick={refresh}>تحديث قائمة القنوات الآن</button>
            <p className="small muted">
              القنوات مصدرها قاعدة البيانات المفتوحة لمشروع{' '}
              <a href="https://github.com/iptv-org/iptv" target="_blank" rel="noreferrer noopener">iptv-org</a>
              ، وهي روابط بث مجانية متاحة للعموم. التطبيق لا يستضيف أي بث، وبعض القنوات قد تتوقف أو تُحجب حسب منطقتك.
            </p>
            <p className="small muted">اختصارات: ↑ ↓ للتنقل بين القنوات، F لملء الشاشة، Esc للإغلاق.</p>
            <button className="ghost" onClick={() => setSettings(false)}>إغلاق</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ChannelCard({ c, db, active, fav, onPlay, onFav }: {
  c: Channel; db: Db; active: boolean; fav: boolean; onPlay: () => void; onFav: () => void;
}) {
  const [broken, setBroken] = useState(false);
  const country = db.countries.get(c.country);
  const q = qualityLabel(c.quality);
  return (
    <div className={active ? 'card on' : 'card'}>
      <button className="cbody" onClick={onPlay} title={`تشغيل ${c.name}`}>
        <div className="thumb">
          {c.logo && !broken
            ? <img src={c.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
            : <span className="initials">{c.name.slice(0, 2)}</span>}
          {q && <span className="q">{q}</span>}
          {c.rating === 'kids' && <span className="r">🧸</span>}
          {c.rating === 'adult' && <span className="r">🔞</span>}
        </div>
        <div className="cname" dir="auto">{c.name}</div>
        <div className="cmeta">
          <span title={country?.name}>{country?.flag}</span>
          <span className="cats">{c.categories.map((k) => db.categories.get(k) ?? k).join(' · ')}</span>
        </div>
      </button>
      <button className={fav ? 'star on' : 'star'} onClick={onFav} aria-label="المفضلة">{fav ? '★' : '☆'}</button>
    </div>
  );
}
