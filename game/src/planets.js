// The fourteen sites of the Veil Reach: twelve planets, two stations and the Beacon.
// Each one carries its own palette, terrain and loot, so every place reads as a
// different world in one frame. Systems unlock progressively: Aurelia is open,
// Thessal opens after 3 discoveries, the Veil after 6.

export const SYSTEMS = [
  {
    id: 'aurelia', name: 'AURELIA SYSTEM', needs: 0,
    label: 'Home system — charted, safe, thin pickings',
    cx: 850, cy: 700, radius: 560, color: '#4fd8ff',
  },
  {
    id: 'thessal', name: 'THESSAL SYSTEM', needs: 3,
    label: 'Opens after 3 discoveries — richer worlds, old wrecks',
    cx: 2400, cy: 620, radius: 600, color: '#ffb454',
  },
  {
    id: 'veil', name: 'THE VEIL', needs: 6,
    label: 'Opens after 6 discoveries — where the Signal comes from',
    cx: 1650, cy: 1750, radius: 620, color: '#c58cff',
  },
];

/**
 * A site: a planet to land on, a station to trade at, or the Beacon itself.
 * kind: 'planet' | 'station' | 'beacon'
 * surface: terrain colours + hazard for the landing view; stations have none.
 * yields: what a landing can find — minerals, rare crystals, lifeforms, artifacts.
 */
