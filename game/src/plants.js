// Sunpetal Acres — drawing one plant at a growth stage, all vector art.
// Each crop is recognisable at every stage: seed, sprout, leaves, bud, ripe.

import { CROPS } from './config.js';

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function petalRing(ctx, x, y, radius, count, color, tilt) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (tilt || 0);
    ctx.beginPath();
    ctx.ellipse(
      x + Math.cos(angle) * radius * 0.62,
      y + Math.sin(angle) * radius * 0.62,
      radius * 0.5, radius * 0.26, angle, 0, Math.PI * 2,
    );
    ctx.fill();
  }
}

function leafPair(ctx, x, y, size, color, sway) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x - size * 0.55, y + size * 0.1, size * 0.55, size * 0.24, -0.5 + sway, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + size * 0.55, y + size * 0.1, size * 0.55, size * 0.24, 0.5 + sway, 0, Math.PI * 2);
  ctx.fill();
}

// Draw `cropId` at `stage` (0 seed .. 4 ripe), centred at (x, y) on the soil,
// `size` is the plot's plant height in pixels, `time` drives the sway.
export function drawPlant(ctx, cropId, stage, x, y, size, time) {
  const crop = CROPS[cropId];
  const sway = Math.sin(time * 1.6 + x * 0.05) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  if (stage === 0) {
    // Two seeds tucked in the soil.
    ellipse(ctx, -5, -2, 4, 3, '#8a6d3b');
    ellipse(ctx, 5, -1, 4, 3, '#a08050');
    ctx.restore();
    return;
  }
  // Stem grows with the stage.
  const stemH = size * (0.25 + 0.2 * stage);
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 30, -stemH * 0.6, sway * 30, -stemH);
  ctx.stroke();
  const topX = sway * 30;
  const topY = -stemH;
  if (stage === 1) {
    leafPair(ctx, topX, topY + size * 0.12, size * 0.22, crop.leaf, sway);
    ctx.restore();
    return;
  }
  leafPair(ctx, 0, -stemH * 0.45, size * 0.3, crop.leaf, sway);
  if (stage === 2) {
    leafPair(ctx, topX, topY + size * 0.1, size * 0.26, crop.leaf, sway);
    ctx.restore();
    return;
  }
  if (cropId === 'pumpkin') {
    // A heavy pumpkin resting on the soil, vine curling up.
    const r = size * (stage === 3 ? 0.34 : 0.46);
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,0,0.35)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.55, r * Math.abs(i) * 0.45 + 2, r * 0.82, 0, -Math.PI / 2.2, Math.PI / 2.2);
      ctx.stroke();
    }
    ellipse(ctx, 0, -r * 1.3, 4, 6, crop.stem);
    if (stage === 4) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.9, r * 0.18, r * 0.1, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (cropId === 'starcarrot') {
    // Feathery carrot tops, with the orange shoulder peeking out when ripe.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + i * 6, topY - size * 0.22, topX + i * 9, topY - size * 0.3);
      ctx.stroke();
    }
    if (stage === 4) {
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.moveTo(-size * 0.22, -2);
      ctx.lineTo(size * 0.22, -2);
      ctx.lineTo(0, size * 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c1440e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-size * 0.1, size * 0.08);
      ctx.lineTo(size * 0.1, size * 0.08);
      ctx.stroke();
      // A little star sparkle above a ripe carrot.
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(topX + size * 0.3, topY - size * 0.35, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (cropId === 'moonberry') {
    // A cluster of glowing berries.
    const berryR = size * (stage === 3 ? 0.09 : 0.13);
    const spots = [[-0.16, -0.05], [0.16, -0.05], [0, -0.2], [-0.08, 0.12], [0.1, 0.12]];
    for (const [dx, dy] of spots) {
      ellipse(ctx, topX + dx * size, topY + dy * size, berryR, berryR, stage === 4 ? '#e6d5ff' : crop.petal);
      ellipse(ctx, topX + dx * size - berryR * 0.3, topY + dy * size - berryR * 0.3, berryR * 0.35, berryR * 0.35, 'rgba(255,255,255,0.7)');
    }
    if (stage === 4) {
      ctx.fillStyle = 'rgba(179,136,255,0.25)';
      ctx.beginPath();
      ctx.arc(topX, topY, size * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (cropId === 'frostmint') {
    // A bushy mint sprig with frosted tips.
    leafPair(ctx, topX, topY + size * 0.05, size * 0.3, crop.leaf, sway);
    leafPair(ctx, topX, topY - size * 0.12, size * 0.22, '#8fd6c2', sway);
    if (stage === 4) {
      // Ripe frost mint blooms: a pale lilac blossom with frost sparkles.
      petalRing(ctx, topX, topY - size * 0.22, size * 0.16, 5, '#e6f7ff', time * 0.1);
      ellipse(ctx, topX, topY - size * 0.22, size * 0.07, size * 0.07, '#ffd23e');
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [dx, dy] of [[-8, -14], [6, -20], [12, -6], [-12, -4]]) {
        ctx.beginPath();
        ctx.arc(topX + dx, topY + dy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }
  // Sunpetal: a cheerful flower face.
  const headR = size * (stage === 3 ? 0.22 : 0.3);
  petalRing(ctx, topX, topY, headR, 8, crop.petal, time * 0.1);
  ellipse(ctx, topX, topY, headR * 0.55, headR * 0.55, crop.core);
  if (stage === 4) {
    ctx.fillStyle = '#5b3a00';
    ellipse(ctx, topX - headR * 0.2, topY - headR * 0.08, 1.6, 2.4, '#5b3a00');
    ellipse(ctx, topX + headR * 0.2, topY - headR * 0.08, 1.6, 2.4, '#5b3a00');
    ctx.strokeStyle = '#5b3a00';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(topX, topY + headR * 0.1, headR * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

// A small seed icon for the pouch and shop rows.
export function drawSeedIcon(ctx, cropId, x, y, radius) {
  const crop = CROPS[cropId];
  ctx.fillStyle = '#fff8e1';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = crop.petal;
  ctx.lineWidth = 2;
  ctx.stroke();
  ellipse(ctx, x - 3, y + 1, 3.5, 2.5, '#8a6d3b');
  ellipse(ctx, x + 3, y - 1, 3.5, 2.5, '#a08050');
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.ellipse(x + 1, y - radius * 0.45, 4, 2, -0.6, 0, Math.PI * 2);
  ctx.fill();
}
