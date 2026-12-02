// Pests and weeds: aphids nibble planted crops, weeds sprout on empty beds.
// Both are cleared with Space near the bed.
import { APHID_DAILY_CHANCE, APHID_MAX, WEED_DAILY_CHANCE, APHID_DRAIN } from './config.js';
import { chance } from './random.js';

// At each dawn, roll for new aphids on planted beds and weeds on empty beds.
export function dawnPests(world) {
  const rng = world.rng;
  let aphids = world.beds.filter((b) => b.aphid).length;
  for (const bed of world.beds) {
    if (bed.crop && !bed.aphid && aphids < APHID_MAX && chance(rng, APHID_DAILY_CHANCE)) {
      bed.aphid = true;
      aphids++;
    }
    if (!bed.crop && !bed.weed && chance(rng, WEED_DAILY_CHANCE)) {
      bed.weed = true;
    }
  }
}

// An aphid on a bed slowly nibbles its growth away.
export function updatePests(world, dt) {
  for (const bed of world.beds) {
    if (bed.aphid && bed.crop) {
      bed.progress = Math.max(0, bed.progress - APHID_DRAIN * dt);
    }
  }
}

export function shooAphid(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.aphid) return false;
  bed.aphid = false;
  return true;
}

export function clearWeed(world, bedIndex) {
  const bed = world.beds[bedIndex];
  if (!bed || !bed.weed) return false;
  bed.weed = false;
  return true;
}
