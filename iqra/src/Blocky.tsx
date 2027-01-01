import type React from 'react';
import type { Bg } from './stories';
import { HD } from './hd';
import { hasVoxel, VoxelItem } from './Voxel';
import { BlockKit, cloudBlocks, floorBlocks, groundBlocks, palmBlocks, plankType, treeBlocks, waterBlocks, wallBlocks, woolType } from './Blocks';

// أسلوب «المكعّبات»: شخصيات وخلفيات مرسومة بمربعات (بكسل) بتصميم خاص بالتطبيق.
// كل رسم إمّا مستطيلات [x, y, عرض, ارتفاع, لون] أو شبكة نصية: كل حرف لون من اللوحة، والنقطة فراغ.

type R = [number, number, number, number, string];
type Part = { c?: string; r: R[] };
type Sprite = { w: number; h: number; k: number; parts: Part[] };

const rects = (r: R[]) => r.map(([x, y, w, h, f], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={f} />);

function Pixels({ sp, s }: { sp: Sprite; s: number }) {
  const k = (44 * s * sp.k) / sp.h;
  return (
    <g transform={`scale(${k}) translate(${-sp.w / 2} ${-sp.h / 2})`} shapeRendering="crispEdges">
      {sp.parts.map((p, i) => <g key={i} className={p.c}>{rects(p.r)}</g>)}
    </g>
  );
}

// ===== اللوحة =====
const PAL: Record<string, string> = {
  k: '#222222', w: '#FFFFFF', W: '#E3E3E3', g: '#9E9E9E', G: '#616161',
  y: '#FFD23F', Y: '#E0A800', o: '#FF8C1A', O: '#E36414', r: '#E63946', R: '#A4161A',
  p: '#FF5DA2', P: '#FFB3C6', b: '#3F8EFC', B: '#1D4ED8', c: '#4CC9F0', C: '#BDEFFF',
  l: '#3FA34D', L: '#2D7D3A', m: '#7BD35F', n: '#8B5A2B', N: '#5A3A1A', t: '#D9A066',
  s: '#E8B07D', S: '#D49A66', v: '#8E44AD', V: '#C39BD3', e: '#F6D7A7', E: '#E2B97F', h: '#3B2A20',
};

/** يحوّل شبكة نصية إلى مستطيلات (يدمج المربعات المتتالية من اللون نفسه) */
function gridRects(rows: string, pal: Record<string, string> = {}): { r: R[]; w: number; h: number } {
  const lines = rows.trim().split('\n').map((l) => l.trim());
  const out: R[] = [];
  lines.forEach((line, y) => {
    let x = 0;
    while (x < line.length) {
      const ch = line[x];
      let n = 1;
      while (line[x + n] === ch) n++;
      if (ch !== '.') out.push([x, y, n, 1, pal[ch] ?? PAL[ch] ?? '#000']);
      x += n;
    }
  });
  return { r: out, w: Math.max(...lines.map((l) => l.length)), h: lines.length };
}

/** رسم من شبكة أو عدة طبقات (لكل طبقة صنف حركة اختياري) */
function G(k: number, layers: string | [string | undefined, string][], pal?: Record<string, string>): Sprite {
  const ls = typeof layers === 'string' ? [[undefined, layers] as [undefined, string]] : layers;
  let w = 0, h = 0;
  const parts = ls.map(([c, rows]) => {
    const g = gridRects(rows, pal);
    w = Math.max(w, g.w); h = Math.max(h, g.h);
    return { c, r: g.r };
  });
  return { w, h, k, parts };
}

// ===== الشخصيات =====
const SKIN = '#E8B07D', SKIN2 = '#D49A66', WHITE = '#FFFFFF', WHITE2 = '#E3E3E3';
type Kind = 'boy' | 'girl' | 'mom' | 'dad' | 'grandpa' | 'teacher' | 'kid';
type Expr = 'n' | 'happy' | 'sad' | 'wow' | 'yum' | 'flat' | 'sweat';

const LOOKS: Record<Kind, { k: number; body: string; body2: string; feet: string; dress?: boolean }> = {
  boy: { k: 1.15, body: WHITE, body2: WHITE2, feet: '#8D5524' },
  girl: { k: 1.12, body: '#FF8FAB', body2: '#F06292', feet: '#C9184A', dress: true },
  mom: { k: 1.32, body: '#6D5BD0', body2: '#5443B0', feet: '#2B2D42', dress: true },
  dad: { k: 1.38, body: WHITE, body2: WHITE2, feet: '#5A3A1A' },
  grandpa: { k: 1.3, body: '#E9E1CF', body2: '#D3C8AE', feet: '#5A3A1A' },
  teacher: { k: 1.32, body: '#2A6F97', body2: '#1F5673', feet: '#2B2D42', dress: true },
  kid: { k: 1.1, body: '#52B788', body2: '#40916C', feet: '#3D405B' },
};

function headRects(kind: Kind): R[] {
  const face: R[] = [[2, 3, 8, 6, SKIN], [2, 8, 8, 1, SKIN2]];
  const brows: R[] = [[3, 4, 2, 1, '#6B4226'], [7, 4, 2, 1, '#6B4226']];
  const hijab = (c: string, c2: string): R[] => [[1, 0, 10, 3, c], [1, 3, 1, 7, c], [10, 3, 1, 7, c], [2, 9, 8, 1, c2], [1, 0, 10, 1, c2]];
  switch (kind) {
    case 'boy':
      return [...face, ...brows, [1, 0, 10, 2, WHITE], ...[3, 5, 7, 9].map((x): R => [x, 0, 1, 1, '#E63946']),
        ...[2, 4, 6, 8].map((x): R => [x, 1, 1, 1, '#E63946']), [1, 2, 10, 1, '#222'], [1, 3, 1, 7, WHITE2], [10, 3, 1, 7, WHITE2]];
    case 'dad':
    case 'grandpa':
      return [...face, ...brows, [1, 0, 10, 2, WHITE], [1, 2, 10, 1, '#222'], [1, 3, 1, 7, WHITE2], [10, 3, 1, 7, WHITE2]];
    case 'girl':
      return [...face, [1, 0, 10, 3, '#3B2A20'], [3, 3, 6, 1, '#3B2A20'], [0, 2, 2, 9, '#3B2A20'], [10, 2, 2, 9, '#3B2A20'],
        [8, 0, 3, 2, '#FF5DA2'], [9, 0, 1, 2, '#C9184A']];
    case 'mom':
      return [...face, ...brows, ...hijab('#B388EB', '#8E6CCF')];
    case 'teacher':
      return [...face, ...brows, ...hijab('#52B69A', '#34A0A4')];
    case 'kid':
      return [...face, ...brows, [1, 0, 10, 3, '#3A86FF'], [0, 3, 6, 1, '#1D4ED8'], [10, 3, 1, 2, '#3B2A20']];
  }
}

function faceRects(e: Expr, kind: Kind): R[] {
  const dark = '#3B2A20', mouth = '#9C4A3A', open = '#7A2E2E';
  const by = kind === 'girl' ? 5 : 5;
  const eyesN: R[] = [[3, by, 2, 1, WHITE], [4, by, 1, 1, dark], [7, by, 2, 1, WHITE], [7, by, 1, 1, dark]];
  const cheeks: R[] = [[2, 6, 1, 1, '#F28B82'], [9, 6, 1, 1, '#F28B82']];
  switch (e) {
    case 'happy': return [[3, by, 2, 1, dark], [7, by, 2, 1, dark], ...cheeks, [4, 6, 4, 2, open], [5, 7, 2, 1, '#E76F51']];
    case 'yum': return [[3, by, 2, 1, dark], [7, by, 2, 1, dark], ...cheeks, [4, 7, 4, 1, mouth], [6, 8, 1, 1, '#FF5DA2']];
    case 'sad': return [[4, by, 1, 1, dark], [7, by, 1, 1, dark], [5, 7, 2, 1, mouth], [4, 8, 1, 1, mouth], [7, 8, 1, 1, mouth]];
    case 'sweat': return [[4, by, 1, 1, dark], [7, by, 1, 1, dark], [5, 7, 2, 1, mouth], [10, 3, 1, 2, '#4CC9F0']];
    case 'wow': return [[3, 4, 2, 2, WHITE], [4, 5, 1, 1, dark], [7, 4, 2, 2, WHITE], [7, 5, 1, 1, dark], [5, 6, 2, 2, open]];
    case 'flat': return [...eyesN, [4, 7, 4, 1, mouth]];
    default: return eyesN;
  }
}

function person(kind: Kind, expr: Expr = 'n', cheer = false): Sprite {
  const L = LOOKS[kind];
  const parts: Part[] = [];
  if (cheer) {
    parts.push({ c: 'bl-cheer bl-arm-l', r: [[0, 4, 2, 6, L.body], [0, 3, 2, 1, SKIN]] });
    parts.push({ c: 'bl-cheer bl-arm-r', r: [[10, 4, 2, 6, L.body2], [10, 3, 2, 1, SKIN2]] });
  } else {
    parts.push({ c: 'bl-arm bl-arm-l', r: [[0, 9, 2, 5, L.body], [0, 14, 2, 1, SKIN]] });
    parts.push({ c: 'bl-arm bl-arm-r', r: [[10, 9, 2, 5, L.body2], [10, 14, 2, 1, SKIN2]] });
  }
  if (L.dress) {
    parts.push({ c: 'bl-leg bl-leg-l', r: [[3, 15, 2, 1, SKIN], [3, 16, 2, 1, L.feet]] });
    parts.push({ c: 'bl-leg bl-leg-r', r: [[7, 15, 2, 1, SKIN], [7, 16, 2, 1, L.feet]] });
  } else {
    parts.push({ c: 'bl-leg bl-leg-l', r: [[3, 15, 2, 2, L.feet]] });
    parts.push({ c: 'bl-leg bl-leg-r', r: [[7, 15, 2, 2, L.feet]] });
  }
  const body: R[] = [[2, 9, 8, 6, L.body], [8, 9, 2, 6, L.body2]];
  if (kind === 'boy' || kind === 'dad' || kind === 'grandpa') body.push([6, 9, 1, 2, '#C9C9C9']);
  if (kind === 'girl') body.push([2, 12, 8, 1, '#FFFFFF'], [1, 14, 10, 1, L.body2]);
  if (kind === 'kid') body.push([2, 13, 8, 2, '#3D405B']);
  parts.push({ r: body });
  parts.push({ r: headRects(kind) });
  if (kind === 'dad') parts.push({ r: [[2, 7, 8, 2, '#3B2A20'], [3, 6, 6, 1, '#3B2A20']] });
  if (kind === 'grandpa') parts.push({ r: [[2, 6, 8, 4, '#F2F2F2'], [3, 10, 6, 1, '#F2F2F2'], [2, 4, 8, 1, '#BDBDBD'], [2, 5, 8, 1, '#555']] });
  const face = faceRects(expr, kind);
  // العينان (للرمش) والفم (للكلام) في طبقتين منفصلتين
  const isMouth = (r: R) => r[1] >= 6 && r[4] !== WHITE && r[4] !== '#3B2A20' && r[4] !== '#F28B82' && r[4] !== '#4CC9F0';
  parts.push({ c: expr === 'n' || expr === 'flat' ? 'bl-eyes' : undefined, r: face.filter((r) => !isMouth(r)) });
  parts.push({ c: 'bl-mouth', r: face.filter(isMouth) });
  if (kind === 'teacher') parts.push({ r: [[-1, 11, 3, 4, '#3F8EFC'], [-1, 11, 3, 1, '#1D4ED8']] });
  if (kind === 'grandpa') parts.push({ r: [[12, 10, 1, 7, '#8B5A2B'], [11, 9, 2, 1, '#8B5A2B']] });
  return { w: 12, h: 17, k: L.k, parts };
}

const DUCK: Sprite = G(0.95, [
  ['bl-leg bl-leg-l bl-duck-leg', `
.............
.............
.............
.............
.............
.............
.............
.............
.............
.............
.....o.......
....oo.......`],
  ['bl-leg bl-leg-r bl-duck-leg', `
.............
.............
.............
.............
.............
.............
.............
.............
.............
.............
.........o...
........oo...`],
  [undefined, `
..yyyyY.......
..yyyyY.......
..ykyyY.......
oo.yyyY.....y.
OO.yyyY....yy.
...yyyyyyyyyy.
...yyyyyyyyyy.
...yyyyyyyyyy.
...yyyyyyyyyy.
...YYYYYYYYYY.`],
  ['bl-wing', `
..............
..............
..............
..............
..............
..............
......FFFFF...
......FFFFF...
.......YYYY...`],
], { F: '#F4C430' });

const TREE = G(1, `
LlllllmllllL
lmlLlllllmll
llllllLlllll
lLlmllllllLl
llllllLllmll
lmlllllllllL
llLlllmlLlll
lllllllllllm
LLLLLLLLLLLL
.....nN.....
.....nN.....
.....nN.....
.....nN.....
.....nN.....
.....nN.....
.....nN.....`);

const flower = (c: string, c2: string, mid = 'y') => G(0.8, `
.qqq.
qqmqq
.qqq.
..L..
.lL..
..Ll.
..L..
..L..
..L..`.replace(/m/g, mid), { q: c, Q: c2 });

const DROP = G(0.7, `
.cc.
.cc.
cccc
cCcc
cccc
.ZZ.`, { Z: '#2FA7D4' });

const BUBBLE = G(0.45, `
.wwww.
wCw..w
w....w
w....w
w....w
.wwww.`);

const PALM = G(1.2, `
..LL....LL..
.Lllll.llllL
Ll..lllll..l
l..llNNll...
..ll.NN.ll..
.l...nn...l.
.....nN.....
.....nN.....
.....Nn.....
.....nN.....
.....nN.....
.....Nn.....
.....nN.....
.....nN.....`);

// رمز ← رسم
const SPRITES: Record<string, Sprite> = {
  '👦': person('boy'), '👧': person('girl'), '👩': person('mom'), '👨': person('dad'), '👴': person('grandpa'),
  '👩‍🏫': person('teacher'), '🧒': person('kid'),
  '🦆': DUCK, '🌳': TREE, '🌴': PALM, '💧': DROP, '@bubble': BUBBLE,
  '🌷': flower('#FF5DA2', '#C9184A'), '🌸': flower('#FFB3C6', '#FF8FAB'), '🌼': flower('#FFFFFF', '#E3E3E3'), '🌻': flower('#FFD23F', '#E0A800', 'n'),
  '💦': G(0.8, `
...c....
...c..c.
c.....c.
c..c....
...c..c.
.c...c..`),
  '🐝': G(0.75, [[undefined, `
..........
..........
..yyykyykk
.kyykyykk.
kyykyykyy.
.yykyykyy.
..kk..kk..`], ['bl-wing', `
...CC.CC..
...CCCCC..`]]),
  '🐜': G(0.55, `
k.........
.k........
.kk..kkk.kkk
kkkkkkkkkkkk
.k.k..k..k.k
k..k..k..k..`),
  '🌾': G(1, `
..y..
.yYy.
..y..
.yYy.
..y..
.yYy.
..y..
..l..
.lL..
..L..
..Ll.
..L..`),
  '❄️': G(0.7, `
...w...
.w.w.w.
..wCw..
wwCCCww
..wCw..
.w.w.w.
...w...`),
  '🐇': G(0.9, `
..w.w.....
..wPwP....
..wwww....
.wkwww....
Pwwwwwww..
.wwwwwwwWw
..wwwwwwww
..wwwwwww.
..W.W.W.W.`),
  '🐢': G(0.75, `
.....LLLL....
....LlLLlL...
...LlLLlLLL..
mm.LLLLLLLLL.
mkmnnnnnnnnnm
.mm..mm..mm..`),
  '🐦': G(0.7, `
..bbb.....
.bkbb.....
obbbbbbb..
..bBBbbbbb
...bbbbb..
....o.o...`),
  '🐟': G(0.6, `
...ooo....
.ooooooo.o
okoooOooOO
ooooooooOO
.ooooooo.o
...ooo....`),
  '☁️': G(0.7, `
...wwww.....
.wwwwwwwww..
wwwwwwwwwwww
WWWWWWWWWWWW`),
  '☀️': G(1, `
y...yy...y
.y..yy..y.
...yyyy...
..yyyyyy..
yyyyCCyyyy
yyyyCCyyyy
..yyyyyy..
...yyyy...
.y..yy..y.
y...yy...y`, { C: '#FFF3A3' }),
  '@pot': G(0.8, `
.NNNNNNNN.
oooooooooo
.oooooooO.
.oooooooO.
..ooooOO..
..ooooOO..`),
  '@sprout': G(1.1, [['sprout', `
..l...l...
.lll.lll..
..lLLLl...
....L.....
....L.....
..........
..........
..........
..........
..........
..........`], [undefined, `
..........
..........
..........
..........
..........
.NNNNNNNN.
oooooooooo
.oooooooO.
.oooooooO.
..ooooOO..
..ooooOO..`]]),
  '@leaves': G(0.6, `
.l...l.
llllLll
.lLLLl.
...L...
...L...`),
  '@window': G(1, `
NNNNNNNNNNNN
NCwCCNNCwCCN
NCCCCNNCCCCN
NCCCCNNCCCCN
NNNNNNNNNNNN
NCCCCNNCCCCN
NCCCCNNCCCCN
NNNNNNNNNNNN
nnnnnnnnnnnn`),
  '@rock': G(0.7, `
...gggg...
.ggWgggg..
gggggggGg.
ggggggGGgg
GGGGGGGGGG`),
  '🍎': G(0.75, `
...n.l.
...nl..
.rrrrr.
rrwrrrr
rrrrrrr
rrrrrrR
.rRRRr.`),
  '🎵': G(0.6, `
..kkkk
..k..k
..k..k
kkk.kk
kkk.kk`),
  '🎶': G(0.6, `
..kkkkkk
..k....k
..k....k
kkk..kkk
kkk..kkk`),
  '⚽': G(0.7, `
..wwww..
.wwkkww.
wwkkkkww
wkwwwwkw
wwwkkwww
wkwkkwkw
.wwwwww.
..wwww..`),
  '🐈': G(0.75, `
o.o.......
ooo......o
kook.....o
oPoo....o.
.oooooooo.
.oOoOoOoo.
.o.o..o.o.`),
  '🪁': G(0.85, `
...rr...
..rrbb..
.rrrbbb.
rrrrbbbb
yyyylll.
.yyyll..
..yyl...
...k....
....k...
...r.k..
....r...`),
  '🌧️': G(0.8, `
...gggg.....
.gggggggggg.
gggggggggggg
GGGGGGGGGGGG
..c...c...c.
.c...c...c..
..c...c...c.`),
  '❤️': G(0.6, `
.rr.rr.
rrrrrrr
rwrrrrr
.rrrrr.
..rrr..
...r...`),
  '💛': G(0.6, `
.yy.yy.
yyyyyyy
ywyyyyy
.yyyyy.
..yyy..
...y...`),
  '✨': G(0.5, `
..y..
..y..
yyyyy
..y..
..y..`),
  '💤': G(0.6, `
bbbb.....
...b.BBB.
..b....B.
.b....B..
bbbb.BBB.`),
  '⭐': G(0.7, `
....y....
...yyy...
yyyyyyyyy
.yyyyyyy.
..yyyyy..
..yy.yy..
.yy...yy.`),
  '🐤': G(0.6, `
..yyy..
.ykyyy.
oyyyyy.
.yyyyyy
.yyyyyy
..yyyy.
..o.o..`),
  '🐚': G(0.55, `
...PP...
..PpPP..
.PpPpPP.
PpPpPpPP
PPPPPPPP
.PPPPPP.`),
  '☂️': G(1, `
...rrr...
.rrrwrr..
rrrrrrrrr
r.r.r.r.r
....k....
....k....
....k....
..k.k....
...k.....`),
  '🍯': G(0.7, `
.nnnnn.
.NNNNN.
yyyyyyy
yYyyyyy
yYyyyyy
yyyyyyy
.yyyyy.`),
  '🐓': G(0.95, `
..rr.......
.rwww...L..
.wkww..rL..
owwww..rlL.
.rwwwwwwwl.
..wwwWwwww.
..wwwwwwww.
...o...o...`),
  '🐔': G(0.85, `
..rr.....
.rwww....
.wkww....
owwww...w
.rwwwwwww
..wwwWwww
..wwwwww.
...o..o..`),
  '💭': G(0.75, `
..wwwwww..
.wwwwwwww.
wwwwwwwwww
wwwwwwwwww
.wWWWWWWw.
..wwwwww..
..w.......
.w........`),
  '🥣': G(0.6, `
eeeeeeee
bbbbbbbb
.bbbbbb.
..bBBb..`),
  '🥤': G(0.7, `
....k.
...k..
rrrrrr
.rwwr.
.rwwr.
.rrrr.
.rrrr.
.rrrr.`),
  '🏠': G(1, `
....rr....
...rrrr...
..rrrrrr..
.rrrrrrrr.
rrrrrrrrrr
.eeeeeeee.
.eCCeenne.
.eCCeenne.
.eeeeenne.`),
  '🥛': G(0.65, `
WWWWW
wwwww
wwwww
wwwww
wwwww
.www.`),
  '🥚': G(0.55, `
.ww.
wwww
wwww
wwwW
.wW.`),
  '🟤': G(0.5, `
.nn.
nNnn
nnnN
.nN.`),
  '🍰': G(0.7, `
...r....
.PPPPPP.
wwwwwwww
PPPPPPPP
eeeeeeee
nnnnnnnn`),
  '🦗': G(0.7, `
.....l...l
..lll.l.l.
lklllll...
.llllLLLLL
.l.l..l..l`),
  '♨️': G(0.7, `
.W..W..W.
W..W..W..
.W..W..W.
.........
ooooooooo
.ooooooo.`),
  '🚢': G(1, `
.....k......
....wwr.....
....www.....
..wwwwwww...
rrrrrrrrrrrr
.BBBBBBBBBB.
..BBBBBBBB..`),
  '👋': G(0.6, `
.s.s..
.s.s.s
ssssss
sssss.
.ssss.
..ss..`),
  '👍': G(0.6, `
..s...
..ss..
ssssss
Sssss.
ssss..
Ssss..`),
  '☝️': G(0.6, `
..s..
..s..
..s..
.sss.
sssss
.sss.`),
  '🌈': G(0.6, `
..rrrrrrrr..
.roooooooor.
royyyyyyyyor
oyllllllllyo
yl........ly
l..........l`),
  '🚲': G(1, `
....rrrr..kk.
.....r..rr...
..kkk.rrkkk..
.k...kr.k...k
.k.k.k..k.k.k
.k...k..k...k
..kkk....kkk.`),
  '❗': G(0.6, `
rr
rr
rr
rr
..
rr`),
  '❓': G(0.6, `
.rrr.
r...r
....r
...r.
..r..
.....
..r..`),
  '❔': G(0.6, `
.www.
w...w
....w
...w.
..w..
.....
..w..`),
  '🌅': G(1, `
....yyyy....
..yyyyyyyy..
.yyyyyyyyyy.
oooooooooooo
bbbbbbbbbbbb`),
  '🥪': G(0.6, `
.eeeeee.
eeeeeeee
llllllll
rrrrrrrr
eeeeeeee`),
  '📄': G(0.7, `
wwwww.
wgggww
wwwwww
wggggw
wwwwww
wggggw
wwwwww`),
  '🧃': G(0.7, `
...k.
..k..
ooooo
oLLLo
oLLLo
ooooo
ooooo`),
  '🗑️': G(0.8, `
..gg..
GGGGGG
.gWgg.
.gWgg.
.gWgg.
.gggg.`),
  '🚗': G(1, `
...rrrrr....
..rCCrCCr...
rrrrrrrrrrrr
yrrrrrrrrrrr
..kk....kk..
..kk....kk..`),
  '🧣': G(0.7, `
rrrrrrrr
wwwwwwww
rrrrrrrr
....rw..
....rw..
....rw..`),
  '🐄': G(1.05, `
.kk.........
wwwk........
wkwwkkwwwwww
Pwwwkkwwkkwk
PPwwwwwwkkwk
..wwwwwwwwww
..k.k....k.k`),
  '🌿': G(0.7, `
l...l
ll.ll
.lLl.
..L..
..L..`),
  '🧺': G(0.75, `
..nnnn..
.n....n.
tttttttt
tEtEtEtE
EtEtEtEt
.tttttt.`),
  '🌬️': G(0.8, `
.WWWWW.
......W
WWWWWW.
.......
..WWWWW
.......`),
  '💨': G(0.6, `
.WWWW..
......W
WWWWWW.
...WWW.`),
  '🚰': G(0.8, `
GGGGGG.
G.....
g.....
gggg..
...g..
...c..
...c..`),
  '🧼': G(0.6, `
.w..w..
..w....
.PPPPP.
PPwPPPP
PPPPPPP`),
  '🌰': G(0.5, `
.NNN.
nnnnn
nnnnN
.nnN.`),
  '📚': G(0.9, `
rrrrrrr.
wwwwwww.
bbbbbbbb
wwwwwwww
.lllllll
.wwwwwww`),
  '📘': G(0.7, `
bbbbbb
bBBBBb
bbbbbb
bbbbbb
bbbbbb
wwwwww`),
  '📗': G(0.7, `
llllll
lLLLLl
llllll
llllll
llllll
wwwwww`),
  '📖': G(0.8, `
.ww..ww.
wggwwggw
wwwwwwww
wggwwggw
wwwwwwww
nnnnnnnn`),
  '📱': G(0.7, `
kkkk
kCCk
kCCk
kCCk
kkkk`),
  '🪐': G(0.9, `
.........o
...ooo..o.
..ooooo...
oooooooooo
..ooooo...
.o.ooo....
o.........`),
  '⏰': G(0.8, `
k.....k
.rrrrr.
rwwkwwr
rwwkwwr
rwwkkwr
rwwwwwr
.rrrrr.
k.....k`),
  '🌙': G(0.8, `
..yyy.
.yy...
yy....
yy....
yy....
.yy...
..yyy.`),
  '🚀': G(1, `
...w...
..wrw..
..wCw..
..www..
.rwwwr.
rr.w.rr
...o...
..oyo..`),
  '🎒': G(0.8, `
..nn..
.n..n.
rrrrrr
rRRRRr
rrrrrr
rryyrr
rrrrrr`),
  '🪑': G(0.9, `
n.....
n.....
n.....
nnnnnn
n....n
n....n`),
  '🏁': G(0.9, `
k.......
kwkwkwk.
kkwkwkw.
kwkwkwk.
k.......
k.......
k.......`),
  '🏆': G(0.8, `
yyyyyyy
yyyyyyy
.yyyyy.
..yyy..
...y...
..YYY..
.YYYYY.`),
  '🔄': G(0.6, `
.bbbb.
b....b
b...bbb
bbb...b
.b....b
..bbbb.`),
  '🎨': G(0.8, `
.eeeeee..
eereeyee.
eeeeeeeel
ebeeeee..
eeeeleee.
.eeeeee..`),
  '🐘': G(0.85, `
....gggggg....
..gggggggggg..
.ggWgggggggggg
gkgWgggggggggg
ggggggggggggg.
g.gggggggggggg
g.gggggggggggg
g..gg..gg..gg.
gg.gg..gg..gg.`),
  '⛺': G(0.95, `
.....rr.....
....rwwr....
...rwwwwr...
..rwwwwwwr..
.rwwwNNwwwr.
rwwwwNNwwwwr`),
  '🐪': G(0.95, `
..tt..........
.ktt.....tt...
.ttt....tttt..
..tt...tttttt.
..tttttttttttt
...tttttttttt.
...t.t...t.t..
...t.t...t.t..
...E.E...E.E..`, { t: '#B87333', E: '#6E4420' }),
  '🔥': G(0.9, [['bl-fire', `
...r....
..rr..r.
.rorr.r.
.roorrr.
rooyoorr
royyyorr
.oyyyyo.`], [undefined, `
........
........
........
........
........
........
........
nNnnNnnN`]]),
  '🍞': G(0.7, `
..EEEE..
.EttttE.
EttttttE
EttttttE
EEEEEEEE`),
  '👛': G(0.6, `
..yy..
.y..y.
pppppp
pPPPPp
pppppp
pppppp`),
  '💵': G(0.6, `
llllllll
lmmlmmml
lmlllmml
llllllll`),
};

// وجوه تعبيرية ← بطل القصة بتعبير مناسب
const FACES: Record<string, [Expr, boolean]> = {
  '😄': ['happy', true], '😃': ['happy', true], '😆': ['happy', true], '😊': ['happy', false], '😋': ['yum', false],
  '😟': ['sad', false], '😓': ['sweat', false], '😮': ['wow', false], '😲': ['wow', false], '😶': ['flat', false], '😐': ['flat', false],
};
const heroCache = new Map<string, Sprite>();

/** بطلة على دراجة */
function BikeRider({ s }: { s: number }) {
  return (
    <g>
      <g transform={`translate(0 ${12 * s})`}><Pixels sp={SPRITES['🚲']} s={s} /></g>
      <g transform={`translate(${-2 * s} ${-14 * s})`}><Pixels sp={SPRITES['👧']} s={s * 0.8} /></g>
    </g>
  );
}

/** عنصر بأسلوب المكعّبات، أو null إن لم يكن له رسم (فيُعرض الرمز العادي) */
// الحيوانات المرسومة بتفصيل أعلى تحلّ محل الرسوم البسيطة
for (const [e, h] of Object.entries(HD)) SPRITES[e] = G(h.k, h.layers.map(([c, r]) => [c ?? undefined, r]), h.pal);

export function blockyItem(e: string, s: number, hero: 'boy' | 'girl' = 'boy'): React.ReactNode | null {
  if (hasVoxel(e)) return <VoxelItem e={e} s={s} hero={hero} />;
  if (e.startsWith('🚴')) return <BikeRider s={s} />;
  const f = FACES[e];
  if (f) {
    const key = hero + f[0] + f[1];
    if (!heroCache.has(key)) heroCache.set(key, person(hero, f[0], f[1]));
    return <Pixels sp={heroCache.get(key)!} s={s} />;
  }
  const sp = SPRITES[e];
  return sp ? <Pixels sp={sp} s={s} /> : null;
}

// ===== الخلفيات =====

function SkyB({ c }: { c: string[] }) {
  const h = 250 / c.length;
  return <>{c.map((f, i) => <rect key={i} y={i * h} width="400" height={h + 1} fill={f} />)}</>;
}

const SunB = ({ x = 320, y = 22, c = '#FFE066', c2 = '#FFF3A3' }) => (
  <g><rect x={x} y={y} width="44" height="44" fill={c} /><rect x={x + 9} y={y + 9} width="26" height="26" fill={c2} /></g>
);

const Place = ({ x, y, sp, s }: { x: number; y: number; sp: Sprite; s: number }) => <g transform={`translate(${x} ${y})`}><Pixels sp={sp} s={s} /></g>;

const SKY = ['#6EC6FF', '#82D0FF', '#97D9FF', '#ACE2FF', '#C1EAFF'];
const SUNSET = ['#FF8A65', '#FF9E7A', '#FFB38F', '#FFC8A5', '#FFDDBA'];
const NIGHT = ['#14213D', '#1B2A4A', '#24365C', '#2E426E', '#3A4F80'];
const GREY = ['#7D8597', '#8D95A6', '#9EA5B4', '#AFB5C2', '#C0C5D0'];
const PALE = ['#B8D4EA', '#C6DDEE', '#D4E6F2', '#E2EFF6', '#F0F7FA'];
const WARM = ['#FFC870', '#FFD38A', '#FFDEA3', '#FFE9BD', '#FFF4D6'];

const Stars = ({ n = 18, maxY = 140 }) => (
  <g>{Array.from({ length: n }, (_, i) => (
    <rect key={i} x={(i * 71) % 400} y={(i * 29) % maxY + 8} width={i % 3 ? 3 : 5} height={i % 3 ? 3 : 5} fill="#FFF8D6" className="twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />
  ))}</g>
);
const MoonB = ({ x = 320, y = 26 }) => (
  <g><rect x={x} y={y} width="36" height="36" fill="#FFF3B0" /><rect x={x + 6} y={y + 6} width="8" height="8" fill="#F1E08A" /><rect x={x + 20} y={y + 20} width="6" height="6" fill="#F1E08A" /></g>
);

export function BlockyBackground({ bg }: { bg: Bg }): React.ReactNode {
  const kit = new BlockKit();
  const gr = (top: number, o: Parameters<typeof groundBlocks>[2] = {}) => groundBlocks(kit, top, o);
  const tree = (x: number, y: number, t?: number, leaf?: string) => treeBlocks(kit, x, y, t, leaf);
  const cloud = (x: number, y: number, t?: number, w?: number, dark?: boolean) => cloudBlocks(kit, x, y, t, w, dark);
  const room = (wall: string, floor: string, y: number) => (
    <>{wallBlocks(kit, wall, 0, 0, 400, y)}{floorBlocks(kit, floor, y)}<rect y={y - 3} width="400" height="4" fill="#000" opacity="0.18" /></>
  );
  const frame = (x: number, y: number, w: number, h: number, inner: React.ReactNode, c = '#5A3A1A') => (
    <g><rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} fill={c} /><rect x={x - 5} y={y + h} width={w + 10} height="5" fill="#000" opacity="0.2" />{inner}</g>
  );
  const inner = (() => {
    switch (bg) {
      case 'home':
        return (
          <>
            {room('plank', plankType('floorDark', '#8B5A2B', '#7E5025', '#5A3718'), 185)}
            {frame(30, 40, 60, 46, <>{[[30, 40], [60, 40], [30, 63], [60, 63]].map(([x, y]) => <rect key={x + '-' + y} x={x + 1} y={y + 1} width="28" height="21" fill="#9ED8FF" />)}<rect x="34" y="44" width="8" height="5" fill="#fff" /><rect x="64" y="44" width="8" height="5" fill="#fff" /></>)}
            {frame(322, 38, 48, 38, <><rect x="322" y="38" width="48" height="38" fill="#BDEFFF" /><rect x="322" y="62" width="48" height="14" fill="#3F8EFC" /><Place x={346} y={60} sp={DUCK} s={0.38} /></>)}
          </>
        );
      case 'garden':
        return (
          <>
            <SkyB c={SKY} /><SunB />{cloud(50, 60, 11, 7)}{cloud(210, 40, 9, 6)}
            {gr(172)}
            {tree(48, 182, 15)}{tree(366, 186, 12, 'leafPink')}
            <Place x={90} y={196} sp={SPRITES['🌷']} s={0.5} /><Place x={140} y={202} sp={SPRITES['🌼']} s={0.5} /><Place x={320} y={198} sp={SPRITES['🌸']} s={0.5} />
          </>
        );
      case 'park':
        return (
          <>
            <SkyB c={SKY} /><SunB x={40} />{cloud(250, 50, 11, 7)}
            {gr(160)}
            {kit.set(Array.from({ length: 18 }, (_, x) => [x, 0, 0, 'path'] as [number, number, number, string]), -12, 236, 25, 'pathrow', ['t', 'f'])}
            {tree(360, 172, 15)}{tree(46, 176, 12)}
          </>
        );
      case 'pond':
        return (
          <>
            <SkyB c={SKY} /><SunB />{cloud(70, 55, 11, 7)}
            {gr(150)}
            {waterBlocks(kit, 90, 340, 176, 3, 2)}
            {[80, 352].map((x) => (
              <g key={x}><rect x={x} y="140" width="3" height="40" fill="#2D7D3A" /><rect x={x - 2} y="128" width="7" height="15" fill="#8B5A2B" /><rect x={x + 6} y="155" width="3" height="25" fill="#3FA34D" /></g>
            ))}
          </>
        );
      case 'beach':
        return (
          <>
            <SkyB c={SKY} /><SunB />{cloud(40, 55, 10, 7)}
            {waterBlocks(kit, -25, 450, 110, 4, 3)}
            {gr(196, { surface: 'sand', under: 'sand', depth: 2 })}
            <rect y="194" width="400" height="4" fill="#FFFFFF" opacity="0.8" className="bl-shimmer" />
          </>
        );
      case 'rain':
        return (
          <>
            <SkyB c={GREY} />
            {cloud(10, 50, 14, 7, true)}{cloud(160, 38, 15, 8, true)}{cloud(310, 56, 12, 6, true)}
            {gr(198)}
            {kit.set([0, 1, 2, 3].map((x) => [x, 0, 0, 'water'] as [number, number, number, string]), 262, 238, 25, 'puddle', ['t'])}
            <g className="rain" fill="#E0F0FF">
              {Array.from({ length: 30 }, (_, i) => <rect key={i} x={(i * 53) % 400} y={70 + ((i * 37) % 130)} width="2" height="9" />)}
            </g>
          </>
        );
      case 'street':
        return (
          <>
            <SkyB c={SKY} />{cloud(250, 45, 11, 7)}
            {[[0, 4, 'redBrick'], [78, 5, woolType('wYel', '#F2CC8F')], [288, 4, woolType('wGrn', '#81B29A')], [350, 3, 'redBrick']].map(([x, h, c], i) => (
              <g key={i}>
                {kit.set(Array.from({ length: 3 * (h as number) * 2 }, (_, k) => [k % 3, Math.floor(k / 3) % (h as number), Math.floor(k / (3 * (h as number))), c as string] as [number, number, number, string]), x as number, 176, 20, 'h' + i)}
                {Array.from({ length: (h as number) - 1 }, (_, r) => [0, 1].map((cl) => (
                  <rect key={r + '-' + cl} x={(x as number) + 8 + cl * 26} y={176 - 20 * (h as number) + 10 + r * 20} width="12" height="12" fill="#FFF3B0" stroke="#5A3A1A" strokeWidth="2" />
                )))}
              </g>
            ))}
            {gr(178, { surface: 'kerb', under: 'road', depth: 2 })}
            {[20, 120, 220, 320].map((x) => <rect key={x} x={x} y="226" width="50" height="6" fill="#fff" />)}
          </>
        );
      case 'farm':
        return (
          <>
            <SkyB c={SKY} /><SunB x={40} />{cloud(200, 50, 11, 7)}
            {gr(150)}
            {kit.set((() => { const b: [number, number, number, string][] = []; for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 2; z++) b.push([x, y, z, 'barn']); for (let x = 0; x < 4; x++) for (let z = 0; z < 2; z++) b.push([x, 3, z, 'roof']); for (let x = 1; x < 3; x++) for (let z = 0; z < 2; z++) b.push([x, 4, z, 'roof']); return b; })(), 290, 170, 20, 'barn')}
            <rect x="315" y="128" width="30" height="42" fill="#FFFFFF" /><rect x="319" y="132" width="22" height="38" fill="#7A0A12" />
            {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 28 + 4} y="140" width="6" height="36" fill="#C08552" />)}
            <rect x="0" y="148" width="240" height="5" fill="#C08552" /><rect x="0" y="162" width="240" height="5" fill="#C08552" />
          </>
        );
      case 'school':
        return (
          <>
            {room(plankType('wallMint', '#DDEFD0', '#D3E8C4', '#B9D3A6'), plankType('floorTan', '#C49A6C', '#B88E60', '#8F6A42'), 195)}
            {frame(74, 30, 252, 88, <><rect x="74" y="30" width="252" height="88" fill="#2D6A4F" /><text x="200" y="88" textAnchor="middle" fill="#fff" fontSize="34" className="chalk">أ ب ت ث</text></>, '#6E4420')}
            <rect x="74" y="118" width="252" height="6" fill="#A97F52" />
            <Place x={30} y={60} sp={SPRITES['@window']} s={0.9} /><Place x={370} y={60} sp={SPRITES['@window']} s={0.9} />
          </>
        );
      case 'library':
        return (
          <>
            {room(plankType('wallCream', '#F3E3C3', '#EBD8B2', '#CDB68C'), plankType('floorRed', '#A0522D', '#944A28', '#6B3319'), 200)}
            {[10, 290].map((x) => (
              <g key={x} transform={`translate(${x} 20)`}>
                <rect width="100" height="180" fill="#6E4420" /><rect width="100" height="4" fill="#8B5A2B" />
                {[0, 1, 2, 3].map((r) => (
                  <g key={r}>
                    <rect x="5" y={r * 44 + 40} width="90" height="5" fill="#4A2C12" />
                    {Array.from({ length: 7 }, (_, i) => <g key={i}><rect x={8 + i * 12.5} y={r * 44 + 8 + (i % 3) * 4} width="10" height={32 - (i % 3) * 4} fill={['#E63946', '#457B9D', '#F4A261', '#2A9D8F', '#9B5DE5', '#FFB703', '#06D6A0'][(i + r) % 7]} /><rect x={8 + i * 12.5} y={r * 44 + 14 + (i % 3) * 4} width="10" height="3" fill="#000" opacity="0.2" /></g>)}
                  </g>
                ))}
              </g>
            ))}
            <Place x={200} y={70} sp={SPRITES['@window']} s={1.4} />
          </>
        );
      case 'night':
        return (
          <>
            {room(plankType('wallNight', '#2B2F55', '#262A4E', '#1A1D3C'), plankType('floorNight', '#4A3F6B', '#433963', '#2E2748'), 195)}
            {frame(148, 28, 104, 74, <><rect x="148" y="28" width="104" height="74" fill="#14213D" /><g transform="translate(-40 0)"><Stars n={8} maxY={60} /></g><rect x="225" y="38" width="18" height="18" fill="#FFF3B0" /></>, '#1E2243')}
            {kit.set((() => { const b: [number, number, number, string][] = []; for (let x = 0; x < 13; x++) for (let z = 0; z < 2; z++) b.push([x, 0, z, x < 3 ? 'white' : woolType('wBed', '#7B6FA5')]); return b; })(), 50, 200, 24, 'bed')}
          </>
        );
      case 'field':
        return (
          <>
            <SkyB c={WARM} /><SunB x={40} y={20} />{cloud(200, 50, 11, 7)}
            {gr(162, { surface: 'farm' })}
            {Array.from({ length: 20 }, (_, i) => (
              <g key={i} className="bl-sway" style={{ animationDelay: `${(i % 4) * 0.3}s` }}>
                <rect x={i * 20 + 6} y={136} width="3" height="32" fill="#B08900" />
                <rect x={i * 20 + 4} y={126} width="7" height="12" fill="#E9C46A" /><rect x={i * 20 + 4} y={126} width="3" height="4" fill="#F6DD8B" />
              </g>
            ))}
          </>
        );
      case 'winter':
        return (
          <>
            <SkyB c={PALE} />{cloud(30, 50, 11, 7)}{cloud(240, 62, 12, 7)}
            {gr(170, { surface: 'snow' })}
            {tree(360, 182, 13, 'snowLeaf')}
            <g className="snow" fill="#fff">{Array.from({ length: 26 }, (_, i) => <rect key={i} x={(i * 47) % 400} y={(i * 31) % 160} width="4" height="4" />)}</g>
          </>
        );
      case 'sky':
        return (
          <>
            <SkyB c={SKY} /><SunB x={30} y={30} />{cloud(240, 80, 15, 8)}{cloud(100, 140, 11, 6)}
            {gr(222, { depth: 2 })}
          </>
        );
      case 'sunset':
        return (
          <>
            <SkyB c={SUNSET} />
            <rect x="170" y="130" width="60" height="45" fill="#FFB74D" /><rect x="180" y="140" width="40" height="35" fill="#FFD180" />
            {gr(172)}
            {tree(44, 184, 13)}{tree(360, 184, 13)}
          </>
        );
      case 'desert':
        return (
          <>
            <SkyB c={SKY} /><SunB />{cloud(60, 60, 9, 6)}
            {kit.set((() => { const b: [number, number, number, string][] = []; for (let x = 0; x < 7; x++) b.push([x, 0, 0, 'dune']); for (let x = 1; x < 5; x++) b.push([x, 1, 0, 'dune']); return b; })(), 0, 168, 22, 'dn1')}
            {kit.set((() => { const b: [number, number, number, string][] = []; for (let x = 0; x < 7; x++) b.push([x, 0, 0, 'dune']); for (let x = 2; x < 6; x++) b.push([x, 1, 0, 'dune']); return b; })(), 250, 170, 22, 'dn2')}
            {gr(166, { surface: 'dune', under: 'dune' })}
            {palmBlocks(kit, 360, 182)}
          </>
        );
      case 'camp':
        return (
          <>
            <SkyB c={NIGHT} /><Stars n={26} maxY={120} /><MoonB />
            <rect x="0" y="150" width="150" height="22" fill="#3B3355" /><rect x="260" y="145" width="140" height="27" fill="#3B3355" />
            {gr(168, { surface: 'camp', under: 'camp' })}
            <rect x="0" y="0" width="400" height="250" fill="#FF9E40" opacity="0.06" />
          </>
        );
    }
  })();
  return <g shapeRendering="crispEdges">{kit.defs()}{inner}</g>;
}
