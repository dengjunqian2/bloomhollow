// Seasons: palettes, weather and the little life that drifts across the
// garden — petals in Spring, bright sun in Summer, leaves in Autumn, snow
// in Winter, plus butterflies and fireflies.
import { W, H } from './config.js';

export const PALETTES = {
  Spring: {
    grassA: '#82c95a', grassB: '#77bd4e', sky: '#e8f7d8', light: 'rgba(255,255,220,0.10)',
    tree: '#5da244', treeTrunk: '#7a5230', accent: '#f2a7c3', label: 'Spring',
  },
  Summer: {
    grassA: '#63b844', grassB: '#58a83c', sky: '#d8f2c0', light: 'rgba(255,250,180,0.16)',
    tree: '#3f8f33', treeTrunk: '#6e4a28', accent: '#ffd94d', label: 'Summer',
  },
  Autumn: {
    grassA: '#c9a24e', grassB: '#bd9544', sky: '#f2e2b8', light: 'rgba(255,200,120,0.12)',
    tree: '#d07f2e', treeTrunk: '#6e4a28', accent: '#e07b2a', label: 'Autumn',
  },
  Winter: {
    grassA: '#cdd8cc', grassB: '#c0cec0', sky: '#e8eef0', light: 'rgba(255,255,255,0.22)',
    tree: '#8fae94', treeTrunk: '#5e4630', accent: '#9fc8e8', label: 'Winter',
  },
};

export function palette(season) {
  return PALETTES[season];
}

// One weather particle, seeded so staged screenshots are stable.
export function makeWeather(season, rng, count) {
  const arr = [];
  for (let i = 0; i < count; i++) {
    const kind = season === 'Spring' ? 'petal' : season === 'Autumn' ? 'leaf' : season === 'Winter' ? 'snow' : 'mote';
    arr.push({
      kind,
      x: rng() * W, y: rng() * H,
      vy: kind === 'snow' ? 26 + rng() * 30 : kind === 'leaf' ? 34 + rng() * 26 : kind === 'petal' ? 18 + rng() * 16 : 6 + rng() * 8,
      sway: 10 + rng() * 22, phase: rng() * Math.PI * 2,
      size: kind === 'snow' ? 2 + rng() * 2.5 : 4 + rng() * 4,
      rot: rng() * Math.PI * 2, spin: (rng() - 0.5) * 1.6,
      color: kind === 'petal' ? '#f2a7c3' : kind === 'leaf' ? (rng() < 0.5 ? '#e07b2a' : '#d8b13c') : kind === 'snow' ? '#ffffff' : '#fff8c0',
    });
  }
  return arr;
}

export function updateWeather(world, dt, season) {
  for (const p of world.weather) {
    p.y += p.vy * dt;
    p.phase += dt * 1.4;
    p.x += Math.sin(p.phase) * p.sway * dt;
    p.rot += p.spin * dt;
    if (p.y > H + 12) { p.y = -12; p.x = world.rng() * W; }
    if (p.x < -12) p.x = W + 12;
    if (p.x > W + 12) p.x = -12;
  }
  for (const b of world.butterflies) {
    b.t += dt;
    b.x += Math.cos(b.a) * b.speed * dt;
    b.y += Math.sin(b.a) * b.speed * dt - 6 * dt;
    if (Math.random() < dt * 0.7) b.a += (Math.random() - 0.5) * 1.8;
    if (b.x < 20 || b.x > W - 20 || b.y < 140 || b.y > 640) b.a += Math.PI;
  }
  for (const f of world.fireflies) {
    f.t += dt;
    f.x += Math.sin(f.t * 0.9 + f.phase) * 14 * dt;
    f.y += Math.cos(f.t * 0.7 + f.phase) * 10 * dt;
    f.glow = 0.5 + 0.5 * Math.sin(f.t * 2.4 + f.phase);
  }
}

export function makeButterflies(rng, n) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    arr.push({ x: 150 + rng() * 900, y: 180 + rng() * 350, a: rng() * Math.PI * 2, speed: 26 + rng() * 22, t: rng() * 10, color: rng() < 0.5 ? '#f2a7c3' : '#ffd94d' });
  }
  return arr;
}

export function makeFireflies(rng, n) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    arr.push({ x: 150 + rng() * 900, y: 180 + rng() * 400, t: rng() * 10, phase: rng() * Math.PI * 2, glow: 0.5 });
  }
  return arr;
}
