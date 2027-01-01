// مجسّمات مكعّبة ثلاثية الأبعاد (فوكسل): كل جزء مكعّبات صغيرة لها وجه أمامي ووجه علوي فاتح وجانب أغمق.
// الإسقاط مائل: العمق يذهب إلى الأعلى واليسار، فيظهر من كل مكعب وجهه الأمامي والعلوي والأيسر.

type V = { x: number; y: number; z: number; c: string; p?: string };

class Model {
  v = new Map<string, V>();
  set(x: number, y: number, z: number, c: string, p?: string) {
    this.v.set(`${x},${y},${z}`, { x, y, z, c, p });
  }
  has(x: number, y: number, z: number) { return this.v.has(`${x},${y},${z}`); }
  /** مجسّم بيضاوي بلون واحد، ويمكن تمرير دالة تلوين لكل مكعب */
  ell(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: string | ((x: number, y: number, z: number) => string), p?: string) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
        for (let z = Math.floor(cz - rz); z <= cz + rz; z++) {
          const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2;
          if (d <= 1) this.set(x, y, z, typeof c === 'string' ? c : c(x, y, z), p);
        }
  }
  /** خط من المكعبات بين نقاط */
  line(pts: [number, number, number][], c: string, p?: string) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const n = Math.max(...a.map((q, j) => Math.abs(b[j] - q)), 1);
      for (let k = 0; k <= n; k++) this.set(...(a.map((q, j) => Math.round(q + ((b[j] - q) * k) / n)) as [number, number, number]), c, p);
    }
  }
}

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(f > 0 ? s + (255 - s) * f : s * (1 + f))));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
};

const DZ = 0.38; // مقدار ميل العمق
type Built = { w: number; h: number; x0: number; y0: number; parts: { p?: string; paths: [string, string][] }[] };

/** يحوّل المجسّم إلى مضلّعات SVG مرتّبة (الأبعد أولاً) ومجمّعة حسب اللون */
function build(m: Model, noise = true): Built {
  const vs = [...m.v.values()].sort((a, b) => b.z - a.z || a.y - b.y || b.x - a.x);
  const P = (x: number, y: number, z: number): [number, number] => [x - z * DZ, -y - z * DZ];
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  // ترتيب الرسم مهم (الأبعد أولاً)، فتُدمج فقط الوجوه المتتالية من اللون نفسه
  const byPart = new Map<string, [string, string][]>();
  const add = (part: string, col: string, pts: [number, number][]) => {
    for (const [x, y] of pts) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    if (!byPart.has(part)) byPart.set(part, []);
    const g = byPart.get(part)!;
    const d = 'M' + pts.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L') + 'Z';
    const last = g[g.length - 1];
    if (last && last[0] === col) last[1] += d; else g.push([col, d]);
  };
  // الجفون لا تحجب ما خلفها (تظهر لحظة الرمش فقط)
  const solid = (x: number, y: number, z: number) => { const q = m.v.get(`${x},${y},${z}`); return !!q && q.p !== 'lids'; };
  for (const { x, y, z, c, p = '' } of vs) {
    // تنويع خفيف في اللون لكل مكعب (ملمس)
    const n = (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 3;
    const base = noise ? shade(c, n === 0 ? 0.05 : n === 1 ? -0.05 : 0) : c;
    if (!solid(x, y, z - 1)) add(p, base, [P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z)]);
    if (!solid(x, y + 1, z)) add(p, shade(base, 0.22), [P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)]);
    if (!solid(x - 1, y, z)) add(p, shade(base, -0.28), [P(x, y, z), P(x, y + 1, z), P(x, y + 1, z + 1), P(x, y, z + 1)]);
  }
  // الأجزاء بالترتيب الذي ظهرت به (الأبعد أولاً)
  const order: string[] = [];
  for (const v of vs) if (!order.includes(v.p ?? '')) order.push(v.p ?? '');
  return {
    w: maxX - minX, h: maxY - minY, x0: minX, y0: minY,
    parts: order.map((p) => ({ p: p || undefined, paths: byPart.get(p)! })),
  };
}

// ===== النملة =====
function ant(): Model {
  const m = new Model();
  const B = '#5C3A2B', D = '#3A2419', L = '#4A2F22';
  m.ell(5, 7, 4, 3.6, 3.3, 3, B);                 // الرأس
  m.ell(10, 7, 4, 1.2, 1.2, 1.2, D);              // العنق
  m.ell(13, 7.5, 4, 3, 2.2, 2.2, B);              // الصدر
  m.ell(18, 7.5, 4, 1.2, 1.7, 1.2, B);            // الخصر
  // البطن بحلقات داكنة
  m.ell(25, 8, 4, 5.8, 4.4, 3.9, (x) => ([23, 26, 29].includes(x) ? '#2B1A13' : B));
  // العينان
  for (const z of [1, 7]) for (const [x, y] of [[2, 8], [3, 8], [2, 9], [3, 9]] as const) m.set(x, y, z === 1 ? 1 : 6, '#0A0A0A');
  m.set(2, 9, 1, '#FFFFFF');
  // الفكّان
  for (const z of [3, 5]) { m.set(1, 5, z, '#8A4B22'); m.set(0, 5, z, '#8A4B22'); m.set(0, 4, z, '#6B3B1F'); }
  // قرنا الاستشعار (بمفصل)
  m.line([[5, 10, 3], [6, 13, 2], [2, 14, 1], [1, 13, 1]], L);
  m.line([[6, 10, 5], [7, 13, 6], [3, 15, 7], [2, 14, 7]], L);
  // الأرجل الست: قريبة (z صغير) وبعيدة، مجموعتان تتحركان بالتناوب
  const leg = (x: number, dx: number, near: boolean, part: string) => {
    part += near ? 'n' : 'f';
    const z0 = near ? 2 : 6, z1 = near ? 0 : 8, z2 = near ? -1 : 9;
    m.line([[x, 6, z0], [x + dx, 4, z1], [x + dx * 2, 0, z2]], L, part);
  };
  leg(11, -2, true, 'A'); leg(13, 0, true, 'B'); leg(15, 2, true, 'A');
  leg(11, -2, false, 'B'); leg(13, 0, false, 'A'); leg(15, 2, false, 'B');
  return m;
}


