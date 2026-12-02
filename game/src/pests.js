// Pests and weeds: aphids that nibble planted beds, weeds that choke
// empty ones. Space near a bed shoos the aphid or clears the weed.
import { APHID_EVERY, APHID_MAX, WEED_EVERY, WEED_MAX } from './tuning.js';
import { range } from './rng.js';

export function createPestState(rng) {
  return {
    rng,
    aphidTimer: range(rng, APHID_EVERY[0], APHID_EVERY[1]),
    weedTimer: range(rng, WEED_EVERY[0], WEED_EVERY[1]),
  };
}

export function stepPests(state, beds, dt) {
  state.aphidTimer -= dt;
  if (state.aphidTimer <= 0) {
    state.aphidTimer = range(state.rng, APHID_EVERY[0], APHID_EVERY[1]);
    const planted = beds.filter((b) => b.crop && !b.aphid);
    const active = beds.filter((b) => b.aphid).length;
    if (planted.length > 0 && active < APHID_MAX) {
      const bed = planted[Math.floor(state.rng() * planted.length)];
      bed.aphid = true;
    }
  }
  state.weedTimer -= dt;
  if (state.weedTimer <= 0) {
    state.weedTimer = range(state.rng, WEED_EVERY[0], WEED_EVERY[1]);
    const empty = beds.filter((b) => !b.crop && !b.weed);
    const active = beds.filter((b) => b.weed).length;
    if (empty.length > 0 && active < WEED_MAX) {
      const bed = empty[Math.floor(state.rng() * empty.length)];
      bed.weed = true;
    }
  }
}

// Space near a bed: shoo its aphid, or clear its weed. Returns what happened.
export function clearNearest(bed) {
  if (bed.aphid) {
    bed.aphid = false;
    return 'aphid';
  }
  if (bed.weed) {
    bed.weed = false;
    return 'weed';
  }
  return null;
}
