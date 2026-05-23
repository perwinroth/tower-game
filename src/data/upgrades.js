// Upgrades are stat-modifying chest rewards. Each has a per-copy effect and a
// run cap. Higher rarities scale the per-copy numbers linearly Common → Epic
// (×1, ×1.25, ×1.5, ×1.75). Mythic/Legendary/Omega keep Epic numbers but ADD a
// unique side perk (those perks designed when M/L/O zones are built).
//
// `apply(state, rarity)` mutates the run's knight stats / upgrade counters.
// `chest_eligible(state)` returns whether the upgrade can still appear in chests.

const TIER_SCALE = {
  common: 1.0, uncommon: 1.25, rare: 1.5, epic: 1.75,
  mythic: 1.75, legendary: 1.75, omega: 1.75, // numerical scale caps at Epic; M/L/O get perks
};

function scaleInt(base, rarity) {
  return Math.round(base * TIER_SCALE[rarity]);
}
function scalePct(base, rarity) {
  return base * TIER_SCALE[rarity];
}

export const UPGRADES = {
  iron_lung: {
    name: 'Iron Lung', cap: 5,
    descBase: '+4 max HP',
    desc: (rarity) => `+${scaleInt(4, rarity)} max HP`,
    apply: (state, rarity) => {
      const n = scaleInt(4, rarity);
      state.knight.maxHp += n;
      state.knight.hp += n;
    },
  },
  sharpened_blade: {
    name: 'Sharpened Blade', cap: 4,
    descBase: '+15% damage dealt',
    desc: (rarity) => `+${Math.round(scalePct(15, rarity))}% damage dealt`,
    apply: (state, rarity) => {
      state.upgrades.dmgDealtBonus = (state.upgrades.dmgDealtBonus || 0) + scalePct(0.15, rarity);
    },
  },
  thick_skin: {
    name: 'Thick Skin', cap: 3,
    descBase: '-15% damage taken',
    desc: (rarity) => `-${Math.round(scalePct(15, rarity))}% damage taken`,
    apply: (state, rarity) => {
      state.upgrades.dmgTakenReduction = (state.upgrades.dmgTakenReduction || 0) + scalePct(0.15, rarity);
    },
  },
  second_wind: {
    name: 'Second Wind', cap: 2,
    descBase: '+1 use/floor on every move',
    desc: (rarity) => `+${scaleInt(1, rarity)} use/floor on every move`,
    apply: (state, rarity) => {
      state.upgrades.bonusUsesPerMove = (state.upgrades.bonusUsesPerMove || 0) + scaleInt(1, rarity);
    },
  },
  lucky_strike: {
    name: 'Lucky Strike', cap: 5,
    descBase: '+15% crit chance',
    desc: (rarity) => `+${Math.round(scalePct(15, rarity))}% crit chance`,
    apply: (state, rarity) => {
      state.upgrades.critChance = (state.upgrades.critChance || 0) + scalePct(0.15, rarity);
    },
  },
  phoenix_feather: {
    name: 'Phoenix Feather', cap: 1,
    descBase: 'Survive at 1 HP once per fight',
    desc: () => 'Survive at 1 HP once per fight',
    apply: (state) => {
      state.upgrades.phoenix = (state.upgrades.phoenix || 0) + 1;
    },
  },
};

// All upgrade keys, all rarities — the merchant + chests pull from this list.
export const UPGRADE_KEYS = Object.keys(UPGRADES);

export function rarityScaleNote(rarity) {
  return rarity === 'common' ? '' : `(${rarity} tier)`;
}

// Returns the keys of upgrades the player has not yet capped this run.
export function eligibleUpgrades(runState) {
  if (!runState) return [];
  const counts = runState.upgrades?.counts || {};
  return UPGRADE_KEYS.filter((k) => (counts[k] || 0) < UPGRADES[k].cap);
}

// Apply an upgrade pick: increment counter, run its apply().
export function applyUpgrade(runState, upgradeKey, rarity) {
  runState.upgrades = runState.upgrades || { counts: {} };
  runState.upgrades.counts = runState.upgrades.counts || {};
  runState.upgrades.counts[upgradeKey] = (runState.upgrades.counts[upgradeKey] || 0) + 1;
  UPGRADES[upgradeKey].apply(runState, rarity);
}
