// Sunpetal Acres — mouse and keyboard: turns clicks and keys into game
// actions. The game object hands it callbacks; this file owns no state.

import { CROP_ORDER, TOOL_ORDER } from './config.js';
import {
  basketSellRect, endDayRect, helpRect, inRect, muteRect, plotIndexAt,
  pondRect, seedBuyRect, seedRowRect, toolRect,
} from './layout.js';

export function attachInput(canvas, game) {
  const toLocal = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toLocal(event);
    game.hover = { x: p.x, y: p.y, plot: plotIndexAt(p.x, p.y) };
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLocal(event);
    game.pointer = { x: p.x, y: p.y };
    game.handleClick(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    game.handleKey(event.key.toLowerCase());
  });
}

// Pure hit test: what did a click at (x, y) land on?
export function hitTest(x, y, world) {
  if (inRect(muteRect(), x, y)) return { kind: 'mute' };
  if (inRect(helpRect(), x, y)) return { kind: 'help' };
  if (inRect(endDayRect(), x, y)) return { kind: 'endday' };
  if (inRect(pondRect(), x, y)) return { kind: 'pond' };
  if (inRect(basketSellRect(), x, y)) return { kind: 'sell' };
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    if (inRect(toolRect(i), x, y)) return { kind: 'tool', tool: TOOL_ORDER[i] };
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inRect(seedBuyRect(i), x, y)) return { kind: 'buy', crop: CROP_ORDER[i] };
    if (inRect(seedRowRect(i), x, y)) return { kind: 'seed', crop: CROP_ORDER[i] };
  }
  const plot = plotIndexAt(x, y);
  if (plot >= 0) {
    const pest = world.plots[plot].pest;
    return { kind: pest ? 'pest' : 'plot', plot };
  }
  return { kind: 'none' };
}
