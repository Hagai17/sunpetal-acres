// Sunpetal Acres — game configuration: crops, seasons, tools, economy.
// One file, one job: every number the game balances on lives here.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const PLOT_COUNT = GRID_COLS * GRID_ROWS;

export const CAN_CAPACITY = 10;
export const START_COINS = 20;
export const START_SEEDS = { sunpetal: 6, starcarrot: 4, moonberry: 0, frostmint: 0, pumpkin: 0 };
export const DAYS_PER_SEASON = 7;
export const SEASONS_PER_YEAR = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASONS_PER_YEAR;

// A crop: how long it takes, what it costs, what it sells for, and how it looks.
export const CROPS = {
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', days: 2, cost: 3, sell: 8,
    unlockDay: 1, blurb: 'Fast and sunny. Blooms in two days.',
    petal: '#ffd23e', core: '#ff9d2e', leaf: '#3f9e4d', stem: '#2f7d3a',
  },
  starcarrot: {
    id: 'starcarrot', name: 'Star Carrot', days: 3, cost: 5, sell: 14,
    unlockDay: 1, blurb: 'Steady in every season. Sweet and orange.',
    petal: '#ff8c42', core: '#e85d04', leaf: '#4caf50', stem: '#2f7d3a',
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', days: 3, cost: 6, sell: 18,
    unlockDay: 4, blurb: 'Glows at dusk. Loves long summer nights.',
    petal: '#b388ff', core: '#7c4dff', leaf: '#5e8c61', stem: '#3d6b4f',
  },
  frostmint: {
    id: 'frostmint', name: 'Frost Mint', days: 4, cost: 8, sell: 26,
    unlockDay: 8, blurb: 'Cool and crisp. Winter’s star crop.',
    petal: '#7fe7dc', core: '#2ec4b6', leaf: '#57a773', stem: '#2f6f5e',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Ember Pumpkin', days: 5, cost: 12, sell: 40,
    unlockDay: 11, blurb: 'Slow, heavy, worth the wait. Autumn’s pride.',
    petal: '#ff6d1f', core: '#c1440e', leaf: '#4d7c0f', stem: '#3a5f0b',
  },
};
export const CROP_ORDER = ['sunpetal', 'starcarrot', 'moonberry', 'frostmint', 'pumpkin'];

export const SEASONS = [
  { id: 'spring', name: 'Spring', star: 'sunpetal', sky: '#aee7ff', grass: '#7ec850', goal: 120 },
  { id: 'summer', name: 'Summer', star: 'moonberry', sky: '#8fd8ff', grass: '#5cb531', goal: 260 },
  { id: 'autumn', name: 'Autumn', star: 'pumpkin', sky: '#ffd9a0', grass: '#c98a3d', goal: 420 },
  { id: 'winter', name: 'Winter', star: 'frostmint', sky: '#cfe4ff', grass: '#8fae8b', goal: 600 },
];

export const WEATHERS = {
  sunny: { id: 'sunny', label: 'Sunny', chance: 0.55, icon: '☀' },
  cloudy: { id: 'cloudy', label: 'Cloudy', chance: 0.25, icon: '☁' },
  rainy: { id: 'rainy', label: 'Rainy', chance: 0.20, icon: '☂' },
};

export const TOOLS = {
  hoe: { id: 'hoe', name: 'Hoe', key: 'Q', hint: 'Till dry soil' },
  seeds: { id: 'seeds', name: 'Seeds', key: 'W', hint: 'Plant the seed' },
  can: { id: 'can', name: 'Watering Can', key: 'E', hint: 'Water a plot' },
  glove: { id: 'glove', name: 'Harvest Glove', key: 'R', hint: 'Pick ripe crops' },
};
export const TOOL_ORDER = ['hoe', 'seeds', 'can', 'glove'];

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function seasonGoal(season) {
  return season.goal;
}
export function isStarCrop(cropId, day) {
  return seasonOf(day).star === cropId;
}
export function sellPrice(cropId, day) {
  const base = CROPS[cropId].sell;
  return isStarCrop(cropId, day) ? base * 2 : base;
}
