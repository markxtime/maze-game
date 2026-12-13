// Lantern Deep — shared constants: canvas geometry, the five depths, palette.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANEL_W = 392;               // parchment panel on the right
export const PLAY_W = VIEW_W - PANEL_W;   // the maze viewport
export const TILE = 46;                   // world pixels per maze cell

export const PLAYER_SPEED = 196;          // px/s walking
export const SPRINT_MULT = 1.55;
export const PLAYER_RADIUS = 13;
export const SENTINEL_SPEED = 92;
export const CATCH_RADIUS = 26;
export const OIL_MAX = 100;
export const OIL_DRAIN = 1.55;            // per second while exploring
export const OIL_FLASK = 45;
export const CAUGHT_TIME_PENALTY = 10;    // seconds added when a sentinel catches you
export const HEARTS_PER_LEVEL = 3;

// Each depth is a fresh generated maze: bigger, loopier, more doors and sentinels.
export const LEVELS = [
  { name: 'Depth I — The Threshold',   cols: 17, rows: 13, braid: 0.10, doors: 1, sentinels: 1, gems: 6,  flasks: 3, par: 75 },
  { name: 'Depth II — The Sunken Rows', cols: 21, rows: 15, braid: 0.14, doors: 1, sentinels: 2, gems: 8,  flasks: 3, par: 105 },
  { name: 'Depth III — The Vaults',     cols: 25, rows: 17, braid: 0.18, doors: 2, sentinels: 2, gems: 10, flasks: 4, par: 140 },
  { name: 'Depth IV — The Drowned Map', cols: 29, rows: 19, braid: 0.22, doors: 2, sentinels: 3, gems: 12, flasks: 4, par: 180 },
  { name: 'Depth V — The Last Meridian', cols: 33, rows: 21, braid: 0.26, doors: 3, sentinels: 4, gems: 14, flasks: 5, par: 230 },
];

export const PALETTE = {
  ink: '#07131a',
  deep: '#0a1e28',
  floorA: '#1a4559',
  floorB: '#163d50',
  floorEdge: '#1b4356',
  wallTop: '#3f7d96',
  wallFace: '#2a5a72',
  wallShade: '#14303f',
  wallLine: '#0b2230',
  parchment: '#e8d9b0',
  parchmentDark: '#cdb47e',
  parchmentInk: '#4a3a1e',
  amber: '#ffb84d',
  amberHot: '#ffd98a',
  teal: '#39d0c4',
  exit: '#7dffb0',
  danger: '#ff6b5e',
  gem: '#6ee7ff',
  chalk: '#f5f0dc',
};
