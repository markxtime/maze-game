// World state for one depth: the generated maze plus everything the run
// counts — time, steps, gems, keys, oil, hearts — and the explored map that
// fills in as the cartographer walks.

import { LEVELS, TILE, OIL_MAX, HEARTS_PER_LEVEL } from './config.js';
import { generateMaze } from './maze.js';
import { makeRng } from './random.js';

export function tileCenter(tx, ty) {
  return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
}

export function buildLevel(levelIndex, seed) {
  const def = LEVELS[levelIndex];
  const rng = makeRng(seed + levelIndex * 7919);
  const maze = generateMaze(rng, def);
  const startPx = tileCenter(maze.start.tx, maze.start.ty);
  return {
    index: levelIndex,
    def,
    maze,
    rng,
    player: {
      x: startPx.x, y: startPx.y, vx: 0, vy: 0,
      facing: 1, walkPhase: 0, moving: false,
      tileX: maze.start.tx, tileY: maze.start.ty,
      invulnerableUntil: 0,
    },
    sentinels: maze.sentinelSpawns.map((s, i) => {
      const p = tileCenter(s.tx, s.ty);
      return {
        x: p.x, y: p.y, tx: s.tx, ty: s.ty,
        path: [], pathIndex: 0, waitUntil: 0,
        phase: i * 1.7, alert: 0, facing: 1,
      };
    }),
    explored: new Set(),
    chalk: new Set(),
    particles: [],
    floaters: [],
    time: 0,
    steps: 0,
    gemsTaken: 0,
    keysHeld: new Set(),
    oil: OIL_MAX,
    stamina: 1,
    hearts: HEARTS_PER_LEVEL,
    caughtCount: 0,
    finished: false,
    finishTime: 0,
    message: '',
    messageUntil: 0,
    shake: 0,
  };
}

export function say(world, text, now, seconds = 2.6) {
  world.message = text;
  world.messageUntil = now + seconds;
}

// Score for a finished depth: gems, a par-time bonus, hearts kept, and a
// small toll for every time a sentinel sent you back to the threshold.
export function levelScore(world) {
  const gemScore = world.gemsTaken * 150;
  const timeBonus = Math.max(0, Math.round((world.def.par - world.time) * 8));
  const heartBonus = world.hearts * 200;
  const caughtToll = world.caughtCount * 120;
  return Math.max(50, gemScore + timeBonus + heartBonus - caughtToll + 300);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return m + ':' + String(s % 60).padStart(2, '0');
}
