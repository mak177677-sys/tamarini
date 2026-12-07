// ينزّل وقت البناء الصور المطلوبة فقط من free-exercise-db (ملكية عامة – Unlicense)
// ويصغّرها إلى عرض 640 بجودة 75، ويضعها في public/img/<key>_0.jpg و<key>_1.jpg
import { mkdir, access, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { imageManifest, REVERSED } from '../src/data/program.ts';

const BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main';
const OUT = new URL('../public/img/', import.meta.url);
await mkdir(OUT, { recursive: true });

const exists = (u) => access(u).then(() => true, () => false);
const list = imageManifest();

// إن كانت كل الصور موجودة فلا حاجة للشبكة
const missing = [];
for (const it of list) {
  for (const i of [0, 1]) if (!(await exists(new URL(`${it.file}_${i}.jpg`, OUT)))) { missing.push(it); break; }
}
if (!missing.length) { console.log(`images: all ${list.length * 2} present`); process.exit(0); }

const res = await fetch(`${BASE}/dist/exercises.json`);
if (!res.ok) throw new Error('exercises.json ' + res.status);
const db = await res.json();
const byName = new Map(db.map((e) => [e.name, e]));

async function get(url, tries = 4) {
  for (let t = 1; ; t++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status + ' ' + url);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (t >= tries) throw e;
      await new Promise((ok) => setTimeout(ok, 1000 * t));
    }
  }
}

let n = 0;
for (const it of missing) {
  const e = byName.get(it.name);
  if (!e) throw new Error('not in free-exercise-db: ' + it.name);
  if (e.images.length < 2) throw new Error('needs 2 images: ' + it.name);
  const src = REVERSED.includes(it.name) ? [e.images[1], e.images[0]] : [e.images[0], e.images[1]];
  for (const i of [0, 1]) {
    const buf = await get(`${BASE}/exercises/${src[i]}`);
    const jpg = await sharp(buf).resize({ width: 640, withoutEnlargement: false }).jpeg({ quality: 75, mozjpeg: true }).toBuffer();
    await writeFile(new URL(`${it.file}_${i}.jpg`, OUT), jpg);
    n++;
  }
  console.log('✓', it.file, '←', it.name);
}
console.log(`images: wrote ${n}`);
