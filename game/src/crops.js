// Crops: four kinds, each with its own mature time, season, look, seed
// price and sell value, and the growth / moisture / wither rules.
import { DRY_PER_SEC, GROW_MIN_MOISTURE, GROW_SECONDS_PER_DAY, SEASON_GROWTH, IN_SEASON_MULT, GOLDEN_MULT, APHID_NIBBLE_PER_SEC } from './tuning.js';

export const CROPS = {
  carrot: {
    key: 'carrot', name: 'Amber Carrot', seedKey: 'Digit1',
    matureDays: 2, season: 'spring',
    seedCost: 4, sellValue: 7,
    leaf: '#3f9e4d', fruit: '#e8821e', fruitDark: '#c96a12',
  },
  tomato: {
    key: 'tomato', name: 'Sun Tomato', seedKey: 'Digit2',
    matureDays: 3, season: 'summer',
    seedCost: 6, sellValue: 11,
    leaf: '#2f8f3a', fruit: '#e23b2e', fruitDark: '#b3271d',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Moon Pumpkin', seedKey: 'Digit3',
    matureDays: 4, season: 'autumn',
    seedCost: 8, sellValue: 15,
    leaf: '#4a7d2e', fruit: '#f08c1a', fruitDark: '#cf7210',
  },
  lettuce: {
    key: 'lettuce', name: 'Frost Lettuce', seedKey: 'Digit4',
    matureDays: 1, season: 'winter',
    seedCost: 3, sellValue: 5,
    leaf: '#7cc46a', fruit: '#a8e08a', fruitDark: '#6db35a',
  },
};

export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'lettuce'];

// Visible growth stages from sprout to mature.
export function stageOf(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.55) return 2;
  if (progress >= 0.25) return 1;
  return 0;
}

export function growthMultiplier(kind, season) {
  const def = CROPS[kind];
  let mult = SEASON_GROWTH[season];
  if (def.season === season) mult = IN_SEASON_MULT;
  // Frost Lettuce ignores Winter's slow-down: it is a winter crop.
  if (kind === 'lettuce' && season === 'winter') mult = 1;
  return mult;
}

// One simulation step for a single bed: drying, growth, aphid nibbling,
// and the stage-advance pop animation.
export function stepBed(bed, dt, season) {
  if (bed.popT > 0) bed.popT -= dt;
  if (bed.sparkleT > 0) bed.sparkleT -= dt;
  if (!bed.crop) {
    bed.moisture = Math.max(0, bed.moisture - DRY_PER_SEC[season] * dt * 0.5);
    return;
  }
  bed.moisture = Math.max(0, bed.moisture - DRY_PER_SEC[season] * dt);
  const def = CROPS[bed.crop.kind];
  if (bed.aphid) {
    bed.crop.progress = Math.max(0, bed.crop.progress - APHID_NIBBLE_PER_SEC * dt);
    return; // aphids nibble and block growth
  }
  if (bed.moisture > GROW_MIN_MOISTURE) {
    const before = stageOf(bed.crop.progress);
    const rate = growthMultiplier(bed.crop.kind, season) / (def.matureDays * GROW_SECONDS_PER_DAY);
    bed.crop.progress = Math.min(1, bed.crop.progress + rate * dt);
    const after = stageOf(bed.crop.progress);
    if (after > before) {
      bed.popT = 0.35; // small pop when a crop advances a stage
      bed.sparkleT = 0.5;
    }
  }
}

// Water the bed: the can gives up `amount`, moisture rises 60 per second
// of watering. Returns how much moisture was added.
export function waterBed(bed, dt, amount) {
  const add = Math.min(60 * dt, 100 - bed.moisture);
  bed.moisture += add;
  return add;
}

// A planted bed's sell value, triple for a golden sprout.
export function harvestValue(bed) {
  if (!bed.crop) return 0;
  const v = CROPS[bed.crop.kind].sellValue;
  return bed.crop.golden ? v * GOLDEN_MULT : v;
}

// Dawn bookkeeping for one bed. Returns 'withered' when the crop is lost,
// 'dry' when it counted a dry dawn, or null.
export function dawnBed(bed) {
  if (!bed.crop) return null;
  if (bed.moisture < 10) {
    bed.crop.dryDawns += 1;
    if (bed.crop.dryDawns >= 2) {
      bed.crop = null;
      bed.moisture = 0;
      return 'withered';
    }
    return 'dry';
  }
  bed.crop.dryDawns = 0;
  return null;
}
