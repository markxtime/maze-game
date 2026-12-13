// Sentinels: hooded wardens who patrol the corridors on shortest paths.
// They drift between far posts, quicken when your lantern is near, and a
// touch sends you back to the threshold — so a wrong turn can cost the run.

import { TILE, SENTINEL_SPEED, CATCH_RADIUS } from './config.js';
import { tileSolid } from './maze.js';
import { tileCenter } from './world.js';

// Shortest path over floor tiles (locked doors bar the way, as for you).
export function findTilePath(maze, fromTx, fromTy, toTx, toTy) {
  const key = (x, y) => x + ',' + y;
  const prev = new Map([[key(fromTx, fromTy), null]]);
  const queue = [[fromTx, fromTy]];
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === toTx && y === toTy) break;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = x + dx, ny = y + dy;
      if (prev.has(key(nx, ny)) || tileSolid(maze, nx, ny)) continue;
      prev.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(key(toTx, toTy))) return [];
  const path = [];
  let cur = [toTx, toTy];
  while (cur) { path.push(cur); cur = prev.get(key(cur[0], cur[1])); }
  return path.reverse();
}

function choosePost(world, sentinel) {
  const { maze, rng } = world;
  for (let tries = 0; tries < 24; tries++) {
    const tx = rng.int(1, maze.W - 2), ty = rng.int(1, maze.H - 2);
    if (tileSolid(maze, tx, ty)) continue;
    const dist = Math.abs(tx - sentinel.tx) + Math.abs(ty - sentinel.ty);
    if (dist < 8) continue;
    const path = findTilePath(maze, sentinel.tx, sentinel.ty, tx, ty);
    if (path.length > 6) return path;
  }
  return [];
}

export function updateSentinels(world, dt, now, events) {
  const player = world.player;
  for (const s of world.sentinels) {
    s.tx = Math.floor(s.x / TILE);
    s.ty = Math.floor(s.y / TILE);
    const distToPlayer = Math.hypot(player.x - s.x, player.y - s.y);
    // Alert wardens home in along the corridors when your light is close.
    s.alert = distToPlayer < TILE * 4.2 ? Math.min(1, s.alert + dt * 2) : Math.max(0, s.alert - dt);

    if (!s.path.length || s.pathIndex >= s.path.length) {
      if (now < s.waitUntil) continue;
      s.path = s.alert > 0.4
        ? findTilePath(world.maze, s.tx, s.ty, player.tileX, player.tileY)
        : choosePost(world, s);
      s.pathIndex = 1;
      if (!s.path.length) { s.waitUntil = now + 0.6; continue; }
    }
    if (s.alert > 0.4 && Math.random() < dt * 0.7) {
      const chase = findTilePath(world.maze, s.tx, s.ty, player.tileX, player.tileY);
      if (chase.length > 1) { s.path = chase; s.pathIndex = 1; }
    }

    const [tx, ty] = s.path[Math.min(s.pathIndex, s.path.length - 1)];
    const target = tileCenter(tx, ty);
    const dx = target.x - s.x, dy = target.y - s.y;
    const dist = Math.hypot(dx, dy);
    const speed = SENTINEL_SPEED * (1 + s.alert * 0.55);
    if (dist < 4) {
      s.pathIndex++;
      if (s.pathIndex >= s.path.length) s.waitUntil = now + 0.8;
    } else {
      s.x += (dx / dist) * speed * dt;
      s.y += (dy / dist) * speed * dt;
      if (dx !== 0) s.facing = Math.sign(dx);
      s.phase += dt * 6;
    }

    if (distToPlayer < CATCH_RADIUS && now > player.invulnerableUntil && !world.finished) {
      events.push('catch');
      return true;
    }
  }
  return false;
}
