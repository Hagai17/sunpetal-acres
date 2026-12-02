// Sunpetal Acres — where everything on screen lives (1280 x 720).
// One file, one job: input and render agree on every rectangle here.

import { GRID_COLS, GRID_ROWS } from './config.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  leftPanel: { x: 8, y: 72, w: 188, h: 560 },
  garden: { x: 208, y: 72, w: 864, h: 560 },
  rightPanel: { x: 1080, y: 72, w: 192, h: 560 },
  bottomBar: { x: 0, y: 640, w: 1280, h: 80 },
};

export function plotRect(index) {
  const g = LAYOUT.garden;
  const gap = 10;
  const cw = (g.w - gap * (GRID_COLS - 1)) / GRID_COLS;
  const ch = (g.h - gap * (GRID_ROWS - 1)) / GRID_ROWS;
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: g.x + col * (cw + gap),
    y: g.y + row * (ch + gap),
    w: cw,
    h: ch,
  };
}

export function plotIndexAt(px, py) {
  const g = LAYOUT.garden;
  if (px < g.x || py < g.y || px > g.x + g.w || py > g.y + g.h) return -1;
  const gap = 10;
  const cw = (g.w - gap * (GRID_COLS - 1)) / GRID_COLS;
  const ch = (g.h - gap * (GRID_ROWS - 1)) / GRID_ROWS;
  const col = Math.floor((px - g.x) / (cw + gap));
  const row = Math.floor((py - g.y) / (ch + gap));
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
  const r = plotRect(row * GRID_COLS + col);
  if (px > r.x + r.w || py > r.y + r.h) return -1;
  return row * GRID_COLS + col;
}

export function seedRowRect(i) {
  // Left panel rows: header 30px, then 5 rows of 60px starting at y 100.
  return { x: LAYOUT.leftPanel.x + 6, y: 100 + i * 60, w: LAYOUT.leftPanel.w - 12, h: 54 };
}

export function seedBuyRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 46, y: row.y + 7, w: 42, h: 40 };
}

export function basketSellRect() {
  return { x: LAYOUT.leftPanel.x + 6, y: 560, w: LAYOUT.leftPanel.w - 12, h: 40 };
}

export function toolRect(i) {
  // Bottom bar: four tools centred, 150px wide each.
  const total = 4 * 150 + 3 * 12;
  const x0 = (1280 - total) / 2;
  return { x: x0 + i * 162, y: 648, w: 150, h: 64 };
}

export function endDayRect() {
  return { x: LAYOUT.rightPanel.x + 8, y: 470, w: LAYOUT.rightPanel.w - 16, h: 48 };
}

export function pondRect() {
  return { x: LAYOUT.rightPanel.x + 8, y: 380, w: LAYOUT.rightPanel.w - 16, h: 78 };
}

export function muteRect() {
  return { x: 1180, y: 12, w: 40, h: 40 };
}

export function helpRect() {
  return { x: 1228, y: 12, w: 40, h: 40 };
}

export function inRect(rect, px, py) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}
