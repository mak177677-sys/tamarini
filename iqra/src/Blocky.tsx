import type React from 'react';
import type { Bg } from './stories';

// أسلوب «المكعّبات»: شخصيات وخلفيات مرسومة بمربعات (بكسل) بتصميم خاص بالتطبيق

type R = [number, number, number, number, string]; // x, y, عرض, ارتفاع, لون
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

// ألوان
const SKIN = '#E8B07D', SKIN2 = '#D49A66', WHITE = '#FFFFFF', WHITE2 = '#E3E3E3';
const YEL = '#FFD23F', YEL2 = '#F4C430', YEL3 = '#E0A800', ORANGE = '#FF8C1A';
const LEAF = '#3FA34D', LEAF2 = '#2D7D3A', LEAF3 = '#5CC25F', WOOD = '#8B5A2B', WOOD2 = '#6E4420';
const WATER = '#3F8EFC', WATER2 = '#6FB1FF';

// بدر: ولد بثوب أبيض وغترة حمراء وعقال
const head: R[] = [
  [1, 0, 10, 2, WHITE], [3, 0, 1, 1, '#E63946'], [5, 0, 1, 1, '#E63946'], [7, 0, 1, 1, '#E63946'], [9, 0, 1, 1, '#E63946'],
  [2, 1, 1, 1, '#E63946'], [4, 1, 1, 1, '#E63946'], [6, 1, 1, 1, '#E63946'], [8, 1, 1, 1, '#E63946'],
  [1, 2, 10, 1, '#222'], // العقال
  [1, 3, 1, 7, WHITE2], [10, 3, 1, 7, WHITE2], // طرفا الغترة
  [2, 3, 8, 6, SKIN], [2, 8, 8, 1, SKIN2],
  [3, 4, 2, 1, '#6B4226'], [7, 4, 2, 1, '#6B4226'], // الحاجبان
];
const boyBody: R[] = [[2, 9, 8, 6, WHITE], [8, 9, 2, 6, WHITE2], [6, 9, 1, 2, '#D0D0D0']];

const BOY: Sprite = {
  w: 12, h: 17, k: 1.15,
  parts: [
    { c: 'bl-arm bl-arm-l', r: [[0, 9, 2, 5, '#F4F4F4'], [0, 14, 2, 1, SKIN]] },
    { c: 'bl-arm bl-arm-r', r: [[10, 9, 2, 5, WHITE2], [10, 14, 2, 1, SKIN2]] },
    { c: 'bl-leg bl-leg-l', r: [[3, 15, 2, 2, '#8D5524']] },
    { c: 'bl-leg bl-leg-r', r: [[7, 15, 2, 2, '#8D5524']] },
    { r: boyBody },
    { r: head },
    { c: 'bl-eyes', r: [[3, 5, 2, 1, WHITE], [4, 5, 1, 1, '#3B2A20'], [7, 5, 2, 1, WHITE], [7, 5, 1, 1, '#3B2A20']] },
    { c: 'bl-mouth', r: [[5, 7, 2, 1, '#9C4A3A']] },
  ],
};

// بدر يضحك: عينان مغمضتان وفم مفتوح ويدان مرفوعتان
const BOY_HAPPY: Sprite = {
  w: 12, h: 17, k: 1.15,
  parts: [
    { c: 'bl-cheer bl-arm-l', r: [[0, 4, 2, 6, '#F4F4F4'], [0, 3, 2, 1, SKIN]] },
    { c: 'bl-cheer bl-arm-r', r: [[10, 4, 2, 6, WHITE2], [10, 3, 2, 1, SKIN2]] },
    { r: [[3, 15, 2, 2, '#8D5524'], [7, 15, 2, 2, '#8D5524']] },
    { r: boyBody },
    { r: head },
    { r: [[3, 5, 2, 1, '#3B2A20'], [7, 5, 2, 1, '#3B2A20'], [2, 6, 1, 1, '#F28B82'], [9, 6, 1, 1, '#F28B82']] },
    { c: 'bl-mouth', r: [[4, 6, 4, 2, '#7A2E2E'], [5, 7, 2, 1, '#E76F51']] },
  ],
};

// البطة (تنظر إلى اليسار)
const DUCK: Sprite = {
  w: 14, h: 12, k: 0.95,
  parts: [
    { c: 'bl-leg bl-leg-l bl-duck-leg', r: [[5, 10, 1, 2, ORANGE], [4, 11, 1, 1, ORANGE]] },
    { c: 'bl-leg bl-leg-r bl-duck-leg', r: [[9, 10, 1, 2, ORANGE], [8, 11, 1, 1, ORANGE]] },
    {
      r: [
        [11, 4, 2, 2, YEL], [12, 3, 2, 2, YEL],
        [3, 5, 10, 5, YEL], [3, 9, 10, 1, YEL3],
        [2, 0, 5, 6, YEL], [6, 0, 1, 5, YEL2],
        [3, 2, 1, 1, '#222'], [0, 3, 2, 1, ORANGE], [0, 4, 2, 1, '#E36414'],
      ],
    },
    { c: 'bl-wing', r: [[6, 6, 5, 2, YEL2], [7, 8, 4, 1, YEL3]] },
  ],
};