export const SITES = [
  {
    id: 'terravane', name: 'Terravane', system: 'aurelia', kind: 'planet',
    x: 620, y: 480, radius: 64, seed: 11,
    colors: { base: '#2f7d4f', land: '#57b06a', sea: '#1d5f8a', atmo: '#7ce38b', glow: '#3fae62' },
    tagline: 'Garden world — whispering grass seas',
    surface: { ground: '#3d6b35', groundDark: '#2a4d26', sky: '#0d2b1e', hazard: 'none', hazardName: '' },
    yields: { minerals: 3, rare: 0, lifeforms: 2, artifact: false },
    lore: 'Wind-combed grass taller than a person. Something here sings at dusk.',
    difficulty: 1,
  },
  {
    id: 'cinderfall', name: 'Cinderfall', system: 'aurelia', kind: 'planet',
    x: 1080, y: 880, radius: 52, seed: 23,
    colors: { base: '#8a2f1d', land: '#c65a2e', sea: '#5a1408', atmo: '#ff8a4d', glow: '#ff6b3d' },
    tagline: 'Volcanic world — rivers of slow fire',
    surface: { ground: '#4a2418', groundDark: '#331610', sky: '#2b0f08', hazard: 'lava', hazardName: 'Lava vents — hull burns, oxygen drains fast' },
    yields: { minerals: 4, rare: 1, lifeforms: 0, artifact: false },
    lore: 'The crust never cooled. Miners dream of the crystals in the flow.',
    difficulty: 2,
  },
  {
    id: 'glaciem', name: 'Glaciem', system: 'aurelia', kind: 'planet',
    x: 420, y: 1060, radius: 56, seed: 37,
    colors: { base: '#bcd8ea', land: '#e8f4ff', sea: '#5f8fb5', atmo: '#a8d8ff', glow: '#cfe8ff' },
    tagline: 'Ice world — frozen seas, buried light',
    surface: { ground: '#cfe0ea', groundDark: '#9db4c6', sky: '#0a1a2b', hazard: 'storm', hazardName: 'Ice storms — whiteout drains oxygen' },
    yields: { minerals: 2, rare: 1, lifeforms: 1, artifact: false },
    lore: 'Beneath the ice, the sonar hears hollow rooms. Nobody built them. Allegedly.',
    difficulty: 2,
  },
  {
    id: 'meridian', name: 'Port Meridian', system: 'aurelia', kind: 'station',
    x: 880, y: 330, radius: 44, seed: 41,
    colors: { base: '#8a93a3', land: '#c8ccd4', sea: '#3a4152', atmo: '#ffd76a', glow: '#ffd76a' },
    tagline: 'Trade station — fuel, repairs, gossip',
    surface: null,
    yields: { minerals: 0, rare: 0, lifeforms: 0, artifact: false },
    lore: 'The last honest market this side of the Veil. Fuel is cheap. Answers are not.',
    difficulty: 0,
  },
  {
    id: 'mycelia', name: 'Mycelia', system: 'thessal', kind: 'planet',
    x: 2150, y: 380, radius: 60, seed: 53,
    colors: { base: '#6b3fa0', land: '#9a5fd0', sea: '#3d1f66', atmo: '#c58cff', glow: '#a86ae0' },
    tagline: 'Fungal world — one mind, many caps',
    surface: { ground: '#4a2a66', groundDark: '#331d47', sky: '#160a24', hazard: 'spores', hazardName: 'Spore clouds — oxygen drains fast' },
    yields: { minerals: 2, rare: 1, lifeforms: 3, artifact: false },
    lore: 'The mushrooms talk to each other. Lately they have started answering back.',
    difficulty: 2,
  },
  {
    id: 'duneheart', name: 'Duneheart', system: 'thessal', kind: 'planet',
    x: 2650, y: 820, radius: 58, seed: 67,
    colors: { base: '#c98f2e', land: '#e8b45a', sea: '#8a5f14', atmo: '#ffd76a', glow: '#e8a83d' },
    tagline: 'Desert world — dunes that migrate overnight',
    surface: { ground: '#a67c33', groundDark: '#7d5c24', sky: '#241708', hazard: 'storm', hazardName: 'Sandstorms — whiteout drains oxygen' },
    yields: { minerals: 4, rare: 0, lifeforms: 1, artifact: true },
    lore: 'Every dune hides something. The last survey team found a door. Then the dune moved.',
    difficulty: 2,
  },
  {
    id: 'abyssal', name: 'Abyssal', system: 'thessal', kind: 'planet',
    x: 2050, y: 1010, radius: 66, seed: 71,
    colors: { base: '#144a7d', land: '#2a7ab5', sea: '#082a4a', atmo: '#4fd8ff', glow: '#2a9ad8' },
    tagline: 'Ocean world — no land, only depth',
    surface: { ground: '#123a5c', groundDark: '#0b2740', sky: '#04101f', hazard: 'none', hazardName: '' },
    yields: { minerals: 2, rare: 2, lifeforms: 2, artifact: false },
    lore: 'The ocean is a kilometre deep and something down there is lit up like a city.',
    difficulty: 3,
  },
  {
    id: 'rustworks', name: 'Rustworks', system: 'thessal', kind: 'station',
    x: 2520, y: 480, radius: 42, seed: 83,
    colors: { base: '#7d6a55', land: '#a08a6a', sea: '#3d332a', atmo: '#ffb454', glow: '#ffb454' },
    tagline: 'Derelict yard — cheap parts, no questions',
    surface: null,
    yields: { minerals: 0, rare: 0, lifeforms: 0, artifact: false },
    lore: 'A shipyard that died mid-shift. Its vending machines still work. So do its prices.',
    difficulty: 0,
  },
  {
    id: 'hollowmoon', name: 'Hollowmoon', system: 'thessal', kind: 'planet',
    x: 2820, y: 260, radius: 40, seed: 89,
    colors: { base: '#8a8a8a', land: '#b5b5b5', sea: '#4a4a4a', atmo: '#d8d8d8', glow: '#c8c8c8' },
    tagline: 'Dead moon — craters like open mouths',
    surface: { ground: '#6e6e6e', groundDark: '#4a4a4a', sky: '#050505', hazard: 'none', hazardName: '' },
    yields: { minerals: 3, rare: 1, lifeforms: 0, artifact: true },
    lore: 'Seismic scans say it is hollow. Something inside it ticks, once a minute, exactly.',
    difficulty: 3,
  },
  {
    id: 'verdant', name: 'Verdant Prime', system: 'veil', kind: 'planet',
    x: 1300, y: 1560, radius: 62, seed: 97,
    colors: { base: '#1d8a6b', land: '#3fc98f', sea: '#0d4a3a', atmo: '#7ce38b', glow: '#3fc98f' },
    tagline: 'Jungle world — green that watches back',
    surface: { ground: '#1d4a2e', groundDark: '#12301e', sky: '#07180f', hazard: 'spores', hazardName: 'Spore clouds — oxygen drains fast' },
    yields: { minerals: 2, rare: 1, lifeforms: 3, artifact: false },
    lore: 'The canopy is one organism. It has learned the shape of a ship. It is curious.',
    difficulty: 3,
  },
  {
    id: 'stormspire', name: 'Stormspire', system: 'veil', kind: 'planet',
    x: 1950, y: 1900, radius: 78, seed: 101,
    colors: { base: '#b5762e', land: '#e8a83d', sea: '#7d4a14', atmo: '#ffb454', glow: '#e8a83d' },
    tagline: 'Gas giant — a storm older than empires',
    surface: { ground: '#6b4a1d', groundDark: '#4a3212', sky: '#1d0f02', hazard: 'storm', hazardName: 'Lightning storms — hull burns, oxygen drains fast' },
    yields: { minerals: 1, rare: 2, lifeforms: 1, artifact: true },
    lore: 'The storm has an eye. The eye has a shape. The shape is a door.',
    difficulty: 3,
  },
  {
    id: 'obsidian', name: 'Obsidian', system: 'veil', kind: 'planet',
    x: 1450, y: 2050, radius: 54, seed: 113,
    colors: { base: '#241a33', land: '#4a3566', sea: '#0d0817', atmo: '#c58cff', glow: '#8a5fd0' },
    tagline: 'Crystal world — black glass, violet light',
    surface: { ground: '#2a2140', groundDark: '#1a1428', sky: '#0a0614', hazard: 'none', hazardName: '' },
    yields: { minerals: 3, rare: 2, lifeforms: 0, artifact: false },
    lore: 'The crystals hum in chords. Play one back and the whole field answers.',
    difficulty: 3,
  },
  {
    id: 'beacon', name: 'The Beacon', system: 'veil', kind: 'beacon',
    x: 1700, y: 1420, radius: 46, seed: 127,
    colors: { base: '#ffd76a', land: '#ffe9a8', sea: '#8a6a14', atmo: '#ffd76a', glow: '#ffd76a' },
    tagline: 'Ancient structure — the Signal’s source',
    surface: { ground: '#3d3320', groundDark: '#241d10', sky: '#120d02', hazard: 'none', hazardName: '' },
    yields: { minerals: 0, rare: 0, lifeforms: 0, artifact: false },
    lore: 'It has waited a hundred thousand years for someone to answer. Bring all three Echoes.',
    difficulty: 4,
  },
  {
    id: 'echoreef', name: 'Echo Reef', system: 'veil', kind: 'planet',
    x: 2080, y: 1520, radius: 50, seed: 131,
    colors: { base: '#c94d7d', land: '#ff7ca8', sea: '#6b1f3d', atmo: '#ff9ec4', glow: '#ff7ca8' },
    tagline: 'Anomaly field — space that remembers',
    surface: { ground: '#5c2340', groundDark: '#3d1628', sky: '#180510', hazard: 'storm', hazardName: 'Echo storms — hull burns, oxygen drains fast' },
    yields: { minerals: 1, rare: 2, lifeforms: 1, artifact: true },
    lore: 'Radio ghosts of ships that never flew here. One of them is yours. It has not happened yet.',
    difficulty: 4,
  },
];

/** Look a site up by id. */
export function siteById(id) {
  return SITES.find((s) => s.id === id) || null;
}

/** Look a system up by id. */
export function systemById(id) {
  return SYSTEMS.find((s) => s.id === id) || null;
}
