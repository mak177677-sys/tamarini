// تحميل قاعدة بيانات القنوات المفتوحة من مشروع iptv-org وتحويلها إلى شكل مناسب للعرض
const API = 'https://iptv-org.github.io/api/';

type RawChannel = {
  id: string; name: string; alt_names?: string[]; network?: string | null;
  country?: string; categories?: string[]; is_nsfw?: boolean;
  closed?: string | null; website?: string | null; logo?: string | null; languages?: string[];
};
type RawStream = {
  channel?: string | null; feed?: string | null; title?: string; name?: string;
  url: string; referrer?: string | null; user_agent?: string | null; quality?: string | null;
};
type RawFeed = { channel: string; id: string; is_main?: boolean; languages?: string[] };
type RawLogo = { channel: string; feed?: string | null; url: string; width?: number; tags?: string[] };
type RawCountry = { name: string; code: string; flag?: string; languages?: string[] };
type RawCategory = { id: string; name: string };
type RawLanguage = { code: string; name: string };
type RawRegion = { code: string; name: string; countries: string[] };

export type Rating = 'kids' | 'general' | 'adult';

export type Stream = {
  url: string; title: string; quality: string; needsHeaders: boolean; secure: boolean;
};

export type Channel = {
  id: string; name: string; altNames: string[]; network: string;
  country: string; categories: string[]; languages: string[]; regions: string[];
  rating: Rating; logo: string; website: string; streams: Stream[]; quality: string; search: string;
};

export type Option = { id: string; name: string; flag?: string; count: number };

export type Db = {
  channels: Channel[];
  byId: Map<string, Channel>;
  countries: Map<string, { name: string; flag: string }>;
  categories: Map<string, string>;
  languages: Map<string, string>;
  regions: Map<string, string>;
  updated: string;
};

// أسماء التصنيفات بالعربية (والمجهول يبقى باسمه الأصلي)
const CATEGORY_AR: Record<string, string> = {
  animation: 'رسوم متحركة', auto: 'سيارات', business: 'أعمال واقتصاد', classic: 'كلاسيكي',
  comedy: 'كوميديا', cooking: 'طبخ', culture: 'ثقافة', documentary: 'وثائقي',
  education: 'تعليم', entertainment: 'منوعات وترفيه', family: 'عائلي', general: 'عام',
  kids: 'أطفال', legislative: 'برلمان وتشريع', lifestyle: 'أسلوب حياة', movies: 'أفلام',
  music: 'موسيقى', news: 'أخبار', outdoor: 'مغامرات وطبيعة', public: 'قنوات عامة',
  relax: 'استرخاء', religious: 'دينية', science: 'علوم', series: 'مسلسلات',
  shop: 'تسوّق', sports: 'رياضة', travel: 'سفر وسياحة', weather: 'طقس',
  interactive: 'تفاعلي', xxx: 'للبالغين', none: 'غير مصنّف',
};

export const CATEGORY_ICON: Record<string, string> = {
  animation: '🎨', auto: '🚗', business: '💼', classic: '🎞️', comedy: '😂', cooking: '🍳',
  culture: '🏛️', documentary: '🎥', education: '🎓', entertainment: '🎭', family: '👨‍👩‍👧',
  general: '📺', kids: '🧸', legislative: '⚖️', lifestyle: '🌿', movies: '🎬', music: '🎵',
  news: '📰', outdoor: '🏕️', public: '🏢', relax: '🧘', religious: '🕌', science: '🔬',
  series: '🍿', shop: '🛍️', sports: '⚽', travel: '✈️', weather: '🌦️', interactive: '🕹️',
  xxx: '🔞', none: '❔',
};

