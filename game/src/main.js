// Main loop and states: title, playing, paused, dawn summary, won,
// lost, and the frozen staged-shot mode (?shot=NAME&seed=7).
import { VIEW_W, VIEW_H, DAY_LENGTH, PLAYER_SPEED, PLAYER_START, BED_RANGE, CAN_MAX, CAN_DRAIN_PER_SEC, GOAL_COINS } from './tuning.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createState, season, buySeed, sellPouch, plantInBed, harvestBed, runDawn, dismissSummary, ambientTick, stepParticles, addCoins, pouchValue } from './state.js';
import { stepBed, waterBed, CROPS, CROP_ORDER } from './crops.js';
import { stepPests, clearNearest } from './pests.js';
import { buildWeather, weatherCount, seasonOfDay } from './seasons.js';
import { nearestBed, nearPond, nearStall, buildBeds } from './world.js';
import { drawGame } from './render.js';
import { buildShot } from './shots.js';
import { makeRng, hashSeed } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = parseInt(params.get('seed') || '7', 10) || 7;

const input = createInput(canvas);
const audio = createAudio();

let state;
let view;
let lastSeason = null;
let refillPlayed = false;

function makeView(st) {
  const rng = makeRng(hashSeed(`view-${st.seed}-${seasonOfDay(st.day)}`));
  return {
    time: 0,
    season: seasonOfDay(st.day),
    weather: buildWeather(seasonOfDay(st.day), rng, weatherCount(seasonOfDay(st.day))),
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

function refreshViewSeason() {
  const s = seasonOfDay(state.day);
  if (s !== view.season) {
    view.season = s;
    const rng = makeRng(hashSeed(`view-${state.seed}-${s}`));
    view.weather = buildWeather(s, rng, weatherCount(s));
  }
}

function startFresh() {
  state = createState(7);
  view = makeView(state);
  lastSeason = seasonOfDay(1);
}

if (shotName) {
  // Staged screenshot: a frozen, playable-looking state, render only.
  const built = buildShot(shotName, seedParam);
  state = built.state;
  view = built.view;
  state.mode = 'shot';
} else {
  startFresh();
}

// ---------------------------------------------------------------- actions

function tryInteract() {
  const p = state.player;
  const { bed, dist } = nearestBed(state.beds, p.x, p.y);
  if (dist > BED_RANGE) {
    state.message = 'Walk closer to a bed first';
    state.messageT = 1.5;
    return;
  }
  if (bed.crop && bed.crop.progress >= 1) {
    const got = harvestBed(state, bed);
    if (got) {
      audio.harvest();
      state.message = got.golden
        ? `Golden ${CROPS[got.kind].name} harvested — worth ${got.value} coins!`
        : `${CROPS[got.kind].name} harvested`;
      state.messageT = 2;
    }
    return;
  }
  const res = plantInBed(state, bed);
  if (res === 'planted') {
    audio.plant();
  } else if (res === 'weed') {
    state.message = 'Weeds choke this bed — press Space to clear them';
    state.messageT = 2;
  } else if (res === 'seeds') {
    state.message = `No ${CROPS[state.selected].name} seeds — buy some at the stall (B)`;
    state.messageT = 2;
  } else if (res === 'occupied') {
    state.message = 'This bed is already planted — water it (hold E)';
    state.messageT = 2;
  }
}

function trySpace() {
  const p = state.player;
  const { bed, dist } = nearestBed(state.beds, p.x, p.y);
  if (dist > BED_RANGE) return;
  const what = clearNearest(bed);
  if (what === 'aphid') {
    audio.shoo();
    state.message = 'Aphid shooed away!';
    state.messageT = 1.5;
  } else if (what === 'weed') {
    audio.rustle();
    state.message = 'Weeds cleared';
    state.messageT = 1.5;
  }
}

function tryBuy() {
  if (!nearStall(state.player.x, state.player.y)) {
    state.message = 'Go to the market stall to buy seeds';
    state.messageT = 1.5;
    return;
  }
  if (buySeed(state)) {
    audio.buy();
    state.message = `${CROPS[state.selected].name} seed bought`;
    state.messageT = 1.5;
  } else {
    state.message = 'Not enough coins for that seed';
    state.messageT = 2;
  }
}

function trySell() {
  if (!nearStall(state.player.x, state.player.y)) {
    state.message = 'Go to the market stall to sell';
    state.messageT = 1.5;
    return;
  }
  const value = sellPouch(state);
  if (value > 0) {
    audio.coin();
    state.message = `Sold the harvest for ${value} coins!`;
    state.messageT = 2;
  } else {
    state.message = 'Your pouch is empty — harvest something first';
    state.messageT = 2;
  }
}

// ---------------------------------------------------------------- update

function updatePlaying(dt) {
  const p = state.player;
  // Movement.
  let mx = 0;
  let my = 0;
  if (input.held.has('KeyW') || input.held.has('ArrowUp')) my -= 1;
  if (input.held.has('KeyS') || input.held.has('ArrowDown')) my += 1;
  if (input.held.has('KeyA') || input.held.has('ArrowLeft')) mx -= 1;
  if (input.held.has('KeyD') || input.held.has('ArrowRight')) mx += 1;
  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x = Math.max(24, Math.min(VIEW_W - 24, p.x + (mx / len) * PLAYER_SPEED * dt));
    p.y = Math.max(92, Math.min(VIEW_H - 24, p.y + (my / len) * PLAYER_SPEED * dt));
    if (mx !== 0) p.facing = mx > 0 ? 1 : -1;
    p.moving = true;
    p.walkPhase += dt * 10;
  } else {
    p.moving = false;
  }

  // Seed selection.
  for (const key of CROP_ORDER) {
    if (input.wasPressed(CROPS[key].seedKey)) state.selected = key;
  }

  // Pond refill: free, automatic, while standing by the pond.
  if (nearPond(p.x, p.y) && state.can < CAN_MAX) {
    state.can = Math.min(CAN_MAX, state.can + 60 * dt);
    if (state.can >= CAN_MAX && !refillPlayed) {
      audio.refill();
      refillPlayed = true;
    }
  } else if (state.can < CAN_MAX - 1) {
    refillPlayed = false;
  }

  // Hold E to water the nearest bed.
  p.watering = false;
  if (input.held.has('KeyE')) {
    const { bed, dist } = nearestBed(state.beds, p.x, p.y);
    if (dist <= BED_RANGE && state.can > 0 && bed) {
      const drain = Math.min(state.can, CAN_DRAIN_PER_SEC * dt);
      state.can -= drain;
      waterBed(bed, dt, drain);
      p.watering = true;
      audio.waterTick(view.time);
      state.stats.watered += drain;
      if (Math.random() < 0.5) {
        state.waterDrops.push({
          x: bed.cx + (Math.random() - 0.5) * 60,
          y: bed.cy - 30 - Math.random() * 20,
          vx: (Math.random() - 0.5) * 20,
          vy: 90 + Math.random() * 60,
          t: 0,
        });
      }
    } else if (dist <= BED_RANGE && state.can <= 0) {
      state.message = 'The can is empty — visit the pond';
      state.messageT = 0.5;
    }
  }

  if (input.wasPressed('KeyF')) tryInteract();
  if (input.wasPressed('Space')) trySpace();
  if (input.wasPressed('KeyB')) tryBuy();
  if (input.wasPressed('KeyS')) trySell();

  // World simulation.
  const s = season(state);
  for (const bed of state.beds) stepBed(bed, dt, s);
  stepPests(state.pests, state.beds, dt);
  stepParticles(state, dt);
  ambientTick(state, dt, audio);
  refreshViewSeason();

  if (state.messageT > 0) state.messageT -= dt;

  // The day ends at dawn.
  state.dayTime += dt;
  if (state.dayTime >= DAY_LENGTH) {
    state.dayTime = DAY_LENGTH;
    runDawn(state);
    audio.dawn();
  }
}

function updateSummary(dt) {
  const s = state.summary;
  if (s) {
    // The tally counts up to the coins the dawn brought in.
    if (s.shown < s.earned) s.shown = Math.min(s.earned, s.shown + dt * 40);
  }
  state.summaryT += dt;
}

// ---------------------------------------------------------------- loop

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  view.time += dt;

  // Audio unlocks on the first gesture.
  if (input.clicked || input.held.size > 0) audio.unlock();

  if (state.mode === 'title') {
    if (input.clicked || input.wasPressed('Enter') || input.wasPressed('Space')) {
      audio.unlock();
      state.mode = 'playing';
    }
  } else if (state.mode === 'playing') {
    if (input.wasPressed('KeyP')) {
      state.mode = 'paused';
    } else if (input.wasPressed('KeyM')) {
      audio.toggleMute();
    } else if (input.wasPressed('KeyR')) {
      startFresh();
      state.mode = 'playing';
    } else {
      updatePlaying(dt);
    }
  } else if (state.mode === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Enter')) state.mode = 'playing';
    if (input.wasPressed('KeyR')) {
      startFresh();
      state.mode = 'playing';
    }
    if (input.wasPressed('KeyM')) audio.toggleMute();
  } else if (state.mode === 'summary') {
    updateSummary(dt);
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.clicked) {
      dismissSummary(state);
    }
    if (input.wasPressed('KeyM')) audio.toggleMute();
  } else if (state.mode === 'won' || state.mode === 'lost') {
    state.winT += dt;
    if (input.wasPressed('KeyR')) {
      startFresh();
      state.mode = 'playing';
    }
    if (input.wasPressed('KeyM')) audio.toggleMute();
  }
  // 'shot' mode: render only, no simulation.

  drawGame(ctx, state, view, view.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Win / lose fanfare, once, when the mode changes into them.
let lastMode = state.mode;
const watchEnd = () => {
  if (state.mode !== lastMode) {
    if (state.mode === 'won') audio.win();
    if (state.mode === 'lost') audio.lose();
    lastMode = state.mode;
  }
  setTimeout(watchEnd, 100);
};
watchEnd();

// Small debug hook for the play-test: it drives the same code paths the
// player uses (spawn a pest, add coins, move the clock). It ships in the
// game because the entry is tested by driving it, not by editing it.
window.__bloomhollow = {
  get state() {
    return state;
  },
  get view() {
    return view;
  },
  spawnAphid(bedId) {
    const bed = state.beds.find((b) => b.id === bedId) || state.beds.find((b) => b.crop);
    if (bed) bed.aphid = true;
    return bed ? bed.id : -1;
  },
  spawnWeed(bedId) {
    const bed = state.beds.find((b) => b.id === bedId) || state.beds.find((b) => !b.crop);
    if (bed) bed.weed = true;
    return bed ? bed.id : -1;
  },
  addCoins(n) {
    return addCoins(state, n);
  },
  setCoins(n) {
    state.coins = n;
    return state.coins;
  },
  setDayTime(t) {
    state.dayTime = t;
    return state.dayTime;
  },
  setDay(d) {
    state.day = d;
    state.dayTime = 0;
    refreshViewSeason();
    return state.day;
  },
  teleport(x, y) {
    state.player.x = x;
    state.player.y = y;
  },
  plantAt(bedId, kind) {
    const bed = state.beds.find((b) => b.id === bedId);
    if (!bed) return false;
    bed.crop = { kind, progress: 0, stage: 0, golden: false, dryDawns: 0 };
    return true;
  },
  pouchValue() {
    return pouchValue(state);
  },
  isMuted() {
    return audio.muted;
  },
};

requestAnimationFrame(frame);
