// Lantern Deep — game loop and state: title, five depths of generated maze,
// pause, depth-complete tally, and the whole map charted at the end.

import { TILE, PLAY_W, LEVELS } from './config.js';
import { buildLevel, levelScore, say } from './world.js';
import { movePlayer, caughtBySentinel, updateParticles, revealAround } from './player.js';
import { updateSentinels } from './sentinels.js';
import { drawWorld, drawMessage, drawTitle, drawPause, drawLevelComplete, cameraFor } from './render.js';
import { drawPanel } from './minimap.js';
import { createInput } from './input.js';
import { ensureAudio, toggleMute, isMuted, playEvent } from './audio.js';
import { stageShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: 'title',
  levelIndex: 0,
  seed: Math.floor(Math.random() * 1e9),
  world: null,
  totalScore: 0,
  now: 0,
  frozen: false,
};
game.world = buildLevel(0, game.seed);
revealAround(game.world, game.world.maze.start.tx, game.world.maze.start.ty);

const staged = shotFromUrl();
if (staged) {
  stageShot(game, staged.name, staged.seed);
  game.frozen = true;
}

function startRun() {
  game.seed = Math.floor(Math.random() * 1e9);
  game.levelIndex = 0;
  game.totalScore = 0;
  beginLevel(0);
  playEvent('start');
}

function beginLevel(index) {
  game.levelIndex = index;
  game.world = buildLevel(index, game.seed);
  revealAround(game.world, game.world.maze.start.tx, game.world.maze.start.ty);
  game.state = 'playing';
  say(game.world, game.world.def.name + ' — find the key, reach the green EXIT.', game.now, 3.4);
}

function confirm() {
  ensureAudio();
  if (game.state === 'title') startRun();
  else if (game.state === 'levelComplete') beginLevel(game.levelIndex + 1);
  else if (game.state === 'gameComplete') { game.state = 'title'; game.world = buildLevel(0, game.seed); }
}

const input = createInput(canvas, {
  onConfirm: confirm,
  onPause() {
    if (game.state === 'playing') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'playing';
  },
  onMute() { ensureAudio(); toggleMute(); },
  onRestart() {
    if (game.state === 'playing' || game.state === 'paused') beginLevel(game.levelIndex);
  },
  onAnyKey() { ensureAudio(); },
  onClick(x, y, erase) {
    if (game.state !== 'playing' || x >= PLAY_W) return;
    const cam = cameraFor(game.world);
    const tx = Math.floor((x + cam.x) / TILE);
    const ty = Math.floor((y + cam.y) / TILE);
    if (tx < 0 || ty < 0 || tx >= game.world.maze.W || ty >= game.world.maze.H) return;
    const key = tx + ',' + ty;
    if (erase || game.world.chalk.has(key)) game.world.chalk.delete(key);
    else game.world.chalk.add(key);
  },
});

function update(dt) {
  const world = game.world;
  if (game.state !== 'playing') return;
  world.time += dt;
  world.oil = Math.max(0, world.oil - dt * 1.55);
  const events = [];
  movePlayer(world, input, dt, game.now, events);
  if (updateSentinels(world, dt, game.now, events)) {
    const reset = caughtBySentinel(world, game.now, events);
    if (reset) {
      const keepScore = game.totalScore;
      beginLevel(game.levelIndex);
      game.totalScore = keepScore;
      say(game.world, 'The depth resets. Chart it again, wiser.', game.now, 3);
    }
  }
  updateParticles(world, dt);
  for (const e of events) playEvent(e);
  if (world.finished && game.state === 'playing') {
    game.totalScore += levelScore(world);
    game.state = game.levelIndex >= LEVELS.length - 1 ? 'gameComplete' : 'levelComplete';
  }
}

function draw() {
  drawWorld(ctx, game.world, game.now);
  drawPanel(ctx, game.world, game.totalScore, game.now, isMuted());
  if (game.state === 'playing' || game.state === 'paused')
    drawMessage(ctx, game.world, game.now);
  if (game.state === 'title') drawTitle(ctx, game.world, game.now);
  else if (game.state === 'paused') drawPause(ctx);
  else if (game.state === 'levelComplete')
    drawLevelComplete(ctx, game.world, game.totalScore, false, game.now);
  else if (game.state === 'gameComplete')
    drawLevelComplete(ctx, game.world, game.totalScore, true, game.now);
}

let last = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if (!game.frozen) {
    game.now += dt;
    update(dt);
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for local verification (headless checks drive the real game).
window.__lanternDeep = game;
