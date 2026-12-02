// Take the four staged screenshots (1280x800 JPEG, each under 256 KiB).
//   node serve.ts &  (port 8081)
//   node devtools/shots.mjs
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';

const BASE = 'http://localhost:8081';
const EXE = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';
const shots = JSON.parse(readFileSync(new URL('../shots.json', import.meta.url), 'utf8'));

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

for (const shot of shots) {
  await page.goto(BASE + '/' + shot.query, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  const path = `screenshots/${shot.name}`;
  await page.screenshot({ path, type: 'jpeg', quality: 88 });
  const size = readFileSync(path).length;
  console.log(`${shot.name}: ${size} bytes${size > 262144 ? ' — OVER 256 KiB!' : ''}`);
}
if (errors.length) console.log('errors:', errors.join(' | '));
await browser.close();
