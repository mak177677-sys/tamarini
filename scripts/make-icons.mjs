// يولّد أيقونات التطبيق (قرص حديد أزرق) من SVG
import { writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const svg = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0F2E57"/>
  <g transform="translate(256 256) scale(${pad})">
    <circle r="200" fill="#1E5AA8"/>
    <circle r="200" fill="none" stroke="#3F7FD0" stroke-width="14"/>
    <circle r="150" fill="none" stroke="#164783" stroke-width="22"/>
    <circle r="96" fill="#2A6BC0"/>
    <circle r="96" fill="none" stroke="#0F3A70" stroke-width="10"/>
    <circle r="40" fill="#0F2E57"/>
    <circle r="40" fill="none" stroke="#9CC2F0" stroke-width="8"/>
    <path d="M -150 -90 A 175 175 0 0 1 -60 -164" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="16" stroke-linecap="round" fill="none"/>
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
console.log('icons: ok');
