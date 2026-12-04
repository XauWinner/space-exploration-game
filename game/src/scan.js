// The scanner: a pulse that answers. Scanning costs energy, has a cooldown,
// and reveals what is inside its range — undiscovered sites, their yields and
// hazards — while marking them scanned so the map and the log stay consistent.

import { SCAN, TRAVEL } from './config.js';
import { distance } from './random.js';

/** A fresh scanner state. */
export function newScanner() {
  return {
    cooldown: 0,
    pulse: null, // {x, y, radius, maxRadius} while the ring is expanding
    lastResults: [], // site ids revealed by the latest scan
    totalScans: 0,
  };
}

/** Scanner range in map pixels for the current upgrade level. */
export function scanRange(upgradeLevels) {
  return SCAN.baseRange + (upgradeLevels.scanner || 0) * SCAN.rangePerLevel;
}

/** Energy cost of one scan for the current upgrade level (better scanners are cheaper). */
export function scanCost(upgradeLevels) {
  return Math.max(2, TRAVEL.scanEnergy - (upgradeLevels.scanner || 0));
}

/** Tick the cooldown and the expanding pulse ring. */
export function stepScanner(scanner, dt) {
  if (scanner.cooldown > 0) scanner.cooldown -= dt;
  if (scanner.pulse) {
    scanner.pulse.radius += dt * 620;
    if (scanner.pulse.radius >= scanner.pulse.maxRadius) scanner.pulse = null;
  }
}

/**
 * Fire a scan from the ship's position. Returns the sites newly revealed
 * (already-known sites are not returned again) or null when on cooldown.
 * `knownIds` is the set of site ids already discovered.
 */
export function fireScan(scanner, ship, sites, knownIds, upgradeLevels) {
  if (scanner.cooldown > 0) return null;
  const range = scanRange(upgradeLevels);
  scanner.cooldown = SCAN.cooldownSeconds;
  scanner.totalScans += 1;
  scanner.pulse = { x: ship.x, y: ship.y, radius: 10, maxRadius: range };
  const revealed = [];
  for (const site of sites) {
    const d = distance(ship.x, ship.y, site.x, site.y);
    if (d <= range && !knownIds.has(site.id)) {
      knownIds.add(site.id);
      revealed.push(site);
    }
  }
  scanner.lastResults = revealed.map((s) => s.id);
  return revealed;
}
