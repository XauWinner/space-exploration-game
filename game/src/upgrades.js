// The upgrade shop: five ship systems, three levels each, bought with real
// credits at a station. Buying deducts the price and immediately changes the
// ship's stats, so an upgrade is felt the next time you fly, scan or land.

export const UPGRADES = [
  {
    id: 'engine', name: 'Ion Engine', icon: 'ENG',
    blurb: 'Faster thrust, better fuel economy on every burn.',
    levels: [
      { cost: 80, effect: '+18% thrust, +12% top speed' },
      { cost: 160, effect: '+36% thrust, +24% top speed' },
      { cost: 280, effect: '+54% thrust, +36% top speed' },
    ],
  },
  {
    id: 'scanner', name: 'Deep Scanner', icon: 'SCN',
    blurb: 'See farther, scan cheaper, reveal worlds sooner.',
    levels: [
      { cost: 70, effect: '+190 scan range, −1 energy per scan' },
      { cost: 150, effect: '+380 scan range, −2 energy per scan' },
      { cost: 260, effect: '+570 scan range, −3 energy per scan' },
    ],
  },
  {
    id: 'cargo', name: 'Cargo Hold', icon: 'CRG',
    blurb: 'Carry more minerals home to sell at the stations.',
    levels: [
      { cost: 60, effect: '+8 cargo capacity' },
      { cost: 130, effect: '+16 cargo capacity' },
      { cost: 240, effect: '+24 cargo capacity' },
    ],
  },
  {
    id: 'shield', name: 'Ablative Shield', icon: 'SHD',
    blurb: 'Hull takes less damage from storms, lava and bad landings.',
    levels: [
      { cost: 90, effect: '−25% hazard damage' },
      { cost: 180, effect: '−45% hazard damage' },
      { cost: 300, effect: '−60% hazard damage' },
    ],
  },
  {
    id: 'oxygen', name: 'Oxygen Tanks', icon: 'O2',
    blurb: 'Stay out on a surface longer before the air runs thin.',
    levels: [
      { cost: 70, effect: '−20% oxygen drain on surfaces' },
      { cost: 150, effect: '−35% oxygen drain on surfaces' },
      { cost: 260, effect: '−50% oxygen drain on surfaces' },
    ],
  },
];

/** A fresh upgrade state: every system at level 0. */
export function newUpgrades() {
  return { engine: 0, scanner: 0, cargo: 0, shield: 0, oxygen: 0 };
}

/** The definition of one upgrade line. */
export function upgradeDef(id) {
  return UPGRADES.find((u) => u.id === id) || null;
}

/** True when an upgrade can still be bought (not maxed). */
export function canUpgrade(levels, id) {
  const def = upgradeDef(id);
  if (!def) return false;
  return (levels[id] || 0) < def.levels.length;
}

/** Price of the next level, or null when maxed. */
export function nextUpgradeCost(levels, id) {
  const def = upgradeDef(id);
  if (!def) return null;
  const level = levels[id] || 0;
  if (level >= def.levels.length) return null;
  return def.levels[level].cost;
}

/**
 * Buy the next level of an upgrade. Deducts credits and raises the level.
 * Returns the bought level number (1-based) or 0 when it could not be bought.
 */
export function buyUpgrade(levels, resources, id) {
  const cost = nextUpgradeCost(levels, id);
  if (cost === null) return 0;
  if (resources.credits < cost) return 0;
  resources.credits -= cost;
  levels[id] = (levels[id] || 0) + 1;
  return levels[id];
}

/** Hazard damage multiplier for the current shield level. */
export function hazardMultiplier(levels) {
  const level = levels.shield || 0;
  return [1, 0.75, 0.55, 0.4][level];
}

/** Oxygen drain multiplier for the current tank level. */
export function oxygenMultiplier(levels) {
  const level = levels.oxygen || 0;
  return [1, 0.8, 0.65, 0.5][level];
}

/** Fuel efficiency multiplier for the current engine level. */
export function fuelEfficiency(levels) {
  const level = levels.engine || 0;
  return [1, 0.92, 0.85, 0.78][level];
}
