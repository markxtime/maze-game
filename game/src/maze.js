// Maze generation: a recursive-backtracker labyrinth, braided with loops so a
// wrong turn can be escaped at a cost, then dressed with an exit gate, locked
// doors whose keys hide in side branches, gems, oil flasks and sentinel posts.

export const TILE_FLOOR = 0;
export const TILE_WALL = 1;
export const TILE_DOOR = 2;

const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

function carveCells(rng, cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      cells.push({ x, y, n: true, e: true, s: true, w: true, seen: false });
  const at = (x, y) => cells[y * cols + x];
  const stack = [at(0, 0)];
  at(0, 0).seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS.filter(d => {
      const nx = cur.x + d.dx, ny = cur.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !at(nx, ny).seen;
    });
    if (!options.length) { stack.pop(); continue; }
    const d = rng.pick(options);
    const next = at(cur.x + d.dx, cur.y + d.dy);
    cur[d.wall] = false;
    next[d.opposite] = false;
    next.seen = true;
    stack.push(next);
  }
  return cells;
}

// Knock through a share of remaining walls: loops mean sentinels can be
// dodged and a dead end is a detour, not a trap with one way back.
function braidMaze(rng, cells, cols, rows, braid) {
  const at = (x, y) => cells[y * cols + x];
  for (const cell of cells) {
    for (const d of DIRS) {
      const nx = cell.x + d.dx, ny = cell.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (cell[d.wall] && rng.next() < braid) {
        cell[d.wall] = false;
        at(nx, ny)[d.opposite] = false;
      }
    }
  }
}

function cellNeighbours(cells, cols, rows, cell) {
  const out = [];
  for (const d of DIRS) {
    if (cell[d.wall]) continue;
    const nx = cell.x + d.dx, ny = cell.y + d.dy;
    if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) out.push(cells[ny * cols + nx]);
  }
  return out;
}

// Breadth-first distances over cells; `blocked` holds "x,y>x,y" passage keys
// (locked doors) that the search may not cross.
export function bfsCells(cells, cols, rows, from, blocked = new Set()) {
  const dist = new Map();
  const prev = new Map();
  const key = c => c.x + ',' + c.y;
  dist.set(key(from), 0);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    for (const next of cellNeighbours(cells, cols, rows, cur)) {
      if (blocked.has(key(cur) + '>' + key(next))) continue;
      if (dist.has(key(next))) continue;
      dist.set(key(next), dist.get(key(cur)) + 1);
      prev.set(key(next), cur);
      queue.push(next);
    }
  }
  return { dist, prev, key };
}

function pathTo(bfs, target) {
  const path = [];
  let cur = target;
  while (cur) {
    path.push(cur);
    cur = bfs.prev.get(bfs.key(cur));
  }
  return path.reverse();
}

