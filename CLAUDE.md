# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Tower of Endless Motivation** — an original turn-based roguelite tower-climber. The game's full design contract lives in [DESIGN.md](DESIGN.md) — **read it before making creative or content changes**. Anything that affects zones, statuses, stances, rarity tiers, the merchant economy, or the endgame is a design-doc concern, not just a code concern.

## How to run

No build step. Phaser 3 is loaded from a CDN; source is native ES modules. Serve the project root with any static HTTP server (`python3 -m http.server 8000`, `npx serve`, etc.) and open `http://localhost:8000`. Browsers will reject `file://` because ES modules require `http(s)://`.

To wipe a save during testing, click **[R] erase save** on the title screen, or `localStorage.removeItem('tower_of_endless_motivation_v1')` in the dev console.

## Architecture

Two halves: a **data layer** that's pure JSON-ish objects + small helpers, and **Phaser scenes** that read from `Game.state` and route between each other.

### Data layer (`src/data/`)

- `gameState.js` — **`Game`** singleton. The authoritative model. `Game.state.meta` (persisted to localStorage across runs: coins, library of bought moves, deaths, Konami buffer) and `Game.state.run` (the current run: floor, knight HP/stance, loadout, run library, coins this run). All scenes mutate via `Game.startRun()` / `advanceFloor()` / `endRunDeath()` / `endRunVictory()` etc., never by writing `state` directly. `localStorage` write happens on every mutation.
- `zones.js` — the 6 tower zones, floor ranges, rarity pools, palettes, and (for King's Quarters) named rooms per floor. `zoneForFloor(n)` and `roomNameForFloor(n)` are the lookup functions.
- `rarity.js` — `RARITIES` array (7 tiers ending in `omega`), `RARITY_COLOR`, `DRAW_PRICE` for the merchant.
- `statuses.js` — `STATUSES` (Bleed/Stagger/Burn/Shield-Broken, applied to either combatant) and `STANCES` (knight-only: Aggressive/Defensive/Inspired/none). Both are data + numbers; BattleScene reads them.
- `moves.js` — every player move as a `{ name, rarity, usesPerFloor, desc, effect(ctx) }`. `effect` is a function that mutates combat state via the `ctx` helpers BattleScene provides (`dealDamage`, `applyStatus`, `setStance`, `heal`, `log`). This is where combo logic lives — `riposte` checks stance, `quick_step` sets a one-shot flag on the knight, etc. Add a new move by adding an entry; chests will pick it up automatically.
- `enemies.js` — bestiary. Each enemy has an `ai({ rng, turn })` that returns `{ name, damage, status?, log }`. Stone Keep is the only zone with content right now.

### Scenes (`src/scenes/`) — the flow

```
Boot → Title → Battle → Chest → Loadout → Battle → … → Death | Victory
                                                          ↑
                                       Title → Merchant → Title (between runs)
```

No overworld scene — the player goes from one fight to the next via Chest + Loadout. Each Battle opens with a brief floor banner.

- **BootScene** generates all sprite textures + multi-frame animations procedurally (48px knight, 40px enemies, idle/walk/attack frames each). Also bakes per-zone floor/wall tiles and FX textures (slash, spark, flame, blood, ring, shield, star, Zzz). No external assets — replace later by matching the texture/animation keys (e.g. `knight_idle`, `enemy_rat_attack`).
- **TitleScene** shows meta stats and routes to Battle (starts a run) or Merchant.
- **BattleScene** is turn-based, single enemy. Stone Keep rule: knight goes first. Each player move plays its own rich animation from `src/anim/moveAnimations.js` BEFORE applying the mechanical effect. Enemy attacks have their own animations keyed by AI move name. On win → Chest scene with +2 coins. On loss → DeathScene.
- **ChestScene** rolls **one** random move from the floor's zone rarity pool. Shows a card with Accept/Skip. Accept adds to `run.library`. Either way → LoadoutScene.
- **LoadoutScene** is the between-floor move swap. Click a library card then a slot to swap. Pressing climb advances the floor and starts the next Battle (or routes to Victory if floor 5 cleared — slice ends here).
- **MerchantScene** is between runs only. `Game.spendMetaCoins()` to buy a draw of 3 cards at a chosen rarity tier; the kept move enters `meta.library` and seeds future runs.
- **Death / Victory** are minimal end-of-run screens.

### Animation layer (`src/anim/`)

- `effects.js` — reusable primitives: `lungeForward`, `windup`, `slashArc`, `burst`, `ringPulse`, `shieldBubble`, `staggerStars`, `damagePopup`, `statusPopup`, `screenFlash`, `screenShake`, `shake`, `flash`, `wait`. Every one returns a Promise so animations can sequence via `await`.
- `moveAnimations.js` — one bespoke animation per move (`MOVE_ANIMS[moveKey]`) and per enemy AI move name (`ENEMY_ANIMS[name]`). Falls back to a `basic` animation for any move without an entry. New moves automatically work with the fallback; richer effects only require adding to `MOVE_ANIMS`.

### Key rules that span scenes

- **Min-floor-of-use:** every move entry carries a `minFloor` set to the floor it was won on (chest) or the rarity's base floor (merchant). LoadoutScene and BattleScene grey out moves where `run.floor < slot.minFloor`.
- **Move uses reset per floor:** `Game.advanceFloor()` re-reads each move's `usesPerFloor` and refills `usesLeft`. New moves equipped via LoadoutScene also start full.
- **Stances persist within a fight only.** `Game.advanceFloor()` resets stance to `'none'`.
- **Konami code (↑↑↓↓←→←→ B A) is entered IN the Throne Room** (floor 30) to summon the secret King boss. `Game.pushKonami(letter)` buffers input and returns `true` when matched. The Throne Room / floor 30 implementation is not built yet (vertical slice stops at floor 4) but the buffering helper is ready.

## Build target

Currently a vertical slice: **Stone Keep (floors 1–5) + merchant**. Floors 1–4 cycle through the four normals (shuffled per run); floor 5 is always the Captain. The slice ends in `VictoryScene` after floor 5 clears. Expanding to remaining zones means:
1. Add enemies to `enemies.js` per zone, generalize the floor → enemy selector (currently `pickStoneKeepEnemy` / `generateStoneKeepRunOrder`).
2. Add moves at the rarity tiers above uncommon — they will auto-flow through chests and the merchant. Add per-move animations to `MOVE_ANIMS` for the rich variant; otherwise they fall back to a basic slash.
3. Implement floor 31 Throne Room handling in BattleScene (Konami check on key input, secret King boss spawn).

## Working agreement

Per memory file `feedback-workflow.md`: **the user is the art director, Claude is the studio.** Pause for creative decisions — don't autonomously invent new zones, creatures, moves, mechanics, or art. Implementation details (file layout, helper functions, code style) can proceed without asking.

The game must remain original IP — Pokémon-style mechanics are fine, Pokémon names/creatures/terms are not (see `feedback-originality.md`).
