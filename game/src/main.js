// NEBULA FRONTIER: Echoes of the Ancients — the game itself.
// State machine, fixed-step loop, input routing, economy wiring, missions,
// win/lose, and the test handle the play-tester drives (window.NF).

import { VIEW, MAP, STEP, RESOURCES, SURFACE, GATES, END, MARKET, TRAVEL, ROVER } from './config.js';
import { mulberry32, clamp, distance } from './random.js';
import { attachInput, keyDown, consumeKey, drainClicks, clearKeys } from './input.js';
import { ensureAudio, sfx, startMusic, stopMusic, toggleMute, isMuted } from './audio.js';
import { SITES, SYSTEMS, siteById, systemById } from './planets.js';
import {
  newResources, cargoCapacity, spendFuelForDistance,
  canScan, payScan, buyFuel, buyEnergy, buyOxygen, buyRepair, sellCargo,
  addMineral, addRare, addArtifact, clampResources,
} from './resources.js';
import { newShip, newRover, stepShip, stepRover, nearSite, nearStation } from './ship.js';
import { newScanner, scanRange, scanCost, stepScanner, fireScan } from './scan.js';
import { newLog, addEntry, entriesForTab, loadCodex, saveCodex } from './log.js';
import { newMissions, currentMission, checkMission, allMissionsDone, MISSIONS } from './missions.js';
import {
  newUpgrades, buyUpgrade, nextUpgradeCost, hazardMultiplier, oxygenMultiplier, fuelEfficiency,
} from './upgrades.js';
import {
  HUD_BUTTONS, tradeButtons, upgradeButtons, logButtons, titleButtons,
  tutorialButtons, pauseButtons, endButtons,
  drawMap, drawSurface, drawHUD, drawToasts, drawTradePanel, drawUpgradePanel, drawLogPanel,
  drawTitle, drawTutorial, drawPause, drawEnd,
} from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

/** Fit the 1280x720 logical canvas into the window without distortion. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.style.marginLeft = `${Math.floor((window.innerWidth - VIEW.width * scale) / 2)}px`;
  canvas.style.marginTop = `${Math.floor((window.innerHeight - VIEW.height * scale) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

/** Build a fresh run state. */
function newGameState() {
  const codex = loadCodex();
  return {
    phase: 'title', // title | tutorial | playing | paused | trade | upgrades | log | victory | defeat
    view: 'map', // map | surface
    time: 0,
    elapsed: 0,
    ship: newShip(),
    resources: newResources(),
    upgrades: newUpgrades(),
    scanner: newScanner(),
    log: newLog(),
    missions: newMissions(),
    knownIds: new Set(codex.discovered), // codex carries over: worlds stay charted
    scannedIds: new Set(),
    discoveries: codex.discovered.length,
    unlockedThessal: codex.discovered.length >= GATES.thessalNeeds,
    unlockedVeil: codex.discovered.length >= GATES.veilNeeds,
    surface: null,
    dockedSite: null,
    nearInteractable: null,
    toasts: [],
    toastQueue: [], // held while a panel is open, shown when it closes
    logTab: 'all',
    logEntries: [],
    muted: isMuted(),
    bestScore: codex.bestScore,
    codex,
    score: 0,
    loseReason: '',
    damageCooldown: 0,
    shotMode: null,
  };
}

let state = newGameState();

/** Live score: discoveries, artifacts, missions, cargo value and credits. */
export function computeScore(s) {
  return s.discoveries * 100
    + s.resources.artifacts * 500
    + s.missions.completed.length * 150
    + s.resources.minerals * 10
    + s.resources.rare * 40
    + s.resources.credits;
}

/** Discoveries per system, from the charted set — missions read this. */
function discoveriesBySystem(s) {
  const out = { aurelia: 0, thessal: 0, veil: 0 };
  for (const id of s.knownIds) {
    const site = siteById(id);
    if (site && out[site.system] !== undefined) out[site.system] += 1;
  }
  return out;
}

/** Push a toast line (top-centre, fades after a few seconds).
 *  At most 2 visible at once, so a burst never covers a panel header; while
 *  a trade/upgrade/log panel is open, toasts wait in the queue and are shown
 *  when the panel closes (the oldest is dropped if the queue overflows). */
