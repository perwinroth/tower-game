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
  // pixelArt: true nearest-neighbor-scales the entire canvas including text,
  // which makes anti-aliased glyphs render smudgy. We disable it and rely on
  // per-texture NEAREST filtering for sprites (set in BootScene) so pixel art
  // stays crisp while text renders smoothly.
  pixelArt: false,
  antialias: true,
  roundPixels: true,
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

// Wait for the custom pixel fonts to load before booting Phaser so the first
// text render uses the right typeface (otherwise it flashes default monospace).
function start() { new Phaser.Game(config); }
if (document.fonts && document.fonts.ready) {
  // 1500ms fallback so a slow CDN can't lock the player out forever.
  Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]).then(start);
} else {
  start();
}
