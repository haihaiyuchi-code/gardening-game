// Boot and the one loop: input is read every frame, the renderer paints what
// is there, and the world advances when the player ends a day. The game moves
// between title, play, paused, day-summary and year-end screens.
//
// ?shot=cover|spring|harvest|winter (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a
// screenshot. ?seed=N fixes the weather, market and pest rolls.
import { BEST_KEY, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_YEAR_OVER, plotAt } from './world.js';
import {
  ACTION_CLOSE, ACTION_CONFIRM, ACTION_CYCLE_SEED, ACTION_CYCLE_SEED_BACK,
  ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, ACTION_SHOP,
  createInput,
} from './input.js';
import {
  SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, SCREEN_YEAR,
  createRenderer, hitTest,
} from './render.js';
import { stageDemo, stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

const ui = {
  screen: SCREEN_TITLE,
  tool: 'trowel',
  shopOpen: false,
  mouse: input.mouse,
  toast: '',
  toastAge: 99,
  time: 0,
  best: readBest(),
};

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
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function toast(message) {
  ui.toast = message;
  ui.toastAge = 0;
  status.textContent = message;
}

function playSound(name) {
  if (name && typeof audio[name] === 'function') audio[name]();
}

function startYear() {
  world.reset();
  ui.screen = SCREEN_PLAY;
  ui.shopOpen = false;
  ui.tool = 'trowel';
  toast('Day 1 of Spring — till some soil and plant!');
  status.textContent = 'Verdant Hollow. Day 1 of Spring. Till the soil, plant seeds, water them.';
}

function endDay() {
  const { events, summary } = world.endDay();
  playSound('day');
  if (summary.withered.length > 0) playSound('error');
  ui.screen = SCREEN_SUMMARY;
  ui.shopOpen = false;
  if (events & EVENT_YEAR_OVER) {
    if (world.state.earned > ui.best) {
      ui.best = world.state.earned;
      saveBest(ui.best);
    }
    if (world.state.won) playSound('win');
  }
}

function closeSummary() {
  if (world.state.yearOver) {
    ui.screen = SCREEN_YEAR;
  } else {
    ui.screen = SCREEN_PLAY;
  }
}

function applyToolToPlot(bed, plot) {
  const p = world.state.plots[bed * 3 + plot];
  if (p.crop && world.stageOf(p) === 3) return world.harvest(bed, plot);
  switch (ui.tool) {
    case 'trowel': return world.till(bed, plot);
    case 'seed': return world.plant(bed, plot);
    case 'water': return world.water(bed, plot);
    case 'fertilizer': return world.fertilize(bed, plot);
    case 'spray': return world.spray(bed, plot);
    default: return { ok: false, message: '', sound: null };
  }
}

function actOn(result) {
  if (!result) return;
  if (result.message) toast(result.message);
  playSound(result.sound);
}

function handleClick(x, y) {
  audio.unlock();
  const hit = hitTest(x, y, ui);
  if (hit) {
    switch (hit.type) {
      case 'start':
        playSound('click');
        startYear();
        return;
      case 'summaryClose':
        playSound('click');
        closeSummary();
        return;
      case 'again':
        playSound('click');
        startYear();
        return;
      case 'resume':
        ui.screen = SCREEN_PLAY;
        return;
      case 'tool':
        ui.tool = hit.id;
        playSound('click');
        return;
      case 'seed':
        world.state.selectedSeed = hit.id;
        ui.tool = 'seed';
        playSound('click');
        toast(`${hit.id} seeds in hand`);
        return;
      case 'sell':
        actOn(world.sellHarvest());
        return;
      case 'shop':
        ui.shopOpen = true;
        playSound('click');
        return;
      case 'shopClose':
        ui.shopOpen = false;
        playSound('click');
        return;
      case 'buySeed':
        actOn(world.buySeed(hit.id, hit.count));
        return;
      case 'buyUpgrade':
        actOn(world.buyUpgrade(hit.id));
        return;
      case 'endDay':
        endDay();
        return;
      default:
        return;
    }
  }
  if (ui.screen === SCREEN_PLAY && !ui.shopOpen) {
    const plot = plotAt(x, y);
    if (plot) actOn(applyToolToPlot(plot.bed, plot.plot));
  }
}

function handleActions() {
  const actions = input.takeActions();
  const toolKey = input.takeToolKey();
  if (toolKey) {
    ui.tool = toolKey;
    playSound('click');
  }
  if (actions & ACTION_MUTE) {
    const muted = audio.toggleMute();
    toast(muted ? 'Sound off' : 'Sound on');
  }
  if (actions & ACTION_CYCLE_SEED || actions & ACTION_CYCLE_SEED_BACK) {
    const dir = actions & ACTION_CYCLE_SEED ? 1 : -1;
    const idx = CROPS.findIndex((c) => c.id === world.state.selectedSeed);
    const next = CROPS[(idx + dir + CROPS.length) % CROPS.length];
    world.state.selectedSeed = next.id;
    ui.tool = 'seed';
    toast(`${next.name} seeds in hand`);
  }
  if (ui.screen === SCREEN_TITLE) {
    if (actions & ACTION_CONFIRM) startYear();
    return;
  }
  if (ui.screen === SCREEN_SUMMARY) {
    if (actions & (ACTION_CONFIRM | ACTION_END_DAY)) closeSummary();
    return;
  }
  if (ui.screen === SCREEN_YEAR) {
    if (actions & ACTION_CONFIRM) startYear();
    return;
  }
  if (ui.screen === SCREEN_PAUSED) {
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) ui.screen = SCREEN_PLAY;
    return;
  }
  // SCREEN_PLAY.
  if (actions & ACTION_PAUSE) {
    ui.screen = SCREEN_PAUSED;
    return;
  }
  if (actions & ACTION_CLOSE) {
    if (ui.shopOpen) ui.shopOpen = false;
    else ui.screen = SCREEN_PAUSED;
    return;
  }
  if (actions & ACTION_SHOP) {
    ui.shopOpen = !ui.shopOpen;
    playSound('click');
  }
  if (actions & ACTION_SELL) actOn(world.sellHarvest());
  if (actions & ACTION_END_DAY && !ui.shopOpen) endDay();
}

function runShot(name) {
  ui.screen = stageShot(name, world, ui);
  let painted = 0;
  function paint() {
    ui.time = 4.2;
    renderer.draw(world.state, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  stageDemo(world, ui);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    ui.time += dt;
    ui.toastAge += dt;
    for (const click of input.takeClicks()) handleClick(click.x, click.y);
    handleActions();
    renderer.draw(world.state, ui);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && ui.screen === SCREEN_PLAY) ui.screen = SCREEN_PAUSED;
  });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  status.textContent = 'Verdant Hollow. Press Enter or click to start.';
  requestAnimationFrame(frame);
}

// A handle for automated play-tests: the world, the shell ui and the screen.
window.__verdant = {
  world,
  ui,
  get screen() {
    return ui.screen;
  },
};

if (shot) runShot(shot);
else runGame();