function pushToast(text) {
  if (state.phase === 'trade' || state.phase === 'upgrades' || state.phase === 'log') {
    state.toastQueue.push({ text, life: 4 });
    if (state.toastQueue.length > 2) state.toastQueue.shift();
    return;
  }
  state.toasts.push({ text, life: 4 });
  if (state.toasts.length > 2) state.toasts.shift();
}

/** Persist the codex (charted worlds + best score) between runs. */
function persistCodex() {
  state.codex.discovered = [...state.knownIds];
  state.codex.bestScore = Math.max(state.codex.bestScore, state.score);
  state.bestScore = state.codex.bestScore;
  saveCodex(state.codex);
}

/** Reveal a site as charted: log it, count it, open gates, check missions. */
function revealSite(site, silent) {
  if (!site || state.knownIds.has(site.id)) return false;
  state.knownIds.add(site.id);
  state.scannedIds.add(site.id);
  state.discoveries = state.knownIds.size;
  const rarity = site.difficulty >= 4 ? 'legendary' : site.difficulty >= 3 ? 'rare' : site.difficulty >= 2 ? 'uncommon' : 'common';
  const kind = site.kind === 'station' ? 'event' : site.kind === 'beacon' ? 'event' : 'planet';
  addEntry(state.log, kind, site, `${site.name.toUpperCase()} charted`,
    `${site.tagline}. ${site.lore}`, rarity, '+100 pts');
  if (!silent) {
    pushToast(`◈ ${site.name.toUpperCase()} CHARTED — ${site.tagline.toUpperCase()}`);
    sfx.discover();
  }
  persistCodex();
  checkGates();
  checkMissions();
  return true;
}

/** Open farther systems when the discovery count crosses their gates. */
function checkGates() {
  if (!state.unlockedThessal && state.discoveries >= GATES.thessalNeeds) {
    state.unlockedThessal = true;
    addEntry(state.log, 'system', null, 'THESSAL SYSTEM OPEN',
      'The ion wall parts. Five new worlds, one derelict yard.', 'rare', '');
    pushToast('★ THESSAL SYSTEM OPEN — FLY RIGHT, PAST THE ION WALL');
    sfx.unlock();
  }
  if (!state.unlockedVeil && state.discoveries >= GATES.veilNeeds) {
    state.unlockedVeil = true;
    addEntry(state.log, 'system', null, 'THE VEIL OPEN',
      'The Signal grows louder. The Beacon waits inside.', 'legendary', '');
    pushToast('★ THE VEIL OPEN — THE SIGNAL IS CALLING FROM INSIDE');
    sfx.unlock();
  }
}

/** Check the current mission against live facts; advance and announce. */
function checkMissions() {
  const facts = {
    scans: state.scanner.totalScans,
    discoveriesBySystem: discoveriesBySystem(state),
    artifacts: state.resources.artifacts,
    atBeacon: state.atBeacon === true,
  };
  const done = checkMission(state.missions, facts);
  if (done) {
    pushToast(`✓ MISSION COMPLETE — ${done.title.toUpperCase()}`);
    sfx.unlock();
    const next = currentMission(state.missions);
    if (next) pushToast(`NEW MISSION — ${next.title.toUpperCase()}`); // brief lives in the HUD strip
    if (allMissionsDone(state.missions)) winRun();
  }
}

/** Win: the Beacon is decoded. */
function winRun() {
  state.score = computeScore(state);
  persistCodex();
  state.phase = 'victory';
  sfx.win();
  stopMusic();
}

/** Lose: hull gone, or stranded with no fuel and no credits. */
function loseRun(reason) {
  state.score = computeScore(state);
  state.loseReason = reason;
  persistCodex();
  state.phase = 'defeat';
  sfx.lose();
  stopMusic();
}

/** Start a fresh run from the title screen. */
function startRun() {
  const codex = loadCodex();
  const best = codex.bestScore;
  state = newGameState();
  state.bestScore = best;
  state.codex = codex;
  state.phase = 'playing';
  state.view = 'map';
  codex.runs += 1;
  saveCodex(codex);
  ensureAudio();
  startMusic();
  pushToast('MISSION 1 — FIRST LIGHT: SCAN A WORLD [SPACE]');
}

