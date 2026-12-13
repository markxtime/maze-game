// Rendering the depths: stone corridors lit by a flickering lantern, fog
// over the unmapped dark, a glowing exit gate, hooded sentinels, chalk
// marks, particles — and the title / pause / finish screens.

import { VIEW_W, VIEW_H, PLAY_W, TILE, PALETTE } from './config.js';
import { TILE_WALL, TILE_DOOR } from './maze.js';
import { tileHash } from './random.js';
import { formatTime, levelScore } from './world.js';

export function cameraFor(world) {
  const maxX = Math.max(0, world.maze.W * TILE - PLAY_W);
  const maxY = Math.max(0, world.maze.H * TILE - VIEW_H);
  const shakeX = world.shake ? (Math.random() - 0.5) * 14 * world.shake : 0;
  const shakeY = world.shake ? (Math.random() - 0.5) * 14 * world.shake : 0;
  return {
    x: Math.max(0, Math.min(maxX, world.player.x - PLAY_W / 2)) + shakeX,
    y: Math.max(0, Math.min(maxY, world.player.y - VIEW_H / 2)) + shakeY,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFloor(ctx, tx, ty, sx, sy) {
  ctx.fillStyle = (tx + ty) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB;
  ctx.fillRect(sx, sy, TILE, TILE);
  ctx.strokeStyle = 'rgba(27,67,86,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
  const h = tileHash(tx, ty, 7);
  if (h > 0.82) { // a crack
    ctx.strokeStyle = 'rgba(6,20,28,0.55)';
    ctx.beginPath();
    ctx.moveTo(sx + 8 + h * 20, sy + 6);
    ctx.lineTo(sx + 16 + h * 14, sy + TILE / 2);
    ctx.lineTo(sx + 10 + h * 22, sy + TILE - 7);
    ctx.stroke();
  } else if (h < 0.1) { // moss in the corner
    ctx.fillStyle = 'rgba(57,160,120,0.35)';
    ctx.beginPath();
    ctx.arc(sx + 9, sy + TILE - 9, 6, 0, Math.PI * 2);
    ctx.arc(sx + 16, sy + TILE - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWall(ctx, maze, tx, ty, sx, sy) {
  const belowOpen = ty + 1 < maze.H && maze.tiles[(ty + 1) * maze.W + tx] !== TILE_WALL;
  ctx.fillStyle = PALETTE.wallFace;
  ctx.fillRect(sx, sy, TILE, TILE);
  // Stone courses
  ctx.strokeStyle = 'rgba(11,34,48,0.65)';
  ctx.lineWidth = 1;
  const offset = (ty % 2) * (TILE / 2);
  for (let row = 1; row < 3; row++) {
    ctx.beginPath();
    ctx.moveTo(sx, sy + row * TILE / 3);
    ctx.lineTo(sx + TILE, sy + row * TILE / 3);
    ctx.stroke();
  }
  for (let col = 0; col < 3; col++) {
    const bx = sx + ((col * TILE / 2 + offset) % TILE);
    ctx.beginPath();
    ctx.moveTo(bx, sy);
    ctx.lineTo(bx, sy + TILE);
    ctx.stroke();
  }
  // Lit cap where the wall meets open floor below: reads as height.
  if (belowOpen) {
    ctx.fillStyle = PALETTE.wallTop;
    ctx.fillRect(sx, sy + TILE - 9, TILE, 9);
    ctx.fillStyle = 'rgba(255,184,77,0.16)';
    ctx.fillRect(sx, sy + TILE - 9, TILE, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(sx, sy + TILE, TILE, 5);
  }
  const h = tileHash(tx, ty, 13);
  if (h > 0.9) { // a wall sconce, long cold
    ctx.fillStyle = '#0b2230';
    ctx.fillRect(sx + TILE / 2 - 2, sy + 12, 4, 12);
    ctx.fillStyle = 'rgba(255,184,77,0.5)';
    ctx.beginPath();
    ctx.arc(sx + TILE / 2, sy + 10, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDoor(ctx, door, sx, sy, now) {
  const openT = door.open ? Math.min(1, (now - door.openedAt) * 2.2) : 0;
  ctx.fillStyle = '#5a4020';
  ctx.fillRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
  const slide = openT * (TILE - 8);
  ctx.fillStyle = '#7a5527';
  ctx.fillRect(sx + 4 + slide, sy + 4, TILE - 8 - slide, TILE - 8);
  ctx.strokeStyle = 'rgba(40,26,10,0.8)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const px = sx + 4 + slide + (TILE - 8 - slide) * i / 4;
    ctx.beginPath(); ctx.moveTo(px, sy + 4); ctx.lineTo(px, sy + TILE - 4); ctx.stroke();
  }
  ctx.strokeStyle = '#2c2c34';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(sx + 4, sy + 12); ctx.lineTo(sx + TILE - 4, sy + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 4, sy + TILE - 12); ctx.lineTo(sx + TILE - 4, sy + TILE - 12); ctx.stroke();
  if (!door.open) {
    // Brass lock plate with a keyhole that glints.
    ctx.fillStyle = '#c9a24b';
    roundRect(ctx, sx + TILE / 2 - 8, sy + TILE / 2 - 10, 16, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#3a2a0e';
    ctx.beginPath(); ctx.arc(sx + TILE / 2, sy + TILE / 2 - 3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(sx + TILE / 2 - 1.6, sy + TILE / 2 - 3, 3.2, 7);
  }
}

function drawExitGate(ctx, sx, sy, now) {
  const cx = sx + TILE / 2, cy = sy + TILE / 2;
  const pulse = 0.75 + Math.sin(now * 3.2) * 0.25;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, TILE * 1.5);
  glow.addColorStop(0, 'rgba(125,255,176,' + (0.55 * pulse) + ')');
  glow.addColorStop(1, 'rgba(125,255,176,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - TILE, sy - TILE, TILE * 3, TILE * 3);
  // Stone arch with a green-lit doorway.
  ctx.fillStyle = '#2e5d72';
  ctx.fillRect(sx + 3, sy + 2, 7, TILE - 2);
  ctx.fillRect(sx + TILE - 10, sy + 2, 7, TILE - 2);
  ctx.fillRect(sx + 3, sy + 2, TILE - 6, 8);
  const doorGrad = ctx.createLinearGradient(cx, sy, cx, sy + TILE);
  doorGrad.addColorStop(0, '#baffd2');
  doorGrad.addColorStop(1, '#2fae62');
  ctx.fillStyle = doorGrad;
  ctx.fillRect(sx + 10, sy + 10, TILE - 20, TILE - 10);
  ctx.fillStyle = 'rgba(7,40,24,0.85)';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', cx, sy - 4);
  // Rising motes
  ctx.fillStyle = 'rgba(186,255,210,0.8)';
  for (let i = 0; i < 5; i++) {
    const t = (now * 0.35 + i / 5) % 1;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(i * 7 + now) * 10, sy + TILE - t * TILE, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKey(ctx, sx, sy, now) {
  const cx = sx + TILE / 2, cy = sy + TILE / 2 + Math.sin(now * 2.6) * 3;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 26);
  glow.addColorStop(0, 'rgba(255,217,138,0.5)');
  glow.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 26, cy - 26, 52, 52);
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(cx - 7, cy, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 1, cy); ctx.lineTo(cx + 13, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 9, cy); ctx.lineTo(cx + 9, cy + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 13, cy); ctx.lineTo(cx + 13, cy + 7); ctx.stroke();
}

function drawGem(ctx, sx, sy, now) {
  const cx = sx + TILE / 2, cy = sy + TILE / 2 + Math.sin(now * 3 + sx) * 2.5;
  ctx.fillStyle = PALETTE.gem;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 7, cy - 2); ctx.lineTo(cx, cy + 11); ctx.lineTo(cx - 7, cy - 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 10); ctx.lineTo(cx + 7, cy - 2); ctx.lineTo(cx - 7, cy - 2);
  ctx.closePath(); ctx.fill();
}

function drawFlask(ctx, sx, sy, now) {
  const cx = sx + TILE / 2, cy = sy + TILE / 2;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 24);
  glow.addColorStop(0, 'rgba(255,184,77,0.45)');
  glow.addColorStop(1, 'rgba(255,184,77,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 24, cy - 24, 48, 48);
  ctx.fillStyle = '#8a5a1e';
  roundRect(ctx, cx - 6, cy - 4, 12, 15, 4); ctx.fill();
  ctx.fillStyle = '#ffb84d';
  roundRect(ctx, cx - 4.5, cy + 1, 9, 8.5, 3); ctx.fill();
  ctx.fillStyle = '#5a4020';
  ctx.fillRect(cx - 2.5, cy - 10, 5, 7);
}

function drawChalk(ctx, sx, sy) {
  ctx.strokeStyle = 'rgba(245,240,220,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const m = 13;
  ctx.beginPath();
  ctx.moveTo(sx + m, sy + m); ctx.lineTo(sx + TILE - m, sy + TILE - m);
  ctx.moveTo(sx + TILE - m, sy + m); ctx.lineTo(sx + m, sy + TILE - m);
  ctx.stroke();
}

function drawCartographer(ctx, world, cam, now) {
  const p = world.player;
  const x = p.x - cam.x, y = p.y - cam.y;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3 : Math.sin(now * 2) * 1;
  const blink = now < p.invulnerableUntil && Math.floor(now * 10) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y + 15, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak
  const sway = p.moving ? Math.sin(p.walkPhase) * 2.5 : 0;
  ctx.fillStyle = '#b8542e';
  ctx.beginPath();
  ctx.moveTo(x - 11, y + 14);
  ctx.quadraticCurveTo(x - 13 + sway, y - 6, x - 6, y - 13 - bob);
  ctx.lineTo(x + 6, y - 13 - bob);
  ctx.quadraticCurveTo(x + 13 + sway, y - 6, x + 11, y + 14);
  ctx.quadraticCurveTo(x, y + 18, x - 11, y + 14);
  ctx.fill();
  ctx.fillStyle = '#93401f';
  ctx.beginPath();
  ctx.moveTo(x - 11, y + 14);
  ctx.quadraticCurveTo(x, y + 18, x + 11, y + 14);
  ctx.lineTo(x + 9, y + 8);
  ctx.quadraticCurveTo(x, y + 12, x - 9, y + 8);
  ctx.fill();
  // Hood and face
  ctx.fillStyle = '#8a3c1e';
  ctx.beginPath(); ctx.arc(x, y - 13 - bob, 9.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(x + p.facing * 1.5, y - 11.5 - bob, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath(); ctx.arc(x + p.facing * 3.4 - 2, y - 12 - bob, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + p.facing * 3.4 + 2.4, y - 12 - bob, 1.1, 0, Math.PI * 2); ctx.fill();
  // Satchel strap
  ctx.strokeStyle = '#5a4020';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 7, y - 6 - bob); ctx.lineTo(x + 8, y + 9); ctx.stroke();
  // Lantern in the leading hand
  const lx = x + p.facing * 15, ly = y + 2 - bob + (p.moving ? Math.sin(p.walkPhase * 1.4) * 2 : 0);
  ctx.strokeStyle = '#3a2a0e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + p.facing * 7, y - 2 - bob); ctx.lineTo(lx, ly - 7); ctx.stroke();
  const flame = 0.85 + Math.sin(now * 11) * 0.15;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
  glow.addColorStop(0, 'rgba(255,205,110,' + (0.75 * flame) + ')');
  glow.addColorStop(1, 'rgba(255,184,77,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 34, ly - 34, 68, 68);
  ctx.fillStyle = '#2c2c34';
  roundRect(ctx, lx - 5, ly - 7, 10, 14, 2); ctx.fill();
  ctx.fillStyle = '#ffcf6e';
  roundRect(ctx, lx - 3, ly - 4, 6, 8, 2); ctx.fill();
  ctx.restore();
}

function drawSentinel(ctx, s, cam, now) {
  const x = s.x - cam.x, y = s.y - cam.y;
  const hover = Math.sin(s.phase) * 2.5;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y + 16, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (s.alert > 0.05) {
    ctx.strokeStyle = 'rgba(255,107,94,' + (0.25 + s.alert * 0.5) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 24 + Math.sin(now * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Tattered hooded robe
  ctx.fillStyle = '#39415a';
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 16 + hover * 0.3);
  ctx.lineTo(x - 8, y + 10 + hover * 0.3);
  ctx.lineTo(x - 4, y + 16);
  ctx.lineTo(x, y + 10);
  ctx.lineTo(x + 5, y + 16);
  ctx.lineTo(x + 9, y + 10 + hover * 0.3);
  ctx.lineTo(x + 13, y + 16 + hover * 0.3);
  ctx.quadraticCurveTo(x + 14, y - 8 + hover, x + 7, y - 16 + hover);
  ctx.lineTo(x - 7, y - 16 + hover);
  ctx.quadraticCurveTo(x - 14, y - 8 + hover, x - 13, y + 16 + hover * 0.3);
  ctx.fill();
  ctx.fillStyle = '#232a3d';
  ctx.beginPath(); ctx.arc(x, y - 15 + hover, 10, 0, Math.PI * 2); ctx.fill();
  // Ember eyes
  const eyeGlow = 0.6 + s.alert * 0.4;
  ctx.fillStyle = 'rgba(255,107,94,' + eyeGlow + ')';
  ctx.beginPath(); ctx.arc(x + s.facing * 2 - 3.4, y - 14 + hover, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s.facing * 2 + 3.4, y - 14 + hover, 1.9, 0, Math.PI * 2); ctx.fill();
  // Cold lantern
  const lx = x - s.facing * 15, ly = y + 4 + hover;
  const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26);
  glow.addColorStop(0, 'rgba(120,200,255,0.4)');
  glow.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 26, ly - 26, 52, 52);
  ctx.fillStyle = '#1c2733';
  roundRect(ctx, lx - 4.5, ly - 6, 9, 12, 2); ctx.fill();
  ctx.fillStyle = '#9fd8ff';
  roundRect(ctx, lx - 2.5, ly - 3.5, 5, 7, 2); ctx.fill();
}

export function drawWorld(ctx, world, now) {
  const { maze } = world;
  const cam = cameraFor(world);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PLAY_W, VIEW_H);
  ctx.clip();
  ctx.fillStyle = PALETTE.deep;
  ctx.fillRect(0, 0, PLAY_W, VIEW_H);

  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const x1 = Math.min(maze.W - 1, Math.ceil((cam.x + PLAY_W) / TILE));
  const y1 = Math.min(maze.H - 1, Math.ceil((cam.y + VIEW_H) / TILE));

  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) {
      const sx = tx * TILE - cam.x, sy = ty * TILE - cam.y;
      const t = maze.tiles[ty * maze.W + tx];
      if (t === TILE_WALL) drawWall(ctx, maze, tx, ty, sx, sy);
      else drawFloor(ctx, tx, ty, sx, sy);
    }

  for (const mark of world.chalk) {
    const [tx, ty] = mark.split(',').map(Number);
    drawChalk(ctx, tx * TILE - cam.x, ty * TILE - cam.y);
  }
  drawExitGate(ctx, maze.exit.tx * TILE - cam.x, maze.exit.ty * TILE - cam.y, now);
  for (const door of maze.doors)
    drawDoor(ctx, door, door.tx * TILE - cam.x, door.ty * TILE - cam.y, now);
  for (const key of maze.keys)
    if (!key.taken) drawKey(ctx, key.tx * TILE - cam.x, key.ty * TILE - cam.y, now);
  for (const gem of maze.gems)
    if (!gem.taken) drawGem(ctx, gem.tx * TILE - cam.x, gem.ty * TILE - cam.y, now);
  for (const flask of maze.flasks)
    if (!flask.taken) drawFlask(ctx, flask.tx * TILE - cam.x, flask.ty * TILE - cam.y, now);

  for (const s of world.sentinels) drawSentinel(ctx, s, cam, now);
  drawCartographer(ctx, world, cam, now);

  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lantern fog: bright near the flame, dim over mapped ground, dark beyond.
  const flicker = Math.sin(now * 9.3) * 0.12 + Math.sin(now * 23.7) * 0.06;
  const lightTiles = 2.6 + (world.oil / 100) * 4.2 + flicker;
  const ptx = world.player.x / TILE, pty = world.player.y / TILE;
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) {
      const d = Math.hypot(tx + 0.5 - ptx, ty + 0.5 - pty);
      if (d < lightTiles) continue;
      const explored = world.explored.has(tx + ',' + ty);
      const cap = explored ? 0.30 : 0.72;
      const alpha = Math.min(cap, (d - lightTiles) / 3.2 * cap + (explored ? 0.08 : 0.22));
      ctx.fillStyle = 'rgba(3,10,16,' + alpha.toFixed(3) + ')';
      ctx.fillRect(tx * TILE - cam.x, ty * TILE - cam.y, TILE + 1, TILE + 1);
    }
  // Warm pool of lantern light
  const px = world.player.x - cam.x, py = world.player.y - cam.y;
  const warm = ctx.createRadialGradient(px, py, 10, px, py, lightTiles * TILE);
  warm.addColorStop(0, 'rgba(255,190,90,0.20)');
  warm.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, PLAY_W, VIEW_H);

  // The exit beacon stays faintly findable through the dark.
  const ex = (maze.exit.tx + 0.5) * TILE - cam.x;
  const ey = (maze.exit.ty + 0.5) * TILE - cam.y;
  if (ex > -60 && ex < PLAY_W + 60 && ey > -60 && ey < VIEW_H + 60) {
    const beacon = ctx.createRadialGradient(ex, ey, 2, ex, ey, 70);
    beacon.addColorStop(0, 'rgba(125,255,176,0.20)');
    beacon.addColorStop(1, 'rgba(125,255,176,0)');
    ctx.fillStyle = beacon;
    ctx.fillRect(ex - 70, ey - 70, 140, 140);
  }

  // Compass needle above the cartographer, pointing at the way out.
  const ang = Math.atan2(
    (maze.exit.ty + 0.5) * TILE - world.player.y,
    (maze.exit.tx + 0.5) * TILE - world.player.x);
  ctx.save();
  ctx.translate(px, py - 40);
  ctx.rotate(ang);
  ctx.fillStyle = 'rgba(125,255,176,0.9)';
  ctx.beginPath();
  ctx.moveTo(11, 0); ctx.lineTo(-6, -5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.1);
    ctx.fillStyle = '#aee9ff';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x - cam.x, f.y - cam.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  return cam;
}

export function drawMessage(ctx, world, now) {
  if (!world.message || now > world.messageUntil) return;
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(world.message).width + 44;
  const x = (PLAY_W - w) / 2, y = VIEW_H - 58;
  ctx.fillStyle = 'rgba(7,19,26,0.85)';
  roundRect(ctx, x, y, w, 40, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,184,77,0.55)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 40, 10); ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.textAlign = 'center';
  ctx.fillText(world.message, PLAY_W / 2, y + 26);
}

function overlayPanel(ctx, w, h) {
  const x = (PLAY_W - w) / 2, y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(4,12,18,0.62)';
  ctx.fillRect(0, 0, PLAY_W, VIEW_H);
  ctx.fillStyle = 'rgba(10,30,40,0.94)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,184,77,0.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
  return { x, y };
}

export function drawTitle(ctx, world, now) {
  const { x, y } = overlayPanel(ctx, 640, 470);
  const cx = x + 320;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('LANTERN DEEP', cx, y + 84);
  ctx.fillStyle = '#cfe8ef';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText("The Cartographer's Maze", cx, y + 120);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#e8d9b0';
  const lines = [
    'Five generated depths wait below. Chart each maze as you walk —',
    'the map on the right fills only where your lantern has been.',
    'Find the brass key, open the locked door, reach the green EXIT gate.',
    'Hooded sentinels patrol the dark: caught, and you wake at the',
    'threshold with ten seconds added. Lamp oil is your sight —',
    'let it die and the maze closes in.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, y + 162 + i * 26));
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('WASD / arrows — walk      Shift — sprint      Click — chalk mark', cx, y + 348);
  ctx.fillText('P — pause      M — mute      R — restart depth', cx, y + 376);
  const pulse = 0.65 + Math.sin(now * 3.4) * 0.35;
  ctx.fillStyle = 'rgba(125,255,176,' + pulse + ')';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Press ENTER to descend', cx, y + 428);
}

export function drawPause(ctx) {
  const { x, y } = overlayPanel(ctx, 420, 210);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('PAUSED', x + 210, y + 82);
  ctx.fillStyle = '#cfe8ef';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('The lantern holds its breath.', x + 210, y + 120);
  ctx.fillText('Press P to walk on.', x + 210, y + 152);
}

export function drawLevelComplete(ctx, world, totalScore, isFinal, now) {
  const { x, y } = overlayPanel(ctx, 560, isFinal ? 500 : 440);
  const cx = x + 280;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.exit;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(isFinal ? 'THE MAP IS WHOLE' : 'DEPTH CHARTED', cx, y + 70);
  ctx.fillStyle = '#cfe8ef';
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillText(world.def.name, cx, y + 102);
  const rows = [
    ['Time', formatTime(world.time) + '  (par ' + formatTime(world.def.par) + ')'],
    ['Steps counted', String(world.steps)],
    ['Gems gathered', world.gemsTaken + ' / ' + world.maze.gems.length],
    ['Hearts kept', String(world.hearts)],
    ['Times caught', String(world.caughtCount)],
    ['Depth score', String(levelScore(world))],
    ['Total score', String(totalScore)],
  ];
  ctx.font = '19px Georgia, serif';
  rows.forEach(([label, value], i) => {
    const ry = y + 148 + i * 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fd8e8';
    ctx.fillText(label, x + 90, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(value, x + 470, ry);
  });
  const pulse = 0.65 + Math.sin(now * 3.4) * 0.35;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(125,255,176,' + pulse + ')';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(isFinal ? 'Press ENTER to chart a new descent' : 'Press ENTER to descend deeper', cx, y + (isFinal ? 452 : 398));
}
