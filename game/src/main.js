// Bloomhollow entry point: canvas setup, the frame loop, staged screenshot
// mode (?shot=NAME&seed=7) and the debug handle the play-test drives.
import { W, H, NEAR_BED } from './config.js';
import { createWorld, nearestBed } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { update, createDebug, seasonOf } from './game.js';
import { render } from './render.js';
import { buildShotWorld } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? 7) || 7;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.width = W;
  canvas.height = H;
}

if (shotName) {
  // Staged screenshot: build the scene, render it once, freeze.
  fitCanvas();
  const world = buildShotWorld(shotName, seed);
  if (world) {
    const nearest = nearestBed(world, NEAR_BED);
    render(ctx, world, nearest);
    document.title = `Bloomhollow — ${shotName}`;
    window.Bloomhollow = { world, shot: shotName };
  }
} else {
  const world = createWorld(seed);
  const input = createInput(canvas);
  const audio = createAudio();
  const debug = createDebug(world, audio);
  window.Bloomhollow = { world, debug, start: () => update(world, input, 0, audio) };
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.firstGesture) audio.ensure();
    update(world, input, dt, audio);
    const nearest = world.state === 'play' ? nearestBed(world, NEAR_BED) : -1;
    render(ctx, world, nearest);
    document.getElementById('status').textContent =
      `Bloomhollow, day ${world.day} of 12, ${seasonOf(world)}, ${world.coins} coins. ${world.hint}`;
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
