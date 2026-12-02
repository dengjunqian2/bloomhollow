// Bloomhollow's rules: the day cycle, the economy, every player action and
// the win/lose conditions. Rendering lives in render.js; this is the brain.
import {
  CROPS, CROP_ORDER, DAY_LEN, GOAL_COINS, SEASON_BONUS, GOLDEN_CHANCE,
  CAN_MAX, CAN_DRAIN, CAN_REFILL, WATER_RATE, NEAR_BED, NEAR_POND, NEAR_STALL,
  seasonOfDay, dayInSeason, bedCenter,
} from './config.js';
import { createWorld, nearestBed, distToPond, distToStall, movePlayer, spawnParticles, spawnWaterDrops, spawnCoinFly, updateParticles } from './world.js';
import { plantCrop, growBed, dryBed, dawnBed, isMature, harvestValue } from './crops.js';
import { dawnPests, updatePests, shooAphid, clearWeed } from './pests.js';
import { makeWeather, makeButterflies, makeFireflies, updateWeather } from './seasons.js';
import { chance } from './random.js';

export function seasonOf(world) {
  return seasonOfDay(world.day);
}

export function pouchWorth(world) {
  let total = 0;
  for (const k of CROP_ORDER) total += world.pouch[k] * CROPS[k].sell;
  return total;
}

export function pouchCount(world) {
  return CROP_ORDER.reduce((n, k) => n + world.pouch[k], 0);
}

function seasonWeather(world) {
  const season = seasonOf(world);
  const counts = { Spring: 26, Summer: 14, Autumn: 44, Winter: 70 };
  world.weather = makeWeather(season, world.rng, counts[season]);
  world.butterflies = season === 'Spring' ? makeButterflies(world.rng, 4) : [];
  world.fireflies = season === 'Summer' ? makeFireflies(world.rng, 10) : [];
}

export function startGame(world, audio) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
  world.state = 'play';
  seasonWeather(world);
  if (audio) audio.setAmbient(seasonOf(world) === 'Spring' ? 'spring' : seasonOf(world) === 'Summer' ? 'summer' : null);
}

// --- actions ---------------------------------------------------------------

function tryPlant(world, audio) {
  const i = nearestBed(world, NEAR_BED);
  if (i < 0) return false;
  const bed = world.beds[i];
  if (bed.crop || bed.weed) return false;
  const key = world.selectedSeed;
  if (world.seeds[key] <= 0) return false;
  world.seeds[key] -= 1;
  const golden = chance(world.rng, GOLDEN_CHANCE) || (!world.goldenThisSeason && world.rng() < 0.25);
  if (golden) world.goldenThisSeason = true;
  plantCrop(bed, key, golden);
  spawnParticles(world, world.player.x, world.player.y - 10, 8, '#9ed68a', 60, 0.5, 3);
  if (audio) { audio.plant(); if (golden) audio.golden(); }
  return true;
}

function tryHarvest(world, audio) {
  const i = nearestBed(world, NEAR_BED);
  if (i < 0) return false;
  const bed = world.beds[i];
  if (!isMature(bed)) return false;
  const key = bed.crop;
  world.pouch[key] += 1;
  world.cropsGrownToday += 1;
  const { x, y } = bedCenter(i);
  spawnParticles(world, x, y, 16, CROPS[key].fruit, 130, 0.8, 5);
  spawnParticles(world, x, y, 8, '#ffe98a', 90, 0.6, 3);
  bed.crop = null; bed.progress = 0; bed.golden = false; bed.aphid = false; bed.dryDawns = 0;
  if (audio) audio.harvest();
  return true;
}

function trySpace(world, audio) {
  const i = nearestBed(world, NEAR_BED);
  if (i < 0) return false;
  if (shooAphid(world, i)) {
    const { x, y } = bedCenter(i);
    spawnParticles(world, x, y - 20, 8, '#c9a24e', 70, 0.5, 3);
    if (audio) audio.shoo();
    return true;
  }
  if (clearWeed(world, i)) {
    const { x, y } = bedCenter(i);
    spawnParticles(world, x, y, 10, '#5da244', 80, 0.6, 4);
    if (audio) audio.rustle();
    return true;
  }
  return false;
}

function tryBuy(world, audio) {
  if (distToStall(world) > NEAR_STALL) return false;
  const def = CROPS[world.selectedSeed];
  if (world.coins < def.seedCost) return false;
  world.coins -= def.seedCost;
  world.seeds[world.selectedSeed] += 1;
  spawnCoinFly(world, world.player.x, world.player.y - 30);
  if (audio) audio.coin();
  return true;
}

