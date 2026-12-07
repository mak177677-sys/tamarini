import { useState } from 'react';
import { fmt } from '../logic';

export interface Pt { x: number; y: number; label: string }

/** رسم خطي بسيط لسلسلة واحدة، مع تلميح عند اللمس */
export function Chart({ pts, unit = '', target, lowerBetter }: { pts: Pt[]; unit?: string; target?: [number, number]; lowerBetter?: boolean }) {
  const [hi, setHi] = useState<number | null>(null);
  if (pts.length === 0) return <p className="muted center">لا توجد بيانات بعد.</p>;
  const W = 340, H = 180, padL = 40, padR = 14, padT = 14, padB = 26;
  const ys = pts.map((p) => p.y).concat(target ?? []);
  let lo = Math.min(...ys), hiY = Math.max(...ys);
  if (lo === hiY) { lo -= 1; hiY += 1; }
  const span = hiY - lo; lo -= span * 0.1; hiY += span * 0.1;
  const xs = pts.map((p) => p.x);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const X = (x: number) => (x1 === x0 ? (padL + W - padR) / 2 : padL + ((x - x0) / (x1 - x0)) * (W - padL - padR));
  const Y = (y: number) => padT + (1 - (y - lo) / (hiY - lo)) * (H - padT - padB);
  const ticks = [0, 1, 2, 3].map((i) => lo + ((hiY - lo) * i) / 3);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ');
  const h = hi != null ? pts[hi] : null;
  const pick = (cx: number) => {
    let best = 0;
    pts.forEach((p, i) => { if (Math.abs(X(p.x) - cx) < Math.abs(X(pts[best].x) - cx)) best = i; });
    setHi(best);
  };
  return (
    <div className="chart" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="رسم بياني"
        onPointerDown={(e) => { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); pick(((e.clientX - r.left) / r.width) * W); }}
        onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') { const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect(); pick(((e.clientX - r.left) / r.width) * W); } }}
        onPointerLeave={() => setHi(null)}>
        {target && <rect x={padL} width={W - padL - padR} y={Y(target[1])} height={Math.max(2, Y(target[0]) - Y(target[1]))} className="c-target" />}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={Y(t)} y2={Y(t)} className="c-grid" />
            <text x={padL - 6} y={Y(t) + 4} textAnchor="end" className="c-tick">{fmt(t, span < 5 ? 1 : 0)}</text>
          </g>
        ))}
        <text x={padL} y={H - 6} className="c-tick">{pts[0].label}</text>
        {pts.length > 1 && <text x={W - padR} y={H - 6} textAnchor="end" className="c-tick">{pts[pts.length - 1].label}</text>}
        <path d={d} className="c-line" />
        {pts.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={hi === i ? 6 : 4} className="c-dot" />)}
        {h && <line x1={X(h.x)} x2={X(h.x)} y1={padT} y2={H - padB} className="c-cross" />}
      </svg>
      <div className="c-tip">{h ? <><b className="num">{fmt(h.y, 1)} {unit}</b> · {h.label}</> : <span className="muted">المس الرسم لرؤية القيم{lowerBetter ? ' · الأقل أفضل' : ''}</span>}</div>
    </div>
  );
}
