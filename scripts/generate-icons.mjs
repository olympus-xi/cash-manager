import fs from 'node:fs';
import { PNG } from 'pngjs';

const BG = [16, 185, 129];
const WHITE = [255, 255, 255];
const GREEN = [5, 150, 105];

function insideRoundedRect(x, y, x0, y0, x1, y1, radius) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;

  const corners = [
    [x0 + radius, y0 + radius, x < x0 + radius && y < y0 + radius],
    [x1 - radius, y0 + radius, x > x1 - radius && y < y0 + radius],
    [x0 + radius, y1 - radius, x < x0 + radius && y > y1 - radius],
    [x1 - radius, y1 - radius, x > x1 - radius && y > y1 - radius],
  ];

  for (const [cx, cy, inCorner] of corners) {
    if (inCorner && (x - cx) ** 2 + (y - cy) ** 2 > radius ** 2) return false;
  }
  return true;
}

function render(size) {
  const png = new PNG({ width: size, height: size });

  const wallet = {
    x0: size * 0.2,
    y0: size * 0.34,
    x1: size * 0.8,
    y1: size * 0.66,
    radius: size * 0.08,
  };
  const slot = {
    x0: size * 0.28,
    y0: size * 0.42,
    x1: size * 0.63,
    y1: size * 0.465,
    radius: size * 0.02,
  };
  const claspX = size * 0.725;
  const claspY = size * 0.5;
  const claspRadius = size * 0.045;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color = BG;

      if (insideRoundedRect(x, y, wallet.x0, wallet.y0, wallet.x1, wallet.y1, wallet.radius)) {
        color = WHITE;
      }
      if (insideRoundedRect(x, y, slot.x0, slot.y0, slot.x1, slot.y1, slot.radius)) {
        color = GREEN;
      }
      if ((x - claspX) ** 2 + (y - claspY) ** 2 <= claspRadius ** 2) {
        color = GREEN;
      }

      const offset = (size * y + x) << 2;
      png.data[offset] = color[0];
      png.data[offset + 1] = color[1];
      png.data[offset + 2] = color[2];
      png.data[offset + 3] = 255;
    }
  }

  return PNG.sync.write(png);
}

const targets = [
  { size: 512, file: 'public/icons/icon-512.png' },
  { size: 192, file: 'public/icons/icon.png' },
  { size: 180, file: 'public/icons/apple-touch-icon.png' },
];

fs.mkdirSync('public/icons', { recursive: true });
for (const target of targets) {
  fs.writeFileSync(target.file, render(target.size));
  console.log(`wrote ${target.file} (${target.size}x${target.size})`);
}
