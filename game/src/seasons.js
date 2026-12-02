// Seasons and the calendar: 12 days, 3 per season, and the weather and
// palettes that come with each one.
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
export const SEASON_COLORS = {
  spring: '#7fb069',
  summer: '#e9b949',
  autumn: '#c96f2e',
  winter: '#7fa8c9',
};

export function seasonOfDay(day) {
  // Day 1-3 Spring, 4-6 Summer, 7-9 Autumn, 10-12 Winter.
  return SEASONS[Math.min(3, Math.floor((day - 1) / 3))];
}

export function dayInSeason(day) {
  return ((day - 1) % 3) + 1;
}

// The palette each season paints the garden with.
export const PALETTES = {
  spring: {
    grass: '#8ec06a', grassDark: '#7ab356', grassLight: '#a3d184',
    path: '#d9c49a', sky: '#bfe3f2', light: 'rgba(255, 244, 200, 0.10)',
    soil: '#7a5230', soilDark: '#5f3d22', petal: '#f7b8c4',
  },
  summer: {
    grass: '#6faf4e', grassDark: '#5d9c40', grassLight: '#86c165',
    path: '#e0cda0', sky: '#a8d8f0', light: 'rgba(255, 236, 150, 0.16)',
    soil: '#7a5230', soilDark: '#5f3d22', petal: '#fff3a0',
  },
  autumn: {
    grass: '#a8a04e', grassDark: '#93893f', grassLight: '#bfb465',
    path: '#d3b183', sky: '#e8c9a0', light: 'rgba(255, 190, 110, 0.14)',
    soil: '#6e4a2c', soilDark: '#54371f', petal: '#e07b2e',
  },
  winter: {
    grass: '#c9d6cf', grassDark: '#b3c4ba', grassLight: '#dde8e2',
    path: '#d8d2c4', sky: '#c3d4e2', light: 'rgba(200, 220, 255, 0.12)',
    soil: '#5d4630', soilDark: '#473522', petal: '#ffffff',
  },
};

// Weather particles per season, built from a seeded rng so staged shots
// are deterministic.
export function buildWeather(season, rng, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: rng() * 1280,
      y: rng() * 800,
      size: season === 'winter' ? 2 + rng() * 3.5 : 3 + rng() * 4,
      speed: season === 'winter' ? 26 + rng() * 30 : 14 + rng() * 22,
      sway: 10 + rng() * 26,
      phase: rng() * Math.PI * 2,
      rot: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 1.6,
      color: season === 'spring' ? (rng() < 0.7 ? '#f7b8c4' : '#ffffff')
        : season === 'autumn' ? (rng() < 0.5 ? '#e07b2e' : rng() < 0.75 ? '#c94f2e' : '#e8b23a')
        : season === 'winter' ? '#ffffff' : '#fff3a0',
    });
  }
  return out;
}

export function weatherCount(season) {
  return season === 'autumn' ? 64 : season === 'winter' ? 90 : season === 'spring' ? 36 : 18;
}
