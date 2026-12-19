import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const assetsDir = resolve('frontend/assets');
await mkdir(assetsDir, { recursive: true });

const iconBackgroundSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="g1" cx="75%" cy="15%" r="65%">
      <stop offset="0%" stop-color="#7c3aed" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#080b14" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="20%" cy="85%" r="55%">
      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#080b14" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="#080b14"/>
  <rect width="1024" height="1024" fill="url(#g1)"/>
  <rect width="1024" height="1024" fill="url(#g2)"/>
</svg>`;

const iconForegroundSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="strokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#22d3ee"/>
    </linearGradient>
  </defs>
  <rect x="232" y="232" width="560" height="560" rx="132" fill="#111827" fill-opacity="0.92" stroke="#334155" stroke-width="10"/>
  <path d="M402 418 L302 512 L402 606 M622 418 L722 512 L622 606 M548 370 L476 654" fill="none" stroke="url(#strokeGrad)" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const iconOnlySvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="g1" cx="75%" cy="15%" r="65%">
      <stop offset="0%" stop-color="#7c3aed" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#080b14" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="strokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#22d3ee"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="#080b14"/>
  <rect width="1024" height="1024" fill="url(#g1)"/>
  <rect x="192" y="192" width="640" height="640" rx="156" fill="#111827" stroke="#263247" stroke-width="12"/>
  <path d="M384 398 L264 512 L384 626 M640 398 L760 512 L640 626 M554 340 L470 684" fill="none" stroke="url(#strokeGrad)" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const splashSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <defs>
    <radialGradient id="aurora1" cx="72%" cy="18%" r="55%">
      <stop offset="0%" stop-color="#7c3aed" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#080b14" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="aurora2" cx="25%" cy="82%" r="50%">
      <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#080b14" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#22d3ee"/>
    </linearGradient>
  </defs>
  <rect width="2732" height="2732" fill="#080b14"/>
  <rect width="2732" height="2732" fill="url(#aurora1)"/>
  <rect width="2732" height="2732" fill="url(#aurora2)"/>
  <rect x="1146" y="1066" width="440" height="440" rx="108" fill="#111827" stroke="#263247" stroke-width="8"/>
  <path d="M1278 1212 L1196 1286 L1278 1360 M1454 1212 L1536 1286 L1454 1360 M1395 1172 L1337 1400" fill="none" stroke="url(#logoGrad)" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="1366" y="1620" text-anchor="middle" fill="#f8fafc" font-family="Segoe UI, Arial, sans-serif" font-size="88" font-weight="700" letter-spacing="-2">TheRushCode<tspan fill="#22d3ee">.</tspan></text>
  <text x="1366" y="1690" text-anchor="middle" fill="#a4b0c3" font-family="Segoe UI, Arial, sans-serif" font-size="34" letter-spacing="4">PORTFOLIO &amp; STUDIO</text>
</svg>`;

await Promise.all([
  sharp(Buffer.from(iconBackgroundSvg)).png().toFile(resolve(assetsDir, 'icon-background.png')),
  sharp(Buffer.from(iconForegroundSvg)).png().toFile(resolve(assetsDir, 'icon-foreground.png')),
  sharp(Buffer.from(iconOnlySvg)).png().toFile(resolve(assetsDir, 'icon-only.png')),
  sharp(Buffer.from(splashSvg)).png().toFile(resolve(assetsDir, 'splash.png')),
  sharp(Buffer.from(splashSvg)).png().toFile(resolve(assetsDir, 'splash-dark.png')),
]);

await writeFile(
  resolve(assetsDir, 'README.md'),
  'Generated branded icon and splash source PNGs for `@capacitor/assets`.\n',
);
console.log('Generated Capacitor icon and splash assets in frontend/assets');
