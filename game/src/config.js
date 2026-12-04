// NEBULA FRONTIER: Echoes of the Ancients — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size. The star map itself is larger (MAP_W x MAP_H)
// and the camera follows the ship.

export const VIEW = { width: 1280, height: 720 };
export const MAP = { width: 3400, height: 2200 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Ship handling: thrust, drag and top speed, so thrust and drift are visible. */
export const SHIP = {
  radius: 14,
  accel: 340,
  boostAccel: 560,
  drag: 0.55,
  maxSpeed: 260,
  boostMaxSpeed: 380,
  hullMax: 100,
};

/** Rover handling on a planet surface. */
export const ROVER = {
  radius: 12,
  accel: 420,
  drag: 1.4,
  maxSpeed: 220,
  collectRadius: 46,
};

/** Resource caps and starting values. */
export const RESOURCES = {
  fuelMax: 100,
  energyMax: 100,
  oxygenMax: 100,
  hullMax: 100,
  cargoMax: 12,
  startFuel: 78,
  startEnergy: 80,
  startOxygen: 100,
  startCredits: 60,
  startHull: 100,
};

/** What travel costs: fuel per pixel flown, and the extra cost of a system jump. */
export const TRAVEL = {
  fuelPerPixel: 0.012,
  scanEnergy: 6,
  boostFuelPerSecond: 7,
};

/** Scanner tuning: base range in map pixels, and how upgrades grow it. */
export const SCAN = {
  baseRange: 420,
  rangePerLevel: 190,
  cooldownSeconds: 1.2,
  revealRadius: 240,
};

/** Surface exploration: oxygen drains while the rover is out, faster near hazards. */
export const SURFACE = {
  oxygenPerSecond: 2.2,
  hazardOxygenPerSecond: 6,
  hazardHullPerSecond: 9,
  width: 2200,
  height: 720,
  zoom: 1.5, // surface camera zoom: the rover fills the frame, not the sky
};

/** The market: what stations charge and pay. Prices are credits. */
export const MARKET = {
  fuelPerUnit: 2,
  energyPerUnit: 1,
  oxygenPerUnit: 1,
  hullPerUnit: 2,
  mineralSell: 8,
  rareSell: 42,
  artifactSell: 0, // Artifacts are never sold: the Beacon needs all three.
};

/** Discovery gates: how many logged discoveries open each farther system. */
export const GATES = {
  thessalNeeds: 3,
  veilNeeds: 6,
};

/** Win / lose thresholds. */
export const END = {
  artifactsToWin: 3,
};

export const PALETTE = {
  space0: '#04060f',
  space1: '#0a1024',
  nebulaA: '#1b2a6b',
  nebulaB: '#5b2a6b',
  nebulaC: '#0e4a4a',
  star: '#e8f0ff',
  panel: '#0d1526',
  panelEdge: '#2b3d63',
  text: '#eef3ff',
  muted: '#93a3c4',
  accent: '#4fd8ff',
  amber: '#ffb454',
  green: '#7ce38b',
  red: '#ff6b6b',
  violet: '#c58cff',
  gold: '#ffd76a',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_MONO = '"Cascadia Mono", "SF Mono", Consolas, monospace';

/** Where the best run and the discovery codex persist between visits (this browser only). */
export const SAVE_KEY = 'nebula-frontier.save.v1';
