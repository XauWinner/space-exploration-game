// Missions: the chained objective line that ends at the Beacon.
// Each mission completes on a real game event (a scan, a discovery, an
// artifact), and completing one immediately offers the next, so the player
// always has a next move. Finishing the last one wins the game.

import { END } from './config.js';

/** The mission chain, in order. `goal` is checked by main.js after each event. */
export const MISSIONS = [
  {
    id: 'first-light', title: 'First Light',
    brief: 'Run a scanner sweep (SPACE or the SCAN button) and reveal a world.',
    hint: 'Press SPACE anywhere on the star map.',
  },
  {
    id: 'chart-aurelia', title: 'Chart Aurelia',
    brief: 'Log 3 discoveries in the Aurelia system.',
    hint: 'Scan near planets, then land (L) to explore their surfaces.',
  },
  {
    id: 'the-signal', title: 'The Signal',
    brief: 'Thessal is open. Log 1 discovery in the Thessal system.',
    hint: 'Fly right, past the ion wall. Watch your fuel.',
  },
  {
    id: 'ancient-traces', title: 'Ancient Traces',
    brief: 'Recover 1 Ancient Echo artifact from a marked world.',
    hint: 'Duneheart, Hollowmoon, Stormspire and Echo Reef hold Echoes.',
  },
  {
    id: 'into-the-veil', title: 'Into the Veil',
    brief: 'Log 1 discovery inside the Veil.',
    hint: 'The Veil opens after 6 discoveries. Its worlds are rich — and rough.',
  },
  {
    id: 'three-echoes', title: 'Three Echoes',
    brief: 'Recover all 3 Ancient Echo artifacts.',
    hint: 'One Echo per marked world. Your codex tracks them.',
  },
  {
    id: 'decode-the-beacon', title: 'Decode the Beacon',
    brief: 'Land on the Beacon with all 3 Echoes and answer the Signal.',
    hint: 'Fly to the gold marker in the Veil and press L.',
  },
];

/** A fresh mission state. */
export function newMissions() {
  return {
    index: 0,
    completed: [],
    justCompleted: null, // mission id announced this frame, cleared by main.js
  };
}

/** The mission the player is working on now, or null when the chain is done. */
export function currentMission(missions) {
  return MISSIONS[missions.index] || null;
}

/** Mark the current mission complete and advance. Returns the completed mission. */
export function completeMission(missions) {
  const mission = MISSIONS[missions.index];
  if (!mission) return null;
  missions.completed.push(mission.id);
  missions.index += 1;
  missions.justCompleted = mission.id;
  return mission;
}

/**
 * Check whether the current mission is done, from the live game state.
 * `facts` carries: discoveries (total logged), discoveriesBySystem {id: n},
 * artifacts (count), atBeacon (landed on the Beacon with 3 Echoes),
 * scans (total scans fired).
 */
export function checkMission(missions, facts) {
  const mission = currentMission(missions);
  if (!mission) return null;
  let done = false;
  if (mission.id === 'first-light') done = facts.scans >= 1;
  if (mission.id === 'chart-aurelia') done = (facts.discoveriesBySystem.aurelia || 0) >= 3;
  if (mission.id === 'the-signal') done = (facts.discoveriesBySystem.thessal || 0) >= 1;
  if (mission.id === 'ancient-traces') done = facts.artifacts >= 1;
  if (mission.id === 'into-the-veil') done = (facts.discoveriesBySystem.veil || 0) >= 1;
  if (mission.id === 'three-echoes') done = facts.artifacts >= END.artifactsToWin;
  if (mission.id === 'decode-the-beacon') done = facts.atBeacon === true;
  if (!done) return null;
  return completeMission(missions);
}

/** True when every mission is complete: the run is won. */
export function allMissionsDone(missions) {
  return missions.index >= MISSIONS.length;
}
