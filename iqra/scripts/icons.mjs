// يولّد أيقونات تطبيق «اقرأ وارتقِ» من SVG: كتاب مفتوح ونجمة
import { writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const svg = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#FFB627"/>
  <g transform="translate(256 280) scale(${pad})">
    <path d="M 0 -60 C -60 -110 -150 -110 -200 -80 L -200 130 C -150 100 -60 100 0 150 Z" fill="#FFFFFF"/>
    <path d="M 0 -60 C 60 -110 150 -110 200 -80 L 200 130 C 150 100 60 100 0 150 Z" fill="#FFF1D0"/>
    <path d="M 0 -60 L 0 150" stroke="#E07A1F" stroke-width="10"/>
    <path d="M -160 -30 C -110 -50 -60 -45 -30 -25 M -160 20 C -110 0 -60 5 -30 25 M 160 -30 C 110 -50 60 -45 30 -25 M 160 20 C 110 0 60 5 30 25" stroke="#3A86FF" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="M 0 -215 L 22 -168 L 73 -162 L 35 -127 L 45 -77 L 0 -102 L -45 -77 L -35 -127 L -73 -162 L -22 -168 Z" fill="#E63946"/>
  </g>
</svg>`;

const out = new URL('../public/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('icon.svg', out), svg(1));
const jobs = [
  ['pwa-192.png', 192, 1], ['pwa-512.png', 512, 1],
  ['maskable-512.png', 512, 0.78], ['apple-touch-icon.png', 180, 1],
];
for (const [f, s, p] of jobs) await sharp(Buffer.from(svg(p))).resize(s, s).png().toFile(new URL(f, out).pathname);
console.log('iqra icons: ok');
