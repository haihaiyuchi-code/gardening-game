// Verdant Hollow — every tuning number, colour and layout constant in one place.
// The garden is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** A year is 4 seasons of 5 days. Day 1 is Spring day 1; day 20 is Winter day 5. */
export const DAYS_PER_SEASON = 5;
export const SEASON_COUNT = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

/** Coins the gardener starts with, and the year's goal: earn this much in all. */
export const START_COINS = 40;
export const GOAL_EARNED = 250;

export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'SPR', colour: '#7ec850', light: '#bfe8a0', skyTop: '#8ec9ee', skyBottom: '#dff3d8', ground: '#69a84f' },
  { id: 'summer', name: 'Summer', short: 'SUM', colour: '#f2b234', light: '#ffd97a', skyTop: '#5fb2ef', skyBottom: '#ffe9a8', ground: '#5da244' },
  { id: 'autumn', name: 'Autumn', short: 'AUT', colour: '#e07830', light: '#f2a56b', skyTop: '#e8a56b', skyBottom: '#f7dcb0', ground: '#a8813f' },
  { id: 'winter', name: 'Winter', short: 'WIN', colour: '#7fb2d9', light: '#cfe6f5', skyTop: '#a8c4d8', skyBottom: '#eef4f8', ground: '#8fae7d' },
];

export const WEATHERS = {
  sunny: { name: 'Sunny', icon: '☀', rain: false },
  cloudy: { name: 'Cloudy', icon: '☁', rain: false },
  rainy: { name: 'Rainy', icon: '☂', rain: true },
};

/**
 * The crops. seasons lists the seasons a crop loves: in season it grows a full
 * step a watered day and sells at full price; out of season it grows half as
 * fast and sells at 60%. In winter only cabbage grows at all.
 */
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', seasons: ['spring', 'summer'], growDays: 2, seedPrice: 2, sellPrice: 5, leaf: '#69b34c', fruit: '#8ed081', blurb: 'Quick and leafy' },
  { id: 'carrot', name: 'Carrot', seasons: ['spring', 'autumn'], growDays: 3, seedPrice: 3, sellPrice: 8, leaf: '#4e9a3d', fruit: '#e8821e', blurb: 'Sweet orange roots' },
  { id: 'strawberry', name: 'Strawberry', seasons: ['spring'], growDays: 3, seedPrice: 4, sellPrice: 11, leaf: '#3f8f37', fruit: '#e23b4e', blurb: 'Spring berries' },
  { id: 'tomato', name: 'Tomato', seasons: ['summer'], growDays: 4, seedPrice: 4, sellPrice: 12, leaf: '#3d8a33', fruit: '#e0483e', blurb: 'Summer favourite' },
  { id: 'sunflower', name: 'Sunflower', seasons: ['summer', 'autumn'], growDays: 3, seedPrice: 3, sellPrice: 9, leaf: '#4e9a3d', fruit: '#f2c230', blurb: 'Tall and sunny' },
  { id: 'pumpkin', name: 'Pumpkin', seasons: ['autumn'], growDays: 5, seedPrice: 5, sellPrice: 16, leaf: '#4c8a3a', fruit: '#e07b1f', blurb: 'Autumn prize' },
  { id: 'cabbage', name: 'Cabbage', seasons: ['autumn', 'winter'], growDays: 4, seedPrice: 3, sellPrice: 9, leaf: '#7fb069', fruit: '#b7d9a0', blurb: 'Hardy all winter' },
];

export const cropById = (id) => CROPS.find((c) => c.id === id) ?? null;

/** Tools on the left toolbar, in order, with their hotkeys. */
export const TOOLS = [
  { id: 'trowel', name: 'Trowel', key: '1', blurb: 'Till grass into soil' },
  { id: 'seed', name: 'Seeds', key: '2', blurb: 'Plant the chosen seed' },
  { id: 'water', name: 'Watering Can', key: '3', blurb: 'Water a plot' },
  { id: 'fertilizer', name: 'Fertilizer', key: '4', blurb: 'Double growth today' },
  { id: 'spray', name: 'Bug Spray', key: '5', blurb: 'Chase pests away' },
];

export const UPGRADES = [
  { id: 'sprinkler', name: 'Sprinkler', price: 60, blurb: 'Waters every bed each morning' },
  { id: 'scarecrow', name: 'Scarecrow', price: 45, blurb: 'Pests never visit again' },
];

/** The garden: 4 beds, 3 plots each, laid out in the middle of the field. */
export const BEDS = [
  { x: 116, y: 76 }, { x: 700, y: 76 },
  { x: 116, y: 306 }, { x: 700, y: 306 },
];
export const BED = { width: 560, height: 210, plots: 3, plot: 168, gap: 12 };
export const PLOT = { width: 168, height: 168 };

/** Rectangles the renderer and the input share, in logical pixels. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, width: 1280, height: 58 },
  toolbar: { x: 8, y: 70, width: 88, height: 430 },
  toolButton: { width: 88, height: 76, gap: 8 },
  bottomBar: { x: 0, y: 612, width: 1280, height: 108 },
  seedSlot: { width: 96, height: 88, gap: 6 },
  harvestSlot: { width: 64, height: 88, gap: 6 },
};

export const PALETTE = {
  panel: '#2e2118',
  panelSoft: '#4a3524',
  cream: '#fff6e0',
  ink: '#3a2a18',
  muted: '#8a7a68',
  gold: '#f2c230',
  soil: '#6b4a2f',
  soilWet: '#4e3421',
  soilDry: '#8a6a45',
  grass: '#69a84f',
  wood: '#8a5a33',
  woodDark: '#6b4423',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best year (most coins earned) is kept between visits (this browser only). */
export const BEST_KEY = 'verdant-hollow.best';
