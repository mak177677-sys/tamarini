import type React from 'react';

// مكعّبات ثلاثية الأبعاد بملمس بكسلي (8×8 لكل وجه) للخلفيات: عشب، تراب، رمل، خشب، أوراق، ماء…
// الإسقاط مائل مثل المجسّمات: يظهر من كل مكعب وجهه الأمامي والعلوي والأيسر.

export const DZ = 0.38;

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(f > 0 ? s + (255 - s) * f : s * (1 + f))));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`;
};

type Tex = { grid: string; pal: Record<string, string> };
type BlockType = { front: Tex; top?: Tex; side?: Tex; alpha?: number };

const g = (s: string) => s.trim().split('\n').map((r) => r.trim()).join('\n');

// ===== الملامس =====
const GRASS_PAL = { a: '#5DB544', b: '#6FC653', c: '#4E9E38', d: '#86D66A', e: '#8B5A2B', f: '#6E4420', h: '#A0703D', i: '#7A4D24' };
const T_GRASS_TOP = { pal: GRASS_PAL, grid: g(`
abacabda
bdaabcab
acbadaba
abdbacad
cabaabdb
badcabac
abacdbab
dabacaba`) };
const T_GRASS_SIDE = { pal: GRASS_PAL, grid: g(`
abacabda
bcabcaab
aecbaeab
eheeheae
fehiefhe
ehefeehi
ieehfeef
eheeiheh`) };
const T_DIRT = { pal: GRASS_PAL, grid: g(`
eheeiheh
fehiefhe
ehefeehi
ieehfeef
eheeheae
hefieheh
efehieef
ieeheeih`) };

const sandPal = (a: string, b: string, c: string, d: string) => ({ a, b, c, d });
const sand = (p: Record<string, string>) => ({ pal: p, grid: g(`
abaacaba
aabababd
caabaaba
abadabac
baabacab
abcabaab
aabaadba
dabacaba`) });
const T_SAND = sand(sandPal('#F2D39B', '#F7E2B6', '#E6C283', '#FBEBCB'));
const T_DUNE = sand(sandPal('#E8B96F', '#F0CB8A', '#D9A659', '#F5D9A3'));
const T_PATH = sand(sandPal('#9C7F5A', '#B0936B', '#876B4A', '#C2A57C'));

const T_SNOW_TOP = { pal: { a: '#FFFFFF', b: '#EEF4FA', c: '#DDE8F3' }, grid: g(`
aaabaaaa
abaaaaca
aaaaabaa
acaabaaa
aaaaaaab
abaacaaa
aaabaaba
caaaaaaa`) };
const T_SNOW_SIDE = { pal: { ...GRASS_PAL, a: '#FFFFFF', b: '#EEF4FA' }, grid: g(`
aaabaaaa
abaaabaa
aeabaeaa
eheeheae
fehiefhe
ehefeehi
ieehfeef
eheeiheh`) };

const stone = (a: string, b: string, c: string, d: string) => ({ pal: { a, b, c, d }, grid: g(`
abaacaab
bacaabaa
aabadaba
caabaaab
abaaacba
aadabaac
baacaaba
abaabada`) });
const T_STONE = stone('#8E9AA6', '#A3AEB8', '#7A8591', '#B8C1C9');
const T_ROAD = stone('#5C677D', '#6B7690', '#4F596D', '#737E96');
const T_KERB = stone('#BFC5CC', '#D6DBE0', '#AEB5BD', '#E3E7EB');

const planks = (a: string, b: string, c: string) => ({ pal: { a, b, c, d: shade(a, 0.08) }, grid: g(`
aaabaaaa
dddddddd
abaaaaba
cccccccc
aaaabaaa
dddddddd
baaaaaab
cccccccc`) });
export const T_PLANK = planks('#C8915A', '#BA8450', '#8F5E32');

const T_LOG = { pal: { a: '#6E4A2A', b: '#5A3A1E', c: '#84603A' }, grid: g(`
abacabab
abcaabab
ababacab
cbabaaba
abacabab
ababcaba
abaabacb
acababab`) };
const T_LOG_TOP = { pal: { a: '#B8875A', b: '#9C6E45', c: '#6E4A2A' }, grid: g(`
cccccccc
caaaaaac
cabbbbac
cabaabac
cabaabac
cabbbbac
caaaaaac
cccccccc`) };
const leaves = (a: string, b: string, c: string, d: string) => ({ pal: { a, b, c, d }, grid: g(`
abcaabda
cabadbab
abdacaab
bacabadc
adabcaba
bacdabac
abacbdab
cabaabca`) });
const T_LEAF = leaves('#3E9B3A', '#2F7D2C', '#57B84D', '#1F5E1D');
const T_LEAF_PINK = leaves('#F49AC1', '#E47AA8', '#FFC0DA', '#C75C8C');
const T_PALM = leaves('#4CAF50', '#388E3C', '#7CCB5B', '#2E6B30');

const T_WATER = { pal: { a: '#3F8EFC', b: '#5AA2FF', c: '#2F76E0', d: '#8CC4FF' }, grid: g(`
aabaaaca
abddbaaa
aaaaabaa
caabaadd
aaaaaaba
abaacaaa
ddbaaaab
aaaacaba`) };
const T_CLOUD = { pal: { a: '#FFFFFF', b: '#F3F8FD' }, grid: g(`
aaaaaaaa
aaaabaaa
aaaaaaaa
abaaaaaa
aaaaaaba
aaaaaaaa
aaabaaaa
aaaaaaaa`) };
const T_CLOUD_DARK = { pal: { a: '#7D8590', b: '#737B86' }, grid: T_CLOUD.grid };
const T_WHEAT = { pal: { a: '#C9A227', b: '#E0B93A', c: '#A8861C', d: '#F0CF5A' }, grid: g(`
abacabda
bdaabcab
acbadaba
abdbacad
cabaabdb
badcabac
abacdbab
dabacaba`) };
const T_FARMLAND = { pal: { a: '#6E4420', b: '#5A3718', c: '#8B5A2B' }, grid: g(`
aaaaaaaa
bbbbbbbb
aacaaaca
aaaaaaaa
bbbbbbbb
acaaacaa
aaaaaaaa
bbbbbbbb`) };
const brick = (a: string, b: string, m: string) => ({ pal: { a, b, m }, grid: g(`
aaabaaam
mmmmmmmm
amaaabaa
mmmmmmmm
aaabaaam
mmmmmmmm
amaaaaba
mmmmmmmm`) });
const T_WOOL = (a: string) => ({ pal: { a, b: shade(a, 0.08), c: shade(a, -0.08) }, grid: g(`
abaacaab
aacabaca
baaaacaa
acabaaba
aabacaac
caaabaab
abcaaaca
aabacaba`) });

export const BLOCKS: Record<string, BlockType> = {
  grass: { front: T_GRASS_SIDE, top: T_GRASS_TOP, side: T_GRASS_SIDE },
  dirt: { front: T_DIRT },
  sand: { front: T_SAND },
  dune: { front: T_DUNE },
  path: { front: T_PATH },
  snow: { front: T_SNOW_SIDE, top: T_SNOW_TOP, side: T_SNOW_SIDE },
  stone: { front: T_STONE },
  road: { front: T_ROAD },
  kerb: { front: T_KERB },
  plank: { front: T_PLANK },
  log: { front: T_LOG, top: T_LOG_TOP, side: T_LOG },
  leaf: { front: T_LEAF },
  leafPink: { front: T_LEAF_PINK },
  snowLeaf: { front: leaves('#2F7D2C', '#256B23', '#3E9B3A', '#1F5E1D'), top: T_SNOW_TOP },
  palm: { front: T_PALM },
  water: { front: T_WATER, alpha: 0.85 },
  cloud: { front: T_CLOUD, alpha: 0.96 },
  cloudDark: { front: T_CLOUD_DARK },
  wheat: { front: T_WHEAT },
  farm: { front: T_FARMLAND, top: T_FARMLAND, side: T_DIRT },
  redBrick: { front: brick('#B5472F', '#A33E28', '#D9CBB8') },
  barn: { front: planks('#C1121F', '#AE101C', '#7A0A12') },
  roof: { front: planks('#780000', '#6A0000', '#4A0000') },
  white: { front: T_WOOL('#F4F4F4') },
  camp: { front: sand(sandPal('#8A6F4D', '#9C805B', '#7A6143', '#A3865F')) },
};

/** ألوان خاصة لغرف بألوان مختلفة */
export const plankType = (name: string, a: string, b: string, c: string) => {
  if (!BLOCKS[name]) BLOCKS[name] = { front: planks(a, b, c) };
  return name;
};
export const woolType = (name: string, c: string) => {
  if (!BLOCKS[name]) BLOCKS[name] = { front: T_WOOL(c) };
  return name;
};

// ===== تعريفات SVG للملامس (تُرسم مرة وتُستعمل بـ <use>) =====
const FACE_LIGHT = { f: 0, t: 0.16, s: -0.3 } as const;
type FaceK = keyof typeof FACE_LIGHT;

function texRects(t: Tex, f: number) {
  const rows = t.grid.split('\n');
  const out: React.ReactNode[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) w++;
      const c = t.pal[ch];
      if (c) out.push(<rect key={`${x}-${y}`} x={x} y={y} width={w + 0.02} height={1.02} fill={f ? shade(c, f) : c} />);
      x += w;
    }
  });
  return out;
}

const texOf = (b: BlockType, k: FaceK) => (k === 't' ? b.top ?? b.front : k === 's' ? b.side ?? b.front : b.front);
const tid = (name: string, k: FaceK) => `bk-${name}-${k}`;

/** يجمع أنواع المكعّبات المستعملة ليرسم ملامسها مرة واحدة */
export class BlockKit {
  used = new Set<string>();
  defs() {
    return (
      <defs>
        {[...this.used].map((key) => {
          const [name, k] = key.split(':') as [string, FaceK];
          return <g key={key} id={tid(name, k)}>{texRects(texOf(BLOCKS[name], k), FACE_LIGHT[k])}</g>;
        })}
      </defs>
    );
  }
  private face(name: string, k: FaceK, m: [number, number, number, number, number, number], key: string) {
    this.used.add(`${name}:${k}`);
    const a = BLOCKS[name].alpha;
    return <use key={key} href={`#${tid(name, k)}`} transform={`matrix(${m.map((v) => +v.toFixed(3)).join(' ')})`} opacity={a} />;
  }

  /**
   * مجموعة مكعّبات على شبكة. كل مكعب [x, y, z, النوع] (y للأعلى، z للعمق).
   * ox, oy: موضع الزاوية الأمامية السفلية اليسرى للمكعب (0,0,0) على الشاشة، t: طول الضلع.
   */
  set(blocks: [number, number, number, string][], ox: number, oy: number, t: number, key = 'b', only?: FaceK[]) {
    const map = new Map<string, string>();
    for (const [x, y, z, n] of blocks) map.set(`${x},${y},${z}`, n);
    const solid = (x: number, y: number, z: number) => {
      const n = map.get(`${x},${y},${z}`);
      return !!n && !BLOCKS[n].alpha;
    };
    const same = (x: number, y: number, z: number, n: string) => map.get(`${x},${y},${z}`) === n;
    const d = t * DZ, u = t / 8, du = d / 8;
    const sorted = [...blocks].sort((a, b) => b[2] - a[2] || a[1] - b[1] || b[0] - a[0]);
    const out: React.ReactNode[] = [];
    sorted.forEach(([x, y, z, n], i) => {
      // الزاوية الأمامية العلوية اليسرى على الشاشة
      const sx = ox + x * t - z * d, sy = oy - (y + 1) * t - z * d;
      const hidden = (dx: number, dy: number, dz: number) => solid(x + dx, y + dy, z + dz) || same(x + dx, y + dy, z + dz, n);
      const on = (k: FaceK) => !only || only.includes(k);
      if (on('s') && !hidden(-1, 0, 0)) out.push(this.face(n, 's', [du, du, 0, u, sx - d, sy - d], `${key}${i}s`));
      if (on('t') && !hidden(0, 1, 0)) out.push(this.face(n, 't', [u, 0, du, du, sx - d, sy - d], `${key}${i}t`));
      if (on('f') && !hidden(0, 0, -1)) out.push(this.face(n, 'f', [u, 0, 0, u, sx, sy], `${key}${i}f`));
    });
    return <g key={key}>{out}</g>;
  }
}

