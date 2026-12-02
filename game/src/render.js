// Sunpetal Acres — everything the player sees: the garden, the plants, the
// seed pouch, the basket, the season calendar, the tool belt, and the screens.
// Canvas only, no images: every flower, cloud and coin is drawn in code.

import {
  CROP_ORDER, CROPS, GRID_COLS, GRID_ROWS, TOOLS, TOOL_ORDER,
  WEATHERS, dayInSeason, isStarCrop, seasonOf, sellPrice,
} from './config.js';
import { drawPlant, drawSeedIcon } from './plants.js';
import { cropStage, isReady } from './world.js';
import {
  LAYOUT, basketSellRect, endDayRect, plotRect, pondRect, seedBuyRect,
  seedRowRect, toolRect,
} from './layout.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

export function makeParticles() {
  return { list: [], floaters: [] };
}

export function burstSoil(particles, x, y) {
  for (let i = 0; i < 10; i += 1) {
    particles.list.push({
      x, y, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 70 - 20,
      life: 0.5 + Math.random() * 0.3, max: 0.8, size: 3 + Math.random() * 3, color: '#8a6d3b',
    });
  }
}

export function burstWater(particles, x, y) {
  for (let i = 0; i < 14; i += 1) {
    particles.list.push({
      x: x + (Math.random() - 0.5) * 30, y: y - 10, vx: (Math.random() - 0.5) * 40,
      vy: Math.random() * 60 + 20, life: 0.5, max: 0.5, size: 2.5 + Math.random() * 2, color: '#4db2ff',
    });
  }
}

export function burstSparkle(particles, x, y, color) {
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    particles.list.push({
      x, y, vx: Math.cos(angle) * 70, vy: Math.sin(angle) * 70 - 30,
      life: 0.6, max: 0.6, size: 3, color: color || '#ffd23e',
    });
  }
}

export function addFloater(particles, text, x, y, color) {
  particles.floaters.push({ text, x, y, life: 1.1, max: 1.1, color: color || '#fff' });
}

