[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200?ref=g53j9hdm)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Dimas-kusnawa/space-exploration-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200/leaderboard?ref=g53j9hdm)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Dimas-kusnawa/space-exploration-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200?ref=g53j9hdm)

# Astral Surveyor — Expedition to the Veil Reach

A complete, original space exploration game that plays offline in a desktop browser from static files. Fly your survey ship across the Veil Reach, a star chart of seven named worlds, scan for six hidden wonders, and make every burn count: fuel and the mission clock turn each route into a decision.

## How to play

- **WASD / arrow keys** — thrust (the ship drifts; plan your burns)
- **SPACE** — fire the scanner (reveals hidden wonders in range, costs fuel)
- **Click** — set a waypoint marker on the chart
- **M** — mute · **R** — restart after the expedition ends
- **Dock** at a planet while slow and close to refuel and repair your hull

Win by charting all 6 wonders and returning to Beaconhome before the 8-minute mission clock runs out. Lose your hull to debris, run dry adrift, or let the clock hit zero, and the expedition ends.

## What is in the game

- Seven distinct worlds — Beaconhome station, lava Emberfall, ocean Tideglass, ringed gas giant Varkesh, ice Hollowspire, spore Cinderbloom, jungle Duskharbour — each with its own palette, bands and character
- Six hidden wonders (the Choir Relic, the Glass Garden, the Sleeper Ark, the Singing Well, the First Spire, the Bloom Heart) found only by scanning; each discovery is logged and points at the next lead
- Real flight feel: inertia, drift, gentle planetary gravity, exhaust particles, a scan pulse that answers, and a discovery banner that lands
- A live expedition log, fuel / hull / time / wonders HUD, and a minimap chart of the whole Reach
- Synthesized sound effects (WebAudio, no audio files) — thrust, scan ping, discovery chime, docking, impacts
- Asteroid fields that drift and damage the hull; docking repairs and refuels

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No network requests, no build step.

## Layout

- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the page
- `game/src/config.js` — constants, planets, wonders
- `game/src/random.js` — seeded random numbers
- `game/src/world.js` — expedition state, physics, scanning, docking, the log
- `game/src/render.js` — all canvas drawing: starfield, planets, ship, HUD, log, minimap
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — staged screenshot scenes (real play, autopilot-steered)
- `game/src/main.js` — game loop and wiring
- `screenshots/` — real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT © 2026 Dimas-kusnawa — see [LICENSE](LICENSE).

---

Built for the [best-space-exploration-game-20261204-1200 bounty on make.fun](https://make.fun/c/best-space-exploration-game-20261204-1200?ref=g53j9hdm).
