// Keyboard and pointer input. One-shot presses (confirm, pause, tool picks, buy and
// day actions) are delivered at once through hooks, so a press between two frames is
// never lost; the loop reads nothing else from input. Pointer positions are reported
// in the playfield's logical 1280x720 coordinates.
export const TOOL_WATER = 'water';
export const TOOL_SEED = 'seed';
export const TOOL_HARVEST = 'harvest';

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const NEXT_DAY = new Set(['KeyN']);
const SELL = new Set(['KeyS']);
const REFILL = new Set(['KeyR']);
const SEED_KEYS = ['Digit1', 'Digit2', 'Digit3', 'Digit4'];

export function createInput(canvas, hooks, toLogical) {
  function onKeyDown(event) {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) hooks.onConfirm();
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) hooks.onPause();
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) hooks.onMute();
    } else if (NEXT_DAY.has(event.code)) {
      if (!event.repeat) hooks.onNextDay();
    } else if (SELL.has(event.code)) {
      if (!event.repeat) hooks.onSell();
    } else if (REFILL.has(event.code)) {
      if (!event.repeat) hooks.onRefill();
    } else if (event.code === 'KeyW') {
      if (!event.repeat) hooks.onSelectTool(TOOL_WATER);
    } else if (event.code === 'KeyH') {
      if (!event.repeat) hooks.onSelectTool(TOOL_HARVEST);
    } else if (SEED_KEYS.includes(event.code)) {
      if (!event.repeat) hooks.onSelectSeed(SEED_KEYS.indexOf(event.code));
    } else {
      return;
    }
    event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('blur', () => {});
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    hooks.onClick(point.x, point.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    hooks.onMove(point.x, point.y, true);
  });
  canvas.addEventListener('pointerleave', () => {
    hooks.onMove(0, 0, false);
  });

  return {};
}
