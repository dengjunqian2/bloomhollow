// Game state: coins, seeds, the pouch, the day clock, dawn summaries,
// the golden sprout event, the win and the loss, and the little
// particles that make sales and harvests feel good.
import { CROPS, CROP_ORDER, dawnBed, harvestValue, stageOf } from './crops.js';
import { seasonOfDay } from './seasons.js';
import { buildBeds } from './world.js';
import { createPestState } from './pests.js';
import { DAY_LENGTH, START_COINS, START_SEEDS, GOAL_COINS, SEASON_BONUS, CAN_MAX, COIN_FLY_SECONDS, GOLDEN_MULT } from './tuning.js';
import { makeRng, range } from './rng.js';

export function createState(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    mode: 'title', // title | playing | paused | summary | won | lost | shot
    day: 1,
    dayTime: 0, // seconds into the current day
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    selected: 'carrot',
    pouch: { carrot: 0, tomato: 0, pumpkin: 0, lettuce: 0 },
    pouchBonus: 0, // extra value from golden crops, sold with the pouch
    can: CAN_MAX,
    beds: buildBeds(),
    player: { x: 340, y: 680, facing: 1, watering: false, walkPhase: 0, moving: false },
    pests: createPestState(rng),
    goldenThisSeason: false,
    goldenBedId: -1,
    summary: null, // { earned, grown, withered, bonus, golden, shown }
    summaryT: 0,
    winT: 0,
    coinsFlying: [], // {x,y,vx,vy,t}
    bursts: [], // {x,y,t,color,n}
    waterDrops: [],
    ambientT: 5, // seconds until the next birdsong / cricket
    pondRippleT: 0,
    message: '',
    messageT: 0,
    stats: { planted: 0, harvested: 0, sold: 0, watered: 0 },
  };
}

export function season(state) {
  return seasonOfDay(state.day);
}

export function pouchCount(state) {
  return CROP_ORDER.reduce((n, k) => n + state.pouch[k], 0);
}

export function pouchValue(state) {
  return CROP_ORDER.reduce((n, k) => n + state.pouch[k] * CROPS[k].sellValue, 0) + state.pouchBonus;
}

export function addCoins(state, n) {
  state.coins += n;
  if (state.coins >= GOAL_COINS && state.mode === 'playing') {
    state.mode = 'won';
    state.winT = 0;
  }
  return state.coins;
}

// Buy the selected seed at the stall. Returns true on success.
export function buySeed(state) {
  const def = CROPS[state.selected];
  if (state.coins < def.seedCost) return false;
  state.coins -= def.seedCost;
  state.seeds[state.selected] += 1;
  return true;
}

// Sell the whole pouch at the stall. Coins fly to the counter; the pouch
// empties. Returns the coins earned.
export function sellPouch(state) {
  const value = pouchValue(state);
  if (value <= 0) return 0;
  const count = pouchCount(state);
  for (const k of CROP_ORDER) state.pouch[k] = 0;
  state.pouchBonus = 0;
  state.stats.sold += value;
  addCoins(state, value);
  // Spawn one flying coin per coin, capped, from the stall to the HUD.
  const n = Math.min(value, 14);
  for (let i = 0; i < n; i++) {
    state.coinsFlying.push({
      x: 865 + state.rng() * 120,
      y: 600 + state.rng() * 60,
      t: 0,
      delay: i * 0.05,
      dur: COIN_FLY_SECONDS,
    });
  }
  return value;
}

// Plant the selected seed in a bed. Returns 'planted', 'weed', 'seeds',
// or 'occupied'.
export function plantInBed(state, bed) {
  if (bed.weed) return 'weed';
  if (bed.crop) return 'occupied';
  if (state.seeds[state.selected] <= 0) return 'seeds';
  state.seeds[state.selected] -= 1;
  bed.crop = { kind: state.selected, progress: 0, stage: 0, golden: false, dryDawns: 0 };
  bed.moisture = Math.max(bed.moisture, 8);
  state.stats.planted += 1;
  return 'planted';
}