const TREE: Sprite = {
  w: 12, h: 16, k: 1,
  parts: [{
    r: [
      [5, 9, 2, 7, WOOD], [6, 9, 1, 7, WOOD2],
      [0, 0, 12, 9, LEAF], [0, 8, 12, 1, LEAF2],
      [1, 1, 2, 1, LEAF3], [5, 0, 2, 1, LEAF3], [8, 2, 2, 1, LEAF3], [2, 4, 1, 1, LEAF3],
      [3, 2, 1, 1, LEAF2], [9, 5, 2, 1, LEAF2], [6, 4, 1, 2, LEAF2], [1, 6, 2, 1, LEAF2], [4, 6, 1, 1, LEAF2],
      [10, 0, 2, 1, LEAF2], [0, 3, 1, 1, LEAF2],
    ],
  }],
};

const FLOWER: Sprite = {
  w: 5, h: 9, k: 0.8,
  parts: [{ r: [[2, 3, 1, 6, LEAF2], [3, 6, 1, 1, LEAF], [1, 5, 1, 1, LEAF], [1, 0, 3, 3, '#FF5DA2'], [0, 1, 5, 1, '#FF5DA2'], [2, 1, 1, 1, YEL]] }],
};

const DROP: Sprite = {
  w: 4, h: 6, k: 0.7,
  parts: [{ r: [[1, 0, 2, 2, '#4CC9F0'], [0, 2, 4, 3, '#4CC9F0'], [1, 5, 2, 1, '#2FA7D4'], [1, 2, 1, 1, '#BDEFFF']] }],
};

const SPLASH: Sprite = {
  w: 8, h: 6, k: 0.8,
  parts: [{ r: [[0, 3, 2, 2, '#4CC9F0'], [3, 0, 2, 2, WATER2], [6, 2, 2, 2, '#4CC9F0'], [2, 5, 1, 1, WATER2], [5, 5, 1, 1, '#4CC9F0']] }],
};

const BUBBLE: Sprite = {
  w: 6, h: 6, k: 0.45,
  parts: [{ r: [[1, 1, 4, 4, 'rgba(224,247,255,0.45)'], [1, 0, 4, 1, WHITE], [0, 1, 1, 4, WHITE], [5, 1, 1, 4, WHITE], [1, 5, 4, 1, WHITE], [1, 1, 1, 1, WHITE]] }],
};

const SPRITES: Record<string, Sprite> = {
  '👦': BOY, '😄': BOY_HAPPY, '🦆': DUCK, '🌳': TREE, '🌷': FLOWER, '💧': DROP, '💦': SPLASH, '@bubble': BUBBLE,
};

/** عنصر بأسلوب المكعّبات، أو null إن لم يكن له رسم بعد (فيُعرض الرمز العادي) */
export function blockyItem(e: string, s: number): React.ReactNode | null {
  const sp = SPRITES[e];
  return sp ? <Pixels sp={sp} s={s} /> : null;
}

// ===== الخلفيات =====

// رقم شبه عشوائي ثابت لتوزيع النقوش على المكعبات
const rnd = (n: number) => ((n * 9301 + 49297) % 233280) / 233280;

const T = 25; // حجم المكعب

function SkyB({ c }: { c: string[] }) {
  const h = 250 / c.length;
  return <>{c.map((f, i) => <rect key={i} y={i * h} width="400" height={h + 1} fill={f} />)}</>;
}

const SunB = ({ x = 320, y = 22 }) => (
  <g><rect x={x} y={y} width="44" height="44" fill="#FFE066" /><rect x={x + 9} y={y + 9} width="26" height="26" fill="#FFF3A3" /></g>
);

const CloudB = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g className="cloud" fill="#fff">
      <rect x="0" y="10" width="80" height="16" /><rect x="15" y="0" width="40" height="12" />
      <rect x="0" y="22" width="80" height="4" fill="#E6F0FA" />
    </g>
  </g>
);

/** صف من مكعبات العشب ثم التراب تحته */
function Ground({ y, from = 0, to = 400 }: { y: number; from?: number; to?: number }) {
  const cols = [];
  for (let x = from, i = 0; x < to; x += T, i++) {
    const r = [] as React.ReactNode[];
    r.push(<rect key="d" x={x} y={y} width={T} height={250 - y} fill="#8B5A2B" />);
    for (let k = 0; k < 6; k++) {
      const sx = x + Math.floor(rnd(i * 7 + k) * 5) * 5, sy = y + 12 + Math.floor(rnd(i * 13 + k * 3) * 14) * 5;
      if (sy < 245) r.push(<rect key={'s' + k} x={sx} y={sy} width="5" height="5" fill={k % 2 ? '#6E4420' : '#A0703D'} />);
    }
    r.push(<rect key="g" x={x} y={y} width={T} height="8" fill="#5DBB46" />);
    r.push(<rect key="g2" x={x + Math.floor(rnd(i) * 4) * 5} y={y + 8} width="5" height="5" fill="#5DBB46" />);
    r.push(<rect key="g3" x={x} y={y} width={T} height="3" fill="#7BD35F" />);
    r.push(<rect key="ln" x={x + T - 1} y={y} width="1" height={250 - y} fill="#000" opacity="0.08" />);
    cols.push(<g key={i}>{r}</g>);
  }
  return <>{cols}</>;
}

