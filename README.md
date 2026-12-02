[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/runbro46/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/runbro46/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# ORBITGUARD

An original arcade game for make.fun's [best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000): defend the core. One turret orbits the reactor at the centre of the screen; enemies drift in from every edge, and you swing the turret around to shoot them before they reach it.

## How to play

- **Mouse** aims the turret (it rides the orbit ring to face your cursor); **click or hold Space** to fire. **Arrow keys** rotate the turret instead.
- **Drifters** (100 pts) wander in slowly, **Darters** (150 pts) are fast from wave 2, **Bulwarks** (300 pts, 3 hits) are armoured from wave 3.
- Kills in a row build a **combo up to x5**; a kill close to the core pays **+50%** (close call).
- An enemy that reaches the core costs **1 integrity** — lose all 3 and the core falls. Clearing a wave pays a bonus; every third wave restores 1 integrity.
- **P** pauses, **R** restarts after game over.

## Layout

- `game/` — the playable game as static files: `index.html`, `style.css`, `src/` (one clear job per file: `rng`, `audio`, `input`, `enemies`, `game`, `render`, `main`). No build step, no network requests, no library.
- `screenshots/` — 3 real renders of the game's own code (title, mid-game, game over).
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `LICENSE` — MIT.

## Run it

Serve `game/` with any static server (e.g. `python3 -m http.server` inside `game/`) and open `game/index.html`. Screenshot scenes are deterministic: `game/index.html?shot=start`, `?shot=play`, `?shot=end` (each renders one fixed frame from a seed).
