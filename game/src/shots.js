// The screenshot scenes behind ?shot=start|play|end|final. Each one plays the real rules
// forward from a fresh world for a fixed number of days, steered by a deterministic
// autopilot (harvest what is ripe, plant the season's best crop in each empty plot,
// water everything, sell on schedule), so the frame is what a real game looks like
// and the same seed always gives the same frame.
import { STEP, plotRect } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Which crop the autopilot plants in each plot: pumpkins for the autumn beds, the rest by profit. */
function planCrop(index, day) {
  if (index < 4) return day >= 9 ? 'pumpkin' : 'sunflower';
  if (index < 9) return 'tomato';
  if (index < 14) return 'carrot';
  return 'sunflower';
}

function buyIfNeeded(world, cropId) {
  const state = world.state;
  if (state.seeds[cropId] > 0) return;
  // Keep a small coin reserve so the can always refills and a seed can be bought.
  if (state.coins > 6) world.buySeed(cropId);
}

/** One morning's work: harvest the ripe, plant the empty, water everything. */
function morning(world, day, options) {
  const opts = options || {};
  const state = world.state;
  if (opts.harvest !== false) {
    for (let index = 0; index < 18; index += 1) {
      const plot = state.plots[index];
      // A held crop (the autumn pumpkins) is never picked, so it waits ripe on
      // the bed; every other ripe plant is harvested as usual.
      if (opts.holdCrop && plot.crop === opts.holdCrop) continue;
      if (plot.crop && plot.growth >= 1) world.harvestPlot(index);
    }
  }
  for (let index = 0; index < 18; index += 1) {
    const plot = state.plots[index];
    if (plot.crop) continue;
    const cropId = planCrop(index, day);
    buyIfNeeded(world, cropId);
    if (state.seeds[cropId] > 0) {
      state.selectedSeed = cropId;
      state.tool = 'seed';
      world.plant(index);
    } else if (state.seeds.carrot > 0) {
      state.selectedSeed = 'carrot';
      state.tool = 'seed';
      world.plant(index);
    }
  }
  world.refill();
  state.tool = 'water';
  for (let index = 0; index < 18; index += 1) {
    if (!state.plots[index].crop) continue;
    if (state.water <= 0) world.refill();
    world.waterPlot(index);
  }
  // Park the cursor (and the watering can in hand) over a watered plot.
  const rect = plotRect(4);
  state.cursor = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, inside: true };
}

/** Step the world until the day changes (or the game ends). */
function runDay(world) {
  const day = world.state.day;
  let guard = 0;
  while (world.state.day === day && !world.state.over && guard < 10000) {
    world.step(STEP);
    guard += 1;
  }
}

/**
 * Play forward to `targetDay`, doing the morning routine each day and selling on
 * the days in `sellDays` (an empty set keeps the harvest basket full). `opts` can
 * hold one crop back from harvest (so ripe pumpkins wait on the bed for the photo)
 * or skip the harvest on chosen mornings.
 */
function playTo(world, targetDay, sellDays, opts) {
  const options = opts || {};
  while (world.state.day < targetDay && !world.state.over) {
    const day = world.state.day;
    const skip = options.skipHarvestDays && options.skipHarvestDays.has(day);
    morning(world, day, { harvest: !skip, holdCrop: options.holdCrop });
    if (sellDays.has(world.state.day)) world.sellAll();
    runDay(world);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * coin total to show. start: title over day-1 spring sprouts. play: day ~9 summer.
 * end: day ~18 autumn, ripe pumpkins, a full basket. final: the end-of-season result.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'final') {
    // Title scene: a few seeds in the ground, watered, sprouting on day 1.
    const state = world.state;
    const picks = ['carrot', 'carrot', 'tomato', 'sunflower', 'carrot', 'tomato'];
    for (let index = 0; index < picks.length; index += 1) {
      state.selectedSeed = picks[index];
      state.tool = 'seed';
      world.plant(index);
    }
    world.refill();
    state.tool = 'water';
    for (let index = 0; index < picks.length; index += 1) world.waterPlot(index);
    const rect = plotRect(1);
    state.cursor = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, inside: true };
    for (let index = 0; index < Math.ceil(25 / STEP); index += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    playTo(world, 9, new Set([3, 6]), { skipHarvestDays: new Set([8]) });
    // One more morning so the frame shows fresh planting and watering, with
    // yesterday's ripe sunflowers still waiting on the bed.
    morning(world, world.state.day, { harvest: false });
    return { screen: SCREEN_PLAY, best: world.state.coins };
  }
  if (name === 'end') {
    // Pumpkins are never harvested, so the ones planted on day 9 ripen in the
    // autumn and wait on the bed for the photo; the rest of the garden cycles.
    playTo(world, 18, new Set([3, 6, 9, 12, 15]), { holdCrop: 'pumpkin' });
    morning(world, world.state.day, { harvest: false });
    return { screen: SCREEN_PLAY, best: world.state.coins };
  }
  // final: play the whole season, sell everything, let the last day run out.
  playTo(world, 28, new Set([3, 6, 9, 12, 15, 18, 21, 24, 27]));
  morning(world, world.state.day);
  world.sellAll();
  runDay(world);
  return { screen: SCREEN_OVER, best: world.state.coins };
}
