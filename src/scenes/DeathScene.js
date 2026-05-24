import { Game } from '../data/gameState.js';

export class DeathScene extends Phaser.Scene {
  constructor() { super('Death'); }

  create() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor('#10080a');

    this.add.text(W / 2, H / 2 - 50, 'YOU FALL', {
      fontFamily: '"Press Start 2P", monospace', fontSize: '20px', color: '#cc5555',
      stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5);

    const meta = Game.state.meta;
    this.add.text(W / 2, H / 2 - 6, `coins banked: ${meta.coins}`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.add.text(W / 2, H / 2 + 14, `deaths: ${meta.deaths}`, {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '16px', color: '#888888',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.add.text(W / 2, H / 2 + 50, '[SPACE] return to title', {
      fontFamily: 'VT323, monospace', resolution: 2, fontSize: '17px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Title'));
    this.input.once('pointerdown', () => this.scene.start('Title'));
  }
}
