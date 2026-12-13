// The cartographer: smooth eight-way movement with wall sliding, sprint
// stamina, step counting, pickups, locked doors and the exit gate.

import {
  TILE, PLAYER_SPEED, SPRINT_MULT, PLAYER_RADIUS,
  OIL_FLASK, OIL_MAX, CAUGHT_TIME_PENALTY,
} from './config.js';
import { tileSolid } from './maze.js';
import { tileCenter, say } from './world.js';

function collides(maze, x, y) {
  const r = PLAYER_RADIUS;
  const corners = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
    [x, y - r], [x, y + r], [x - r, y], [x + r, y],
  ];
  return corners.some(([cx, cy]) =>
    tileSolid(maze, Math.floor(cx / TILE), Math.floor(cy / TILE)));
}

export function movePlayer(world, input, dt, now, events) {
  const p = world.player;
  let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(dx, dy);
  p.moving = len > 0;
  if (len > 0) { dx /= len; dy /= len; if (dx !== 0) p.facing = Math.sign(dx); }

  const wantsSprint = input.sprint && p.moving;
  const sprinting = wantsSprint && world.stamina > 0.02;
  world.stamina = Math.max(0, Math.min(1,
    world.stamina + (sprinting ? -0.34 : 0.22) * dt));
  const oilDrag = world.oil <= 0 ? 0.78 : 1;
  const speed = PLAYER_SPEED * (sprinting ? SPRINT_MULT : 1) * oilDrag;

  // Axis-separated moves give clean wall sliding around corners.
  const nx = p.x + dx * speed * dt;
  if (!collides(world.maze, nx, p.y)) p.x = nx;
  const ny = p.y + dy * speed * dt;
  if (!collides(world.maze, p.x, ny)) p.y = ny;
  p.vx = dx * speed; p.vy = dy * speed;
  if (p.moving) p.walkPhase += dt * (sprinting ? 13 : 9);

  // Steps are counted tile by tile; the map fills around every new tile.
  const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
  if (tx !== p.tileX || ty !== p.tileY) {
    p.tileX = tx; p.tileY = ty;
    world.steps++;
    events.push('step');
  }
  revealAround(world, tx, ty);
  collectPickups(world, now, events);
  tryDoors(world, now, events);
  checkExit(world, now, events);
}

// Lantern light maps the tiles it touches; explored tiles stay on the chart.
export function revealAround(world, tx, ty) {
  const radius = world.oil > 0 ? 3 : 1;
  for (let y = ty - radius; y <= ty + radius; y++)
    for (let x = tx - radius; x <= tx + radius; x++) {
      if (x < 0 || y < 0 || x >= world.maze.W || y >= world.maze.H) continue;
      if (Math.hypot(x - tx, y - ty) <= radius + 0.4)
        world.explored.add(x + ',' + y);
    }
}

function nearTile(world, tx, ty, dist = 30) {
  const c = tileCenter(tx, ty);
  return Math.hypot(world.player.x - c.x, world.player.y - c.y) < dist;
}

function collectPickups(world, now, events) {
  const { maze } = world;
  for (const key of maze.keys) {
    if (!key.taken && nearTile(world, key.tx, key.ty)) {
      key.taken = true;
      world.keysHeld.add(key.id);
      say(world, 'Brass key in hand — a locked door will open now.', now);
      events.push('key');
      burst(world, key.tx, key.ty, '#ffd98a', 14);
    }
  }
  for (const gem of maze.gems) {
    if (!gem.taken && nearTile(world, gem.tx, gem.ty, 26)) {
      gem.taken = true;
      world.gemsTaken++;
      events.push('gem');
      floater(world, gem.tx, gem.ty, '+150');
      burst(world, gem.tx, gem.ty, '#6ee7ff', 10);
    }
  }
  for (const flask of maze.flasks) {
    if (!flask.taken && nearTile(world, flask.tx, flask.ty)) {
      flask.taken = true;
      world.oil = Math.min(OIL_MAX, world.oil + OIL_FLASK);
      say(world, 'Lamp oil — the lantern flares brighter.', now, 1.8);
      events.push('oil');
      burst(world, flask.tx, flask.ty, '#ffb84d', 12);
    }
  }
}

function tryDoors(world, now, events) {
  for (const door of world.maze.doors) {
    if (door.open) continue;
    if (!nearTile(world, door.tx, door.ty, TILE * 1.15)) continue;
    if (world.keysHeld.has(door.id)) {
      door.open = true;
      door.openedAt = now;
      world.keysHeld.delete(door.id);
      say(world, 'The key turns. The way deeper is open.', now);
      events.push('door');
      burst(world, door.tx, door.ty, '#cdb47e', 18);
    } else if (now > (door.warnedAt || 0) + 2.5) {
      door.warnedAt = now;
      say(world, 'Locked. Its brass key hides in a side branch.', now);
      events.push('locked');
    }
  }
}

function checkExit(world, now, events) {
  const { exit } = world.maze;
  if (!world.finished && nearTile(world, exit.tx, exit.ty, 30)) {
    world.finished = true;
    world.finishTime = world.time;
    events.push('finish');
    burst(world, exit.tx, exit.ty, '#7dffb0', 42);
  }
}

// A sentinel's touch sends you back to the threshold: a heart, ten seconds
// on the clock, and the long walk again. Wrong turns cost.
export function caughtBySentinel(world, now, events) {
  world.hearts--;
  world.caughtCount++;
  world.time += CAUGHT_TIME_PENALTY;
  world.shake = 1;
  const start = tileCenter(world.maze.start.tx, world.maze.start.ty);
  world.player.x = start.x;
  world.player.y = start.y;
  world.player.tileX = world.maze.start.tx;
  world.player.tileY = world.maze.start.ty;
  world.player.invulnerableUntil = now + 2.5;
  say(world, world.hearts > 0
    ? 'Caught! Back to the threshold, +' + CAUGHT_TIME_PENALTY + 's on the clock.'
    : 'Caught a third time — the depth resets around you.', now, 3.2);
  events.push('caught');
  return world.hearts <= 0;
}

export function burst(world, tx, ty, color, count) {
  const c = tileCenter(tx, ty);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * 110;
    world.particles.push({
      x: c.x, y: c.y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: 0.7 + Math.random() * 0.5, age: 0, color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function floater(world, tx, ty, text) {
  const c = tileCenter(tx, ty);
  world.floaters.push({ x: c.x, y: c.y - 14, text, age: 0 });
}

export function updateParticles(world, dt) {
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  world.particles = world.particles.filter(p => p.age < p.life);
  for (const f of world.floaters) { f.age += dt; f.y -= 34 * dt; }
  world.floaters = world.floaters.filter(f => f.age < 1.1);
  world.shake = Math.max(0, world.shake - dt * 2.2);
}
