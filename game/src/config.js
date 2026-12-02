// Bloomhollow — tuning numbers, crop definitions, seasons and layout.
// One job: every number the rest of the game reads lives here.
export const W = 1280;
export const H = 800;

export const GOAL_COINS = 150;
export const DAYS_TOTAL = 12;
export const DAYS_PER_SEASON = 3;
export const DAY_LEN = 60; // seconds of play per day
export const START_COINS = 24;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

// Moisture 0..100. A bed watered to ~90 stays damp through a spring day;
// summer dries faster, so a second watering is needed there.
export const DRY_RATE = { Spring: 1.0, Summer: 1.6, Autumn: 1.1, Winter: 0.7 };
export const WATER_RATE = 60; // moisture gained per second of watering
export const CAN_DRAIN = 12; // can units drained per second of watering
export const CAN_MAX = 100;
export const CAN_REFILL = 80; // units per second at the pond
export const WITHER_DRY_DAWNS = 2;

// Growth: progress 0..1 while the bed is damp. Season multiplier applies on
// top of the crop's own mature time. Winter halves everything except lettuce.
export const CROPS = {
  carrot: {
    key: 'carrot', name: 'Carrot', full: 'Amber Carrot', season: 'Spring',
    matureDays: 2, seedCost: 4, sell: 7,
    leaf: '#3f9e3a', fruit: '#e07b2a', seedColor: '#e07b2a',
  },
  tomato: {
    key: 'tomato', name: 'Tomato', full: 'Sun Tomato', season: 'Summer',
    matureDays: 3, seedCost: 6, sell: 11,
    leaf: '#2f8f33', fruit: '#e23b2e', seedColor: '#e23b2e',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Pumpkin', full: 'Moon Pumpkin', season: 'Autumn',
    matureDays: 4, seedCost: 8, sell: 16,
    leaf: '#3c8a3c', fruit: '#f08c1e', seedColor: '#f08c1e',
  },
  lettuce: {
    key: 'lettuce', name: 'Lettuce', full: 'Frost Lettuce', season: 'Winter',
    matureDays: 1, seedCost: 2, sell: 4,
    leaf: '#7cc46a', fruit: '#cfe8b0', seedColor: '#9ed68a',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'lettuce'];
export const START_SEEDS = { carrot: 3, tomato: 2, pumpkin: 1, lettuce: 2 };
export const SEASON_BONUS = 5; // coins paid when a season turns
export const GOLDEN_CHANCE = 0.1; // a planted crop may come up golden (3x sell)
export const GOLDEN_MULT = 3;

export const APHID_DAILY_CHANCE = 0.22; // per planted bed, each dawn
export const APHID_MAX = 3;
export const WEED_DAILY_CHANCE = 0.2; // per empty bed, each dawn
export const APHID_DRAIN = 0.004; // growth progress nibbled per second

export const PLAYER_SPEED = 265;
export const PLAYER_R = 15;
export const NEAR_BED = 135; // px from a bed centre to act on it
export const NEAR_POND = 135;
export const NEAR_STALL = 150;

// Layout (logical 1280x800).
export const BEDS = { cols: 4, rows: 3, w: 180, h: 110, x0: 250, y0: 170, dx: 220, dy: 150 };
export const POND = { x: 110, y: 600, rx: 95, ry: 48 };
export const STALL = { x: 1145, y: 150, w: 122, h: 155 };
export const TREE = { x: 82, y: 205 };
export const PLAYER_START = { x: 620, y: 645 };

export function seasonOfDay(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function seasonMultiplier(crop, season) {
  if (season === 'Winter' && crop.key !== 'lettuce') return 0.5;
  if (crop.season === season) return 1.5;
  return 1;
}
export function bedCenter(i) {
  const col = i % BEDS.cols;
  const row = Math.floor(i / BEDS.cols);
  return { x: BEDS.x0 + col * BEDS.dx + BEDS.w / 2, y: BEDS.y0 + row * BEDS.dy + BEDS.h / 2 };
}
export function bedRect(i) {
  const col = i % BEDS.cols;
  const row = Math.floor(i / BEDS.cols);
  return { x: BEDS.x0 + col * BEDS.dx, y: BEDS.y0 + row * BEDS.dy, w: BEDS.w, h: BEDS.h };
}