// ===== أشكال جاهزة =====
type B = [number, number, number, string];

/** أرض: طبقة سطح بعمق عدة صفوف، وتحتها مكعّبات حتى أسفل المشهد */
export function groundBlocks(kit: BlockKit, top: number, opt: { from?: number; to?: number; surface?: string; under?: string; depth?: number; t?: number; key?: string } = {}) {
  const t = opt.t ?? 25, depth = opt.depth ?? 3, surface = opt.surface ?? 'grass', under = opt.under ?? 'dirt';
  const d = t * DZ;
  // يبدأ السطح عند "top" تقريباً ويمتد إلى الأمام بعمق عدة صفوف
  const frontY = top + depth * d - 4;
  const levels = Math.ceil((250 - frontY) / t) + 1;
  const from = opt.from ?? 0, to = opt.to ?? 400;
  const x0 = Math.floor(from / t), x1 = Math.ceil((to + depth * d) / t);
  const bl: B[] = [];
  for (let z = 0; z < depth; z++)
    for (let x = x0; x < x1; x++) {
      bl.push([x, 0, z, surface]);
      if (z === 0) for (let y = 1; y < levels; y++) bl.push([x, -y, 0, under]);
    }
  return kit.set(bl, 0, frontY + t, t, opt.key ?? 'gr' + top);
}

