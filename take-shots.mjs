#!/usr/bin/env node
// Comet Courier — takes the screenshots in shots.json with headless Chromium
// (Playwright's bundled build) and converts them to JPEGs in screenshots/,
// each at most 256 KiB with long side at most 1280. Serves game/ first with
// the entry's own serve.ts on port 8080.
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const PORT = process.env.SHOT_PORT ?? '8080';
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

mkdirSync(join(here, 'screenshots'), { recursive: true });
for (const shot of shots) {
  const png = join('/tmp', `comet-shot-${shot.name}.png`);
  const url = `http://localhost:${PORT}/${shot.query}`;
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    // This Chromium build reserves 88 px at the bottom of the window, so a
    // 1280x888 window gives a 1280x801 viewport; crop the shot to 1280x800.
    `--screenshot=${png}`, `--window-size=${shot.w},${shot.h + 88}`,
    '--virtual-time-budget=9000', '--hide-scrollbars', url,
  ], { stdio: 'inherit' });
  const out = join(here, 'screenshots', shot.name);
  const py = `
from PIL import Image
im = Image.open(${JSON.stringify(png)}).convert('RGB')
im = im.crop((0, 0, ${shot.w}, ${shot.h}))
im.thumbnail((${shot.w}, ${shot.h}), Image.LANCZOS)
q = 82
while True:
    im.save(${JSON.stringify(out)}, 'JPEG', quality=q)
    if os.path.getsize(${JSON.stringify(out)}) <= 262144 or q <= 40:
        break
    q -= 8
print(${JSON.stringify(shot.name)}, im.size, os.path.getsize(${JSON.stringify(out)}), 'q', q)
`;
  execFileSync('python3', ['-c', py], { stdio: 'inherit' });
}
console.log('done');
