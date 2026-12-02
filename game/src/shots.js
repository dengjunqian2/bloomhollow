// Staged screenshot scenes: each builds a real playable state at a chosen
// moment, then freezes it (render only, no simulation) so the screenshot is
// a true render of the game's own code. Reached with ?shot=NAME&seed=7.
import { createWorld } from './world.js';
import { plantCrop } from './crops.js';
import { makeWeather, makeButterflies, makeFireflies } from './seasons.js';
import { seasonOfDay } from './config.js';

function base(seed, day, coins) {
  const world = createWorld(seed);
  world.state = 'play';
  world.day = day;
  world.coins = coins;
  world.dayTime = 24; // mid-day
  world.time = 12;
  const season = seasonOfDay(day);
  const counts = { Spring: 26, Summer: 14, Autumn: 44, Winter: 70 };
  world.weather = makeWeather(season, world.rng, counts[season]);
  world.butterflies = season === 'Spring' ? makeButterflies(world.rng, 4) : [];
  world.fireflies = season === 'Summer' ? makeFireflies(world.rng, 10) : [];
  return world;
}

function setBed(world, i, crop, progress, moisture = 70, golden = false) {
  const bed = world.beds[i];
  plantCrop(bed, crop, golden);
  bed.progress = progress;
  bed.moisture = moisture;
}

export const SHOT_SCENES = {
  // Day 1 of Spring: Wren watering fresh sprouts, a few coins.
  spring(world) {
    setBed(world, 0, 'carrot', 0.12, 55);
    setBed(world, 1, 'carrot', 0.05, 20);
    setBed(world, 4, 'lettuce', 0.3, 65);
    setBed(world, 5, 'tomato', 0.08, 45);
    setBed(world, 9, 'carrot', 0.18, 60);
    world.player.x = 560; world.player.y = 610;
    world.player.watering = true;
    world.can = 78;
    world.selectedSeed = 'carrot';
    world.hint = '★ Water the beds — thirsty crops stop growing';
    world.weather[0].x = 300; world.weather[0].y = 200;
  },
  // Summer: ripe tomatoes on the beds, an aphid on one bed, a small pouch.
  summer(world) {
    setBed(world, 0, 'tomato', 1, 60);
    setBed(world, 1, 'tomato', 0.55, 55);
    setBed(world, 2, 'carrot', 0.15, 40);
    setBed(world, 3, 'lettuce', 0.75, 65);
    setBed(world, 4, 'carrot', 0.1, 25);
    setBed(world, 6, 'tomato', 0.9, 50);
    setBed(world, 7, 'lettuce', 1, 70);
    setBed(world, 8, 'carrot', 0.5, 45);
    world.beds[6].aphid = true;
    world.pouch = { carrot: 2, tomato: 1, pumpkin: 0, lettuce: 0 };
    world.player.x = 560; world.player.y = 610;
    world.can = 64;
    world.selectedSeed = 'tomato';
    world.seeds = { carrot: 5, tomato: 4, pumpkin: 3, lettuce: 1 };
    world.hint = '★ An aphid is chewing the tomatoes — shoo it with Space';
  },
  // Autumn: ripe pumpkins, a fuller pouch, around 96 coins.
  autumn(world) {
    setBed(world, 4, 'carrot', 1, 55);
    setBed(world, 5, 'tomato', 0.6, 50);
    setBed(world, 6, 'pumpkin', 1, 60);
    setBed(world, 7, 'pumpkin', 1, 62);
    setBed(world, 8, 'carrot', 0.2, 35);
    setBed(world, 9, 'tomato', 1, 58);
    setBed(world, 10, 'lettuce', 0.4, 45);
    setBed(world, 11, 'carrot', 0.7, 52);
    world.pouch = { carrot: 4, tomato: 3, pumpkin: 2, lettuce: 1 };
    world.player.x = 560; world.player.y = 610;
    world.can = 52;
    world.selectedSeed = 'pumpkin';
    world.seeds = { carrot: 2, tomato: 2, pumpkin: 1, lettuce: 3 };
    world.hint = '★ Sell the harvest at the stall — the festival needs 150 coins';
  },
  // Winter snow: frost lettuce growing, around 138 coins, close to the goal.
  winter(world) {
    setBed(world, 0, 'lettuce', 0.85, 60);
    setBed(world, 1, 'lettuce', 0.5, 55);
    setBed(world, 2, 'lettuce', 0.15, 40);
    setBed(world, 4, 'lettuce', 0.6, 58);
    setBed(world, 6, 'lettuce', 0.2, 35);
    setBed(world, 0, 'lettuce', 0.85, 60, true); // one golden sprout
    world.pouch = { carrot: 1, tomato: 2, pumpkin: 3, lettuce: 2 };
    world.player.x = 560; world.player.y = 610;
    world.can = 88;
    world.selectedSeed = 'lettuce';
    world.seeds = { carrot: 0, tomato: 0, pumpkin: 0, lettuce: 4 };
    world.hint = '★ The last day — frost lettuce loves the cold';
  },
};

export function buildShotWorld(name, seed) {
  const scene = SHOT_SCENES[name];
  if (!scene) return null;
  const day = name === 'spring' ? 1 : name === 'summer' ? 5 : name === 'autumn' ? 8 : 12;
  const coins = name === 'spring' ? 24 : name === 'summer' ? 58 : name === 'autumn' ? 96 : 138;
  const world = base(seed, day, coins);
  scene(world);
  return world;
}
