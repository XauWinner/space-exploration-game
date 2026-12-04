// The discovery log and the codex: every entry comes from a real exploration
// event — a scan that revealed a site, a mineral picked up on a surface, a
// lifeform catalogued, an artifact recovered. The codex persists between runs
// in localStorage, so discoveries are a carry-over system, not a session stat.

import { SAVE_KEY } from './config.js';

/** A fresh log for a new run. */
export function newLog() {
  return {
    entries: [], // {id, time, kind, site, title, detail, rarity, reward}
    counts: { planets: 0, lifeforms: 0, minerals: 0, artifacts: 0, systems: 0 },
    nextId: 1,
  };
}

/** Rarity labels, ordered by how much they are worth bragging about. */
export const RARITY = {
  common: { label: 'Common', color: '#93a3c4' },
  uncommon: { label: 'Uncommon', color: '#7ce38b' },
  rare: { label: 'Rare', color: '#4fd8ff' },
  legendary: { label: 'Legendary', color: '#ffd76a' },
};

/**
 * Add one entry. Returns the entry. `kind` is planet | lifeform | mineral |
 * artifact | system | event. Counters move only here, so the log and the HUD
 * can never disagree.
 */
export function addEntry(log, kind, site, title, detail, rarity, reward) {
  const entry = {
    id: log.nextId++,
    time: Date.now(),
    kind,
    site: site ? site.name : 'Deep space',
    title,
    detail,
    rarity: rarity || 'common',
    reward: reward || '',
  };
  log.entries.unshift(entry);
  if (kind === 'planet') log.counts.planets += 1;
  if (kind === 'lifeform') log.counts.lifeforms += 1;
  if (kind === 'mineral') log.counts.minerals += 1;
  if (kind === 'artifact') log.counts.artifacts += 1;
  if (kind === 'system') log.counts.systems += 1;
  return entry;
}

/** Entries filtered by tab: all | planets | lifeforms | minerals | artifacts. */
export function entriesForTab(log, tab) {
  if (tab === 'all') return log.entries;
  if (tab === 'planets') return log.entries.filter((e) => e.kind === 'planet' || e.kind === 'system');
  if (tab === 'lifeforms') return log.entries.filter((e) => e.kind === 'lifeform');
  if (tab === 'minerals') return log.entries.filter((e) => e.kind === 'mineral');
  if (tab === 'artifacts') return log.entries.filter((e) => e.kind === 'artifact');
  return log.entries;
}

/** Load the persistent codex (discovered site ids + best run) from localStorage. */
export function loadCodex() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { discovered: [], bestScore: 0, runs: 0 };
    const parsed = JSON.parse(raw);
    return {
      discovered: Array.isArray(parsed.discovered) ? parsed.discovered : [],
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      runs: typeof parsed.runs === 'number' ? parsed.runs : 0,
    };
  } catch {
    return { discovered: [], bestScore: 0, runs: 0 };
  }
}

/** Save the persistent codex. Failures (private mode, quota) are ignored. */
export function saveCodex(codex) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(codex));
  } catch {
    // Persistence is a bonus: the run still works without it.
  }
}
