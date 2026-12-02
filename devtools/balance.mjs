// Balance bot: plays Bloomhollow greedily against the real game logic
// (Node, no browser) and reports the day the 150-coin goal is reached.
// Good play should win around day 10-11, not by day 8.
//   node devtools/balance.mjs [seed]
import { createWorld } from '../game/src/world.js';
import { update, pouchWorth } from '../game/src/game.js';
import { CROPS, CROP_ORDER, bedCenter, seasonOfDay } from '../game/src/config.js';
import { isMature } from '../game/src/crops.js';

class FakeInput {
  constructor() { this.heldSet = new Set(); this.pressedSet = new Set(); }
  held(c) { return this.heldSet.has(c); }
  pressed(c) { return this.pressedSet.has(c); }
  consume(c) { if (this.pressedSet.has(c)) { this.pressedSet.delete(c); return true; } return false; }
  press(c) { this.pressedSet.add(c); }
  hold(c) { this.heldSet.add(c); }
  release(c) { this.heldSet.delete(c); }
  endFrame() { this.pressedSet.clear(); }
}

const seed = Number(process.argv[2] ?? 7);
const world = createWorld(seed);
const input = new FakeInput();
const DT = 0.05;
const near = (i) => {
  const c = bedCenter(i);
  world.player.x = c.x; world.player.y = c.y + 70;
};
const toStall = () => { world.player.x = 1206; world.player.y = 340; };
const toPond = () => { world.player.x = 110; world.player.y = 655; };
const log = [];
let ticks = 0;
let wateringBed = -1;
let wonDay = null;
let lostDay = null;

while (ticks < 40000) {
  ticks++;
  const st = world.state;
  if (st === 'title') { input.press('Enter'); }
  else if (st === 'summary') { input.press('Enter'); }
  else if (st === 'won') { wonDay = world.day; break; }
  else if (st === 'lost') { lostDay = world.day; break; }
  else if (st === 'play') {
    // Keep watering the bed we are on until it is damp enough.
    if (wateringBed >= 0) {
      const b = world.beds[wateringBed];
      if (!b.crop || b.moisture >= 88 || world.can <= 2) {
        input.release('KeyE'); wateringBed = -1;
      }
    }
    if (wateringBed < 0) {
      if (world.can < 20) { toPond(); }
      else {
        const mature = world.beds.findIndex((b) => b.crop && isMature(b));
        const aphid = world.beds.findIndex((b) => b.aphid);
        const weed = world.beds.findIndex((b) => b.weed);
        const thirsty = world.beds.findIndex((b) => b.crop && !isMature(b) && b.moisture < 45);
        const empty = world.beds.findIndex((b) => !b.crop && !b.weed);
        if (mature >= 0) { near(mature); input.press('KeyF'); }
        else if (aphid >= 0) { near(aphid); input.press('Space'); }
        else if (weed >= 0) { near(weed); input.press('Space'); }
        else if (thirsty >= 0) { near(thirsty); wateringBed = thirsty; input.hold('KeyE'); }
        else if (pouchWorth(world) >= 20) { toStall(); input.press('KeyS'); }
        else if (empty >= 0) {
          // Plant the best crop we already hold that can still mature
          // before day 12; only buy when no seeds are on hand.
          const daysLeft = 12 - world.day + 1;
          const profitPerDay = (k) => (CROPS[k].sell - CROPS[k].seedCost) / CROPS[k].matureDays;
          const canMature = (k) => CROPS[k].matureDays <= daysLeft;
          const held = CROP_ORDER.filter((k) => world.seeds[k] > 0 && canMature(k))
            .sort((a, b) => profitPerDay(b) - profitPerDay(a));
          let pick = held[0];
          if (!pick) {
            const buyable = CROP_ORDER.filter((k) => world.coins >= CROPS[k].seedCost && canMature(k))
              .sort((a, b) => profitPerDay(b) - profitPerDay(a));
            if (buyable.length) {
              world.selectedSeed = buyable[0];
              toStall(); input.press('KeyB');
              pick = null; // plant it next tick, once bought
            }
          }
          if (pick) {
            near(empty);
            world.selectedSeed = pick;
            input.press(`Digit${CROP_ORDER.indexOf(pick) + 1}`);
            input.press('KeyF');
          }
        } else if (pouchWorth(world) > 0) { toStall(); input.press('KeyS'); }
        // Otherwise idle and let the crops grow.
      }
    }
  }
  const dayBefore = world.day;
  update(world, input, DT, null);
  if (world.day !== dayBefore) {
    log.push(`day ${world.day} starts: ${world.coins} coins, pouch ${pouchWorth(world)}c, planted ${world.beds.filter((b) => b.crop).length} beds`);
  }
  input.endFrame();
}

console.log(`seed ${seed}: ${wonDay ? `WON on day ${wonDay}` : lostDay ? `LOST after day ${lostDay}` : 'no result'} — final coins ${world.coins}, day ${world.day}, ticks ${ticks}`);
for (const l of log) console.log('  ' + l);
