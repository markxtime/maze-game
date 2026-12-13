[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/markxtime/maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/markxtime/maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Lantern Deep — The Cartographer's Maze

A maze game about drawing the map as you walk it. Five procedurally
generated depths wait below; your lantern lights the corridors around you,
and the parchment chart on the right fills in only where the light has
been. Find each depth's brass key, open the locked door, and reach the
green EXIT gate — before the lamp oil runs dry and while hooded sentinels
patrol the dark. Built for the make.fun bounty
[Make the best maze game](https://make.fun/bounty/best-maze-game-20261212-1200).

No build step, no network requests, no libraries: serve `game/` with any
static server (or run `node serve.ts`) and open it in desktop Chrome.

## How to play

- **Walk** — WASD or arrow keys (smooth movement, wall sliding)
- **Sprint** — hold Shift (drains stamina)
- **Chalk mark** — click a corridor to mark it; right-click rubs chalk out
- **Pause** — P or Esc · **Mute** — M · **Restart depth** — R
- **Descend / next depth** — Enter

## The depths

Each depth is a fresh generated maze, larger and loopier than the last,
with more locked doors and more sentinels. A compass needle above the
cartographer points at the exit, and the exit is charted on the parchment
from the start — the challenge is the route:

- **Keys and doors** — every locked door sits on the way out; its brass key
  hides in a side branch you must detour to find.
- **Lamp oil** — your sight radius shrinks as the oil burns; flasks refill
  it. In darkness you move slower and the chart stops growing.
- **Sentinels** — hooded wardens patrol on shortest paths and home in when
  your light is near. Caught, you wake at the threshold with a heart gone
  and ten seconds added to the clock. Three catches reset the depth.
- **Gems** — optional, tucked into dead ends, worth 150 each.
- **The run is timed and counted** — time against par, steps tile by tile,
  gems, hearts and catches all feed the depth score.

## Screenshots

1. The EXIT gate glowing ahead, chart well filled, wardens closing in.
2. The title screen over Depth I.
3. A locked door, its key still hidden, a sentinel closing in.
4. Depth charted: the tally of time, steps, gems and score.

Screenshots are real renders of the game (staged deterministically with
`?shot=play|title|door|finish&seed=7`, see `game/src/shots.js`).

## Layout

- `game/index.html` — the page; `game/src/` holds one module per job:
  `config`, `random`, `maze` (generation), `world` (run state), `player`,
  `sentinels` (patrol AI), `render`, `minimap` (parchment chart + HUD),
  `input`, `audio` (synthesized sound, no files), `shots`, `main`.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`.
- `serve.ts` — local static server for playing in Chrome.

## License

MIT — see `LICENSE`.