/** Fire the scanner: costs energy, reveals worlds in range, logs them. */
function doScan() {
  if (state.scanner.cooldown > 0) {
    pushToast('SCANNER RECHARGING…');
    return;
  }
  const cost = scanCost(state.upgrades);
  if (!canScan(state.resources, cost)) {
    pushToast(state.resources.energy < cost ? 'NOT ENOUGH ENERGY TO SCAN' : 'NO FUEL — SHIP IS DEAD IN SPACE');
    sfx.deny();
    return;
  }
  payScan(state.resources, cost);
  const revealed = fireScan(state.scanner, state.ship, SITES, state.knownIds, state.upgrades);
  if (revealed === null) return; // still cooling down
  // fireScan already added to knownIds; log each newly revealed world here.
  for (const site of revealed) {
    state.discoveries = state.knownIds.size;
    const rarity = site.difficulty >= 4 ? 'legendary' : site.difficulty >= 3 ? 'rare' : site.difficulty >= 2 ? 'uncommon' : 'common';
    const kind = site.kind === 'station' || site.kind === 'beacon' ? 'event' : 'planet';
    addEntry(state.log, kind, site, `${site.name.toUpperCase()} charted`,
      `${site.tagline}. ${site.lore}`, rarity, '+100 pts');
    state.scannedIds.add(site.id);
  }
  if (revealed.length > 0) {
    pushToast(`SCAN COMPLETE — ${revealed.length} NEW ${revealed.length === 1 ? 'WORLD' : 'WORLDS'} CHARTED`);
    sfx.scanHit();
  } else {
    pushToast('SCAN COMPLETE — NOTHING NEW IN RANGE');
    sfx.scan();
  }
  persistCodex();
  checkGates();
  checkMissions();
}

/** Build the surface visit for a site: nodes and hazards from its seed. */
function buildSurface(site) {
  const rng = mulberry32(site.seed * 331 + 17);
  const nodes = [];
  const put = (kind, n) => {
    for (let i = 0; i < n; i++) {
      nodes.push({
        kind,
        x: 220 + rng() * (SURFACE.width - 440),
        y: SURFACE.height - 130 + rng() * 50,
        taken: false,
      });
    }
  };
  put('mineral', site.yields.minerals);
  put('rare', site.yields.rare);
  put('lifeform', site.yields.lifeforms);
  if (site.yields.artifact && !site.artifactTaken) put('artifact', 1);
  const hazards = [];
  if (site.surface && site.surface.hazard !== 'none') {
    for (let i = 0; i < 3; i++) {
      hazards.push({ kind: site.surface.hazard, x: 400 + rng() * (SURFACE.width - 800), r: 90 + rng() * 50 });
    }
  }
  return { site, rover: newRover(site), nodes, hazards };
}

/** Land on a planet (or the Beacon) and start the surface visit. */
function enterSurface(site) {
  if (site.kind === 'beacon') {
    const cur = currentMission(state.missions);
    if (state.resources.artifacts >= END.artifactsToWin && cur && cur.id === 'decode-the-beacon') {
      // The endgame: answering the Signal with all three Echoes.
      state.atBeacon = true;
      addEntry(state.log, 'artifact', site, 'THE BEACON ANSWERS',
        'Three Echoes slot home. A hundred thousand years of silence ends in one word: WELCOME.', 'legendary', '+1500 pts');
      pushToast('◆ THE BEACON ANSWERS — THE SIGNAL IS DECODED');
      checkMissions();
      return;
    }
    if (state.resources.artifacts < END.artifactsToWin) {
      pushToast(`THE BEACON IS SEALED — ${END.artifactsToWin - state.resources.artifacts} MORE ECHO${END.artifactsToWin - state.resources.artifacts === 1 ? '' : 'ES'} NEEDED`);
    } else {
      pushToast('THE BEACON WAITS — FINISH YOUR MISSIONS FIRST');
    }
    sfx.deny();
    return;
  }
  state.surface = buildSurface(site);
  state.view = 'surface';
  state.resources.oxygen = RESOURCES.oxygenMax;
  clearKeys();
  sfx.land();
  pushToast(`LANDED ON ${site.name.toUpperCase()} — OXYGEN ${Math.floor(state.resources.oxygen)}%`);
}

/** Return to the ship from a surface. */
function exitSurface(forced) {
  if (!state.surface) return;
  state.surface = null;
  state.view = 'map';
  clearKeys();
  sfx.launch();
  if (!forced) pushToast('RETURNED TO THE KESTREL');
}

