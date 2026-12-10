// يولّد أيقونات تطبيق التلفاز من SVG
import { writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const svg = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0B0F1A"/>
  <g transform="translate(256 270) scale(${pad})">
    <path d="M -70 -150 L 0 -92 L 70 -150" stroke="#9AA6C4" stroke-width="18" stroke-linecap="round" fill="none"/>
    <rect x="-190" y="-100" width="380" height="250" rx="36" fill="#E4573D"/>
    <rect x="-160" y="-72" width="320" height="194" rx="20" fill="#141B2D"/>
    <circle cx="0" cy="25" r="62" fill="none" stroke="#F4B942" stroke-width="12"/>
    <path d="M -62 25 H 62 M 0 -37 C 30 -5 30 55 0 87 C -30 55 -30 -5 0 -37" stroke="#F4B942" stroke-width="10" fill="none"/>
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
console.log('tv icons: ok');
