// كل العبارات التي ينطقها التطبيق في مكان واحد، ليستعملها التطبيق وسكربت توليد التسجيلات (scripts/tts.mjs) معاً.
// العبارات مشكولة بالكامل، ولا تتضمّن اسم الطفل كي يمكن تسجيلها مسبقاً.

import type { Question, Story } from './stories';

export type Gender = 'm' | 'f';
export const g = (gender: Gender, m: string, f: string) => (gender === 'f' ? f : m);

export const TEST_SENTENCE = 'قَرَأَ الطِّفْلُ الصَّغِيرُ قِصَّةً عَنْ ذِئْبٍ وَظَبْيٍ، ثُمَّ ضَحِكَ وَغَنَّى فِي حَدِيقَةٍ خَضْرَاءَ.';

export const P = {
  welcome: 'مَرْحَبًا! مَا اسْمُكَ؟ وَكَمْ عُمُرُكَ؟',
  who: 'مَنْ سَيَقْرَأُ الْيَوْمَ؟',
  boy: 'وَلَدٌ',
  girl: 'بِنْتٌ',
  ages: ['سِتُّ سَنَوَاتٍ', 'سَبْعُ سَنَوَاتٍ', 'ثَمَانِي سَنَوَاتٍ'],
  rateTest: 'هَذِهِ سُرْعَةُ الْقِرَاءَةِ',
  home: (x: Gender) => g(x, 'مَرْحَبًا! اخْتَرْ قِصَّةً.', 'مَرْحَبًا! اخْتَارِي قِصَّةً.'),
  storyTitle: (s: Story) => `قِصَّةُ: ${s.title}`,
  letterLine: (s: Story) => (s.letter ? `حَرْفُ الْقِصَّةِ: ${s.letter.name}. ${s.letter.harakat.join('، ')}` : ''),
  learnWords: (x: Gender) => g(x, 'تَعَرَّفْ عَلَى كَلِمَاتِ الْقِصَّةِ', 'تَعَرَّفِي عَلَى كَلِمَاتِ الْقِصَّةِ'),
  readNone: (x: Gender) => g(x, 'لَمْ أَسْمَعْكَ، حَاوِلْ مَرَّةً أُخْرَى', 'لَمْ أَسْمَعْكِ، حَاوِلِي مَرَّةً أُخْرَى'),
  readPerfect: (x: Gender) => g(x, 'قِرَاءَةٌ رَائِعَةٌ! أَحْسَنْتَ', 'قِرَاءَةٌ رَائِعَةٌ! أَحْسَنْتِ'),
  readGood: (x: Gender) => g(x, 'جَيِّدٌ! اسْتَمِعْ لِلْكَلِمَاتِ الْحَمْرَاءِ وَحَاوِلْ مَرَّةً أُخْرَى', 'جَيِّدٌ! اسْتَمِعِي لِلْكَلِمَاتِ الْحَمْرَاءِ وَحَاوِلِي مَرَّةً أُخْرَى'),
  readWeak: (x: Gender) => g(x, 'اسْتَمِعْ أَوَّلًا، ثُمَّ اقْرَأْ', 'اسْتَمِعِي أَوَّلًا، ثُمَّ اقْرَئِي'),
  praise: (x: Gender) => g(x, 'أَحْسَنْتَ!|مُمْتَازٌ!|رَائِعٌ يَا بَطَلُ!|إِجَابَةٌ صَحِيحَةٌ!', 'أَحْسَنْتِ!|مُمْتَازَةٌ!|رَائِعَةٌ يَا بَطَلَةُ!|إِجَابَةٌ صَحِيحَةٌ!').split('|'),
  answerWas: 'الْجَوَابُ الصَّحِيحُ:',
  retry: (x: Gender) => g(x, 'حَاوِلْ مَرَّةً أُخْرَى', 'حَاوِلِي مَرَّةً أُخْرَى'),
  prompt: (q: Question, x: Gender) =>
    q.t === 'listen' ? g(x, 'اسْتَمِعْ، وَاخْتَرِ الْكَلِمَةَ الَّتِي سَمِعْتَهَا', 'اسْتَمِعِي، وَاخْتَارِي الْكَلِمَةَ الَّتِي سَمِعْتِهَا')
    : q.t === 'order' ? g(x, 'رَتِّبِ الْكَلِمَاتِ لِتُكَوِّنَ جُمْلَةً', 'رَتِّبِي الْكَلِمَاتِ لِتُكَوِّنِي جُمْلَةً')
    : q.t === 'tf' ? `صَحِيحٌ أَمْ خَطَأٌ؟ ${q.q}`
    : q.q,
  result: (stars: number, x: Gender) =>
    stars === 3 ? g(x, 'رَائِعٌ! حَصَلْتَ عَلَى ثَلَاثِ نُجُومٍ', 'رَائِعَةٌ! حَصَلْتِ عَلَى ثَلَاثِ نُجُومٍ')
    : stars === 2 ? g(x, 'أَحْسَنْتَ! حَصَلْتَ عَلَى نَجْمَتَيْنِ', 'أَحْسَنْتِ! حَصَلْتِ عَلَى نَجْمَتَيْنِ')
    : g(x, 'حَاوَلْتَ جَيِّدًا! اقْرَأِ الْقِصَّةَ مَرَّةً أُخْرَى', 'حَاوَلْتِ جَيِّدًا! اقْرَئِي الْقِصَّةَ مَرَّةً أُخْرَى'),
};

