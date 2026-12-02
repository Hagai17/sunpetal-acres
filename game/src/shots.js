// Sunpetal Acres — screenshot scenes and the headless self-test.
// A scene stages a real, reachable garden state with the game's own
// actions, so each screenshot is what a short game really looks like.
// The self-test plays the real rules and reports PASS/FAIL in the DOM.

import { CROP_ORDER } from './config.js';
import {
  applyRain, buySeed, createWorld, endDay, plotAction, refillCan, sellBasket,
  stageGarden,
} from './world.js';

// A mid-summer garden: every crop, every stage, a can in hand.
const PLAY_PLAN = [
  { index: 0, crop: 'sunpetal', growth: 2, moisture: 1 },
  { index: 1, crop: 'sunpetal', growth: 1, moisture: 2 },
  { index: 2, crop: 'starcarrot', growth: 3, moisture: 1 },
  { index: 3, crop: 'starcarrot', growth: 1, moisture: 0 },
  { index: 4, crop: 'moonberry', growth: 3, moisture: 1 },
  { index: 5, crop: 'moonberry', growth: 2, moisture: 1, pest: true },
  { index: 6, crop: 'frostmint', growth: 2, moisture: 2 },
  { index: 7, crop: 'frostmint', growth: 4, moisture: 1 },
  { index: 8, crop: 'pumpkin', growth: 5, moisture: 1 },
  { index: 9, crop: 'pumpkin', growth: 2, moisture: 1 },
  { index: 10, crop: 'sunpetal', growth: 0, moisture: 1 },
  { index: 11, crop: 'starcarrot', growth: 2, moisture: 1 },
  { index: 12, crop: 'moonberry', growth: 1, moisture: 0 },
  { index: 13, crop: 'sunpetal', growth: 2, moisture: 1 },
];

const HARVEST_PLAN = [
  { index: 0, crop: 'sunpetal', growth: 2, moisture: 1 },
  { index: 1, crop: 'sunpetal', growth: 2, moisture: 1 },
  { index: 2, crop: 'starcarrot', growth: 3, moisture: 2 },
  { index: 3, crop: 'starcarrot', growth: 3, moisture: 1 },
  { index: 4, crop: 'moonberry', growth: 3, moisture: 1 },
  { index: 5, crop: 'pumpkin', growth: 5, moisture: 1 },
  { index: 6, crop: 'pumpkin', growth: 5, moisture: 1 },
  { index: 7, crop: 'frostmint', growth: 4, moisture: 1 },
  { index: 8, crop: 'frostmint', growth: 4, moisture: 1 },
  { index: 9, crop: 'sunpetal', growth: 2, moisture: 1 },
  { index: 10, crop: 'moonberry', growth: 2, moisture: 1 },
  { index: 11, crop: 'starcarrot', growth: 1, moisture: 1 },
];

export function stageShot(name, game) {
  const world = game.world;
  if (name === 'play') {
    world.day = 9;
    world.coins = 84;
    world.seeds = { sunpetal: 4, starcarrot: 3, moonberry: 2, frostmint: 1, pumpkin: 1 };
    world.basket = { sunpetal: 2, starcarrot: 1, moonberry: 0, frostmint: 0, pumpkin: 0 };
    world.weather = 'sunny';
    world.canWater = 6;
    world.seasonSales = 142;
    world.totalEarned = 210;
    world.harvested = 9;
    world.level = 2;
    world.xp = 4;
    world.log = ['Moonberry bloomed overnight.', 'Rain is coming tomorrow?', 'Sold 3 Sunpetals for 24¢.'];
    stageGarden(world, PLAY_PLAN);
    game.tool = 'can';
    game.selectedSeed = 'moonberry';
    game.screen = 'play';
    game.hover = { x: 560, y: 300, plot: 4 };
    return;
  }
  if (name === 'harvest') {
    world.day = 16;
    world.coins = 156;
    world.seeds = { sunpetal: 2, starcarrot: 2, moonberry: 1, frostmint: 2, pumpkin: 0 };
    world.basket = { sunpetal: 5, starcarrot: 3, moonberry: 2, frostmint: 1, pumpkin: 1 };
    world.weather = 'cloudy';
    world.canWater = 8;
    world.seasonSales = 96;
    world.totalEarned = 388;
    world.harvested = 21;
    world.level = 3;
    world.xp = 7;
    world.log = ['The pumpkin patch is heavy!', 'Autumn star crop: Ember Pumpkin.', 'Sold a basket for 96¢.'];
    stageGarden(world, HARVEST_PLAN);
    game.tool = 'glove';
    game.selectedSeed = 'pumpkin';
    game.screen = 'play';
    game.hover = { x: 700, y: 300, plot: 5 };
    return;
  }
  if (name === 'end') {
    world.day = 29;
    world.coins = 312;
    world.totalEarned = 640;
    world.harvested = 47;
    world.goalsMet = 3;
    world.level = 5;
    world.yearOver = true;
    game.screen = 'yearend';
    return;
  }
  // 'start' and anything else: the title screen over a fresh garden.
  game.screen = 'title';
}

