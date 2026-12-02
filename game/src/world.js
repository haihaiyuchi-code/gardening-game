// Verdant Hollow — the garden itself: plots, crops, seasons, weather, the
// market and the year's goal. No drawing here, only rules. Every action
// returns { ok, message, sound } so the shell can toast it and play it.

import {
  BED, BEDS, CROPS, DAYS_PER_SEASON, GOAL_EARNED, SEASONS, START_COINS,
  UPGRADES, YEAR_DAYS, cropById,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_YEAR_OVER = 1;

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** True when the crop loves the season that `day` falls in. */
export function isInSeason(crop, day) {
  return crop.seasons.includes(seasonOf(day).id);
}

/** Growth steps a watered crop gains in one day: 1 in season, half out of
 * season, and nothing in winter except cabbage, which is built for it. */
export function growthRate(crop, day) {
  const season = seasonOf(day);
  if (season.id === 'winter' && crop.id !== 'cabbage') return 0;
  return isInSeason(crop, day) ? 1 : 0.5;
}

export function plotRect(bedIndex, plotIndex) {
  const bed = BEDS[bedIndex];
  return {
    x: bed.x + 16 + plotIndex * (BED.plot + BED.gap),
    y: bed.y + 21,
    width: BED.plot,
    height: BED.plot,
  };
}

export function plotAt(x, y) {
  for (let b = 0; b < BEDS.length; b += 1) {
    for (let p = 0; p < BED.plots; p += 1) {
      const r = plotRect(b, p);
      if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) {
        return { bed: b, plot: p, rect: r };
      }
    }
  }
  return null;
}

function freshPlot() {
  return {
    tilled: false, crop: null, growth: 0,
    watered: false, fertilized: false, pest: false, pestDays: 0, dryDays: 0,
  };
}

