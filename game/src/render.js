// Verdant Hollow — everything the eye sees: sky, garden, plants, the season
// calendar, the seed and harvest bars, the shop, and every overlay. All
// drawing is plain canvas 2D; hit-testing lives here too, so the rects the
// player clicks are the same rects that are drawn.

import {
  BED, BEDS, CROPS, DAYS_PER_SEASON, FIELD, FONT, GOAL_EARNED, LAYOUT,
  PALETTE, SEASONS, TOOLS, UPGRADES, WEATHERS, YEAR_DAYS, cropById,
} from './config.js';
import { dayInSeason, growthRate, isInSeason, plotRect, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_YEAR = 'year';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, weight = 600, align = 'left') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function ellipse(ctx, x, y, rx, ry, colour, rot = 0) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();
}

function circle(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function leaf(ctx, x, y, angle, len, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A tiny plant icon for seed and harvest slots, drawn at (cx, cy), size s. */
export function drawCropIcon(ctx, crop, cx, cy, s) {
  if (crop.id === 'carrot') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.28, cy - s * 0.1);
    ctx.lineTo(cx + s * 0.28, cy - s * 0.1);
    ctx.lineTo(cx, cy + s * 0.5);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, cx, cy - s * 0.15, -0.5, s * 0.5, crop.leaf);
    leaf(ctx, cx, cy - s * 0.15, 0.5, s * 0.5, crop.leaf);
    leaf(ctx, cx, cy - s * 0.15, 0, s * 0.55, '#5cb85c');
    return;
  }
  if (crop.id === 'sunflower') {
    circle(ctx, cx, cy - s * 0.08, s * 0.34, crop.fruit);
    circle(ctx, cx, cy - s * 0.08, s * 0.18, '#8a5a2b');
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = s * 0.09;
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.1);
    ctx.lineTo(cx, cy + s * 0.5);
    ctx.stroke();
    leaf(ctx, cx, cy + s * 0.28, -0.7, s * 0.4, crop.leaf);
    return;
  }
  if (crop.id === 'pumpkin') {
    ellipse(ctx, cx, cy + s * 0.12, s * 0.42, s * 0.32, crop.fruit);
    ctx.strokeStyle = '#c85f14';
    ctx.lineWidth = s * 0.05;
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.16);
    ctx.quadraticCurveTo(cx + s * 0.1, cy - s * 0.4, cx + s * 0.22, cy - s * 0.34);
    ctx.stroke();
    return;
  }
  if (crop.id === 'tomato' || crop.id === 'strawberry') {
    circle(ctx, cx - s * 0.16, cy + s * 0.12, s * 0.22, crop.fruit);
    circle(ctx, cx + s * 0.18, cy + s * 0.18, s * 0.2, crop.fruit);
    circle(ctx, cx, cy - s * 0.08, s * 0.2, crop.fruit);
    leaf(ctx, cx, cy - s * 0.2, -0.6, s * 0.4, crop.leaf);
    leaf(ctx, cx, cy - s * 0.2, 0.6, s * 0.4, crop.leaf);
    return;
  }
  // Lettuce and cabbage: a leafy head.
  ellipse(ctx, cx, cy + s * 0.1, s * 0.4, s * 0.32, crop.fruit);
  ellipse(ctx, cx - s * 0.2, cy, s * 0.26, s * 0.26, crop.leaf);
  ellipse(ctx, cx + s * 0.2, cy, s * 0.26, s * 0.26, crop.leaf);
  ellipse(ctx, cx, cy - s * 0.12, s * 0.24, s * 0.22, '#a5d68f');
}