export function generateMaze(rng, def) {
  const { cols, rows } = def;
  const cells = carveCells(rng, cols, rows);
  braidMaze(rng, cells, cols, rows, def.braid);
  const at = (x, y) => cells[y * cols + x];
  const start = at(0, rows - 1);

  // The way out is the cell the maze makes you walk farthest to reach.
  const open = bfsCells(cells, cols, rows, start);
  let exit = start, exitDist = -1;
  for (const cell of cells) {
    const d = open.dist.get(open.key(cell)) ?? -1;
    if (d > exitDist) { exitDist = d; exit = cell; }
  }
  const solution = pathTo(open, exit);

  // Locked doors sit on the solution route; each key waits in a branch you
  // can reach before that door, so the route bends but never deadlocks.
  const doors = [];
  const keys = [];
  const blocked = new Set();
  const usedCells = new Set([open.key(start), open.key(exit)]);
  for (let i = 0; i < def.doors; i++) {
    const atFrac = Math.floor(solution.length * (i + 1) / (def.doors + 1));
    let idx = Math.max(2, Math.min(solution.length - 2, atFrac));
    while (idx < solution.length - 1 && doors.some(d => d.from === solution[idx])) idx++;
    const from = solution[idx - 1], to = solution[idx];
    const passage = open.key(from) + '>' + open.key(to);
    const back = open.key(to) + '>' + open.key(from);
    // Key first, with this door (and later ones) still shut.
    const reach = bfsCells(cells, cols, rows, start, new Set([...blocked, passage, back]));
    const branchCells = cells.filter(c =>
      reach.dist.has(reach.key(c)) && !usedCells.has(reach.key(c)) &&
      cellNeighbours(cells, cols, rows, c).length <= 2 &&
      (reach.dist.get(reach.key(c)) ?? 0) >= 3);
    const keyCell = branchCells.length
      ? branchCells.reduce((best, c) =>
          (reach.dist.get(reach.key(c)) > reach.dist.get(reach.key(best)) ? c : best), branchCells[0])
      : from;
    keys.push({ id: i, cell: keyCell, taken: false });
    usedCells.add(open.key(keyCell));
    doors.push({ id: i, from, to, open: false, openedAt: 0 });
    blocked.add(passage); blocked.add(back);
  }

  const farCells = rng.shuffle(cells.filter(c =>
    !usedCells.has(open.key(c)) && (open.dist.get(open.key(c)) ?? 0) >= 4));
  const takeCells = (count, minDist) => {
    const picked = [];
    for (const c of farCells) {
      if (picked.length >= count) break;
      if (usedCells.has(open.key(c))) continue;
      if (picked.some(p => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) < minDist)) continue;
      picked.push(c);
      usedCells.add(open.key(c));
    }
    return picked;
  };
  const gems = takeCells(def.gems, 3).map(cell => ({ cell, taken: false }));
  const flasks = takeCells(def.flasks, 5).map(cell => ({ cell, taken: false }));
  const sentinelSpawns = takeCells(def.sentinels, 7);

  // Expand cells to a tile grid: odd coordinates are cell floors, the tiles
  // between them are passages or walls, doors block their passage tile.
  const W = cols * 2 + 1, H = rows * 2 + 1;
  const tiles = new Uint8Array(W * H).fill(TILE_WALL);
  const set = (x, y, v) => { tiles[y * W + x] = v; };
  for (const cell of cells) {
    set(cell.x * 2 + 1, cell.y * 2 + 1, TILE_FLOOR);
    if (!cell.e) set(cell.x * 2 + 2, cell.y * 2 + 1, TILE_FLOOR);
    if (!cell.s) set(cell.x * 2 + 1, cell.y * 2 + 2, TILE_FLOOR);
  }
  for (const door of doors) {
    door.tx = door.from.x + door.to.x + 1;
    door.ty = door.from.y + door.to.y + 1;
    set(door.tx, door.ty, TILE_DOOR);
  }
  const tileOf = cell => ({ tx: cell.x * 2 + 1, ty: cell.y * 2 + 1 });
  for (const k of keys) Object.assign(k, tileOf(k.cell));
  for (const g of gems) Object.assign(g, tileOf(g.cell));
  for (const f of flasks) Object.assign(f, tileOf(f.cell));

  return {
    cols, rows, cells, W, H, tiles,
    start: tileOf(start), exit: tileOf(exit), exitCell: exit,
    doors, keys, gems, flasks,
    sentinelSpawns: sentinelSpawns.map(tileOf),
    solutionCells: solution,
    solutionLength: exitDist,
  };
}

// Is a tile solid right now? Locked doors are; opened ones are floor.
export function tileSolid(maze, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= maze.W || ty >= maze.H) return true;
  const t = maze.tiles[ty * maze.W + tx];
  if (t === TILE_WALL) return true;
  if (t === TILE_DOOR) {
    const door = maze.doors.find(d => d.tx === tx && d.ty === ty);
    return !(door && door.open);
  }
  return false;
}
