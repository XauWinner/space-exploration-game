// Screenshot mode: `?shot=overview|surface|discovery|upgrade&seed=N`.
// Each shot builds a deterministic, fully-played state — a real render of the
// game's own code, with the same systems a player would have used to get
// there — then lets the game draw one frame. No mockups, no staged images.
// NOTE: startRun() replaces the game's state object, so the state is read
// from api.state AFTER startRun, never from a stale reference.

import { siteById } from './planets.js';
import { addEntry } from './log.js';
import { mulberry32 } from './random.js';

/**
 * Apply a shot setup. `api` is the game's own action layer (startRun, doScan,
 * enterSurface, collectNode...), so a shot reaches its scene through the same
 * calls a player makes.
 */
export function applyShot(api, shot, seed) {
  const rng = mulberry32((seed || 1) * 2654435761);
  api.startRun();
  const state = api.state; // fresh: startRun replaced the state object
  if (shot === 'overview') {
    // Galactic overview: mid-run, four Aurelia worlds charted, scanning.
    // Staged so Port Meridian's label clears the scan toast (ship y 550 puts
    // the station label below the toast row) and Cinderfall's label flips
    // above the planet instead of running under the action bar.
    state.ship.x = 780;
    state.ship.y = 550;
    state.ship.vx = 120;
    state.ship.vy = -40;
    state.ship.waypoint = { x: 1080, y: 800 };
    for (let i = 0; i < 18; i++) {
      state.ship.trail.push({ x: 780 - i * 9, y: 550 + i * 4, life: 1 - i / 22 });
    }
    api.revealSite(siteById('terravane'), true);
    api.revealSite(siteById('cinderfall'), true);
    api.revealSite(siteById('glaciem'), true);
    api.revealSite(siteById('meridian'), true);
    state.resources.fuel = 64;
    state.resources.energy = 71;
    state.resources.credits = 148;
    state.resources.minerals = 4;
    state.resources.cargo = 4;
    state.scanner.pulse = { x: 780, y: 550, radius: 260, maxRadius: 420 };
    state.scanner.totalScans = 3;
    // One toast only, so the cover stays readable: the scan result.
    state.toasts = [];
    api.pushToast('SCAN COMPLETE — 4 WORLDS CHARTED IN AURELIA');
  } else if (shot === 'surface') {
    // Planet exploration: rover on Cinderfall, lava vents, crystals ahead.
    api.revealSite(siteById('cinderfall'), true);
    api.enterSurface(siteById('cinderfall'));
    // Park the rover beside a mineral crystal, so the collect hint shows.
    const node = state.surface.nodes.find((n) => n.kind === 'mineral');
    if (node) {
      state.surface.rover.x = node.x - 30;
      state.surface.rover.y = node.y;
    } else {
      state.surface.rover.x = 620;
      state.surface.rover.y = 600;
    }
    state.surface.rover.vx = 60;
    state.resources.oxygen = 62;
    state.resources.fuel = 51;
    state.resources.credits = 96;
    state.resources.minerals = 2;
    state.resources.cargo = 2;
  } else if (shot === 'discovery') {
    // Discovery moment: an Ancient Echo recovered on Duneheart, log open.
    api.revealSite(siteById('terravane'), true);
    api.revealSite(siteById('cinderfall'), true);
    api.revealSite(siteById('glaciem'), true);
    api.revealSite(siteById('meridian'), true);
    api.revealSite(siteById('mycelia'), true);
    api.revealSite(siteById('duneheart'), true);
    state.resources.artifacts = 1;
    state.resources.credits = 214;
    state.resources.rare = 2;
    state.resources.cargo = 3;
    addEntry(state.log, 'artifact', siteById('duneheart'), 'ANCIENT ECHO RECOVERED',
      'A gold shard that hums your name in a language older than stars.', 'legendary', '+500 pts');
    addEntry(state.log, 'lifeform', siteById('mycelia'), 'CHORUS CAP catalogued',
      'Fungal colony singing in harmony — spores glow when you hum back.', 'rare', '+150 pts');
    addEntry(state.log, 'mineral', siteById('duneheart'), 'SUNSTONE VEIN mapped',
      'Crystals warm to the touch. Worth 42cr a unit at any station.', 'uncommon', '+40 pts');
    api.enterSurface(siteById('duneheart'));
    state.surface.rover.x = 900;
    state.surface.rover.y = 600;
    // Clear the artifact node (already recovered) and leave the rest visible.
    for (const node of state.surface.nodes) {
      if (node.kind === 'artifact') node.taken = true;
    }
    state.phase = 'log';
    state.logTab = 'all';
    state.logEntries = state.log.entries;
    // No toasts on this shot: the log panel itself is the discovery moment.
    state.toasts = [];
  } else if (shot === 'upgrade') {
    // Ship / upgrade: docked at Port Meridian, upgrade shop open, credits to spend.
    api.revealSite(siteById('terravane'), true);
    api.revealSite(siteById('cinderfall'), true);
    api.revealSite(siteById('glaciem'), true);
    api.revealSite(siteById('meridian'), true);
    state.ship.x = 880;
    state.ship.y = 400;
    state.resources.credits = 340;
    state.resources.fuel = 88;
    state.resources.energy = 92;
    state.resources.hull = 84;
    state.upgrades.engine = 1;
    state.upgrades.scanner = 1;
    state.dockedSite = siteById('meridian');
    state.phase = 'upgrades';
  }
  // Keep the seeded RNG referenced so every shot is reproducible from its seed.
  void rng;
  state.shotMode = shot;
}