/** Collect the nearest node in reach on the surface. */
function collectNearest() {
  if (!state.surface) return;
  const rover = state.surface.rover;
  let best = null;
  let bestD = 1e9;
  for (const node of state.surface.nodes) {
    if (node.taken) continue;
    const d = distance(rover.x, rover.y, node.x, node.y);
    if (d < bestD) { bestD = d; best = node; }
  }
  if (!best || bestD > ROVER.collectRadius) return;
  const site = state.surface.site;
  if (best.kind === 'mineral') {
    if (!addMineral(state.resources, state.upgrades)) {
      pushToast('CARGO HOLD FULL — SELL AT A STATION');
      sfx.deny();
      return;
    }
    addEntry(state.log, 'mineral', site, 'MINERAL SAMPLE secured',
      'A clean seam, easy to cut. Worth 8cr a unit at any station.', 'common', '+10 pts');
    pushToast('MINERAL SECURED (+1 CARGO)');
    sfx.collect();
  } else if (best.kind === 'rare') {
    if (!addRare(state.resources, state.upgrades)) {
      pushToast('CARGO HOLD FULL — SELL AT A STATION');
      sfx.deny();
      return;
    }
    addEntry(state.log, 'mineral', site, 'XENOCRYSTAL secured',
      'It hums against the hull. Worth 42cr a unit.', 'rare', '+40 pts');
    pushToast('XENOCRYSTAL SECURED (+1 CARGO, 42cr)');
    sfx.collect();
  } else if (best.kind === 'lifeform') {
    addEntry(state.log, 'lifeform', site, 'LIFEFORM catalogued',
      'Scanned, sampled, released unharmed. The codex grows.', 'uncommon', '+150 pts');
    pushToast('LIFEFORM CATALOGUED — CODEX +1');
    sfx.discover();
  } else if (best.kind === 'artifact') {
    site.artifactTaken = true;
    addArtifact(state.resources);
    addEntry(state.log, 'artifact', site, 'ANCIENT ECHO RECOVERED',
      'A gold shard that hums your name in a language older than stars.', 'legendary', '+500 pts');
    pushToast(`◆ ANCIENT ECHO RECOVERED — ${state.resources.artifacts} OF 3`);
    sfx.discover();
  }
  best.taken = true;
  state.score = computeScore(state);
  checkMissions();
}

/** Land, dock or launch, depending on what is near the ship. */
function tryInteract() {
  if (state.view === 'surface') {
    exitSurface(false);
    return;
  }
  const near = state.nearInteractable;
  if (!near) {
    pushToast('NOTHING IN RANGE — FLY CLOSE TO A WORLD OR STATION');
    return;
  }
  if (near.kind === 'station') {
    state.dockedSite = near;
    state.ship.dockedAt = near.id;
    state.phase = 'trade';
    sfx.dock();
    return;
  }
  enterSurface(near);
}

/** The nearest site the ship can interact with, or null. */
function updateNearInteractable() {
  state.nearInteractable = null;
  if (state.view !== 'map') return;
  for (const site of SITES) {
    const sys = systemById(site.system);
    if (state.discoveries < sys.needs) continue;
    if (nearSite(state.ship, site)) {
      state.nearInteractable = site;
      return;
    }
  }
}