/** شجرة مكعّبة: جذع وأوراق */
export function treeBlocks(kit: BlockKit, x: number, baseY: number, t = 14, leaf = 'leaf', key = 'tr' + x) {
  const bl: B[] = [];
  for (let y = 0; y < 4; y++) bl.push([0, y, 1, 'log']);
  for (let xx = -2; xx <= 2; xx++)
    for (let z = 0; z <= 2; z++)
      for (let y = 3; y <= 4; y++) if (!(Math.abs(xx) === 2 && (z === 0 || z === 2) && y === 4)) bl.push([xx, y, z, leaf]);
  for (let xx = -1; xx <= 1; xx++) for (let z = 0; z <= 2; z++) if (!(xx !== 0 && z !== 1)) bl.push([xx, 5, z, leaf]);
  return kit.set(bl, x - t / 2, baseY, t, key);
}

/** نخلة: جذع طويل وسعف */
export function palmBlocks(kit: BlockKit, x: number, baseY: number, t = 11, key = 'pl' + x) {
  const bl: B[] = [];
  for (let y = 0; y < 7; y++) bl.push([y > 4 ? 1 : 0, y, 1, 'log']);
  const top = 7;
  bl.push([1, top, 1, 'palm']);
  for (let k = 1; k <= 3; k++) { bl.push([1 - k, top - (k > 2 ? 1 : 0), 1, 'palm'], [1 + k, top - (k > 2 ? 1 : 0), 1, 'palm'], [1, top - (k > 2 ? 1 : 0), 1 - k, 'palm'], [1, top - (k > 2 ? 1 : 0), 1 + k, 'palm']); }
  return kit.set(bl, x - t, baseY, t, key);
}

