import { Game } from '../data/gameState.js';

export class VictoryScene extends Phaser.Scene {
  constructor() { super('Victory'); }

  create() {
    const W = this.scale.width, H = this.scale.height;
    this.cameras.main.setBackgroundColor('#1a140a');

    this.add.text(W / 2, 50, 'You clear the Stone Keep.', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5);

    this.add.text(W / 2, 90, 'The stair upward grows dark.', {
      fontFamily: 'monospace', fontSize: '12px', color: '#dddddd',
    }).setOrigin(0.5);
    this.add.text(W / 2, 110, 'Above you, the Library waits.', {
      fontFamily: 'monospace', fontSize: '12px', color: '#dddddd',
    }).setOrigin(0.5);
    this.add.text(W / 2, 140, '(vertical slice ending — more zones coming)', {
      fontFamily: 'monospace', fontSize: '10px', color: '#777777',
    }).setOrigin(0.5);

    const meta = Game.state.meta;
    this.add.text(W / 2, 184, `runs cleared: ${meta.runsCompleted}`, {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffffff',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);
    this.add.text(W / 2, 202, `coins banked: ${meta.coins}`, {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffd66a',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.add.text(W / 2, H - 30, '[SPACE] return to title', {
      fontFamily: 'monospace', fontSize: '12px', color: '#ffd66a', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown-SPACE', () => this.scene.start('Title'));
    this.input.once('pointerdown', () => this.scene.start('Title'));
  }
}