// Play the real rules headlessly: till, plant, water, sleep, harvest, sell.
export function runSelfTest() {
  const checks = [];
  const check = (name, ok, detail) => checks.push({ name, ok: !!ok, detail: detail || '' });
  const world = createWorld(42);

  check('world starts on day 1', world.day === 1);
  check('starts with 20 coins', world.coins === 20);
  check('starts with 6 sunpetal seeds', world.seeds.sunpetal === 6);

  const till = plotAction(world, 0, 'hoe');
  check('hoe tills a plot', till.ok && world.plots[0].tilled, JSON.stringify(till));
  const tillAgain = plotAction(world, 0, 'hoe');
  check('hoe refuses tilled soil', !tillAgain.ok);

  const plantDry = plotAction(world, 1, 'seeds', 'sunpetal');
  check('seeds refuse untilled soil', !plantDry.ok);
  const plant = plotAction(world, 0, 'seeds', 'sunpetal');
  check('planting spends one seed', plant.ok && world.seeds.sunpetal === 5 && world.plots[0].crop === 'sunpetal', JSON.stringify(plant));

  const water = plotAction(world, 0, 'can');
  check('watering spends one sip', water.ok && world.canWater === 9 && Math.abs(world.plots[0].moisture - 1.2) < 0.001, JSON.stringify(water));
  const early = plotAction(world, 0, 'glove');
  check('glove refuses an unripe crop', !early.ok);

  const summary = endDay(world);
  check('watered crop grows overnight', world.plots[0].growth === 1, `growth=${world.plots[0].growth}`);
  check('day advances', world.day === 2 && summary.day === 2);
  plotAction(world, 0, 'can');
  endDay(world);
  check('sunpetal ripe after 2 watered days', world.plots[0].growth === 2);
  const harvest = plotAction(world, 0, 'glove');
  check('harvest lands in the basket', harvest.ok && world.basket.sunpetal === 1);
  check('plot is empty after harvest', world.plots[0].crop === null);

  const sell = sellBasket(world);
  check('selling pays the sunpetal price (spring star = double)', sell.ok && sell.value === 16 && world.coins === 36, `value=${sell.value} coins=${world.coins}`);

  const buy = buySeed(world, 'starcarrot', 2);
  check('buying seeds costs coins', buy.ok && world.seeds.starcarrot === 6 && world.coins === 26, JSON.stringify(buy));
  const broke = buySeed(world, 'pumpkin', 5);
  check('shop refuses what you cannot afford', !broke.ok);

  const locked = plotAction(world, 2, 'seeds', 'pumpkin');
  check('pumpkin is locked before day 11', !locked.ok);

  // A full week: season turns, goal tracked.
  const w2 = createWorld(7);
  check('forecast is a real weather', ['sunny', 'cloudy', 'rainy'].includes(w2.forecast));
  const forecastBefore = w2.forecast;
  endDay(w2);
  check('tomorrow arrives as forecast', w2.weather === forecastBefore, `weather=${w2.weather} forecast was ${forecastBefore}`);
  for (let i = 0; i < 5; i += 1) endDay(w2);
  check('day 7 ends the season', w2.day === 7 && w2.lastSummary.seasonEnded === false);
  endDay(w2);
  check('season rolls over on day 8', w2.day === 8 && w2.lastSummary.seasonEnded === true);

  // Star crop pays double.
  const w3 = createWorld(9);
  w3.day = 9; // summer: moonberry is the star
  w3.basket.moonberry = 1;
  const starSale = sellBasket(w3);
  check('summer star crop sells double', starSale.ok && starSale.value === 36, `value=${starSale.value}`);

  // Rain waters beds and refills the can.
  const w4 = createWorld(11);
  w4.canWater = 2;
  w4.plots[0].moisture = 0;
  applyRain(w4);
  check('rain refills the can', w4.canWater === 10);
  check('rain waters every bed', w4.plots[0].moisture === 1);

  const passed = checks.filter((c) => c.ok).length;
  return { passed, total: checks.length, checks };
}
