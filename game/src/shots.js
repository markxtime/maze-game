// Screenshot staging: ?shot=play|title|door|finish&seed=N poses a real,
// deterministic moment of the game (same code paths, frozen clock) so the
// entry's screenshots are honest renders of play, not mock-ups.

import { TILE } from './config.js';
import { buildLevel, tileCenter, say } from './world.js';
import { revealAround } from './player.js';

function placeOnSolution(world, fraction) {
  const cells = world.maze.solutionCells;
  const idx = Math.max(1, Math.min(cells.length - 2, Math.floor(cells.length * fraction)));
  // Walk the route so far: the chart fills exactly as real play would fill it.
  for (let i = 0; i <= idx; i++) {
    const tx = cells[i].x * 2 + 1, ty = cells[i].y * 2 + 1;
    revealAround(world, tx, ty);
    if (i < cells.length - 1) {
      const nx = cells[i + 1].x * 2 + 1, ny = cells[i + 1].y * 2 + 1;
      revealAround(world, (tx + nx) / 2, (ty + ny) / 2);
    }
  }
  const cell = cells[idx];
  const p = tileCenter(cell.x * 2 + 1, cell.y * 2 + 1);
  world.player.x = p.x;
  world.player.y = p.y;
  world.player.tileX = cell.x * 2 + 1;
  world.player.tileY = cell.y * 2 + 1;
  world.player.moving = true;
  world.player.walkPhase = 2.2;
  world.steps = idx * 2 + 14;
  return idx;
}

function poseSentinelNear(world, tilesAway) {
  const s = world.sentinels[0];
  if (!s) return;
  const cells = world.maze.solutionCells;
  const pIdx = cells.findIndex(c =>
    c.x * 2 + 1 === world.player.tileX && c.y * 2 + 1 === world.player.tileY);
  const target = cells[Math.min(cells.length - 1, Math.max(0, pIdx + tilesAway))];
  const p = tileCenter(target.x * 2 + 1, target.y * 2 + 1);
  s.x = p.x; s.y = p.y;
  s.tx = target.x * 2 + 1; s.ty = target.y * 2 + 1;
  s.alert = 0.85;
  s.facing = -1;
  revealAround(world, s.tx, s.ty);
}

export function stageShot(game, name, seed) {
  game.seed = seed;
  if (name === 'title') {
    game.levelIndex = 0;
    game.world = buildLevel(0, seed);
    placeOnSolution(game.world, 0.3);
    game.world.time = 0;
    game.world.steps = 0;
    game.state = 'title';
    game.now = 12.4;
    return;
  }
  if (name === 'door') {
    game.levelIndex = 2;
    game.world = buildLevel(2, seed);
    const world = game.world;
    // Stand before the first locked door, key still hidden, sentinel closing in.
    const door = world.maze.doors[0];
    const cells = world.maze.solutionCells;
    const doorIdx = cells.findIndex(c => c === door.to);
    placeOnSolution(world, Math.max(0.1, (doorIdx - 2) / cells.length));
    revealAround(world, door.tx, door.ty);
    poseSentinelNear(world, -4);
    world.time = 96;
    world.oil = 58;
    world.gemsTaken = 3;
    world.maze.gems.slice(0, 3).forEach(g => { g.taken = true; });
    say(world, 'Locked. Its brass key hides in a side branch.', 0, 999);
    game.totalScore = 1840;
    game.state = 'playing';
    game.now = 96;
    return;
  }
  if (name === 'finish') {
    game.levelIndex = 2;
    game.world = buildLevel(2, seed);
    const world = game.world;
    placeOnSolution(world, 0.97);
    world.time = 121;
    world.gemsTaken = 7;
    world.maze.gems.slice(0, 7).forEach(g => { g.taken = true; });
    world.hearts = 2;
    world.caughtCount = 1;
    world.oil = 41;
    world.finished = true;
    game.totalScore = 3260;
    game.state = 'levelComplete';
    game.now = 121;
    return;
  }
  // Default 'play' (the cover): door unlocked behind you, the green EXIT
  // gate glowing ahead, chart well filled, a warden closing in.
  game.levelIndex = 1;
  game.world = buildLevel(1, seed);
  const world = game.world;
  placeOnSolution(world, 0.86);
  poseSentinelNear(world, -5);
  world.time = 83;
  world.oil = 72;
  world.gemsTaken = 4;
  world.maze.gems.slice(0, 4).forEach(g => { g.taken = true; });
  for (const door of world.maze.doors) { door.open = true; door.openedAt = -10; }
  if (world.maze.keys[0]) {
    world.maze.keys[0].taken = true;
    revealAround(world, world.maze.keys[0].tx, world.maze.keys[0].ty);
  }
  revealAround(world, world.maze.exit.tx, world.maze.exit.ty);
  // A few chalk marks where the cartographer already searched.
  const cells = world.maze.solutionCells;
  for (const frac of [0.18, 0.34]) {
    const c = cells[Math.floor(cells.length * frac)];
    world.chalk.add((c.x * 2 + 1) + ',' + (c.y * 2 + 1));
  }
  say(world, 'The way out glows ahead — do not let the warden touch you.', 0, 999);
  game.totalScore = 920;
  game.state = 'playing';
  game.now = 83;
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  return { name: shot, seed: Number(params.get('seed') || 7) };
}

export { TILE };
