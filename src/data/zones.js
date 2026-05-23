// Tower zones. Each zone covers a floor range and pulls chest drops from a
// rarity pool. Stone Keep is special: pulls from BOTH common and uncommon.

export const ZONES = [
  {
    key: 'stone_keep',
    name: 'Stone Keep',
    floorMin: 1, floorMax: 5,
    rarities: ['common', 'uncommon'],
    rarityWeights: { common: 4, uncommon: 1 },
    palette: { bg: 0x2c2018, floor: 0x4a3a2a, accent: 0xc97a3a, shadow: 0x14100c },
    vibe: 'Damp tower base. Rats, awakened dummies, drowsy guards.',
  },
  {
    key: 'library',
    name: 'The Library That Forgot Itself',
    floorMin: 6, floorMax: 10,
    rarities: ['rare'],
    rarityWeights: { rare: 1 },
    palette: { bg: 0x2a2418, floor: 0x5a4a2a, accent: 0xe6c46a, shadow: 0x14120a },
    vibe: 'Dusty halls of books and statues. Pages drift. Knowledge slips.',
  },
  {
    key: 'kitchen',
    name: 'The Kitchen',
    floorMin: 11, floorMax: 15,
    rarities: ['epic'],
    rarityWeights: { epic: 1 },
    palette: { bg: 0x3a1f10, floor: 0x6a3a20, accent: 0xff8a3a, shadow: 0x1a0e08 },
    vibe: 'Enormous cookware. Hanging cleavers. The smell of bread.',
  },
  {
    key: 'hall_of_knights',
    name: 'Hall of Old Knights',
    floorMin: 16, floorMax: 20,
    rarities: ['mythic'],
    rarityWeights: { mythic: 1 },
    palette: { bg: 0x10141c, floor: 0x2a3344, accent: 0xa83a3a, shadow: 0x080a10 },
    vibe: 'Empty armors that never sat down. Forgotten banners.',
  },
  {
    key: 'garden_of_hours',
    name: 'Garden of Hours',
    floorMin: 21, floorMax: 25,
    rarities: ['legendary'],
    rarityWeights: { legendary: 1 },
    palette: { bg: 0x1a1820, floor: 0x3a5530, accent: 0xb0a0e6, shadow: 0x0c0a14 },
    vibe: 'Overgrown clocks. Time-warped plants. Sunlight twists.',
  },
  {
    key: 'kings_quarters',
    name: "King's Quarters",
    floorMin: 26, floorMax: 31,
    rarities: ['omega'],
    rarityWeights: { omega: 1 },
    palette: { bg: 0x1a1410, floor: 0x4a3a2a, accent: 0xffd66a, shadow: 0x0c0808 },
    vibe: 'Rooms of the absent king. Throne room at the top.',
    rooms: [
      'Antechamber',          // 25
      'Ball Room',            // 26
      'Sleeping Quarters',    // 27
      "King's Bathroom",      // 28
      'Treasury',             // 29
      'Throne Room',          // 30
    ],
  },
];

export function zoneForFloor(floor) {
  return ZONES.find((z) => floor >= z.floorMin && floor <= z.floorMax) || ZONES[0];
}

export function roomNameForFloor(floor) {
  const z = zoneForFloor(floor);
  if (z.rooms) return z.rooms[floor - z.floorMin];
  return `${z.name} — Floor ${floor}`;
}
