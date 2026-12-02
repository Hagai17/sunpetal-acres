// Sunpetal Acres — the game itself: state, clicks, keys, the loop.
// Wires the world (rules), the renderer (pictures) and the input (hands).

import { CROP_ORDER, CROPS, TOOL_ORDER, WEATHERS } from './config.js';
import { attachInput, hitTest } from './input.js';
import { basketValue, buySeed, createWorld, cropUnlocked, endDay, plotAction, refillCan, sellBasket, shooPest } from './world.js';
import { drawGame, addFloater, burstSoil, burstSparkle, burstWater, makeParticles, updateParticles } from './render.js';
import { playSound, toggleMute, unlockAudio, isMuted } from './audio.js';
import { plotRect } from './layout.js';
import { runSelfTest, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || 20261202);

const game = {
  world: createWorld(seedParam),
  screen: 'title', // title | play | summary | yearend
  tool: 'can',
  selectedSeed: 'sunpetal',
  hover: null,
  particles: makeParticles(),
  toast: '',
  showHelp: false,
  toastTimer: 0,
};

game.worldDayUnlocked = (cropId) => cropUnlocked(game.world, cropId);
game.basketValue = () => basketValue(game.world);

function showToast(message) {
  game.toast = message;
  window.clearTimeout(game.toastTimer);
  game.toastTimer = window.setTimeout(() => { game.toast = ''; }, 2400);
}

