// Turn-based combat. Knight (left) vs single enemy (right). Floor banner
// at start. Each move plays a rich custom animation before applying state.

import { Game } from '../data/gameState.js';
import { ENEMIES, generateStoneKeepRunOrder, pickStoneKeepEnemy } from '../data/enemies.js';
import { MOVES } from '../data/moves.js';
import { STATUSES, STANCES } from '../data/statuses.js';
import { zoneForFloor, roomNameForFloor } from '../data/zones.js';
import { getMoveAnim, getEnemyAnim } from '../anim/moveAnimations.js';
import { damagePopup, statusPopup, screenFlash, wait, flash, ringPulse, shake } from '../anim/effects.js';

export class BattleScene extends Phaser.Scene {
  constructor() { super('Battle'); }

  create(data = {}) {
    const run = Game.state.run;

    // Lazy-init the Stone Keep enemy order for this run
    if (!run.runOrder) run.runOrder = generateStoneKeepRunOrder();
    const enemyKey = data.enemyKey || pickStoneKeepEnemy(run.floor, run.runOrder);
    this.enemyKey = enemyKey;
    const e = ENEMIES[enemyKey];

    this.knight = run.knight;
    this.knight.hp = this.knight.maxHp;  // Full HP at the start of every floor
    this.knight.statuses = {};
    this.knight.stance = 'none';
    this.enemy = { hp: e.hp, maxHp: e.hp, statuses: {}, data: e };
    this.turn = 0;
    this.log = [];
    this.zone = zoneForFloor(run.floor);
    // Phoenix Feather charges available this fight
    this.phoenixLeft = run.upgrades?.phoenix || 0;

    this.buildBackdrop();
    this.buildSprites();
    this.buildHud();
    this.refresh();

    this.appendLog(`A wild ${e.name} appears.`);
    this.appendLog(e.flavor[Math.floor(Math.random() * e.flavor.length)]);

    this.showFloorBanner(() => this.showStancePick(() => this.promptKnight()));

    this.input.keyboard.on('keydown', (ev) => {
      if (!this.awaitingInput) return;
      const map = { '1': 0, '2': 1, '3': 2, '4': 3 };
      if (ev.key in map) this.tryUseSlot(map[ev.key]);
    });
  }