// Harvest a mature bed into the pouch, with a burst of particles.
export function harvestBed(state, bed) {
  if (!bed.crop || stageOf(bed.crop.progress) < 3) return null;
  const kind = bed.crop.kind;
  const golden = bed.crop.golden;
  const value = harvestValue(bed);
  state.pouch[kind] += 1;
  if (golden) state.pouchBonus += value - CROPS[kind].sellValue;
  state.stats.harvested += 1;
  bed.crop = null;
  bed.moisture = Math.max(bed.moisture, 15);
  state.bursts.push({ x: bed.cx, y: bed.cy, t: 0, color: golden ? '#ffd94d' : '#9fe08a', n: 14 });
  return { kind, value, golden };
}

// About one bed per season grows a golden crop worth triple. Called at
// dawn: if this season has none yet and something is planted, pick one.
export function maybeGoldenSprout(state) {
  if (state.goldenThisSeason) return null;
  const planted = state.beds.filter((b) => b.crop && !b.crop.golden);
  if (planted.length === 0) return null;
  const bed = planted[Math.floor(state.rng() * planted.length)];
  bed.crop.golden = true;
  bed.sparkleT = 2;
  state.goldenThisSeason = true;
  state.goldenBedId = bed.id;
  return bed.id;
}

// End of day: withering, stage counts, the season bonus, the golden
// sprout, and the summary the player dismisses to start the next day.
export function runDawn(state) {
  let withered = 0;
  let grown = 0;
  for (const bed of state.beds) {
    if (bed.crop) {
      const before = stageOf(bed.crop.progress);
      if (before >= 2) grown += 1;
    }
    const r = dawnBed(bed);
    if (r === 'withered') withered += 1;
  }
  const newSeason = seasonOfDay(Math.min(12, state.day + 1));
  const oldSeason = seasonOfDay(state.day);
  let bonus = 0;
  if (newSeason !== oldSeason) {
    bonus = SEASON_BONUS;
    state.coins += bonus;
    state.goldenThisSeason = false; // a new season may grow its own golden sprout
  }
  const golden = maybeGoldenSprout(state);
  state.summary = {
    earned: bonus,
    grown,
    withered,
    bonus,
    golden: golden !== null,
    day: state.day,
    shown: 0,
  };
  state.summaryT = 0;
  state.mode = 'summary';
  return state.summary;
}

// Dismiss the summary: start the next day, or end the year.
export function dismissSummary(state) {
  if (state.day >= 12) {
    state.mode = state.coins >= GOAL_COINS ? 'won' : 'lost';
    state.winT = 0;
    return;
  }
  state.day += 1;
  state.dayTime = 0;
  state.mode = 'playing';
}

// Ambient life: birdsong in Spring, crickets in Summer. Returns which
// sound to play, or null.
export function ambientTick(state, dt, audio) {
  state.ambientT -= dt;
  if (state.ambientT > 0) return;
  const s = season(state);
  if (s === 'spring') {
    state.ambientT = range(state.rng, 4, 9);
    audio.birdsong();
  } else if (s === 'summer') {
    state.ambientT = range(state.rng, 2.5, 5);
    audio.cricket();
  } else {
    state.ambientT = 6;
  }
}

// Step the cosmetic particles: flying coins, harvest bursts, water drops.
export function stepParticles(state, dt) {
  for (const c of state.coinsFlying) c.t += dt;
  state.coinsFlying = state.coinsFlying.filter((c) => c.t < c.delay + c.dur + 0.1);
  for (const b of state.bursts) b.t += dt;
  state.bursts = state.bursts.filter((b) => b.t < 0.7);
  for (const d of state.waterDrops) {
    d.t += dt;
    d.y += d.vy * dt;
    d.x += d.vx * dt;
  }
  state.waterDrops = state.waterDrops.filter((d) => d.t < 0.6 && d.y < 800);
  state.pondRippleT += dt;
}
