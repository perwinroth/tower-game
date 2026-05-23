import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { ChestScene } from './scenes/ChestScene.js';
import { LoadoutScene } from './scenes/LoadoutScene.js';
import { MerchantScene } from './scenes/MerchantScene.js';
import { DeathScene } from './scenes/DeathScene.js';
import { VictoryScene } from './scenes/VictoryScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 320,
  pixelArt: true,
  zoom: 2,
  backgroundColor: '#000',
  scene: [
    BootScene,
    TitleScene,
    BattleScene,
    ChestScene,
    LoadoutScene,
    MerchantScene,
    DeathScene,
    VictoryScene,
  ],
};

new Phaser.Game(config);
