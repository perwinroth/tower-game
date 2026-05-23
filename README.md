# Tower of Endless Motivation

An original turn-based roguelite tower-climber. A medieval everyman climbs a mythological tower to reach the source of endless motivation. Mechanics inspired by classic JRPG combat, but solo-hero, room-by-room.

## Run it locally

This project has no build step. It loads Phaser 3 from a CDN and uses native ES modules. You just need a static HTTP server (browsers refuse to load ES modules from `file://`).

From the project root:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Any static server works (`npx serve`, `php -S localhost:8000`, VS Code Live Server, etc).

## Controls

- **Tower (overworld):** arrow keys / WASD to move. Walk into the enemy to start combat. Press **E** at the chest. After picking a card, you'll see the loadout screen — press **ENTER** to climb.
- **Battle:** click a move card, or press **1–4**.
- **Loadout:** click a library move, then click a slot to swap. Press **ENTER** to climb.
- **Title:** **ENTER** to start, **M** for the merchant, **R** to erase save.

## Current state (vertical slice)

Only the **Stone Keep** (floors 1–4) is playable. The full design is spec'd in [DESIGN.md](DESIGN.md) — the remaining 5 zones, 26 floors, and 5+ rarity tiers of moves are TODO.

## Project structure

```
index.html                # entry
src/
  main.js                 # Phaser config + scene wiring
  scenes/
    BootScene.js          # generates all sprites procedurally
    TitleScene.js         # title screen
    TowerScene.js         # the floor — knight walks toward enemy
    BattleScene.js        # turn-based combat with stances + statuses
    ChestScene.js         # post-battle card pick (1 of 3)
    LoadoutScene.js       # between-floor move swap
    MerchantScene.js      # between-runs gambling shop
    DeathScene.js
    VictoryScene.js
  data/
    gameState.js          # persistent game state (localStorage)
    rarity.js             # rarity tiers and merchant prices
    zones.js              # 6 tower zones + palettes
    statuses.js           # Bleed/Stagger/Burn/Shield-Broken + stances
    moves.js              # all player moves with effect functions
    enemies.js            # Stone Keep bestiary + AI
```

See [DESIGN.md](DESIGN.md) for the full game design.
