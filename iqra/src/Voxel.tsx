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

const DZ = 0.5; // مقدار ميل العمق
type Built = { w: number; h: number; x0: number; y0: number; parts: { p?: string; paths: [string, string][] }[] };

/** يحوّل المجسّم إلى مضلّعات SVG مرتّبة (الأبعد أولاً) ومجمّعة حسب اللون */
function build(m: Model): Built {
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
  for (const { x, y, z, c, p = '' } of vs) {
    // تنويع خفيف في اللون لكل مكعب (ملمس)
    const n = (((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) >>> 0) % 3;
    const base = shade(c, n === 0 ? 0.05 : n === 1 ? -0.05 : 0);
    if (!m.has(x, y, z - 1)) add(p, base, [P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z)]);
    if (!m.has(x, y + 1, z)) add(p, shade(base, 0.22), [P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)]);
    if (!m.has(x - 1, y, z)) add(p, shade(base, -0.28), [P(x, y, z), P(x, y + 1, z), P(x, y + 1, z + 1), P(x, y, z + 1)]);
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

const MODELS: Record<string, { k: number; make: () => Model; cls?: Record<string, string> }> = {
  '🐜': { k: 1.05, make: ant, cls: { An: 'bl-leg bl-leg-l', Af: 'bl-leg bl-leg-l', Bn: 'bl-leg bl-leg-r', Bf: 'bl-leg bl-leg-r' } },
};
const cache = new Map<string, Built>();

export const hasVoxel = (e: string) => e in MODELS;

export function VoxelItem({ e, s }: { e: string; s: number }) {
  const M = MODELS[e];
  if (!cache.has(e)) cache.set(e, build(M.make()));
  const b = cache.get(e)!;
  const k = (44 * s * M.k) / b.h;
  return (
    <g transform={`scale(${k}) translate(${-b.x0 - b.w / 2} ${-b.y0 - b.h / 2})`}>
      {b.parts.map(({ p, paths }, i) => (
        <g key={i} className={p ? M.cls?.[p] : undefined}>
          {paths.map(([col, d], j) => <path key={j} d={d} fill={col} stroke={col} strokeWidth="0.06" strokeLinejoin="round" />)}
        </g>
      ))}
    </g>
  );
}