// ===== أدوات بناء =====
function box(m: Model, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: string | ((x: number, y: number, z: number) => string), p?: string) {
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) m.set(x, y, z, typeof c === 'string' ? c : c(x, y, z), p);
}
/** يلوّن مكعبات موجودة (أو يضيفها) */
const paint = (m: Model, pts: [number, number, number][], c: string, p?: string) => pts.forEach(([x, y, z]) => m.set(x, y, z, c, p));

// ===== الشخصيات =====
const SKIN = '#E8B07D', SKIN2 = '#D49A66', WHITE = '#F7F7F7', EYE = '#2B1D14', MOUTH = '#9C4A3A', OPEN = '#6E2525';
export type Kind = 'boy' | 'girl' | 'mom' | 'dad' | 'grandpa' | 'teacher' | 'kid';
export type Expr = 'n' | 'happy' | 'sad' | 'wow' | 'yum' | 'flat' | 'sweat';
const LOOK: Record<Kind, { k: number; body: string; feet: string; dress?: boolean }> = {
  boy: { k: 1.4, body: WHITE, feet: '#8D5524' },
  girl: { k: 1.36, body: '#FF8FAB', feet: '#C9184A', dress: true },
  mom: { k: 1.58, body: '#6D5BD0', feet: '#2B2D42', dress: true },
  dad: { k: 1.64, body: WHITE, feet: '#5A3A1A' },
  grandpa: { k: 1.56, body: '#E9E1CF', feet: '#5A3A1A' },
  teacher: { k: 1.58, body: '#2A6F97', feet: '#2B2D42', dress: true },
  kid: { k: 1.32, body: '#52B788', feet: '#3D405B' },
};

// وجه بكسلي 8×8 (من الأعلى للأسفل) على الوجه الأمامي للرأس
// . جلد، w بياض العين، e بؤبؤ، b حاجب، n أنف، m فم، o فم مفتوح، t لسان، c خدّ
const FACE: Record<Expr, string[]> = {
  n:     ['........', '........', '.bb..bb.', '.we..ew.', '.we..ew.', '...nn...', '.m....m.', '..mmmm..'],
  flat:  ['........', '........', '.bb..bb.', '.we..ew.', '.we..ew.', '...nn...', '........', '..mmmm..'],
  happy: ['........', '........', '.bb..bb.', '.we..ew.', '.we..ew.', 'c..nn..c', '.oooooo.', '..otto..'],
  yum:   ['........', '........', '.bb..bb.', '.we..ew.', '.we..ew.', 'c..nn..c', '.mmmmmm.', '....tt..'],
  sad:   ['........', '........', '..b..b..', '.we..ew.', '.we..ew.', '...nn...', '..mmmm..', '.m....m.'],
  sweat: ['........', '........', '..b..b..', '.we..ew.', '.we..ew.', '...nn...', '..mmmm..', '.m....m.'],
  wow:   ['........', '.bb..bb.', '.ww..ww.', '.we..ew.', '.we..ew.', '...nn...', '...oo...', '...oo...'],
};
const FC: Record<string, string> = { w: '#FFFFFF', e: EYE, b: '#5A3A22', n: SKIN2, m: MOUTH, o: OPEN, t: '#FF6B81', c: '#F4A08C' };

