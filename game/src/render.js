// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the
// backdrop colour. Every plant is drawn from canvas shapes, a different silhouette
// at each of its five growth stages, so the beds read at a glance.
import {
  BED1, BED2, BED_H, BED_W, BOTTOM_BAR, CROP_LIST, CROPS, DAY_SECONDS, FIELD,
  FONT, GARDEN, NEXT_DAY_BUTTON, PALETTE, POND, SEASONS, SELL_BUTTON,
  SIDEBAR, TOP_BAR, WATER_BAR, harvestRowRect, plotRect, seedBuyRect,
  seedRowRect, toolButtonRect,
} from './config.js';
import { stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const TOOLS = [
  { id: 'water', label: 'Siram', key: 'W' },
  { id: 'seed', label: 'Benih', key: '1-4' },
  { id: 'harvest', label: 'Panen', key: 'H' },
];

function pointIn(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function plotAt(x, y) {
  for (let index = 0; index < 18; index += 1) {
    if (pointIn(plotRect(index), x, y)) return index;
  }
  return -1;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${size}|${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function circle(x, y, r) {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function leaf(x, y, len, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function stem(x, y0, y1, color) {
    context.strokeStyle = color;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(x, y0);
    context.lineTo(x, y1);
    context.stroke();
  }

  // ---- one plant, drawn by crop and stage (0 seed .. 4 ripe) ----

  function drawPlant(cropId, stage, cx, baseY, size) {
    const crop = CROPS[cropId];
    const s = size / 92;
    if (stage === 0) {
      context.fillStyle = '#d8c08a';
      circle(cx - 12 * s, baseY - 6 * s, 3.5 * s);
      circle(cx + 2 * s, baseY - 10 * s, 3.5 * s);
      circle(cx + 12 * s, baseY - 5 * s, 3.5 * s);
      return;
    }
    if (stage === 1) {
      stem(cx, baseY, baseY - 14 * s, crop.leaf);
      leaf(cx, baseY - 12 * s, 14 * s, -0.7, crop.leaf);
      leaf(cx, baseY - 12 * s, 14 * s, 0.7, crop.leaf);
      return;
    }
    if (stage === 2) {
      stem(cx, baseY, baseY - 26 * s, crop.leaf);
      leaf(cx, baseY - 20 * s, 18 * s, -0.9, crop.leaf);
      leaf(cx, baseY - 20 * s, 18 * s, 0.9, crop.leaf);
      leaf(cx, baseY - 12 * s, 16 * s, -0.4, crop.leaf);
      leaf(cx, baseY - 12 * s, 16 * s, 0.4, crop.leaf);
      return;
    }
    if (cropId === 'carrot') {
      leaf(cx, baseY - 26 * s, 26 * s, -1.0, crop.leaf);
      leaf(cx, baseY - 26 * s, 26 * s, 1.0, crop.leaf);
      leaf(cx, baseY - 28 * s, 30 * s, -0.4, crop.leaf);
      leaf(cx, baseY - 28 * s, 30 * s, 0.4, crop.leaf);
      leaf(cx, baseY - 30 * s, 30 * s, 0, crop.leaf);
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.moveTo(cx - 9 * s, baseY - 2 * s);
      context.lineTo(cx + 9 * s, baseY - 2 * s);
      context.lineTo(cx, baseY + 12 * s);
      context.closePath();
      context.fill();
      if (stage === 4) {
        context.fillStyle = '#fff3c4';
        circle(cx - 16 * s, baseY - 34 * s, 2.5 * s);
        circle(cx + 18 * s, baseY - 28 * s, 2 * s);
      }
      return;
    }
    if (cropId === 'tomato') {
      stem(cx, baseY, baseY - 34 * s, crop.leaf);
      leaf(cx, baseY - 24 * s, 20 * s, -0.9, crop.leaf);
      leaf(cx, baseY - 24 * s, 20 * s, 0.9, crop.leaf);
      leaf(cx, baseY - 14 * s, 18 * s, -0.5, crop.leaf);
      leaf(cx, baseY - 14 * s, 18 * s, 0.5, crop.leaf);
      const ripe = stage === 4;
      context.fillStyle = ripe ? crop.fruit : '#7fb069';
      circle(cx - 12 * s, baseY - 22 * s, 7 * s);
      circle(cx + 11 * s, baseY - 26 * s, 7 * s);
      circle(cx, baseY - 14 * s, 7 * s);
      if (ripe) {
        context.fillStyle = '#fff3c4';
        circle(cx - 18 * s, baseY - 38 * s, 2.5 * s);
      }
      return;
    }
    if (cropId === 'pumpkin') {
      leaf(cx - 14 * s, baseY - 12 * s, 26 * s, -1.2, crop.leaf);
      leaf(cx + 14 * s, baseY - 12 * s, 26 * s, 1.2, crop.leaf);
      leaf(cx, baseY - 16 * s, 28 * s, 0, crop.leaf);
      if (stage === 3) {
        context.fillStyle = '#ffd60a';
        for (let p = 0; p < 5; p += 1) {
          const a = (p / 5) * Math.PI * 2;
          circle(cx + Math.cos(a) * 7 * s, baseY - 30 * s + Math.sin(a) * 7 * s, 5 * s);
        }
        context.fillStyle = '#e07830';
        circle(cx, baseY - 30 * s, 4 * s);
        return;
      }
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.ellipse(cx, baseY - 12 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#c85a10';
      context.lineWidth = 2 * s;
      for (const off of [-9, 0, 9]) {
        context.beginPath();
        context.ellipse(cx + off * s, baseY - 12 * s, 5 * s, 14 * s, 0, 0, Math.PI * 2);
        context.stroke();
      }
      stem(cx, baseY - 26 * s, baseY - 32 * s, '#2f7d32');
      return;
    }
    // sunflower
    stem(cx, baseY, baseY - 52 * s, crop.leaf);
    leaf(cx, baseY - 30 * s, 20 * s, -0.8, crop.leaf);
    leaf(cx, baseY - 30 * s, 20 * s, 0.8, crop.leaf);
    leaf(cx, baseY - 16 * s, 18 * s, -0.5, crop.leaf);
    if (stage === 3) {
      context.fillStyle = '#7fb069';
      circle(cx, baseY - 56 * s, 8 * s);
      return;
    }
    context.fillStyle = crop.fruit;
    for (let p = 0; p < 12; p += 1) {
      const a = (p / 12) * Math.PI * 2;
      context.beginPath();
      context.ellipse(cx + Math.cos(a) * 15 * s, baseY - 58 * s + Math.sin(a) * 15 * s, 7 * s, 4 * s, a, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = '#6b4423';
    circle(cx, baseY - 58 * s, 11 * s);
    context.fillStyle = '#8a5a33';
    circle(cx - 4 * s, baseY - 61 * s, 1.5 * s);
    circle(cx + 4 * s, baseY - 55 * s, 1.5 * s);
    circle(cx + 3 * s, baseY - 62 * s, 1.5 * s);
  }

  function drawSeasonIcon(seasonId, x, y, size, active) {
    const s = size / 24;
    if (active) {
      context.fillStyle = '#ffffff';
      circle(x, y, size * 0.72);
      context.fillStyle = '#3a2a18';
    }
    context.save();
    context.translate(x, y);
    if (seasonId === 'spring') {
      context.fillStyle = active ? '#e86a92' : '#f4a7c3';
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
        circle(Math.cos(a) * 7 * s, Math.sin(a) * 7 * s, 5 * s);
      }
      context.fillStyle = '#f2c94c';
      circle(0, 0, 4 * s);
    } else if (seasonId === 'summer') {
      context.fillStyle = active ? '#f2b705' : '#f7cf4d';
      circle(0, 0, 7 * s);
      context.strokeStyle = active ? '#f2b705' : '#f7cf4d';
      context.lineWidth = 2.5 * s;
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        context.beginPath();
        context.moveTo(Math.cos(a) * 10 * s, Math.sin(a) * 10 * s);
        context.lineTo(Math.cos(a) * 13 * s, Math.sin(a) * 13 * s);
        context.stroke();
      }
    } else if (seasonId === 'autumn') {
      context.fillStyle = active ? '#e07830' : '#eda06a';
      context.beginPath();
      context.ellipse(0, 0, 6 * s, 10 * s, 0.6, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = '#8a5a33';
      context.lineWidth = 2 * s;
      context.beginPath();
      context.moveTo(0, -10 * s);
      context.lineTo(4 * s, 12 * s);
      context.stroke();
    } else {
      context.strokeStyle = active ? '#7fb3d5' : '#a8c8de';
      context.lineWidth = 2.5 * s;
      for (let p = 0; p < 3; p += 1) {
        const a = (p / 3) * Math.PI;
        context.beginPath();
        context.moveTo(Math.cos(a) * -11 * s, Math.sin(a) * -11 * s);
        context.lineTo(Math.cos(a) * 11 * s, Math.sin(a) * 11 * s);
        context.stroke();
      }
    }
    context.restore();
  }

  function drawWeatherIcon(weather, x, y, size) {
    const s = size / 24;
    if (weather === 'sunny') {
      context.fillStyle = '#f2b705';
      circle(x, y, 8 * s);
      context.strokeStyle = '#f2b705';
      context.lineWidth = 2.5 * s;
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        context.beginPath();
        context.moveTo(x + Math.cos(a) * 11 * s, y + Math.sin(a) * 11 * s);
        context.lineTo(x + Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s);
        context.stroke();
      }
      return;
    }
    context.fillStyle = '#8b93a3';
    circle(x - 6 * s, y + 2 * s, 6 * s);
    circle(x + 2 * s, y - 3 * s, 8 * s);
    circle(x + 8 * s, y + 3 * s, 5 * s);
    if (weather === 'rain') {
      context.strokeStyle = '#4a90d9';
      context.lineWidth = 2.5 * s;
      for (const off of [-6, 0, 6]) {
        context.beginPath();
        context.moveTo(x + off * s, y + 10 * s);
        context.lineTo(x + (off - 2) * s, y + 16 * s);
        context.stroke();
      }
    }
  }

  function drawWateringCan(x, y, scale, tilt) {
    context.save();
    context.translate(x, y);
    context.rotate(tilt || 0);
    context.scale(scale, scale);
    context.fillStyle = '#4a90d9';
    roundRect(-16, -10, 32, 22, 5);
    context.fill();
    context.fillStyle = '#3a7bc2';
    context.beginPath();
    context.moveTo(16, -6);
    context.lineTo(30, -14);
    context.lineTo(30, -2);
    context.lineTo(16, 2);
    context.closePath();
    context.fill();
    context.fillStyle = '#2f6aa8';
    circle(32, -12, 4);
    context.strokeStyle = '#2f6aa8';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(-14, 1, 9, Math.PI * 0.6, Math.PI * 1.6);
    context.stroke();
    context.fillStyle = '#7fb3d5';
    roundRect(-12, -14, 24, 5, 2);
    context.fill();
    context.restore();
  }

  function drawBasket(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = '#a8763e';
    context.beginPath();
    context.moveTo(-18, -4);
    context.lineTo(18, -4);
    context.lineTo(13, 12);
    context.lineTo(-13, 12);
    context.closePath();
    context.fill();
    context.strokeStyle = '#7a5228';
    context.lineWidth = 2.5;
    context.beginPath();
    context.moveTo(-18, -4);
    context.quadraticCurveTo(0, -22, 18, -4);
    context.stroke();
    context.fillStyle = '#e63946';
    circle(-8, -8, 5);
    context.fillStyle = '#ff8c42';
    circle(2, -10, 5);
    context.fillStyle = '#ffd60a';
    circle(10, -7, 4);
    context.restore();
  }

  function drawSeedPacket(x, y, scale, color) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = color;
    roundRect(-12, -16, 24, 32, 3);
    context.fill();
    context.fillStyle = '#ffffff';
    roundRect(-8, -11, 16, 12, 2);
    context.fill();
    context.fillStyle = '#4d9e3f';
    circle(0, -5, 4);
    context.fillStyle = '#ffffff';
    text('BENIH', 0, 10, 7, '#ffffff', 'center', 'bold');
    context.restore();
  }

  // ---- the garden ----

  const FLOWERS = [
    { x: 60, y: 430, c: '#ff8fb3' }, { x: 120, y: 600, c: '#ffd60a' },
    { x: 210, y: 440, c: '#ffffff' }, { x: 300, y: 610, c: '#ff8fb3' },
    { x: 420, y: 430, c: '#ffd60a' }, { x: 520, y: 605, c: '#ff8fb3' },
    { x: 640, y: 440, c: '#ffffff' }, { x: 690, y: 600, c: '#ffd60a' },
  ];

  function drawGarden(state, now) {
    const season = SEASONS[Math.min(3, Math.floor((state.day - 1) / 7))];
    context.fillStyle = season.ground;
    roundRect(GARDEN.x, GARDEN.y, GARDEN.w, GARDEN.h, 12);
    context.fill();
    // grass tufts and flowers below the beds
    context.fillStyle = '#5da83c';
    for (const f of FLOWERS) {
      context.fillStyle = f.c;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        circle(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4, 3);
      }
      context.fillStyle = '#f2c94c';
      circle(f.x, f.y, 2.5);
    }
    // beds
    for (const bed of [BED1, BED2]) {
      context.fillStyle = PALETTE.soilEdge;
      roundRect(bed.x - 8, bed.y - 8, BED_W + 16, BED_H + 16, 10);
      context.fill();
    }
    const hover = state.cursor.inside ? plotAt(state.cursor.x, state.cursor.y) : -1;
    for (let index = 0; index < 18; index += 1) {
      const rect = plotRect(index);
      const plot = state.plots[index];
      context.fillStyle = plot.moist > 0.05 ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(rect.x, rect.y, rect.w, rect.h, 8);
      context.fill();
      // soil furrows
      context.strokeStyle = 'rgba(0,0,0,0.12)';
      context.lineWidth = 2;
      for (const fy of [rect.y + 28, rect.y + 56]) {
        context.beginPath();
        context.moveTo(rect.x + 8, fy);
        context.lineTo(rect.x + rect.w - 8, fy);
        context.stroke();
      }
      if (plot.crop) {
        drawPlant(plot.crop, stageOf(plot), rect.x + rect.w / 2, rect.y + rect.h - 10, rect.w);
        if (stageOf(plot) === 4) {
          const pulse = 0.5 + 0.5 * Math.sin(now / 300 + index);
          context.fillStyle = `rgba(255,243,196,${0.4 + 0.5 * pulse})`;
          circle(rect.x + rect.w - 14, rect.y + 14, 3 + pulse * 2);
        }
        if (plot.anim > 0) {
          context.fillStyle = `rgba(74,144,217,${plot.anim})`;
          for (const d of [-12, 0, 12]) {
            context.beginPath();
            context.ellipse(rect.x + rect.w / 2 + d, rect.y + 12 + (1 - plot.anim) * 22, 2.5, 4, 0, 0, Math.PI * 2);
            context.fill();
          }
        }
      }
      if (index === hover) {
        context.strokeStyle = '#ffffff';
        context.lineWidth = 3;
        roundRect(rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 8);
        context.stroke();
      }
    }
    // pond
    context.fillStyle = '#4a90d9';
    context.beginPath();
    context.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#7fb3d5';
    context.beginPath();
    context.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2 - 8, POND.w / 2 - 18, POND.h / 2 - 18, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255,255,255,0.6)';
    context.lineWidth = 2;
    for (let r = 0; r < 2; r += 1) {
      context.beginPath();
      context.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, 30 + r * 26 + (now / 900 % 20), 20 + r * 16 + (now / 900 % 14), 0, 0, Math.PI * 2);
      context.stroke();
    }
    text('KOLAM', POND.x + POND.w / 2, POND.y + POND.h / 2 + 5, 16, '#ffffff', 'center', 'bold');
    text('klik: isi air (R)', POND.x + POND.w / 2, POND.y + POND.h / 2 + 24, 12, '#eaf4ff', 'center');
    drawFarmer(state);
    // rain streaks
    if (state.weather === 'rain') {
      context.strokeStyle = 'rgba(180,210,240,0.7)';
      context.lineWidth = 2;
      for (let i = 0; i < 40; i += 1) {
        const rx = ((i * 137 + now / 12) % 1240) + 20;
        const ry = ((i * 89 + now / 6) % 660) + 70;
        context.beginPath();
        context.moveTo(rx, ry);
        context.lineTo(rx - 4, ry + 14);
        context.stroke();
      }
    }
  }

  function drawFarmer(state) {
    const fx = 810;
    const fy = 470;
    // shadow
    context.fillStyle = 'rgba(0,0,0,0.15)';
    context.beginPath();
    context.ellipse(fx, fy + 78, 46, 10, 0, 0, Math.PI * 2);
    context.fill();
    // legs
    context.fillStyle = '#5d4a2e';
    context.fillRect(fx - 20, fy + 38, 16, 40);
    context.fillRect(fx + 4, fy + 38, 16, 40);
    // body: green shirt + brown overalls
    context.fillStyle = '#4d9e3f';
    roundRect(fx - 26, fy - 6, 52, 48, 10);
    context.fill();
    context.fillStyle = '#7a5228';
    context.fillRect(fx - 20, fy + 18, 40, 24);
    // arms
    context.strokeStyle = '#4d9e3f';
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(fx - 24, fy + 6);
    context.lineTo(fx - 40, fy + 30);
    context.stroke();
    context.beginPath();
    context.moveTo(fx + 24, fy + 6);
    context.lineTo(fx + 44, fy + 26);
    context.stroke();
    // head
    context.fillStyle = '#f2c79b';
    circle(fx, fy - 24, 20);
    context.fillStyle = '#3a2a18';
    circle(fx - 7, fy - 27, 2.5);
    circle(fx + 7, fy - 27, 2.5);
    context.strokeStyle = '#3a2a18';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(fx, fy - 20, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    context.stroke();
    // straw hat
    context.fillStyle = '#e8c96a';
    context.beginPath();
    context.ellipse(fx, fy - 40, 30, 8, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.ellipse(fx, fy - 46, 18, 10, 0, Math.PI, 0);
    context.fill();
    // tool in hand
    if (state.tool === 'water') {
      drawWateringCan(fx + 52, fy + 18, 1.15, -0.35);
      context.fillStyle = 'rgba(74,144,217,0.8)';
      circle(fx + 84, fy + 34, 2.5);
      circle(fx + 88, fy + 44, 2);
    } else if (state.tool === 'harvest') {
      drawBasket(fx + 52, fy + 22, 1.0);
    } else {
      drawSeedPacket(fx + 50, fy + 16, 1.0, CROPS[state.selectedSeed].fruit);
    }
  }

  // ---- top bar: title, coins, season calendar, weather ----

  function drawTopBar(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(TOP_BAR.x + 8, TOP_BAR.y + 6, TOP_BAR.w - 16, TOP_BAR.h - 12, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(TOP_BAR.x + 8, TOP_BAR.y + 6, TOP_BAR.w - 16, TOP_BAR.h - 12, 10);
    context.stroke();
    // sun + title
    context.fillStyle = '#f2b705';
    circle(44, 32, 13);
    context.strokeStyle = '#f2b705';
    context.lineWidth = 3;
    for (let p = 0; p < 8; p += 1) {
      const a = (p / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(44 + Math.cos(a) * 17, 32 + Math.sin(a) * 17);
      context.lineTo(44 + Math.cos(a) * 22, 32 + Math.sin(a) * 22);
      context.stroke();
    }
    text('SUNNY PATCH', 72, 41, 26, PALETTE.text, 'left', 'bold');
    // coins
    context.fillStyle = PALETTE.coin;
    circle(330, 32, 13);
    context.fillStyle = '#8a6d00';
    text('¢', 330, 37, 16, '#8a6d00', 'center', 'bold');
    text(`Koin ${state.coins} / 150`, 352, 40, 22, PALETTE.text, 'left', 'bold');
    // calendar: season name + day + progress + 4 season icons
    const seasonIndex = Math.min(3, Math.floor((state.day - 1) / 7));
    const season = SEASONS[seasonIndex];
    const dayInSeason = ((state.day - 1) % 7) + 1;
    text(`Musim ${season.name}`, 620, 26, 18, PALETTE.text, 'left', 'bold');
    text(`Hari ${state.day} / 28`, 620, 48, 16, PALETTE.muted, 'left');
    context.fillStyle = '#e8dcc0';
    roundRect(760, 18, 150, 12, 6);
    context.fill();
    context.fillStyle = season.color;
    roundRect(760, 18, Math.max(8, 150 * (dayInSeason / 7)), 12, 6);
    context.fill();
    text(`${dayInSeason}/7 hari`, 760, 48, 13, PALETTE.muted, 'left');
    for (let i = 0; i < 4; i += 1) {
      drawSeasonIcon(SEASONS[i].id, 950 + i * 44, 32, 24, i === seasonIndex);
    }
    // weather
    drawWeatherIcon(state.weather, 1145, 30, 26);
    text(state.weather === 'sunny' ? 'Cerah' : state.weather === 'rain' ? 'Hujan' : 'Berawan', 1165, 36, 15, PALETTE.text, 'left');
    text(state.weather === 'rain' ? 'hujan menyiram' : 'butuh disiram', 1165, 54, 12, PALETTE.muted, 'left');
  }

  // ---- sidebar: seeds, harvest, tools, water, sell ----

  function drawSidebar(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h, 12);
    context.stroke();

    text('BENIH  ·  klik pilih, + beli', SIDEBAR.x + 12, 100, 15, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < CROP_LIST.length; i += 1) {
      const crop = CROP_LIST[i];
      const row = seedRowRect(i);
      const selected = state.tool === 'seed' && state.selectedSeed === crop.id;
      context.fillStyle = selected ? '#ffe9b8' : '#fdf3d8';
      roundRect(row.x, row.y, row.w, row.h, 8);
      context.fill();
      if (selected) {
        context.strokeStyle = PALETTE.accent;
        context.lineWidth = 2.5;
        roundRect(row.x, row.y, row.w, row.h, 8);
        context.stroke();
      }
      // mini ripe plant icon
      drawPlant(crop.id, 4, row.x + 26, row.y + 42, 52);
      text(crop.name, row.x + 52, row.y + 22, 16, PALETTE.text, 'left', 'bold');
      text(`${crop.growDays} hari · ${crop.bestSeason} · x${state.seeds[crop.id]}`, row.x + 52, row.y + 40, 12, PALETTE.muted, 'left');
      const buy = seedBuyRect(i);
      context.fillStyle = state.coins >= crop.seedCost ? PALETTE.button : '#b9b09a';
      roundRect(buy.x, buy.y, buy.w, buy.h, 7);
      context.fill();
      text(`+ Beli ${crop.seedCost}¢`, buy.x + buy.w / 2, buy.y + 23, 13, '#ffffff', 'center', 'bold');
    }

    text('PANEN  ·  keranjang', SIDEBAR.x + 12, 352, 15, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < CROP_LIST.length; i += 1) {
      const crop = CROP_LIST[i];
      const row = harvestRowRect(i);
      context.fillStyle = crop.fruit;
      circle(row.x + 12, row.y + 13, 8);
      text(crop.name, row.x + 28, row.y + 19, 14, PALETTE.text, 'left');
      text(`x${state.harvest[crop.id]}`, row.x + 140, row.y + 19, 14, PALETTE.text, 'left', 'bold');
      text(`jual ${crop.sell}¢`, row.x + 190, row.y + 19, 13, PALETTE.muted, 'left');
    }
    let totalValue = 0;
    for (const crop of CROP_LIST) totalValue += state.harvest[crop.id] * crop.sell;
    text(`Total jual: ${totalValue}¢`, SIDEBAR.x + 12, 486, 14, PALETTE.text, 'left', 'bold');

    text('PERALATAN', SIDEBAR.x + 12, 506, 15, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < TOOLS.length; i += 1) {
      const tool = TOOLS[i];
      const rect = toolButtonRect(i);
      const selected = state.tool === tool.id;
      context.fillStyle = selected ? PALETTE.accent : '#e8dcc0';
      roundRect(rect.x, rect.y, rect.w, rect.h, 8);
      context.fill();
      if (selected) {
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2;
        roundRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4, 6);
        context.stroke();
      }
      if (tool.id === 'water') drawWateringCan(rect.x + 20, rect.y + 24, 0.55, 0);
      else if (tool.id === 'harvest') drawBasket(rect.x + 20, rect.y + 24, 0.55);
      else drawSeedPacket(rect.x + 20, rect.y + 24, 0.55, CROPS[state.selectedSeed].fruit);
      text(tool.label, rect.x + 42, rect.y + 21, 14, selected ? '#ffffff' : PALETTE.text, 'left', 'bold');
      text(`(${tool.key})`, rect.x + 42, rect.y + 37, 11, selected ? '#ffe9b8' : PALETTE.muted, 'left');
    }

    text(`Air kaleng: ${state.water}/${10}`, SIDEBAR.x + 12, 566, 13, PALETTE.text, 'left', 'bold');
    context.fillStyle = '#d8e8f2';
    roundRect(WATER_BAR.x, WATER_BAR.y, WATER_BAR.w, WATER_BAR.h, 8);
    context.fill();
    context.fillStyle = '#4a90d9';
    roundRect(WATER_BAR.x, WATER_BAR.y, Math.max(6, WATER_BAR.w * (state.water / 10)), WATER_BAR.h, 8);
    context.fill();

    context.fillStyle = totalValue > 0 ? '#b8860b' : '#b9b09a';
    roundRect(SELL_BUTTON.x, SELL_BUTTON.y, SELL_BUTTON.w, SELL_BUTTON.h, 8);
    context.fill();
    text(`Jual Panen (S) — ${totalValue}¢`, SELL_BUTTON.x + SELL_BUTTON.w / 2, SELL_BUTTON.y + 23, 15, '#ffffff', 'center', 'bold');
  }

  // ---- bottom bar: hints + next day ----

  function drawBottomBar(state) {
    context.fillStyle = PALETTE.panel;
    roundRect(8, BOTTOM_BAR.y + 6, 1280 - 16, BOTTOM_BAR.h - 12, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(8, BOTTOM_BAR.y + 6, 1280 - 16, BOTTOM_BAR.h - 12, 10);
    context.stroke();
    text('1-4 pilih benih  ·  klik petak tanam  ·  W siram  ·  H panen tanaman matang  ·  R isi air di kolam  ·  S jual panen', 24, 672, 15, PALETTE.text, 'left');
    text('Tanaman hanya tumbuh kalau tanahnya basah. Hujan menyiram gratis. Tiap musim punya tanaman favoritnya.', 24, 696, 13, PALETTE.muted, 'left');
    const btn = NEXT_DAY_BUTTON;
    context.fillStyle = PALETTE.button;
    roundRect(btn.x, btn.y, btn.w, btn.h, 10);
    context.fill();
    const progress = state.dayTime / DAY_SECONDS;
    context.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(btn.x, btn.y, btn.w * progress, btn.h, 10);
    context.fill();
    text('Hari Berikut (N)', btn.x + btn.w / 2, btn.y + 24, 17, '#ffffff', 'center', 'bold');
    text(`${Math.ceil(DAY_SECONDS - state.dayTime)} dtk lagi`, btn.x + btn.w / 2, btn.y + 44, 12, '#e8f5e9', 'center');
  }

  // ---- tool cursor ----

  function drawCursor(state) {
    if (!state.cursor.inside) return;
    const { x, y } = state.cursor;
    if (state.tool === 'water') {
      drawWateringCan(x + 8, y - 6, 1.0, -0.3);
    } else if (state.tool === 'harvest') {
      drawBasket(x + 6, y - 4, 0.85);
    } else {
      drawSeedPacket(x + 6, y - 6, 0.9, CROPS[state.selectedSeed].fruit);
    }
  }

  // ---- overlays ----

  function drawPanel(title, lines, prompt, accent) {
    context.fillStyle = 'rgba(20,30,20,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 640;
    const h = 150 + lines.length * 30 + 70;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, w, h, 16);
    context.stroke();
    text(title, FIELD.width / 2, y + 62, 40, accent || PALETTE.text, 'center', 'bold');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 30, 18, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + h - 28, 20, PALETTE.accent, 'center', 'bold');
  }

  const TITLE_LINES = [
    'Tanam benih, siram setiap hari, panen saat matang, jual untuk koin.',
    'Kumpulkan 150 koin sebelum akhir hari ke-28 untuk menang!',
    'Tomat suka Panas, Labu suka Gugur, Wortel suka Semi.',
    'Hujan menyiram gratis — tapi tanaman hanya tumbuh di tanah basah.',
    'Kontrol: 1-4 benih · W siram · H panen · R isi air · S jual',
    'N hari berikut · P jeda · M suara',
  ];

  function draw(state, screen, best) {
    const now = performance.now();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const season = SEASONS[Math.min(3, Math.floor((state.day - 1) / 7))];
    context.fillStyle = season.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawGarden(state, now);
    drawTopBar(state);
    drawSidebar(state);
    drawBottomBar(state);
    if (screen !== SCREEN_OVER) drawCursor(state);
    if (screen === SCREEN_TITLE) {
      const lines = [...TITLE_LINES];
      if (best > 0) lines.push(`Koin terbaikmu: ${best}`);
      drawPanel('SUNNY PATCH', lines, 'Tekan Spasi atau klik untuk mulai berkebun');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', ['Kebunmu menunggu — tanamannya tidak tumbuh saat jeda.'], 'Tekan P untuk lanjut');
    } else if (screen === SCREEN_OVER) {
      let totalValue = 0;
      for (const crop of CROP_LIST) totalValue += state.harvest[crop.id] * crop.sell;
      const lines = [
        state.won ? 'Target 150 koin tercapai — kebunmu panen raya!' : `Target 150 koin belum tercapai (koin ${state.coins}).`,
        `Koin akhir: ${state.coins}  ·  Panen dijual: ${state.stats.sold}  ·  Koin dari jualan: ${state.stats.earned}`,
        `Tanaman ditanam: ${state.stats.planted}  ·  Disiram: ${state.stats.watered}  ·  Dipanen: ${state.stats.harvested}`,
        totalValue > 0 ? `Masih ada panen belum dijual senilai ${totalValue} koin — jual dulu lain kali!` : 'Semua panen sudah terjual. Kerja bagus!',
      ];
      drawPanel(state.won ? 'PANEN RAYA!' : 'Musim Berakhir', lines, 'Tekan Spasi untuk main lagi', state.won ? '#2f7d32' : PALETTE.text);
    }
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const scale = view.scale / dpr;
    const x = (clientX - rect.left - view.x / dpr) / scale;
    const y = (clientY - rect.top - view.y / dpr) / scale;
    return { x, y };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
