// Seven rarity tiers, lowest to highest.
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'mythic', 'legendary', 'omega'];

export const RARITY_COLOR = {
  common:    0xbbbbbb,
  uncommon:  0x55cc55,
  rare:      0x3399ff,
  epic:      0xaa55ee,
  mythic:    0xff66aa,
  legendary: 0xffaa22,
  omega:     0xff3344,
};

// Draw prices for the merchant card-draw between runs (3 cards, keep 1).
export const DRAW_PRICE = {
  common: 10, uncommon: 25, rare: 60, epic: 150,
  mythic: 350, legendary: 800, omega: 2000,
};
