// الصوت: النطق بمحرّك المتصفح (Web Speech API)، والتعرّف على قراءة الطفل إن توفّر، ومؤثرات صوتية بسيطة

let voices: SpeechSynthesisVoice[] = [];
const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

function loadVoices() {
  if (!synth) return;
  voices = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ar'));
}
loadVoices();
synth?.addEventListener?.('voiceschanged', loadVoices);

export const hasTts = () => !!synth;
export const hasArabicVoice = () => voices.length > 0;

function pickVoice(): SpeechSynthesisVoice | undefined {
  const pref = ['ar-SA', 'ar-EG', 'ar-AE', 'ar-JO', 'ar-KW'];
  for (const p of pref) {
    const v = voices.find((x) => x.lang.replace('_', '-') === p);
    if (v) return v;
  }
  return voices[0];
}

export type SpeakOpts = { rate?: number; onBoundary?: (charIndex: number) => void };

let token = 0;

export function stop() {
  token++;
  synth?.cancel();
}

/** ينطق النص ويعيد وعداً يُحلّ عند الانتهاء (أو عند الإيقاف). */
export function speak(text: string, opts: SpeakOpts = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!synth) return resolve();
    stop();
    const my = token;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ar-SA';
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = opts.rate ?? 0.85;
    u.pitch = 1.1;
    let done = false;
    const finish = () => { if (!done) { done = true; clearTimeout(guard); resolve(); } };
    // بعض المتصفحات لا تطلق onend أحياناً، فنضع حداً أقصى للانتظار
    const guard = setTimeout(finish, 1500 + text.length * 220 / (u.rate || 1));
    u.onend = finish;
    u.onerror = finish;
    if (opts.onBoundary) u.onboundary = (e) => { if (my === token && e.name !== 'sentence') opts.onBoundary!(e.charIndex); };
    synth.speak(u);
  });
}

export const isStopped = (t: number) => t !== token;
export const currentToken = () => token;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * يقرأ جملة ويحدّد الكلمة المقروءة الآن.
 * wordByWord: كلمة كلمة (أوضح للمبتدئ)، وإلا جملة كاملة مع تتبّع تقريبي للكلمات.
 */
export async function readAlong(words: string[], onWord: (i: number) => void, opts: { rate: number; wordByWord: boolean }) {
  stop();
  const my = token;
  if (opts.wordByWord) {
    for (let i = 0; i < words.length; i++) {
      if (my !== token) return;
      onWord(i);
      await speak(words[i], { rate: opts.rate * 0.9 });
      if (my !== token) return;
      await sleep(180 / opts.rate);
    }
    onWord(-1);
    return;
  }
  // جملة كاملة: نستعمل أحداث الحدود إن وصلت، وإلا نقدّر التوقيت بطول الكلمات
  const text = words.join(' ');
  const starts: number[] = [];
  let pos = 0;
  for (const w of words) { starts.push(pos); pos += w.length + 1; }
  let gotBoundary = false;
  const letters = words.map((w) => w.replace(/[\u064B-\u0652\u0670]/g, '').length + 2);
  const total = letters.reduce((a, b) => a + b, 0);
  const estMs = (total * 95) / opts.rate;
  const timers: ReturnType<typeof setTimeout>[] = [];
  let acc = 0;
  onWord(0);
  letters.forEach((l, i) => {
    const at = (acc / total) * estMs;
    acc += l;
    timers.push(setTimeout(() => { if (!gotBoundary && my === token) onWord(i); }, at + 250));
  });
  await speak(text, {
    rate: opts.rate,
    onBoundary: (ci) => {
      gotBoundary = true;
      let idx = 0;
      for (let i = 0; i < starts.length; i++) if (starts[i] <= ci) idx = i;
      onWord(idx);
    },
  });
  timers.forEach(clearTimeout);
  if (my === token) onWord(-1);
}

// ———————— التعرّف على الكلام ————————

type Rec = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
};
const RecCtor: (new () => Rec) | undefined =
  typeof window !== 'undefined'
    ? ((window as unknown as Record<string, unknown>).SpeechRecognition as new () => Rec) ??
      ((window as unknown as Record<string, unknown>).webkitSpeechRecognition as new () => Rec)
    : undefined;

export const hasRecognition = () => !!RecCtor;

/** يزيل التشكيل ويوحّد أشكال الحروف لمقارنة ما قرأه الطفل بالنص */
export function normalize(s: string) {
  return s
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A\s]/g, '')
    .trim();
}

const bare = (w: string) => normalize(w).replace(/^(و|ف)?(ال)?/, '');

/** هل الكلمة المسموعة تطابق كلمة النص (مع تسامح بسيط) */
export function sameWord(heard: string, target: string) {
  const a = normalize(heard), b = normalize(target);
  if (!a || !b) return false;
  if (a === b) return true;
  const ab = bare(heard), bb = bare(target);
  if (ab && ab === bb) return true;
  // تسامح مع اختلاف حرف واحد في الكلمات الطويلة
  if (bb.length >= 4 && Math.abs(ab.length - bb.length) <= 1) {
    let diff = 0;
    for (let i = 0, j = 0; i < ab.length || j < bb.length; i++, j++) {
      if (ab[i] !== bb[j]) {
        diff++;
        if (ab.length > bb.length) j--; else if (bb.length > ab.length) i--;
      }
      if (diff > 1) return false;
    }
    return true;
  }
  return false;
}

export function listen(onText: (text: string, final: boolean) => void, onError?: (e: string) => void): { stop: () => void; done: Promise<void> } | null {
  if (!RecCtor) return null;
  stop();
  const r = new RecCtor();
  r.lang = 'ar-SA';
  r.interimResults = true;
  r.continuous = true;
  r.maxAlternatives = 1;
  let all = '';
  const done = new Promise<void>((resolve) => {
    r.onresult = (e) => {
      let interim = '';
      let fin = '';
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) fin += ' ' + res[0].transcript; else interim += ' ' + res[0].transcript;
      }
      all = fin;
      onText((fin + ' ' + interim).trim(), false);
    };
    let failed = false;
    r.onend = () => { if (!failed) onText(all.trim(), true); resolve(); };
    r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') { failed = true; onError?.(e.error); } };
  });
  try { r.start(); } catch { return null; }
  return { stop: () => { try { r.stop(); } catch { /* */ } }, done };
}

// ———————— مؤثرات ————————

let ctx: AudioContext | undefined;
function tone(freqs: number[], dur = 0.12, type: OscillatorType = 'sine', gap = 0.09) {
  try {
    ctx ??= new AudioContext();
    const t0 = ctx.currentTime;
    freqs.forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = type;
      o.frequency.value = f;
      const s = t0 + i * gap;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.25, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(g).connect(ctx!.destination);
      o.start(s);
      o.stop(s + dur + 0.02);
    });
  } catch { /* */ }
}
export const sfx = {
  correct: () => tone([660, 880, 1175], 0.18, 'triangle'),
  wrong: () => tone([260, 200], 0.22, 'sawtooth', 0.14),
  tap: () => tone([520], 0.06, 'sine'),
  win: () => tone([523, 659, 784, 1047, 784, 1047], 0.2, 'triangle', 0.12),
};
