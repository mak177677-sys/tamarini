// يولّد تسجيلات صوتية بالفصحى لكل نصوص التطبيق عبر Google Cloud Text-to-Speech، ويحفظها في public/audio
// مع ملف src/audio.json الذي يربط كل نص بملفه (وتوقيت كل كلمة في جمل القصص لتلوينها أثناء القراءة).
//
// الاستعمال:  GOOGLE_TTS_KEY=... node iqra/scripts/tts.mjs [--voice ar-XA-Wavenet-D] [--force]
// يتخطّى النصوص المسجّلة مسبقاً بنفس الصوت، فلا يولّد إلا الجديد.

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const VOICE = opt('--voice', 'ar-XA-Wavenet-D');
const RATE = Number(opt('--rate', '0.9'));
const FORCE = args.includes('--force');
const KEY = process.env.GOOGLE_TTS_KEY || 'proxy'; // في بيئة Claude يحقن الوسيط المفتاح

const { STORIES } = await import('../src/stories.ts');
const { allClips, audioKey, splitWords } = await import('../src/phrases.ts');

const outDir = new URL('../public/audio/', import.meta.url);
const manifestUrl = new URL('../src/audio.json', import.meta.url);
await mkdir(outDir, { recursive: true });
const old = JSON.parse(await readFile(manifestUrl, 'utf8'));
const reuse = !FORCE && old.voice === VOICE ? old.clips : {};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

async function synth(clip) {
  const words = splitWords(clip.text);
  const input = clip.marks
    ? { ssml: `<speak>${words.map((w, i) => `<mark name="${i}"/>${esc(w)}`).join(' ')}</speak>` }
    : { text: clip.text };
  const body = {
    input,
    voice: { languageCode: 'ar-XA', name: VOICE },
    audioConfig: { audioEncoding: 'MP3', speakingRate: RATE, sampleRateHertz: 24000 },
    ...(clip.marks ? { enableTimePointing: ['SSML_MARK'] } : {}),
  };
  for (let attempt = 0; ; attempt++) {
    const r = await fetch('https://texttospeech.googleapis.com/v1beta1/text:synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': KEY },
      body: JSON.stringify(body),
    });
    if (r.ok) {
      const j = await r.json();
      const marks = clip.marks
        ? words.map((_, i) => Math.round(((j.timepoints ?? []).find((t) => t.markName === String(i))?.timeSeconds ?? 0) * 1000))
        : undefined;
      return { audio: Buffer.from(j.audioContent, 'base64'), marks };
    }
    const msg = await r.text();
    if ((r.status === 429 || r.status >= 500) && attempt < 5) { await new Promise((s) => setTimeout(s, 1000 * 2 ** attempt)); continue; }
    throw new Error(`TTS ${r.status}: ${msg.slice(0, 300)}`);
  }
}

const clips = allClips(STORIES);
const result = {};
let made = 0, kept = 0;
const queue = [...clips];
async function worker() {
  for (let c; (c = queue.shift()); ) {
    const key = audioKey(c.text);
    const prev = reuse[key];
    if (prev && (!c.marks || prev.m)) { result[key] = prev; kept++; continue; }
    const f = createHash('sha1').update(VOICE + '|' + RATE + '|' + c.text).digest('hex').slice(0, 12) + '.mp3';
    const { audio, marks } = await synth(c);
    await writeFile(new URL(f, outDir), audio);
    result[key] = marks ? { f, m: marks } : { f };
    made++;
    if (made % 25 === 0) console.log(`… ${made} تسجيلاً`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

// حذف الملفات التي لم تعد مستعملة
const used = new Set(Object.values(result).map((c) => c.f));
for (const f of await readdir(outDir)) if (f.endsWith('.mp3') && !used.has(f)) await unlink(new URL(f, outDir));

const sorted = Object.fromEntries(Object.keys(result).sort().map((k) => [k, result[k]]));
await writeFile(manifestUrl, JSON.stringify({ voice: VOICE, rate: RATE, clips: sorted }, null, 0).replace(/\},"/g, '},\n"') + '\n');
console.log(`tts: ${clips.length} نصاً — جديد ${made}، موجود ${kept} — الصوت ${VOICE}`);