/** One fixed step of the playing simulation. */
function stepPlaying(dt) {
  state.elapsed += dt;
  state.score = computeScore(state);
  const input = {
    up: keyDown('w', 'arrowup'),
    down: keyDown('s', 'arrowdown'),
    left: keyDown('a', 'arrowleft'),
    right: keyDown('d', 'arrowright'),
    boost: keyDown('shift'),
  };
  if (state.view === 'map') {
    const moved = stepShip(state.ship, input, dt, state.upgrades);
    if (moved > 0 && state.resources.fuel > 0) {
      spendFuelForDistance(state.resources, moved, fuelEfficiency(state.upgrades));
      if (input.boost) state.resources.fuel = Math.max(0, state.resources.fuel - TRAVEL.boostFuelPerSecond * dt);
    }
    // Bounce off planets, with a little hull damage.
    state.damageCooldown = Math.max(0, state.damageCooldown - dt);
    for (const site of SITES) {
      if (site.kind === 'station' || site.kind === 'beacon') continue;
      const sys = systemById(site.system);
      if (state.discoveries < sys.needs) continue;
      const d = distance(state.ship.x, state.ship.y, site.x, site.y);
      if (d < site.radius + 12 && state.damageCooldown <= 0) {
        // Guard the zero-distance case: a ship parked exactly on a planet's
        // centre would divide by zero and poison its position with NaN.
        const dd = d < 1 ? 1 : d;
        const nx = d < 1 ? 1 : (state.ship.x - site.x) / dd;
        const ny = d < 1 ? 0 : (state.ship.y - site.y) / dd;
        state.ship.x = site.x + nx * (site.radius + 14);
        state.ship.y = site.y + ny * (site.radius + 14);
        state.ship.vx = nx * 120;
        state.ship.vy = ny * 120;
        state.resources.hull = Math.max(0, state.resources.hull - 3);
        state.damageCooldown = 1;
        pushToast('HULL SCRAPE — WATCH THE PLANET');
        sfx.hazard();
      }
    }
    // Energy trickles back; fuel at zero is an emergency.
    state.resources.energy = Math.min(RESOURCES.energyMax, state.resources.energy + 0.6 * dt);
    if (state.resources.fuel <= 0) {
      if (state.resources.credits >= 10) {
        state.resources.credits -= 10;
        state.resources.fuel = 12;
        pushToast('⚠ EMERGENCY FUEL DRONE — 10cr FOR 12 FUEL');
        sfx.deny();
      } else {
        loseRun('Out of fuel, out of credits. The Kestrel drifts, dark, among the stars.');
        return;
      }
    }
    if (state.resources.hull <= 0) {
      loseRun('Hull breached. The Kestrel breaks apart over an unnamed world.');
      return;
    }
    stepScanner(state.scanner, dt);
    updateNearInteractable();
    // Docking: being near a station marks it docked (trade opens with the button).
    state.dockedSite = null;
    for (const site of SITES) {
      if (nearStation(state.ship, site)) state.dockedSite = site;
    }
  } else if (state.view === 'surface' && state.surface) {
    stepRover(state.surface.rover, input, dt);
    const site = state.surface.site;
    const oxMul = oxygenMultiplier(state.upgrades);
    let drain = SURFACE.oxygenPerSecond * oxMul;
    let inHazard = false;
    for (const hz of state.surface.hazards) {
      if (distance(state.surface.rover.x, state.surface.rover.y, hz.x, SURFACE.height - 90) < hz.r) {
        inHazard = true;
        break;
      }
    }
    if (inHazard) {
      drain = SURFACE.hazardOxygenPerSecond * oxMul;
      state.resources.hull = Math.max(0, state.resources.hull - SURFACE.hazardHullPerSecond * hazardMultiplier(state.upgrades) * dt);
      if (Math.random() < dt * 2) sfx.hazard();
    }
    state.resources.oxygen = Math.max(0, state.resources.oxygen - drain * dt);
    if (state.resources.oxygen <= 0) {
      state.resources.hull = Math.max(0, state.resources.hull - 15);
      pushToast('OXYGEN EMPTY — EMERGENCY RECALL, HULL −15');
      exitSurface(true);
      if (state.resources.hull <= 0) {
        loseRun('The rover never made it back. Oxygen gone, hull gone.');
        return;
      }
    }
    if (state.resources.hull <= 0) {
      loseRun('Hull breached on the surface. The Kestrel will not be flying home.');
      return;
    }
  }
  clampResources(state.resources);
}

/** Route a click by screen phase. Coordinates are logical 1280x720. */
function hitButton(list, x, y) {
  return list.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}