export function createWorld(random) {
  const state = {
    day: 1,
    weather: 'sunny',
    market: 1.0,
    coins: START_COINS,
    earned: 0,
    harvestedTotal: 0,
    seeds: { lettuce: 3, carrot: 2, tomato: 1, sunflower: 2 },
    harvest: {},
    upgrades: { sprinkler: false, scarecrow: false },
    selectedSeed: 'lettuce',
    plots: Array.from({ length: BEDS.length * BED.plots }, () => freshPlot()),
    yearOver: false,
    won: false,
    daySummary: null,
  };

  function plotAtIndex(index) {
    return state.plots[index];
  }

  function plotIndex(bed, plot) {
    return bed * BED.plots + plot;
  }

  /** 0 seed, 1 sprout, 2 growing, 3 mature (ready to pick). */
  function stageOf(plot) {
    if (!plot.crop) return -1;
    const crop = cropById(plot.crop);
    if (plot.growth >= crop.growDays) return 3;
    return Math.min(2, Math.floor((plot.growth / crop.growDays) * 3));
  }

  function rollWeather() {
    const r = random.next();
    return r < 0.55 ? 'sunny' : r < 0.8 ? 'cloudy' : 'rainy';
  }

  function rollMarket() {
    return Math.round((0.8 + random.next() * 0.4) * 100) / 100;
  }

  /** Price one harvested crop fetches today. */
  function sellPrice(crop) {
    const seasonal = isInSeason(crop, state.day) ? 1 : 0.6;
    return Math.max(1, Math.round(crop.sellPrice * state.market * seasonal));
  }

  function harvestValue() {
    let total = 0;
    for (const [id, count] of Object.entries(state.harvest)) {
      total += sellPrice(cropById(id)) * count;
    }
    return total;
  }

  const world = {
    state,
    stageOf,
    sellPrice,
    harvestValue,

    reset() {
      state.day = 1;
      state.weather = 'sunny';
      state.market = 1.0;
      state.coins = START_COINS;
      state.earned = 0;
      state.harvestedTotal = 0;
      state.seeds = { lettuce: 3, carrot: 2, tomato: 1, sunflower: 2 };
      state.harvest = {};
      state.upgrades = { sprinkler: false, scarecrow: false };
      state.selectedSeed = 'lettuce';
      state.plots = Array.from({ length: BEDS.length * BED.plots }, () => freshPlot());
      state.yearOver = false;
      state.won = false;
      state.daySummary = null;
    },

    till(bed, plot) {
      const p = plotAtIndex(plotIndex(bed, plot));
      if (p.tilled) return { ok: false, message: 'Already tilled soil', sound: 'error' };
      p.tilled = true;
      return { ok: true, message: 'Soil tilled — ready to plant', sound: 'till' };
    },

    plant(bed, plot) {
      const p = plotAtIndex(plotIndex(bed, plot));
      const crop = cropById(state.selectedSeed);
      if (!p.tilled) return { ok: false, message: 'Till the grass first (Trowel)', sound: 'error' };
      if (p.crop) return { ok: false, message: 'Something already grows here', sound: 'error' };
      if ((state.seeds[crop.id] ?? 0) <= 0) return { ok: false, message: `No ${crop.name} seeds — buy some in the Shop (B)`, sound: 'error' };
      state.seeds[crop.id] -= 1;
      p.crop = crop.id;
      p.growth = 0;
      p.watered = false;
      p.fertilized = false;
      p.pest = false;
      p.pestDays = 0;
      p.dryDays = 0;
      const note = isInSeason(crop, state.day)
        ? `${crop.name} planted — loves this season`
        : `${crop.name} planted — out of season, grows slowly`;
      return { ok: true, message: note, sound: 'plant' };
    },

    water(bed, plot) {
      const p = plotAtIndex(plotIndex(bed, plot));
      if (!p.tilled) return { ok: false, message: 'Nothing to water here', sound: 'error' };
      if (!p.crop) return { ok: false, message: 'Plant a seed first', sound: 'error' };
      if (p.watered) return { ok: false, message: 'Already watered today', sound: 'error' };
      p.watered = true;
      p.dryDays = 0;
      return { ok: true, message: `${cropById(p.crop).name} watered`, sound: 'water' };
    },

    fertilize(bed, plot) {
      const p = plotAtIndex(plotIndex(bed, plot));
      if (!p.crop) return { ok: false, message: 'Fertilizer needs a growing crop', sound: 'error' };
      if (p.fertilized) return { ok: false, message: 'Already fed today', sound: 'error' };
      if (stageOf(p) === 3) return { ok: false, message: 'Already ripe — pick it!', sound: 'error' };
      p.fertilized = true;
      return { ok: true, message: `${cropById(p.crop).name} fed — double growth tonight`, sound: 'fertilize' };
    },

    spray(bed, plot) {
      const p = plotAtIndex(plotIndex(bed, plot));
      if (!p.pest) return { ok: false, message: 'No pests here', sound: 'error' };
      p.pest = false;
      p.pestDays = 0;
      return { ok: true, message: 'Pest chased away!', sound: 'spray' };
    },

    harvest(bed, plot) {
      const p = plotAtIndex(plotIndex(bed, plot));
      if (!p.crop || stageOf(p) !== 3) return { ok: false, message: 'Not ripe yet', sound: 'error' };
      const crop = cropById(p.crop);
      state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + 1;
      state.harvestedTotal += 1;
      p.crop = null;
      p.growth = 0;
      p.watered = false;
      p.fertilized = false;
      p.pest = false;
      p.pestDays = 0;
      p.dryDays = 0;
      return { ok: true, message: `${crop.name} harvested! Sell it at the market`, sound: 'harvest' };
    },

    buySeed(cropId, count) {
      const crop = cropById(cropId);
      const cost = crop.seedPrice * count;
      if (state.coins < cost) return { ok: false, message: `Need ${cost} coins for ${count} ${crop.name} seeds`, sound: 'error' };
      state.coins -= cost;
      state.seeds[cropId] = (state.seeds[cropId] ?? 0) + count;
      return { ok: true, message: `Bought ${count} ${crop.name} seed${count > 1 ? 's' : ''}`, sound: 'coin' };
    },

    sellHarvest() {
      const total = harvestValue();
      if (total === 0) return { ok: false, message: 'Nothing to sell yet — harvest something ripe', sound: 'error' };
      const kinds = Object.keys(state.harvest).length;
      state.harvest = {};
      state.coins += total;
      state.earned += total;
      return { ok: true, message: `Sold ${kinds} kind${kinds > 1 ? 's' : ''} of harvest for ${total} coins`, sound: 'coin' };
    },

    buyUpgrade(id) {
      const up = UPGRADES.find((u) => u.id === id);
      if (!up) return { ok: false, message: 'No such upgrade', sound: 'error' };
      if (state.upgrades[id]) return { ok: false, message: `Already own the ${up.name}`, sound: 'error' };
      if (state.coins < up.price) return { ok: false, message: `The ${up.name} costs ${up.price} coins`, sound: 'error' };
      state.coins -= up.price;
      state.upgrades[id] = true;
      return { ok: true, message: `${up.name} installed!`, sound: 'coin' };
    },

    /** End the day: crops grow, pests bite, the weather turns, and the year
     * may end. Returns a summary for the day-end overlay. */
    endDay() {
      const summary = { grew: 0, ripened: 0, withered: [], pests: 0, rained: state.weather === 'rainy' };
      for (const p of state.plots) {
        if (!p.crop) continue;
        const crop = cropById(p.crop);
        if (p.pest) {
          p.pestDays += 1;
          if (p.pestDays >= 2) {
            summary.withered.push(`${crop.name} (eaten by pests)`);
            Object.assign(p, freshPlot(), { tilled: true });
          }
          continue;
        }
        const watered = p.watered || summary.rained;
        if (!watered) {
          p.dryDays += 1;
          if (p.dryDays >= 2) {
            summary.withered.push(`${crop.name} (dried out)`);
            Object.assign(p, freshPlot(), { tilled: true });
          }
          continue;
        }
        p.dryDays = 0;
        const before = stageOf(p);
        let gain = growthRate(crop, state.day);
        if (p.fertilized) gain += 1;
        if (gain > 0) {
          p.growth = Math.min(crop.growDays, p.growth + gain);
          summary.grew += 1;
          if (before < 3 && stageOf(p) === 3) summary.ripened += 1;
        }
        p.watered = false;
        p.fertilized = false;
      }
      // A new pest may move in overnight.
      if (!state.upgrades.scarecrow) {
        const growing = state.plots.map((p, i) => ({ p, i })).filter(({ p }) => p.crop && !p.pest && stageOf(p) < 3);
        if (growing.length > 0 && random.chance(0.3)) {
          const pick = random.pick(growing);
          pick.p.pest = true;
          pick.p.pestDays = 0;
          summary.pests = 1;
        }
      }
      state.day += 1;
      if (state.day > YEAR_DAYS) {
        state.yearOver = true;
        state.won = state.earned >= GOAL_EARNED;
        state.daySummary = summary;
        return { events: EVENT_YEAR_OVER, summary };
      }
      state.weather = rollWeather();
      state.market = rollMarket();
      if (state.weather === 'rainy' || state.upgrades.sprinkler) {
        for (const p of state.plots) if (p.crop) p.watered = true;
      }
      state.daySummary = summary;
      return { events: EVENT_NONE, summary };
    },
  };
  return world;
}
