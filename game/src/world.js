// The game's rules and state, with no drawing and no browser in it: two beds of 18 plots,
// four crops with five visible growth stages, water that dries, seasons that change
// growth speed, weather that can water for free, a 28-day season run and a coin target.
// step() advances one fixed step and returns what happened as bit flags, so the caller
// can react (sound, announcements) without the world knowing about screens or sound.
import {
  CROP_LIST, CROPS, DAY_SECONDS, SEASONS, START_COINS, TARGET_COINS,
  TOTAL_DAYS, WATER_MAX, WEATHERS,
} from './config.js';

export const EVENT_DAY = 1;
export const EVENT_OVER = 2;
export const EVENT_RAIN = 4;
export const EVENT_PLANT = 8;
export const EVENT_WATER = 16;
export const EVENT_HARVEST = 32;
export const EVENT_COIN = 64;

export const PLOT_COUNT = 18;
/** Growth 0..1 maps to stages 0..4: seed, sprout, young, flowering, ripe. */
export const STAGE_COUNT = 5;

export function seasonForDay(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / 7))];
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(4, Math.floor(plot.growth * STAGE_COUNT));
}

function rollWeather(random) {
  const r = random();
  if (r < 0.5) return 'sunny';
  if (r < 0.75) return 'cloudy';
  return 'rain';
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    plots.push({ crop: null, growth: 0, moist: 0, anim: 0 });
  }
  const state = {
    day: 1,
    dayTime: 0,
    weather: 'sunny',
    coins: START_COINS,
    seeds: { carrot: 5, tomato: 4, pumpkin: 3, sunflower: 4 },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 },
    water: WATER_MAX,
    selectedSeed: 'carrot',
    tool: 'water',
    plots,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    over: false,
    won: false,
    muted: false,
    message: '',
    cursor: { x: 640, y: 360, inside: false },
  };

  function reset() {
    state.day = 1;
    state.dayTime = 0;
    state.weather = 'sunny';
    state.coins = START_COINS;
    state.seeds = { carrot: 5, tomato: 4, pumpkin: 3, sunflower: 4 };
    state.harvest = { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 };
    state.water = WATER_MAX;
    state.selectedSeed = 'carrot';
    state.tool = 'water';
    for (const plot of plots) {
      plot.crop = null;
      plot.growth = 0;
      plot.moist = 0;
      plot.anim = 0;
    }
    state.stats = { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 };
    state.over = false;
    state.won = false;
    state.message = '';
  }

  function season() {
    return seasonForDay(state.day);
  }

  function seasonFactor(cropId) {
    return CROPS[cropId].season[season().id];
  }

  function harvestValue() {
    let value = 0;
    for (const crop of CROP_LIST) value += state.harvest[crop.id] * crop.sell;
    return value;
  }

  function harvestCount() {
    let count = 0;
    for (const crop of CROP_LIST) count += state.harvest[crop.id];
    return count;
  }

  /** Buy one seed of a crop with coins. */
  function buySeed(cropId) {
    const crop = CROPS[cropId];
    if (state.over || state.coins < crop.seedCost) return false;
    state.coins -= crop.seedCost;
    state.seeds[cropId] += 1;
    return true;
  }

  /** Plant the selected seed in an empty plot. */
  function plant(index) {
    const plot = plots[index];
    const cropId = state.selectedSeed;
    if (state.over || !plot || plot.crop) return false;
    if (state.seeds[cropId] <= 0) return false;
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.moist = 0;
    plot.anim = 0;
    state.stats.planted += 1;
    return true;
  }

  /** Pour one unit of water on a planted plot. */
  function waterPlot(index) {
    const plot = plots[index];
    if (state.over || !plot || !plot.crop) return false;
    if (state.water <= 0 || plot.moist >= 0.99) return false;
    state.water -= 1;
    plot.moist = 1;
    plot.anim = 1;
    state.stats.watered += 1;
    return true;
  }

  /** Pick a ripe plant into the harvest basket. */
  function harvestPlot(index) {
    const plot = plots[index];
    if (state.over || !plot || !plot.crop || plot.growth < 1) return false;
    state.harvest[plot.crop] += 1;
    state.stats.harvested += 1;
    plot.crop = null;
    plot.growth = 0;
    plot.moist = 0;
    return true;
  }

  /** Sell everything in the harvest basket for coins. */
  function sellAll() {
    const value = harvestValue();
    if (value <= 0) return 0;
    const count = harvestCount();
    state.coins += value;
    state.stats.earned += value;
    state.stats.sold += count;
    for (const crop of CROP_LIST) state.harvest[crop.id] = 0;
    return value;
  }

  function refill() {
    if (state.over) return false;
    state.water = WATER_MAX;
    return true;
  }

  function finishDay() {
    if (state.day >= TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= TARGET_COINS;
      return EVENT_OVER;
    }
    state.day += 1;
    state.dayTime = 0;
    state.weather = rollWeather(random);
    if (WEATHERS[state.weather].rain) {
      for (const plot of plots) if (plot.crop) plot.moist = 1;
      return EVENT_DAY | EVENT_RAIN;
    }
    return EVENT_DAY;
  }

  /** End the day now, whatever the clock says. */
  function nextDay() {
    if (state.over) return 0;
    return finishDay();
  }

  /**
   * One fixed step. Watered plants grow toward ripe at a rate set by their crop,
   * their season and the length of a day; soil dries over one day. Rain at a
   * day's start waters every planted plot for free.
   */
  function step(dt) {
    if (state.over) return 0;
    let events = 0;
    state.dayTime += dt;
    for (const plot of plots) {
      if (plot.anim > 0) plot.anim = Math.max(0, plot.anim - dt * 1.5);
      if (!plot.crop) continue;
      if (plot.moist > 0) {
        const crop = CROPS[plot.crop];
        plot.growth = Math.min(1, plot.growth + (dt * seasonFactor(plot.crop)) / (crop.growDays * DAY_SECONDS));
        plot.moist = Math.max(0, plot.moist - dt / DAY_SECONDS);
      }
    }
    if (state.dayTime >= DAY_SECONDS) events |= finishDay();
    return events;
  }

  reset();
  return {
    state, reset, plant, waterPlot, harvestPlot, buySeed, sellAll, refill,
    nextDay, step, season, seasonFactor, harvestValue, harvestCount,
  };
}
