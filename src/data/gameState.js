// Persistent game state across scenes within a single run, plus the meta
// pool/coins that survive death. Saved to localStorage on change.

import { MOVES, movesByRarity } from './moves.js';
import { zoneForFloor } from './zones.js';

const SAVE_KEY = 'tower_of_endless_motivation_v2';

// Starter moves are always equipped on a fresh run — they are NOT eligible for
// the chest pool (the player already has them).
const STARTER_MOVES = ['wooden_strike', 'lunge', 'parry'];

// Number of commons seeded into the chest pool at first launch.
const STARTING_POOL_SIZE = 6;

const DEFAULT_STATE = {
  meta: {
    coins: 0,
    movePool: [],
    unlockedRarities: ['common', 'uncommon'], // both unlocked from the start
    deaths: 0,
    runsCompleted: 0,
    konamiBuffer: '',
  },
  run: null,
};

export const KONAMI = 'UUDDLRLRBA';

function pickStartingMovePool() {
  const commons = movesByRarity('common').filter((k) => !STARTER_MOVES.includes(k));
  const shuffled = [...commons].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, STARTING_POOL_SIZE);
}

function newRunState() {
  return {
    floor: 1,
    knight: { hp: 18, maxHp: 18, stance: 'none' },
    loadout: [
      { moveKey: 'wooden_strike', minFloor: 1, usesLeft: 3 },
      { moveKey: 'lunge', minFloor: 1, usesLeft: 2 },
      { moveKey: 'parry', minFloor: 1, usesLeft: 2 },
      null,
    ],
    coinsThisRun: 0,
    runOrder: null,
    upgrades: { counts: {} },
  };
}

export const Game = {
  state: load(),

  startRun() {
    this.state.run = newRunState();
    this.refillFloorState();
    save(this.state);
  },

  endRunDeath() {
    if (!this.state.run) return;
    this.state.meta.coins += this.state.run.coinsThisRun;
    this.state.meta.deaths += 1;
    this.state.run = null;
    save(this.state);
  },

  endRunVictory() {
    if (!this.state.run) return;
    this.state.meta.coins += this.state.run.coinsThisRun;
    this.state.meta.runsCompleted += 1;
    this.state.run = null;
    save(this.state);
  },

  advanceFloor() {
    const oldFloor = this.state.run.floor;
    this.state.run.floor += 1;
    // If we crossed into a new zone, unlock the previous zone's rarities
    // (you've just cleared its boss / last floor).
    const oldZone = zoneForFloor(oldFloor);
    const newZone = zoneForFloor(this.state.run.floor);
    if (oldZone.key !== newZone.key) {
      for (const r of oldZone.rarities) this.unlockRarity(r);
    }
    this.refillFloorState();
    save(this.state);
  },

  refillFloorState() {
    const run = this.state.run;
    const bonus = run.upgrades?.bonusUsesPerMove || 0;
    for (const m of run.loadout) {
      if (!m) continue;
      const def = MOVES[m.moveKey];
      if (def) m.usesLeft = def.usesPerFloor + bonus;
    }
    run.knight.hp = run.knight.maxHp;
    run.knight.stance = 'none';
  },

  awardCoins(n) {
    if (!this.state.run) return;
    this.state.run.coinsThisRun += n;
    save(this.state);
  },

  spendMetaCoins(n) {
    if (this.state.meta.coins < n) return false;
    this.state.meta.coins -= n;
    save(this.state);
    return true;
  },

  // Add a move key to the pool of moves that chests can offer. Idempotent.
  addToMovePool(moveKey) {
    if (!this.state.meta.movePool.includes(moveKey)) {
      this.state.meta.movePool.push(moveKey);
      save(this.state);
      return true;
    }
    return false;
  },

  unlockRarity(rarity) {
    if (!this.state.meta.unlockedRarities.includes(rarity)) {
      this.state.meta.unlockedRarities.push(rarity);
      save(this.state);
      return true;
    }
    return false;
  },

  setLoadout(newLoadout) {
    this.state.run.loadout = newLoadout;
    save(this.state);
  },

  // Equip a freshly-won move from a chest. If there is an empty slot, fill it.
  // Otherwise return false and let the caller prompt the player to replace.
  tryEquipMove(moveKey, minFloor) {
    const slot = { moveKey, minFloor, usesLeft: MOVES[moveKey]?.usesPerFloor ?? 0 };
    const idx = this.state.run.loadout.findIndex((s) => !s);
    if (idx === -1) return { needsReplace: true, slot };
    this.state.run.loadout[idx] = slot;
    save(this.state);
    return { needsReplace: false, slotIndex: idx };
  },

  // Replace a specific slot index with a freshly-won move.
  replaceLoadoutSlot(index, slot) {
    this.state.run.loadout[index] = slot;
    save(this.state);
  },

  pushKonami(letter) {
    this.state.meta.konamiBuffer = (this.state.meta.konamiBuffer + letter).slice(-KONAMI.length);
    save(this.state);
    return this.state.meta.konamiBuffer === KONAMI;
  },

  resetKonami() {
    this.state.meta.konamiBuffer = '';
    save(this.state);
  },
};

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      const state = structuredClone(DEFAULT_STATE);
      state.meta.movePool = pickStartingMovePool();
      save(state);
      return state;
    }
    const parsed = JSON.parse(raw);
    const state = { ...structuredClone(DEFAULT_STATE), ...parsed };
    state.meta = { ...DEFAULT_STATE.meta, ...(parsed.meta || {}) };
    if (!state.meta.movePool || state.meta.movePool.length === 0) {
      state.meta.movePool = pickStartingMovePool();
    }
    // Migrate older saves that only had 'common' unlocked.
    if (!state.meta.unlockedRarities.includes('uncommon')) {
      state.meta.unlockedRarities.push('uncommon');
    }
    return state;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function save(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
}

export function hardReset() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem('tower_of_endless_motivation_v1');
  Game.state = load();
}

export { STARTER_MOVES };
