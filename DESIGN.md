# Tower of Endless Motivation — Design Doc

> A turn-based, roguelite tower-climber in Phaser 3. Original IP, mechanically inspired by Pokémon (turn-based, status effects, type/combo system) but with a solo medieval knight, room-by-room floors, and a stance-based combo system.

## Premise
An average medieval everyman wants to be a knight. He climbs a mythological, very tall tower. At the top, *endless motivation* is granted — but only to whoever sits on the throne.

## Tone & visual style
- **Playful and weird**, but **no fourth-wall breaks**.
- Pixel art, Celeste-style: atmospheric lighting, expressive small sprites, mood-driven palettes.
- **Shifting palettes per floor zone** — each zone has its own mood and color identity.

## The tower (6 zones, 30 floors + secret)

| Floors | Zone | Rarity pool | Vibe |
|---|---|---|---|
| 1–5 | **Stone Keep** | Common + Uncommon | Damp tower base. Rats, training dummies awoken, drowsy guards. |
| 6–10 | **The Library That Forgot Itself** | Rare | Dusty halls of books and statues. Pages drift. Knowledge slips. |
| 11–15 | **The Kitchen** | Epic | Enormous cookware (without the giant). Hanging cleavers. Bread smell. |
| 16–20 | **Hall of Old Knights** | Mythic | Empty armors that never sat down. Banners of forgotten houses. |
| 21–25 | **Garden of Hours** | Legendary | Overgrown clocks. Time-warped plants. Sunlight twists. |
| 26–31 | **King's Quarters** | **Omega** | 26 Antechamber · 27 Ball Room · 28 Sleeping Quarters · 29 King's Bathroom · 30 Treasury · 31 Throne Room |

**Ending (canonical):** Sit on the empty throne in Floor 30. The motivation IS the crown. You become the new king.

**Secret ending:** Enter the Konami code (↑↑↓↓←→←→ B A) inside the Throne Room to summon the actual King as a hidden boss fight.

## Core loop
1. **Floor = one fight.** Battle scene opens with a floor banner, then turn-based combat begins. No walking, no overworld.
2. **Full HP at the start of every fight.** No grinding HP between floors — every fight is fresh.
3. **Win → chest.** Chest reveals **two** options from a mixed pool of moves and upgrades. Pick one or Skip.
4. **No library, only 4 loadout slots.** The knight has exactly 4 move slots. Picking a move from a chest auto-fills an empty slot; if all 4 are taken, the chest asks which one to overwrite (and the overwritten move is gone from this run).
5. **No move repeats in chests** = chests never offer a move that's currently in your loadout. If you overwrite a move, it becomes eligible to appear again.
6. **Upgrades can repeat** — each one has a per-run cap (Iron Lung 5, Sharpened Blade 4, Thick Skin 3, Second Wind 2, Lucky Strike 5, Phoenix Feather 1). Upgrades stay even when their effects already apply.
7. **Move uses reset every floor.** Each move has a uses-per-floor limit (with `+1 per Second Wind owned`). Ration inside a fight; refill on climb.
8. **Climb. Repeat.** Pressing climb starts the next Battle directly.
9. **Die → back to floor 1.** Lose moves and upgrades. Keep coins. Spend coins at the wandering merchant at the tower base for new moves to seed future runs.

## Meta progression: the chest pool

- At first launch, **6 random commons** seed the player's chest **pool** (`meta.movePool`). Starter moves (Wooden Strike, Lunge) are NOT in the pool — they're equipped at run start.
- Chests in zone X roll from `meta.movePool ∩ zone X rarities ∩ not-currently-in-loadout`. A small pool means low-variety runs.
- The **merchant** at the tower base sells one product: a **draw** (20 coin, flat) that adds one random move to the pool. The draw picks from any defined move *not yet in the pool* at a rarity you've **unlocked**.
- **Rarity unlocks** trigger when you clear a zone's last floor:
  - Common AND Uncommon are unlocked from start (since Stone Keep itself draws both).
  - Beating floor 10 (Library) unlocks Rare.
  - Beating floor 15 (Kitchen) unlocks Epic. Etc.
- The pool persists across runs; once a move is unlocked it's available for chests forever.

## Upgrades

Stat boosts that show up in chests next to moves. Common-tier numbers shown; rarity scales linearly Common→Epic (×1, ×1.25, ×1.5, ×1.75). **Mythic / Legendary / Omega keep Epic-tier numbers but each add a unique side perk** (perks designed when those zones are built — not implemented in the Stone Keep slice).

| Upgrade | Common effect | Cap |
|---|---|---|
| **Iron Lung** | +4 max HP (heals 4 immediately too) | 5 |
| **Sharpened Blade** | +15% damage dealt | 4 |
| **Thick Skin** | −15% damage taken (caps at 95% reduction) | 3 |
| **Second Wind** | +1 use/floor on every move | 2 |
| **Lucky Strike** | +15% crit chance (crit = ×2 damage) | 5 |
| **Phoenix Feather** | Survive at 1 HP once per fight (per copy, but capped at 1) | 1 |