function handleClick(x, y) {
  if (state.phase === 'title') {
    const b = hitButton(titleButtons(), x, y);
    if (b && b.id === 'play') startRun();
    else if (b && b.id === 'howto') state.phase = 'tutorial';
    return;
  }
  if (state.phase === 'tutorial') {
    const b = hitButton(tutorialButtons(), x, y);
    if (b) {
      state.phase = 'playing';
      ensureAudio();
      startMusic();
    }
    return;
  }
  if (state.phase === 'paused') {
    const b = hitButton(pauseButtons(), x, y);
    if (!b) return;
    if (b.id === 'resume') state.phase = 'playing';
    else if (b.id === 'restart') startRun();
    else if (b.id === 'quit') { state = newGameState(); }
    return;
  }
  if (state.phase === 'victory' || state.phase === 'defeat') {
    const b = hitButton(endButtons(), x, y);
    if (!b) return;
    if (b.id === 'again') startRun();
    else if (b.id === 'title') state = newGameState();
    return;
  }
  if (state.phase === 'trade') {
    const b = hitButton(tradeButtons(), x, y);
    if (!b) return;
    const res = state.resources;
    if (b.id === 'close') { state.phase = 'playing'; return; }
    if (b.id === 'buy-fuel') {
      const n = buyFuel(res, 25);
      pushToast(n > 0 ? `BOUGHT ${n} FUEL — ${n * MARKET.fuelPerUnit}cr` : 'CANNOT BUY FUEL');
      if (n > 0) sfx.buy(); else sfx.deny();
    } else if (b.id === 'buy-energy') {
      const n = buyEnergy(res, 25);
      pushToast(n > 0 ? `BOUGHT ${n} ENERGY — ${n * MARKET.energyPerUnit}cr` : 'CANNOT BUY ENERGY');
      if (n > 0) sfx.buy(); else sfx.deny();
    } else if (b.id === 'buy-oxygen') {
      const n = buyOxygen(res, 25);
      pushToast(n > 0 ? `BOUGHT ${n} OXYGEN — ${n * MARKET.oxygenPerUnit}cr` : 'CANNOT BUY OXYGEN');
      if (n > 0) sfx.buy(); else sfx.deny();
    } else if (b.id === 'buy-repair') {
      const n = buyRepair(res, 25);
      pushToast(n > 0 ? `REPAIRED ${n} HULL — ${n * MARKET.hullPerUnit}cr` : 'CANNOT REPAIR');
      if (n > 0) sfx.buy(); else sfx.deny();
    } else if (b.id === 'sell') {
      const earned = sellCargo(res);
      pushToast(earned > 0 ? `SOLD CARGO — +${earned}cr` : 'HOLD IS EMPTY');
      if (earned > 0) sfx.coin(); else sfx.deny();
    }
    state.score = computeScore(state);
    return;
  }
  if (state.phase === 'upgrades') {
    const b = hitButton(upgradeButtons(state.upgrades), x, y);
    if (!b) return;
    if (b.id === 'close') { state.phase = 'playing'; return; }
    const id = b.id.replace('upgrade-', '');
    const level = buyUpgrade(state.upgrades, state.resources, id);
    if (level > 0) {
      pushToast(`UPGRADED — ${id.toUpperCase()} NOW LEVEL ${level}`);
      sfx.buy();
    } else {
      pushToast(nextUpgradeCost(state.upgrades, id) === null ? 'ALREADY MAX LEVEL' : 'NOT ENOUGH CREDITS');
      sfx.deny();
    }
    return;
  }
  if (state.phase === 'log') {
    const b = hitButton(logButtons(), x, y);
    if (!b) return;
    if (b.id === 'close') { state.phase = 'playing'; return; }
    state.logTab = b.id.replace('tab-', '');
    state.logEntries = entriesForTab(state.log, state.logTab);
    return;
  }
  if (state.phase === 'playing') {
    const b = hitButton(HUD_BUTTONS, x, y);
    if (b) {
      if (b.id === 'scan' && state.view === 'map') doScan();
      else if (b.id === 'land') tryInteract();
      else if (b.id === 'trade') {
        if (state.dockedSite) { state.phase = 'trade'; sfx.dock(); }
        else pushToast('NOT DOCKED — FLY CLOSE TO A STATION');
      } else if (b.id === 'upgrades') {
        if (state.dockedSite) state.phase = 'upgrades';
        else pushToast('UPGRADES ARE SOLD AT STATIONS — DOCK FIRST');
      } else if (b.id === 'log') {
        state.logTab = 'all';
        state.logEntries = entriesForTab(state.log, 'all');
        state.phase = 'log';
      } else if (b.id === 'pause') state.phase = 'paused';
      else if (b.id === 'mute') {
        state.muted = toggleMute();
        if (!state.muted) startMusic();
      }
      return;
    }
    // Clicking the map sets an autopilot waypoint (map view only).
    if (state.view === 'map' && y < 640) {
      const camX = clamp(state.ship.x - VIEW.width / 2, 0, MAP.width - VIEW.width);
      const camY = clamp(state.ship.y - VIEW.height / 2, 0, MAP.height - VIEW.height);
      state.ship.waypoint = { x: camX + x, y: camY + y };
      sfx.click();
    }
  }
}

