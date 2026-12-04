# Ember Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/PrivatePope/best-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/PrivatePope/best-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete space exploration game for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Fly the survey ship **SS Vela** through the Ember Reach, a star system with seven worlds worth reaching.

## The game

- **Fly** with WASD / arrow keys (thrust and drift you can feel), or click any world on the star map to autopilot there. Fuel is a real decision: thrust burns it, and the tank only refills at Haven Station — for ore.
- **Scan** worlds with Space (or the SCAN button) to survey them: each survey adds DATA to the HUD and a timestamped entry to the discovery log.
- **Land** with E and drive the rover across a planet's surface. Glowing crystals are ore veins (Glaciem's are ice that refines straight into fuel); craters rattle your hull. The Silent Beacon hides a relic worth bringing home.
- **Haul ore** back to Haven Station: refuel, repair, and buy upgrades — Engine Mk II, a bigger tank, a longer-range scanner, shield plating.
- **Survive** asteroid strikes in the Shattered Belt and solar flares that punish anyone caught in the open.
- **Win** by finishing all four missions — First Light, Chart the Reach, the Ore Haul, and the Silent Beacon — and coming home. Title screen, pause, game over, autosave, and synthesized WebAudio sounds included.

## Play it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No build step, no network requests, every asset is drawn or synthesized in code.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real renders of the game's own code, taken in a browser.