function person(kind: Kind, expr: Expr = 'n', cheer = false): Model {
  const m = new Model(), L = LOOK[kind];
  const thobe = kind === 'boy' || kind === 'dad' || kind === 'grandpa';
  const body2 = shade(L.body, -0.12);
  // الساقان (4×7×4) والحذاء
  const legs = (c: string) => {
    box(m, 2, 5, 2, 6, 2, 5, c, 'legL'); box(m, 6, 9, 2, 6, 2, 5, c, 'legR');
    box(m, 2, 5, 0, 1, 2, 5, L.feet, 'legL'); box(m, 6, 9, 0, 1, 2, 5, L.feet, 'legR');
  };
  if (L.dress) {
    legs(SKIN);
    box(m, 1, 10, 4, 7, 1, 6, (x, y) => (y === 4 ? body2 : L.body));      // طرف الفستان
    box(m, 2, 9, 8, 15, 2, 5, L.body);
  } else if (thobe) {
    legs(L.body);
    box(m, 2, 9, 7, 15, 2, 5, L.body);
    box(m, 2, 9, 2, 2, 2, 5, body2);                                          // طرف الثوب
    box(m, 5, 6, 10, 14, 1, 1, '#DCDCDC');                                    // فتحة الثوب
    m.set(5, 13, 1, '#BDBDBD'); m.set(5, 11, 1, '#BDBDBD');                   // أزرار
  } else {
    legs('#3D405B');
    box(m, 2, 9, 7, 15, 2, 5, (x, y) => (y === 7 ? '#2B2D42' : L.body));
  }
  if (kind === 'girl') box(m, 2, 9, 9, 9, 2, 5, '#FFFFFF');
  if (kind === 'teacher') paint(m, [[4, 15, 1], [5, 14, 1], [6, 14, 1], [7, 15, 1]], '#F1FAEE');
  // الذراعان (3×9×4) والكفّان
  const arm = (x0: number, p: string, up: boolean) => {
    if (up) { box(m, x0, x0 + 2, 15, 21, 2, 5, L.body, p); box(m, x0, x0 + 2, 22, 23, 2, 5, SKIN, p); }
    else { box(m, x0, x0 + 2, 9, 15, 2, 5, L.body, p); box(m, x0, x0 + 2, 7, 8, 2, 5, SKIN, p); }
  };
  arm(-1, cheer ? 'cheerL' : 'armL', cheer); arm(10, cheer ? 'cheerR' : 'armR', cheer);
  if (kind === 'teacher' && !cheer) box(m, -3, -2, 8, 13, 1, 6, (x, y) => (y === 13 ? '#1D4ED8' : x === -3 ? '#3F8EFC' : '#FFFFFF'), 'armL');
  // الرأس 8×8×8
  box(m, 2, 9, 16, 23, 1, 8, SKIN);
  // غطاء الرأس / الشعر
  const shell = (c: (x: number, y: number, z: number) => string, low: number, top = 24) => {
    box(m, 1, 10, top, top, 0, 9, c);
    box(m, 1, 1, low, top - 1, 0, 9, c); box(m, 10, 10, low, top - 1, 0, 9, c); box(m, 1, 10, low, top - 1, 9, 9, c);
  };
  let face = FACE[expr].map((r) => r.split(''));
  if (thobe) {
    const red = kind === 'boy';
    shell((x, y, z) => (red && (x + y + z) % 2 === 0 ? '#E63946' : '#FFFFFF'), 13);
    box(m, 1, 10, 23, 23, 0, 0, (x) => (red && x % 2 ? '#E63946' : '#FFFFFF'));          // حافة الغترة فوق الجبين
    // العقال
    box(m, 1, 10, 25, 25, 1, 8, (x, y, z) => (x > 1 && x < 10 && z > 1 && z < 8 ? (red && (x + z) % 2 === 0 ? '#E63946' : '#FFFFFF') : '#1E1E1E'));
    face[0] = face[0].map(() => 'G');
  } else if (kind === 'mom' || kind === 'teacher') {
    const c = kind === 'mom' ? '#B388EB' : '#52B69A', c2 = shade(c, -0.12);
    shell((x, y) => (y % 3 === 0 ? c2 : c), 12);
    box(m, 1, 10, 23, 23, 0, 0, c); box(m, 1, 1, 13, 22, 0, 0, c); box(m, 10, 10, 13, 22, 0, 0, c);
    box(m, 2, 9, 14, 15, 0, 1, c);                                              // لفّة تحت الذقن
  } else if (kind === 'girl') {
    const h = '#3B2A20', h2 = '#4E382B';
    shell((x, y) => (y % 2 ? h : h2), 10);
    box(m, 1, 10, 23, 23, 0, 0, h); m.set(2, 22, 0, h); m.set(9, 22, 0, h); m.set(3, 22, 0, h);
    box(m, 7, 10, 25, 26, 3, 5, '#FF5DA2'); box(m, 8, 9, 25, 26, 2, 2, '#C9184A');     // فيونكة
  } else if (kind === 'kid') {
    box(m, 1, 10, 23, 24, 0, 9, '#3A86FF'); box(m, 2, 9, 23, 23, -3, -1, '#1D4ED8');
    box(m, 1, 1, 18, 22, 1, 8, '#3B2A20'); box(m, 10, 10, 18, 22, 1, 8, '#3B2A20'); box(m, 1, 10, 18, 22, 9, 9, '#3B2A20');
  }
  // لحية الأب والجد ونظارة الجد وعصاه
  if (kind === 'dad') {
    face = face.map((r, y) => r.map((ch, x) => (y === 7 ? (ch === 'm' || ch === 'o' || ch === 't' ? ch : 'B') : y >= 5 && (x === 0 || x === 7) ? 'B' : y === 5 && (x === 2 || x === 5) ? 'B' : ch)));
  }
  if (kind === 'grandpa') {
    face = face.map((r, y) => r.map((ch, x) => (y >= 5 && (x <= 1 || x >= 6) ? 'W' : y === 7 && !'mot'.includes(ch) ? 'W' : y === 5 && (x === 2 || x === 5) ? 'W' : ch)));
    box(m, 2, 9, 13, 15, 0, 1, '#F2F2F2'); box(m, 3, 8, 12, 12, 0, 1, '#F2F2F2');
    // نظارة أمام الوجه
    paint(m, [[2, 21, 0], [3, 21, 0], [4, 21, 0], [5, 21, 0], [6, 21, 0], [7, 21, 0], [8, 21, 0], [9, 21, 0], [2, 20, 0], [2, 19, 0], [5, 20, 0], [6, 20, 0], [9, 20, 0], [9, 19, 0], [2, 18, 0], [3, 18, 0], [4, 18, 0], [7, 18, 0], [8, 18, 0], [9, 18, 0]], '#3A3A3A');
    if (!cheer) { box(m, 14, 14, 0, 12, 3, 3, '#8B5A2B', 'armR'); box(m, 12, 14, 12, 12, 3, 3, '#8B5A2B', 'armR'); }
  }
  const XC: Record<string, string> = { ...FC, B: '#3B2A20', W: '#F2F2F2', G: '#FFFFFF' };
  face.forEach((row, r) => row.forEach((ch, c) => {
    if (ch === '.' ) return;
    if (kind === 'girl' && r === 2 && ch === 'b') return;
    const y = 23 - r, x = 2 + c;
    m.set(x, y, 1, XC[ch] ?? SKIN, 'mo'.includes(ch) || ch === 't' || (ch === 'm' && r >= 6) ? 'mouth' : undefined);
  }));
  if (kind === 'girl') { m.set(3, 21, 1, '#3B2A20'); m.set(8, 21, 1, '#3B2A20'); }
  if (expr === 'sweat') { m.set(10, 21, 0, '#4CC9F0'); m.set(10, 20, 0, '#4CC9F0'); m.set(10, 19, 0, '#8FE0F7'); }
  // جفنان يظهران لحظة الرمش
  if (expr !== 'happy' && expr !== 'yum') for (const x of [3, 4, 7, 8]) for (const y of [19, 20]) m.set(x, y, 0, SKIN2, 'lids');
  return m;
}