function trySell(world, audio) {
  if (distToStall(world) > NEAR_STALL) return false;
  const worth = pouchWorth(world);
  if (worth <= 0) return false;
  world.coins += worth;
  world.coinsEarnedToday += worth;
  for (const k of CROP_ORDER) world.pouch[k] = 0;
  spawnCoinFly(world, world.player.x, world.player.y - 30);
  spawnParticles(world, world.player.x, world.player.y - 20, 14, '#ffd94d', 110, 0.7, 4);
  if (audio) audio.coin();
  checkWin(world, audio);
  return true;
}

function checkWin(world, audio) {
  if (world.state === 'play' && world.coins >= GOAL_COINS) {
    world.state = 'won';
    if (audio) { audio.win(); audio.setAmbient(null); }
  }
}

// --- watering ---------------------------------------------------------------

function updateWatering(world, input, dt, audio) {
  const p = world.player;
  const i = nearestBed(world, NEAR_BED);
  const watering = input.held('KeyE') && i >= 0 && world.can > 0 && world.beds[i].crop && !world.beds[i].withered;
  p.watering = watering;
  if (watering) {
    const bed = world.beds[i];
    const gain = Math.min(WATER_RATE * dt, 100 - bed.moisture);
    const drain = Math.min(CAN_DRAIN * dt, world.can);
    bed.moisture += gain;
    world.can -= drain;
    const { x, y } = bedCenter(i);
    spawnWaterDrops(world, x, y);
    if (audio && Math.random() < dt * 6) audio.water();
  }
  // The pond refills the can for free.
  if (distToPond(world) < NEAR_POND && world.can < CAN_MAX) {
    const before = world.can;
    world.can = Math.min(CAN_MAX, world.can + CAN_REFILL * dt);
    if (audio && before < CAN_MAX && world.can >= CAN_MAX) audio.refill();
  }
}

// --- day cycle ---------------------------------------------------------------

function endDay(world, audio) {
  const seasonBefore = seasonOf(world);
  // Wither check and pest/weed rolls happen at dawn.
  let withered = 0;
  for (const bed of world.beds) {
    if (dawnBed(bed) === 'withered') withered += 1;
  }
  world.witheredToday = withered;
  dawnPests(world);
  const dayBefore = world.day;
  world.day += 1;
  const seasonAfter = seasonOf(world);
  let bonus = 0;
  if (seasonAfter !== seasonBefore) {
    bonus = SEASON_BONUS;
    world.coins += bonus;
    world.coinsEarnedToday += bonus;
    world.goldenThisSeason = false;
    seasonWeather(world);
  }
  world.summary = {
    day: dayBefore,
    coinsEarned: world.coinsEarnedToday,
    cropsGrown: world.cropsGrownToday,
    withered,
    bonus,
    seasonChanged: seasonAfter !== seasonBefore,
    season: seasonAfter,
  };
  world.summaryAt = world.time;
  world.coinsEarnedToday = 0;
  world.cropsGrownToday = 0;
  world.dayTime = 0;
  if (audio) {
    audio.dawn();
    audio.setAmbient(seasonAfter === 'Spring' ? 'spring' : seasonAfter === 'Summer' ? 'summer' : null);
  }
  if (world.day > 12) {
    world.state = world.coins >= GOAL_COINS ? 'won' : 'lost';
    if (audio) { if (world.state === 'won') audio.win(); else audio.lose(); audio.setAmbient(null); }
    world.summary = null;
  } else {
    world.state = 'summary';
  }
}

// --- hints -------------------------------------------------------------------