/** مكعبات ماء بلمعان متحرّك */
function Water({ rows }: { rows: [number, number, number][] }) {
  return (
    <>
      {rows.map(([y, x1, x2], j) => <rect key={j} x={x1} y={y} width={x2 - x1} height={T} fill={WATER} />)}
      <g className="bl-shimmer" fill={WATER2}>
        {rows.flatMap(([y, x1, x2], j) =>
          Array.from({ length: Math.floor((x2 - x1) / 50) }, (_, i) => (
            <rect key={j + '-' + i} x={x1 + 10 + i * 50 + (j % 2) * 20} y={y + 8 + (i % 2) * 6} width="15" height="4" style={{ animationDelay: `${(i + j) * 0.3}s` }} />
          )),
        )}
      </g>
    </>
  );
}

const TreeBg = ({ x, y, s }: { x: number; y: number; s: number }) => <g transform={`translate(${x} ${y})`}><Pixels sp={TREE} s={s} /></g>;
const FlowerBg = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}><Pixels sp={FLOWER} s={0.5} /></g>;

const SKY = ['#6EC6FF', '#82D0FF', '#97D9FF', '#ACE2FF', '#C1EAFF'];

export function BlockyBackground({ bg }: { bg: Bg }): React.ReactNode | null {
  switch (bg) {
    case 'home':
      return (
        <g shapeRendering="crispEdges">
          {Array.from({ length: 8 }, (_, r) => (
            <g key={r}>
              <rect y={r * T} width="400" height={T} fill={r % 2 ? '#C8915A' : '#BF8650'} />
              <rect y={r * T + T - 2} width="400" height="2" fill="#A86F3C" />
              {[0, 1, 2].map((k) => <rect key={k} x={((r * 70 + k * 140) % 400)} y={r * T} width="2" height={T} fill="#A86F3C" />)}
            </g>
          ))}
          <rect y="185" width="400" height="65" fill={WOOD} />
          {[0, 1, 2].map((r) => <rect key={r} y={185 + r * 22} width="400" height="2" fill={WOOD2} />)}
          {Array.from({ length: 6 }, (_, i) => <rect key={i} x={i * 70 + (i % 2) * 30} y={187} width="2" height="63" fill={WOOD2} />)}
          <rect y="183" width="400" height="4" fill="#5A3A1A" />
          {/* نافذة */}
          <rect x="26" y="36" width="68" height="54" fill={WOOD2} />
          <rect x="32" y="42" width="26" height="20" fill="#9ED8FF" /><rect x="62" y="42" width="26" height="20" fill="#9ED8FF" />
          <rect x="32" y="66" width="26" height="18" fill="#9ED8FF" /><rect x="62" y="66" width="26" height="18" fill="#9ED8FF" />
          <rect x="36" y="46" width="6" height="4" fill="#fff" /><rect x="66" y="46" width="6" height="4" fill="#fff" />
          {/* لوحة فيها بطة صغيرة */}
          <rect x="318" y="34" width="56" height="46" fill="#5A3A1A" /><rect x="323" y="39" width="46" height="36" fill="#BDEFFF" />
          <rect x="323" y="63" width="46" height="12" fill={WATER} />
          <g transform="translate(346 58)"><Pixels sp={DUCK} s={0.4} /></g>
        </g>
      );
    case 'garden':
      return (
        <g shapeRendering="crispEdges">
          <SkyB c={SKY} /><SunB /><CloudB x={60} y={35} /><CloudB x={200} y={20} s={0.7} />
          <Ground y={175} />
          <TreeBg x={40} y={120} s={2} /><TreeBg x={365} y={135} s={1.5} />
          <FlowerBg x={70} y={192} /><FlowerBg x={130} y={198} /><FlowerBg x={330} y={194} />
        </g>
      );
    case 'pond':
      return (
        <g shapeRendering="crispEdges">
          <SkyB c={SKY} /><SunB /><CloudB x={80} y={30} />
          <Ground y={150} />
          <Water rows={[[165, 100, 350], [190, 75, 375], [215, 100, 350]]} />
          <rect x="100" y="163" width="250" height="3" fill="#9FD3FF" />
          {/* قصب */}
          {[90, 352].map((x) => (
            <g key={x}><rect x={x} y="130" width="3" height="35" fill={LEAF2} /><rect x={x - 2} y="120" width="7" height="14" fill={WOOD} /><rect x={x + 6} y="145" width="3" height="20" fill={LEAF} /></g>
          ))}
        </g>
      );
    default:
      return null;
  }
}
