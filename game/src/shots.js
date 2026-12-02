// The screenshot scenes behind ?shot=cover|spring|harvest|winter. Each one
// sets the real world to a real, reachable state — tilled beds, crops at
// several stages, watered soil, a pest, stocked seed and harvest bars — and
// the renderer paints it, so the frame is what a real game looks like.
// The same seed always gives the same frame.

import { BED, BEDS, cropById } from './config.js';
import { plotRect } from './world.js';

function tillAll(world) {
  for (let b = 0; b < BEDS.length; b += 1) {
    for (let p = 0; p < BED.plots; p += 1) world.till(b, p);
  }
}

function plantAt(world, bed, plot, cropId, growth, opts = {}) {
  const state = world.state;
  state.selectedSeed = cropId;
  world.plant(bed, plot);
  const p = state.plots[bed * BED.plots + plot];
  p.growth = growth;
  p.watered = opts.watered ?? false;
  p.fertilized = opts.fertilized ?? false;
  p.pest = opts.pest ?? false;
  p.pestDays = opts.pest ? 1 : 0;
}

function cursorOver(ui, bed, plot) {
  const r = plotRect(bed, plot);
  ui.mouse.x = r.x + r.width / 2 + 10;
  ui.mouse.y = r.y + r.height / 2 - 10;
}

function baseScene(world, ui, day, weather, coins, earned) {
  world.reset();
  const state = world.state;
  state.day = day;
  state.weather = weather;
  state.market = 1.08;
  state.coins = coins;
  state.earned = earned;
  state.seeds = { lettuce: 5, carrot: 5, tomato: 5, sunflower: 5, strawberry: 5, pumpkin: 5, cabbage: 9 };
  tillAll(world);
}

/**
 * Set `world` and `ui` to the named scene and return the screen to draw.
 * The title screen reuses the cover garden as its backdrop.
 */
export function stageShot(name, world, ui) {
  if (name === 'spring') {
    baseScene(world, ui, 2, 'sunny', 52, 12);
    const state = world.state;
    plantAt(world, 0, 0, 'lettuce', 0.7, { watered: true });
    plantAt(world, 0, 1, 'carrot', 0, { watered: true });
    plantAt(world, 0, 2, 'strawberry', 1.5, { watered: true });
    plantAt(world, 1, 0, 'lettuce', 2, { watered: true });
    plantAt(world, 1, 1, 'carrot', 1.2, { watered: false });
    plantAt(world, 2, 0, 'tomato', 0.4, { watered: true });
    state.harvest = { lettuce: 1 };
    state.harvestedTotal = 1;
    ui.tool = 'seed';
    state.selectedSeed = 'carrot';
    cursorOver(ui, 1, 2);
    ui.toast = '';
    return 'play';
  }
  if (name === 'harvest') {
    baseScene(world, ui, 14, 'sunny', 214, 196);
    const state = world.state;
    plantAt(world, 0, 0, 'pumpkin', 5, { watered: true });
    plantAt(world, 0, 1, 'pumpkin', 4.2, { watered: true });
    plantAt(world, 0, 2, 'sunflower', 3, { watered: true });
    plantAt(world, 1, 0, 'tomato', 4, { watered: true });
    plantAt(world, 1, 1, 'cabbage', 2.6, { watered: true });
    plantAt(world, 1, 2, 'carrot', 3, { watered: true });
    plantAt(world, 2, 0, 'pumpkin', 5, { watered: true });
    plantAt(world, 2, 1, 'sunflower', 2.2, { watered: false });
    plantAt(world, 3, 0, 'tomato', 3.4, { watered: true, fertilized: true });
    plantAt(world, 3, 2, 'cabbage', 4, { watered: true });
    state.harvest = { pumpkin: 4, tomato: 3, carrot: 5 };
    state.harvestedTotal = 12;
    state.upgrades.scarecrow = true;
    ui.tool = 'seed';
    state.selectedSeed = 'pumpkin';
    cursorOver(ui, 0, 0);
    ui.toast = '';
    return 'play';
  }
  if (name === 'winter') {
    baseScene(world, ui, 18, 'cloudy', 262, 248);
    const state = world.state;
    plantAt(world, 0, 0, 'cabbage', 1.4, { watered: true });
    plantAt(world, 0, 1, 'cabbage', 2.8, { watered: true });
    plantAt(world, 0, 2, 'cabbage', 4, { watered: true });
    plantAt(world, 1, 0, 'cabbage', 0.5, { watered: false });
    plantAt(world, 1, 1, 'cabbage', 3.4, { watered: true, fertilized: true });
    plantAt(world, 2, 0, 'cabbage', 2.2, { watered: true });
    plantAt(world, 2, 2, 'cabbage', 4, { watered: true });
    plantAt(world, 3, 1, 'cabbage', 1.8, { watered: true });
    state.harvest = { cabbage: 6, pumpkin: 2 };
    state.harvestedTotal = 19;
    state.upgrades.sprinkler = true;
    state.upgrades.scarecrow = true;
    ui.tool = 'water';
    cursorOver(ui, 0, 1);
    ui.toast = '';
    return 'play';
  }
  // Cover: a summer garden at its busiest — beds at every stage, the
  // watering can in hand over a thirsty tomato, full seed and harvest bars,
  // and the calendar sitting on Summer day 3.
  baseScene(world, ui, 8, 'sunny', 128, 118);
  const state = world.state;
  plantAt(world, 0, 0, 'tomato', 3.2, { watered: true });
  plantAt(world, 0, 1, 'sunflower', 3, { watered: true });
  plantAt(world, 0, 2, 'lettuce', 2, { watered: true });
  plantAt(world, 1, 0, 'carrot', 1.5, { watered: false });
  plantAt(world, 1, 1, 'strawberry', 2.5, { watered: true, pest: true });
  plantAt(world, 1, 2, 'tomato', 0.6, { watered: true });
  plantAt(world, 2, 0, 'lettuce', 0.7, { watered: true });
  plantAt(world, 2, 1, 'sunflower', 1.8, { watered: true, fertilized: true });
  plantAt(world, 2, 2, 'carrot', 3, { watered: true });
  plantAt(world, 3, 0, 'tomato', 4, { watered: true });
  plantAt(world, 3, 1, 'strawberry', 1.2, { watered: false });
  state.harvest = { lettuce: 2, carrot: 3, tomato: 1 };
  state.harvestedTotal = 6;
  ui.tool = 'water';
  cursorOver(ui, 1, 0);
  ui.toast = '';
  return 'play';
}

/** The lively garden behind the title screen (same staging as the cover). */
export function stageDemo(world, ui) {
  stageShot('cover', world, ui);
  return 'title';
}
