// Bloomhollow tuning: every number that shapes the game lives here.
export const VIEW_W = 1280;
export const VIEW_H = 800;

// A year is 12 days, 3 days a season. One in-game day lasts this long in
// real seconds while the player is on the garden screen.
export const DAY_LENGTH = 60;

// How many beds, and the size of the garden grid.
export const BED_COLS = 3;
export const BED_ROWS = 4;
export const BED_W = 170;
export const BED_H = 100;
export const BED_GAP_X = 24;
export const BED_GAP_Y = 18;
export const BED_ORIGIN_X = 64;
export const BED_ORIGIN_Y = 96;

// The pond refills the can; the stall is where seeds are bought and
// harvests are sold.
export const POND = { x: 830, y: 180, rx: 130, ry: 68 };
export const STALL = { x: 720, y: 560, w: 290, h: 150 };
export const POND_REFILL_RANGE = 170;
export const STALL_RANGE = 190;
export const BED_RANGE = 135;

// The player walks this fast, in pixels per second.
export const PLAYER_SPEED = 235;
export const PLAYER_START = { x: 340, y: 680 };

// Water: the can holds this much, drains this fast while watering, and
// moisture rises this fast on the bed being watered.
export const CAN_MAX = 100;
export const CAN_DRAIN_PER_SEC = 12;
export const WATER_PER_SEC = 60;
// Moisture falls this fast per second, per season. Summer drying is the
// one to watch: watering must keep up with it.
export const DRY_PER_SEC = { spring: 2.2, summer: 3.6, autumn: 2.6, winter: 1.4 };
// A bed only grows while it is at least this wet.
export const GROW_MIN_MOISTURE = 5;
// At dawn a bed drier than this counts as a dry dawn; two dry dawns in a
// row wither the crop.
export const DRY_DAWN_MOISTURE = 10;

// Growth: a crop matures after this many wet seconds times its mature
// days, before the season multiplier. Carrot: 2 * 25 = 50 wet seconds.
export const GROW_SECONDS_PER_DAY = 50;
// Growth speed multipliers by season. A crop in its own season grows
// 1.5x; in Winter everything grows at half speed except Frost Lettuce.
export const SEASON_GROWTH = { spring: 1, summer: 1, autumn: 1, winter: 0.5 };
export const IN_SEASON_MULT = 1.5;

// Money: the anchors the spec fixes. Carrot seed 4 coins, carrot sells 7.
// Slower crops cost more and sell for more.
export const START_COINS = 24;
export const GOAL_COINS = 150;
export const SEASON_BONUS = 6;
export const START_SEEDS = { carrot: 2, tomato: 1, pumpkin: 0, lettuce: 1 };

// Pests and weeds: average seconds between spawns, and how many may be
// active at once.
export const APHID_EVERY = [16, 26];
export const APHID_MAX = 3;
export const WEED_EVERY = [22, 34];
export const WEED_MAX = 3;
// An aphid nibbles this much growth progress per second while it sits.
export const APHID_NIBBLE_PER_SEC = 0.002;

// A golden sprout is worth triple. About one bed per season is chosen.
export const GOLDEN_MULT = 3;

// Coins fly to the counter for this long after a sale.
export const COIN_FLY_SECONDS = 0.8;
