// Between-floor screen: shows the knight's 4 loadout slots and owned upgrades.
// No library/inventory anymore — chest moves are equipped directly.
// [ENTER] climbs to the next fight (or ends the slice on floor 5).

import { Game } from '../data/gameState.js';
import { MOVES } from '../data/moves.js';
import { UPGRADES } from '../data/upgrades.js';
import { RARITY_COLOR } from '../data/rarity.js';

export class LoadoutScene extends Phaser.Scene {
  constructor() { super('Loadout'); }

  create(data = {}) {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor('#0a0810');

    this.add.text(W / 2, 8, 'NEXT FLOOR', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 3, fontStyle: 'bold',
    }).setOrigin(0.5);

    const run = Game.state.run;
    const subtitle = data.pickedMove
      ? `equipped ${MOVES[data.pickedMove]?.name || 'new move'}`
      : data.pickedUpgrade
        ? `gained ${UPGRADES[data.pickedUpgrade]?.name || 'upgrade'}`
        : `floor ${run.floor + 1} awaits`;
    this.add.text(W / 2, 30, subtitle, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#cccccc',
    }).setOrigin(0.5);

    this.renderLoadout();
    this.renderUpgrades();
    this.renderClimb();

    this.input.keyboard.on('keydown-ENTER', () => this.climb());
    this.input.keyboard.on('keydown-SPACE', () => this.climb());
  }

  renderLoadout() {
    const W = this.scale.width;
    const run = Game.state.run;

    this.add.text(16, 56, 'LOADOUT', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffffff', fontStyle: 'bold',
    });

    const slotW = (W - 48) / 4;
    const gap = 8;
    const slotH = 120;
    const startX = 16;
    const sy = 76;

    for (let i = 0; i < 4; i++) {
      const slot = run.loadout[i];
      const x = startX + i * (slotW + gap);
      this.drawSlotCard(x, sy, slotW, slotH, slot, i);
    }
  }

  drawSlotCard(x, y, w, h, entry, slotIdx) {
    if (!entry) {
      this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x18141c).setStrokeStyle(2, 0x444444);
      // Key badge top-left, even for empty slots (visual consistency)
      this.add.rectangle(x + 14, y + 14, 22, 18, 0x0a0810).setStrokeStyle(1, 0x444444);
      this.add.text(x + 14, y + 14, String(slotIdx + 1), {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '18px', color: '#666666', fontStyle: 'bold',
      }).setOrigin(0.5);
      this.add.text(x + w / 2, y + h / 2 + 4, 'empty', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#555555',
      }).setOrigin(0.5);
      return;
    }
    const move = MOVES[entry.moveKey];
    const color = RARITY_COLOR[move.rarity];
    this.add.rectangle(x + w / 2, y + h / 2, w, h, 0x141014).setStrokeStyle(2, color);
    // Key badge in top-left corner — separated from the centered name below
    this.add.rectangle(x + 14, y + 14, 22, 18, 0x0a0810).setStrokeStyle(1, color);
    this.add.text(x + 14, y + 14, String(slotIdx + 1), {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '18px', color: '#ffd66a', fontStyle: 'bold',
    }).setOrigin(0.5);
    // Name sits BELOW the badge row to avoid horizontal collision
    this.add.text(x + w / 2, y + 30, move.name, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '18px', color: '#ffffff',
      align: 'center', wordWrap: { width: w - 12 }, fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5, 0);
    this.add.text(x + w / 2, y + 54, move.rarity.toUpperCase(), {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '14px', color: this.toHex(color), fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.add.text(x + w / 2, y + 70, move.desc, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '14px', color: '#cccccc',
      align: 'center', wordWrap: { width: w - 12 }, lineSpacing: 1,
    }).setOrigin(0.5, 0);
    this.add.text(x + w / 2, y + h - 14, `F${entry.minFloor} · ${move.usesPerFloor} uses`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '14px', color: '#ffd66a', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
  }

  renderUpgrades() {
    const W = this.scale.width;
    const run = Game.state.run;
    const counts = run.upgrades?.counts || {};
    const owned = Object.entries(counts).filter(([, c]) => c > 0);

    const y = 212;
    this.add.text(16, y, 'STATUS', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffffff', fontStyle: 'bold',
    });
    this.add.text(16, y + 18, `HP ${run.knight.hp}/${run.knight.maxHp}`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#55ff88', fontStyle: 'bold',
    });
    this.add.text(16, y + 34, `coin (run) ${run.coinsThisRun}   ·   coin (bank) ${Game.state.meta.coins}`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#ffd66a',
    });

    if (owned.length > 0) {
      this.add.text(16, y + 52, 'UPGRADES', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#ffffff', fontStyle: 'bold',
      });
      let lineX = 110, lineY = y + 52;
      for (const [key, c] of owned) {
        const u = UPGRADES[key];
        const t = this.add.text(lineX, lineY, `${u.name}×${c}`, {
          fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#55ff88',
        });
        lineX += t.width + 14;
        if (lineX > W - 100) { lineX = 110; lineY += 14; }
      }
    }
  }

  renderClimb() {
    const W = this.scale.width;
    const run = Game.state.run;
    const last = run.floor >= 5;
    const label = last ? '[ENTER] sit on the throne' : '[ENTER] CLIMB';
    const btn = this.add.text(W / 2, this.scale.height - 14, label, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '19px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);
    btn.setInteractive({ useHandCursor: true });
    btn.on('pointerdown', () => this.climb());
  }

  climb() {
    const run = Game.state.run;
    while (run.loadout.length < 4) run.loadout.push(null);
    Game.setLoadout(run.loadout);

    if (run.floor >= 5) {
      Game.endRunVictory();
      this.scene.start('Victory');
      return;
    }

    Game.advanceFloor();
    this.scene.start('Battle');
  }

  toHex(n) { return '#' + n.toString(16).padStart(6, '0'); }
}
