// Sunpetal Acres — the garden itself: plots, crops, water, coins, days.
// Pure logic, no drawing and no DOM, so node can test it headlessly.
// Every action returns an event object the renderer and the sound maker read.

import {
  CAN_CAPACITY, CROP_ORDER, CROPS, PLOT_COUNT, START_COINS, START_SEEDS,
  WEATHERS, YEAR_DAYS, isStarCrop, seasonOf, sellPrice,
} from './config.js';
import { makeRng, pickWeighted } from './random.js';

export function createPlot() {
  return { tilled: false, crop: null, growth: 0, moisture: 0, pest: false, wobble: 0 };
}

export function createWorld(seed) {
  const rng = makeRng(seed || 20261202);
  const world = {
    seed: seed || 20261202,
    rng,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: { sunpetal: 0, starcarrot: 0, moonberry: 0, frostmint: 0, pumpkin: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => createPlot()),
    canWater: CAN_CAPACITY,
    weather: 'sunny',
    forecast: 'sunny',
    seasonSales: 0,
    totalEarned: 0,
    harvested: 0,
    level: 1,
    xp: 0,
    goalsMet: 0,
    yearOver: false,
    endless: false,
    log: [],
    lastSummary: null,
  };
  rollWeather(world);
  world.forecast = pickWeather(world);
  return world;
}

export function pickWeather(world) {
  return pickWeighted(world.rng, [
    { value: 'sunny', weight: WEATHERS.sunny.chance },
    { value: 'cloudy', weight: WEATHERS.cloudy.chance },
    { value: 'rainy', weight: WEATHERS.rainy.chance },
  ]);
}

export function applyRain(world) {
  for (const plot of world.plots) plot.moisture = Math.min(2, plot.moisture + 1);
  world.canWater = CAN_CAPACITY;
}

export function rollWeather(world) {
  world.weather = pickWeather(world);
  if (world.weather === 'rainy') applyRain(world);
}

// Advance to the forecast weather (rolled a day ahead, so the player can
// plan watering around tomorrow's rain) and roll a fresh forecast.
export function advanceWeather(world) {
  world.weather = world.forecast;
  world.forecast = pickWeather(world);
  if (world.weather === 'rainy') applyRain(world);
}

export function cropStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const ratio = plot.growth / crop.days;
  if (ratio <= 0) return 0;
  if (ratio < 0.4) return 1;
  if (ratio < 0.8) return 2;
  if (ratio < 1) return 3;
  return 4;
}

export function isReady(plot) {
  return plot.crop !== null && plot.growth >= CROPS[plot.crop].days;
}

export function cropUnlocked(world, cropId) {
  return world.day >= CROPS[cropId].unlockDay;
}

export function plotAction(world, index, tool, seedId) {
  const plot = world.plots[index];
  if (!plot) return { ok: false, reason: 'no such plot' };
  if (tool === 'hoe') {
    if (plot.tilled) return { ok: false, reason: 'already tilled' };
    if (plot.crop) return { ok: false, reason: 'a crop grows here' };
    plot.tilled = true;
    plot.moisture = 0.2;
    return { ok: true, kind: 'till', index };
  }
  if (tool === 'seeds') {
    const cropId = seedId || world.selectedSeed || 'sunpetal';
    if (!plot.tilled) return { ok: false, reason: 'till the soil first' };
    if (plot.crop) return { ok: false, reason: 'already planted' };
    if (!cropUnlocked(world, cropId)) return { ok: false, reason: `${CROPS[cropId].name} unlocks on day ${CROPS[cropId].unlockDay}` };
    if ((world.seeds[cropId] || 0) <= 0) return { ok: false, reason: `no ${CROPS[cropId].name} seeds — buy some` };
    world.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.pest = false;
    return { ok: true, kind: 'plant', index, crop: cropId };
  }
  if (tool === 'can') {
    if (!plot.tilled) return { ok: false, reason: 'till the soil first' };
    if (world.canWater <= 0) return { ok: false, reason: 'can is empty — refill at the pond (F)' };
    if (plot.moisture >= 2) return { ok: false, reason: 'soaked already' };
    world.canWater -= 1;
    plot.moisture = Math.min(2, plot.moisture + 1);
    return { ok: true, kind: 'water', index };
  }
  if (tool === 'glove') {
    if (!plot.crop) return { ok: false, reason: 'nothing planted here' };
    if (!isReady(plot)) return { ok: false, reason: 'not ripe yet' };
    const cropId = plot.crop;
    world.basket[cropId] += 1;
    world.harvested += 1;
    plot.crop = null;
    plot.growth = 0;
    plot.pest = false;
    addXp(world, 2);
    return { ok: true, kind: 'harvest', index, crop: cropId };
  }
  return { ok: false, reason: 'unknown tool' };
}

