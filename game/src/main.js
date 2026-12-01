// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the weather pattern. ?shot=start|play|end|final (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, CROP_LIST, NEXT_DAY_BUTTON, POND, SELL_BUTTON, STEP,
  TARGET_COINS, plotRect, seedBuyRect, seedRowRect,
  toolButtonRect } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_OVER, EVENT_RAIN } from './world.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, plotAt } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function pointIn(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  // The title screen's backdrop garden: a few seeds in the ground, watered, sprouting.
  function titleBackdrop() {
    world.reset();
    const picks = ['carrot', 'carrot', 'tomato', 'sunflower', 'carrot', 'tomato'];
    const state = world.state;
    for (let index = 0; index < picks.length; index += 1) {
      state.selectedSeed = picks[index];
      state.tool = 'seed';
      world.plant(index);
    }
    world.refill();
    state.tool = 'water';
    for (let index = 0; index < picks.length; index += 1) world.waterPlot(index);
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
    if (world.state.won) audio.win();
    announce(world.state.won
      ? `Harvest festival! ${world.state.coins} coins. You win.`
      : `Season over. ${world.state.coins} coins. Target ${TARGET_COINS}.`);
  }

  function applyDayEvents(events) {
    if (events & EVENT_DAY) {
      audio.chime();
      if (events & EVENT_RAIN) announce(`Day ${world.state.day}. Rain watered everything.`);
      else announce(`Day ${world.state.day}.`);
    }
    if (events & EVENT_OVER) endGame();
  }

  function clickPlay(x, y) {
    const state = world.state;
    if (pointIn(NEXT_DAY_BUTTON, x, y)) {
      applyDayEvents(world.nextDay());
      audio.chime();
      return;
    }
    if (pointIn(POND, x, y)) {
      if (world.refill()) {
        audio.water();
        announce('Can refilled at the pond.');
      }
      return;
    }
    if (pointIn(SELL_BUTTON, x, y)) {
      const value = world.sellAll();
      if (value > 0) {
        audio.coin();
        announce(`Sold the harvest for ${value} coins.`);
      }
      return;
    }
    for (let i = 0; i < CROP_LIST.length; i += 1) {
      if (pointIn(seedBuyRect(i), x, y)) {
        if (world.buySeed(CROP_LIST[i].id)) audio.coin();
        return;
      }
      if (pointIn(seedRowRect(i), x, y)) {
        state.selectedSeed = CROP_LIST[i].id;
        state.tool = 'seed';
        audio.click();
        return;
      }
    }
    for (let i = 0; i < 3; i += 1) {
      if (pointIn(toolButtonRect(i), x, y)) {
        state.tool = ['water', 'seed', 'harvest'][i];
        audio.click();
        return;
      }
    }
    const plot = plotAt(x, y);
    if (plot >= 0) {
      const cell = state.plots[plot];
      if (cell.crop && cell.growth >= 1) {
        const cropName = (CROP_LIST.find((c) => c.id === cell.crop) || {}).name || 'crop';
        if (world.harvestPlot(plot)) {
          audio.harvest();
          announce(`Harvested a ${cropName}.`);
        }
        return;
      }
      if (state.tool === 'water') {
        if (world.waterPlot(plot)) audio.water();
        return;
      }
      if (state.tool === 'harvest') {
        if (world.harvestPlot(plot)) audio.harvest();
        return;
      }
      if (world.plant(plot)) audio.plant();
    }
  }

  const input = createInput(canvas, {
    onConfirm() {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    },
    onPause() {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    },
    onMute() {
      world.state.muted = !world.state.muted;
      audio.setMuted(world.state.muted);
      announce(world.state.muted ? 'Sound off.' : 'Sound on.');
    },
    onNextDay() {
      if (screen === SCREEN_PLAY) {
        applyDayEvents(world.nextDay());
        audio.chime();
      }
    },
    onSell() {
      if (screen !== SCREEN_PLAY) return;
      const value = world.sellAll();
      if (value > 0) {
        audio.coin();
        announce(`Sold the harvest for ${value} coins.`);
      }
    },
    onRefill() {
      if (screen !== SCREEN_PLAY) return;
      if (world.refill()) audio.water();
    },
    onSelectSeed(index) {
      if (screen !== SCREEN_PLAY) return;
      world.state.selectedSeed = CROP_LIST[index].id;
      world.state.tool = 'seed';
      audio.click();
    },
    onSelectTool(tool) {
      if (screen !== SCREEN_PLAY) return;
      world.state.tool = tool;
      audio.click();
    },
    onClick(x, y) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
      if (screen === SCREEN_PLAY) clickPlay(x, y);
    },
    onMove(x, y, inside) {
      world.state.cursor = { x, y, inside };
    },
  }, renderer.toLogical);

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title's backdrop garden idles: a few sprouts grow, nothing scores.
      world.step(STEP);
      if (world.state.day > 1) titleBackdrop();
      return;
    }
    const events = world.step(STEP);
    applyDayEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting a day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunny Patch. Press Space or click to start.');
  titleBackdrop();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
