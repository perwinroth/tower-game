// Status effects applied to combatants (knight or enemy). Effects tick at the
// end of the carrier's turn. Battle logic in BattleScene applies and ticks them.

export const STATUSES = {
  bleed: {
    name: 'Bleed', color: 0xcc3344,
    tickDamage: 2,      // damage at end of carrier turn
    duration: 3,        // turns
    stacks: true,       // duration extends when reapplied
  },
  stagger: {
    name: 'Stagger', color: 0xeeaa22,
    tickDamage: 0,
    duration: 2,        // tick decrements to 1 → skip check fires → next tick clears
    skipsTurn: true,
    stacks: false,
  },
  burn: {
    name: 'Burn', color: 0xff5522,
    tickDamage: 3,
    duration: 2,
    stacks: false,      // reapply refreshes
  },
  shieldBroken: {
    name: 'Shield-Broken', color: 0x99ffff,
    tickDamage: 0,
    duration: 2,
    damageTakenMult: 1.5,  // +50% damage taken
    stacks: false,
  },
};

// Stances are knight-only and persist between turns until changed.
export const STANCES = {
  none: {
    name: 'Neutral',
    damageDealtMult: 1.0,
    damageTakenMult: 1.0,
    color: 0xcccccc,
  },
  aggressive: {
    name: 'Aggressive',
    damageDealtMult: 1.25,
    damageTakenMult: 1.15,
    color: 0xff5544,
  },
  defensive: {
    name: 'Defensive',
    damageDealtMult: 0.85,
    damageTakenMult: 0.70,
    color: 0x4488ff,
    enablesRiposte: true,
  },
  inspired: {
    name: 'Inspired',
    damageDealtMult: 1.0,
    damageTakenMult: 1.0,
    color: 0xffdd66,
    bonusPerStatusStack: 1, // +1 dmg per status currently on target
  },
};