  buildBackdrop() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor(this.toHex(this.zone.palette.bg));
    // wall band
    this.add.tileSprite(W / 2, 50, W, 100, `wall_${this.zone.key}`);
    // floor band
    this.add.tileSprite(W / 2, 144, W, 88, `floor_${this.zone.key}`);
    // subtle vignette overlay
    this.add.rectangle(W / 2, H / 2, W, H, this.zone.palette.shadow, 0.15);
  }

  buildSprites() {
    const W = this.scale.width;
    const groundY = 138;
    this.knightSprite = this.add.sprite(100, groundY, 'knight_idle_0').setScale(2).setOrigin(0.5, 1);
    this.knightSprite.play('knight_idle');

    const e = this.enemy.data;
    this.enemySprite = this.add.sprite(W - 100, groundY, `${e.sprite}_idle_0`).setScale(2).setOrigin(0.5, 1);
    this.enemySprite.setFlipX(true);
    this.enemySprite.play(`${e.sprite}_idle`);

    this.knightPos = { x: this.knightSprite.x, y: groundY - 30 };
    this.enemyPos = { x: this.enemySprite.x, y: groundY - 30 };
  }

  buildHud() {
    const W = this.scale.width;
    // Semi-transparent strip so the players' heads behind it still show through.
    // Text uses thick black strokes for contrast against both strip and wall.
    this.add.rectangle(W / 2, 38, W, 76, 0x000000, 0.45);
    this.add.rectangle(W / 2, 76, W, 1, this.zone.palette.accent, 0.6);

    // Names (row 1)
    this.add.text(14, 6, 'KNIGHT', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3, fontStyle: 'bold',
    });
    this.add.text(W - 14, 6, this.enemy.data.name.toUpperCase(), {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3, fontStyle: 'bold',
    }).setOrigin(1, 0);

    // HP bars (row 2, drawn in refresh) + HP text on row 3
    this.knightHpBar = this.add.graphics();
    this.enemyHpBar = this.add.graphics();
    this.knightHpText = this.add.text(14, 44, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
    });
    this.enemyHpText = this.add.text(W - 14, 44, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(1, 0);

    // Stance / status (row 4) — sits comfortably above divider
    this.stanceText = this.add.text(14, 60, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px',
      stroke: '#000000', strokeThickness: 2,
    });
    this.knightStatusText = this.add.text(120, 60, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px',
      stroke: '#000000', strokeThickness: 2,
    });
    this.enemyStatusText = this.add.text(W - 14, 60, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(1, 0);

    // Log box — pulled up to make room for the status bar below it
    const logY = 140, logH = 50;
    this.add.rectangle(W / 2, logY + logH / 2, W - 16, logH, 0x141014, 0.92)
      .setStrokeStyle(2, this.zone.palette.accent, 0.6);
    this.logText = this.add.text(20, logY + 6, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#ffffff',
      wordWrap: { width: W - 48 }, lineSpacing: 3,
    });

    // Status bar — doubles as turn indicator and hover-preview line.
    // Defaults to "YOUR TURN" / "ENEMY TURN". Hovering a move card swaps it
    // to the predicted damage / effect for that move.
    const sbY = 194, sbH = 20;
    this.statusBarBg = this.add.rectangle(W / 2, sbY + sbH / 2, W - 16, sbH, 0x141014, 0.92)
      .setStrokeStyle(2, 0x55ff88);
    this.statusBarText = this.add.text(W / 2, sbY + sbH / 2, '', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '18px', color: '#cccccc', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);
    this.statusBarText.setText('— preparing —');
    this.statusBarBg.setStrokeStyle(2, 0x444444);
    this.hoverPreview = false;

    // Move slots — key hint in a small badge in the top-left so it never
    // collides with the centered move name below.
    this.moveButtons = [];
    const slotsY = 218;
    const slotH = 96;
    const slotW = (W - 32) / 4;
    for (let i = 0; i < 4; i++) {
      const x = 16 + slotW * i;
      const bg = this.add.rectangle(x + slotW / 2, slotsY + slotH / 2, slotW - 6, slotH, 0x1f1820)
        .setStrokeStyle(2, 0x55443a);
      // Key badge — dark square top-left corner, holds the 1/2/3/4 hint
      this.add.rectangle(x + 12, slotsY + 11, 18, 16, 0x0a0810).setStrokeStyle(1, 0x55443a);
      const key = this.add.text(x + 12, slotsY + 11, String(i + 1), {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#ffd66a', fontStyle: 'bold',
      }).setOrigin(0.5);
      // Name starts BELOW the badge so they can't visually overlap
      const name = this.add.text(x + slotW / 2, slotsY + 24, '', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffffff',
        align: 'center', wordWrap: { width: slotW - 12 }, fontStyle: 'bold',
      }).setOrigin(0.5, 0);
      const desc = this.add.text(x + slotW / 2, slotsY + 50, '', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '13px', color: '#cccccc',
        align: 'center', wordWrap: { width: slotW - 8 }, lineSpacing: 1,
      }).setOrigin(0.5, 0);
      const uses = this.add.text(x + slotW / 2, slotsY + slotH - 14, '', {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#ffd66a',
        align: 'center', fontStyle: 'bold',
      }).setOrigin(0.5, 0);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerdown', () => this.tryUseSlot(i));
      bg.on('pointerover', () => { bg.setFillStyle(0x2a2030); this.previewMove(i); });
      bg.on('pointerout', () => { bg.setFillStyle(0x1f1820); this.clearPreview(); });
      this.moveButtons.push({ bg, name, desc, uses, key, index: i });
    }
  }

  // Pre-fight stance pick. Shown after the cinematic intro. Player sees the
  // enemy and chooses a stance for this entire fight. The chosen stance is
  // locked — moves can no longer change it mid-combat.
  showStancePick(done) {
    const W = this.scale.width, H = this.scale.height;
    const ui = [];

    // Interactive overlay swallows any clicks not on a stance card so the
    // hover-preview on move slots below doesn't fire while the picker is up.
    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.86)
      .setDepth(3000).setInteractive();
    ui.push(overlay);

    const title = this.add.text(W / 2, 16, 'CHOOSE YOUR STANCE', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(3001);
    const enemyInfo = this.add.text(W / 2, 40, `Facing: ${this.enemy.data.name}  (HP ${this.enemy.maxHp})`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(3001);
    ui.push(title, enemyInfo);

    const stances = [
      { key: 'none', name: 'NEUTRAL', color: 0xcccccc,
        desc: 'Balanced. No buffs, no penalties. A safe baseline when you\'re unsure.' },
      { key: 'aggressive', name: 'AGGRESSIVE', color: 0xff5544,
        desc: '+25% damage dealt, +15% damage taken. Rush squishy enemies before they hit you.' },
      { key: 'defensive', name: 'DEFENSIVE', color: 0x4488ff,
        desc: '-30% damage taken, -15% dealt. Unlocks Riposte. Best vs heavy hitters and bosses.' },
      { key: 'inspired', name: 'INSPIRED', color: 0xffdd66,
        desc: '+1 damage per status on enemy. Status moves last +1 turn. Stack and amplify.' },
    ];

    const cardW = 200, cardH = 88, gap = 16;
    const startX = (W - 2 * cardW - gap) / 2;
    const startY = 64;
    stances.forEach((s, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = startX + col * (cardW + gap);
      const y = startY + row * (cardH + 14);
      const bg = this.add.rectangle(x + cardW / 2, y + cardH / 2, cardW, cardH, 0x141014)
        .setStrokeStyle(3, s.color).setDepth(3001);
      const name = this.add.text(x + cardW / 2, y + 6, s.name, {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: this.toHex(s.color), fontStyle: 'bold',
        stroke: '#000000', strokeThickness: 3,
      }).setOrigin(0.5, 0).setDepth(3002);
      const desc = this.add.text(x + cardW / 2, y + 30, s.desc, {
        fontFamily: 'VT323, monospace', resolution: 2, fontSize: '14px', color: '#dddddd',
        align: 'center', wordWrap: { width: cardW - 16 }, lineSpacing: 2,
      }).setOrigin(0.5, 0).setDepth(3002);
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setFillStyle(0x2a2030));
      bg.on('pointerout', () => bg.setFillStyle(0x141014));
      bg.on('pointerdown', () => {
        this.knight.stance = s.key;
        this.refresh();
        for (const o of ui) o.destroy();
        done();
      });
      ui.push(bg, name, desc);
    });

    const footer = this.add.text(W / 2, H - 18, 'click a stance — it locks for this fight', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#aaaaaa',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(3001);
    ui.push(footer);
  }

  // Sets the status bar to the turn indicator + the enemy's next intent so
  // the player can plan around the upcoming attack.
  updateTurnIndicator() {
    if (!this.statusBarText) return;
    this.hoverPreview = false;
    if (this.awaitingInput) {
      const intent = this.nextEnemyAction ? `  ·  next: ${this.formatIntent(this.nextEnemyAction)}` : '';
      this.statusBarText.setText(`★ YOUR TURN${intent}`).setColor('#55ff88');
      this.statusBarBg.setStrokeStyle(2, 0x55ff88);
    } else {
      this.statusBarText.setText('— ENEMY ACTING —').setColor('#ff7777');
      this.statusBarBg.setStrokeStyle(2, 0xff7777);
    }
  }

  // Mirrors dealDamage's modifier chain so the player sees realistic damage.
  previewDamageAmount(base) {
    if (base <= 0) return 0;
    const upg = Game.state.run.upgrades || {};
    let dmg = base;
    const st = STANCES[this.knight.stance || 'none'];
    dmg *= st.damageDealtMult;
    dmg *= 1 + (upg.dmgDealtBonus || 0);
    if (this.knight.stance === 'inspired') {
      const stacks = Object.values(this.enemy.statuses).filter((v) => v > 0).length;
      dmg += STANCES.inspired.bonusPerStatusStack * stacks;
    }
    if ((this.enemy.statuses.shieldBroken || 0) > 0) dmg *= STATUSES.shieldBroken.damageTakenMult;
    if ((this.enemy.statuses.burn || 0) > 0) dmg += this.enemy.statuses.burn;
    return Math.max(0, Math.round(dmg));
  }

  // Human-readable preview line for a move slot.
  movePreviewText(slot) {
    if (!slot) return '';
    const move = MOVES[slot.moveKey];
    if (!move) return '';
    const run = Game.state.run;
    if (run.floor < slot.minFloor) return `${move.name} → locked until F${slot.minFloor}`;
    if (slot.usesLeft <= 0) return `${move.name} → no uses left`;

    const stance = this.knight.stance || 'none';
    // Fizzle / forbidden cases first
    if (slot.moveKey === 'riposte' && stance !== 'defensive') {
      return `${move.name} → fizzles (need Defensive)`;
    }
    if (slot.moveKey === 'heavy_swing' && stance === 'defensive') {
      return `${move.name} → can't use in Defensive`;
    }

    const d = (base) => this.previewDamageAmount(base);
    switch (slot.moveKey) {
      case 'wooden_strike': return `${move.name} → ${d(3)} damage`;
      case 'lunge':         return `${move.name} → ${d(5)} damage`;
      case 'brace':         return `${move.name} → heal 3 HP`;
      case 'cut':           return `${move.name} → ${d(2)} damage · Bleed`;
      case 'bash':          return `${move.name} → ${d(3)} damage · Stagger`;
      case 'inspect':       return `${move.name} → applies Shield-Broken`;
      case 'spit_fire':     return `${move.name} → ${d(2)} damage · Burn`;
      case 'catch_breath':  return `${move.name} → heal 4 HP`;
      case 'riposte':       return `${move.name} → ${d(7)} damage (counter)`;
      case 'battle_cry':    return `${move.name} → applies Bleed + Stagger`;
      case 'heavy_swing':   return `${move.name} → ${d(7)} damage (heavy)`;
      case 'quick_step':    return `${move.name} → ${d(1)} damage · primes crit`;
      case 'parry': {
        switch (stance) {
          case 'defensive':  return `${move.name} → block 50% of next hit`;
          case 'aggressive': return `${move.name} → take full + counter 50%`;
          case 'inspired':   return `${move.name} → block 30% + Stagger enemy`;
          default:           return `${move.name} → block 30%, redirect 30%`;
        }
      }
      default: return move.name;
    }
  }

  previewMove(slotIdx) {
    if (!this.statusBarText) return;
    const slot = Game.state.run.loadout[slotIdx];
    if (!slot) return;
    this.hoverPreview = true;
    this.statusBarText.setText(this.movePreviewText(slot)).setColor('#ffd66a');
    this.statusBarBg.setStrokeStyle(2, 0xffd66a);
  }

  clearPreview() {
    if (this.hoverPreview) this.updateTurnIndicator();
  }

  truncate(s, max) {
    if (s.length <= max) return s;
    return s.slice(0, max - 1) + '…';
  }

  // Cinematic fight intro: black wipe, FLOOR N slams in from off-screen,
  // zone slides in below, brief hold, FIGHT! flash + screen shake, then go.
  // Press SPACE or click to skip the intro at any point.
  showFloorBanner(done) {
    const W = this.scale.width, H = this.scale.height;
    const floor = Game.state.run.floor;
    const room = roomNameForFloor(floor);
    const zoneName = this.zone.name;
    const accent = this.zone.palette.accent;

    // Guards: ensure done() fires exactly once, no matter what tween fires it.
    let finished = false;
    const allObjects = [];
    const finish = () => {
      if (finished) return;
      finished = true;
      this.tweens.killTweensOf(allObjects);
      for (const o of allObjects) o.destroy();
      done();
    };

    // Click/SPACE skip
    const skip = this.input.keyboard.once('keydown-SPACE', finish);
    const pointerSkip = this.input.once('pointerdown', finish);

    // Hard fallback — never let the player wait more than 2.5s
    const fallback = this.time.delayedCall(2500, finish);

    // 1. Black overlay fades in fast
    const overlay = this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0).setDepth(2000);
    allObjects.push(overlay);
    this.tweens.add({ targets: overlay, alpha: 0.88, duration: 180 });

    // Speed-line bars sweeping across the screen
    const bar1 = this.add.rectangle(-W, H / 2 - 20, W * 0.7, 6, accent, 0.55).setDepth(2001);
    const bar2 = this.add.rectangle(W * 2, H / 2 + 22, W * 0.7, 4, accent, 0.4).setDepth(2001);
    allObjects.push(bar1, bar2);
    this.tweens.add({ targets: bar1, x: W * 2, duration: 300, delay: 100, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: bar2, x: -W, duration: 300, delay: 140, ease: 'Cubic.easeOut' });

    // 2. FLOOR N slams in from off-screen left
    const floorBig = this.add.text(-W, H / 2 - 30, `FLOOR ${floor}`, {
      fontFamily: '"Press Start 2P", monospace', fontSize: '24px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(2002).setScale(1.4);
    allObjects.push(floorBig);
    this.tweens.add({
      targets: floorBig, x: W / 2, scale: 1, duration: 260, delay: 180, ease: 'Back.easeOut',
      onComplete: () => this.cameras.main.shake(100, 0.005),
    });

    // 3. Room name + zone tag slide in from the right
    const roomText = this.add.text(W * 2, H / 2 + 6, room, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '19px', color: '#dddddd',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(2002);
    allObjects.push(roomText);
    this.tweens.add({
      targets: roomText, x: W / 2, duration: 220, delay: 280, ease: 'Cubic.easeOut',
    });
    const zoneTag = this.add.text(W * 2, H / 2 + 24, zoneName.toUpperCase(), {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: this.toHex(accent),
      stroke: '#000000', strokeThickness: 2, fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2002);
    allObjects.push(zoneTag);
    this.tweens.add({
      targets: zoneTag, x: W / 2, duration: 220, delay: 340, ease: 'Cubic.easeOut',
    });

    // 4. Hold + 5. FIGHT! flash
    const fightDelay = 820;
    this.time.delayedCall(fightDelay, () => {
      if (finished) return;
      // Speed lines for FIGHT moment
      for (let i = 0; i < 6; i++) {
        const y = H / 2 + (i - 3) * 14;
        const line = this.add.rectangle(-W, y, W, 2, 0xffffff, 0.6).setDepth(2003);
        allObjects.push(line);
        this.tweens.add({
          targets: line, x: W * 2, duration: 240, delay: i * 24, ease: 'Cubic.easeOut',
        });
      }

      const flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff, 0).setDepth(2004);
      allObjects.push(flash);
      this.tweens.add({ targets: flash, alpha: 0.6, duration: 50, yoyo: true });

      const fight = this.add.text(W / 2, H / 2, 'FIGHT!', {
        fontFamily: '"Press Start 2P", monospace', fontSize: '36px', color: '#ff3344',
        stroke: '#000000', strokeThickness: 6,
      }).setOrigin(0.5).setDepth(2005).setScale(0.3).setAlpha(0);
      allObjects.push(fight);
      this.tweens.add({ targets: fight, scale: 1, alpha: 1, duration: 160, ease: 'Back.easeOut' });
      this.tweens.add({
        targets: fight, scale: 1.6, alpha: 0, duration: 200, delay: 260, ease: 'Cubic.easeIn',
      });

      this.cameras.main.shake(180, 0.012);

      // Banner pieces fade out
      this.tweens.add({ targets: [floorBig, roomText, zoneTag], alpha: 0, y: '-=12', duration: 200 });

      // 6. Overlay fades out, then we unblock input via finish().
      this.tweens.add({
        targets: overlay, alpha: 0, duration: 260, delay: 360,
        onComplete: finish,
      });
    });
  }

  refresh() {
    const run = Game.state.run;
    this.drawHpBar(this.knightHpBar, 14, 28, this.knight.hp, this.knight.maxHp, 0x55cc55);
    this.drawHpBar(this.enemyHpBar, this.scale.width - 114, 28, this.enemy.hp, this.enemy.maxHp, 0xcc5555);
    this.knightHpText.setText(`HP ${this.knight.hp}/${this.knight.maxHp}`);
    this.enemyHpText.setText(`HP ${this.enemy.hp}/${this.enemy.maxHp}`);
    const st = STANCES[this.knight.stance || 'none'];
    this.stanceText.setText(`stance: ${st.name}`).setColor(this.toHex(st.color));
    this.knightStatusText.setText(this.statusLabel(this.knight.statuses));
    this.enemyStatusText.setText(this.statusLabel(this.enemy.statuses));

    for (const btn of this.moveButtons) {
      const slot = run.loadout[btn.index];
      if (!slot) {
        btn.name.setText('empty').setColor('#555555');
        btn.desc.setText('');
        btn.uses.setText('');
        btn.key.setColor('#555555');
        btn.bg.setStrokeStyle(2, 0x333333);
        continue;
      }
      const m = MOVES[slot.moveKey];
      const locked = run.floor < slot.minFloor;
      btn.name.setText(m.name).setColor(locked ? '#666666' : '#ffffff');
      btn.desc.setText(m.desc).setColor(locked ? '#444444' : '#cccccc');
      btn.uses.setText(locked ? `unlocks F${slot.minFloor}` : `${slot.usesLeft} uses`)
        .setColor((slot.usesLeft <= 0 || locked) ? '#aa5555' : '#ffd66a');
      btn.key.setColor(locked ? '#555555' : '#ffd66a');
      btn.bg.setStrokeStyle(2, locked ? 0x333333 : 0x55443a);
    }
  }

  statusLabel(map) {
    return Object.entries(map).filter(([, v]) => v > 0).map(([k, v]) => `${STATUSES[k].name}(${v})`).join(' ');
  }

  drawHpBar(g, x, y, hp, max, color) {
    g.clear();
    const W = 100, H = 10;
    // Solid black frame backing (the "box")
    g.fillStyle(0x000000, 1).fillRect(x - 2, y - 2, W + 4, H + 4);
    // Track (the empty portion behind the fill)
    g.fillStyle(0x281c20, 1).fillRect(x, y, W, H);
    // Fill
    g.fillStyle(color, 1).fillRect(x, y, W * Math.max(0, hp) / max, H);
    // Bright outer border so the box edge is unambiguous
    g.lineStyle(1, 0xdddddd, 1).strokeRect(x - 2, y - 2, W + 4, H + 4);
  }

  appendLog(text) {
    this.log.push(text);
    // 2 lines max so even a wrapped 'Your turn.' line can't escape the box
    while (this.log.length > 2) this.log.shift();
    this.logText.setText(this.log.join('\n'));
  }

  promptKnight() {
    this.appendLog('Your turn.');
    this.rollNextEnemyAction();
    this.awaitingInput = true;
    this.updateTurnIndicator();
  }

  // Pre-roll the enemy's next action so the player can see it BEFORE deciding.
  // Random elements (e.g. rat Bleed proc) are locked at roll time. Stagger is
  // accounted for by tickStatuses at enemy turn start — when staggered they
  // won't actually act, so we display 'Staggered' instead.
  rollNextEnemyAction() {
    if (this.enemy.hp <= 0) { this.nextEnemyAction = null; return; }
    // If currently Staggered (value > 1, since a tick decrements it next turn)
    if ((this.enemy.statuses.stagger || 0) > 1) {
      this.nextEnemyAction = { name: 'Staggered', damage: 0, status: null, log: 'will skip next turn.' };
      return;
    }
    this.nextEnemyAction = this.enemy.data.ai({ rng: Math.random, turn: this.turn });
  }

  formatIntent(action) {
    if (!action) return '';
    const parts = [];
    if (action.damage > 0) parts.push(`${action.damage} dmg`);
    if (action.status) {
      const statusName = STATUSES[action.status]?.name || action.status;
      parts.push(`+${statusName}`);
    }
    const suffix = parts.length ? ` (${parts.join(', ')})` : '';
    return `${action.name}${suffix}`;
  }

  async tryUseSlot(i) {
    if (!this.awaitingInput) return;
    const slot = Game.state.run.loadout[i];
    if (!slot) return;
    if (Game.state.run.floor < slot.minFloor) { this.appendLog('That move is locked here.'); return; }
    if (slot.usesLeft <= 0) { this.appendLog('No uses left on this floor.'); return; }
    this.awaitingInput = false;
    this.updateTurnIndicator();
    slot.usesLeft -= 1;
    const move = MOVES[slot.moveKey];
    this.appendLog(`> ${move.name}.`);

    // Decide if move will fail (for gated moves) so animation can branch.
    const failed = (slot.moveKey === 'riposte' && this.knight.stance !== 'defensive')
                || (slot.moveKey === 'heavy_swing' && this.knight.stance === 'defensive');

    // Knight switches to attack frame
    this.knightSprite.anims.stop();
    this.knightSprite.setTexture('knight_attack_0');

    const anim = getMoveAnim(slot.moveKey);
    await anim({
      scene: this,
      actor: this.knightSprite,
      target: this.enemySprite,
      actorPos: this.knightPos,
      targetPos: this.enemyPos,
      dir: 1,
      failed,
    });

    this.knightSprite.play('knight_idle');

    // Apply the actual mechanical effect after the animation
    move.effect(this.ctx());
    this.refresh();
    if (this.enemy.hp <= 0) { this.endBattle('win'); return; }
    this.time.delayedCall(250, () => this.enemyTurn());
  }

  ctx() {
    return {
      knight: this.knight,
      enemy: this.enemy,
      applyStatus: (target, key) => this.applyStatus(target, key),
      // Stance is picked pre-fight and locked. Legacy callers are no-ops.
      setStance: () => {},
      dealDamage: (target, amount) => this.dealDamage(target, amount),
      heal: (target, amount) => this.heal(target, amount),
      log: (t) => this.appendLog(t),
    };
  }

  heal(target, amount) {
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + amount);
    const gained = target.hp - before;
    if (gained > 0) {
      const pos = target === this.knight ? this.knightPos : this.enemyPos;
      damagePopup(this, pos.x, pos.y - 10, `+${gained}`, '#55ff88');
    }
  }

  dealDamage(target, amount) {
    const upg = Game.state.run.upgrades || {};
    let dmg = amount;
    let isCrit = false;
    if (target === this.enemy) {
      const st = STANCES[this.knight.stance || 'none'];
      dmg *= st.damageDealtMult;
      // Sharpened Blade — flat % bonus to outgoing damage
      dmg *= (1 + (upg.dmgDealtBonus || 0));
      if (this.knight.stance === 'inspired') {
        const stacks = Object.values(this.enemy.statuses).filter((v) => v > 0).length;
        dmg += STANCES.inspired.bonusPerStatusStack * stacks;
      }
      if ((this.enemy.statuses.shieldBroken || 0) > 0) dmg *= STATUSES.shieldBroken.damageTakenMult;
      if ((this.enemy.statuses.burn || 0) > 0) dmg += this.enemy.statuses.burn;
      // Quick Step's setup crit
      if (this.knight.nextCritIfStaggered && (this.enemy.statuses.stagger || 0) > 0) {
        dmg *= 2; isCrit = true;
        this.appendLog('Critical follow-up!');
      }
      this.knight.nextCritIfStaggered = false;
      // Lucky Strike — random crit chance on every attack
      if (!isCrit && Math.min(1, upg.critChance || 0) > Math.random()) {
        dmg *= 2; isCrit = true;
        this.appendLog('Critical strike!');
      }
    } else if (target === this.knight) {
      const st = STANCES[this.knight.stance || 'none'];
      dmg *= st.damageTakenMult;
      // Thick Skin — flat % reduction to incoming damage (capped at 95%)
      dmg *= (1 - Math.min(0.95, upg.dmgTakenReduction || 0));
    }
    dmg = Math.max(0, Math.round(dmg));

    // Parry resolution — Parry sets parryPending. On the next incoming hit
    // the knight's current stance decides the reaction:
    //   Defensive  → block 50%
    //   Neutral    → block 30%, redirect that 30% to enemy
    //   Aggressive → take full, counter for 50%
    //   Inspired   → block 30%, apply Stagger to enemy
    if (target === this.knight && this.knight.parryPending) {
      this.knight.parryPending = false;
      const stance = this.knight.stance || 'none';
      const incoming = dmg;
      let counter = 0;
      let tag = '';
      if (stance === 'defensive') {
        dmg = Math.round(incoming * 0.5);
        tag = 'BLOCKED';
      } else if (stance === 'aggressive') {
        counter = Math.round(incoming * 0.5);
        tag = 'COUNTER';
      } else if (stance === 'inspired') {
        dmg = Math.round(incoming * 0.7);
        this.applyStatus(this.enemy, 'stagger');
        tag = 'PARRY → STAGGER';
      } else {
        // Neutral
        dmg = Math.round(incoming * 0.7);
        counter = incoming - dmg;
        tag = 'REDIRECTED';
      }
      this.appendLog(`Parry ${tag}!`);
      flash(this, this.knightSprite, 0xaaccff, 90);
      ringPulse(this, this.knightPos.x, this.knightPos.y - 8, 0xaaccff, 1.2, 320);
      if (counter > 0) {
        this.enemy.hp = Math.max(0, this.enemy.hp - counter);
        damagePopup(this, this.enemyPos.x, this.enemyPos.y - 12, `-${counter}`, '#aaccff');
        shake(this, this.enemySprite, 4, 150);
      }
    }

    // Phoenix Feather check — fatal hit on knight is reduced to leave 1 HP,
    // consuming a charge for this fight.
    if (target === this.knight && dmg >= target.hp && this.phoenixLeft > 0) {
      const lethalAmount = dmg;
      dmg = Math.max(0, target.hp - 1);
      target.hp = 1;
      this.phoenixLeft -= 1;
      this.appendLog('Phoenix Feather saves you at 1 HP!');
      damagePopup(this, this.knightPos.x, this.knightPos.y - 10, `-${lethalAmount}`, '#ff7777');
      damagePopup(this, this.knightPos.x, this.knightPos.y - 26, 'SAVED', '#ffd66a');
      return;
    }

    target.hp = Math.max(0, target.hp - dmg);
    const pos = target === this.knight ? this.knightPos : this.enemyPos;
    if (dmg > 0) {
      const color = target === this.knight ? '#ff7777' : (isCrit ? '#ffd66a' : '#ffffff');
      damagePopup(this, pos.x, pos.y - 10, `-${dmg}${isCrit ? '!' : ''}`, color);
    }
  }

  applyStatus(target, key) {
    if (!STATUSES[key]) return;
    const isEnemy = target === this.enemy;
    const enemyData = isEnemy ? ENEMIES[this.enemyKey] : null;
    if (enemyData?.immune?.includes(key)) { this.appendLog(`${enemyData.name} is immune to ${STATUSES[key].name}.`); return; }
    const cur = target.statuses[key] || 0;
    const def = STATUSES[key];
    if (def.stacks) target.statuses[key] = cur + def.duration;
    else target.statuses[key] = Math.max(cur, def.duration);
    const pos = isEnemy ? this.enemyPos : this.knightPos;
    statusPopup(this, pos.x, pos.y - 18, def.name, this.toHex(def.color));
  }

  async enemyTurn() {
    if (this.enemy.hp <= 0) return;
    this.tickStatuses(this.enemy);
    this.refresh();
    if (this.enemy.hp <= 0) { this.endBattle('win'); return; }

    if ((this.enemy.statuses.stagger || 0) > 0) {
      this.appendLog(`The ${this.enemy.data.name} is Staggered.`);
      this.enemy.statuses.stagger -= 1;
      await wait(this, 500);
      return this.endEnemyTurn();
    }

    // Use the pre-rolled action (shown to the player as intent) so they see
    // what they planned around. Fall back to fresh roll if missing.
    const action = this.nextEnemyAction || this.enemy.data.ai({ rng: Math.random, turn: this.turn });
    this.nextEnemyAction = null;
    this.appendLog(action.log || `${this.enemy.data.name} attacks.`);

    this.enemySprite.anims.stop();
    this.enemySprite.setTexture(`${this.enemy.data.sprite}_attack_0`);
    const anim = getEnemyAnim(action.name);
    await anim({
      scene: this,
      actor: this.enemySprite,
      target: this.knightSprite,
      actorPos: this.enemyPos,
      targetPos: this.knightPos,
      dir: -1,
    });
    this.enemySprite.play(`${this.enemy.data.sprite}_idle`);

    if (action.damage > 0) this.dealDamage(this.knight, action.damage);
    if (action.status) this.applyStatus(this.knight, action.status);
    this.refresh();
    if (this.knight.hp <= 0) { this.endBattle('lose'); return; }
    await wait(this, 250);
    this.endEnemyTurn();
  }

  endEnemyTurn() {
    this.tickStatuses(this.knight);
    this.refresh();
    if (this.knight.hp <= 0) { this.endBattle('lose'); return; }
    this.turn += 1;
    this.promptKnight();
  }

  tickStatuses(target) {
    for (const [key, turns] of Object.entries(target.statuses)) {
      if (turns <= 0) continue;
      const def = STATUSES[key];
      if (def.tickDamage) {
        target.hp = Math.max(0, target.hp - def.tickDamage);
        const pos = target === this.knight ? this.knightPos : this.enemyPos;
        damagePopup(this, pos.x, pos.y - 6, `-${def.tickDamage}`, this.toHex(def.color));
      }
      target.statuses[key] = turns - 1;
    }
  }

  endBattle(outcome) {
    const W = this.scale.width, H = this.scale.height;
    if (outcome === 'win') {
      Game.awardCoins(2);
      // Enemy fade out
      this.tweens.add({ targets: this.enemySprite, alpha: 0, y: this.enemySprite.y + 8, duration: 400, onComplete: () => this.enemySprite.destroy() });
      screenFlash(this, 0xffd66a, 0.3, 200);
    }
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.5).setDepth(2000);
    const msg = outcome === 'win' ? 'VICTORY' : 'You fall.';
    this.add.text(W / 2, H / 2 - 14, msg, {
      fontFamily: '"Press Start 2P", monospace', fontSize: '22px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(2001);
    this.add.text(W / 2, H / 2 + 18, '[SPACE] continue', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#dddddd',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setDepth(2001);
    const finish = () => this.finish(outcome);
    this.input.keyboard.once('keydown-SPACE', finish);
    this.input.once('pointerdown', finish);
  }

  finish(outcome) {
    if (outcome === 'win') {
      this.scene.start('Chest', { floor: Game.state.run.floor });
    } else {
      Game.endRunDeath();
      this.scene.start('Death');
    }
  }

  toHex(n) { return '#' + n.toString(16).padStart(6, '0'); }
}
