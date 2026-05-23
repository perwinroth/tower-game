import { Game } from '../data/gameState.js';

export class DeathScene extends Phaser.Scene {
  constructor() { super('Death'); }

  create() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor('#10080a');

    this.add.text(W / 2, H / 2 - 50, 'You fall.', {
      fontFamily: 'monospace', fontSize: '24px', color: '#cc5555', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 4,
    }).setOrigin(0.5);

    const meta = Game.state.meta;
    this.add.text(W / 2, H / 2 - 6, `coins banked: ${meta.coins}`, {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.add.text(W / 2, H / 2 + 14, `deaths: ${meta.deaths}`, {
      fontFamily: 'monospace', fontSize: '11px', color: '#888888',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.add.text(W / 2, H / 2 + 50, '[SPACE] return to title', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Title'));
    this.input.once('pointerdown', () => this.scene.start('Title'));
  }
}