/** Keyboard shortcuts, checked once per frame. */
function handleKeys() {
  if (consumeKey('m')) {
    state.muted = toggleMute();
    if (!state.muted) startMusic();
  }
  if (state.phase === 'title') {
    if (consumeKey('enter') || consumeKey(' ')) startRun();
    return;
  }
  if (state.phase === 'tutorial') {
    if (consumeKey('enter') || consumeKey(' ') || consumeKey('escape')) {
      state.phase = 'playing';
      ensureAudio();
      startMusic();
    }
    return;
  }
  if (state.phase === 'playing') {
    if (consumeKey('p') || consumeKey('escape')) { state.phase = 'paused'; clearKeys(); return; }
    if (consumeKey(' ') && state.view === 'map') doScan();
    if (consumeKey('l')) tryInteract();
    if (consumeKey('e') && state.view === 'surface') collectNearest();
    return;
  }
  if (state.phase === 'paused') {
    if (consumeKey('p') || consumeKey('escape')) state.phase = 'playing';
    return;
  }
  if (state.phase === 'trade' || state.phase === 'upgrades' || state.phase === 'log') {
    if (consumeKey('escape') || consumeKey('p')) state.phase = 'playing';
    return;
  }
  if (state.phase === 'victory' || state.phase === 'defeat') {
    if (consumeKey('enter') || consumeKey(' ')) startRun();
  }
}

/** Draw the current screen. */
function render() {
  const time = state.time;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.phase === 'title') {
    drawTitle(ctx, state);
    return;
  }
  if (state.phase === 'victory' || state.phase === 'defeat') {
    if (state.view === 'surface') drawSurface(ctx, state, time);
    else drawMap(ctx, state, time);
    drawEnd(ctx, state);
    return;
  }
  // Gameplay behind every overlay.
  state.mission = currentMission(state.missions);
  state.missionIndex = state.missions.index;
  state.cargoCap = cargoCapacity(state.upgrades);
  if (state.view === 'surface' && state.surface) drawSurface(ctx, state, time);
  else drawMap(ctx, state, time);
  drawHUD(ctx, state, state.view === 'surface');
  if (state.phase === 'tutorial') drawTutorial(ctx);
  else if (state.phase === 'paused') drawPause(ctx, state);
  else if (state.phase === 'trade') drawTradePanel(ctx, state);
  else if (state.phase === 'upgrades') drawUpgradePanel(ctx, state);
  else if (state.phase === 'log') drawLogPanel(ctx, state);
  // Toasts always on top, so a discovery lands even over a panel.
  drawToasts(ctx, state);
}

/** Main loop: fixed-step simulation, render every frame. */
let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  state.time += dt;
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);
  if (state.phase === 'playing') {
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      stepPlaying(STEP);
      acc -= STEP;
      steps++;
      if (state.phase !== 'playing') break;
    }
    if (steps === 5) acc = 0;
  }
  for (const c of drainClicks()) handleClick(c.x, c.y);
  handleKeys();
  // A panel just closed: release any toasts queued while it was open.
  if (state.phase === 'playing' && state.toastQueue.length > 0) {
    while (state.toastQueue.length > 0 && state.toasts.length < 2) {
      state.toasts.push(state.toastQueue.shift());
    }
    state.toastQueue = []; // anything left over is stale panel feedback: drop it
  }
  render();
}

/** Test + screenshot handle: the play-tester drives the real game through this. */
window.NF = {
  get state() { return state; },
  api: {
    get state() { return state; },
    startRun, doScan, enterSurface, exitSurface, collectNearest, tryInteract,
    revealSite, pushToast, computeScore,
    mission: () => currentMission(state.missions),
    missions: () => MISSIONS,
    sites: () => SITES,
  },
};

// Screenshot mode: build the scene, draw one frame, signal readiness.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(window.NF.api, shot, parseInt(params.get('seed') || '1', 10));
  state.phase = state.phase === 'title' ? 'playing' : state.phase;
  if (state.phase === 'playing' && state.view === 'map') state.phase = 'playing';
  render();
  window.__shotReady = true;
} else {
  attachInput(canvas, () => { ensureAudio(); });
  requestAnimationFrame(frame);
}
