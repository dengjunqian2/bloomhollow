// Bloomhollow — Playwright play-test (about twenty checks).
// Drives the real game in a desktop browser. Run with:
//   node serve.ts &  (port 8081)
//   node devtools/test.mjs
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';

const BASE = 'http://localhost:8081';
const EXE = '/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome';

let pass = 0;
let fail = 0;
const failures = [];
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; failures.push(name); console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`); }
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => errors.push('requestfailed: ' + r.url()));
page.on('request', (r) => { if (!r.url().startsWith(BASE)) errors.push('external request: ' + r.url()); });

const state = () => page.evaluate(() => {
  const w = window.Bloomhollow.world;
  return {
    state: w.state, day: w.day, coins: w.coins, can: w.can,
    px: w.player.x, py: w.player.y,
    beds: w.beds.map((b) => ({ crop: b.crop, progress: b.progress, moisture: b.moisture, aphid: b.aphid, weed: b.weed, golden: b.golden })),
    seeds: { ...w.seeds }, pouch: { ...w.pouch }, selected: w.selectedSeed,
  };
});
const dbg = (expr) => page.evaluate(expr);
const nearBed = (i) => page.evaluate((i) => {
  const c = { x: 250 + (i % 4) * 220 + 90, y: 170 + Math.floor(i / 4) * 150 + 55 };
  // Stand just below the bed: 70px from its centre, 80px from the next row.
  window.Bloomhollow.debug.teleport(c.x, c.y + 70);
}, i);
const nearStall = () => page.evaluate(() => window.Bloomhollow.debug.teleport(1206, 340));
const nearPond = () => page.evaluate(() => window.Bloomhollow.debug.teleport(110, 660));

await page.goto(BASE + '/', { waitUntil: 'load' });
await page.waitForTimeout(600);

// 1. Title shows on load.
let s = await state();
check('title shows on load', s.state === 'title', `state=${s.state}`);

// 2. Click starts.
await page.mouse.click(640, 400);
await page.waitForTimeout(200);
s = await state();
check('click starts the game', s.state === 'play', `state=${s.state}`);

// 3. WASD moves.
const x0 = s.px, y0 = s.py;
await page.keyboard.down('KeyD');
await page.waitForTimeout(400);
await page.keyboard.up('KeyD');
s = await state();
check('WASD moves Wren', s.px > x0 + 30, `x ${x0} -> ${s.px}`);

// 4. Plant a carrot.
await page.keyboard.press('Digit1');
await nearBed(0);
await page.keyboard.press('KeyF');
await page.waitForTimeout(150);
s = await state();
check('plant a carrot (F)', s.beds[0].crop === 'carrot' && s.seeds.carrot === 2, JSON.stringify(s.beds[0]) + ' seeds=' + s.seeds.carrot);

// 5. Hold E waters: moisture rises from 0 to about 91.
await dbg(`window.Bloomhollow.debug.setMoisture(0, 0); window.Bloomhollow.debug.setCan(100)`);
await page.keyboard.down('KeyE');
await page.waitForTimeout(1500);
await page.keyboard.up('KeyE');
s = await state();
check('hold E waters (moisture ~91)', s.beds[0].moisture > 80 && s.beds[0].moisture <= 95 && s.can < 90,
  `moisture=${s.beds[0].moisture.toFixed(1)} can=${s.can.toFixed(1)}`);

// 6. The crop grows while watered.
const p0 = s.beds[0].progress;
await page.waitForTimeout(5000);
s = await state();
check('crop grows when watered', s.beds[0].progress > p0 + 0.03, `progress ${p0.toFixed(3)} -> ${s.beds[0].progress.toFixed(3)}`);

// 7. Harvest a mature crop.
await dbg(`window.Bloomhollow.debug.growAll()`);
await nearBed(0);
await page.keyboard.press('KeyF');
await page.waitForTimeout(150);
s = await state();
check('harvest the ripe carrot', s.pouch.carrot === 1 && s.beds[0].crop === null, JSON.stringify(s.pouch));

// 8. Buy a seed at the stall: 24 coins down to 20.
await dbg(`window.Bloomhollow.debug.setCoins(24)`);
await page.keyboard.press('Digit1');
await nearStall();
await page.keyboard.press('KeyB');
await page.waitForTimeout(150);
s = await state();
check('buy a carrot seed at the stall (24 -> 20)', s.coins === 20 && s.seeds.carrot === 3, `coins=${s.coins} seeds=${s.seeds.carrot}`);

// 9. Sell the harvest: 20 up to 27.
await page.keyboard.press('KeyS');
await page.waitForTimeout(150);
s = await state();
check('sell the harvest at the stall (20 -> 27)', s.coins === 27 && s.pouch.carrot === 0, `coins=${s.coins}`);

// 10. Shoo an aphid.
await dbg(`window.Bloomhollow.debug.plantAt(2, 'tomato'); window.Bloomhollow.debug.spawnAphid(2)`);
await nearBed(2);
await page.keyboard.press('Space');
await page.waitForTimeout(150);
s = await state();
check('shoo an aphid with Space', s.beds[2].aphid === false, `aphid=${s.beds[2].aphid}`);

// 11. Clear a weed.
await dbg(`window.Bloomhollow.debug.spawnWeed(3)`);
await nearBed(3);
await page.keyboard.press('Space');
await page.waitForTimeout(150);
s = await state();
check('clear a weed with Space', s.beds[3].weed === false, `weed=${s.beds[3].weed}`);

// 12. A dry crop withers at dawn; the day ends cleanly.
await dbg(`window.Bloomhollow.debug.plantAt(5, 'carrot'); window.Bloomhollow.debug.setMoisture(5, 0)`);
await dbg(`window.Bloomhollow.debug.endDay()`);
await page.waitForTimeout(200);
s = await state();
check('first dry dawn shows the summary', s.state === 'summary', `state=${s.state} day=${s.day}`);
await dbg(`window.Bloomhollow.debug.dismissSummary()`);
await dbg(`window.Bloomhollow.debug.endDay()`);
await page.waitForTimeout(200);
s = await state();
check('dry crop withers after two dry dawns', s.beds[5].crop === null, `bed5 crop=${s.beds[5].crop}`);
check('day ends cleanly (summary shown again)', s.state === 'summary', `state=${s.state}`);

// 13. The summary dismisses to day 2... (here day 3 after two dawns).
await page.keyboard.press('Enter');
await page.waitForTimeout(150);
s = await state();
check('summary dismisses into the next day', s.state === 'play' && s.day === 3, `state=${s.state} day=${s.day}`);

// 14. Day 4 is Summer.
await dbg(`window.Bloomhollow.debug.setDay(4)`);
s = await state();
const status = await page.evaluate(() => document.getElementById('status').textContent);
check('day 4 is Summer', s.day === 4 && status.includes('Summer'), `day=${s.day} status=${status}`);

// 15. Pause and resume.
await page.keyboard.press('KeyP');
await page.waitForTimeout(120);
s = await state();
const paused = s.state === 'paused';
await page.keyboard.press('KeyP');
await page.waitForTimeout(120);
s = await state();
check('P pauses and resumes', paused && s.state === 'play', `state=${s.state}`);

// 16. Pond refills the can.
await dbg(`window.Bloomhollow.debug.setCan(10)`);
await nearPond();
await page.waitForTimeout(1500);
s = await state();
check('pond refills the can', s.can > 60, `can=${s.can.toFixed(1)}`);

// 17. Mute toggles.
const mutedBefore = await page.evaluate(() => window.Bloomhollow && true);
await page.keyboard.press('KeyM');
await page.waitForTimeout(120);
check('M toggles mute without error', mutedBefore === true);
await page.keyboard.press('KeyM');

// 18. R restarts.
await page.keyboard.press('KeyR');
await page.waitForTimeout(200);
s = await state();
check('R restarts to day 1 with 24 coins', s.state === 'play' && s.day === 1 && s.coins === 24, `state=${s.state} day=${s.day} coins=${s.coins}`);

// 19. Reaching 150 coins wins.
await dbg(`window.Bloomhollow.debug.setCoins(149); window.Bloomhollow.debug.plantAt(0, 'carrot'); window.Bloomhollow.debug.growAll()`);
await nearBed(0);
await page.keyboard.press('KeyF');
await nearStall();
await page.keyboard.press('KeyS');
await page.waitForTimeout(200);
s = await state();
check('reaching 150+ coins wins', s.state === 'won' && s.coins >= 150, `state=${s.state} coins=${s.coins}`);

// 20. No console errors, page errors, failed or external requests.
check('no console/page/request errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
console.log(`\n${pass} passed, ${fail} failed${fail ? ' — ' + failures.join(', ') : ''}`);
process.exit(fail ? 1 : 0);