function computeHint(world) {
  const i = nearestBed(world, NEAR_BED);
  const nearPond = distToPond(world) < NEAR_POND;
  const nearStall = distToStall(world) < NEAR_STALL;
  if (i >= 0) {
    const bed = world.beds[i];
    if (bed.aphid) return 'Space — shoo the aphid off this bed';
    if (bed.weed) return 'Space — clear the weeds from this bed';
    if (bed.crop && isMature(bed)) return `F — pick the ripe ${CROPS[bed.crop].name.toLowerCase()}`;
    if (bed.crop && bed.moisture < 30) return 'E (hold) — water this thirsty bed';
    if (bed.crop) return 'E (hold) — water this bed · it is growing nicely';
    if (world.seeds[world.selectedSeed] > 0) return `F — plant the picked ${CROPS[world.selectedSeed].name.toLowerCase()} seed`;
    return 'No seeds of this kind left — buy more at the stall (B)';
  }
  if (nearStall) {
    const worth = pouchWorth(world);
    if (worth > 0) return '★ S — sell harvest at the stall · B — buy seeds';
    return '★ B — buy seeds at the stall';
  }
  if (nearPond) return world.can < CAN_MAX ? '★ Refilling the watering can…' : '★ Can is full — go water the beds';
  if (world.can <= 0) return '★ The can is empty — refill it at the pond (bottom left)';
  const dry = world.beds.some((b) => b.crop && b.moisture < 25);
  if (dry) return '★ Water the beds — thirsty crops stop growing';
  const aphid = world.beds.some((b) => b.aphid);
  if (aphid) return '★ An aphid is chewing a crop — shoo it with Space';
  const weed = world.beds.some((b) => b.weed);
  if (weed) return '★ Weeds are sprouting on empty beds — clear them with Space';
  if (pouchCount(world) > 0) return '★ Sell the harvest at the stall — the festival needs 150 coins';
  return '★ Plant seeds, water them, harvest, sell — the festival needs 150 coins';
}

// --- main update ---------------------------------------------------------------

export function update(world, input, dt, audio) {
  world.time += dt;
  if (world.state === 'title') {
    if (input.consume('Enter') || input.consumeClick()) {
      if (audio) audio.ensure();
      startGame(world, audio);
      if (audio) audio.click();
    }
    return;
  }
  if (world.state === 'paused') {
    if (input.consume('KeyP') || input.consume('Escape')) world.state = world.pausedFrom || 'play';
    if (input.consume('KeyR')) startGame(world, audio);
    return;
  }
  if (world.state === 'summary') {
    if (input.consume('Enter') || input.consume('Space') || input.consumeClick()) {
      world.state = 'play';
      world.summary = null;
      if (audio) audio.click();
    }
    return;
  }
  if (world.state === 'won' || world.state === 'lost') {
    if (input.consume('KeyR') || input.consume('Enter') || input.consumeClick()) startGame(world, audio);
    return;
  }

  // play state
  if (input.consume('KeyP')) { world.pausedFrom = 'play'; world.state = 'paused'; return; }
  if (input.consume('KeyR')) { startGame(world, audio); return; }
  if (input.consume('KeyM') && audio) { audio.toggleMute(); return; }
  for (let k = 0; k < 4; k++) {
    if (input.consume(`Digit${k + 1}`)) world.selectedSeed = CROP_ORDER[k];
  }
  if (input.consume('KeyF')) {
    if (!tryHarvest(world, audio)) tryPlant(world, audio);
  }
  if (input.consume('Space')) trySpace(world, audio);
  if (input.consume('KeyB')) tryBuy(world, audio);
  if (input.consume('KeyS')) trySell(world, audio);

  movePlayer(world, input, dt);
  updateWatering(world, input, dt, audio);
  const season = seasonOf(world);
  for (const bed of world.beds) {
    growBed(bed, dt, DAY_LEN, season);
    dryBed(bed, dt, season);
  }
  updatePests(world, dt);
  updateParticles(world, dt);
  updateWeather(world, dt, season);
  world.dayTime += dt;
  world.hint = computeHint(world);
  if (world.dayTime >= DAY_LEN) endDay(world, audio);
}

export function createDebug(world, audio) {
  return {
    state: () => world,
    start: () => startGame(world, audio),
    setCoins: (n) => { world.coins = n; },
    setDay: (n) => { world.day = n; seasonWeather(world); },
    endDay: () => { world.dayTime = DAY_LEN; },
    dismissSummary: () => { if (world.state === 'summary') { world.state = 'play'; world.summary = null; } },
    teleport: (x, y) => { world.player.x = x; world.player.y = y; },
    plantAt: (i, crop, golden = false) => {
      const bed = world.beds[i];
      plantCrop(bed, crop || world.selectedSeed, golden);
      bed.moisture = 50;
    },
    setMoisture: (i, v) => { world.beds[i].moisture = v; },
    growAll: () => { for (const b of world.beds) if (b.crop) b.progress = 1; },
    spawnAphid: (i) => { world.beds[i].aphid = true; },
    spawnWeed: (i) => { world.beds[i].weed = true; },
    setCan: (v) => { world.can = v; },
    setSeeds: (k, n) => { world.seeds[k] = n; },
  };
}
