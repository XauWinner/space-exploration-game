[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/XauWinner/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/XauWinner/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Nebula Frontier — Echoes of the Ancients

A complete, original space exploration game that plays offline in a desktop browser. Survey ship **Kestrel** answers a signal no one sent and is stranded in the unmapped **Veil Reach**: chart 3 star systems, recover the 3 Ancient Echoes, and decode the Beacon — or run dry among the stars.

## How it plays

- **Explore** — Fly the Kestrel with thrust and drift (WASD/arrows, SHIFT boost, or click the map for autopilot) across a 3400×2200 star map with 14 distinct worlds, stations and the Beacon.
- **Scan** — SPACE fires the scanner (costs energy): it reveals worlds, their yields and hazards, and writes every find into the discovery log.
- **Land** — Press L near a planet to drive the rover on its surface: collect minerals, rare xenocrystals and lifeforms, dodge lava vents and storms, and mind the oxygen.
- **Decide** — Fuel, energy, oxygen, hull and cargo are all real: every route is a decision, and running dry with empty pockets strands the ship.
- **Trade & upgrade** — Dock at Port Meridian or Rustworks to buy fuel, energy, oxygen and repairs, sell cargo, and buy engine, scanner, cargo, shield and oxygen upgrades with real costs and real effects.
- **Progress** — 7 chained missions end at the Beacon; the codex of charted worlds persists between runs; Thessal opens after 3 discoveries, the Veil after 6.

## Win / lose

- **Win:** recover all 3 Ancient Echoes (Duneheart, Hollowmoon, Stormspire, Echo Reef) and land on the Beacon.
- **Lose:** hull reaches 0, or fuel reaches 0 with too few credits for an emergency fuel drone.

## Run it

Open `game/index.html` in desktop Chrome. No build step, no network request, no account. `node main.ts` (with `MAKEFUN_OUTPUT_DIR`) hands the game in for the make.fun bounty.

## Structure

- `game/src/config.js` — tuning, palettes, market prices
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — synthesised WebAudio SFX and ambient music
- `game/src/input.js` — keyboard and mouse
- `game/src/planets.js` — the 14 sites: systems, palettes, yields, lore
- `game/src/resources.js` — resources and the station economy
- `game/src/ship.js` — ship and rover physics, autopilot, docking
- `game/src/scan.js` — the scanner
- `game/src/log.js` — discovery log and persistent codex
- `game/src/missions.js` — the 7-mission chain and win/lose
- `game/src/upgrades.js` — the upgrade shop
- `game/src/render.js` — all drawing: map, surfaces, HUD, panels, screens
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — state machine, fixed-step loop, input routing
