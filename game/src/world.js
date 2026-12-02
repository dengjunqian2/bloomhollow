// The garden's fixed geography: bed positions, the pond, the stall, and
// the nearest-bed / nearest-place helpers the player interacts with.
import { BED_COLS, BED_ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y, BED_ORIGIN_X, BED_ORIGIN_Y, POND, STALL } from './tuning.js';

export function bedRect(col, row) {
  return {
    x: BED_ORIGIN_X + col * (BED_W + BED_GAP_X),
    y: BED_ORIGIN_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
    cx: BED_ORIGIN_X + col * (BED_W + BED_GAP_X) + BED_W / 2,
    cy: BED_ORIGIN_Y + row * (BED_H + BED_GAP_Y) + BED_H / 2,
  };
}

export function buildBeds() {
  const beds = [];
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      beds.push({
        id: row * BED_COLS + col,
        col,
        row,
        ...bedRect(col, row),
        crop: null, // { kind, progress, stage, golden, dryDawns }
        moisture: 0,
        weed: false,
        aphid: false,
        popT: 0, // growth-stage pop animation, seconds left
        sparkleT: 0,
      });
    }
  }
  return beds;
}

export function nearestBed(beds, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of beds) {
    const d = Math.hypot(b.cx - x, b.cy - y);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return { bed: best, dist: bestD };
}

export function distToPond(x, y) {
  const dx = (x - POND.x) / POND.rx;
  const dy = (y - POND.y) / POND.ry;
  return Math.hypot(dx, dy) * Math.min(POND.rx, POND.ry);
}

export function nearPond(x, y) {
  return Math.hypot(x - POND.x, y - POND.y) < 170;
}

export function nearStall(x, y) {
  const cx = STALL.x + STALL.w / 2;
  const cy = STALL.y + STALL.h / 2;
  return Math.hypot(x - cx, y - cy) < 190;
}

export function stallCenter() {
  return { x: STALL.x + STALL.w / 2, y: STALL.y + STALL.h / 2 };
}
