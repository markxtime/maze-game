// The cartographer's panel: a parchment chart that fills in tile by tile as
// the lantern explores, with the run's time, steps, gems, keys, oil and
// hearts counted beside it.

import { VIEW_W, VIEW_H, PLAY_W, PANEL_W, PALETTE, OIL_MAX } from './config.js';
import { TILE_WALL, TILE_DOOR } from './maze.js';
import { formatTime } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawParchment(ctx, x, y, w, h) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#efdfae');
  grad.addColorStop(0.55, PALETTE.parchment);
  grad.addColorStop(1, '#dcc48c');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.parchmentDark;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,90,40,0.45)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 6, y + 6, w - 12, h - 12, 6); ctx.stroke();
}

export function drawPanel(ctx, world, totalScore, now, muted) {
  const px = PLAY_W;
  ctx.fillStyle = '#0d2735';
  ctx.fillRect(px, 0, PANEL_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,184,77,0.35)';
  ctx.fillRect(px, 0, 2, VIEW_H);

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.amber;
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('LANTERN DEEP', px + 24, 42);
  ctx.fillStyle = '#9fd8e8';
  ctx.font = 'italic 15.5px Georgia, serif';
  ctx.fillText(world.def.name, px + 24, 66);

  drawChart(ctx, world, now);
  drawCounters(ctx, world, totalScore, now, muted);
}

function drawChart(ctx, world, now) {
  const { maze } = world;
  const boxX = PLAY_W + 20, boxY = 82, boxW = PANEL_W - 40, boxH = 302;
  drawParchment(ctx, boxX, boxY, boxW, boxH);
  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  const exploredPct = Math.round(world.explored.size / (maze.W * maze.H) * 100);
  ctx.fillText('CHART OF THE DEPTH — ' + exploredPct + '% MAPPED', boxX + boxW / 2, boxY + 24);

  const scale = Math.min((boxW - 28) / maze.W, (boxH - 52) / maze.H);
  const ox = boxX + (boxW - maze.W * scale) / 2;
  const oy = boxY + 36 + (boxH - 52 - maze.H * scale) / 2;
  // Unexplored parchment stays blank: the chart fills as you go.
  for (const key of world.explored) {
    const [tx, ty] = key.split(',').map(Number);
    const t = maze.tiles[ty * maze.W + tx];
    ctx.fillStyle = t === TILE_WALL ? '#6b5326' : 'rgba(255,252,240,0.85)';
    ctx.fillRect(ox + tx * scale, oy + ty * scale, scale + 0.6, scale + 0.6);
  }
  for (const mark of world.chalk) {
    const [tx, ty] = mark.split(',').map(Number);
    ctx.strokeStyle = '#a33b2e';
    ctx.lineWidth = 1.6;
    const cx = ox + (tx + 0.5) * scale, cy = oy + (ty + 0.5) * scale, r = scale * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
    ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
    ctx.stroke();
  }
  const dot = (tx, ty, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (tx + 0.5) * scale, oy + (ty + 0.5) * scale, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const door of maze.doors)
    if (world.explored.has(door.tx + ',' + door.ty))
      dot(door.tx, door.ty, door.open ? '#8a9a5b' : '#a33b2e', Math.max(2.4, scale * 0.42));
  for (const key of maze.keys)
    if (!key.taken && world.explored.has(key.tx + ',' + key.ty))
      dot(key.tx, key.ty, '#d99a1f', Math.max(2.4, scale * 0.4));
  // The exit is charted from the start — worth finding, marked in green.
  const pulse = 0.7 + Math.sin(now * 3.2) * 0.3;
  dot(maze.exit.tx, maze.exit.ty, 'rgba(31,158,80,' + pulse + ')', Math.max(3.4, scale * 0.55));
  ctx.strokeStyle = '#1f7a45';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ox + (maze.exit.tx + 0.5) * scale, oy + (maze.exit.ty + 0.5) * scale,
    Math.max(5, scale * 0.8), 0, Math.PI * 2);
  ctx.stroke();
  dot(maze.start.tx, maze.start.ty, '#7a5a28', Math.max(2.2, scale * 0.36));
  // You, amber and blinking gently.
  const p = world.player;
  dot(p.tileX, p.tileY, '#e07b1f', Math.max(3, scale * 0.5));
  ctx.strokeStyle = 'rgba(224,123,31,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ox + (p.tileX + 0.5) * scale, oy + (p.tileY + 0.5) * scale,
    Math.max(5.5, scale * 0.95) + Math.sin(now * 4) * 1.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.parchmentInk;
  ctx.font = '12.5px Georgia, serif';
  ctx.fillText('amber: you · green: EXIT · red: door · gold: key',
    boxX + boxW / 2, boxY + boxH - 10);
}

function statRow(ctx, x, y, label, value, valueColor = '#ffe9c4') {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = valueColor;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(value, x + PANEL_W - 48, y);
}

function drawCounters(ctx, world, totalScore, now, muted) {
  const x = PLAY_W + 24;
  let y = 424;
  const overPar = world.time > world.def.par;
  statRow(ctx, x, y, 'Time', formatTime(world.time) + ' / par ' + formatTime(world.def.par),
    overPar ? '#ffb59d' : '#ffe9c4'); y += 28;
  statRow(ctx, x, y, 'Steps counted', String(world.steps)); y += 28;
  statRow(ctx, x, y, 'Gems', world.gemsTaken + ' / ' + world.maze.gems.length, '#aee9ff'); y += 28;
  const keysText = world.keysHeld.size
    ? 'brass key in hand'
    : (world.maze.doors.every(d => d.open) ? 'all doors open' : 'none');
  statRow(ctx, x, y, 'Keys', keysText, '#ffd98a'); y += 28;
  statRow(ctx, x, y, 'Score', String(totalScore)); y += 34;

  // Hearts
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Hearts', x, y + 6);
  for (let i = 0; i < 3; i++) {
    const hx = x + 92 + i * 30, hy = y;
    ctx.fillStyle = i < world.hearts ? '#ff6b5e' : 'rgba(255,107,94,0.22)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 10);
    ctx.bezierCurveTo(hx - 11, hy - 2, hx - 5, hy - 12, hx, hy - 4);
    ctx.bezierCurveTo(hx + 5, hy - 12, hx + 11, hy - 2, hx, hy + 10);
    ctx.fill();
  }
  y += 34;

  // Lamp oil and stamina bars
  bar(ctx, x, y, 'Lamp oil', world.oil / OIL_MAX,
    world.oil < 22 ? '#ff6b5e' : '#ffb84d');
  y += 28;
  bar(ctx, x, y, 'Stamina', world.stamina, '#39d0c4');
  y += 42;

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(159,216,232,0.75)';
  ctx.font = '13.5px Georgia, serif';
  ctx.fillText('WASD walk · Shift sprint · Click chalk', x, y); y += 20;
  ctx.fillText('P pause · M ' + (muted ? 'unmute' : 'mute') + ' · R restart depth', x, y);
}

function bar(ctx, x, y, label, frac, color) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fd8e8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText(label, x, y + 5);
  const bx = x + 92, bw = PANEL_W - 92 - 48;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  roundRect(ctx, bx, y - 7, bw, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    roundRect(ctx, bx, y - 7, Math.max(12, bw * Math.min(1, frac)), 13, 6);
    ctx.fill();
  }
}