export function updateParticles(particles, dt) {
  for (const p of particles.list) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  particles.list = particles.list.filter((p) => p.life > 0);
  for (const f of particles.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  particles.floaters = particles.floaters.filter((f) => f.life > 0);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(255,251,235,0.94)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,40,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color || '#3a2c14';
  ctx.font = `${weight || 'bold'} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---- background: soft seasonal sky, rain streaks on a rainy day ----

function drawBackground(ctx, world, time) {
  const season = seasonOf(world.day);
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, season.sky);
  g.addColorStop(0.45, '#eaf7d8');
  g.addColorStop(1, season.grass);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
  // Rain streaks on a rainy day.
  if (world.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(120,170,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const rx = (i * 67 + time * 220) % 1300;
      const ry = (i * 113 + time * 520) % 720;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
}

// ---- top bar: title, season calendar, coins, goal ----

function drawCalendar(ctx, world) {
  const x0 = 246;
  const y0 = 8;
  const cw = 13;
  const ch = 20;
  text(ctx, 'Season calendar', x0, y0 + 2, 10, '#d8c9a3', 'left', 'bold');
  for (let d = 1; d <= 28; d += 1) {
    const season = seasonOf(d);
    const x = x0 + (d - 1) * (cw + 2);
    const y = y0 + 10;
    ctx.fillStyle = d === world.day ? '#ff9d2e' : season.id === 'spring' ? '#8fd07a' : season.id === 'summer' ? '#ffd23e' : season.id === 'autumn' ? '#e8913a' : '#9fc8e8';
    roundRect(ctx, x, y, cw, ch, 4);
    ctx.fill();
    if (d === world.day) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (d % 7 === 1) {
      text(ctx, season.name.slice(0, 2).toUpperCase(), x + cw / 2, y + ch + 10, 8, '#d8c9a3', 'center');
    }
  }
  const season = seasonOf(world.day);
  text(ctx, `${season.name} · Day ${dayInSeason(world.day)} of 7`, x0 + 28 * 15 + 14, y0 + 20, 13, '#ffe9a8', 'left');
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#3c2a10';
  ctx.fillRect(0, 0, 1280, 64);
  text(ctx, '🌻 Sunpetal Acres', 16, 24, 22, '#ffe9a8', 'left');
  text(ctx, 'a cosy garden game', 18, 46, 11, '#d8c9a3', 'left');
  drawCalendar(ctx, world);
  // Coins.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(846, 32, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c88a00';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '¢', 846, 33, 15, '#8a5c00', 'center');
  text(ctx, `${world.coins}`, 868, 32, 22, '#fff', 'left');
  // Season goal progress.
  const season = seasonOf(world.day);
  const gx = 950;
  text(ctx, `Season goal ${Math.min(world.seasonSales, season.goal)}/${season.goal} ¢`, gx, 20, 12, '#ffe9a8', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, gx, 30, 150, 12, 6);
  ctx.fill();
  ctx.fillStyle = world.seasonSales >= season.goal ? '#7ee787' : '#ffd23e';
  roundRect(ctx, gx, 30, 150 * Math.min(1, world.seasonSales / season.goal), 12, 6);
  ctx.fill();
  // Sound + help buttons.
  const buttons = [['♪', 0], ['?', 1]];
  for (const [label, i] of buttons) {
    const x = 1180 + i * 48;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, 12, 40, 40, 9);
    ctx.fill();
    text(ctx, label, x + 20, 33, 18, '#fff', 'center');
  }
}

// ---- left panel: seed pouch + harvest basket ----

function drawLeftPanel(ctx, world, game) {
  const p = LAYOUT.leftPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, '🌱 Seed Pouch', p.x + 12, p.y + 18, 15, '#3a2c14', 'left');
  text(ctx, 'click a row to plant it', p.x + 12, p.y + 36, 10, '#8a7a55', 'left');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const cropId = CROP_ORDER[i];
    const crop = CROPS[cropId];
    const row = seedRowRect(i);
    const locked = !game.worldDayUnlocked(cropId);
    const selected = game.selectedSeed === cropId;
    ctx.fillStyle = selected ? '#ffe9a8' : (i % 2 === 0 ? '#f7efdc' : '#fdf8ec');
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ff9d2e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawSeedIcon(ctx, cropId, row.x + 22, row.y + 20, 13);
    text(ctx, crop.name, row.x + 42, row.y + 13, 11, locked ? '#a99f88' : '#3a2c14', 'left');
    const star = isStarCrop(cropId, world.day) ? ' ★2×' : '';
    text(ctx, `${crop.days}d · sells ${sellPrice(cropId, world.day)}¢${star}`, row.x + 42, row.y + 30, 10, '#8a7a55', 'left');
    text(ctx, `×${world.seeds[cropId] || 0}`, row.x + 42, row.y + 46, 11, '#3a2c14', 'left');
    if (locked) {
      const buy = seedBuyRect(i);
      text(ctx, `Day ${crop.unlockDay}`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 10, '#b08a3e', 'center');
    } else {
      const buy = seedBuyRect(i);
      ctx.fillStyle = world.coins >= crop.cost ? '#7ec850' : '#c9bda0';
      roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 7);
      ctx.fill();
      text(ctx, `+1 ${crop.cost}¢`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 10, '#fff', 'center');
    }
  }
  // Harvest basket.
  const bx = p.x + 6;
  const by = 402;
  text(ctx, '🧺 Harvest Basket', bx + 6, by + 8, 14, '#3a2c14', 'left');
  let line = 0;
  let any = false;
  for (const cropId of CROP_ORDER) {
    const count = world.basket[cropId] || 0;
    if (count === 0) continue;
    any = true;
    const y = by + 30 + line * 18;
    ctx.fillStyle = CROPS[cropId].petal;
    ctx.beginPath();
    ctx.arc(bx + 14, y, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${CROPS[cropId].name} ×${count}`, bx + 26, y, 12, '#3a2c14', 'left');
    text(ctx, `${count * sellPrice(cropId, world.day)}¢`, bx + p.w - 20, y, 12, '#3a2c14', 'right');
    line += 1;
  }
  if (!any) text(ctx, 'Nothing picked yet —', bx + 6, by + 30, 11, '#8a7a55', 'left');
  if (!any) text(ctx, 'ripe crops go here.', bx + 6, by + 48, 11, '#8a7a55', 'left');
  const sell = basketSellRect();
  const value = game.basketValue();
  ctx.fillStyle = value > 0 ? '#ff9d2e' : '#c9bda0';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 9);
  ctx.fill();
  text(ctx, value > 0 ? `Sell basket · +${value}¢` : 'Sell basket', sell.x + sell.w / 2, sell.y + sell.h / 2 + 1, 13, '#fff', 'center');
  text(ctx, `Level ${world.level} · ${world.xp}/${world.level * 10} XP`, p.x + 12, p.y + p.h - 14, 11, '#8a7a55', 'left');
}

