import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Scene from './Scene';
import { LEVELS, STORIES, type Age, type Question, type Story } from './stories';
import * as voice from './speech';
import { P, TEST_SENTENCE, g, splitWords, type Gender } from './phrases';

// ———————— التخزين ————————
// لكل طفل ملفه: الاسم والجنس والعمر ونجومه الخاصة، ليقرأ الإخوة على الجهاز نفسه.
type Profile = { id: string; name: string; gender: Gender; age: Age; wordByWord?: boolean; look?: 'blocky' | 'emoji' };
type Settings = { rate: number; autoRead: boolean; voice: string };
type Stars = Record<string, number>;

const raw = <T,>(k: string, d: T): T => {
  try { const v = localStorage.getItem('iqra.' + k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
};
const load = <T extends object,>(k: string, d: T): T => ({ ...d, ...raw<Partial<T>>(k, {}) });
const save = (k: string, v: unknown) => { try { localStorage.setItem('iqra.' + k, JSON.stringify(v)); } catch { /* */ } };

/** يحوّل ملف الطفل الواحد في الإصدار السابق إلى قائمة ملفات (مع نجومه) */
function loadProfiles(): Profile[] {
  const list = raw<Profile[] | null>('profiles', null);
  if (list) return list;
  const old = raw<Omit<Profile, 'id'> | null>('profile', null);
  if (!old) return [];
  const oldSettings = raw<{ wordByWord?: boolean }>('settings', {});
  const p: Profile = { ...old, id: 'p1', wordByWord: oldSettings.wordByWord };
  save('stars.p1', raw<Stars>('stars', {}));
  save('profiles', [p]);
  return [p];
}
const newId = () => 'p' + Date.now().toString(36);
const avatarOf = (p: Pick<Profile, 'gender'>) => (p.gender === 'f' ? '👧' : '👦');
const wordByWordOf = (p: Profile) => p.wordByWord ?? p.age === 6;
/** بطل القصة (لرسم الوجوه التعبيرية): ولد أو بنت حسب أكثر الشخصيات ظهوراً */
const heroOf = (story: Story): 'boy' | 'girl' => {
  const all = story.pages.flatMap((pg) => pg.items.map((it) => it[0]));
  const n = (re: RegExp) => all.filter((e) => re.test(e)).length;
  return n(/^(👧|🚴)/u) > n(/^(👦|🧒)/u) ? 'girl' : 'boy';
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
const AR_DIGITS = new Intl.NumberFormat('ar-EG');
const n = (x: number) => AR_DIGITS.format(x);

type Screen =
  | { s: 'who' }
  | { s: 'edit'; id: string | null }
  | { s: 'home' }
  | { s: 'intro'; story: Story }
  | { s: 'read'; story: Story }
  | { s: 'quiz'; story: Story }
  | { s: 'result'; story: Story; correct: number; total: number };

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>(loadProfiles);
  const [currentId, setCurrentId] = useState<string>(() => {
    const saved = raw('current', '');
    return profiles.some((p) => p.id === saved) ? saved : profiles[0]?.id ?? '';
  });
  const [settings, setSettings] = useState<Settings>(() => load('settings', { rate: 0.85, autoRead: true, voice: '' }));
  const profile = profiles.find((p) => p.id === currentId) ?? null;
  const [stars, setStars] = useState<Stars>(() => raw('stars.' + currentId, {}));
  const [screen, setScreen] = useState<Screen>(() =>
    profiles.length === 0 ? { s: 'edit', id: null } : profiles.length > 1 ? { s: 'who' } : { s: 'home' });
  const [noVoice, setNoVoice] = useState(false);

  useEffect(() => { save('settings', settings); voice.setPreferredVoice(settings.voice); }, [settings]);
  useEffect(() => save('profiles', profiles), [profiles]);
  useEffect(() => { save('current', currentId); setStars(raw('stars.' + currentId, {})); }, [currentId]);
  useEffect(() => {
    const t = setTimeout(() => setNoVoice(!voice.hasTts() || !voice.hasArabicVoice()), 2000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => { voice.stop(); window.scrollTo(0, 0); }, [screen]);

  const updateProfile = (p: Profile) => setProfiles((list) => list.map((x) => (x.id === p.id ? p : x)));
  const choose = (id: string) => { setCurrentId(id); setScreen({ s: 'home' }); };

  if (screen.s === 'edit' || !profile) {
    const editing = screen.s === 'edit' && screen.id ? profiles.find((p) => p.id === screen.id) ?? null : null;
    return (
      <Welcome
        initial={editing}
        first={profiles.length === 0}
        onDone={(p) => {
          if (editing) { updateProfile({ ...editing, ...p }); setScreen({ s: profiles.length > 1 ? 'who' : 'home' }); return; }
          const np: Profile = { ...p, id: newId() };
          setProfiles((list) => [...list, np]);
          choose(np.id);
        }}
        onCancel={profiles.length ? () => setScreen({ s: profiles.length > 1 ? 'who' : 'home' }) : undefined}
        onDelete={editing && profiles.length > 1 ? () => {
          try { localStorage.removeItem('iqra.stars.' + editing.id); } catch { /* */ }
          const rest = profiles.filter((p) => p.id !== editing.id);
          setProfiles(rest);
          if (currentId === editing.id) setCurrentId(rest[0].id);
          setScreen({ s: 'who' });
        } : undefined}
      />
    );
  }

  if (screen.s === 'who')
    return <Who profiles={profiles} onChoose={choose} onAdd={() => setScreen({ s: 'edit', id: null })} onEdit={(id) => setScreen({ s: 'edit', id })} />;

  const finish = (story: Story, correct: number, total: number) => {
    const r = correct / total;
    const st = r >= 0.85 ? 3 : r >= 0.6 ? 2 : 1;
    const next = { ...stars, [story.id]: Math.max(stars[story.id] ?? 0, st) };
    setStars(next);
    save('stars.' + profile.id, next);
    setScreen({ s: 'result', story, correct, total });
  };

  return (
    <div className="app">
      {noVoice && (
        <div className="banner" onClick={() => setNoVoice(false)}>
          🔇 لَا يُوجَدُ صَوْتٌ عَرَبِيٌّ فِي هَذَا الْجِهَازِ. فعّل «تحويل النص إلى كلام» باللغة العربية من إعدادات الجهاز، أو افتح التطبيق في متصفح Chrome أو Safari.
        </div>
      )}
      {screen.s === 'home' && (
        <Home profile={profile} stars={stars} settings={settings} setSettings={setSettings} updateProfile={updateProfile}
          onOpen={(story) => setScreen({ s: 'intro', story })}
          onEdit={() => setScreen({ s: 'edit', id: profile.id })}
          onSwitch={() => setScreen({ s: 'who' })} />
      )}
      {screen.s === 'intro' && (
        <Intro story={screen.story} profile={profile} settings={settings}
          onBack={() => setScreen({ s: 'home' })} onStart={() => setScreen({ s: 'read', story: screen.story })} />
      )}
      {screen.s === 'read' && (
        <Reader story={screen.story} profile={profile} settings={settings} setSettings={setSettings}
          onBack={() => setScreen({ s: 'home' })} onDone={() => setScreen({ s: 'quiz', story: screen.story })} />
      )}
      {screen.s === 'quiz' && (
        <Quiz story={screen.story} profile={profile} settings={settings}
          onBack={() => setScreen({ s: 'read', story: screen.story })}
          onDone={(c, t) => finish(screen.story, c, t)} />
      )}
      {screen.s === 'result' && (
        <Result {...screen} profile={profile} stars={stars[screen.story.id] ?? 1}
          onHome={() => setScreen({ s: 'home' })}
          onRetry={() => setScreen({ s: 'quiz', story: screen.story })}
          onReread={() => setScreen({ s: 'read', story: screen.story })}
          next={nextStory(screen.story)}
          onNext={(s) => setScreen({ s: 'intro', story: s })} />
      )}
    </div>
  );
}

function ConfirmDelete({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [ask, setAsk] = useState(false);
  return ask ? (
    <div className="confirm">
      <p>حذف ملف {name} ونجومه؟ لا يمكن التراجع.</p>
      <div className="row">
        <button className="btn danger" onClick={onDelete}>نعم، احذف</button>
        <button className="btn" onClick={() => setAsk(false)}>إلغاء</button>
      </div>
    </div>
  ) : <button className="btn ghost" onClick={() => setAsk(true)}>🗑️ حذف هذا الملف</button>;
}

// ———————— من سيقرأ اليوم؟ ————————

function Who({ profiles, onChoose, onAdd, onEdit }: { profiles: Profile[]; onChoose: (id: string) => void; onAdd: () => void; onEdit: (id: string) => void }) {
  useEffect(() => { const t = setTimeout(() => voice.speak(P.who), 300); return () => clearTimeout(t); }, []);
  return (
    <div className="app who">
      <div className="logo">📖⭐</div>
      <h1>مَنْ سَيَقْرَأُ الْيَوْمَ؟</h1>
      <div className="kids">
        {profiles.map((p) => {
          const total = Object.values(raw<Stars>('stars.' + p.id, {})).reduce((a, b) => a + b, 0);
          return (
            <div key={p.id} className="kid" style={{ ['--c' as string]: LEVELS[p.age].color }}>
              <button className="kid-main" onClick={() => { voice.sfx.tap(); onChoose(p.id); }}>
                <span className="kid-face">{avatarOf(p)}</span>
                <b>{p.name}</b>
                <small>{n(p.age)} سَنَوَاتٍ • ⭐ {n(total)}</small>
              </button>
              <button className="kid-edit" onClick={() => onEdit(p.id)} aria-label={`تعديل ملف ${p.name}`}>✏️</button>
            </div>
          );
        })}
        <button className="kid add" onClick={onAdd}>
          <span className="kid-face">➕</span>
          <b>طِفْلٌ جَدِيدٌ</b>
        </button>
      </div>
    </div>
  );
}

function nextStory(s: Story): Story | undefined {
  const list = STORIES.filter((x) => x.age === s.age);
  return list[list.indexOf(s) + 1];
}

// ———————— الترحيب وتحديد العمر ————————

type ProfileInput = Omit<Profile, 'id' | 'wordByWord' | 'look'>;
function Welcome({ initial, first, onDone, onCancel, onDelete }: {
  initial: Profile | null; first: boolean; onDone: (p: ProfileInput) => void; onCancel?: () => void; onDelete?: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [gender, setGender] = useState<Gender | null>(initial?.gender ?? null);
  const [age, setAge] = useState<Age | null>(initial?.age ?? null);
  const ok = name.trim() && gender && age;
  useEffect(() => { if (!initial) { const t = setTimeout(() => voice.speak(P.welcome), 400); return () => clearTimeout(t); } }, [initial]);

  return (
    <div className="app welcome">
      <div className="logo">📖⭐</div>
      <h1>اقْرَأْ وَارْتَقِ</h1>
      <p className="sub">{first ? 'قِصَصٌ مُصَوَّرَةٌ نَتَعَلَّمُ بِهَا الْقِرَاءَةَ' : initial ? `تعديل ملف ${initial.name}` : 'إضافة طفل جديد'}</p>

      <label className="field">
        <span>مَا اسْمُكَ؟</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="اكتب الاسم هنا" maxLength={20} />
      </label>

      <div className="field">
        <span>أَنَا…</span>
        <div className="row">
          <button className={`chip big ${gender === 'm' ? 'on' : ''}`} onClick={() => { setGender('m'); voice.speak(P.boy); }}>👦 وَلَدٌ</button>
          <button className={`chip big ${gender === 'f' ? 'on' : ''}`} onClick={() => { setGender('f'); voice.speak(P.girl); }}>👧 بِنْتٌ</button>
        </div>
      </div>

      <div className="field">
        <span>كَمْ عُمُرُكَ؟</span>
        <div className="ages">
          {([6, 7, 8] as Age[]).map((a) => (
            <button key={a} className={`age ${age === a ? 'on' : ''}`} style={{ ['--c' as string]: LEVELS[a].color }}
              onClick={() => { setAge(a); voice.speak(P.ages[a - 6]); }}>
              <b>{n(a)}</b>
              <small>سَنَوَاتٍ</small>
            </button>
          ))}
        </div>
        {age && <p className="hint">{LEVELS[age].name}: {LEVELS[age].desc}</p>}
      </div>

      <button className="btn primary huge" disabled={!ok} onClick={() => ok && onDone({ name: name.trim(), gender: gender!, age: age! })}>
        هَيَّا نَبْدَأُ! 🚀
      </button>
      {onCancel && <button className="btn ghost" onClick={onCancel}>رجوع</button>}
      {onDelete && <ConfirmDelete name={initial!.name} onDelete={onDelete} />}
    </div>
  );
}

// ———————— المكتبة ————————

function Home({ profile, stars, settings, setSettings, updateProfile, onOpen, onEdit, onSwitch }: {
  profile: Profile; stars: Stars; settings: Settings; setSettings: (s: Settings) => void; updateProfile: (p: Profile) => void;
  onOpen: (s: Story) => void; onEdit: () => void; onSwitch: () => void;
}) {
  const [level, setLevel] = useState<Age>(profile.age);
  const [showSettings, setShowSettings] = useState(false);
  const list = STORIES.filter((s) => s.age === level);
  const total = Object.values(stars).reduce((a, b) => a + b, 0);
  const done = list.filter((s) => stars[s.id]).length;

  useEffect(() => {
    const t = setTimeout(() => voice.speak(P.home(profile.gender)), 300);
    return () => clearTimeout(t);
  }, [profile]);

  return (
    <div className="home">
      <header className="top">
        <button className="avatar" onClick={onSwitch} title="تبديل الطفل" aria-label="تبديل الطفل">{avatarOf(profile)}<i>⇄</i></button>
        <div className="hello">
          <b>مَرْحَبًا يَا {profile.name}</b>
          <small>{n(profile.age)} سَنَوَاتٍ</small>
        </div>
        <div className="total">⭐ {n(total)}</div>
        <button className="icon" onClick={() => setShowSettings(true)} aria-label="الإعدادات">⚙️</button>
      </header>

      <nav className="levels">
        {([6, 7, 8] as Age[]).map((a) => (
          <button key={a} className={level === a ? 'on' : ''} style={{ ['--c' as string]: LEVELS[a].color }} onClick={() => { setLevel(a); voice.stop(); }}>
            {n(a)} سَنَوَاتٍ{a === profile.age ? ' ★' : ''}
          </button>
        ))}
      </nav>

      <section className="level-head" style={{ ['--c' as string]: LEVELS[level].color }}>
        <h2>{LEVELS[level].name}</h2>
        <p>{LEVELS[level].desc}</p>
        <div className="ladder" aria-label="سلم القراءة">
          {list.map((s, i) => (
            <span key={s.id} className={`step ${stars[s.id] ? 'done' : ''}`} style={{ height: 14 + i * 10 }} />
          ))}
          <span className="climber" style={{ insetInlineStart: `calc(${(done / list.length) * 100}% - 14px)` }}>{profile.gender === 'f' ? '👧' : '👦'}</span>
        </div>
        <small>{g(profile.gender, 'ارْتَقَيْتَ', 'ارْتَقَيْتِ')} {n(done)} مِنْ {n(list.length)} دَرَجَاتٍ</small>
      </section>

      <div className="grid">
        {list.map((s, i) => (
          <button key={s.id} className="card" style={{ ['--c' as string]: s.color }} onClick={() => { voice.sfx.tap(); onOpen(s); }}>
            <span className="num">{n(i + 1)}</span>
            <span className="cover">{s.cover}</span>
            <b>{s.title}</b>
            {s.letter && <span className="letter-tag">حَرْفُ {s.letter.ch}</span>}
            <span className="stars">{[1, 2, 3].map((k) => <i key={k} className={(stars[s.id] ?? 0) >= k ? 'on' : ''}>★</i>)}</span>
          </button>
        ))}
      </div>

      {showSettings && <SettingsSheet settings={settings} setSettings={setSettings} profile={profile} updateProfile={updateProfile} onClose={() => setShowSettings(false)} onEdit={onEdit} />}
    </div>
  );
}

function SettingsSheet({ settings, setSettings, profile, updateProfile, onClose, onEdit }: {
  settings: Settings; setSettings: (s: Settings) => void; profile: Profile; updateProfile: (p: Profile) => void; onClose: () => void; onEdit: () => void;
}) {
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <h3>الإعدادات (لولي الأمر)</h3>
        <label className="set">
          <span>سرعة القراءة</span>
          <div className="row">
            {[[0.6, '🐢 بطيئة'], [0.85, '🙂 عادية'], [1.05, '🐇 سريعة']].map(([r, l]) => (
              <button key={r as number} className={`chip ${settings.rate === r ? 'on' : ''}`}
                onClick={() => { setSettings({ ...settings, rate: r as number }); voice.speak(P.rateTest, { rate: r as number }); }}>{l}</button>
            ))}
          </div>
        </label>
        <VoicePicker settings={settings} setSettings={setSettings} />
        <label className="set">
          <span>شكل الرسوم لـ{profile.name}</span>
          <div className="row">
            {([['blocky', '🧱 مكعّبات'], ['emoji', '🙂 رموز']] as const).map(([v, l]) => (
              <button key={v} className={`chip ${(profile.look ?? 'blocky') === v ? 'on' : ''}`} onClick={() => updateProfile({ ...profile, look: v })}>{l}</button>
            ))}
          </div>
        </label>
        <label className="set check">
          <input type="checkbox" checked={wordByWordOf(profile)} onChange={(e) => updateProfile({ ...profile, wordByWord: e.target.checked })} />
          <span>القراءة كلمةً كلمة لـ{profile.name} (أوضح للمبتدئين)</span>
        </label>
        <label className="set check">
          <input type="checkbox" checked={settings.autoRead} onChange={(e) => setSettings({ ...settings, autoRead: e.target.checked })} />
          <span>قراءة كل صفحة تلقائياً عند فتحها</span>
        </label>
        <p className="note">
          🎤 ميزة «اقرأ أنت» تستمع لقراءة الطفل وتلوّن الكلمات الصحيحة (تعمل في Chrome وSafari).
          في المتصفحات الأخرى يُسجَّل صوت الطفل ليستمع إليه.
        </p>
        <div className="row">
          <button className="btn" onClick={onEdit}>تعديل ملف {profile.name}</button>
          <button className="btn primary" onClick={onClose}>تم</button>
        </div>
      </div>
    </div>
  );
}

function VoicePicker({ settings, setSettings }: { settings: Settings; setSettings: (s: Settings) => void }) {
  const [list, setList] = useState(voice.arabicVoices);
  useEffect(() => voice.onVoicesChanged(() => setList(voice.arabicVoices())), []);
  const label = (v: SpeechSynthesisVoice) => `${v.name} (${v.lang})${v.localService ? '' : ' – يحتاج إنترنت'}`;
  return (
    <div className="set">
      <span>صوت الجهاز</span>
      {voice.hasRecordings() && <p className="note">🎧 القصص والأسئلة مسجّلة مسبقاً بصوت فصيح، ويُستعمل صوت الجهاز فقط لما ليس له تسجيل.</p>}
      {list.length === 0 ? (
        <p className="note">لا يوجد صوت عربي في هذا الجهاز. ثبّت صوتاً عربياً من إعدادات الجهاز (تحويل النص إلى كلام) ثم أعد فتح التطبيق.</p>
      ) : (
        <div className="row voice-row">
          <select value={settings.voice} onChange={(e) => setSettings({ ...settings, voice: e.target.value })}>
            <option value="">تلقائي: الصوت الأوضح في الجهاز</option>
            {list.map((v) => <option key={v.name} value={v.name}>{label(v)}</option>)}
          </select>
          <button className="chip" onClick={() => voice.speak(TEST_SENTENCE, { rate: settings.rate, tts: true })}>🔊 تجربة</button>
        </div>
      )}
      <p className="note">
        اختر الصوت الذي يقرأ جملة التجربة بالفصحى بأوضح مخارج (ق، ض، ظ، ع، ح، ذ، ث). الأصوات المكتوب في اسمها
        Natural أو Neural أو Enhanced (مثل «ماجد» في آيفون، و«Google العربية» في أندرويد وChrome) هي الأدق.
      </p>
    </div>
  );
}

// ———————— قبل القصة: حرف القصة وكلماتها ————————

function Intro({ story, profile, onBack, onStart }: { story: Story; profile: Profile; settings: Settings; onBack: () => void; onStart: () => void }) {
  useEffect(() => {
    const L = story.letter;
    const t = setTimeout(async () => {
      await voice.speak(P.storyTitle(story));
      if (L) await voice.speak(P.letterLine(story));
      else await voice.speak(P.learnWords(profile.gender));
    }, 300);
    return () => clearTimeout(t);
  }, [story, profile]);

  return (
    <div className="intro" style={{ ['--c' as string]: story.color }}>
      <Bar onBack={onBack} title={story.title} />
      <div className="intro-cover">{story.cover}</div>
      <h1 className="story-title">{story.title}</h1>

      {story.letter && (
        <section className="letter-card">
          <button className="big-letter" onClick={() => voice.speak(story.letter!.name)}>{story.letter.ch}</button>
          <div>
            <p className="label">حَرْفُ الْقِصَّةِ: {story.letter.name}</p>
            <div className="row">
              {story.letter.harakat.map((h) => (
                <button key={h} className="haraka" onClick={() => voice.speak(h, { rate: 0.7 })}>{h}</button>
              ))}
            </div>
            <p className="forms">أَشْكَالُهُ: <span>{story.letter.forms}</span></p>
          </div>
        </section>
      )}

      <h3 className="label center">كَلِمَاتُ الْقِصَّةِ 🔊</h3>
      <div className="words">
        {story.words.map(([w, e]) => (
          <button key={w} className="word-card" onClick={() => voice.speak(w, { rate: 0.75 })}>
            <span>{e}</span>
            <b>{highlightLetter(w, story.letter?.ch)}</b>
          </button>
        ))}
      </div>

      <button className="btn primary huge" onClick={onStart}>📖 {g(profile.gender, 'ابْدَأِ', 'ابْدَئِي')} الْقِصَّةَ</button>
    </div>
  );
}

/** يلوّن حرف الدرس داخل الكلمة (مع تشكيله) */
function highlightLetter(w: string, ch?: string) {
  if (!ch) return w;
  const parts: ReactNode[] = [];
  const re = new RegExp(`${ch}[\\u064B-\\u0652]*`, 'g');
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  // علامة الوصل (ZWJ) تحافظ على اتصال الحروف عند تلوين جزء من الكلمة
  const ZWJ = '\u200D';
  const joins = (left: string) => /[بتثجحخسشصضطظعغفقكلمنهيئـ]$/.test(left.replace(/[\u064B-\u0652]+$/, ''));
  while ((m = re.exec(w))) {
    const before = w.slice(last, m.index);
    const j1 = before && joins(before);
    if (before) parts.push(before + (j1 ? ZWJ : ''));
    const after = w.slice(m.index + m[0].length);
    const j2 = after && joins(m[0]);
    parts.push(<em key={k++}>{(j1 ? ZWJ : '') + m[0] + (j2 ? ZWJ : '')}</em>);
    last = m.index + m[0].length;
    if (j2) parts.push(ZWJ);
  }
  parts.push(w.slice(last));
  return parts;
}

function Bar({ onBack, title, right }: { onBack: () => void; title?: string; right?: ReactNode }) {
  return (
    <header className="bar">
      <button className="icon" onClick={onBack} aria-label="رجوع">→</button>
      <span className="bar-title">{title}</span>
      {right ?? <span style={{ width: 44 }} />}
    </header>
  );
}

// ———————— قراءة القصة ————————

type Mark = 'ok' | 'miss' | undefined;

function Reader({ story, profile, settings, setSettings, onBack, onDone }: {
  story: Story; profile: Profile; settings: Settings; setSettings: (s: Settings) => void; onBack: () => void; onDone: () => void;
}) {
  const [p, setP] = useState(0);
  const [cur, setCur] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [recording, setRecording] = useState(false);
  const [recUrl, setRecUrl] = useState('');
  const recRef = useRef<{ stop: () => void } | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const page = story.pages[p];
  const words = useMemo(() => splitWords(page.text), [page]);
  const last = p === story.pages.length - 1;

  const read = async () => {
    setPlaying(true);
    await voice.readAlong(words, setCur, { rate: settings.rate, wordByWord: wordByWordOf(profile) });
    setPlaying(false);
  };
  const stopAll = () => { voice.stop(); setPlaying(false); setCur(-1); recRef.current?.stop(); };

  useEffect(() => {
    setMarks([]); setHeard(''); setRecUrl(''); setCur(-1);
    if (settings.autoRead) { const t = setTimeout(read, 500); return () => { clearTimeout(t); voice.stop(); }; }
    return () => voice.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);

  const go = (d: number) => { stopAll(); setP((x) => Math.min(story.pages.length - 1, Math.max(0, x + d))); voice.sfx.tap(); };

  // «اقرأ أنت»: التعرّف على الكلام ومطابقة الكلمات بالترتيب
  const readMyself = async () => {
    if (listening) { recRef.current?.stop(); return; }
    stopAll();
    setMarks([]); setHeard('');
    const h = voice.listen((text, final) => {
      setHeard(text);
      const said = text.split(/\s+/).filter(Boolean);
      const m: Mark[] = [];
      let j = 0;
      for (const s of said) {
        for (let k = j; k < Math.min(words.length, j + 3); k++) {
          if (voice.sameWord(s, words[k])) { m[k] = 'ok'; j = k + 1; break; }
        }
      }
      if (final) for (let k = 0; k < words.length; k++) if (!m[k]) m[k] = 'miss';
      setMarks(m);
      if (final) {
        const ok = m.filter((x) => x === 'ok').length;
        if (said.length === 0) voice.speak(P.readNone(profile.gender));
        else if (ok === words.length) { voice.sfx.win(); voice.speak(P.readPerfect(profile.gender)); }
        else if (ok >= words.length / 2) voice.speak(P.readGood(profile.gender));
        else voice.speak(P.readWeak(profile.gender));
      }
    }, (err) => {
      if (err === 'not-allowed' || err === 'service-not-allowed' || err === 'audio-capture')
        setHeard('🎤 لا يمكن الوصول إلى الميكروفون هنا. اسمح للتطبيق باستخدامه من إعدادات المتصفح.');
      else if (err === 'network') setHeard('🎤 ميزة الاستماع تحتاج إلى اتصال بالإنترنت.');
    });
    if (!h) return recordFallback();
    recRef.current = h;
    setListening(true);
    voice.sfx.tap();
    // إيقاف تلقائي بعد مهلة تكفي لقراءة الجملة
    const t = setTimeout(() => h.stop(), 4000 + words.length * 1200);
    await h.done;
    clearTimeout(t);
    setListening(false);
    recRef.current = null;
  };

  // بديل عند عدم دعم التعرّف: تسجيل صوت الطفل ثم الاستماع إليه
  const recordFallback = async () => {
    if (recording) { mediaRef.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const url = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }));
        setRecUrl(url); setRecording(false);
        new Audio(url).play().catch(() => {});
      };
      mediaRef.current = mr;
      mr.start();
      setRecording(true);
      setTimeout(() => mr.state === 'recording' && mr.stop(), 4000 + words.length * 1200);
    } catch {
      setHeard('🎤 لا يمكن الوصول إلى الميكروفون هنا. اسمح للتطبيق باستخدامه من إعدادات المتصفح.');
    }
  };

  const busy = listening || recording;

  return (
    <div className="reader" style={{ ['--c' as string]: story.color }}>
      <Bar onBack={() => { stopAll(); onBack(); }} title={story.title}
        right={<button className="icon" title="سرعة القراءة" onClick={() => setSettings({ ...settings, rate: settings.rate < 0.7 ? 0.85 : settings.rate < 1 ? 1.05 : 0.6 })}>
          {settings.rate < 0.7 ? '🐢' : settings.rate < 1 ? '🙂' : '🐇'}</button>} />

      <div className="progress"><span style={{ width: `${((p + 1) / story.pages.length) * 100}%` }} /></div>

      <div className="page" key={p}>
        <Scene bg={page.bg} items={page.items} label={page.text} talking={playing} blocky={(profile.look ?? 'blocky') === 'blocky'} hero={heroOf(story)} />
        <p className={`text age${story.age}`}>
          {words.map((w, i) => (
            <button key={i}
              className={`w ${cur === i ? 'cur' : ''} ${marks[i] ?? ''}`}
              onClick={() => { voice.stop(); setCur(i); voice.speak(w, { rate: 0.7 }).then(() => setCur((c) => (c === i ? -1 : c))); }}>
              {highlightLetter(w, story.letter?.ch)}
            </button>
          ))}
        </p>
        {heard && <p className="heard">سَمِعْتُ: {heard}</p>}
        {recUrl && <button className="chip" onClick={() => new Audio(recUrl).play()}>▶️ {g(profile.gender, 'اسْتَمِعْ لِصَوْتِكَ', 'اسْتَمِعِي لِصَوْتِكِ')}</button>}
      </div>

      <div className="controls">
        <button className="ctl" onClick={() => go(-1)} disabled={p === 0} aria-label="السابق">→</button>
        <button className={`ctl main ${playing ? 'on' : ''}`} onClick={() => (playing ? stopAll() : read())} disabled={busy}>
          {playing ? '⏹️' : '🔊'}<small>{playing ? 'إِيقَافٌ' : 'اسْتَمِعْ'}</small>
        </button>
        <button className={`ctl main mic ${busy ? 'on' : ''}`} onClick={() => (voice.hasRecognition() ? readMyself() : recordFallback())}>
          {busy ? '⏺️' : '🎤'}<small>{busy ? 'أَسْتَمِعُ…' : g(profile.gender, 'اقْرَأْ أَنْتَ', 'اقْرَئِي أَنْتِ')}</small>
        </button>
        {last ? (
          <button className="ctl go" onClick={() => { stopAll(); onDone(); }}>✏️<small>الْأَسْئِلَةُ</small></button>
        ) : (
          <button className="ctl" onClick={() => go(1)} aria-label="التالي">←</button>
        )}
      </div>
      <p className="pager">{n(p + 1)} / {n(story.pages.length)}</p>
    </div>
  );
}

// ———————— الأسئلة ————————

function Quiz({ story, profile, onBack, onDone }: { story: Story; profile: Profile; settings: Settings; onBack: () => void; onDone: (correct: number, total: number) => void }) {
  const [i, setI] = useState(0);
  const [result, setResult] = useState<'' | 'ok' | 'bad'>('');
  const score = useRef(0);
  const marks = useRef<('ok' | 'bad')[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const q = story.questions[i];
  const total = story.questions.length;

  const prompt = (q: Question) => P.prompt(q, profile.gender);

  const sayPrompt = async () => {
    await voice.speak(prompt(q));
    if (q.t === 'listen') await voice.speak(q.o[0], { rate: 0.7 });
  };

  useEffect(() => {
    setResult('');
    const t = setTimeout(sayPrompt, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const next = () => {
    clearTimeout(timer.current);
    voice.stop();
    if (i + 1 < total) setI(i + 1);
    else onDone(score.current, total);
  };

  /** محاولة واحدة لكل سؤال: الصحيح يُفرقع البالونة، والخطأ يعرض الجواب ثم ينتقل للسؤال التالي */
  const answer = async (right: boolean, correct: string) => {
    if (result) return;
    setResult(right ? 'ok' : 'bad');
    marks.current[i] = right ? 'ok' : 'bad';
    voice.stop();
    if (right) { voice.sfx.pop(); voice.sfx.correct(); score.current++; }
    else voice.sfx.wrong();
    const t0 = Date.now();
    const text = right ? pick(P.praise(profile.gender)) : `${P.answerWas} ${correct}`;
    await Promise.race([voice.speak(text, { rate: 0.85 }), new Promise((r) => setTimeout(r, 5000))]);
    timer.current = setTimeout(next, Math.max(500, (right ? 2000 : 2400) - (Date.now() - t0)));
  };

  return (
    <div className="quiz" style={{ ['--c' as string]: story.color }}>
      <Bar onBack={() => { clearTimeout(timer.current); onBack(); }} title={`أَسْئِلَةُ: ${story.title}`} />
      <div className="dots">
        {story.questions.map((_, k) => <span key={k} className={k < i ? `done ${marks.current[k] ?? ''}` : k === i ? 'cur' : ''} />)}
      </div>

      <div className="qcard" key={i}>
        <button className="say" onClick={sayPrompt} aria-label="أعد السؤال">🔊</button>
        {q.t === 'listen' ? (
          <>
            <p className="qtext">{prompt(q)}</p>
            <button className="listen-big" onClick={() => voice.speak(q.o[0], { rate: 0.7 })}>🔊</button>
          </>
        ) : q.t === 'order' ? (
          <p className="qtext">{prompt(q)}</p>
        ) : q.t === 'tf' ? (
          <><p className="qlabel">صَحِيحٌ أَمْ خَطَأٌ؟</p><p className="qtext">{q.q}</p></>
        ) : (
          <p className="qtext">{q.q}</p>
        )}

        {(q.t === 'choice' || q.t === 'listen' || q.t === 'pic') && <Options key={i} q={q} result={result} onAnswer={answer} />}
        {q.t === 'tf' && <TrueFalse key={i} a={q.a} result={result} onAnswer={answer} />}
        {q.t === 'order' && <Order key={i} words={q.w} onAnswer={answer} gender={profile.gender} />}
      </div>

      {result && (
        <button className="btn primary huge pop" onClick={next}>
          {i + 1 < total ? 'السُّؤَالُ التَّالِي ←' : 'النَّتِيجَةُ 🏆'}
        </button>
      )}
    </div>
  );
}

type BalloonItem = { label: string; emoji?: string; ok: boolean; say?: boolean };
const BALLOON_COLORS = ['#FF5D73', '#3A86FF', '#2EC4B6', '#FFB703', '#9B5DE5', '#FB5607'];

/** بالونات الإجابة: تطفو، والبالونة الصحيحة تنفجر بقصاصات ملوّنة */
function Balloons({ items, result, onAnswer, pics }: { items: BalloonItem[]; result: '' | 'ok' | 'bad'; onAnswer: (right: boolean, correct: string) => void; pics?: boolean }) {
  const [chosen, setChosen] = useState(-1);
  const correct = items.find((x) => x.ok)!.label;
  return (
    <div className={`balloons ${pics ? 'pics' : ''} ${result ? 'done' : ''}`}>
      {items.map((it, k) => {
        const st = chosen === k ? (it.ok ? 'popped' : 'bad') : result === 'bad' && it.ok ? 'reveal' : '';
        return (
          <div key={k} className={`bwrap ${st} ${it.label.length > 16 ? 'long' : ''}`}
            style={{ ['--bc' as string]: BALLOON_COLORS[k % BALLOON_COLORS.length], animationDelay: `${-k * 0.9}s` }}>
            <button className="balloon" disabled={!!result}
              onClick={() => { if (result) return; setChosen(k); onAnswer(it.ok, correct); }}>
              {it.emoji && <span className="pic">{it.emoji}</span>}
              <span className="blabel">{it.label}</span>
            </button>
            <span className="bstring" />
            {it.say !== false && <button className="bsay" onClick={() => voice.speak(it.label, { rate: 0.75 })} aria-label="استمع">🔈</button>}
            {st === 'popped' && <Burst />}
          </div>
        );
      })}
    </div>
  );
}

/** قصاصات احتفال تتطاير من مكان البالونة */
function Burst() {
  const bits = useMemo(() => Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2 + Math.random() * 0.4;
    const d = 70 + Math.random() * 110;
    return {
      dx: Math.cos(a) * d, dy: Math.sin(a) * d - 40, r: Math.random() * 720 - 360,
      c: ['#FF5D73', '#FFD166', '#06D6A0', '#3A86FF', '#9B5DE5', '#FB5607', '#FFFFFF'][i % 7],
      w: 6 + Math.random() * 6, round: i % 4 === 0, delay: Math.random() * 0.08,
    };
  }), []);
  return (
    <div className="burst" aria-hidden>
      {bits.map((b, i) => (
        <span key={i} style={{
          ['--dx' as string]: `${b.dx}px`, ['--dy' as string]: `${b.dy}px`, ['--r' as string]: `${b.r}deg`,
          background: b.c, width: b.w, height: b.round ? b.w : b.w * 1.8, borderRadius: b.round ? '50%' : 2, animationDelay: `${b.delay}s`,
        }} />
      ))}
      <b className="flash" />
    </div>
  );
}

function Options({ q, result, onAnswer }: { q: Extract<Question, { t: 'choice' | 'listen' | 'pic' }>; result: '' | 'ok' | 'bad'; onAnswer: (r: boolean, correct: string) => void }) {
  const items = useMemo(() => shuffle(q.o.map((o, idx): BalloonItem => {
    if (q.t !== 'pic') return { label: o, ok: idx === 0, say: q.t !== 'listen' };
    const [emoji, ...rest] = o.split(' ');
    return { label: rest.join(' '), emoji, ok: idx === 0 };
  })), [q]);
  return <Balloons items={items} result={result} onAnswer={onAnswer} pics={q.t === 'pic'} />;
}

function TrueFalse({ a, result, onAnswer }: { a: boolean; result: '' | 'ok' | 'bad'; onAnswer: (r: boolean, correct: string) => void }) {
  const items = useMemo((): BalloonItem[] => [
    { label: 'صَحِيحٌ', emoji: '✅', ok: a, say: false },
    { label: 'خَطَأٌ', emoji: '❌', ok: !a, say: false },
  ], [a]);
  return <Balloons items={items} result={result} onAnswer={onAnswer} pics />;
}

function Order({ words, onAnswer, gender }: { words: string[]; onAnswer: (r: boolean, correct: string) => void; gender: Gender }) {
  const pool = useMemo(() => {
    let s = shuffle(words.map((w, i) => ({ w, i })));
    // تأكّد أن الترتيب الأوّلي ليس هو الصحيح
    while (s.length > 1 && s.every((x, k) => x.i === k)) s = shuffle(s);
    return s;
  }, [words]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [state, setState] = useState<'' | 'ok' | 'bad'>('');

  useEffect(() => {
    if (chosen.length !== words.length || state === 'ok') return;
    const right = chosen.every((k, idx) => words[pool[k].i] === words[idx]);
    // محاولة واحدة: إن أخطأ الطفل يظهر الترتيب الصحيح ثم ننتقل
    setState(right ? 'ok' : 'bad');
    onAnswer(right, words.join(' '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen]);

  return (
    <div className="order">
      {state === 'ok' && <div className="order-burst"><Burst /></div>}
      <div className={`answer-line ${state}`}>
        {chosen.length === 0 && <span className="placeholder">{g(gender, 'اضْغَطْ', 'اضْغَطِي')} عَلَى الْكَلِمَاتِ بِالتَّرْتِيبِ</span>}
        {chosen.map((k) => (
          <button key={k} className="tile" onClick={() => !state && setChosen((c) => c.filter((x) => x !== k))}>{pool[k].w}</button>
        ))}
      </div>
      {state === 'bad' && <p className="order-right">✔ {words.join(' ')}</p>}
      <div className="tiles">
        {pool.map((x, k) => (
          <button key={k} className="tile" disabled={chosen.includes(k) || !!state}
            onClick={() => { voice.speak(x.w, { rate: 0.8 }); setChosen((c) => [...c, k]); }}>{x.w}</button>
        ))}
      </div>
    </div>
  );
}

// ———————— النتيجة ————————

function Result({ story, correct, total, profile, stars, onHome, onRetry, onReread, next, onNext }: {
  story: Story; correct: number; total: number; profile: Profile; stars: number;
  onHome: () => void; onRetry: () => void; onReread: () => void; next?: Story; onNext: (s: Story) => void;
}) {
  const r = correct / total;
  const got = r >= 0.85 ? 3 : r >= 0.6 ? 2 : 1;
  useEffect(() => {
    voice.sfx.win();
    const msg = P.result(got, profile.gender);
    const t = setTimeout(() => voice.speak(msg), 700);
    return () => clearTimeout(t);
  }, [got, profile]);

  return (
    <div className="result" style={{ ['--c' as string]: story.color }}>
      <Confetti />
      <div className="trophy">{got === 3 ? '🏆' : got === 2 ? '🥈' : '💪'}</div>
      <h1>{got === 3 ? 'مُمْتَازٌ!' : got === 2 ? g(profile.gender, 'أَحْسَنْتَ!', 'أَحْسَنْتِ!') : 'مُحَاوَلَةٌ جَيِّدَةٌ!'}</h1>
      <div className="big-stars">{[1, 2, 3].map((k) => <i key={k} className={got >= k ? 'on' : ''} style={{ animationDelay: `${k * 0.25}s` }}>★</i>)}</div>
      <p className="score">الْإِجَابَاتُ الصَّحِيحَةُ مِنَ الْمُحَاوَلَةِ الْأُولَى: {n(correct)} مِنْ {n(total)}</p>
      {stars > got && <p className="hint">أَفْضَلُ نَتِيجَةٍ {g(profile.gender, 'لَكَ', 'لَكِ')}: {n(stars)} نُجُومٍ</p>}
      <div className="col">
        {next && <button className="btn primary huge" onClick={() => onNext(next)}>الْقِصَّةُ التَّالِيَةُ: {next.title} {next.cover}</button>}
        <button className="btn" onClick={onRetry}>🔁 {g(profile.gender, 'أَعِدِ', 'أَعِيدِي')} الْأَسْئِلَةَ</button>
        <button className="btn" onClick={onReread}>📖 {g(profile.gender, 'اقْرَأِ', 'اقْرَئِي')} الْقِصَّةَ مَرَّةً أُخْرَى</button>
        <button className="btn ghost" onClick={onHome}>🏠 الْمَكْتَبَةُ</button>
      </div>
    </div>
  );
}

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 40 }, (_, i) => ({
    l: Math.random() * 100, d: Math.random() * 1.5, c: ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93'][i % 5], r: Math.random() * 360,
  })), []);
  return (
    <div className="confetti" aria-hidden>
      {bits.map((b, i) => <span key={i} style={{ left: `${b.l}%`, animationDelay: `${b.d}s`, background: b.c, transform: `rotate(${b.r}deg)` }} />)}
    </div>
  );
}
