// Resources and the market economy: fuel, energy, oxygen, hull, credits,
// minerals and rare crystals. Every number here is a real gameplay quantity:
// travel drains fuel, scans drain energy, the surface drains oxygen, and the
// stations buy and sell at the MARKET prices from config.js.

import { RESOURCES, MARKET, TRAVEL } from './config.js';
import { clamp } from './random.js';

/** A fresh resource wallet for a new run. */
export function newResources() {
  return {
    fuel: RESOURCES.startFuel,
    energy: RESOURCES.startEnergy,
    oxygen: RESOURCES.startOxygen,
    hull: RESOURCES.startHull,
    credits: RESOURCES.startCredits,
    minerals: 0,
    rare: 0,
    artifacts: 0,
    cargo: 0, // minerals + rare currently carried; capacity comes from upgrades
  };
}

/** How much cargo the ship can carry (base + cargo upgrade levels). */
export function cargoCapacity(upgradeLevels) {
  return RESOURCES.cargoMax + (upgradeLevels.cargo || 0) * 8;
}

/** True when the hold has room for one more unit. */
export function cargoHasRoom(res, upgradeLevels) {
  return res.cargo < cargoCapacity(upgradeLevels);
}

/** Spend fuel for a flown distance; returns the fuel actually spent. */
export function spendFuelForDistance(res, distancePx, efficiency) {
  const cost = distancePx * TRAVEL.fuelPerPixel * (efficiency || 1);
  const spent = Math.min(res.fuel, cost);
  res.fuel = Math.max(0, res.fuel - cost);
  return spent;
}

/** Can the ship afford a scan right now? */
export function canScan(res, scanCost) {
  return res.energy >= scanCost && res.fuel > 0;
}

/** Pay the scan cost. */
export function payScan(res, scanCost) {
  res.energy = Math.max(0, res.energy - scanCost);
}

/** Buy fuel at a station. Returns units bought (0 when broke or full). */
export function buyFuel(res, units) {
  const room = Math.floor(RESOURCES.fuelMax - res.fuel);
  const want = Math.min(units, room);
  const afford = Math.floor(res.credits / MARKET.fuelPerUnit);
  const bought = Math.max(0, Math.min(want, afford));
  res.fuel += bought;
  res.credits -= bought * MARKET.fuelPerUnit;
  return bought;
}

/** Buy energy at a station. Returns units bought. */
export function buyEnergy(res, units) {
  const room = Math.floor(RESOURCES.energyMax - res.energy);
  const want = Math.min(units, room);
  const afford = Math.floor(res.credits / MARKET.energyPerUnit);
  const bought = Math.max(0, Math.min(want, afford));
  res.energy += bought;
  res.credits -= bought * MARKET.energyPerUnit;
  return bought;
}

/** Buy oxygen at a station. Returns units bought. */
export function buyOxygen(res, units) {
  const room = Math.floor(RESOURCES.oxygenMax - res.oxygen);
  const want = Math.min(units, room);
  const afford = Math.floor(res.credits / MARKET.oxygenPerUnit);
  const bought = Math.max(0, Math.min(want, afford));
  res.oxygen += bought;
  res.credits -= bought * MARKET.oxygenPerUnit;
  return bought;
}

/** Repair hull at a station. Returns hull points repaired. */
export function buyRepair(res, units) {
  const room = Math.floor(RESOURCES.hullMax - res.hull);
  const want = Math.min(units, room);
  const afford = Math.floor(res.credits / MARKET.hullPerUnit);
  const bought = Math.max(0, Math.min(want, afford));
  res.hull += bought;
  res.credits -= bought * MARKET.hullPerUnit;
  return bought;
}

/** Sell everything in the hold. Returns the credits earned. */
export function sellCargo(res) {
  const earned = res.minerals * MARKET.mineralSell + res.rare * MARKET.rareSell;
  res.credits += earned;
  res.minerals = 0;
  res.rare = 0;
  res.cargo = 0;
  return earned;
}

/** Add one mineral to the hold; returns false when the hold is full. */
export function addMineral(res, upgradeLevels) {
  if (!cargoHasRoom(res, upgradeLevels)) return false;
  res.minerals += 1;
  res.cargo += 1;
  return true;
}

/** Add one rare crystal to the hold; returns false when the hold is full. */
export function addRare(res, upgradeLevels) {
  if (!cargoHasRoom(res, upgradeLevels)) return false;
  res.rare += 1;
  res.cargo += 1;
  return true;
}

/** Add one recovered artifact (artifacts never take cargo room and are never sold). */
export function addArtifact(res) {
  res.artifacts += 1;
  return res.artifacts;
}

/** Clamp every resource into its legal range (never negative, never over max). */
export function clampResources(res) {
  res.fuel = clamp(res.fuel, 0, RESOURCES.fuelMax);
  res.energy = clamp(res.energy, 0, RESOURCES.energyMax);
  res.oxygen = clamp(res.oxygen, 0, RESOURCES.oxygenMax);
  res.hull = clamp(res.hull, 0, RESOURCES.hullMax);
  res.credits = Math.max(0, Math.floor(res.credits));
  res.minerals = Math.max(0, res.minerals);
  res.rare = Math.max(0, res.rare);
  res.artifacts = Math.max(0, res.artifacts);
}