/** غيمة مسطّحة مكعّبة */
export function cloudBlocks(kit: BlockKit, x: number, y: number, t = 12, w = 6, dark = false, key = 'cl' + x + y) {
  const c = dark ? 'cloudDark' : 'cloud';
  const bl: B[] = [];
  for (let xx = 0; xx < w; xx++) for (let z = 0; z < 3; z++) if (!((xx === 0 || xx === w - 1) && z !== 1)) bl.push([xx, 0, z, c]);
  for (let xx = 1; xx < Math.max(2, w - 2); xx++) bl.push([xx, 1, 1, c]);
  return <g key={key} className="cloud">{kit.set(bl, x, y, t, key)}</g>;
}

/** ماء: سطح بعمق وصفوف أمامية */
export function waterBlocks(kit: BlockKit, x1: number, x2: number, top: number, rows = 2, depth = 2, t = 25, key = 'wt' + x1) {
  const d = t * DZ;
  const bl: B[] = [];
  const nx = Math.round((x2 - x1) / t);
  for (let z = 0; z < depth; z++) for (let x = 0; x < nx; x++) { bl.push([x, 0, z, 'water']); if (z === 0) for (let y = 1; y < rows; y++) bl.push([x, -y, 0, 'water']); }
  return <g key={key} className="bl-water">{kit.set(bl, x1 + depth * d * 0.5, top + (depth - 1) * d + t, t, key)}</g>;
}

/** جدار من مكعّبات (الوجه الأمامي فقط) يبدأ من (x1, y1) */
export function wallBlocks(kit: BlockKit, type: string, x1: number, y1: number, x2: number, y2: number, t = 25, key = 'wl' + type + y1) {
  const bl: B[] = [];
  const nx = Math.ceil((x2 - x1) / t), ny = Math.ceil((y2 - y1) / t);
  for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) bl.push([x, -y - 1, 0, type]);
  return kit.set(bl, x1, y1, t, key, ['f']);
}

/** أرضية غرفة: وجوه علوية تمتد من أسفل المشهد حتى الجدار */
export function floorBlocks(kit: BlockKit, type: string, wallY: number, t = 25, key = 'fl' + type) {
  const d = t * DZ;
  const rows = Math.ceil((250 - wallY) / d) + 1;
  const bl: B[] = [];
  const x0 = -1, x1 = Math.ceil((400 + rows * d) / t) + 1;
  for (let z = 0; z < rows; z++) for (let x = x0; x < x1; x++) bl.push([x, 0, z, type]);
  // الحافة الخلفية للأرضية عند الجدار
  return kit.set(bl, 0, wallY + t + rows * d, t, key, ['t']);
}