// ===== الحيوانات =====
function duck(): Model {
  const m = new Model(), Y = '#FFD23F', O = '#FF8C1A';
  m.ell(16, 6, 4, 10, 5.2, 4.8, Y);
  m.ell(9.5, 10, 4, 2.6, 3.2, 2.6, Y);
  m.ell(7.5, 13, 4, 4.4, 4.2, 3.8, Y);
  m.ell(25.5, 9.5, 4, 2.6, 2.6, 2, Y);
  box(m, 0, 3, 12, 12, 3, 5, O); box(m, 1, 3, 11, 11, 3, 5, '#E36414');
  paint(m, [[5, 14, 0], [5, 15, 0], [6, 15, 0]], EYE); m.set(6, 14, 0, '#FFFFFF');
  m.ell(17, 7, 0.6, 6, 3, 1.1, '#F4C430', 'wing');
  box(m, 13, 13, 0, 1, 3, 3, O, 'dLegL'); box(m, 12, 14, 0, 0, 2, 3, O, 'dLegL');
  box(m, 19, 19, 0, 1, 5, 5, O, 'dLegRf'); box(m, 18, 20, 0, 0, 4, 5, O, 'dLegRf');
  return m;
}
function chick(): Model {
  const m = new Model(), Y = '#FFD23F';
  m.ell(7, 7, 4, 5.5, 5.5, 4.8, Y);
  box(m, 0, 1, 7, 7, 3, 4, '#FF8C1A');
  paint(m, [[3, 9, 0], [3, 10, 0]], EYE); m.set(4, 10, 0, '#FFFFFF');
  m.ell(8, 6, 0.5, 3, 2, 1, '#F4C430', 'wing');
  paint(m, [[6, 12, 4], [7, 13, 4], [5, 13, 4]], Y);
  box(m, 5, 5, 0, 1, 3, 3, '#FF8C1A', 'legL'); box(m, 9, 9, 0, 1, 5, 5, '#FF8C1A', 'legRf');
  return m;
}
function bird(): Model {
  const m = new Model(), B = '#3F8EFC';
  m.ell(13, 7, 4, 7, 4.5, 3.4, (x, y) => (y < 6 && x < 17 ? '#DCEBFF' : B));
  m.ell(6.5, 10, 4, 3.8, 3.5, 3.1, B);
  box(m, 19, 24, 8, 9, 3, 4, '#2563EB'); box(m, 22, 24, 10, 10, 3, 4, '#2563EB');
  box(m, 1, 2, 10, 10, 3, 4, '#FFB703'); m.set(2, 9, 4, '#E09F00');
  paint(m, [[4, 11, 1], [4, 12, 1]], EYE); m.set(5, 12, 1, '#FFFFFF');
  m.ell(14, 8, 0.6, 5, 2.6, 1, '#1D4ED8', 'wing');
  box(m, 11, 11, 0, 2, 3, 3, '#FFB703', 'legL'); box(m, 15, 15, 0, 2, 4, 4, '#FFB703', 'legRf');
  return m;
}
function bee(): Model {
  const m = new Model();
  m.ell(14, 8, 4, 7.5, 4.6, 4, (x) => ([11, 12, 15, 16, 19, 20].includes(x) ? '#2B2B2B' : '#FFC93C'));
  m.ell(5, 8, 4, 3.6, 3.5, 3.5, '#2B2B2B');
  box(m, 21, 22, 8, 8, 4, 4, '#2B2B2B');
  paint(m, [[3, 9, 1], [3, 10, 1], [4, 10, 1]], '#000000'); m.set(4, 9, 1, '#FFFFFF');
  m.line([[5, 11, 3], [4, 14, 2], [2, 15, 2]], '#2B2B2B'); m.line([[6, 11, 5], [6, 14, 6], [4, 15, 6]], '#2B2B2B');
  m.ell(12, 13, 2.5, 3.5, 1, 2.8, '#DDF4FF', 'wing'); m.ell(16, 13, 5.5, 3, 1, 2.6, '#CDEBFA', 'wing');
  m.line([[10, 4, 3], [9, 0, 2]], '#2B2B2B', 'legL'); m.line([[15, 4, 3], [16, 0, 2]], '#2B2B2B', 'legL'); m.line([[12, 4, 5], [12, 0, 6]], '#2B2B2B', 'legRf');
  return m;
}
function hopper(): Model {
  const m = new Model(), Gr = '#6BBF3A', D = '#3E7D22';
  m.ell(17, 6, 4, 11, 2.8, 2.6, Gr);
  m.ell(19, 8.5, 4, 9, 1.4, 2.2, '#4E9A2E');
  m.ell(5, 7, 4, 3.6, 3.6, 3, Gr);
  paint(m, [[3, 8, 1], [3, 9, 1], [4, 9, 1]], '#111111'); m.set(4, 8, 1, '#FFFFFF');
  m.set(1, 5, 4, '#A4161A'); m.set(1, 5, 3, '#A4161A');
  m.line([[5, 10, 3], [9, 14, 3], [17, 15, 3], [24, 14, 3]], D); m.line([[6, 10, 5], [11, 14, 6], [19, 16, 6]], D);
  // الرجل الخلفية القوية
  m.line([[19, 6, 0], [25, 11, 0]], Gr, 'legL'); m.line([[20, 6, 0], [26, 11, 0]], Gr, 'legL'); m.line([[19, 7, 0], [25, 12, 0]], '#9BE06A', 'legL');
  m.line([[26, 11, 0], [29, 0, 0]], D, 'legL');
  m.line([[10, 4, 2], [8, 0, 1]], D, 'legR'); m.line([[14, 4, 2], [14, 0, 1]], D, 'legR'); m.line([[12, 4, 6], [11, 0, 7]], D, 'legRf');
  return m;
}
function cat(): Model {
  const m = new Model(), O = '#FF9F43', D = '#D9731F', Wt = '#FFF5E6';
  m.ell(17, 9, 4, 9, 4.2, 3.4, (x) => (x % 3 === 0 ? D : O));
  m.ell(6, 12, 4, 4.4, 4, 3.8, O);
  box(m, 2, 3, 9, 10, 2, 5, Wt);
  paint(m, [[4, 16, 1], [5, 16, 1], [4, 17, 1], [4, 16, 2], [4, 16, 6], [5, 16, 6], [4, 17, 6], [4, 16, 5]], O);
  paint(m, [[2, 13, 2], [2, 12, 2], [2, 13, 5], [2, 12, 5]], '#7CFC00'); paint(m, [[1, 12, 2], [1, 12, 5]], '#111111');
  paint(m, [[1, 11, 3], [1, 11, 4]], '#FF8FAB');
  for (const [x, z, p] of [[10, 1, 'legL'], [22, 1, 'legR'], [12, 6, 'legRf'], [24, 6, 'legLf']] as const) { box(m, x, x + 1, 1, 5, z, z + 1, O, p); box(m, x, x + 1, 0, 0, z, z + 1, Wt, p); }
  m.line([[26, 9, 4], [28, 12, 4], [28, 16, 4], [27, 18, 4]], D, 'tail'); m.line([[26, 10, 4], [29, 12, 4], [29, 16, 4]], O, 'tail');
  return m;
}
function rabbit(): Model {
  const m = new Model(), Wt = '#F8F8F8', P = '#FFB3C6';
  m.ell(15, 7, 4, 7.5, 5.6, 4.4, Wt);
  m.ell(6, 10, 4, 4.2, 3.8, 3.4, Wt);
  m.ell(23, 9, 4, 2, 2, 2, '#FFFFFF');
  for (const z of [2, 6]) { box(m, 6, 7, 13, 20, z, z, (x, y) => (x === 6 && y > 14 && y < 20 ? P : Wt)); box(m, 6, 7, 13, 19, z + 1 - (z === 2 ? 0 : 2), z + 1 - (z === 2 ? 0 : 2), Wt); }
  paint(m, [[3, 11, 1], [4, 11, 1]], '#2B2B2B'); m.set(3, 12, 1, '#FFFFFF');
  m.set(2, 9, 4, P); m.set(2, 9, 3, P);
  box(m, 9, 12, 0, 1, 1, 2, Wt, 'legL'); box(m, 17, 21, 0, 1, 1, 2, Wt, 'legR');
  return m;
}
function turtle(): Model {
  const m = new Model(), S = '#4E8C2B', P = '#6BAA3E', K = '#9BC97B';
  m.ell(16, 3, 5, 9, 7, 5.5, (x, y, z) => ((x + 2 * z) % 6 === 0 || y % 4 === 0 ? '#2F5E18' : (x + z) % 4 < 2 ? P : S));
  for (let x = 0; x < 40; x++) for (let z = -5; z < 15; z++) for (let y = -5; y < 3; y++) m.v.delete(`${x},${y},${z}`);
  box(m, 7, 25, 3, 3, 0, 10, (x, y, z) => (m.has(x, y + 1, z) || ((x - 16) / 10) ** 2 + ((z - 5) / 6) ** 2 <= 1 ? '#C9A86A' : ''));
  for (const [k, v] of [...m.v]) if (!v.c) m.v.delete(k);
  m.ell(3.5, 4, 5, 3.2, 2.4, 2.2, K); box(m, 6, 7, 3, 4, 4, 6, K);
  paint(m, [[2, 5, 3], [2, 4, 3]], '#111111'); m.set(1, 5, 3, '#FFFFFF');
  for (const [x, z, p] of [[9, 1, 'legL'], [21, 1, 'legR'], [10, 8, 'legRf'], [22, 8, 'legLf']] as const) box(m, x, x + 2, 0, 2, z, z + 1, K, p);
  box(m, 26, 27, 2, 2, 5, 5, K);
  return m;
}
function fish(): Model {
  const m = new Model(), O = '#FF8C1A';
  m.ell(10, 6, 3, 8, 5, 2.4, (x, y) => ((x + y) % 3 === 0 && x > 6 ? '#FFB566' : O));
  for (let y = 1; y <= 11; y++) { const w = 4 - Math.floor(Math.abs(6 - y) / 2); box(m, 18, 18 + w, y, y, 3, 3, '#FF6B35'); }
  box(m, 8, 12, 11, 12, 3, 3, '#FF6B35');
  paint(m, [[4, 7, 1], [3, 7, 1]], '#111111'); m.set(4, 8, 1, '#FFFFFF');
  box(m, 7, 7, 3, 9, 1, 1, '#D95F02');
  return m;
}
function hen(rooster: boolean): Model {
  const m = new Model(), Wt = '#FFFFFF', R = '#E63946';
  m.ell(14, 8, 5, 8, 6, 4.6, Wt);
  m.ell(6, 14, 5, 3.6, 3.6, 3.1, Wt);
  box(m, 5, 8, 10, 12, 3, 7, Wt);
  box(m, 5, 7, 18, 18, 4, 6, R); m.set(6, 19, 5, R); if (rooster) { m.set(4, 18, 5, R); m.set(8, 19, 5, R); m.set(5, 19, 5, R); }
  box(m, 2, 2, 11, 12, 4, 6, R);
  box(m, 0, 2, 14, 14, 4, 6, '#FFB703'); box(m, 1, 2, 13, 13, 4, 6, '#E09F00');
  paint(m, [[4, 15, 2], [4, 14, 2]], '#111111'); m.set(5, 15, 2, '#FFFFFF');
  if (rooster) { m.ell(22, 12, 5, 2.6, 6, 2.4, (x, y) => (y > 13 ? '#2D7D3A' : '#A4161A')); m.ell(24, 13, 5, 2, 5, 2, '#52B788'); }
  else m.ell(21, 11, 5, 2.4, 3.4, 2.6, Wt);
  m.ell(15, 9, 0.6, 5, 3, 1, '#E3E3E8', 'wing');
  box(m, 11, 11, 0, 2, 4, 4, '#FFB703', 'legL'); box(m, 10, 12, 0, 0, 3, 4, '#FFB703', 'legL');
  box(m, 16, 16, 0, 2, 6, 6, '#FFB703', 'legRf'); box(m, 15, 17, 0, 0, 5, 6, '#FFB703', 'legRf');
  return m;
}
function cow(): Model {
  const m = new Model(), Wt = '#FAFAFA', K = '#222222';
  const spot = (x: number, y: number, z: number) => ((Math.sin(x * 0.9) + Math.cos(z * 1.3 + y * 0.7)) > 0.9 ? K : Wt);
  box(m, 8, 25, 6, 13, 1, 8, spot);
  box(m, 1, 8, 9, 15, 2, 7, Wt); box(m, -1, 2, 8, 10, 2, 7, '#FFB3C6');
  paint(m, [[-1, 9, 3], [-1, 9, 6]], '#B5838D');
  paint(m, [[2, 13, 1], [2, 12, 1], [2, 13, 8], [2, 12, 8]], '#111111');
  box(m, 3, 4, 16, 17, 2, 2, '#E9E1CF'); box(m, 3, 4, 16, 17, 7, 7, '#E9E1CF');
  box(m, 5, 7, 14, 14, 0, 0, K); box(m, 5, 7, 14, 14, 9, 9, K);
  for (const [x, z, p] of [[9, 1, 'legL'], [22, 1, 'legR'], [9, 7, 'legRf'], [22, 7, 'legLf']] as const) { box(m, x, x + 2, 1, 5, z, z + 1, Wt, p); box(m, x, x + 2, 0, 0, z, z + 1, '#5A3A1A', p); }
  m.line([[26, 12, 4], [27, 6, 4]], Wt); box(m, 27, 27, 4, 5, 4, 4, K);
  box(m, 14, 17, 5, 5, 3, 6, '#FFB3C6');
  return m;
}
function elephant(): Model {
  const m = new Model(), G = '#9E9E9E';
  m.ell(18, 12, 6, 9, 6.5, 5.5, G);
  m.ell(7, 14, 6, 5, 5, 4.5, G);
  m.ell(10, 14, 0.5, 3.6, 4.8, 1.2, '#B9A6A6', 'wing');
  m.line([[3, 12, 5], [1, 8, 5], [1, 4, 5], [2, 2, 5]], G); m.line([[3, 12, 6], [1, 8, 6], [1, 4, 6], [2, 2, 6]], G); m.line([[4, 12, 6], [2, 8, 6], [2, 4, 6]], G);
  m.line([[3, 10, 3], [1, 8, 3]], '#FFFFF0'); m.line([[3, 10, 8], [1, 8, 8]], '#FFFFF0');
  paint(m, [[4, 16, 2], [4, 15, 2]], '#111111'); m.set(5, 16, 2, '#FFFFFF');
  for (const [x, z, p] of [[11, 2, 'legL'], [22, 2, 'legR'], [12, 8, 'legRf'], [23, 8, 'legLf']] as const) { box(m, x, x + 2, 1, 7, z, z + 1, G, p); box(m, x, x + 2, 0, 0, z, z + 1, '#D6D6D6', p); }
  m.line([[27, 13, 6], [29, 8, 6]], G);
  return m;
}
function camel(): Model {
  const m = new Model(), T = '#C68B4E', D = '#9C6A35';
  m.ell(17, 13, 5, 8, 4, 3.8, T);
  m.ell(17, 17, 5, 4.2, 3.4, 3, D);
  m.line([[10, 14, 5], [8, 17, 5], [7, 20, 5]], T); m.line([[10, 15, 4], [8, 18, 4], [7, 21, 4]], T); m.line([[11, 14, 6], [9, 17, 6], [8, 20, 6]], T);
  m.ell(4.5, 21.5, 5, 3.2, 2, 2.3, T);
  paint(m, [[3, 22, 3]], '#111111'); m.set(4, 22, 3, '#FFFFFF'); m.set(1, 21, 5, '#5A3A1A');
  box(m, 6, 6, 23, 23, 4, 4, D); box(m, 6, 6, 23, 23, 6, 6, D);
  for (const [x, z, p] of [[11, 3, 'legL'], [22, 3, 'legR'], [12, 6, 'legRf'], [23, 6, 'legLf']] as const) { box(m, x, x + 1, 1, 10, z, z, T, p); box(m, x, x + 1, 0, 0, z, z, '#6E4420', p); }
  m.line([[25, 13, 5], [26, 9, 5]], D);
  return m;
}

