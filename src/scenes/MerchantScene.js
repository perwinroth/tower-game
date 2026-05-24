// Wandering merchant at the tower base. One button: buy a draw. The draw
// pulls one random move from any move definition NOT yet in meta.movePool,
// at a rarity the player has unlocked. Adds it to the pool.

import { Game } from '../data/gameState.js';
import { MOVES } from '../data/moves.js';
import { RARITY_COLOR } from '../data/rarity.js';

const DRAW_PRICE = 20;  // flat cost per draw; can be tuned later

export class MerchantScene extends Phaser.Scene {
  constructor() { super('Merchant'); }

  create() {
    this.busy = false;
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor('#0e0a14');

    // Smaller merchant portrait tucked into the top-left so the title /
    // coin / status labels can sit in the middle without colliding.
    this.add.image(56, 110, 'merchant').setScale(2.5);

    this.add.text(W / 2, 14, 'THE WANDERING MERCHANT', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '19px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 3, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(W / 2, 34, '"Coin. Move. Honest trade."', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#aaaaaa',
    }).setOrigin(0.5);

    this.coinsLabel = this.add.text(W / 2, 56, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.refreshCoins();

    this.unlockedLabel = this.add.text(W / 2, 78, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.poolLabel = this.add.text(W / 2, 94, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#cccccc',
    }).setOrigin(0.5);
    this.refreshStatus();

    this.buyBtn = this.add.rectangle(W / 2, 156, 400, 64, 0x1f1820).setStrokeStyle(3, 0xffd66a);
    this.buyText = this.add.text(W / 2, 142, `BUY A DRAW`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '18px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);
    this.buyCost = this.add.text(W / 2, 168, `${DRAW_PRICE} coin · random move from any unlocked rarity`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#dddddd',
      align: 'center', wordWrap: { width: 380 },
    }).setOrigin(0.5);
    this.buyBtn.setInteractive({ useHandCursor: true });
    this.buyBtn.on('pointerover', () => this.buyBtn.setFillStyle(0x2a2030));
    this.buyBtn.on('pointerout', () => this.buyBtn.setFillStyle(0x1f1820));
    this.buyBtn.on('pointerdown', () => this.buyDraw());

    this.input.keyboard.once('keydown-B', () => this.buyDraw());

    this.add.text(W / 2, H - 16, '[ESC] leave', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#cccccc',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.input.keyboard.once('keydown-ESC', () => this.scene.start('Title'));
  }

  refreshCoins() {
    this.coinsLabel.setText(`you have ${Game.state.meta.coins} coin`);
  }

  refreshStatus() {
    const unlocked = Game.state.meta.unlockedRarities;
    const colored = unlocked.map((r) => `[${r}]`).join(' ');
    this.unlockedLabel.setText(`unlocked rarities: ${colored}`).setColor('#dddddd');
    this.poolLabel.setText(`current pool: ${Game.state.meta.movePool.length} moves`);
  }

  // Returns the keys of moves the player could potentially buy (not in pool,
  // at an unlocked rarity).
  availableForPurchase() {
    const pool = new Set(Game.state.meta.movePool);
    const unlocked = new Set(Game.state.meta.unlockedRarities);
    return Object.entries(MOVES)
      .filter(([k, m]) => !pool.has(k) && unlocked.has(m.rarity))
      .map(([k]) => k);
  }

  buyDraw() {
    if (this.busy) return;
    const available = this.availableForPurchase();
    if (available.length === 0) {
      this.flashMessage('The merchant has nothing new for you right now.', '#ff7777');
      return;
    }
    if (Game.state.meta.coins < DRAW_PRICE) {
      this.flashMessage('Not enough coin.', '#ff7777');
      return;
    }
    if (!Game.spendMetaCoins(DRAW_PRICE)) return;

    const moveKey = available[Math.floor(Math.random() * available.length)];
    Game.addToMovePool(moveKey);
    this.busy = true;
    this.refreshCoins();
    this.refreshStatus();
    this.showReveal(moveKey);
  }

  showReveal(moveKey) {
    const move = MOVES[moveKey];
    const W = this.scale.width, H = this.scale.height;
    const color = RARITY_COLOR[move.rarity];

    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0, 0.7).setDepth(900);
    const cardW = 260, cardH = 180;
    const cx = W / 2, cy = H / 2;
    const card = this.add.rectangle(cx, cy, cardW, cardH, 0x141014)
      .setStrokeStyle(3, color).setDepth(901).setScale(0.3).setAlpha(0);
    const banner = this.add.text(cx, cy - cardH / 2 - 14, 'NEW MOVE UNLOCKED', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(902).setAlpha(0);
    const name = this.add.text(cx, cy - cardH / 2 + 16, move.name, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '20px', color: '#ffffff', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
      align: 'center', wordWrap: { width: cardW - 20 },
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);
    const rarity = this.add.text(cx, cy - cardH / 2 + 52, move.rarity.toUpperCase(), {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: this.toHex(color), fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);
    const desc = this.add.text(cx, cy - cardH / 2 + 78, move.desc, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#dddddd', align: 'center',
      wordWrap: { width: cardW - 20 }, lineSpacing: 3,
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);
    const foot = this.add.text(cx, cy + cardH / 2 + 16, 'added to your pool · click anywhere', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(902).setAlpha(0);

    // Sparkle burst around the card
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const sp = this.add.image(cx, cy, 'fx_spark').setTint(color).setDepth(900);
      this.tweens.add({
        targets: sp, x: cx + Math.cos(a) * 140, y: cy + Math.sin(a) * 100,
        alpha: 0, scale: 0.2, duration: 700, delay: 120, onComplete: () => sp.destroy(),
      });
    }

    this.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 320, ease: 'Back.easeOut' });
    this.tweens.add({ targets: [banner, name, rarity, desc, foot], alpha: 1, duration: 220, delay: 220 });

    const close = () => {
      overlay.destroy(); card.destroy(); banner.destroy(); name.destroy(); rarity.destroy(); desc.destroy(); foot.destroy();
      this.busy = false;
    };
    overlay.setInteractive().on('pointerdown', close);
    this.input.keyboard.once('keydown-SPACE', close);
    this.input.keyboard.once('keydown-ENTER', close);
  }

  flashMessage(text, color = '#ffffff') {
    const W = this.scale.width;
    const t = this.add.text(W / 2, 200, text, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color,
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.tweens.add({ targets: t, alpha: 0, y: 192, duration: 1200, delay: 500, onComplete: () => t.destroy() });
  }

  toHex(n) { return '#' + n.toString(16).padStart(6, '0'); }
}