export function shooPest(world, index) {
  const plot = world.plots[index];
  if (!plot || !plot.pest) return { ok: false };
  plot.pest = false;
  addXp(world, 1);
  return { ok: true, kind: 'shoo', index };
}

export function buySeed(world, cropId, count) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, reason: 'no such seed' };
  if (!cropUnlocked(world, cropId)) return { ok: false, reason: `${crop.name} unlocks on day ${crop.unlockDay}` };
  const price = crop.cost * count;
  if (world.coins < price) return { ok: false, reason: `need ${price} coins` };
  world.coins -= price;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + count;
  return { ok: true, kind: 'buy', crop: cropId, count, price };
}

export function basketValue(world) {
  let total = 0;
  for (const cropId of CROP_ORDER) total += (world.basket[cropId] || 0) * sellPrice(cropId, world.day);
  return total;
}

export function sellBasket(world) {
  const value = basketValue(world);
  if (value <= 0) return { ok: false, reason: 'basket is empty' };
  const sold = { ...world.basket };
  world.coins += value;
  world.totalEarned += value;
  world.seasonSales += value;
  for (const cropId of CROP_ORDER) world.basket[cropId] = 0;
  addXp(world, 3);
  return { ok: true, kind: 'sell', value, sold };
}

export function refillCan(world) {
  if (world.canWater >= CAN_CAPACITY) return { ok: false, reason: 'can is already full' };
  world.canWater = CAN_CAPACITY;
  return { ok: true, kind: 'refill' };
}

export function addXp(world, amount) {
  world.xp += amount;
  const need = world.level * 10;
  if (world.xp >= need) {
    world.xp -= need;
    world.level += 1;
    world.coins += 10;
    return true;
  }
  return false;
}

// Overnight: watered crops grow one day, pests may arrive, the season may
// turn, and the year may end. Returns a summary the day-end screen reads.
export function endDay(world) {
  let grew = 0;
  let stalled = 0;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (plot.pest) { stalled += 1; continue; }
    if (plot.moisture >= 1) {
      plot.growth = Math.min(CROPS[plot.crop].days, plot.growth + 1);
      plot.moisture = Math.max(0, plot.moisture - 1);
      grew += 1;
    } else {
      stalled += 1;
    }
    plot.wobble = 0;
  }
  // A pest may settle on a random growing plot.
  const growing = world.plots.map((p, i) => (p.crop && !isReady(p) ? i : -1)).filter((i) => i >= 0);
  let pestAt = -1;
  if (growing.length > 0 && world.rng() < 0.22) {
    pestAt = growing[Math.floor(world.rng() * growing.length)];
    world.plots[pestAt].pest = true;
  }
  const seasonBefore = seasonOf(world.day);
  const seasonSalesBefore = world.seasonSales;
  const goalBefore = seasonBefore.goal;
  let seasonBonus = 0;
  let seasonEnded = false;
  if (world.day % 7 === 0) {
    seasonEnded = true;
    if (seasonSalesBefore >= goalBefore) {
      world.goalsMet += 1;
      seasonBonus = 25;
      world.coins += seasonBonus;
    }
    world.seasonSales = 0;
  }
  world.day += 1;
  if (world.day > YEAR_DAYS && !world.endless) {
    world.yearOver = true;
  }
  advanceWeather(world);
  const summary = {
    grew, stalled, pestAt, seasonEnded, seasonBonus,
    seasonMet: seasonEnded && seasonSalesBefore >= goalBefore,
    weather: world.weather, day: world.day,
  };
  world.lastSummary = summary;
  pushLog(world, overnightLine(summary));
  return summary;
}

function overnightLine(summary) {
  if (summary.seasonEnded) {
    return summary.seasonMet
      ? `Season goal met! +${summary.seasonBonus} coin bonus.`
      : 'A new season begins. The goal resets.';
  }
  if (summary.grew > 0) return `${summary.grew} crop${summary.grew > 1 ? 's' : ''} grew overnight.`;
  return 'A quiet night in the garden.';
}

export function pushLog(world, text) {
  world.log.unshift(text);
  if (world.log.length > 5) world.log.length = 5;
}

export function readyCount(world) {
  return world.plots.filter((p) => isReady(p)).length;
}

export function plantedCount(world) {
  return world.plots.filter((p) => p.crop !== null).length;
}

// Stage a real mid-game garden for screenshots, using only the real actions.
export function stageGarden(world, plan) {
  // plan: array of {index, crop, growth, moisture, pest}
  for (const step of plan) {
    const plot = world.plots[step.index];
    plot.tilled = true;
    plot.crop = step.crop;
    plot.growth = step.growth;
    plot.moisture = step.moisture ?? 1;
    plot.pest = !!step.pest;
  }
}