// ===== أشياء مكعّبة =====
const pickC = (cs: string[], x: number, y: number, z: number) => cs[(((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % cs.length];
function tree(): Model {
  const m = new Model(), LEAF = ['#3E9B3A', '#2F7D2C', '#57B84D', '#3E9B3A', '#1F5E1D'];
  box(m, 7, 9, 0, 10, 4, 6, (x, y, z) => pickC(['#6E4A2A', '#5A3A1E', '#84603A'], x, y, z));
  box(m, 1, 15, 9, 15, 0, 10, (x, y, z) => pickC(LEAF, x, y, z));
  box(m, 4, 12, 16, 18, 2, 8, (x, y, z) => pickC(LEAF, x, y, z));
  // فتحات صغيرة في الزوايا
  for (const [x, z] of [[1, 0], [15, 0], [1, 10], [15, 10]]) for (let y = 9; y <= 15; y += 6) m.v.delete(`${x},${y},${z}`);
  return m;
}
function palm(): Model {
  const m = new Model(), F = ['#4CAF50', '#388E3C', '#7CCB5B'];
  for (let y = 0; y < 20; y++) { const x = 8 + Math.round(Math.sin(y / 7) * 2); box(m, x, x + 1, y, y, 3, 4, y % 3 === 0 ? '#8B5A2B' : '#A9743F'); }
  const tx = 8 + Math.round(Math.sin(19 / 7) * 2), ty = 20;
  box(m, tx - 1, tx + 2, ty, ty + 1, 2, 5, (x, y, z) => pickC(F, x, y, z));
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]] as const)
    for (let k = 1; k <= 7; k++) {
      const x = tx + dx * k, z = 3 + dz * Math.ceil(k / 2), y = ty + 1 - Math.floor((k * k) / 12);
      m.set(x, y, z, pickC(F, x, y, z)); m.set(x, y, z + 1, pickC(F, x, y, z + 1));
    }
  for (const x of [tx, tx + 1]) m.set(x, ty - 1, 1, '#6E4420');
  return m;
}
function cloudM(): Model {
  const m = new Model(), W = ['#FFFFFF', '#F4F8FC'];
  box(m, 0, 17, 0, 2, 0, 5, (x, y, z) => pickC(W, x, y, z));
  box(m, 3, 11, 3, 4, 1, 4, (x, y, z) => pickC(W, x, y, z));
  return m;
}
function apple(): Model {
  const m = new Model();
  m.ell(4.5, 4.5, 4.5, 4.6, 4.4, 4.6, (x, y, z) => (x <= 2 && y >= 5 && z <= 2 ? '#FF7A7A' : pickC(['#E63946', '#D62F3C', '#E84855'], x, y, z)));
  box(m, 4, 4, 9, 10, 4, 4, '#6B4423'); box(m, 5, 6, 10, 10, 4, 4, '#2BB673'); m.set(6, 11, 4, '#2BB673');
  return m;
}
function house(): Model {
  const m = new Model();
  box(m, 0, 15, 0, 9, 0, 9, (x, y, z) => (y === 0 ? '#7A7A7A' : pickC(['#F2CC8F', '#E9BF7C', '#F6D7A3'], x, y, z)));
  for (let k = 0; k < 6; k++) box(m, -1 + k, 16 - k, 10 + k, 10 + k, -1, 10, (x, y, z) => pickC(['#C1121F', '#A50E19', '#D2232F'], x, y, z));
  box(m, 6, 9, 1, 6, -1, -1, '#8B5A2B'); m.set(8, 3, -2, '#FFD166');
  for (const x0 of [1, 11]) { box(m, x0, x0 + 3, 5, 7, -1, -1, '#9ED8FF'); m.set(x0, 7, -1, '#FFFFFF'); }
  return m;
}
function car(): Model {
  const m = new Model(), R = ['#E63946', '#D62F3C'];
  box(m, 0, 19, 2, 6, 0, 8, (x, y, z) => (y === 2 ? '#8F1D27' : pickC(R, x, y, z)));
  box(m, 5, 14, 7, 10, 1, 7, (x, y, z) => ((z === 1 || x === 5) && y >= 8 && x !== 14 && x !== 9 ? '#9ED8FF' : pickC(R, x, y, z)));
  for (const x0 of [2, 14]) for (const z of [-1, 9]) box(m, x0, x0 + 3, 0, 3, z, z, (x, y) => (x === x0 + 1 || x === x0 + 2) && (y === 1 || y === 2) ? '#9E9E9E' : '#1E1E1E');
  m.set(0, 5, 1, '#FFE066'); m.set(0, 5, 7, '#FFE066'); m.set(19, 5, 1, '#FF5D5D'); m.set(19, 5, 7, '#FF5D5D');
  return m;
}