/** One plant in a plot: (cx, baseY) is the soil line, size scales the plant. */
function drawPlant(ctx, crop, stage, cx, baseY, s, time) {
  if (stage === 0) {
    circle(ctx, cx - 12, baseY - 4, 4, '#5a3d24');
    circle(ctx, cx + 8, baseY - 6, 4, '#5a3d24');
    circle(ctx, cx + 20, baseY - 3, 4, '#6b4a2f');
    return;
  }
  const sway = Math.sin(time * 1.4 + cx * 0.05) * 0.04;
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway * 40, baseY - s * 0.28, cx + sway * 60, baseY - s * 0.42);
    ctx.stroke();
    leaf(ctx, cx - 2, baseY - s * 0.3, -0.9 + sway, s * 0.34, crop.leaf);
    leaf(ctx, cx + 4, baseY - s * 0.32, 0.9 + sway, s * 0.34, '#7cc46a');
    return;
  }
  if (crop.id === 'sunflower') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway * 50, baseY - s * 0.5, cx + sway * 70, baseY - s * (stage === 3 ? 0.95 : 0.7));
    ctx.stroke();
    leaf(ctx, cx - 4, baseY - s * 0.4, -0.8, s * 0.42, crop.leaf);
    leaf(ctx, cx + 6, baseY - s * 0.55, 0.8, s * 0.42, '#5da244');
    if (stage === 2) {
      circle(ctx, cx + sway * 70, baseY - s * 0.78, s * 0.16, '#7fb069');
    } else {
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * TAU;
        ellipse(ctx, cx + sway * 70 + Math.cos(a) * s * 0.24, baseY - s * 0.98 + Math.sin(a) * s * 0.24, s * 0.13, s * 0.07, crop.fruit, a);
      }
      circle(ctx, cx + sway * 70, baseY - s * 0.98, s * 0.2, '#8a5a2b');
      circle(ctx, cx + sway * 70 - s * 0.05, baseY - s * 1.02, s * 0.03, '#5a3d24');
      circle(ctx, cx + sway * 70 + s * 0.06, baseY - s * 0.95, s * 0.03, '#5a3d24');
    }
    return;
  }
  if (crop.id === 'pumpkin') {
    leaf(ctx, cx - s * 0.3, baseY - s * 0.14, -0.6, s * 0.5, crop.leaf);
    leaf(ctx, cx + s * 0.3, baseY - s * 0.14, 0.6, s * 0.5, '#5da244');
    leaf(ctx, cx, baseY - s * 0.2, 0, s * 0.55, crop.leaf);
    if (stage === 2) {
      ellipse(ctx, cx + s * 0.25, baseY - s * 0.12, s * 0.2, s * 0.16, '#7fae4e');
    } else {
      ellipse(ctx, cx + s * 0.2, baseY - s * 0.16, s * 0.42, s * 0.34, crop.fruit);
      ctx.strokeStyle = '#c85f14';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx + s * 0.2, baseY - s * 0.48);
      ctx.quadraticCurveTo(cx + s * 0.32, baseY - s * 0.66, cx + s * 0.44, baseY - s * 0.58);
      ctx.stroke();
    }
    return;
  }
  if (crop.id === 'carrot') {
    for (let i = -2; i <= 2; i += 1) {
      leaf(ctx, cx + i * 7, baseY - s * 0.3, i * 0.35 + sway, s * (0.55 - Math.abs(i) * 0.06), i % 2 ? '#5cb85c' : crop.leaf);
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.16, baseY - s * 0.08);
      ctx.lineTo(cx + s * 0.16, baseY - s * 0.08);
      ctx.lineTo(cx, baseY + s * 0.06);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (crop.id === 'tomato') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - s * 0.1, baseY - s * 0.5, cx - s * 0.05, baseY - s * 0.72);
    ctx.stroke();
    leaf(ctx, cx - s * 0.18, baseY - s * 0.4, -1.0, s * 0.4, crop.leaf);
    leaf(ctx, cx + s * 0.18, baseY - s * 0.5, 1.0, s * 0.4, '#4e9a3d');
    leaf(ctx, cx, baseY - s * 0.62, 0.2, s * 0.38, crop.leaf);
    if (stage === 2) {
      circle(ctx, cx - s * 0.2, baseY - s * 0.55, s * 0.06, '#f2e14c');
      circle(ctx, cx + s * 0.18, baseY - s * 0.42, s * 0.06, '#f2e14c');
    } else {
      circle(ctx, cx - s * 0.24, baseY - s * 0.5, s * 0.17, crop.fruit);
      circle(ctx, cx + s * 0.22, baseY - s * 0.38, s * 0.17, crop.fruit);
      circle(ctx, cx, baseY - s * 0.66, s * 0.18, crop.fruit);
      circle(ctx, cx - s * 0.28, baseY - s * 0.53, s * 0.05, '#ff8a7a');
      circle(ctx, cx - s * 0.04, baseY - s * 0.69, s * 0.05, '#ff8a7a');
    }
    return;
  }
  if (crop.id === 'strawberry') {
    leaf(ctx, cx - s * 0.22, baseY - s * 0.18, -0.7, s * 0.42, crop.leaf);
    leaf(ctx, cx + s * 0.22, baseY - s * 0.18, 0.7, s * 0.42, '#4e9a3d');
    leaf(ctx, cx, baseY - s * 0.26, 0, s * 0.46, crop.leaf);
    if (stage === 2) {
      circle(ctx, cx - s * 0.2, baseY - s * 0.34, s * 0.06, '#ffffff');
      circle(ctx, cx + s * 0.2, baseY - s * 0.3, s * 0.06, '#ffffff');
    } else {
      ellipse(ctx, cx - s * 0.24, baseY - s * 0.2, s * 0.11, s * 0.14, crop.fruit);
      ellipse(ctx, cx + s * 0.22, baseY - s * 0.16, s * 0.11, s * 0.14, crop.fruit);
      ellipse(ctx, cx, baseY - s * 0.3, s * 0.11, s * 0.14, crop.fruit);
    }
    return;
  }
  // Lettuce and cabbage: leafy heads that swell as they ripen.
  const r = stage === 2 ? s * 0.42 : s * 0.58;
  ellipse(ctx, cx, baseY - r * 0.7, r, r * 0.78, crop.leaf);
  ellipse(ctx, cx - r * 0.55, baseY - r * 0.5, r * 0.55, r * 0.5, crop.fruit);
  ellipse(ctx, cx + r * 0.55, baseY - r * 0.5, r * 0.55, r * 0.5, '#a5d68f');
  ellipse(ctx, cx, baseY - r * 0.85, r * 0.5, r * 0.42, crop.fruit);
}

