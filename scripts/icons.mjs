// Draws every app icon: pnpm icons
import { writeFileSync } from 'node:fs';

import sharp from 'sharp';

const MARK = `
<rect x="6" y="6" width="20" height="8.5" rx="1.5" fill="#fff"/>
<rect x="6" y="17.5" width="8.5" height="8.5" rx="1.5" fill="#fff"/>
<rect x="17.5" y="17.5" width="8.5" height="8.5" rx="1.5" fill="#9fcbdc"/>
<path d="M10 6v8.5" stroke="#7b4423" stroke-width="2.4"/>
<path d="M14.5 6v8.5" stroke="#1d1d1f" stroke-width="2.4"/>
<path d="M19 6v8.5" stroke="#ee7d1a" stroke-width="2.4"/>`;

const icon = ({ radius, scale }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="${radius}" fill="#0b6249"/><g transform="translate(16 16) scale(${scale}) translate(-16 -16)">${MARK}</g></svg>`;

const png = (svg, size, out) =>
  sharp(Buffer.from(svg), { density: 1200 }).resize(size).png().toFile(out);

writeFileSync('src/app/icon.svg', icon({ radius: 7, scale: 1 }));
await png(icon({ radius: 7, scale: 1 }), 192, 'public/icon-192.png');
await png(icon({ radius: 7, scale: 1 }), 512, 'public/icon-512.png');
// Maskable icons must keep the mark inside the middle 80 %.
await png(icon({ radius: 0, scale: 0.8 }), 512, 'public/icon-maskable-512.png');
// iOS rounds the corners itself.
await png(icon({ radius: 0, scale: 0.9 }), 180, 'src/app/apple-icon.png');