const REGION_AR: Record<string, string> = {
  ARAB: 'العالم العربي', MENA: 'الشرق الأوسط وشمال أفريقيا', EUR: 'أوروبا', ASIA: 'آسيا',
  AFR: 'أفريقيا', AMER: 'الأمريكتان', NORAM: 'أمريكا الشمالية', LATAM: 'أمريكا اللاتينية',
  SAMER: 'أمريكا الجنوبية', CAMER: 'أمريكا الوسطى', CAR: 'الكاريبي', OCE: 'أوقيانوسيا',
  WW: 'العالم كله', INT: 'دولي', NORD: 'دول الشمال الأوروبي', BALKAN: 'البلقان',
  GCC: 'دول الخليج', MAGHREB: 'المغرب العربي', LEVANT: 'بلاد الشام', EU: 'الاتحاد الأوروبي',
  CIS: 'رابطة الدول المستقلة', SAS: 'جنوب آسيا', SEA: 'جنوب شرق آسيا', EAS: 'شرق آسيا',
  CAS: 'آسيا الوسطى', WAS: 'غرب آسيا', NAF: 'شمال أفريقيا', WAF: 'غرب أفريقيا',
  EAF: 'شرق أفريقيا', SAF: 'جنوب أفريقيا', CEU: 'أوروبا الوسطى', EEU: 'أوروبا الشرقية',
  WEU: 'أوروبا الغربية', SEU: 'جنوب أوروبا', NEU: 'شمال أوروبا', BENELUX: 'البنلوكس',
  HISPAM: 'أمريكا الإسبانية', SCA: 'إسكندنافيا', ASEAN: 'آسيان', APAC: 'آسيا والمحيط الهادئ',
  EMEA: 'أوروبا والشرق الأوسط وأفريقيا', MIDEAST: 'الشرق الأوسط',
};

const regionName = new Intl.DisplayNames(['ar'], { type: 'region' });
const langName = new Intl.DisplayNames(['ar'], { type: 'language' });

const safe = (f: () => string | undefined, fallback: string) => {
  try { return f() || fallback; } catch { return fallback; }
};

export const countryNameAr = (code: string, fallback: string) =>
  code === 'INT' ? 'دولية' : safe(() => regionName.of(code === 'UK' ? 'GB' : code), fallback);

const flagOf = (code: string) =>
  /^[A-Z]{2}$/.test(code)
    ? String.fromCodePoint(...[...(code === 'UK' ? 'GB' : code)].map((c) => 0x1f1a5 + c.charCodeAt(0)))
    : '🌐';

const QUALITY_RANK = (q: string) => parseInt(q, 10) || 0;
export const qualityLabel = (q: string) => {
  const n = QUALITY_RANK(q);
  return n >= 2160 ? '4K' : n >= 1080 ? 'FHD' : n >= 720 ? 'HD' : n > 0 ? 'SD' : '';
};

async function getJson<T>(name: string, optional = false): Promise<T[]> {
  try {
    const res = await fetch(API + name + '.json');
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    if (optional) return [];
    throw e;
  }
}