function drawSparkle(ctx, x, y, time, phase) {
  const tw = 0.5 + 0.5 * Math.sin(time * 3 + phase);
  const s = 4 + tw * 5;
  ctx.strokeStyle = `rgba(255, 240, 150, ${0.5 + tw * 0.5})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x + s, y);
  ctx.moveTo(x, y - s);
  ctx.lineTo(x, y + s);
  ctx.stroke();
}

function drawBeetle(ctx, x, y, time) {
  const bob = Math.sin(time * 6 + x) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 2 + x) * 0.2);
  ellipse(ctx, 0, 0, 9, 7, '#3a2a1a');
  circle(ctx, -6, -8, 4, '#3a2a1a');
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-6, i * 4);
    ctx.lineTo(-14, i * 7);
    ctx.moveTo(6, i * 4);
    ctx.lineTo(14, i * 7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5b8dd9';
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(18, 14);
  ctx.lineTo(-12, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a7cc4';
  ctx.fillRect(-16, -8, 30, 6);
  ctx.strokeStyle = '#3d6aa8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -2);
  ctx.lineTo(30, -14);
  ctx.lineTo(36, -12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.quadraticCurveTo(-28, -6, -26, 6);
  ctx.stroke();
  circle(ctx, 37, -11, 4, '#7fb2e8');
  ctx.restore();
}

function drawToolIcon(ctx, tool, cx, cy, s, time) {
  ctx.save();
  ctx.translate(cx, cy);
  if (tool === 'trowel') {
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.4, -s * 0.1, s * 0.28, s * 0.3);
    ctx.quadraticCurveTo(0, s * 0.5, -s * 0.28, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.4, -s * 0.1, 0, -s * 0.5);
    ctx.fill();
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = s * 0.12;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.lineTo(0, s * 0.62);
    ctx.stroke();
  } else if (tool === 'seed') {
    ctx.fillStyle = '#f2e3c2';
    rr(ctx, -s * 0.34, -s * 0.5, s * 0.68, s * 0.9, 4);
    ctx.fill();
    ctx.strokeStyle = '#b98a4a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ellipse(ctx, 0, -s * 0.1, s * 0.16, s * 0.2, '#7cc46a', 0.4);
    ellipse(ctx, 0, -s * 0.1, s * 0.16, s * 0.2, '#69b34c', -0.4);
    text(ctx, 'SEED', 0, s * 0.42, Math.round(s * 0.24), '#8a6a45', 700, 'center');
  } else if (tool === 'water') {
    drawWateringCan(ctx, 0, 0, s / 34, -0.15);
  } else if (tool === 'fertilizer') {
    ctx.fillStyle = '#e8dcc8';
    rr(ctx, -s * 0.3, -s * 0.45, s * 0.6, s * 0.85, 4);
    ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(-s * 0.3, -s * 0.45, s * 0.6, s * 0.14);
    text(ctx, 'N-P-K', 0, s * 0.22, Math.round(s * 0.22), '#6b7a3a', 700, 'center');
  } else if (tool === 'spray') {
    ctx.fillStyle = '#7fb2d9';
    rr(ctx, -s * 0.22, -s * 0.1, s * 0.44, s * 0.6, 4);
    ctx.fill();
    ctx.fillStyle = '#4a7cc4';
    ctx.fillRect(-s * 0.1, -s * 0.5, s * 0.2, s * 0.42);
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.5);
    ctx.lineTo(s * 0.3, -s * 0.62);
    ctx.stroke();
    ctx.strokeStyle = '#4a7cc4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.1, -s * 0.5);
    ctx.lineTo(s * 0.3, -s * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

/** Rects, in logical pixels, that hitTest and the shell share. */
export function toolRect(index) {
  const tb = LAYOUT.toolbar;
  return {
    x: tb.x,
    y: tb.y + index * (LAYOUT.toolButton.height + LAYOUT.toolButton.gap),
    width: LAYOUT.toolButton.width,
    height: LAYOUT.toolButton.height,
  };
}

export function seedSlotRect(index) {
  const bb = LAYOUT.bottomBar;
  return {
    x: 96 + index * (LAYOUT.seedSlot.width + LAYOUT.seedSlot.gap),
    y: bb.y + 12,
    width: LAYOUT.seedSlot.width,
    height: LAYOUT.seedSlot.height,
  };
}

export function harvestSlotRect(index) {
  const bb = LAYOUT.bottomBar;
  return {
    x: 836 + index * (LAYOUT.harvestSlot.width + LAYOUT.harvestSlot.gap),
    y: bb.y + 12,
    width: LAYOUT.harvestSlot.width,
    height: LAYOUT.harvestSlot.height,
  };
}

export const SELL_BUTTON = { x: 1150, y: 624, width: 118, height: 40 };
export const SHOP_BUTTON = { x: 1150, y: 670, width: 118, height: 40 };
export const END_DAY_BUTTON = { x: 1010, y: 624, width: 128, height: 86 };
export const SHOP_PANEL = { x: 742, y: 70, width: 526, height: 532 };
export const SHOP_CLOSE = { x: 1200, y: 82, width: 56, height: 30 };
export const SUMMARY_BUTTON = { x: 540, y: 560, width: 200, height: 48 };
export const TITLE_BUTTON = { x: 490, y: 556, width: 300, height: 56 };
export const YEAR_BUTTON = { x: 540, y: 566, width: 200, height: 48 };

function shopSeedRowRect(index) {
  return { x: SHOP_PANEL.x + 16, y: SHOP_PANEL.y + 108 + index * 52, width: SHOP_PANEL.width - 32, height: 46 };
}

function shopUpgradeRect(index) {
  return { x: SHOP_PANEL.x + 16, y: SHOP_PANEL.y + 108 + CROPS.length * 52 + 30 + index * 52, width: SHOP_PANEL.width - 32, height: 46 };
}

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;
}

/** What a click at (x, y) means, given the shell's ui state. */
export function hitTest(x, y, ui) {
  if (ui.screen === SCREEN_TITLE) {
    if (inside(TITLE_BUTTON, x, y)) return { type: 'start' };
    return null;
  }
  if (ui.screen === SCREEN_SUMMARY) {
    if (inside(SUMMARY_BUTTON, x, y)) return { type: 'summaryClose' };
    return null;
  }
  if (ui.screen === SCREEN_YEAR) {
    if (inside(YEAR_BUTTON, x, y)) return { type: 'again' };
    return null;
  }
  if (ui.screen === SCREEN_PAUSED) return { type: 'resume' };
  if (ui.shopOpen) {
    if (inside(SHOP_CLOSE, x, y)) return { type: 'shopClose' };
    for (let i = 0; i < CROPS.length; i += 1) {
      const r = shopSeedRowRect(i);
      if (inside({ x: r.x + r.width - 170, y: r.y + 6, width: 76, height: 34 }, x, y)) return { type: 'buySeed', id: CROPS[i].id, count: 1 };
      if (inside({ x: r.x + r.width - 86, y: r.y + 6, width: 76, height: 34 }, x, y)) return { type: 'buySeed', id: CROPS[i].id, count: 5 };
    }
    for (let i = 0; i < UPGRADES.length; i += 1) {
      const r = shopUpgradeRect(i);
      if (inside({ x: r.x + r.width - 86, y: r.y + 6, width: 76, height: 34 }, x, y)) return { type: 'buyUpgrade', id: UPGRADES[i].id };
    }
    return { type: 'shop' };
  }
  for (let i = 0; i < TOOLS.length; i += 1) {
    if (inside(toolRect(i), x, y)) return { type: 'tool', id: TOOLS[i].id };
  }
  for (let i = 0; i < CROPS.length; i += 1) {
    if (inside(seedSlotRect(i), x, y)) return { type: 'seed', id: CROPS[i].id };
  }
  if (inside(SELL_BUTTON, x, y)) return { type: 'sell' };
  if (inside(SHOP_BUTTON, x, y)) return { type: 'shop' };
  if (inside(END_DAY_BUTTON, x, y)) return { type: 'endDay' };
  return null;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawSky(state, time) {
    const season = seasonOf(state.day);
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(1, season.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    const sunX = 1180;
    const sunY = 96;
    circle(ctx, sunX, sunY, 30, '#ffd94d');
    circle(ctx, sunX, sunY, 22, '#ffe98a');
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 430 + time * (9 + i * 4)) % (FIELD.width + 260)) - 130;
      const cy = 84 + i * 26;
      ellipse(ctx, cx, cy, 52, 18, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx + 34, cy + 6, 38, 14, 'rgba(255,255,255,0.85)');
      ellipse(ctx, cx - 36, cy + 7, 32, 12, 'rgba(255,255,255,0.85)');
    }
    // Rain streaks.
    if (state.weather === 'rainy') {
      ctx.strokeStyle = 'rgba(140, 180, 220, 0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i += 1) {
        const rx = (i * 97 + time * 260) % FIELD.width;
        const ry = (i * 53 + time * 420) % FIELD.height;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 16);
        ctx.stroke();
      }
    }
    // Snow in winter.
    if (season.id === 'winter') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      for (let i = 0; i < 46; i += 1) {
        const sx = (i * 113 + time * (12 + (i % 5) * 4)) % FIELD.width;
        const sy = (i * 71 + time * (26 + (i % 4) * 9)) % FIELD.height;
        circle(ctx, sx, sy, 2 + (i % 3), 'rgba(255,255,255,0.9)');
      }
    }
  }

  function drawGarden(state, time) {
    const season = seasonOf(state.day);
    // Grass.
    ctx.fillStyle = season.ground;
    ctx.fillRect(0, LAYOUT.topBar.height, FIELD.width, LAYOUT.bottomBar.y - LAYOUT.topBar.height);
    // Grass tufts and flowers, fixed pseudo-random spots.
    for (let i = 0; i < 26; i += 1) {
      const gx = (i * 167) % 1260 + 10;
      const gy = 66 + ((i * 89) % 530);
      let inBed = false;
      for (const b of BEDS) {
        if (gx > b.x - 8 && gx < b.x + BED.width + 8 && gy > b.y - 8 && gy < b.y + BED.height + 8) inBed = true;
      }
      if (inBed) continue;
      ctx.strokeStyle = 'rgba(40, 90, 30, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 3, gy - 9);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 3, gy - 10);
      ctx.stroke();
      if (i % 5 === 0) {
        circle(ctx, gx + 8, gy - 4, 4, ['#f2a0c0', '#ffd94d', '#c9a0f2'][i % 3]);
        circle(ctx, gx + 8, gy - 4, 2, '#fff3c9');
      }
    }
    // Butterfly on warm days.
    if (season.id === 'spring' || season.id === 'summer') {
      const bx = 300 + Math.sin(time * 0.5) * 220;
      const by = 120 + Math.cos(time * 0.8) * 26;
      const flap = Math.sin(time * 10) * 0.7;
      ctx.fillStyle = '#f2a0c0';
      ellipse(ctx, bx - 6, by, 7, 5, '#f2a0c0', -0.5 - flap * 0.4);
      ellipse(ctx, bx + 6, by, 7, 5, '#e078a8', 0.5 + flap * 0.4);
      circle(ctx, bx, by, 2.5, '#3a2a1a');
    }
    // Beds.
    for (let b = 0; b < BEDS.length; b += 1) {
      const bed = BEDS[b];
      ctx.fillStyle = PALETTE.woodDark;
      rr(ctx, bed.x - 8, bed.y - 8, BED.width + 16, BED.height + 16, 14);
      ctx.fill();
      ctx.fillStyle = PALETTE.wood;
      rr(ctx, bed.x - 4, bed.y - 4, BED.width + 8, BED.height + 8, 11);
      ctx.fill();
      ctx.fillStyle = '#5d3a22';
      rr(ctx, bed.x, bed.y, BED.width, BED.height, 8);
      ctx.fill();
      for (let p = 0; p < BED.plots; p += 1) {
        drawPlot(state, b, p, time);
      }
    }
    // Scarecrow, once bought: stands on the grass strip below the beds.
    if (state.upgrades.scarecrow) {
      const sx = 1240;
      const sy = 602;
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, sy - 66);
      ctx.moveTo(sx - 26, sy - 52);
      ctx.lineTo(sx + 26, sy - 52);
      ctx.stroke();
      circle(ctx, sx, sy - 72, 11, '#f2d8a0');
      ctx.fillStyle = '#8a5a33';
      ctx.fillRect(sx - 15, sy - 88, 30, 6);
      ctx.fillStyle = '#c94f42';
      ctx.beginPath();
      ctx.moveTo(sx - 26, sy - 52);
      ctx.lineTo(sx + 26, sy - 52);
      ctx.lineTo(sx + 16, sy - 16);
      ctx.lineTo(sx - 16, sy - 16);
      ctx.closePath();
      ctx.fill();
    }
    // Sprinkler heads, once bought.
    if (state.upgrades.sprinkler) {
      for (const bed of BEDS) {
        circle(ctx, bed.x + BED.width / 2, bed.y - 12, 6, '#8a97a3');
        circle(ctx, bed.x + BED.width / 2, bed.y - 12, 2.5, '#5b8dd9');
      }
    }
  }

  function drawPlot(state, bed, plot, time) {
    const index = bed * BED.plots + plot;
    const p = state.plots[index];
    const r = plotRect(bed, plot);
    const cx = r.x + r.width / 2;
    const baseY = r.y + r.height - 18;
    if (!p.tilled) {
      ctx.fillStyle = seasonOf(state.day).ground;
      rr(ctx, r.x, r.y, r.width, r.height, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40, 90, 30, 0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const tx = r.x + 22 + i * 32;
        const ty = r.y + 30 + (i % 3) * 44;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 4, ty - 12);
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + 4, ty - 13);
        ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = p.watered ? PALETTE.soilWet : PALETTE.soil;
    rr(ctx, r.x, r.y, r.width, r.height, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      const fy = r.y + (i * r.height) / 4;
      ctx.beginPath();
      ctx.moveTo(r.x + 12, fy);
      ctx.lineTo(r.x + r.width - 12, fy);
      ctx.stroke();
    }
    if (p.watered) {
      ctx.fillStyle = 'rgba(120, 170, 230, 0.35)';
      rr(ctx, r.x + 10, r.y + r.height - 26, r.width - 20, 12, 6);
      ctx.fill();
    }
    if (p.crop) {
      const crop = cropById(p.crop);
      const stage = p.growth >= crop.growDays ? 3 : Math.min(2, Math.floor((p.growth / crop.growDays) * 3));
      const size = 72;
      drawPlant(ctx, crop, stage, cx, baseY, size, time);
      if (stage === 3) {
        drawSparkle(ctx, cx - 44, baseY - 78, time, index);
        drawSparkle(ctx, cx + 46, baseY - 52, time, index + 2);
        // READY! badge in the plot's top-right corner, clear of the plant.
        ctx.fillStyle = PALETTE.gold;
        rr(ctx, r.x + r.width - 62, r.y + 8, 54, 20, 9);
        ctx.fill();
        text(ctx, 'READY!', r.x + r.width - 35, r.y + 22, 12, '#3a2a18', 800, 'center');
      }
      if (p.fertilized) {
        text(ctx, '✦ fed', cx, r.y + 20, 13, '#ffe98a', 700, 'center');
      } else if (!isInSeason(crop, state.day)) {
        text(ctx, 'off-season', cx, r.y + 20, 11, 'rgba(255,240,200,0.85)', 600, 'center');
      }
      if (p.pest) drawBeetle(ctx, cx + 40, baseY - 40, time);
    } else {
      text(ctx, 'tilled', cx, r.y + 24, 12, 'rgba(255,240,210,0.55)', 600, 'center');
    }
  }

  function drawTopBar(state, ui) {
    const bar = LAYOUT.topBar;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(bar.x, bar.y, bar.width, bar.height);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(bar.x, bar.y + bar.height - 3, bar.width, 3);
    text(ctx, '🌱 Verdant Hollow', 16, 37, 22, PALETTE.cream, 800);
    // Season calendar: 4 seasons x 5 days.
    const calX = 268;
    const groupW = 138;
    for (let s = 0; s < SEASONS.length; s += 1) {
      const season = SEASONS[s];
      const gx = calX + s * (groupW + 6);
      const current = seasonOf(state.day).id === season.id;
      ctx.fillStyle = current ? 'rgba(242, 194, 48, 0.25)' : 'rgba(255,255,255,0.06)';
      rr(ctx, gx, 6, groupW, 46, 8);
      ctx.fill();
      if (current) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        rr(ctx, gx, 6, groupW, 46, 8);
        ctx.stroke();
      }
      text(ctx, season.name, gx + 10, 23, 13, current ? '#ffe98a' : season.light, 700);
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNumber = s * DAYS_PER_SEASON + d + 1;
        const px = gx + 20 + d * 22;
        const py = 40;
        const isPast = dayNumber < state.day;
        const isToday = dayNumber === state.day;
        if (isToday) {
          circle(ctx, px, py, 8, PALETTE.gold);
          circle(ctx, px, py, 4, '#fff3c9');
        } else if (isPast) {
          circle(ctx, px, py, 6, season.colour);
        } else {
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, TAU);
          ctx.stroke();
        }
      }
    }
    // Day, weather, coins, goal.
    const weather = WEATHERS[state.weather];
    text(ctx, `Day ${Math.min(state.day, YEAR_DAYS)}/${YEAR_DAYS}`, 856, 24, 15, PALETTE.cream, 700);
    text(ctx, `${weather.icon} ${weather.name}`, 856, 45, 13, '#cfe6f5', 600);
    text(ctx, `🪙 ${state.coins}`, 1000, 37, 20, PALETTE.gold, 800);
    text(ctx, `Goal ${state.earned}/${GOAL_EARNED}`, 1110, 24, 13, PALETTE.cream, 700);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, 1110, 30, 150, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, 1110, 30, 150 * Math.min(1, state.earned / GOAL_EARNED), 10, 5);
    ctx.fill();
  }

  function drawToolbar(state, ui) {
    for (let i = 0; i < TOOLS.length; i += 1) {
      const tool = TOOLS[i];
      const r = toolRect(i);
      const selected = ui.tool === tool.id;
      ctx.fillStyle = selected ? '#6b4a2f' : PALETTE.panelSoft;
      rr(ctx, r.x, r.y, r.width, r.height, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        rr(ctx, r.x, r.y, r.width, r.height, 10);
        ctx.stroke();
      }
      drawToolIcon(ctx, tool.id, r.x + r.width / 2, r.y + 30, 30, ui.time);
      text(ctx, tool.name, r.x + r.width / 2, r.y + 58, 11, selected ? '#ffe98a' : PALETTE.cream, 700, 'center');
      text(ctx, `[${tool.key}]`, r.x + r.width - 8, r.y + 14, 10, '#b9a88f', 600, 'right');
    }
    // What seed is in hand, under the tools.
    const crop = cropById(state.selectedSeed);
    const sy = LAYOUT.toolbar.y + TOOLS.length * (LAYOUT.toolButton.height + LAYOUT.toolButton.gap) + 4;
    ctx.fillStyle = 'rgba(46, 33, 24, 0.85)';
    rr(ctx, 8, sy, 88, 62, 10);
    ctx.fill();
    drawCropIcon(ctx, crop, 52, sy + 24, 26);
    text(ctx, crop.name, 52, sy + 52, 11, PALETTE.cream, 700, 'center');
  }

  function drawBottomBar(state, ui) {
    const bb = LAYOUT.bottomBar;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(bb.x, bb.y, bb.width, bb.height);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(bb.x, bb.y, bb.width, 3);
    text(ctx, 'SEEDS', 14, bb.y + 26, 12, '#b9a88f', 700);
    text(ctx, 'Q/E to change', 14, bb.y + 96, 11, '#8a7a68', 600);
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = seedSlotRect(i);
      const selected = state.selectedSeed === crop.id;
      const count = state.seeds[crop.id] ?? 0;
      ctx.fillStyle = selected ? '#6b4a2f' : 'rgba(255,255,255,0.06)';
      rr(ctx, r.x, r.y, r.width, r.height, 9);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        rr(ctx, r.x, r.y, r.width, r.height, 9);
        ctx.stroke();
      }
      drawCropIcon(ctx, crop, r.x + r.width / 2, r.y + 32, 34);
      text(ctx, crop.name, r.x + r.width / 2, r.y + 62, 12, count > 0 ? PALETTE.cream : '#8a7a68', 700, 'center');
      text(ctx, `×${count}  $${crop.seedPrice}`, r.x + r.width / 2, r.y + 80, 11, count > 0 ? '#ffe98a' : '#8a7a68', 600, 'center');
    }
    text(ctx, 'HARVEST', 836, bb.y + 26, 12, '#b9a88f', 700);
    const held = CROPS.filter((c) => (state.harvest[c.id] ?? 0) > 0);
    for (let i = 0; i < 2; i += 1) {
      const r = harvestSlotRect(i);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      rr(ctx, r.x, r.y, r.width, r.height, 9);
      ctx.fill();
      const crop = held[i];
      if (crop) {
        drawCropIcon(ctx, crop, r.x + r.width / 2, r.y + 32, 30);
        text(ctx, crop.name, r.x + r.width / 2, r.y + 62, 11, PALETTE.cream, 700, 'center');
        text(ctx, `×${state.harvest[crop.id]}`, r.x + r.width / 2, r.y + 80, 12, '#ffe98a', 700, 'center');
      } else {
        text(ctx, '—', r.x + r.width / 2, r.y + 52, 18, '#8a7a68', 600, 'center');
      }
    }
    if (held.length > 2) text(ctx, `+${held.length - 2} more kinds`, 836, bb.y + 104, 11, '#b9a88f', 600);
    // Sell / Shop / End Day buttons.
    const value = worldValue(state);
    ctx.fillStyle = value > 0 ? '#4e8a3d' : '#5a5148';
    rr(ctx, SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.width, SELL_BUTTON.height, 9);
    ctx.fill();
    text(ctx, `Sell (${value}g)`, SELL_BUTTON.x + SELL_BUTTON.width / 2, SELL_BUTTON.y + 26, 14, '#fff', 700, 'center');
    ctx.fillStyle = '#5b8dd9';
    rr(ctx, SHOP_BUTTON.x, SHOP_BUTTON.y, SHOP_BUTTON.width, SHOP_BUTTON.height, 9);
    ctx.fill();
    text(ctx, 'Shop [B]', SHOP_BUTTON.x + SHOP_BUTTON.width / 2, SHOP_BUTTON.y + 26, 14, '#fff', 700, 'center');
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.width, END_DAY_BUTTON.height, 10);
    ctx.fill();
    text(ctx, 'End Day', END_DAY_BUTTON.x + END_DAY_BUTTON.width / 2, END_DAY_BUTTON.y + 38, 18, '#3a2a18', 800, 'center');
    text(ctx, '[Space]', END_DAY_BUTTON.x + END_DAY_BUTTON.width / 2, END_DAY_BUTTON.y + 64, 12, '#6b4a2f', 600, 'center');
  }

  function worldValue(state) {
    let total = 0;
    for (const [id, count] of Object.entries(state.harvest)) {
      const crop = cropById(id);
      const seasonal = isInSeason(crop, state.day) ? 1 : 0.6;
      total += Math.max(1, Math.round(crop.sellPrice * state.market * seasonal)) * count;
    }
    return total;
  }

  function drawShop(state) {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const p = SHOP_PANEL;
    ctx.fillStyle = '#f7ecd4';
    rr(ctx, p.x, p.y, p.width, p.height, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    rr(ctx, p.x, p.y, p.width, p.height, 14);
    ctx.stroke();
    text(ctx, '🌻 Garden Shop', p.x + 20, p.y + 38, 22, PALETTE.ink, 800);
    text(ctx, `Coins: ${state.coins}  •  Market today: ×${state.market.toFixed(2)}`, p.x + 20, p.y + 62, 13, '#6b5a45', 600);
    text(ctx, 'Seeds — in-season crops grow fastest and sell for full price', p.x + 20, p.y + 86, 12, '#8a7a68', 600);
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, SHOP_CLOSE.x, SHOP_CLOSE.y, SHOP_CLOSE.width, SHOP_CLOSE.height, 7);
    ctx.fill();
    text(ctx, 'Close', SHOP_CLOSE.x + SHOP_CLOSE.width / 2, SHOP_CLOSE.y + 21, 13, '#3a2a18', 700, 'center');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const r = shopSeedRowRect(i);
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.0)';
      rr(ctx, r.x, r.y, r.width, r.height, 8);
      ctx.fill();
      drawCropIcon(ctx, crop, r.x + 26, r.y + 24, 30);
      const inSeason = isInSeason(crop, state.day);
      text(ctx, crop.name, r.x + 52, r.y + 20, 14, PALETTE.ink, 700);
      text(ctx, `${crop.blurb} • ${crop.growDays} days • sells $${crop.sellPrice}${inSeason ? '' : ' (off-season: slow, 60%)'}`, r.x + 52, r.y + 38, 11, '#6b5a45', 600);
      text(ctx, `own ×${state.seeds[crop.id] ?? 0}`, r.x + r.width - 190, r.y + 29, 12, '#6b5a45', 600, 'right');
      ctx.fillStyle = '#4e8a3d';
      rr(ctx, r.x + r.width - 170, r.y + 6, 76, 34, 7);
      ctx.fill();
      text(ctx, `Buy 1 $${crop.seedPrice}`, r.x + r.width - 132, r.y + 28, 11, '#fff', 700, 'center');
      ctx.fillStyle = '#3d7a33';
      rr(ctx, r.x + r.width - 86, r.y + 6, 76, 34, 7);
      ctx.fill();
      text(ctx, `Buy 5 $${crop.seedPrice * 5}`, r.x + r.width - 48, r.y + 28, 11, '#fff', 700, 'center');
    }
    const upY = SHOP_PANEL.y + 108 + CROPS.length * 52 + 8;
    text(ctx, 'Upgrades', SHOP_PANEL.x + 20, upY + 16, 15, PALETTE.ink, 800);
    for (let i = 0; i < UPGRADES.length; i += 1) {
      const up = UPGRADES[i];
      const r = shopUpgradeRect(i);
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.0)';
      rr(ctx, r.x, r.y, r.width, r.height, 8);
      ctx.fill();
      text(ctx, up.name, r.x + 16, r.y + 20, 14, PALETTE.ink, 700);
      text(ctx, up.blurb, r.x + 16, r.y + 38, 11, '#6b5a45', 600);
      if (state.upgrades[up.id]) {
        text(ctx, 'OWNED ✓', r.x + r.width - 48, r.y + 29, 12, '#4e8a3d', 700, 'center');
      } else {
        ctx.fillStyle = '#4e8a3d';
        rr(ctx, r.x + r.width - 86, r.y + 6, 76, 34, 7);
        ctx.fill();
        text(ctx, `Buy $${up.price}`, r.x + r.width - 48, r.y + 28, 11, '#fff', 700, 'center');
      }
    }
  }

  function drawSummary(state, ui) {
    const s = state.daySummary;
    ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#f7ecd4';
    rr(ctx, 390, 130, 500, 480, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    rr(ctx, 390, 130, 500, 480, 16);
    ctx.stroke();
    const season = state.yearOver ? seasonOf(YEAR_DAYS) : seasonOf(state.day);
    text(ctx, state.yearOver ? 'Year complete!' : `${season.name} — Day ${dayInSeason(state.day)}`, 640, 180, 26, PALETTE.ink, 800, 'center');
    let y = 226;
    const line = (str) => {
      text(ctx, str, 640, y, 16, '#4a3524', 600, 'center');
      y += 30;
    };
    if (s) {
      if (s.rained) line('☂ Rain fell — every bed was watered.');
      if (s.grew > 0) line(`🌱 ${s.grew} crop${s.grew > 1 ? 's' : ''} grew a step.`);
      if (s.ripened > 0) line(`✨ ${s.ripened} crop${s.ripened > 1 ? 's' : ''} ripened — pick them!`);
      if (s.pests > 0) line('🐛 A pest moved in — spray it (tool 5)!');
      for (const w of s.withered) line(`🥀 ${w}.`);
      if (s.grew === 0 && s.ripened === 0 && s.withered.length === 0 && s.pests === 0) line('A quiet day in the garden.');
    }
    if (!state.yearOver) {
      y += 12;
      text(ctx, `Tomorrow: ${WEATHERS[state.weather].icon} ${WEATHERS[state.weather].name} • Market ×${state.market.toFixed(2)}`, 640, y, 15, '#6b5a45', 600, 'center');
      y += 34;
      text(ctx, `Coins ${state.coins} • Earned ${state.earned}/${GOAL_EARNED} • Harvested ${state.harvestedTotal}`, 640, y, 14, '#6b5a45', 600, 'center');
    }
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, SUMMARY_BUTTON.x, SUMMARY_BUTTON.y, SUMMARY_BUTTON.width, SUMMARY_BUTTON.height, 10);
    ctx.fill();
    text(ctx, state.yearOver ? 'See results' : 'Keep gardening', SUMMARY_BUTTON.x + SUMMARY_BUTTON.width / 2, SUMMARY_BUTTON.y + 31, 16, '#3a2a18', 800, 'center');
  }

  function drawTitle(state, ui) {
    ctx.fillStyle = 'rgba(20, 26, 12, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(247, 236, 212, 0.97)';
    rr(ctx, 340, 92, 600, 500, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    rr(ctx, 340, 92, 600, 500, 18);
    ctx.stroke();
    text(ctx, '🌱 Verdant Hollow', 640, 168, 44, '#3d7a33', 800, 'center');
    text(ctx, 'A four-season garden game', 640, 204, 18, '#6b5a45', 600, 'center');
    const lines = [
      'Till the grass, plant seeds, and water them every day.',
      'Crops ripen on their own schedule — pick them and sell',
      'at the market. Mind the season: each crop loves its own,',
      'and only hardy cabbage grows through winter.',
      'Watch for pests, feed with fertilizer, and save up for',
      'a sprinkler and a scarecrow. Earn 250 coins in 20 days!',
    ];
    let y = 252;
    for (const line of lines) {
      text(ctx, line, 640, y, 15, '#4a3524', 600, 'center');
      y += 26;
    }
    y += 10;
    text(ctx, 'Click a plot to use the selected tool  •  1–5 tools  •  Q/E seeds', 640, y, 13, '#8a7a68', 600, 'center');
    y += 24;
    text(ctx, 'Space ends the day  •  B shop  •  S sell harvest  •  P pause  •  M mute', 640, y, 13, '#8a7a68', 600, 'center');
    if (ui.best > 0) {
      y += 30;
      text(ctx, `Best year so far: ${ui.best} coins earned`, 640, y, 14, '#4e8a3d', 700, 'center');
    }
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, TITLE_BUTTON.x, TITLE_BUTTON.y, TITLE_BUTTON.width, TITLE_BUTTON.height, 12);
    ctx.fill();
    text(ctx, 'Start gardening', TITLE_BUTTON.x + TITLE_BUTTON.width / 2, TITLE_BUTTON.y + 37, 20, '#3a2a18', 800, 'center');
  }

  function drawYear(state, ui) {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#f7ecd4';
    rr(ctx, 390, 120, 500, 500, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    rr(ctx, 390, 120, 500, 500, 16);
    ctx.stroke();
    text(ctx, state.won ? '🏆 A bountiful year!' : '🌾 The year is over', 640, 176, 30, state.won ? '#4e8a3d' : PALETTE.ink, 800, 'center');
    let y = 232;
    const line = (str, colour = '#4a3524') => {
      text(ctx, str, 640, y, 17, colour, 600, 'center');
      y += 34;
    };
    line(`You earned ${state.earned} coins — goal was ${GOAL_EARNED}.`);
    line(`Harvested ${state.harvestedTotal} crops over 20 days.`);
    line(`Coins in hand: ${state.coins}.`);
    if (state.won) line('The village market sings your name!', '#4e8a3d');
    else line(`Just ${GOAL_EARNED - state.earned} coins short — try planting more in-season crops!`, '#8a5a45');
    if (ui.best > 0) {
      y += 8;
      line(`Best year: ${ui.best} coins.`, '#4e8a3d');
    }
    ctx.fillStyle = PALETTE.gold;
    rr(ctx, YEAR_BUTTON.x, YEAR_BUTTON.y, YEAR_BUTTON.width, YEAR_BUTTON.height, 10);
    ctx.fill();
    text(ctx, 'Play again', YEAR_BUTTON.x + YEAR_BUTTON.width / 2, YEAR_BUTTON.y + 31, 16, '#3a2a18', 800, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'Paused', 640, 330, 40, PALETTE.cream, 800, 'center');
    text(ctx, 'Press P or click to keep gardening', 640, 372, 16, '#d8cbb2', 600, 'center');
  }

  function drawToast(ui) {
    if (!ui.toast || ui.toastAge > 3.2) return;
    const alpha = ui.toastAge > 2.6 ? Math.max(0, 1 - (ui.toastAge - 2.6) / 0.6) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    const w = Math.min(560, 24 + ui.toast.length * 8.4);
    ctx.fillStyle = 'rgba(46, 33, 24, 0.92)';
    rr(ctx, 640 - w / 2, 566, w, 36, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    rr(ctx, 640 - w / 2, 566, w, 36, 18);
    ctx.stroke();
    text(ctx, ui.toast, 640, 590, 15, PALETTE.cream, 600, 'center');
    ctx.restore();
  }

  function drawCursor(state, ui) {
    if (ui.screen !== SCREEN_PLAY || ui.shopOpen) return;
    const { x, y } = ui.mouse;
    if (y < LAYOUT.topBar.height || y > LAYOUT.bottomBar.y || x < 100) return;
    const tool = ui.tool;
    ctx.save();
    ctx.globalAlpha = 0.95;
    if (tool === 'water') {
      drawWateringCan(ctx, x, y - 6, 1.15, -0.35);
      // Droplets falling from the spout while the can is held over a bed.
      const t = ui.time;
      for (let i = 0; i < 3; i += 1) {
        const f = ((t * 1.6 + i / 3) % 1);
        circle(ctx, x + 34 + i * 4, y + 8 + f * 34, 2.5, `rgba(120, 180, 240, ${1 - f})`);
      }
    } else {
      drawToolIcon(ctx, tool, x, y - 8, 34, ui.time);
      if (tool === 'seed') {
        const crop = cropById(state.selectedSeed);
        drawCropIcon(ctx, crop, x + 26, y + 8, 20);
      }
    }
    ctx.restore();
  }

  function draw(state, ui) {
    drawSky(state, ui.time);
    drawGarden(state, ui.time);
    drawTopBar(state, ui);
    drawToolbar(state, ui);
    drawBottomBar(state, ui);
    if (ui.screen === SCREEN_TITLE) drawTitle(state, ui);
    else if (ui.screen === SCREEN_SUMMARY) drawSummary(state, ui);
    else if (ui.screen === SCREEN_YEAR) drawYear(state, ui);
    else if (ui.screen === SCREEN_PAUSED) drawPaused();
    if (ui.shopOpen && ui.screen === SCREEN_PLAY) drawShop(state);
    drawToast(ui);
    drawCursor(state, ui);
  }

  return { draw, fit };
}