function earth(): Model {
  const m = new Model();
  m.ell(6, 6, 6, 6.2, 6.2, 6.2, (x, y, z) => (Math.sin(x * 0.9 + z * 0.5) + Math.cos(y * 0.8 - z * 0.6) > 0.7 ? pickC(['#52B788', '#40916C'], x, y, z) : y > 10 ? '#FFFFFF' : pickC(['#3A86FF', '#2F6FD6'], x, y, z)));
  return m;
}

// ===== الجدول =====
type Def = { k: number; make: () => Model; noise?: boolean };
const ANIMALS: Record<string, Def> = {
  '🐜': { k: 1.05, make: ant, noise: true },
  '🦆': { k: 1, make: duck }, '🐤': { k: 0.62, make: chick }, '🐦': { k: 0.78, make: bird }, '🐝': { k: 0.95, make: bee },
  '🦗': { k: 0.9, make: hopper }, '🐈': { k: 0.85, make: cat }, '🐇': { k: 0.95, make: rabbit }, '🐢': { k: 0.8, make: turtle },
  '🐟': { k: 0.6, make: fish }, '🐔': { k: 0.9, make: () => hen(false) }, '🐓': { k: 1, make: () => hen(true) },
  '🐄': { k: 1.05, make: cow },
  '🌳': { k: 1, make: tree, noise: true }, '🌴': { k: 1.2, make: palm }, '☁️': { k: 0.55, make: cloudM },
  '🍎': { k: 0.72, make: apple }, '🏠': { k: 1, make: house }, '🚗': { k: 0.8, make: car }, '🌍': { k: 1, make: earth }, '🐘': { k: 0.9, make: elephant }, '🐪': { k: 1, make: camel },
};
const PEOPLE: Record<string, Kind> = { '👦': 'boy', '👧': 'girl', '👩': 'mom', '👨': 'dad', '👴': 'grandpa', '👩‍🏫': 'teacher', '🧒': 'kid' };
const FACES: Record<string, [Expr, boolean]> = {
  '😄': ['happy', true], '😃': ['happy', true], '😆': ['happy', true], '😊': ['happy', false], '😋': ['yum', false],
  '😟': ['sad', false], '😓': ['sweat', false], '😮': ['wow', false], '😲': ['wow', false], '😶': ['flat', false], '😐': ['flat', false],
};