export async function loadDb(onStep?: (done: number, total: number) => void): Promise<Db> {
  const names = ['channels', 'streams', 'countries', 'categories', 'feeds', 'logos', 'languages', 'regions'];
  let done = 0;
  const tick = <T,>(p: Promise<T>) => p.then((v) => { onStep?.(++done, names.length); return v; });
  const [rawChannels, rawStreams, rawCountries, rawCategories, rawFeeds, rawLogos, rawLanguages, rawRegions] =
    await Promise.all([
      tick(getJson<RawChannel>('channels')),
      tick(getJson<RawStream>('streams')),
      tick(getJson<RawCountry>('countries')),
      tick(getJson<RawCategory>('categories', true)),
      tick(getJson<RawFeed>('feeds', true)),
      tick(getJson<RawLogo>('logos', true)),
      tick(getJson<RawLanguage>('languages', true)),
      tick(getJson<RawRegion>('regions', true)),
    ]);

  // الروابط مجمّعة حسب القناة
  const streamsBy = new Map<string, Stream[]>();
  const pageSecure = typeof location !== 'undefined' && location.protocol === 'https:';
  for (const s of rawStreams) {
    if (!s.channel || !s.url) continue;
    const list = streamsBy.get(s.channel) ?? [];
    list.push({
      url: s.url,
      title: s.title || s.name || '',
      quality: s.quality || '',
      needsHeaders: Boolean(s.referrer || s.user_agent),
      secure: s.url.startsWith('https:'),
    });
    streamsBy.set(s.channel, list);
  }
  // الأفضل أولاً: آمن، لا يحتاج ترويسات خاصة، ثم الأعلى جودة
  const score = (s: Stream) =>
    (s.secure || !pageSecure ? 0 : 10000) + (s.needsHeaders ? 5000 : 0) - QUALITY_RANK(s.quality);
  for (const list of streamsBy.values()) list.sort((a, b) => score(a) - score(b));

  const langsBy = new Map<string, Set<string>>();
  for (const f of rawFeeds) {
    const set = langsBy.get(f.channel) ?? new Set<string>();
    for (const l of f.languages ?? []) set.add(l);
    langsBy.set(f.channel, set);
  }

  const logoBy = new Map<string, { url: string; main: boolean }>();
  for (const l of rawLogos) {
    const prev = logoBy.get(l.channel);
    const main = !l.feed;
    if (!prev || (main && !prev.main)) logoBy.set(l.channel, { url: l.url, main });
  }

  const countries = new Map<string, { name: string; flag: string }>();
  for (const c of rawCountries) countries.set(c.code, { name: countryNameAr(c.code, c.name), flag: c.flag || flagOf(c.code) });

  const regionsOf = new Map<string, string[]>();
  const regions = new Map<string, string>();
  for (const r of rawRegions) {
    regions.set(r.code, REGION_AR[r.code] ?? r.name);
    for (const c of r.countries ?? []) {
      const list = regionsOf.get(c) ?? [];
      list.push(r.code);
      regionsOf.set(c, list);
    }
  }

  const categories = new Map<string, string>();
  for (const c of rawCategories) categories.set(c.id, CATEGORY_AR[c.id] ?? c.name);
  categories.set('none', CATEGORY_AR.none);

  const languages = new Map<string, string>();
  for (const l of rawLanguages) languages.set(l.code, safe(() => langName.of(l.code), l.name));

  const channels: Channel[] = [];
  for (const c of rawChannels) {
    const streams = streamsBy.get(c.id);
    if (!streams?.length || c.closed) continue;
    const cats = c.categories?.length ? c.categories : ['none'];
    const country = c.country || 'INT';
    const langs = [...(langsBy.get(c.id) ?? c.languages ?? [])];
    for (const l of langs) if (!languages.has(l)) languages.set(l, safe(() => langName.of(l), l));
    for (const k of cats) if (!categories.has(k)) categories.set(k, CATEGORY_AR[k] ?? k);
    if (!countries.has(country)) countries.set(country, { name: countryNameAr(country, country), flag: flagOf(country) });
    const adult = Boolean(c.is_nsfw) || cats.includes('xxx');
    const kids = cats.some((k) => k === 'kids' || k === 'animation');
    const best = streams.reduce((m, s) => Math.max(m, QUALITY_RANK(s.quality)), 0);
    const altNames = c.alt_names ?? [];
    channels.push({
      id: c.id,
      name: c.name,
      altNames,
      network: c.network ?? '',
      country,
      categories: cats,
      languages: langs,
      regions: regionsOf.get(country) ?? [],
      rating: adult ? 'adult' : kids ? 'kids' : 'general',
      logo: logoBy.get(c.id)?.url ?? c.logo ?? '',
      website: c.website ?? '',
      streams,
      quality: best ? `${best}p` : '',
      search: [c.name, ...altNames, c.network ?? '', c.id].join(' ').toLowerCase(),
    });
  }
  channels.sort((a, b) => a.name.localeCompare(b.name));

  return {
    channels,
    byId: new Map(channels.map((c) => [c.id, c])),
    countries, categories, languages, regions,
    updated: new Date().toISOString(),
  };
}

// يبني ملف M3U من القنوات المحددة ليُفتح في VLC أو أي مشغّل IPTV
export function toM3u(list: Channel[], db: Db): string {
  const lines = ['#EXTM3U'];
  for (const c of list) {
    const s = c.streams[0];
    const group = c.categories.map((k) => db.categories.get(k) ?? k).join(';');
    lines.push(
      `#EXTINF:-1 tvg-id="${c.id}" tvg-logo="${c.logo}" tvg-country="${c.country}" group-title="${group}",${c.name}`,
      s.url,
    );
  }
  return lines.join('\n') + '\n';
}
