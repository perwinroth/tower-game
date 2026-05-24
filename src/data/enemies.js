// Stone Keep bestiary. Each enemy has an AI function that picks a move
// based on its mood, the knight's state, etc.

export const ENEMIES = {
  grumbling_rat: {
    name: 'Grumbling Rat',
    hp: 10, sprite: 'enemy_rat', color: 0x6a4a3a,
    flavor: ['"Hungry... so hungry."', '"You smell like dinner."', '"Mrrr."'],
    ai: ({ rng }) => ({
      name: 'Nibble', damage: 2,
      status: rng() < 0.25 ? 'bleed' : null,
      log: 'The rat nibbles you.',
    }),
  },
  yawning_guard: {
    name: 'Yawning Guard',
    hp: 17, sprite: 'enemy_guard', color: 0x8a8a6a,
    flavor: ['"...mmh? Oh."', '*yawns*', '"Could you keep it down?"'],
    ai: ({ rng }) => {
      if (rng() < 0.25) return { name: 'Yawn', damage: 0, log: 'The guard yawns. Nothing happens.' };
      return { name: 'Half-Hearted Swing', damage: 4, log: 'The guard swings, half-asleep.' };
    },
  },
  practice_dummy: {
    name: 'Awakened Practice Dummy',
    hp: 15, sprite: 'enemy_dummy', color: 0xc9a36a,
    flavor: ['"...years of this."', '"Every. Single. Knight."', 'It creaks ominously.'],
    immune: ['stagger'],
    ai: () => ({
      name: 'Sack-Punch', damage: 3, status: 'shieldBroken',
      log: 'The dummy thumps you with a straw fist.',
    }),
  },
  bellboy: {
    name: 'Bellboy of the Lower Stairs',
    hp: 13, sprite: 'enemy_bellboy', color: 0xddaa44,
    flavor: ['"Visitor approaching!"', '*RING RING RING*', '"Attention all floors!"'],
    ai: ({ rng }) => {
      if (rng() < 0.5) return { name: 'Ring the Bell', damage: 2, status: 'stagger', log: 'The bell rings. You wince.' };
      return { name: 'Hat-Swat', damage: 3, log: 'The bellboy swats with his cap.' };
    },
  },

  // Floor 4 boss
  captain: {
    name: 'Captain of Drowsy Guards',
    hp: 30, sprite: 'enemy_captain', color: 0xb04030,
    flavor: ['"Halt. Or don\'t. I\'m tired."', '"This used to mean something."', '"...one more."'],
    boss: true,
    ai: ({ rng, turn }) => {
      if (turn % 3 === 0) return { name: 'Wake Up Call', damage: 3, status: 'stagger', log: 'The captain claps loudly!' };
      return { name: 'Heavy Swing', damage: 6, log: 'The captain swings with weight.' };
    },
  },
};

// Stone Keep: floors 1-4 pick from the 4 normals (no repeats); floor 5 is the captain.
const STONE_KEEP_NORMALS = ['grumbling_rat', 'yawning_guard', 'practice_dummy', 'bellboy'];

export function generateStoneKeepRunOrder() {
  // Shuffle the 4 normals so each run sees them in fresh order on floors 1-4.
  const shuffled = [...STONE_KEEP_NORMALS].sort(() => Math.random() - 0.5);
  return [...shuffled, 'captain'];
}

export function pickStoneKeepEnemy(floor, runOrder) {
  if (runOrder && runOrder[floor - 1]) return runOrder[floor - 1];
  if (floor === 5) return 'captain';
  return STONE_KEEP_NORMALS[Math.floor(Math.random() * STONE_KEEP_NORMALS.length)];
}
