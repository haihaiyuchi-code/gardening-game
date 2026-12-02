[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/haihaiyuchi-code/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/haihaiyuchi-code/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Verdant Hollow — a four-season garden game

An original 2D gardening game, made for the make.fun best gardening game bounty. You inherit a patch of grass and one year — four seasons, twenty days — to turn it into a garden that pays. Till the soil, plant what the season loves, water every day, chase off pests, and sell the harvest at the market before winter closes in.

## How to play

Serve the game locally and open it in a desktop browser:

```
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no downloads: every file the game loads lives under `game/`, and all sound is synthesised with WebAudio.

## The loop

- **Till & plant** — use the Trowel (1) to turn grass into soil, then plant Seeds (2) from the seed bar at the bottom. Each crop loves its own seasons: lettuce and strawberries in spring, tomatoes and sunflowers in summer, pumpkins in autumn, and only hardy cabbage grows through winter.
- **Water** — pick up the Watering Can (3) and water every planted bed, every day. A crop that goes two days without water dries out and dies. Rain waters everything for free.
- **Feed & protect** — Fertilizer (4) doubles a crop's growth for the day. Pests move in overnight and eat a crop in two days unless you chase them off with Bug Spray (5). A scarecrow keeps them away for good.
- **Harvest & sell** — click a ripe crop (READY!) to pick it, then sell the harvest at the market. Prices move daily, and crops sell for full price in their own season, less out of it — so what you plant now is a real choice against what the season rewards.
- **End the day** — press Space (or the End Day button) to grow the garden overnight and see the day's summary: what grew, what ripened, what withered, and tomorrow's weather.
- **Upgrades** — the Shop (B) sells seeds in bulk, a Sprinkler that waters every bed each morning, and a Scarecrow that ends pest visits.

## The goal

Earn **250 coins in 20 days** (four seasons of five days). Your best year is remembered between visits.

## Controls

| Input | Action |
| --- | --- |
| Click a plot | Use the selected tool (a ripe crop is always picked) |
| 1–5 | Trowel / Seeds / Watering Can / Fertilizer / Bug Spray |
| Click a seed in the bottom bar | Pick that seed up |
| Q / E | Cycle through seeds |
| Space | End the day |
| S | Sell the whole harvest |
| B | Open / close the shop |
| P | Pause |
| M | Mute / unmute |
| Esc | Close the shop / pause |

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code, staged by `game/src/shots.js` (`?shot=cover|spring|harvest|winter&seed=11`): a busy summer garden with the watering can in hand, spring planting, the autumn harvest, and cabbage holding out through winter — each showing beds with crops at several stages, the seed and harvest bars, and the season calendar.