/** كلمات الجملة كما تُعرض (مع علامات الترقيم) */
export const splitWords = (text: string) => text.split(/\s+/).filter(Boolean);

/** مفتاح التسجيل: النص بلا علامات ترقيم ولا مسافات زائدة */
export const audioKey = (t: string) => t.replace(/[.,،؛؟?!:…«»"()\u0640]/g, ' ').replace(/\s+/g, ' ').trim();

export type Clip = { text: string; marks?: boolean };

/** كل ما يحتاج إلى تسجيل: الجمل (مع توقيت الكلمات) والكلمات المفردة والعبارات */
export function allClips(stories: Story[]): Clip[] {
  const out = new Map<string, Clip>();
  const add = (text: string, marks = false) => {
    const k = audioKey(text);
    if (!k) return;
    const prev = out.get(k);
    if (!prev || (marks && !prev.marks)) out.set(k, { text, marks: marks || prev?.marks });
  };
  const both = (f: (x: Gender) => string | string[]) => (['m', 'f'] as Gender[]).forEach((x) => [f(x)].flat().forEach((t) => add(t)));

  [P.welcome, P.who, P.answerWas, P.boy, P.girl, P.rateTest, TEST_SENTENCE, ...P.ages].forEach((t) => add(t));
  [P.home, P.learnWords, P.readNone, P.readPerfect, P.readGood, P.readWeak, P.praise, P.retry].forEach(both);
  [1, 2, 3].forEach((n) => both((x) => P.result(n, x)));

  for (const s of stories) {
    add(P.storyTitle(s));
    if (s.letter) {
      add(P.letterLine(s));
      add(s.letter.name);
      s.letter.harakat.forEach((h) => add(h));
    }
    s.words.forEach(([w]) => add(w));
    for (const p of s.pages) {
      add(p.text, true);
      splitWords(p.text).forEach((w) => add(w));
    }
    for (const q of s.questions) {
      both((x) => P.prompt(q, x));
      if (q.t === 'choice' || q.t === 'listen') q.o.forEach((o) => add(o));
      if (q.t === 'pic') q.o.forEach((o) => add(o.split(' ').slice(1).join(' ')));
      if (q.t === 'order') { q.w.forEach((w) => add(w)); add(q.w.join(' ')); }
    }
  }
  return [...out.values()];
}
