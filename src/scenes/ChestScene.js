// Post-battle chest: reveals TWO options from a mixed pool of:
//   - moves in meta.movePool that aren't already in your loadout, at this
//     zone's rarities.
//   - upgrades that aren't capped.
//
// Picking a MOVE: if you have an empty slot, it slides in. Otherwise the scene
// switches to a "replace which slot?" mode where you click a slot to overwrite.
// Picking an UPGRADE: applies immediately and goes to Loadout.

import { Game } from '../data/gameState.js';
import { MOVES, pickWeightedRarity } from '../data/moves.js';
import { UPGRADES, eligibleUpgrades, applyUpgrade } from '../data/upgrades.js';
import { RARITY_COLOR } from '../data/rarity.js';
import { zoneForFloor } from '../data/zones.js';

export class ChestScene extends Phaser.Scene {
  constructor() { super('Chest'); }

  create(data) {
    this.opened = false;
    this.decided = false;
    this.replaceMode = false;
    this.pendingMove = null;

    const W = this.scale.width, H = this.scale.height;
    this.floor = data.floor;
    const zone = zoneForFloor(this.floor);
    this.zone = zone;
    this.cameras.main.setBackgroundColor(this.toHex(zone.palette.bg));

    this.add.tileSprite(W / 2, 50, W, 100, `wall_${zone.key}`);
    this.add.tileSprite(W / 2, 144, W, 88, `floor_${zone.key}`);
    this.add.rectangle(W / 2, H / 2, W, H, 0, 0.45);

    this.add.text(W / 2, 16, 'A chest.', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 3, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(W / 2, 38, 'space / click to open', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#dddddd',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.offers = this.rollOffers();

    this.chest = this.add.sprite(W / 2, 130, 'chest').setScale(2);
    this.chest.setInteractive({ useHandCursor: true });
    this.chest.on('pointerdown', () => this.openChest());
    this.input.keyboard.once('keydown-SPACE', () => this.openChest());

    this.tweens.add({ targets: this.chest, y: 128, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  rollOffers() {
    const offers = [];
    const used = new Set();
    let safety = 50;
    while (offers.length < 2 && safety-- > 0) {
      const o = this.rollOne(used);
      if (!o) break;
      used.add(o.kind + ':' + o.key);
      offers.push(o);
    }
    return offers;
  }

  rollOne(used) {
    const rarity = pickWeightedRarity(this.zone.rarityWeights);
    const run = Game.state.run;
    const meta = Game.state.meta;

    // Moves in pool, at this rarity, not already in the loadout.
    const loadoutKeys = new Set(run.loadout.filter(Boolean).map((s) => s.moveKey));
    const movePool = meta.movePool.filter((k) => {
      if (loadoutKeys.has(k)) return false;
      if (used.has('move:' + k)) return false;
      const def = MOVES[k];
      return def && def.rarity === rarity;
    });

    const upgradePool = eligibleUpgrades(run).filter((k) => !used.has('upgrade:' + k));

    const choices = [
      ...movePool.map((k) => ({ kind: 'move', key: k, rarity })),
      ...upgradePool.map((k) => ({ kind: 'upgrade', key: k, rarity })),
    ];
    if (choices.length === 0) return null;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  openChest() {
    if (this.opened) return;
    this.opened = true;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const s = this.add.image(this.chest.x, this.chest.y, 'fx_spark').setTint(0xffd66a).setDepth(500);
      this.tweens.add({
        targets: s, x: this.chest.x + Math.cos(a) * 90, y: this.chest.y + Math.sin(a) * 60,
        alpha: 0, scale: 0.2, duration: 600, onComplete: () => s.destroy(),
      });
    }
    this.tweens.add({ targets: this.chest, y: this.chest.y - 8, duration: 220, yoyo: true });
    this.time.delayedCall(400, () => this.showCards());
  }

  showCards() {
    const W = this.scale.width, H = this.scale.height;
    this.add.rectangle(W / 2, H / 2, W, H, 0, 0.7).setDepth(900);

    if (this.offers.length === 0) {
      this.add.text(W / 2, H / 2 - 10, 'The chest is empty.', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#cccccc',
        stroke: '#000000', strokeThickness: 3,
      }).setOrigin(0.5).setDepth(902);
      this.add.text(W / 2, H / 2 + 14, 'You have everything available right now.', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#999999',
      }).setOrigin(0.5).setDepth(902);
      this.add.text(W / 2, H - 30, '[S] continue', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffd66a', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(902);
      this.input.keyboard.once('keydown-S', () => this.skip());
      this.input.keyboard.once('keydown-SPACE', () => this.skip());
      return;
    }

    const cardW = 200, cardH = 200;
    const gap = 24;
    const totalW = this.offers.length * cardW + (this.offers.length - 1) * gap;
    const startX = (W - totalW) / 2;

    this.offerCards = [];
    this.offers.forEach((offer, i) => {
      const cx = startX + i * (cardW + gap) + cardW / 2;
      const cy = H / 2 - 12;
      this.offerCards.push(this.drawCard(cx, cy, cardW, cardH, offer, i));
    });

    const promptY = H - 22;
    this.add.text(W / 2 - 90, promptY, '[1/2] PICK', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#55ff88', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(902);
    const skipBtn = this.add.text(W / 2 + 90, promptY, '[S] SKIP', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ff7777', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(902);
    skipBtn.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.skip());
    this.input.keyboard.once('keydown-S', () => this.skip());
    this.input.keyboard.on('keydown', this.handleKey, this);
  }

  handleKey(ev) {
    if (this.decided) return;
    if (this.replaceMode) {
      const idx = ['1', '2', '3', '4'].indexOf(ev.key);
      if (idx >= 0) this.confirmReplace(idx);
      if (ev.key === 'Escape') this.cancelReplace();
      return;
    }
    if (ev.key === '1' && this.offers[0]) this.pick(0);
    if (ev.key === '2' && this.offers[1]) this.pick(1);
  }

  drawCard(cx, cy, cardW, cardH, offer, idx) {
    const color = RARITY_COLOR[offer.rarity];
    const isMove = offer.kind === 'move';
    const def = isMove ? MOVES[offer.key] : UPGRADES[offer.key];

    const card = this.add.rectangle(cx, cy, cardW, cardH, 0x141014)
      .setStrokeStyle(3, color).setDepth(901).setScale(0.4).setAlpha(0);

    const kindTag = this.add.text(cx, cy - cardH / 2 + 8, isMove ? 'MOVE' : 'UPGRADE', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '14px', color: '#888888', fontStyle: 'bold',
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);

    const name = this.add.text(cx, cy - cardH / 2 + 22, def.name, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#ffffff',
      align: 'center', wordWrap: { width: cardW - 20 },
      stroke: '#000000', strokeThickness: 3, fontStyle: 'bold',
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);

    const rarity = this.add.text(cx, cy - cardH / 2 + 54, offer.rarity.toUpperCase(), {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: this.toHex(color), fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);

    const descText = isMove ? def.desc : def.desc(offer.rarity);
    const desc = this.add.text(cx, cy - cardH / 2 + 76, descText, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#dddddd',
      align: 'center', wordWrap: { width: cardW - 20 }, lineSpacing: 3,
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);

    let foot;
    if (isMove) foot = `${def.usesPerFloor} uses / floor · unlocks F${this.floor}`;
    else foot = `owned ${Game.state.run.upgrades?.counts?.[offer.key] || 0}/${UPGRADES[offer.key].cap}`;
    const footT = this.add.text(cx, cy + cardH / 2 - 28, foot, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#ffd66a',
    }).setOrigin(0.5, 0).setDepth(902).setAlpha(0);

    const keyHint = this.add.text(cx - cardW / 2 + 10, cy - cardH / 2 + 8, String(idx + 1), {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '19px', color: '#ffd66a', fontStyle: 'bold',
    }).setDepth(902).setAlpha(0);

    this.tweens.add({ targets: card, scale: 1, alpha: 1, duration: 280, ease: 'Back.easeOut', delay: idx * 80 });
    this.tweens.add({ targets: [kindTag, name, rarity, desc, footT, keyHint], alpha: 1, duration: 200, delay: 200 + idx * 80 });

    card.setInteractive({ useHandCursor: true })
      .on('pointerover', () => card.setFillStyle(0x1f1820))
      .on('pointerout', () => card.setFillStyle(0x141014))
      .on('pointerdown', () => this.pick(idx));

    return { card, all: [card, kindTag, name, rarity, desc, footT, keyHint] };
  }

  pick(idx) {
    if (this.decided || this.replaceMode) return;
    const offer = this.offers[idx];

    if (offer.kind === 'upgrade') {
      this.decided = true;
      applyUpgrade(Game.state.run, offer.key, offer.rarity);
      this.scene.start('Loadout', { pickedUpgrade: offer.key });
      return;
    }

    // Move pick: try to equip into an empty slot.
    const result = Game.tryEquipMove(offer.key, this.floor);
    if (!result.needsReplace) {
      this.decided = true;
      this.scene.start('Loadout', { pickedMove: offer.key });
      return;
    }

    // Loadout full — enter replace mode.
    this.pendingMove = result.slot;
    this.enterReplaceMode(offer);
  }

  enterReplaceMode(offer) {
    this.replaceMode = true;
    const W = this.scale.width, H = this.scale.height;
    const def = MOVES[offer.key];
    const color = RARITY_COLOR[offer.rarity];

    // Fade out the original offer cards a bit
    this.offerCards.forEach((c) => c.all.forEach((o) => o.setAlpha(0.25)));

    this.replaceUi = [];
    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0, 0.55).setDepth(1000);
    const title = this.add.text(W / 2, 50, `Replace which slot with ${def.name}?`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '19px', color: this.toHex(color),
      stroke: '#000000', strokeThickness: 3, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(1001);
    const hint = this.add.text(W / 2, 70, 'click a slot · 1-4 keys · ESC to cancel', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#cccccc',
    }).setOrigin(0.5).setDepth(1001);
    this.replaceUi.push(overlay, title, hint);

    const slots = Game.state.run.loadout;
    const slotW = (W - 80) / 4, gap = (W - 80 - slotW * 4) / 3;
    const startX = 40;
    const sy = 110;
    slots.forEach((s, i) => {
      const x = startX + i * (slotW + gap);
      const m = MOVES[s.moveKey];
      const c = RARITY_COLOR[m.rarity];
      const bg = this.add.rectangle(x + slotW / 2, sy + 50, slotW, 100, 0x141014)
        .setStrokeStyle(3, c).setDepth(1001);
      // Key badge in top-left corner so the number can't sit on top of the name
      const badge = this.add.rectangle(x + 14, sy + 14, 22, 18, 0x0a0810).setStrokeStyle(1, c).setDepth(1002);
      const num = this.add.text(x + 14, sy + 14, String(i + 1), {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '18px', color: '#ffd66a', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(1003);
      const nm = this.add.text(x + slotW / 2, sy + 30, m.name, {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffffff', align: 'center',
        wordWrap: { width: slotW - 12 }, fontStyle: 'bold',
      }).setOrigin(0.5, 0).setDepth(1002);
      const ds = this.add.text(x + slotW / 2, sy + 56, m.desc, {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '13px', color: '#cccccc', align: 'center',
        wordWrap: { width: slotW - 12 }, lineSpacing: 1,
      }).setOrigin(0.5, 0).setDepth(1002);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setFillStyle(0x2a2030));
      bg.on('pointerout', () => bg.setFillStyle(0x141014));
      bg.on('pointerdown', () => this.confirmReplace(i));
      this.replaceUi.push(bg, badge, num, nm, ds);
    });

    const cancel = this.add.text(W / 2, H - 18, '[ESC] keep current loadout, skip this card', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#ff7777',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(1001);
    cancel.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cancelReplace());
    this.replaceUi.push(cancel);
  }

  confirmReplace(slotIndex) {
    if (!this.replaceMode || this.decided) return;
    this.decided = true;
    Game.replaceLoadoutSlot(slotIndex, this.pendingMove);
    this.scene.start('Loadout', { pickedMove: this.pendingMove.moveKey });
  }

  cancelReplace() {
    if (!this.replaceMode || this.decided) return;
    this.decided = true;
    this.scene.start('Loadout', {});
  }

  skip() {
    if (this.decided) return; this.decided = true;
    this.scene.start('Loadout', {});
  }

  toHex(n) { return '#' + n.toString(16).padStart(6, '0'); }
}
