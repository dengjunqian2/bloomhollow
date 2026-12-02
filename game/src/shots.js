// Staged screenshot scenes: each builds a real, frozen game state at a
// chosen moment (?shot=NAME&seed=7), rendered only, never simulated.
// The scenes are built from the same state the player plays with, so the
// screenshots show the real game.
import { createState, season } from './state.js';
import { buildWeather, weatherCount } from './seasons.js';
import { makeRng, hashSeed } from './rng.js';
import { bedRect } from './world.js';

function makeView(state, time) {
  const rng = makeRng(hashSeed(`view-${state.seed}-${season(state)}`));
  return {
    time,
    season: season(state),
    weather: buildWeather(season(state), rng, weatherCount(season(state))),
    butterflies: [
      { x: 300, y: 200, speed: 0.5, phase: 0, color: '#f7b8c4' },
      { x: 500, y: 300, speed: 0.4, phase: 2, color: '#ffd94d' },
      { x: 900, y: 220, speed: 0.6, phase: 4, color: '#c9a7eb' },
    ],
    fireflies: Array.from({ length: 8 }, (_, i) => ({
      x: 200 + ((i * 137) % 900),
      y: 300 + ((i * 89) % 350),
      phase: i * 0.8,
    })),
  };
}

function plant(state, bedId, kind, progress, opts = {}) {
  const bed = state.beds[bedId];
  bed.crop = {
    kind,
    progress,
    stage: 0,
    golden: !!opts.golden,
    dryDawns: 0,
  };
  bed.moisture = opts.moisture ?? 78;
  if (opts.aphid) bed.aphid = true;
  if (opts.weed) bed.weed = true;
  if (opts.pop) bed.popT = 0.2;
}

export function buildShot(name, seed) {
  const state = createState(seed);
  state.mode = 'shot';

  if (name === 'spring') {
    // Day 1 of Spring: Wren watering fresh sprouts, a few coins, the
    // calendar on Spring day 1.
    state.day = 1;
    state.dayTime = 14;
    state.coins = 8;
    state.seeds = { carrot: 1, tomato: 1, pumpkin: 0, lettuce: 1 };
    plant(state, 0, 'carrot', 0.08, { moisture: 82 });
    plant(state, 1, 'carrot', 0.12, { moisture: 88 });
    plant(state, 2, 'carrot', 0.05, { moisture: 74 });
    plant(state, 3, 'lettuce', 0.3, { moisture: 70 });
    const b1 = bedRect(1, 0);
    state.player.x = b1.cx;
    state.player.y = b1.y + 130;
    state.player.watering = true;
    state.player.facing = -1;
    state.can = 72;
    state.waterDrops = [
      { x: b1.cx - 20, y: b1.cy - 20, vx: 0, vy: 60, t: 0.1 },
      { x: b1.cx + 10, y: b1.cy - 34, vx: 0, vy: 60, t: 0.25 },
      { x: b1.cx + 30, y: b1.cy - 12, vx: 0, vy: 60, t: 0.05 },
    ];
    return { state, view: makeView(state, 3.2) };
  }

  if (name === 'summer') {
    // Summer: ripe tomatoes on the beds, an aphid on one bed, the pouch
    // holding a small sell value.
    state.day = 5;
    state.dayTime = 38; // late day: fireflies start to glow
    state.coins = 41;
    state.seeds = { carrot: 1, tomato: 2, pumpkin: 0, lettuce: 1 };
    plant(state, 0, 'tomato', 1, { moisture: 64 });
    plant(state, 1, 'tomato', 1, { moisture: 58, aphid: true });
    plant(state, 2, 'tomato', 1, { moisture: 70 });
    plant(state, 3, 'tomato', 0.72, { moisture: 66 });
    plant(state, 4, 'carrot', 0.5, { moisture: 60 });
    state.pouch = { carrot: 0, tomato: 2, pumpkin: 0, lettuce: 0 };
    const b0 = bedRect(0, 0);
    state.player.x = b0.cx + 40;
    state.player.y = b0.y + 140;
    state.player.facing = 1;
    state.can = 55;
    return { state, view: makeView(state, 5.6) };
  }

  if (name === 'autumn') {
    // Autumn: ripe pumpkins, a fuller pouch, around 96 coins.
    state.day = 8;
    state.dayTime = 30;
    state.coins = 96;
    state.seeds = { carrot: 2, tomato: 0, pumpkin: 2, lettuce: 1 };
    plant(state, 0, 'pumpkin', 1, { moisture: 60 });
    plant(state, 1, 'pumpkin', 1, { moisture: 55 });
    plant(state, 2, 'pumpkin', 1, { moisture: 62, golden: true });
    plant(state, 3, 'pumpkin', 0.8, { moisture: 58 });
    plant(state, 4, 'carrot', 1, { moisture: 66 });
    plant(state, 5, 'lettuce', 0.6, { moisture: 70 });
    state.pouch = { carrot: 2, tomato: 0, pumpkin: 3, lettuce: 0 };
    state.player.x = 865;
    state.player.y = 745;
    state.player.facing = -1;
    state.can = 80;
    return { state, view: makeView(state, 8.1) };
  }

  // Winter (default): snow, frost lettuce growing, around 138 coins,
  // close to the 150 goal.
  state.day = 11;
  state.dayTime = 20;
  state.coins = 138;
  state.seeds = { carrot: 0, tomato: 0, pumpkin: 0, lettuce: 3 };
  plant(state, 0, 'lettuce', 0.55, { moisture: 72 });
  plant(state, 1, 'lettuce', 0.8, { moisture: 68 });
  plant(state, 2, 'lettuce', 0.35, { moisture: 76 });
  plant(state, 3, 'lettuce', 1, { moisture: 60 });
  plant(state, 4, 'carrot', 0.4, { moisture: 50 });
  state.pouch = { carrot: 0, tomato: 0, pumpkin: 0, lettuce: 1 };
  state.selected = 'lettuce';
  const b1 = bedRect(1, 0);
  state.player.x = b1.cx;
  state.player.y = b1.y + 130;
  state.player.facing = 1;
  state.can = 64;
  return { state, view: makeView(state, 2.4) };
}