const CLS: Record<string, string> = {
  A: 'bl-leg bl-leg-l', B: 'bl-leg bl-leg-r', legL: 'bl-leg bl-leg-l', legR: 'bl-leg bl-leg-r',
  dLegL: 'bl-leg bl-leg-l bl-duck-leg', dLegR: 'bl-leg bl-leg-r bl-duck-leg',
  armL: 'bl-arm bl-arm-l', armR: 'bl-arm bl-arm-r', cheerL: 'bl-cheer bl-arm-l', cheerR: 'bl-cheer bl-arm-r',
  eyes: 'bl-eyes', lids: 'bl-lids', mouth: 'bl-mouth', wing: 'bl-wing', tail: 'bl-tail',
};
const clsOf = (p?: string) => (p ? CLS[p.replace(/[nf]$/, '')] ?? CLS[p] : undefined);

/** يعيد تعريف المجسّم لرمز ما (أو null) */
function defFor(e: string, hero: 'boy' | 'girl'): [string, Def] | null {
  if (ANIMALS[e]) return [e, ANIMALS[e]];
  const kind = PEOPLE[e];
  if (kind) return [e, { k: LOOK[kind].k, make: () => person(kind) }];
  const f = FACES[e];
  if (f) return [hero + f[0] + f[1], { k: LOOK[hero].k, make: () => person(hero, f[0], f[1]) }];
  return null;
}
const cache = new Map<string, Built>();

export const hasVoxel = (e: string) => !!defFor(e, 'boy');

export function VoxelItem({ e, s, hero = 'boy' }: { e: string; s: number; hero?: 'boy' | 'girl' }) {
  const [key, M] = defFor(e, hero)!;
  if (!cache.has(key)) cache.set(key, build(M.make(), !!M.noise));
  const b = cache.get(key)!;
  const k = (44 * s * M.k) / b.h;
  return (
    <g transform={`scale(${k}) translate(${-b.x0 - b.w / 2} ${-b.y0 - b.h / 2})`}>
      {b.parts.map(({ p, paths }, i) => (
        <g key={i} className={clsOf(p)}>
          {paths.map(([col, d], j) => <path key={j} d={d} fill={col} stroke={col} strokeWidth="0.06" strokeLinejoin="round" />)}
        </g>
      ))}
    </g>
  );
}
