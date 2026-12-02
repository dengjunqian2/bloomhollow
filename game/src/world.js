// The world: 12 beds, Wren the gardener, the pond, the market stall, the
// tree, and the little particle bursts (water drops, harvest sparkles,
// flying coins) that make actions feel alive.
import {
  BEDS, POND, STALL, PLAYER_START, PLAYER_SPEED, START_COINS, START_SEEDS,
  bedCenter, bedRect,
} from './config.js';
import { emptyBed } from './crops.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const beds = [];
  for (let i = 0; i < BEDS.cols * BEDS.rows; i++) beds.push(emptyBed());
  return {
    seed,
    rng,
    day: 1,
    dayTime: 0, // seconds into the current day
    coins: START_COINS,
    coinsEarnedToday: 0,
    cropsGrownToday: 0,
    witheredToday: 0,
    seeds: { ...START_SEEDS },
    selectedSeed: 'carrot',
    pouch: { carrot: 0, tomato: 0, pumpkin: 0, lettuce: 0 },
    can: 100,
    player: { x: PLAYER_START.x, y: PLAYER_START.y, vx: 0, vy: 0, facing: 1, walking: false, watering: false },
    beds,
    particles: [],
    coinsFlying: [],
    weather: [],
    butterflies: [],
    fireflies: [],
    goldenThisSeason: false,
    state: 'title', // title | play | summary | paused | won | lost
    summary: null,
    hint: '',
    pausedFrom: null,
    time: 0, // total seconds since the game started (drives ripples, etc.)
  };
}

export function nearestBed(world, maxDist) {
  let best = -1;
  let bestD = maxDist;
  for (let i = 0; i < world.beds.length; i++) {
    const c = bedCenter(i);
    const d = Math.hypot(world.player.x - c.x, world.player.y - c.y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function distToPond(world) {
  return Math.hypot(world.player.x - POND.x, world.player.y - POND.y);
}

export function distToStall(world) {
  const cx = STALL.x + STALL.w / 2;
  const cy = STALL.y + STALL.h / 2;
  return Math.hypot(world.player.x - cx, world.player.y - cy);
}

export function movePlayer(world, input, dt) {
  const p = world.player;
  let dx = 0;
  let dy = 0;
  if (input.held('KeyA') || input.held('ArrowLeft')) dx -= 1;
  if (input.held('KeyD') || input.held('ArrowRight')) dx += 1;
  if (input.held('KeyW') || input.held('ArrowUp')) dy -= 1;
  if (input.held('KeyS') || input.held('ArrowDown')) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    dx /= len; dy /= len;
    p.x += dx * PLAYER_SPEED * dt;
    p.y += dy * PLAYER_SPEED * dt;
    p.facing = dx !== 0 ? Math.sign(dx) : p.facing;
    p.walking = true;
  } else {
    p.walking = false;
  }
  // Keep Wren on the lawn, out of the HUD panels at the bottom.
  p.x = Math.max(28, Math.min(1252, p.x));
  p.y = Math.max(150, Math.min(655, p.y));
  // Do not walk through beds: push out of their rectangles.
  for (let i = 0; i < world.beds.length; i++) {
    const r = bedRect(i);
    const m = 14;
    if (p.x > r.x - m && p.x < r.x + r.w + m && p.y > r.y - m && p.y < r.y + r.h + m) {
      const left = p.x - (r.x - m);
      const right = (r.x + r.w + m) - p.x;
      const top = p.y - (r.y - m);
      const bottom = (r.y + r.h + m) - p.y;
      const min = Math.min(left, right, top, bottom);
      if (min === left) p.x = r.x - m;
      else if (min === right) p.x = r.x + r.w + m;
      else if (min === top) p.y = r.y - m;
      else p.y = r.y + r.h + m;
    }
  }
  // Do not walk into the pond or the stall counter.
  const pd = Math.hypot(p.x - POND.x, p.y - POND.y);
  const pr = 55; // just past the pond's near edge (ry 48)
  if (pd < pr + 12 && pd > 0.01) {
    p.x = POND.x + ((p.x - POND.x) / pd) * (pr + 12);
    p.y = POND.y + ((p.y - POND.y) / pd) * (pr + 12);
  }
  if (p.x > STALL.x - 14 && p.x < STALL.x + STALL.w + 14 && p.y > STALL.y - 14 && p.y < STALL.y + STALL.h + 14) {
    p.y = STALL.y + STALL.h + 14;
  }
  // Clamp again after the push-outs so the player never vibrates at an edge.
  p.x = Math.max(28, Math.min(1252, p.x));
  p.y = Math.max(150, Math.min(655, p.y));
}

export function spawnParticles(world, x, y, n, color, speed = 90, life = 0.7, size = 4) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = speed * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: life * (0.6 + world.rng() * 0.7), maxLife: life,
      size: size * (0.6 + world.rng() * 0.8), color,
    });
  }
}

export function spawnWaterDrops(world, x, y) {
  for (let i = 0; i < 3; i++) {
    world.particles.push({
      x: x + (world.rng() * 30 - 15), y: y + (world.rng() * 10 - 5),
      vx: world.rng() * 20 - 10, vy: 120 + world.rng() * 60,
      life: 0.45, maxLife: 0.45, size: 3, color: '#7ec8f0',
    });
  }
}

export function spawnCoinFly(world, fromX, fromY) {
  world.coinsFlying.push({ x: fromX, y: fromY, t: 0, dur: 0.8 });
}

export function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 160 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const c of world.coinsFlying) c.t += dt;
  world.coinsFlying = world.coinsFlying.filter((c) => c.t < c.dur);
}