function plotCentre(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function applyPlotEvent(event) {
  const world = game.world;
  if (!event.ok) {
    showToast(event.reason || 'That did not work.');
    playSound('error');
    return;
  }
  const centre = plotCentre(event.index);
  if (event.kind === 'till') {
    burstSoil(game.particles, centre.x, centre.y + 20);
    playSound('till');
  } else if (event.kind === 'plant') {
    burstSoil(game.particles, centre.x, centre.y + 20);
    burstSparkle(game.particles, centre.x, centre.y - 10, '#b5e48c');
    playSound('plant');
    showToast(`${CROPS[event.crop].name} planted — water it so it grows!`);
  } else if (event.kind === 'water') {
    burstWater(game.particles, centre.x, centre.y - 10);
    playSound('water');
  } else if (event.kind === 'harvest') {
    burstSparkle(game.particles, centre.x, centre.y - 20, '#ffd23e');
    playSound('harvest');
    showToast(`${CROPS[event.crop].name} picked — into the basket!`);
  }
}

function levelWatch(before) {
  if (game.world.level > before) {
    playSound('level');
    showToast(`Level ${game.world.level}! +10¢ gardener bonus.`);
  }
}

game.handleClick = (x, y) => {
  unlockAudio();
  const world = game.world;
  if (game.showHelp) {
    game.showHelp = false;
    return;
  }
  if (game.screen === 'title') {
    game.screen = 'play';
    playSound('day');
    return;
  }
  if (game.screen === 'summary') {
    game.screen = world.yearOver ? 'yearend' : 'play';
    return;
  }
  if (game.screen === 'yearend') {
    // Keep gardening (endless) or start a new year with R.
    if (x > 500 && x < 780 && y > 400 && y < 452) {
      world.endless = true;
      world.yearOver = false;
      game.screen = 'play';
      showToast('Endless gardening — the seasons keep turning!');
    }
    return;
  }
  const hit = hitTest(x, y, world);
  const levelBefore = world.level;
  if (hit.kind === 'mute') {
    toggleMute();
    showToast(isMuted() ? 'Sounds off.' : 'Sounds on.');
  } else if (hit.kind === 'help') {
    game.showHelp = true;
  } else if (hit.kind === 'endday') {
    const summary = endDay(world);
    playSound('day');
    if (world.yearOver) {
      game.screen = 'yearend';
    } else {
      game.screen = 'summary';
    }
    void summary;
  } else if (hit.kind === 'pond') {
    const result = refillCan(world);
    if (result.ok) {
      burstWater(game.particles, 1176, 420);
      playSound('water');
      showToast('Can refilled at the pond.');
    } else showToast(result.reason);
  } else if (hit.kind === 'sell') {
    const result = sellBasket(world);
    if (result.ok) {
      playSound('sell');
      addFloater(game.particles, `+${result.value}¢`, 640, 420, '#ffd23e');
      showToast(`Sold the basket for ${result.value}¢!`);
    } else showToast(result.reason);
  } else if (hit.kind === 'tool') {
    game.tool = hit.tool;
    playSound('plant');
  } else if (hit.kind === 'buy') {
    const result = buySeed(world, hit.crop, 1);
    if (result.ok) {
      playSound('sell');
      showToast(`Bought 1 ${CROPS[hit.crop].name} seed for ${result.price}¢.`);
    } else showToast(result.reason);
  } else if (hit.kind === 'seed') {
    if (!cropUnlocked(world, hit.crop)) {
      showToast(`${CROPS[hit.crop].name} unlocks on day ${CROPS[hit.crop].unlockDay}.`);
      playSound('error');
    } else {
      game.selectedSeed = hit.crop;
      game.tool = 'seeds';
    }
  } else if (hit.kind === 'pest') {
    const result = shooPest(world, hit.plot);
    if (result.ok) {
      burstSparkle(game.particles, plotCentre(hit.plot).x, plotCentre(hit.plot).y - 20, '#ff8fa3');
      playSound('shoo');
      showToast('Pest shooed away!');
    }
  } else if (hit.kind === 'plot') {
    applyPlotEvent(plotAction(world, hit.plot, game.tool, game.selectedSeed));
  }
  levelWatch(levelBefore);
};

game.handleKey = (key) => {
  unlockAudio();
  const world = game.world;
  if (game.showHelp) {
    if (key === 'h' || key === 'escape') game.showHelp = false;
    return;
  }
  if (key === 'm') {
    toggleMute();
    showToast(isMuted() ? 'Sounds off.' : 'Sounds on.');
    return;
  }
  if (key === 'h') {
    game.showHelp = true;
    return;
  }
  if (game.screen === 'title') {
    if (key === ' ' || key === 'enter') game.screen = 'play';
    return;
  }
  if (game.screen === 'summary') {
    if (key === ' ' || key === 'enter') game.screen = world.yearOver ? 'yearend' : 'play';
    return;
  }
  if (game.screen === 'yearend') {
    if (key === 'r') {
      game.world = createWorld((Date.now() % 100000) + 1);
      game.screen = 'title';
    }
    return;
  }
  if (key === 'q') game.tool = 'hoe';
  else if (key === 'w') game.tool = 'seeds';
  else if (key === 'e') game.tool = 'can';
  else if (key === 'r') game.tool = 'glove';
  else if (key === 'f') {
    const result = refillCan(world);
    showToast(result.ok ? 'Can refilled at the pond.' : result.reason);
    if (result.ok) playSound('water');
  } else if (key === ' ') {
    const summary = endDay(world);
    playSound('day');
    game.screen = world.yearOver ? 'yearend' : 'summary';
    void summary;
  } else if (key >= '1' && key <= '5') {
    const cropId = CROP_ORDER[Number(key) - 1];
    if (cropUnlocked(world, cropId)) {
      game.selectedSeed = cropId;
      game.tool = 'seeds';
    } else {
      showToast(`${CROPS[cropId].name} unlocks on day ${CROPS[cropId].unlockDay}.`);
    }
  }
};

attachInput(canvas, game);

// Screenshot staging: ?shot=start|play|harvest|end&seed=N
const shot = params.get('shot');
if (shot) stageShot(shot, game);

// Headless self-test: ?selftest=1 writes its report into the page.
if (params.get('selftest') === '1') {
  const report = runSelfTest();
  const node = document.getElementById('selftest');
  node.textContent = JSON.stringify(report);
  document.title = report.passed === report.total
    ? `SELFTEST PASS ${report.passed}/${report.total}`
    : `SELFTEST FAIL ${report.passed}/${report.total}`;
}

// The loop: fixed-ish step, particles, one draw.
let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  updateParticles(game.particles, dt);
  drawGame(ctx, game, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
