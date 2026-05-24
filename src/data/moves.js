// All player moves. Each move is a pure data object describing what happens
// when used. BattleScene reads `effect` (a function) to apply outcomes.
//
// effect(ctx) receives:
//   ctx.knight     — { hp, maxHp, stance, statuses }
//   ctx.enemy      — { hp, maxHp, statuses }
//   ctx.applyStatus(target, key)
//   ctx.setStance(stanceKey)
//   ctx.dealDamage(target, amount)
//   ctx.heal(target, amount)
//   ctx.log(text)
//
// Returns nothing — mutates via ctx helpers.

export const MOVES = {
  // ---- STARTERS / COMMONS ----
  wooden_strike: {
    name: 'Wooden Strike', rarity: 'common', usesPerFloor: 3,
    desc: '3 damage. Reliable.',
    effect: (c) => { c.dealDamage(c.enemy, 3); },
  },
  lunge: {
    name: 'Lunge', rarity: 'common', usesPerFloor: 2,
    desc: '5 damage. A committed forward strike.',
    effect: (c) => { c.dealDamage(c.enemy, 5); },
  },
  brace: {
    name: 'Brace', rarity: 'common', usesPerFloor: 2,
    desc: 'Heal 3 HP. Steady your footing.',
    effect: (c) => { c.heal(c.knight, 3); },
  },
  cut: {
    name: 'Cut', rarity: 'common', usesPerFloor: 4,
    desc: '2 damage + Bleed.',
    effect: (c) => { c.dealDamage(c.enemy, 2); c.applyStatus(c.enemy, 'bleed'); },
  },
  bash: {
    name: 'Bash', rarity: 'common', usesPerFloor: 2,
    desc: '3 damage + Stagger (target skips next turn).',
    effect: (c) => { c.dealDamage(c.enemy, 3); c.applyStatus(c.enemy, 'stagger'); },
  },
  inspect: {
    name: 'Inspect', rarity: 'common', usesPerFloor: 3,
    desc: 'Apply Shield-Broken. Sets up combos.',
    effect: (c) => { c.applyStatus(c.enemy, 'shieldBroken'); c.log('You spot a weakness.'); },
  },
  spit_fire: {
    name: 'Spit Fire', rarity: 'common', usesPerFloor: 2,
    desc: '2 damage + Burn. A lit mouthful of mead.',
    effect: (c) => { c.dealDamage(c.enemy, 2); c.applyStatus(c.enemy, 'burn'); },
  },
  catch_breath: {
    name: 'Catch Breath', rarity: 'common', usesPerFloor: 1,
    desc: 'Heal 4 HP.',
    effect: (c) => { c.heal(c.knight, 4); },
  },

  // Parry — sets a flag the engine consumes on the next enemy hit. The exact
  // behavior depends on the knight's current stance (resolved in BattleScene
  // dealDamage). See showStancePick descriptions for the per-stance effect.
  parry: {
    name: 'Parry', rarity: 'common', usesPerFloor: 2,
    desc: 'Brace for the next attack. Effect changes with stance.',
    effect: (c) => {
      c.knight.parryPending = true;
      c.log('You raise your guard.');
    },
  },

  // ---- UNCOMMONS (also drop in Stone Keep) ----
  riposte: {
    name: 'Riposte', rarity: 'uncommon', usesPerFloor: 2,
    desc: 'In Defensive: 7 damage. Otherwise: nothing.',
    effect: (c) => {
      if (c.knight.stance === 'defensive') {
        c.dealDamage(c.enemy, 7);
        c.log('A clean riposte!');
      } else {
        c.log('You need to be Defensive to riposte.');
      }
    },
  },
  battle_cry: {
    name: 'Battle Cry', rarity: 'uncommon', usesPerFloor: 2,
    desc: 'Apply Bleed AND Stagger to the enemy. A defiant shout.',
    effect: (c) => {
      c.applyStatus(c.enemy, 'bleed');
      c.applyStatus(c.enemy, 'stagger');
      c.log('You shout into the dark!');
    },
  },
  heavy_swing: {
    name: 'Heavy Swing', rarity: 'uncommon', usesPerFloor: 1,
    desc: '7 damage. Disabled in Defensive.',
    effect: (c) => {
      if (c.knight.stance === 'defensive') { c.log("You can't wind up while defending."); return; }
      c.dealDamage(c.enemy, 7);
    },
  },
  quick_step: {
    name: 'Quick Step', rarity: 'uncommon', usesPerFloor: 3,
    desc: '1 damage. Next attack auto-crits if target is Staggered.',
    effect: (c) => {
      c.dealDamage(c.enemy, 1);
      c.knight.nextCritIfStaggered = true;
    },
  },
};

// Helpers to pick chest contents.
export function movesByRarity(rarity) {
  return Object.entries(MOVES).filter(([, m]) => m.rarity === rarity).map(([key]) => key);
}

export function pickWeightedRarity(weights) {
  const total = Object.values(weights).reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (const [r, w] of Object.entries(weights)) {
    if ((roll -= w) <= 0) return r;
  }
  return Object.keys(weights)[0];
}

export function rollChestOffer(zone, floor) {
  // Pick 3 moves; each pick rolls a rarity from the zone, then picks a move.
  const out = [];
  const tried = new Set();
  let safety = 30;
  while (out.length < 3 && safety-- > 0) {
    const rarity = pickWeightedRarity(zone.rarityWeights);
    const pool = movesByRarity(rarity).filter((k) => !tried.has(k));
    if (!pool.length) continue;
    const key = pool[Math.floor(Math.random() * pool.length)];
    tried.add(key);
    out.push({ moveKey: key, minFloor: floor }); // min-floor-of-use = floor won on
  }
  return out;
}
