// BootScene generates all sprite textures + multi-frame animations procedurally.
// Sprites are 48px tall, full palette with outlines, mid-tones and highlights.
// Each character has idle (2 frames), walk (2 frames), and attack (2 frames).
//
// Texture keys produced (per character):
//   <key>_idle_0 / _idle_1
//   <key>_walk_0 / _walk_1
//   <key>_attack_0 / _attack_1
// And Phaser animations registered under the same names without frame suffix
// (e.g. 'knight_idle'). Battle code uses sprite.play('knight_idle').
//
// Replace these later with real spritesheets — just match the texture and
// animation keys.

import { ENEMIES } from '../data/enemies.js';
import { ZONES } from '../data/zones.js';

const PAL = {
  // Knight palette
  skin: 0xf2c89a, skinShade: 0xc99878,
  hair: 0x4a2e1a,
  tunic: 0x9a3a2a, tunicHi: 0xc4533f, tunicShade: 0x661c12,
  belt: 0x2a1810, beltBuckle: 0xcaa030,
  pants: 0x3a2820, pantsShade: 0x1c100a,
  boots: 0x1a0e08,
  wood: 0x8a5a30, woodHi: 0xb47a44, woodShade: 0x4a2e1a,
  steel: 0xd4d6dc, steelShade: 0x7a7e88,
  shadow: 0x000000,
};

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    this.makeFloorTiles();
    this.makeKnightSheet();
    this.makeMerchant();
    for (const [key, e] of Object.entries(ENEMIES)) {
      this.makeEnemySheet(key, e);
    }
    this.makeChest();
    this.makeFxTextures();
    this.registerAnimations();
    // Force NEAREST filter on every texture we generated so pixel art stays
    // crisp even though we turned pixelArt mode off (for text crispness).
    for (const key in this.textures.list) {
      const t = this.textures.list[key];
      if (t && t.setFilter) t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    this.scene.start('Title');
  }

  // --------- ENVIRONMENT TILES ---------

  makeFloorTiles() {
    for (const zone of ZONES) {
      const g = this.add.graphics();
      // Floor: cobblestone-ish 16x16 with mortar lines and speckles.
      g.fillStyle(zone.palette.floor, 1).fillRect(0, 0, 16, 16);
      g.lineStyle(1, zone.palette.shadow, 1);
      g.strokeRect(0, 0, 16, 8);
      g.strokeRect(0, 8, 8, 8);
      g.strokeRect(8, 8, 8, 8);
      g.fillStyle(zone.palette.accent, 0.18);
      g.fillRect(2, 2, 1, 1); g.fillRect(11, 5, 1, 1); g.fillRect(4, 11, 1, 1);
      g.generateTexture(`floor_${zone.key}`, 16, 16);
      g.destroy();

      // Wall: textured back wall with subtle horizontal banding.
      const w = this.add.graphics();
      w.fillStyle(zone.palette.bg, 1).fillRect(0, 0, 16, 16);
      w.fillStyle(zone.palette.shadow, 1).fillRect(0, 0, 16, 1);
      w.fillStyle(zone.palette.shadow, 0.5).fillRect(0, 5, 16, 1);
      w.fillStyle(zone.palette.shadow, 0.5).fillRect(0, 11, 16, 1);
      w.fillStyle(zone.palette.accent, 0.4).fillRect(0, 15, 16, 1);
      w.generateTexture(`wall_${zone.key}`, 16, 16);
      w.destroy();
    }
  }

  // --------- KNIGHT (48x48, multi-frame) ---------

  makeKnightSheet() {
    // We bake each frame as its own texture, then build animations referencing them.
    this.drawKnight('knight_idle_0', { bob: 0, sword: 'rest' });
    this.drawKnight('knight_idle_1', { bob: 1, sword: 'rest' });
    this.drawKnight('knight_walk_0', { bob: 0, sword: 'rest', legs: 'walk_a' });
    this.drawKnight('knight_walk_1', { bob: 1, sword: 'rest', legs: 'walk_b' });
    this.drawKnight('knight_attack_0', { bob: 0, sword: 'raise' });
    this.drawKnight('knight_attack_1', { bob: 0, sword: 'swing' });
    // alias for systems expecting just 'knight'
    this.drawKnight('knight', { bob: 0, sword: 'rest' });
  }

  drawKnight(key, opts) {
    const g = this.add.graphics();
    const W = 48, H = 48;
    const by = opts.bob || 0;   // 0 or 1 px vertical bob

    // --- shadow ---
    g.fillStyle(PAL.shadow, 0.35).fillEllipse(W / 2, H - 4, 22, 6);

    // --- legs ---
    const legY = 36 - by;
    if (opts.legs === 'walk_a') {
      this.rect(g, PAL.pants, 18, legY, 5, 8);
      this.rect(g, PAL.pants, 25, legY + 1, 5, 7);
      this.rect(g, PAL.boots, 18, legY + 7, 5, 2);
      this.rect(g, PAL.boots, 25, legY + 7, 5, 2);
    } else if (opts.legs === 'walk_b') {
      this.rect(g, PAL.pants, 18, legY + 1, 5, 7);
      this.rect(g, PAL.pants, 25, legY, 5, 8);
      this.rect(g, PAL.boots, 18, legY + 7, 5, 2);
      this.rect(g, PAL.boots, 25, legY + 7, 5, 2);
    } else {
      this.rect(g, PAL.pants, 18, legY, 5, 8);
      this.rect(g, PAL.pants, 25, legY, 5, 8);
      this.rect(g, PAL.pantsShade, 18, legY + 5, 5, 3);
      this.rect(g, PAL.pantsShade, 25, legY + 5, 5, 3);
      this.rect(g, PAL.boots, 18, legY + 8, 5, 2);
      this.rect(g, PAL.boots, 25, legY + 8, 5, 2);
    }

    // --- torso (tunic) ---
    const torsoY = 22 - by;
    this.rect(g, PAL.tunic, 16, torsoY, 16, 14);
    this.rect(g, PAL.tunicHi, 16, torsoY, 16, 2);          // top highlight
    this.rect(g, PAL.tunicShade, 16, torsoY + 10, 16, 4);  // lower shade
    // tunic seam
    this.rect(g, PAL.tunicShade, 23, torsoY + 2, 2, 12);
    // arms
    this.rect(g, PAL.skin, 14, torsoY + 4, 4, 8);
    this.rect(g, PAL.skin, 30, torsoY + 4, 4, 8);
    this.rect(g, PAL.skinShade, 14, torsoY + 9, 4, 3);
    this.rect(g, PAL.skinShade, 30, torsoY + 9, 4, 3);
    // belt
    this.rect(g, PAL.belt, 16, torsoY + 12, 16, 2);
    this.rect(g, PAL.beltBuckle, 23, torsoY + 12, 2, 2);

    // --- head ---
    const headY = 10 - by;
    // hair back
    this.rect(g, PAL.hair, 18, headY, 12, 6);
    // face
    this.rect(g, PAL.skin, 19, headY + 4, 10, 7);
    this.rect(g, PAL.skinShade, 19, headY + 9, 10, 2);
    // hair front (fringe)
    this.rect(g, PAL.hair, 19, headY + 4, 10, 2);
    // eyes
    this.rect(g, PAL.shadow, 21, headY + 7, 2, 1);
    this.rect(g, PAL.shadow, 25, headY + 7, 2, 1);
    // mouth
    this.rect(g, PAL.shadow, 23, headY + 10, 2, 1);

    // --- sword (right hand, faces right) ---
    const sword = opts.sword || 'rest';
    if (sword === 'rest') {
      // hilt at hip, blade pointing down-back
      this.rect(g, PAL.wood, 33, torsoY + 8, 2, 10);
      this.rect(g, PAL.woodHi, 33, torsoY + 8, 1, 10);
      this.rect(g, PAL.woodShade, 32, torsoY + 18, 4, 1); // crossguard
    } else if (sword === 'raise') {
      // sword raised over head
      this.rect(g, PAL.wood, 33, headY - 8, 2, 16);
      this.rect(g, PAL.woodHi, 33, headY - 8, 1, 16);
      this.rect(g, PAL.woodShade, 31, headY + 6, 5, 1);
    } else if (sword === 'swing') {
      // mid-swing horizontal arc
      this.rect(g, PAL.wood, 34, torsoY + 2, 12, 2);
      this.rect(g, PAL.woodHi, 34, torsoY + 2, 12, 1);
      this.rect(g, PAL.woodShade, 32, torsoY + 1, 2, 4); // pommel
    }

    g.generateTexture(key, W, H);
    g.destroy();
  }

  // --------- ENEMIES (32x32, multi-frame, themed per-creature) ---------

  makeEnemySheet(enemyKey, def) {
    const W = 40, H = 40;
    const draws = this.enemyDrawers(enemyKey, def);
    this.drawEnemyFrame(`${def.sprite}_idle_0`, W, H, draws.idle(0));
    this.drawEnemyFrame(`${def.sprite}_idle_1`, W, H, draws.idle(1));
    this.drawEnemyFrame(`${def.sprite}_walk_0`, W, H, draws.walk(0));
    this.drawEnemyFrame(`${def.sprite}_walk_1`, W, H, draws.walk(1));
    this.drawEnemyFrame(`${def.sprite}_attack_0`, W, H, draws.attack(0));
    this.drawEnemyFrame(`${def.sprite}_attack_1`, W, H, draws.attack(1));
    // alias single frame
    this.drawEnemyFrame(def.sprite, W, H, draws.idle(0));
  }

  drawEnemyFrame(key, W, H, drawCb) {
    const g = this.add.graphics();
    g.fillStyle(PAL.shadow, 0.35).fillEllipse(W / 2, H - 3, 22, 5);
    drawCb(g, this);
    g.generateTexture(key, W, H);
    g.destroy();
  }

  // Per-enemy drawing functions. Each returns idle/walk/attack(frame).
  enemyDrawers(key, def) {
    if (key === 'grumbling_rat') return this.ratDrawers();
    if (key === 'yawning_guard') return this.guardDrawers(false);
    if (key === 'practice_dummy') return this.dummyDrawers();
    if (key === 'bellboy') return this.bellboyDrawers();
    if (key === 'captain') return this.guardDrawers(true);
    // fallback
    return this.ratDrawers();
  }

  // --- RAT (grey-brown, low-slung, twitchy) ---
  ratDrawers() {
    const body = 0x705a3a, bodyShade = 0x4a3a26, belly = 0xa8927a, ears = 0xd0b89a, eye = 0xe88;
    const draw = (bob, ear) => (g) => {
      const y = 22 + bob;
      // tail
      this.rect(g, body, 6, y + 4, 6, 2);
      this.rect(g, bodyShade, 6, y + 6, 6, 1);
      // body
      g.fillStyle(body, 1).fillEllipse(22, y + 5, 22, 12);
      g.fillStyle(bodyShade, 1).fillEllipse(22, y + 8, 22, 6);
      g.fillStyle(belly, 1).fillEllipse(22, y + 8, 14, 4);
      // head
      g.fillStyle(body, 1).fillEllipse(31, y + 2, 14, 12);
      g.fillStyle(bodyShade, 1).fillEllipse(31, y + 5, 14, 5);
      // snout
      g.fillStyle(belly, 1).fillEllipse(37, y + 3, 6, 4);
      this.rect(g, eye, 37, y + 4, 1, 1); // pink nose
      // ears
      g.fillStyle(body, 1).fillCircle(28, y - 3 + ear, 3);
      g.fillStyle(ears, 1).fillCircle(28, y - 3 + ear, 1.5);
      g.fillStyle(body, 1).fillCircle(33, y - 4 + ear, 3);
      g.fillStyle(ears, 1).fillCircle(33, y - 4 + ear, 1.5);
      // eye
      this.rect(g, PAL.shadow, 32, y + 1, 1, 1);
      // teeth
      this.rect(g, 0xffffff, 36, y + 6, 1, 2);
    };
    return {
      idle: (f) => draw(f, 0),
      walk: (f) => draw(f === 0 ? -1 : 1, 0),
      attack: (f) => draw(0, f === 0 ? -1 : 0),
    };
  }

  // --- YAWNING GUARD / CAPTAIN ---
  guardDrawers(boss) {
    const armor = boss ? 0x8a2a26 : 0x707a8a;
    const armorHi = boss ? 0xc44a3a : 0xa0aabc;
    const armorShade = boss ? 0x40100c : 0x3a4250;
    const cape = boss ? 0x6a0a18 : 0x2a3a5a;
    const skin = PAL.skin, skinShade = PAL.skinShade;
    const draw = (bob, attacking) => (g) => {
      const by = bob;
      // legs
      this.rect(g, PAL.pants, 16, 30 + by, 4, 7);
      this.rect(g, PAL.pants, 21, 30 + by, 4, 7);
      this.rect(g, PAL.boots, 16, 36 + by, 4, 2);
      this.rect(g, PAL.boots, 21, 36 + by, 4, 2);
      // cape
      this.rect(g, cape, 12, 16 + by, 18, 14);
      this.rect(g, this.darken(cape, 0.6), 12, 26 + by, 18, 4);
      // armored torso
      this.rect(g, armor, 13, 16 + by, 16, 14);
      this.rect(g, armorHi, 13, 16 + by, 16, 2);
      this.rect(g, armorShade, 13, 26 + by, 16, 4);
      this.rect(g, armorShade, 20, 18 + by, 2, 12);
      // pauldrons
      g.fillStyle(armorHi, 1).fillCircle(13, 17 + by, 3);
      g.fillStyle(armorHi, 1).fillCircle(29, 17 + by, 3);
      // arms
      this.rect(g, armor, 11, 18 + by, 3, 8);
      this.rect(g, armor, 28, 18 + by, 3, 8);
      // helmet
      this.rect(g, armor, 16, 6 + by, 10, 10);
      this.rect(g, armorHi, 16, 6 + by, 10, 2);
      this.rect(g, armorShade, 16, 14 + by, 10, 2);
      // visor slit
      this.rect(g, PAL.shadow, 18, 10 + by, 6, 2);
      this.rect(g, 0xffaa44, 19, 11 + by, 1, 1); // gleam
      this.rect(g, 0xffaa44, 22, 11 + by, 1, 1);
      // plume (boss only)
      if (boss) {
        this.rect(g, 0xeeaa22, 19, 2 + by, 4, 5);
        this.rect(g, 0xcc7722, 19, 5 + by, 4, 2);
      }
      // axe / sword
      if (attacking) {
        // raised weapon
        this.rect(g, PAL.steel, 30, 0 + by, 3, 18);
        this.rect(g, PAL.steel, 28, 0 + by, 7, 4);
        this.rect(g, PAL.wood, 31, 16 + by, 1, 10);
      } else {
        // rested
        this.rect(g, PAL.wood, 31, 18 + by, 2, 14);
        this.rect(g, PAL.steel, 29, 14 + by, 6, 4);
        this.rect(g, PAL.steelShade, 29, 17 + by, 6, 1);
      }
    };
    return {
      idle: (f) => draw(f, false),
      walk: (f) => draw(f === 0 ? -1 : 0, false),
      attack: (f) => draw(0, true),
    };
  }

  // --- AWAKENED PRACTICE DUMMY ---
  dummyDrawers() {
    const straw = 0xc9a36a, strawHi = 0xe6c08a, strawShade = 0x8a6a3a;
    const cloth = 0x8a6a4a, clothShade = 0x4a3a26;
    const draw = (bob, swing) => (g) => {
      const by = bob;
      // peg/pole
      this.rect(g, 0x5a3a20, 19, 30 + by, 2, 8);
      this.rect(g, 0x3a2010, 17, 36 + by, 6, 2);
      // body sack
      this.rect(g, cloth, 12, 14 + by, 18, 18);
      this.rect(g, clothShade, 12, 28 + by, 18, 4);
      // patches
      this.rect(g, strawShade, 14, 18 + by, 4, 4);
      this.rect(g, strawShade, 23, 22 + by, 5, 3);
      // straw poking out
      this.rect(g, straw, 12, 13 + by, 18, 2);
      this.rect(g, strawHi, 13, 12 + by, 1, 2);
      this.rect(g, strawHi, 17, 11 + by, 1, 3);
      this.rect(g, strawHi, 22, 12 + by, 1, 2);
      this.rect(g, strawHi, 27, 11 + by, 1, 3);
      // face (X eyes that came alive)
      this.rect(g, PAL.shadow, 16, 18 + by, 1, 1);
      this.rect(g, PAL.shadow, 17, 19 + by, 1, 1);
      this.rect(g, PAL.shadow, 18, 18 + by, 1, 1);
      this.rect(g, PAL.shadow, 18, 20 + by, 1, 1);
      this.rect(g, PAL.shadow, 16, 20 + by, 1, 1);
      this.rect(g, PAL.shadow, 24, 18 + by, 1, 1);
      this.rect(g, PAL.shadow, 25, 19 + by, 1, 1);
      this.rect(g, PAL.shadow, 26, 18 + by, 1, 1);
      this.rect(g, PAL.shadow, 26, 20 + by, 1, 1);
      this.rect(g, PAL.shadow, 24, 20 + by, 1, 1);
      // sewn mouth
      this.rect(g, PAL.shadow, 19, 24 + by, 4, 1);
      this.rect(g, PAL.shadow, 19, 26 + by, 1, 1);
      this.rect(g, PAL.shadow, 21, 26 + by, 1, 1);
      this.rect(g, PAL.shadow, 23, 26 + by, 1, 1);
      // straw fist when attacking
      if (swing) {
        this.rect(g, straw, 28, 16 + by, 8, 6);
        this.rect(g, strawHi, 28, 16 + by, 8, 1);
        this.rect(g, strawShade, 28, 20 + by, 8, 2);
      } else {
        this.rect(g, straw, 30, 22 + by, 3, 3);
        this.rect(g, straw, 11, 22 + by, 3, 3);
      }
    };
    return {
      idle: (f) => draw(f, false),
      walk: (f) => draw(f === 0 ? 0 : -1, false),
      attack: (f) => draw(0, f === 1),
    };
  }

  // --- BELLBOY ---
  bellboyDrawers() {
    const uniform = 0xc23030, uniformHi = 0xee5a4a, uniformShade = 0x6a1010;
    const trim = 0xeeaa22, bellMetal = 0xe8c84a;
    const draw = (bob, ring) => (g) => {
      const by = bob;
      // legs
      this.rect(g, PAL.pants, 17, 28 + by, 3, 8);
      this.rect(g, PAL.pants, 22, 28 + by, 3, 8);
      this.rect(g, PAL.boots, 17, 35 + by, 3, 2);
      this.rect(g, PAL.boots, 22, 35 + by, 3, 2);
      // uniform jacket (double-breasted)
      this.rect(g, uniform, 14, 14 + by, 14, 14);
      this.rect(g, uniformHi, 14, 14 + by, 14, 2);
      this.rect(g, uniformShade, 14, 24 + by, 14, 4);
      // gold trim
      this.rect(g, trim, 14, 16 + by, 14, 1);
      this.rect(g, trim, 14, 22 + by, 14, 1);
      // buttons
      this.rect(g, trim, 17, 17 + by, 1, 1);
      this.rect(g, trim, 17, 20 + by, 1, 1);
      this.rect(g, trim, 24, 17 + by, 1, 1);
      this.rect(g, trim, 24, 20 + by, 1, 1);
      // head
      this.rect(g, PAL.skin, 16, 6 + by, 10, 8);
      this.rect(g, PAL.skinShade, 16, 12 + by, 10, 2);
      // pillbox hat
      this.rect(g, uniform, 16, 2 + by, 10, 5);
      this.rect(g, uniformHi, 16, 2 + by, 10, 1);
      this.rect(g, trim, 16, 6 + by, 10, 1);
      // eyes
      this.rect(g, PAL.shadow, 18, 9 + by, 1, 1);
      this.rect(g, PAL.shadow, 22, 9 + by, 1, 1);
      // mouth
      this.rect(g, PAL.shadow, 20, 12 + by, 2, 1);
      // bell in hand
      if (ring) {
        // bell held high, shaking
        this.rect(g, bellMetal, 29, 4 + by, 6, 7);
        this.rect(g, 0xfff088, 29, 4 + by, 6, 1);
        this.rect(g, 0x8a6010, 31, 11 + by, 2, 2);
        this.rect(g, PAL.wood, 28, 12 + by, 8, 2);
      } else {
        this.rect(g, bellMetal, 29, 18 + by, 6, 5);
        this.rect(g, 0xfff088, 29, 18 + by, 6, 1);
        this.rect(g, 0x8a6010, 31, 23 + by, 2, 1);
        this.rect(g, PAL.wood, 28, 16 + by, 8, 2);
      }
      // other arm
      this.rect(g, uniform, 11, 16 + by, 3, 8);
    };
    return {
      idle: (f) => draw(f, false),
      walk: (f) => draw(f === 0 ? -1 : 0, false),
      attack: (f) => draw(0, f === 1),
    };
  }

  // --------- MERCHANT ---------

  makeMerchant() {
    const g = this.add.graphics();
    const W = 48, H = 48;
    g.fillStyle(PAL.shadow, 0.4).fillEllipse(W / 2, H - 3, 26, 5);
    // robe
    this.rect(g, 0x1a1428, 14, 18, 20, 22);
    this.rect(g, 0x2a2040, 14, 18, 20, 2);
    this.rect(g, 0x0e0816, 14, 36, 20, 4);
    // gold trim
    this.rect(g, 0xeeaa22, 14, 22, 20, 1);
    this.rect(g, 0xeeaa22, 23, 18, 1, 22);
    // hood
    this.rect(g, 0x14102a, 13, 10, 22, 12);
    this.rect(g, 0x0a0820, 16, 16, 16, 6); // hood inner shadow
    // glowing eyes
    this.rect(g, 0xffdd44, 19, 18, 2, 2);
    this.rect(g, 0xffdd44, 27, 18, 2, 2);
    this.rect(g, 0xffffaa, 19, 18, 1, 1);
    this.rect(g, 0xffffaa, 27, 18, 1, 1);
    // hands clasping coin
    this.rect(g, PAL.skinShade, 18, 28, 4, 6);
    this.rect(g, PAL.skinShade, 26, 28, 4, 6);
    this.rect(g, 0xeeaa22, 22, 30, 4, 4);
    this.rect(g, 0xfff088, 22, 30, 4, 1);
    g.generateTexture('merchant', W, H);
    g.destroy();
  }

  // --------- CHEST ---------

  makeChest() {
    const g = this.add.graphics();
    const W = 32, H = 32;
    g.fillStyle(PAL.shadow, 0.4).fillEllipse(W / 2, H - 3, 24, 4);
    // base
    this.rect(g, 0x6a3a1a, 4, 16, 24, 14);
    this.rect(g, 0x8a5230, 4, 16, 24, 2);
    this.rect(g, 0x4a200a, 4, 26, 24, 4);
    // wood grain
    this.rect(g, 0x4a200a, 8, 19, 16, 1);
    this.rect(g, 0x4a200a, 8, 23, 16, 1);
    // lid
    this.rect(g, 0x7a4220, 4, 10, 24, 8);
    this.rect(g, 0x9a6230, 4, 10, 24, 2);
    // iron bands
    this.rect(g, 0x404048, 6, 10, 2, 20);
    this.rect(g, 0x404048, 24, 10, 2, 20);
    this.rect(g, 0x6a6a72, 6, 10, 1, 20);
    this.rect(g, 0x6a6a72, 24, 10, 1, 20);
    // lock
    this.rect(g, 0xddbb33, 14, 18, 4, 5);
    this.rect(g, 0xfff088, 14, 18, 4, 1);
    this.rect(g, PAL.shadow, 15, 20, 2, 2);
    g.generateTexture('chest', W, H);
    g.destroy();
  }

  // --------- VFX TEXTURES ---------

  makeFxTextures() {
    // 1x1 white pixel for particle systems / damage popups
    let g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillRect(0, 0, 1, 1);
    g.generateTexture('px', 1, 1);
    g.destroy();

    // Slash arc — crescent
    g = this.add.graphics();
    g.lineStyle(2, 0xffffff, 1).beginPath();
    g.arc(16, 16, 12, Phaser.Math.DegToRad(-60), Phaser.Math.DegToRad(60), false);
    g.strokePath();
    g.generateTexture('fx_slash', 32, 32);
    g.destroy();

    // Spark
    g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillRect(3, 0, 1, 8);
    g.fillRect(0, 3, 8, 1);
    g.fillRect(1, 1, 1, 1); g.fillRect(5, 1, 1, 1); g.fillRect(1, 5, 1, 1); g.fillRect(5, 5, 1, 1);
    g.generateTexture('fx_spark', 8, 8);
    g.destroy();

    // Flame
    g = this.add.graphics();
    g.fillStyle(0xff8a30, 1).fillCircle(4, 4, 4);
    g.fillStyle(0xffd070, 1).fillCircle(4, 5, 2);
    g.generateTexture('fx_flame', 8, 8);
    g.destroy();

    // Blood droplet
    g = this.add.graphics();
    g.fillStyle(0xcc2233, 1).fillCircle(2, 3, 2);
    g.fillStyle(0xff6677, 1).fillRect(1, 1, 1, 1);
    g.generateTexture('fx_blood', 5, 6);
    g.destroy();

    // Wind ring
    g = this.add.graphics();
    g.lineStyle(2, 0xffe680, 1).strokeCircle(16, 16, 14);
    g.generateTexture('fx_ring', 32, 32);
    g.destroy();

    // Shield bubble
    g = this.add.graphics();
    g.lineStyle(2, 0x66aaff, 1).strokeCircle(20, 20, 16);
    g.fillStyle(0x66aaff, 0.15).fillCircle(20, 20, 16);
    g.generateTexture('fx_shield', 40, 40);
    g.destroy();

    // Question mark
    g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillRect(3, 0, 4, 1); g.fillRect(2, 1, 1, 1); g.fillRect(7, 1, 1, 1);
    g.fillRect(7, 2, 1, 2); g.fillRect(5, 4, 2, 1); g.fillRect(5, 5, 1, 1);
    g.fillRect(5, 7, 1, 1);
    g.generateTexture('fx_q', 10, 9);
    g.destroy();

    // Zzz
    g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 6, 1); g.fillRect(4, 1, 1, 1); g.fillRect(3, 2, 1, 1);
    g.fillRect(2, 3, 1, 1); g.fillRect(1, 4, 1, 1); g.fillRect(0, 5, 6, 1);
    g.generateTexture('fx_z', 6, 6);
    g.destroy();

    // Star (stagger)
    g = this.add.graphics();
    g.fillStyle(0xffd66a, 1);
    g.fillRect(4, 0, 1, 9); g.fillRect(0, 4, 9, 1);
    g.fillRect(2, 2, 5, 5);
    g.generateTexture('fx_star', 9, 9);
    g.destroy();
  }

  // --------- ANIMATIONS ---------

  registerAnimations() {
    const ANIM_FPS_IDLE = 2;
    const ANIM_FPS_WALK = 6;
    const ANIM_FPS_ATTACK = 8;

    const make = (key, fps, repeat = -1) => {
      if (this.anims.exists(key)) return;
      this.anims.create({
        key,
        frames: [{ key: `${key}_0` }, { key: `${key}_1` }],
        frameRate: fps,
        repeat,
      });
    };

    make('knight_idle', ANIM_FPS_IDLE);
    make('knight_walk', ANIM_FPS_WALK);
    make('knight_attack', ANIM_FPS_ATTACK, 0);

    for (const [key, def] of Object.entries(ENEMIES)) {
      make(`${def.sprite}_idle`, ANIM_FPS_IDLE);
      make(`${def.sprite}_walk`, ANIM_FPS_WALK);
      make(`${def.sprite}_attack`, ANIM_FPS_ATTACK, 0);
    }
  }

  // --------- HELPERS ---------

  rect(g, color, x, y, w, h) {
    g.fillStyle(color, 1).fillRect(x, y, w, h);
  }

  darken(color, factor) {
    const r = ((color >> 16) & 0xff) * factor;
    const gn = ((color >> 8) & 0xff) * factor;
    const b = (color & 0xff) * factor;
    return (Math.floor(r) << 16) | (Math.floor(gn) << 8) | Math.floor(b);
  }
}
