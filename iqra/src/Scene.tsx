import type React from 'react';
import type { Bg, Item } from './stories';
import { BlockyBackground, blockyItem } from './Blocky';

// خلفيات مرسومة بـ SVG وعناصر (رموز تعبيرية أو رسوم خاصة) موضوعة فوقها

const Sky = ({ top, bottom }: { top: string; bottom: string }) => (
  <>
    <defs>
      <linearGradient id={`sky-${top.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect width="400" height="250" fill={`url(#sky-${top.slice(1)})`} />
  </>
);

const Cloud = ({ x, y, s = 1, c = '#fff' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g fill={c} className="cloud">
      <ellipse cx="0" cy="0" rx="26" ry="13" />
      <ellipse cx="-18" cy="4" rx="16" ry="10" />
      <ellipse cx="20" cy="5" rx="18" ry="10" />
    </g>
  </g>
);

const Hill = ({ c, d }: { c: string; d: string }) => <path d={d} fill={c} />;

const Grass = ({ y = 170, c1 = '#8BD46E', c2 = '#6CBF4F' }) => (
  <>
    <Hill c={c1} d={`M0 ${y} C 80 ${y - 25} 160 ${y + 10} 240 ${y - 10} S 360 ${y - 20} 400 ${y} V250 H0 Z`} />
    <rect y={y + 20} width="400" height={250 - y} fill={c2} />
  </>
);

const Sun = ({ x = 340, y = 45 }) => (
  <g>
    <circle cx={x} cy={y} r="30" fill="#FFE27A" opacity="0.5" />
    <circle cx={x} cy={y} r="20" fill="#FFD23F" />
  </g>
);

const Tree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-5" y="0" width="10" height="34" rx="3" fill="#9C6644" />
    <circle cx="0" cy="-8" r="22" fill="#52B788" />
    <circle cx="-14" cy="2" r="14" fill="#40916C" />
    <circle cx="14" cy="2" r="14" fill="#40916C" />
  </g>
);

function Background({ bg }: { bg: Bg }) {
  switch (bg) {
    case 'home':
      return (
        <>
          <rect width="400" height="250" fill="#FFF3D6" />
          <rect width="400" height="185" fill="#FCE1B6" />
          {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 48 + 10} y="0" width="20" height="185" fill="#F9D79F" opacity="0.5" />)}
          <rect y="185" width="400" height="65" fill="#D9A066" />
          <rect y="185" width="400" height="6" fill="#B5793F" />
          <rect x="30" y="40" width="60" height="45" rx="4" fill="#fff" stroke="#B5793F" strokeWidth="4" />
          <path d="M40 75 L55 55 L65 68 L72 60 L82 75 Z" fill="#74C69D" />
          <circle cx="345" cy="55" r="18" fill="#fff" stroke="#B5793F" strokeWidth="3" />
          <path d="M345 55 V45 M345 55 L352 59" stroke="#333" strokeWidth="2" />
        </>
      );
    case 'garden':
      return (<><Sky top="#8ED1FC" bottom="#DFF4FF" /><Sun /><Cloud x={90} y={45} /><Cloud x={220} y={30} s={0.8} /><Grass /><Tree x={40} y={140} s={0.9} /><Tree x={370} y={150} s={0.7} />
        {[60, 130, 330].map((x, i) => <g key={i} transform={`translate(${x} ${225 - i * 4})`}><circle r="5" fill={['#FF6B6B', '#FFD166', '#C77DFF'][i]} /><circle r="2" fill="#fff" /></g>)}</>);
    case 'park':
      return (<><Sky top="#9BD8FF" bottom="#E8F7FF" /><Sun x={60} /><Cloud x={300} y={40} /><Grass y={160} /><Tree x={350} y={125} /><Tree x={45} y={135} s={0.8} />
        <path d="M0 230 Q200 200 400 235" stroke="#E9C46A" strokeWidth="18" fill="none" opacity="0.8" /></>);
    case 'pond':
      return (<><Sky top="#A0E1FF" bottom="#E6F8FF" /><Sun /><Cloud x={110} y={40} /><Grass y={150} />
        <ellipse cx="220" cy="195" rx="150" ry="42" fill="#4CC9F0" /><ellipse cx="220" cy="190" rx="130" ry="32" fill="#72DDF7" />
        <path d="M130 190 q10 -5 20 0 M250 205 q10 -5 20 0 M200 180 q10 -5 20 0" stroke="#fff" strokeWidth="2" fill="none" className="wave" />
        <g fill="#2D6A4F">{[95, 345].map((x) => <rect key={x} x={x} y="150" width="3" height="40" />)}</g>
        {[95, 345].map((x) => <ellipse key={x} cx={x + 1.5} cy="150" rx="4" ry="9" fill="#7F5539" />)}</>);
    case 'beach':
      return (<><Sky top="#7FD3FF" bottom="#D8F3FF" /><Sun /><Cloud x={80} y={40} s={0.9} />
        <rect y="95" width="400" height="110" fill="#3FA7D6" /><rect y="95" width="400" height="10" fill="#5BC0EB" />
        <path d="M0 130 q20 -6 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#A9E5FF" strokeWidth="3" fill="none" className="wave" />
        <path d="M0 200 C 100 180 250 210 400 185 V250 H0 Z" fill="#F6D7A7" />
        <path d="M0 200 C 100 180 250 210 400 185" stroke="#fff" strokeWidth="4" fill="none" opacity="0.8" /></>);
    case 'rain':
      return (<><Sky top="#8D99AE" bottom="#C9D1DC" /><Cloud x={80} y={30} s={1.4} c="#6C757D" /><Cloud x={220} y={25} s={1.6} c="#7D8590" /><Cloud x={350} y={35} s={1.2} c="#6C757D" />
        <rect y="200" width="400" height="50" fill="#6C757D" /><rect y="198" width="400" height="4" fill="#ADB5BD" />
        <ellipse cx="300" cy="225" rx="50" ry="8" fill="#A9C4DD" />
        <g className="rain" stroke="#E0F0FF" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 28 }, (_, i) => <line key={i} x1={(i * 53) % 400} y1={50 + ((i * 37) % 140)} x2={(i * 53) % 400 - 4} y2={60 + ((i * 37) % 140)} />)}
        </g></>);
    case 'street':
      return (<><Sky top="#A7C7E7" bottom="#E3EEF8" /><Cloud x={300} y={40} />
        {[[10, 70, '#E07A5F'], [80, 95, '#F2CC8F'], [300, 80, '#81B29A'], [360, 60, '#E07A5F']].map(([x, h, c], i) => (
          <g key={i}><rect x={x as number} y={180 - (h as number)} width="60" height={h as number} fill={c as string} />
            {[0, 1].map((r) => <rect key={r} x={(x as number) + 12} y={190 - (h as number) + r * 30} width="14" height="14" fill="#FFF3B0" />)}</g>))}
        <rect y="180" width="400" height="70" fill="#5C677D" /><rect y="178" width="400" height="8" fill="#ADB5BD" />
        {[30, 130, 230, 330].map((x) => <rect key={x} x={x} y="222" width="45" height="5" fill="#fff" />)}</>);
    case 'farm':
      return (<><Sky top="#8FD3FE" bottom="#E3F6FF" /><Sun x={60} /><Cloud x={250} y={40} /><Grass y={150} c1="#A7D676" c2="#8CC15A" />
        <g transform="translate(320 95)"><rect x="-35" y="0" width="70" height="60" fill="#D62828" /><path d="M-42 2 L0 -30 L42 2 Z" fill="#9D0208" />
          <rect x="-12" y="25" width="24" height="35" fill="#fff" /><path d="M-12 25 L12 60 M12 25 L-12 60" stroke="#D62828" strokeWidth="3" /></g>
        <g stroke="#C08552" strokeWidth="5">{Array.from({ length: 8 }, (_, i) => <line key={i} x1={i * 30 + 5} y1="150" x2={i * 30 + 5} y2="185" />)}
          <line x1="0" y1="160" x2="220" y2="160" /><line x1="0" y1="175" x2="220" y2="175" /></g></>);
    case 'school':
      return (<><rect width="400" height="250" fill="#E9F5DB" /><rect y="195" width="400" height="55" fill="#CFAE84" />
        <rect x="70" y="25" width="260" height="95" rx="6" fill="#2D6A4F" stroke="#8D5B3E" strokeWidth="8" />
        <text x="200" y="85" textAnchor="middle" fill="#fff" fontSize="34" className="chalk">أ ب ت ث</text>
        <rect x="20" y="40" width="30" height="40" fill="#fff" stroke="#999" /><rect x="350" y="40" width="30" height="40" fill="#fff" stroke="#999" /></>);
    case 'library':
      return (<><rect width="400" height="250" fill="#F3E3C3" /><rect y="200" width="400" height="50" fill="#A0522D" />
        {[0, 1].map((side) => (
          <g key={side} transform={`translate(${side ? 290 : 10} 20)`}>
            <rect width="100" height="180" fill="#8B5A2B" />
            {[0, 1, 2, 3].map((r) => (
              <g key={r}><rect x="5" y={r * 44 + 40} width="90" height="5" fill="#5E3A1A" />
                {Array.from({ length: 7 }, (_, i) => <rect key={i} x={8 + i * 12.5} y={r * 44 + 8 + (i % 3) * 3} width="10" height={32 - (i % 3) * 3} fill={['#E63946', '#457B9D', '#F4A261', '#2A9D8F', '#9B5DE5', '#FFB703', '#06D6A0'][(i + r) % 7]} />)}</g>))}
          </g>))}
        <rect x="150" y="40" width="100" height="70" rx="50" fill="#BDE0FE" stroke="#8B5A2B" strokeWidth="6" /></>);
    case 'night':
      return (<><Sky top="#1B2A4A" bottom="#3E4C7A" />
        {Array.from({ length: 20 }, (_, i) => <circle key={i} cx={(i * 71) % 400} cy={(i * 29) % 140 + 8} r={i % 3 === 0 ? 1.8 : 1.1} fill="#FFF" className="twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />)}
        <circle cx="330" cy="50" r="22" fill="#FFF3B0" /><circle cx="340" cy="44" r="20" fill="#2B3A62" />
        <rect y="200" width="400" height="50" fill="#5A4E7C" /><rect x="40" y="185" width="320" height="25" rx="10" fill="#7B6FA5" /></>);
    case 'field':
      return (<><Sky top="#FFD580" bottom="#FFF4D6" /><Cloud x={120} y={40} />
        <path d="M0 160 C 100 140 300 170 400 150 V250 H0 Z" fill="#E9C46A" /><path d="M0 195 C 120 180 280 205 400 190 V250 H0 Z" fill="#D4A373" />
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${i * 30 + 8} 175 q3 -18 0 -30`} stroke="#B08900" strokeWidth="2" fill="none" />)}</>);
    case 'winter':
      return (<><Sky top="#BFD7EA" bottom="#EEF6FB" /><Cloud x={100} y={35} c="#F8F9FA" /><Cloud x={290} y={45} s={1.2} c="#F8F9FA" />
        <path d="M0 170 C 120 150 260 180 400 160 V250 H0 Z" fill="#FFFFFF" /><path d="M0 210 C 120 200 260 215 400 205 V250 H0 Z" fill="#E8F1F8" />
        <g className="snow" fill="#fff">{Array.from({ length: 24 }, (_, i) => <circle key={i} cx={(i * 47) % 400} cy={(i * 31) % 160} r="2.5" />)}</g></>);
    case 'sky':
      return (<><Sky top="#5DADE2" bottom="#D6EAF8" /><Sun x={60} y={50} /><Cloud x={300} y={60} s={1.3} /><Cloud x={160} y={110} s={0.9} />
        <path d="M0 230 C 100 215 300 240 400 225 V250 H0 Z" fill="#8BD46E" /></>);
    case 'desert':
      return (<><Sky top="#8ED1FC" bottom="#FFF1D6" /><Sun /><path d="M0 170 C 90 140 200 180 400 160 V250 H0 Z" fill="#EBC17E" /><path d="M0 205 C 120 190 280 215 400 200 V250 H0 Z" fill="#E0A960" /></>);
    case 'camp':
      return (<><Sky top="#14213D" bottom="#3A4F80" />
        {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={(i * 71) % 400} cy={(i * 29) % 120 + 8} r={i % 3 === 0 ? 1.8 : 1.1} fill="#FFF" className="twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} />)}
        <circle cx="330" cy="45" r="20" fill="#FFF3B0" /><path d="M0 185 C 120 170 280 195 400 180 V250 H0 Z" fill="#8A6F4D" /></>);
    case 'sunset':
      return (<><Sky top="#FF9E80" bottom="#FFE0B2" /><circle cx="200" cy="170" r="45" fill="#FFB74D" /><Grass y={175} c1="#7CB518" c2="#5C8001" />
        <Tree x={40} y={150} s={0.8} /><Tree x={365} y={150} s={0.8} /></>);
  }
}

function Special({ id }: { id: string }) {
  if (id === '@leaves')
    return (
      <g>
        <path d="M0 -14 V-34" stroke="#2D6A4F" strokeWidth="3" />
        <ellipse cx="-9" cy="-36" rx="10" ry="5" fill="#52B788" transform="rotate(-25 -9 -36)" />
        <ellipse cx="9" cy="-36" rx="10" ry="5" fill="#52B788" transform="rotate(25 9 -36)" />
      </g>
    );
  if (id === '@pot' || id === '@sprout')
    return (
      <g>
        {id === '@sprout' && (
          <g className="sprout">
            <path d="M0 -14 V-34" stroke="#2D6A4F" strokeWidth="3" />
            <ellipse cx="-9" cy="-36" rx="10" ry="5" fill="#52B788" transform="rotate(-25 -9 -36)" />
            <ellipse cx="9" cy="-36" rx="10" ry="5" fill="#52B788" transform="rotate(25 9 -36)" />
          </g>
        )}
        <ellipse cx="0" cy="-14" rx="20" ry="5" fill="#6F4518" />
        <path d="M-22 -16 H22 L16 18 H-16 Z" fill="#E76F51" />
        <rect x="-24" y="-19" width="48" height="7" rx="3" fill="#F4A261" />
      </g>
    );
  // نافذة مرسومة (بدل رمز النافذة غير المتوفر في ويندوز 10)
  if (id === '@window')
    return (
      <g>
        <rect x="-30" y="-26" width="60" height="52" rx="3" fill="#BDE0FE" stroke="#9C6644" strokeWidth="6" />
        <path d="M0 -26 V26 M-30 0 H30" stroke="#9C6644" strokeWidth="4" />
        <path d="M-24 -20 L-12 -20 L-24 -8 Z M6 -20 L18 -20 L6 -8 Z" fill="#fff" opacity="0.7" />
        <rect x="-36" y="26" width="72" height="7" rx="2" fill="#B5793F" />
      </g>
    );
  if (id === '@rock')
    return <path d="M-26 14 C -28 -4 -14 -16 0 -14 C 16 -18 28 -2 26 14 Z" fill="#9A8C98" stroke="#6D6875" strokeWidth="2" />;
  if (id === '@bubble')
    return <circle r="8" fill="#E0F7FF" fillOpacity="0.5" stroke="#fff" strokeWidth="2" />;
  return null;
}

const PEOPLE = /^(👦|👧|👩|👨|👴|🧒|😄|😃|😊|😟|😶|🚴)/u;

/**
 * المشهد: خلفية + عناصر. لكل عنصر طبقات حركة متداخلة:
 * دخول (يظهر العنصر بقفزة أو ينزلق من جانب) ← انتقال من مكانه إلى «to» ← حركة متكرّرة (anim) ← قلب الاتجاه.
 */
export default function Scene({ bg, items, label, talking, blocky, hero }: { bg: Bg; items: Item[]; label?: string; talking?: boolean; blocky?: boolean; hero?: 'boy' | 'girl' }) {
  return (
    <svg className={`scene ${talking ? 'talking' : ''} ${blocky ? 'blocky' : ''}`} viewBox="0 0 400 250" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <g className="bgz">{blocky ? <BlockyBackground bg={bg} /> : <Background bg={bg} />}</g>
      {items.map(([e, x, y, s = 1, anim, fx = {}], i) => {
        const enter = fx.enter ?? 'pop';
        const inDelay = !fx.to && fx.delay ? fx.delay : i * 0.15;
        // الحركة المتكرّرة تبدأ بعد ظهور العنصر (والنموّ بعد ظهوره مباشرة)
        const animDelay = anim === 'grow' ? inDelay + 0.2 : inDelay + 0.5 + (i % 3) * 0.2;
        const move = fx.to
          ? ({ '--dx': `${fx.to[0] - x}px`, '--dy': `${fx.to[1] - y}px`, '--dur': `${fx.dur ?? 2.5}s`, '--dl': `${fx.delay ?? 0.6 + i * 0.15}s` } as React.CSSProperties)
          : undefined;
        const body = (blocky && blockyItem(e, s, hero)) || (e.startsWith('@') ? (
          <g transform={`scale(${s * 1.3})`}><Special id={e} /></g>
        ) : (
          <text fontSize={44 * s} textAnchor="middle" dominantBaseline="central" className="emoji">{e}</text>
        ));
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className={move ? 'mv' : undefined} style={move}>
              <g className={`in in-${enter}`} style={{ animationDelay: `${inDelay}s` }}>
                <g className={anim ? `anim-${anim}` : undefined} style={{ animationDelay: `${animDelay}s` }}>
                  <g className={PEOPLE.test(e) ? 'person' : undefined}>
                    <g transform={fx.flip ? 'scale(-1 1)' : undefined}>{body}</g>
                  </g>
                </g>
              </g>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