// ---- garden: soil beds, plants, pests, hover ----

function drawGarden(ctx, world, game, time) {
  const g = LAYOUT.garden;
  panel(ctx, g.x - 6, g.y - 6, g.w + 12, g.h + 12, 'rgba(255,251,235,0.55)');
  for (let i = 0; i < world.plots.length; i += 1) {
    const plot = world.plots[i];
    const r = plotRect(i);
    // Soil bed.
    ctx.fillStyle = plot.tilled ? '#7a5230' : '#a8c686';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (plot.tilled) {
      ctx.fillStyle = '#6b4423';
      for (let s = 0; s < 3; s += 1) {
        ctx.beginPath();
        ctx.ellipse(r.x + r.w * (0.25 + s * 0.25), r.y + r.h * 0.72, r.w * 0.3, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Moisture sheen.
      if (plot.moisture >= 1) {
        ctx.fillStyle = 'rgba(70,140,220,0.25)';
        roundRect(ctx, r.x + 4, r.y + r.h - 26, r.w - 8, 20, 8);
        ctx.fill();
        text(ctx, plot.moisture >= 2 ? '💧 soaked' : '💧 watered', r.x + r.w / 2, r.y + r.h - 15, 10, '#dff0ff', 'center');
      } else if (plot.crop) {
        text(ctx, '💧 thirsty', r.x + r.w / 2, r.y + r.h - 15, 10, '#ffd9a0', 'center');
      }
    } else {
      // Grass tufts on untilled plots.
      ctx.strokeStyle = '#5da244';
      ctx.lineWidth = 2;
      for (let s = 0; s < 4; s += 1) {
        const gx = r.x + 18 + s * 28;
        ctx.beginPath();
        ctx.moveTo(gx, r.y + r.h - 18);
        ctx.lineTo(gx + 3, r.y + r.h - 30);
        ctx.moveTo(gx + 8, r.y + r.h - 18);
        ctx.lineTo(gx + 5, r.y + r.h - 32);
        ctx.stroke();
      }
      text(ctx, 'untouched grass', r.x + r.w / 2, r.y + 16, 10, '#4a7a35', 'center');
    }
    if (plot.crop) {
      const stage = cropStage(plot);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h - 34;
      const size = Math.min(64, r.h * 0.52);
      drawPlant(ctx, plot.crop, stage, cx, cy, size, time);
      if (isReady(plot)) {
        // Ripe glow + bobbing "ready" tag.
        ctx.fillStyle = 'rgba(255,210,62,0.25)';
        ctx.beginPath();
        ctx.arc(cx, cy - size * 0.5, size * 0.75, 0, Math.PI * 2);
        ctx.fill();
        const bob = Math.sin(time * 3 + i) * 2;
        ctx.fillStyle = '#ff9d2e';
        roundRect(ctx, cx - 26, r.y + 8 + bob, 52, 18, 9);
        ctx.fill();
        text(ctx, 'READY!', cx, r.y + 18 + bob, 10, '#fff', 'center');
      } else if (plot.pest) {
        // Aphid on the leaves.
        ctx.fillStyle = '#3a2c14';
        ctx.beginPath();
        ctx.arc(cx + 14, cy - size * 0.55, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff5d5d';
        text(ctx, '🐛 pest! click it', cx, r.y + 18, 10, '#7a1f1f', 'center');
      } else {
        // Growth pips.
        const crop = CROPS[plot.crop];
        const ratio = plot.growth / crop.days;
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        roundRect(ctx, cx - 24, r.y + 10, 48, 6, 3);
        ctx.fill();
        ctx.fillStyle = '#7ec850';
        roundRect(ctx, cx - 24, r.y + 10, 48 * ratio, 6, 3);
        ctx.fill();
      }
    }
    // Hover outline.
    if (game.hover && game.hover.plot === i) {
      ctx.strokeStyle = 'rgba(255,157,46,0.9)';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 10);
      ctx.stroke();
    }
  }
  // Butterflies.
  for (let i = 0; i < 2; i += 1) {
    const bx = ((time * 40 + i * 420) % 900) + 220;
    const by = 110 + Math.sin(time * 2 + i * 3) * 18 + i * 60;
    ctx.fillStyle = i === 0 ? '#ffb3d9' : '#b3d9ff';
    ctx.beginPath();
    ctx.ellipse(bx - 5, by, 6, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(bx + 5, by, 6, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- right panel: weather, star crop, pond, log, end day ----

function drawRightPanel(ctx, world, game) {
  const p = LAYOUT.rightPanel;
  panel(ctx, p.x, p.y, p.w, p.h);
  const weather = WEATHERS[world.weather];
  text(ctx, `${weather.icon} ${weather.label}`, p.x + 12, p.y + 20, 16, '#3a2c14', 'left');
  text(ctx, world.weather === 'rainy' ? 'Rain waters all beds!' : world.weather === 'cloudy' ? 'A soft grey day.' : 'Good growing sun.', p.x + 12, p.y + 40, 10, '#8a7a55', 'left');
  const forecast = WEATHERS[world.forecast];
  text(ctx, `Tomorrow: ${forecast.icon} ${forecast.label}`, p.x + 12, p.y + 56, 10, '#b08a3e', 'left');
  // Season star crop.
  const season = seasonOf(world.day);
  const star = CROPS[season.star];
  text(ctx, `⭐ ${season.name} star crop`, p.x + 12, p.y + 80, 12, '#3a2c14', 'left');
  ctx.fillStyle = '#fff3d6';
  roundRect(ctx, p.x + 8, p.y + 92, p.w - 16, 44, 8);
  ctx.fill();
  drawSeedIcon(ctx, season.star, p.x + 30, p.y + 114, 13);
  text(ctx, star.name, p.x + 50, p.y + 106, 13, '#3a2c14', 'left');
  text(ctx, `sells double: ${star.sell * 2}¢`, p.x + 50, p.y + 124, 11, '#b08a3e', 'left');
  // Garden log.
  text(ctx, '📖 Garden log', p.x + 12, p.y + 156, 12, '#3a2c14', 'left');
  for (let i = 0; i < world.log.length; i += 1) {
    text(ctx, world.log[i], p.x + 12, p.y + 178 + i * 16, 10, '#6a5a3a', 'left');
  }
  // Pond: refill the can.
  const pond = pondRect();
  ctx.fillStyle = '#7ec8f0';
  roundRect(ctx, pond.x, pond.y, pond.w, pond.h, 12);
  ctx.fill();
  ctx.fillStyle = '#4db2ff';
  ctx.beginPath();
  ctx.ellipse(pond.x + pond.w / 2, pond.y + 34, 62, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(pond.x + pond.w / 2, pond.y + 34, 44, 11, 0, 0.2, Math.PI * 0.9);
  ctx.stroke();
  text(ctx, '💧 Pond — refill can (F)', pond.x + pond.w / 2, pond.y + 62, 11, '#17456b', 'center');
  // End day button.
  const end = endDayRect();
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  text(ctx, world.yearOver ? 'Year over!' : '🌙 End Day (Space)', end.x + end.w / 2, end.y + end.h / 2 + 1, 14, '#fff', 'center');
  text(ctx, `Day ${world.day} of 28`, p.x + p.w / 2, p.y + p.h - 46, 11, '#8a7a55', 'center');
  text(ctx, `Harvested: ${world.harvested} · Earned: ${world.totalEarned}¢`, p.x + p.w / 2, p.y + p.h - 28, 10, '#8a7a55', 'center');
}

// ---- bottom bar: tool belt, watering can in hand ----

function drawCanIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4db2ff';
  roundRect(ctx, -16, -10, 28, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#3a9be0';
  ctx.beginPath();
  ctx.moveTo(12, -6);
  ctx.lineTo(26, -14);
  ctx.lineTo(26, 2);
  ctx.lineTo(12, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f7fb8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-20, 0, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7ec8f0';
  ctx.fillRect(24, -16, 5, 4);
  ctx.restore();
}

function drawHoeIcon(ctx, x, y) {
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 10);
  ctx.lineTo(x + 8, y - 10);
  ctx.stroke();
  ctx.fillStyle = '#c0c8d0';
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 12);
  ctx.lineTo(x + 14, y - 4);
  ctx.lineTo(x + 10, y + 2);
  ctx.lineTo(x + 2, y - 6);
  ctx.closePath();
  ctx.fill();
}

function drawGloveIcon(ctx, x, y) {
  ctx.fillStyle = '#e8a34c';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a34c';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + i * 6, y - 10, 3, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7ec850';
  ctx.fillRect(x - 9, y + 10, 18, 5);
}

function drawBottomBar(ctx, world, game) {
  ctx.fillStyle = '#3c2a10';
  ctx.fillRect(0, 640, 1280, 80);
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const tool = TOOLS[TOOL_ORDER[i]];
    const r = toolRect(i);
    const selected = game.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ff9d2e';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const ix = r.x + 26;
    const iy = r.y + 26;
    if (tool.id === 'hoe') drawHoeIcon(ctx, ix, iy);
    else if (tool.id === 'seeds') drawSeedIcon(ctx, game.selectedSeed, ix, iy, 13);
    else if (tool.id === 'can') drawCanIcon(ctx, ix, iy, 0.9);
    else drawGloveIcon(ctx, ix, iy);
    text(ctx, tool.name, r.x + 48, r.y + 18, 12, selected ? '#3a2c14' : '#fff', 'left');
    text(ctx, tool.hint, r.x + 48, r.y + 38, 10, selected ? '#6a5a3a' : '#d8c9a3', 'left');
    if (tool.id === 'can') {
      // Tank gauge.
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      roundRect(ctx, r.x + 48, r.y + 48, 88, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#4db2ff';
      roundRect(ctx, r.x + 48, r.y + 48, 88 * (world.canWater / 10), 8, 4);
      ctx.fill();
      text(ctx, `${world.canWater}/10`, r.x + r.w - 12, r.y + 52, 10, '#d8c9a3', 'right');
    }
  }
  const seed = CROPS[game.selectedSeed];
  text(ctx, `Planting: ${seed.name}`, 978, 668, 13, '#ffe9a8', 'left');
  text(ctx, '1–5 change seed · F refill can', 978, 690, 11, '#d8c9a3', 'left');
}

// Cursor: the tool in hand follows the pointer over the garden.
export function drawCursorTool(ctx, game) {
  if (!game.hover || game.screen !== 'play') return;
  const { x, y } = game.hover;
  if (x < LAYOUT.garden.x || x > LAYOUT.garden.x + LAYOUT.garden.w) return;
  if (y < LAYOUT.garden.y || y > LAYOUT.garden.y + LAYOUT.garden.h) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  if (game.tool === 'can') {
    drawCanIcon(ctx, x + 18, y - 12, 1.1);
    if (game.world.canWater > 0) {
      ctx.fillStyle = '#4db2ff';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(x + 34 + i * 6, y + 8 + i * 5, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (game.tool === 'hoe') {
    drawHoeIcon(ctx, x + 18, y - 8);
  } else if (game.tool === 'glove') {
    drawGloveIcon(ctx, x + 18, y - 8);
  } else {
    drawSeedIcon(ctx, game.selectedSeed, x + 18, y - 8, 12);
  }
  ctx.restore();
}

// ---- particles + floaters ----

function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of particles.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    text(ctx, f.text, f.x, f.y, 16, f.color, 'center');
  }
  ctx.globalAlpha = 1;
}

// ---- screens ----

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(30,60,20,0.45)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 130, 600, 460, 'rgba(255,251,235,0.97)');
  text(ctx, '🌻', 640, 200, 64, '#ffd23e', 'center');
  text(ctx, 'Sunpetal Acres', 640, 258, 44, '#3a2c14', 'center');
  text(ctx, 'A cosy gardening game — plant, water, harvest,', 640, 300, 16, '#6a5a3a', 'center');
  text(ctx, 'and chase the season’s star crop for double coins.', 640, 324, 16, '#6a5a3a', 'center');
  // Mini garden strip on the title card.
  for (let i = 0; i < 5; i += 1) {
    const cx = 430 + i * 105;
    ctx.fillStyle = '#7a5230';
    roundRect(ctx, cx - 42, 350, 84, 70, 10);
    ctx.fill();
    drawPlant(ctx, CROP_ORDER[i], i === 0 ? 4 : i, cx, 410, 44, time);
  }
  text(ctx, 'Click a plot with a tool · Q W E R switch tools · 1–5 pick seeds', 640, 452, 13, '#6a5a3a', 'center');
  text(ctx, 'Space ends the day · F refills the can at the pond', 640, 474, 13, '#6a5a3a', 'center');
  ctx.fillStyle = '#ff9d2e';
  roundRect(ctx, 520, 500, 240, 52, 12);
  ctx.fill();
  text(ctx, '▶  Start Gardening', 640, 527, 18, '#fff', 'center');
  text(ctx, '28 days · 4 seasons · 5 crops · one happy garden', 640, 572, 11, '#8a7a55', 'center');
}

function drawDaySummary(ctx, world) {
  const s = world.lastSummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(20,30,60,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 390, 180, 500, 360, 'rgba(255,251,235,0.98)');
  text(ctx, '🌙 Night falls…', 640, 220, 26, '#3a2c14', 'center');
  text(ctx, `Day ${s.day - 1} is done. Tomorrow: ${WEATHERS[s.weather].icon} ${WEATHERS[s.weather].label}`, 640, 258, 14, '#6a5a3a', 'center');
  text(ctx, `${s.grew} crop${s.grew === 1 ? '' : 's'} grew · ${s.stalled} waited for water`, 640, 292, 14, '#3a2c14', 'center');
  if (s.pestAt >= 0) text(ctx, '🐛 A pest settled on a plant — click it to shoo it away!', 640, 320, 13, '#b03a3a', 'center');
  if (s.seasonEnded) {
    text(ctx, s.seasonMet ? `🎉 Season goal met! Bonus +${s.seasonBonus}¢` : 'A new season begins — the goal resets.', 640, 348, 14, s.seasonMet ? '#2f7d3a' : '#6a5a3a', 'center');
    text(ctx, `New star crop: ${CROPS[seasonOf(s.day).star].name} sells double!`, 640, 376, 13, '#b08a3e', 'center');
  }
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, 520, 410, 240, 48, 10);
  ctx.fill();
  text(ctx, '☀  Start Day ' + s.day, 640, 435, 16, '#fff', 'center');
  text(ctx, 'click or press Space', 640, 486, 11, '#8a7a55', 'center');
}

function drawYearEnd(ctx, world) {
  ctx.fillStyle = 'rgba(30,60,20,0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 340, 120, 600, 480, 'rgba(255,251,235,0.98)');
  text(ctx, '🏆 The Year in the Garden', 640, 168, 30, '#3a2c14', 'center');
  const stars = '★'.repeat(Math.max(1, world.goalsMet)) + '☆'.repeat(Math.max(0, 4 - world.goalsMet));
  text(ctx, stars, 640, 220, 40, '#ffb700', 'center');
  text(ctx, `Season goals met: ${world.goalsMet} of 4`, 640, 262, 16, '#3a2c14', 'center');
  text(ctx, `Crops harvested: ${world.harvested} · Coins earned: ${world.totalEarned}¢`, 640, 292, 15, '#6a5a3a', 'center');
  text(ctx, `Final purse: ${world.coins}¢ · Garden level ${world.level}`, 640, 318, 15, '#6a5a3a', 'center');
  text(ctx, world.goalsMet >= 4 ? 'A legendary harvest! The garden sings your name.' : world.goalsMet >= 2 ? 'A fine year — the soil remembers your care.' : 'Every gardener starts somewhere. The soil is patient.', 640, 352, 14, '#6a5a3a', 'center');
  ctx.fillStyle = '#5b8c5a';
  roundRect(ctx, 500, 400, 280, 52, 12);
  ctx.fill();
  text(ctx, '🌱 Keep Gardening', 640, 427, 17, '#fff', 'center');
  text(ctx, 'or press R to start a new year', 640, 478, 12, '#8a7a55', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,30,20,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 380, 110, 520, 500, 'rgba(255,251,235,0.98)');
  text(ctx, 'How to garden', 640, 150, 26, '#3a2c14', 'center');
  const lines = [
    ['⛏️ Hoe (Q)', 'Till a grassy plot so it can hold a seed.'],
    ['🌱 Seeds (W)', 'Plant the chosen seed in tilled soil.'],
    ['🚰 Can (E)', 'Water a plot. Watered crops grow overnight.'],
    ['🧤 Glove (R)', 'Pick a crop when its READY tag shows.'],
    ['1–5', 'Choose which seed to plant.'],
    ['F', 'Refill the can at the pond (free).'],
    ['Space', 'End the day — crops grow while you sleep.'],
    ['Rain', 'Waters every bed and refills the can.'],
    ['🐛 Pests', 'Click a pest to shoo it; it blocks growth.'],
    ['⭐ Star crop', 'Each season one crop sells for double.'],
    ['🧺 Basket', 'Harvests stack here — sell them for coins.'],
    ['M', 'Mute the little sounds.'],
  ];
  for (let i = 0; i < lines.length; i += 1) {
    text(ctx, lines[i][0], 420, 184 + i * 32, 13, '#3a2c14', 'left');
    text(ctx, lines[i][1], 560, 184 + i * 32, 12, '#6a5a3a', 'left');
  }
  text(ctx, 'Click anywhere or press H to close', 640, 578, 12, '#8a7a55', 'center');
}

// ---- main draw ----

export function drawGame(ctx, game, time) {
  const world = game.world;
  drawBackground(ctx, world, time);
  drawTopBar(ctx, world);
  drawLeftPanel(ctx, world, game);
  drawGarden(ctx, world, game, time);
  drawRightPanel(ctx, world, game);
  drawBottomBar(ctx, world, game);
  drawParticles(ctx, game.particles);
  drawCursorTool(ctx, game);
  if (game.toast) {
    ctx.fillStyle = 'rgba(60,42,16,0.9)';
    roundRect(ctx, 440, 668, 400, 34, 10);
    ctx.fill();
    text(ctx, game.toast, 640, 686, 13, '#ffe9a8', 'center');
  }
  if (game.screen === 'title') drawTitle(ctx, world, time);
  else if (game.screen === 'summary') drawDaySummary(ctx, world);
  else if (game.screen === 'yearend') drawYearEnd(ctx, world);
  if (game.showHelp) drawHelp(ctx);
}
