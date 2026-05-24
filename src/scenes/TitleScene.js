import { Game } from '../data/gameState.js';

export class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#0a0810');

    this.add.text(width / 2, 50, 'TOWER OF', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '16px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);
    this.add.text(width / 2, 78, 'ENDLESS MOTIVATION', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '16px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);

    this.add.text(width / 2, 110, 'a knight climbs', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#aaaaaa',
    }).setOrigin(0.5);

    this.add.image(width / 2, 160, 'knight').setScale(3);

    const meta = Game.state.meta;
    this.add.text(width / 2, 218, `coins: ${meta.coins}    pool: ${meta.movePool.length} moves`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#cccccc',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.add.text(width / 2, 234, `unlocked: ${meta.unlockedRarities.join(', ')}`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#aaaaaa',
    }).setOrigin(0.5);
    this.add.text(width / 2, 248, `deaths: ${meta.deaths}   runs cleared: ${meta.runsCompleted}`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '15px', color: '#777777',
    }).setOrigin(0.5);

    this.makeButton(width / 2, 268, '[ENTER] start climb', () => this.startGame());
    this.makeButton(width / 2, 286, '[M] visit merchant', () => this.scene.start('Merchant'));
    this.makeButton(width / 2, 304, '[R] erase save', () => {
      if (confirm('Erase all progress?')) {
        // Wipe both the current save key and any legacy v1 leftovers.
        localStorage.removeItem('tower_of_endless_motivation_v1');
        localStorage.removeItem('tower_of_endless_motivation_v2');
        this.scene.restart();
      }
    });

    this.input.keyboard.on('keydown-ENTER', () => this.startGame());
    this.input.keyboard.on('keydown-SPACE', () => this.startGame());
    this.input.keyboard.on('keydown-M', () => this.scene.start('Merchant'));
  }

  startGame() {
    Game.startRun();
    this.scene.start('Battle');
  }

  makeButton(x, y, text, onClick) {
    const t = this.add.text(x, y, text, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    t.on('pointerover', () => t.setColor('#ffd66a'));
    t.on('pointerout', () => t.setColor('#ffffff'));
    t.on('pointerdown', onClick);
    return t;
  }
}
