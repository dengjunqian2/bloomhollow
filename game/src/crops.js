// Crops and growth: what lives in a bed, how it grows, dries and withers.
// A bed holds at most one crop. Growth needs moisture; a bed left dry
// through two dawns loses its crop.
import { CROPS, DRY_RATE, seasonMultiplier, WITHER_DRY_DAWNS } from './config.js';

export function emptyBed() {
  return { crop: null, progress: 0, moisture: 0, dryDawns: 0, weed: false, aphid: false, golden: false, stagePop: 0, withered: false };
}

export function plantCrop(bed, cropKey, golden) {
  bed.crop = cropKey;
  bed.progress = 0;
  bed.moisture = 0;
  bed.dryDawns = 0;
  bed.weed = false;
  bed.aphid = false;
  bed.golden = golden;
  bed.stagePop = 0;
  bed.withered = false;
}

export function cropDef(bed) {
  return bed.crop ? CROPS[bed.crop] : null;
}

export function isMature(bed) {
  return !!bed.crop && bed.progress >= 1;
}

export function stageOf(bed) {
  if (!bed.crop) return -1;
  return Math.min(3, Math.floor(bed.progress * 4));
}

// Advance one frame of growth. Returns the new stage (for the pop animation).
export function growBed(bed, dt, dayLen, season) {
  if (!bed.crop || bed.withered) return stageOf(bed);
  const before = stageOf(bed);
  if (bed.moisture > 0) {
    const def = CROPS[bed.crop];
    const rate = (1 / def.matureDays) * seasonMultiplier(def, season) / dayLen;
    bed.progress = Math.min(1, bed.progress + rate * dt);
  }
  const after = stageOf(bed);
  if (after > before) bed.stagePop = 1;
  if (bed.stagePop > 0) bed.stagePop = Math.max(0, bed.stagePop - dt * 2.5);
  return after;
}

export function dryBed(bed, dt, season) {
  if (bed.moisture <= 0) return;
  bed.moisture = Math.max(0, bed.moisture - DRY_RATE[season] * dt);
}

// Called at each dawn. Returns 'withered' when a dry crop is lost.
export function dawnBed(bed) {
  if (!bed.crop || bed.withered) return null;
  if (bed.moisture > 0.5) {
    bed.dryDawns = 0;
    return null;
  }
  bed.dryDawns += 1;
  if (bed.dryDawns >= WITHER_DRY_DAWNS) {
    bed.withered = true;
    bed.crop = null;
    bed.progress = 0;
    bed.aphid = false;
    return 'withered';
  }
  return 'dry';
}

export function harvestValue(bed) {
  if (!bed.crop) return 0;
  const def = CROPS[bed.crop];
  return def.sell * (bed.golden ? 3 : 1);
}
