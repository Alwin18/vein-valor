import * as Phaser from 'phaser';

class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    this.add
      .text(320, 180, 'VEIN & VALOR\nPhaser 4 Ready', {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#e63946',
        align: 'center',
      })
      .setOrigin(0.5);
  }
}

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: 640,
  height: 360,
  backgroundColor: '#140c12',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene],
};

new Phaser.Game(config);