## Visuals
- Sprites are detailed pixel art: **48px** knight, **40px** enemies, multi-frame (idle / walk / attack).
- **Each move has a unique animation pass** — sword arc colors, particle bursts, screen shake, sprite tweens. Reusable primitives live in `src/anim/effects.js`; per-move animations in `src/anim/moveAnimations.js`.

## Move system
- Every move has: **name, damage, status applied (optional), stance interaction (optional), uses-per-floor, rarity, min-floor-of-use**.
- **Min-floor-of-use** is determined by the floor on which the move was won (e.g., a Parry won on floor 7 is usable from floor 7 onward).
- **Rarities:** Common → Uncommon → Rare → Epic → Mythic → Legendary → **Omega**.
- Each zone draws from its rarity pool. Stone Keep is special: draws from BOTH common and uncommon.

## Statuses (applied to enemies)
*(Names locked, numbers tunable)*
- **Bleed** — damage over time, stacks duration.
- **Stagger** — target loses next turn, doesn't stack.
- **Burn** — damage over time, shorter duration than bleed.
- **Shield-Broken** — target takes +50% damage for 2 turns.

## Stances (picked BEFORE each fight, locked for the duration)

After the cinematic intro a stance-pick overlay shows the upcoming enemy and four options. The chosen stance is locked for the entire fight — moves no longer change it mid-combat. Picking a stance is the player's strategic commitment based on what they're about to face.

- **Neutral** — baseline. No buffs, no penalties.
- **Aggressive** — +25% damage dealt, +15% damage taken. Best vs squishy enemies.
- **Defensive** — −30% damage taken, −15% dealt. Enables Riposte (which fizzles in other stances). Best vs bosses.
- **Inspired** — combo moves do +1 damage per status stack on target. Status moves apply +1 turn. Best for stacking + amplifying.

## Combo principles
- Status interactions: e.g., any attack on a Shield-Broken target gets +50%; attacks on Burning targets get +1 dmg per remaining Burn turn.
- Stance interactions: e.g., Riposte does massive damage only when in Defensive.
- Inspired amplifies status payoffs.

## Roguelite meta-progression
- **Coins** earned per run: 2 per floor cleared + bonuses for combos.
- **Wandering merchant** at the tower base between runs.
  - Pay coins for a *draw*: 3 random moves at a chosen rarity, keep 1.
  - The won move enters a permanent **library** the knight starts future runs with.

## Knight design
- Starts in **plain tunic + wooden sword**. No armor.
- Armor pieces are earned/found as he climbs — visual progression of becoming a knight.

## Stone Keep vertical slice (first build target)

### Bestiary
- **Grumbling Rat** (8 HP) — *Nibble*: 2 dmg + 25% Bleed.
- **Yawning Guard** (14 HP) — *Half-Hearted Swing*: 4 dmg. Sometimes skips turn from drowsiness.
- **Practice Dummy (Awakened)** (12 HP) — *Sack-Punch*: 3 dmg + Shield-Broken. Immune to Stagger.
- **Bellboy of the Lower Stairs** (10 HP) — *Ring the Bell*: 2 dmg + Stagger.
- **Captain of Drowsy Guards** (Floor 5 boss, 22 HP) — *Heavy Swing*: 6 dmg. *Wake Up Call*: 3 dmg + Stagger.

Floor 1–4 picks each of the four normals once (shuffled per run); floor 5 is always the Captain.

### Move pool — Commons
| Move | Effect | Uses/floor |
|---|---|---|
| **Wooden Strike** *(starter)* | 3 dmg | 5 |
| **Lunge** *(starter)* | 5 dmg | 3 |
| **Brace** | Heal 3 HP | 3 |
| **Cut** | 2 dmg + Bleed | 4 |
| **Bash** | 3 dmg + Stagger | 2 |
| **Inspect** | Apply Shield-Broken | 3 |
| **Spit Fire** | 2 dmg + Burn | 2 |
| **Catch Breath** | Heal 4 | 2 |

### Move pool — Uncommons (Stone Keep)
| Move | Effect | Uses/floor |
|---|---|---|
| **Riposte** | 7 dmg if you're in Defensive stance; fizzles otherwise. | 2 |
| **Battle Cry** | Apply Bleed AND Stagger to enemy. | 2 |
| **Heavy Swing** | 7 dmg. Can't use while in Defensive stance. | 1 |
| **Quick Step** | 1 dmg + next attack auto-crits if target Staggered | 3 |

### Combat scale
- Knight HP 20. Enemy HP 8–14. Boss 22.
- Most moves do 2–5 damage. Typical fight: 4–6 turns.
- Knight always goes first in Stone Keep. Later zones introduce speed differences.

### Merchant economy
- Coins earned: 2/floor + combo bonuses.
- Draw prices: Common 10, Uncommon 25, Rare 60, Epic 150, Mythic 350, Legendary 800, Omega 2000.
