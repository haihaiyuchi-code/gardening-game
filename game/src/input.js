// Keyboard and mouse, turned into a queue of clicks and a bitmask of actions
// the shell reads once a frame. Coordinates are converted into the game's
// 1280x720 logical space, whatever size the canvas is on screen.

import { FIELD, TOOLS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_SELL = 8;
export const ACTION_SHOP = 16;
export const ACTION_MUTE = 32;
export const ACTION_CYCLE_SEED = 64;
export const ACTION_CYCLE_SEED_BACK = 128;
export const ACTION_CLOSE = 256;

export function createInput(canvas) {
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, down: false };
  const clicks = [];
  let actions = 0;
  let toolKey = null;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('click', (event) => {
    const p = toLogical(event);
    clicks.push(p);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const tool = TOOLS.find((t) => event.key === t.key);
    if (tool) {
      toolKey = tool.id;
      return;
    }
    switch (event.code) {
      case 'Space':
      case 'Enter':
        actions |= event.code === 'Space' ? ACTION_END_DAY : ACTION_CONFIRM;
        event.preventDefault();
        break;
      case 'KeyP':
        actions |= ACTION_PAUSE;
        break;
      case 'KeyS':
        actions |= ACTION_SELL;
        break;
      case 'KeyB':
        actions |= ACTION_SHOP;
        break;
      case 'KeyM':
        actions |= ACTION_MUTE;
        break;
      case 'KeyQ':
        actions |= ACTION_CYCLE_SEED;
        break;
      case 'KeyE':
        actions |= ACTION_CYCLE_SEED_BACK;
        break;
      case 'Escape':
        actions |= ACTION_CLOSE;
        break;
      default:
        break;
    }
  });

  return {
    mouse,
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeToolKey() {
      const taken = toolKey;
      toolKey = null;
      return taken;
    },
  };
}
