// الصوت: تسجيلات جاهزة بالفصحى (public/audio، يولّدها scripts/tts.mjs)، وإلا محرّك النطق في المتصفح (Web Speech API)،
// والتعرّف على قراءة الطفل إن توفّر، ومؤثرات صوتية بسيطة

import manifest from './audio.json';
import { audioKey } from './phrases';

type AudioRec = { f: string; m?: number[] };
const clips = (manifest as { clips: Record<string, AudioRec> }).clips;
const AUDIO_BASE = import.meta.env.BASE_URL + 'audio/';
const audio: HTMLAudioElement | undefined = typeof Audio !== 'undefined' ? new Audio() : undefined;
let stopClip: (() => void) | undefined;

/** هل في التطبيق تسجيلات جاهزة */
export const hasRecordings = () => Object.keys(clips).length > 0;
const recordingFor = (t: string) => clips[audioKey(t)];

// سرعة 0.85 في الإعدادات هي «عادية»، والتسجيلات مولّدة بسرعة القراءة العادية
const playRate = (rate: number) => Math.min(1.6, Math.max(0.5, rate / 0.85));

function playClip(rec: AudioRec, rate: number, onTime?: (ms: number) => void): Promise<void> {
  return new Promise((resolve) => {
    if (!audio) return resolve();
    const a = audio;
    let raf = 0;
    let done = false;
    const fin = () => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      a.onended = a.onerror = null;
      if (stopClip === fin) stopClip = undefined;
      resolve();
    };
    stopClip = fin;
    a.onended = fin;
    a.onerror = fin;
    a.src = AUDIO_BASE + rec.f;
    a.playbackRate = playRate(rate);
    a.preservesPitch = true;
    if (onTime) { const tick = () => { onTime(a.currentTime * 1000); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
    a.play().catch(fin);
  });
}

let voices: SpeechSynthesisVoice[] = [];
const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
const listeners = new Set<() => void>();

function loadVoices() {
  if (!synth) return;
  voices = synth.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith('ar'));
  listeners.forEach((f) => f());
}
loadVoices();
synth?.addEventListener?.('voiceschanged', loadVoices);

export const hasTts = () => !!synth;
export const hasArabicVoice = () => voices.length > 0;
export const onVoicesChanged = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/**
 * ترتيب الأصوات العربية حسب الجودة: الأصوات العصبية/الطبيعية أوضح في مخارج الحروف وأدقّ في قراءة التشكيل،
 * وأصوات eSpeak وأمثالها آلية ومخارجها غير دقيقة فتأتي أخيراً.
 */
function score(v: SpeechSynthesisVoice) {
  const name = v.name.toLowerCase();
  const lang = v.lang.replace('_', '-');
  let s = 0;
  if (/natural|neural|online|premium|enhanced|wavenet/.test(name)) s += 50;
  if (/google|microsoft|majed|maged|hamed|zariyah|shakir|salma|laila|tarik|hoda|naayf/.test(name)) s += 20;
  if (/espeak|robot|compact/.test(name)) s -= 60;
  // الفصحى: نقدّم السعودية والعربية العامة ثم بقية الدول
  if (lang === 'ar-SA' || lang === 'ar-001' || lang === 'ar') s += 10;
  else if (['ar-AE', 'ar-JO', 'ar-KW', 'ar-QA', 'ar-BH', 'ar-OM'].includes(lang)) s += 6;
  if (v.localService) s += 2; // يعمل بلا إنترنت
  return s;
}

/** الأصوات العربية المتاحة مرتّبة من الأوضح إلى الأضعف */
export const arabicVoices = () => [...voices].sort((a, b) => score(b) - score(a));

let preferred = '';
/** يحدّد ولي الأمر الصوت المفضّل باسمه (فارغ = الاختيار التلقائي للأوضح) */
export const setPreferredVoice = (name: string) => { preferred = name; };

function pickVoice(): SpeechSynthesisVoice | undefined {
  return (preferred && voices.find((v) => v.name === preferred)) || arabicVoices()[0];
}

/** تنظيف النص قبل النطق مع الحفاظ على طوله (لتبقى مواضع الكلمات صحيحة) */
const clean = (t: string) => t.replace(/[«»"()]/g, ' ').replace(/\u0640/g, ' ');

export type SpeakOpts = { rate?: number; onBoundary?: (charIndex: number) => void; tts?: boolean };

let token = 0;

export function stop() {
  token++;
  synth?.cancel();
  audio?.pause();
  stopClip?.();
}

/** ينطق النص ويعيد وعداً يُحلّ عند الانتهاء (أو عند الإيقاف). */
export function speak(text: string, opts: SpeakOpts = {}): Promise<void> {
  const rec = !opts.tts && recordingFor(text);
  if (rec) { stop(); return playClip(rec, opts.rate ?? 0.85); }
  return new Promise((resolve) => {
    if (!synth) return resolve();
    stop();
    const my = token;
    const u = new SpeechSynthesisUtterance(clean(text));
    const v = pickVoice();
    u.lang = v?.lang ?? 'ar-SA';
    if (v) u.voice = v;
    u.rate = opts.rate ?? 0.85;
    u.pitch = 1; // طبقة الصوت الطبيعية: تغييرها يشوّه مخارج الحروف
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
  const text = words.join(' ');
  // تسجيل جاهز بتوقيت كل كلمة: تلوين دقيق متزامن مع الصوت
  const rec = recordingFor(text);
  if (rec?.m && rec.m.length === words.length) {
    const m = rec.m;
    let last = -1;
    await playClip(rec, opts.rate, (ms) => {
      let i = 0;
      while (i + 1 < m.length && m[i + 1] <= ms + 40) i++;
      if (i !== last && my === token) { last = i; onWord(i); }
    });
    if (my === token) onWord(-1);
    return;
  }
  // جملة كاملة بمحرّك المتصفح: نستعمل أحداث الحدود إن وصلت، وإلا نقدّر التوقيت بطول الكلمات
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
/** صوت فرقعة قصير (ضجيج يخفت بسرعة) */
function burst(dur = 0.16) {
  try {
    ctx ??= new AudioContext();
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = 0.6;
    src.buffer = buf;
    src.connect(g).connect(ctx.destination);
    src.start();
  } catch { /* */ }
}

export const sfx = {
  pop: () => { burst(); tone([1320, 1760, 2093], 0.14, 'triangle', 0.07); },
  correct: () => tone([660, 880, 1175], 0.18, 'triangle'),
  wrong: () => tone([260, 200], 0.22, 'sawtooth', 0.14),
  tap: () => tone([520], 0.06, 'sine'),
  win: () => tone([523, 659, 784, 1047, 784, 1047], 0.2, 'triangle', 0.12),
};
