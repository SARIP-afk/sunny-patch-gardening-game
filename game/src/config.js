// Every tuning number, crop and layout rect in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Layout rects live here so the renderer and the
// input handler always agree on where a button or a plot is.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds in one game day; a day also ends early on Next Day. */
export const DAY_SECONDS = 45;
/** Days in one season run; the game ends after this day. */
export const TOTAL_DAYS = 28;
/** Coins needed by the end of day 28 to win. */
export const TARGET_COINS = 150;
/** Coins the player starts with. */
export const START_COINS = 40;
/** Water units a full watering can holds. */
export const WATER_MAX = 10;

export const BEST_KEY = 'sunny-patch.best-coins';

// ---- crops: four original plants, each with its own schedule and season ----

export const CROPS = {
  carrot: {
    id: 'carrot', name: 'Wortel', seedCost: 2, growDays: 3, sell: 5,
    leaf: '#4d9e3f', fruit: '#ff8c42',
    season: { spring: 1.2, summer: 1.0, autumn: 1.0, winter: 0.7 },
    bestSeason: 'Semi',
  },
  tomato: {
    id: 'tomato', name: 'Tomat', seedCost: 3, growDays: 5, sell: 8,
    leaf: '#3f8f3a', fruit: '#e63946',
    season: { spring: 1.0, summer: 1.3, autumn: 1.0, winter: 0.5 },
    bestSeason: 'Panas',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Labu', seedCost: 4, growDays: 7, sell: 12,
    leaf: '#2f7d32', fruit: '#f4841e',
    season: { spring: 0.9, summer: 1.0, autumn: 1.4, winter: 0.6 },
    bestSeason: 'Gugur',
  },
  sunflower: {
    id: 'sunflower', name: 'Bunga Matahari', seedCost: 3, growDays: 4, sell: 9,
    leaf: '#4d9e3f', fruit: '#ffd60a',
    season: { spring: 1.0, summer: 1.3, autumn: 0.9, winter: 0.5 },
    bestSeason: 'Panas',
  },
};

export const CROP_LIST = [CROPS.carrot, CROPS.tomato, CROPS.pumpkin, CROPS.sunflower];

export const SEASONS = [
  { id: 'spring', name: 'Semi', firstDay: 1, color: '#7ec850', sky: '#aee2ff', ground: '#8fce62' },
  { id: 'summer', name: 'Panas', firstDay: 8, color: '#f2b705', sky: '#8fd4ff', ground: '#79c94f' },
  { id: 'autumn', name: 'Gugur', firstDay: 15, color: '#e07830', sky: '#ffd9a0', ground: '#a8b545' },
  { id: 'winter', name: 'Dingin', firstDay: 22, color: '#7fb3d5', sky: '#cfe4f2', ground: '#b9c9a8' },
];

export const WEATHERS = {
  sunny: { name: 'Cerah', rain: false },
  cloudy: { name: 'Berawan', rain: false },
  rain: { name: 'Hujan', rain: true },
};

// ---- layout: garden beds, pond, farmer, sidebar, bars ----

export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 64 };
export const GARDEN = { x: 24, y: 76, w: 912, h: 556 };
export const SIDEBAR = { x: 960, y: 76, w: 296, h: 556 };
export const BOTTOM_BAR = { x: 0, y: 640, w: 1280, h: 80 };

/** Two beds, 3x3 plots each: 18 plots in all. */
export const PLOT = 92;
export const PLOT_GAP = 10;
export const BED_W = 3 * PLOT + 2 * PLOT_GAP;
export const BED_H = BED_W;
export const BED1 = { x: 48, y: 96 };
export const BED2 = { x: 384, y: 96 };

/** Plot index 0-8 is bed 1 (row-major), 9-17 is bed 2. */
export function plotRect(index) {
  const bed = index < 9 ? BED1 : BED2;
  const local = index % 9;
  const col = local % 3;
  const row = Math.floor(local / 3);
  return {
    x: bed.x + col * (PLOT + PLOT_GAP),
    y: bed.y + row * (PLOT + PLOT_GAP),
    w: PLOT,
    h: PLOT,
  };
}

export const POND = { x: 712, y: 100, w: 208, h: 148 };
export const FARMER = { x: 800, y: 300 };

export const NEXT_DAY_BUTTON = { x: 1072, y: 652, w: 184, h: 56 };

export function seedRowRect(index) {
  return { x: 972, y: 110 + index * 56, w: 272, h: 50 };
}
export function seedBuyRect(index) {
  const row = seedRowRect(index);
  return { x: row.x + row.w - 78, y: row.y + 8, w: 70, h: 34 };
}
export function harvestRowRect(index) {
  return { x: 972, y: 360 + index * 30, w: 272, h: 26 };
}
export function toolButtonRect(index) {
  return { x: 972 + index * 92, y: 512, w: 84, h: 40 };
}
export const WATER_BAR = { x: 972, y: 572, w: 272, h: 14 };
export const SELL_BUTTON = { x: 972, y: 594, w: 272, h: 32 };

export const PALETTE = {
  backdrop: '#2c4a2e',
  sky: '#aee2ff',
  panel: '#fff8e7',
  panelEdge: '#c9a86a',
  text: '#3a2a18',
  muted: '#7a6a52',
  soilDry: '#8a5a33',
  soilWet: '#5d3a1e',
  soilEdge: '#6b4423',
  grass: '#7ec850',
  coin: '#f2c94c',
  accent: '#e07830',
  button: '#4d9e3f',
  buttonText: '#ffffff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
