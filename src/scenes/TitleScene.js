import * as Phaser from 'phaser';
import { loadSave, resetSave, writeSave } from '../state/gameState.js';
import { createButton, drawDungeonBackdrop } from '../ui/helpers.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    drawDungeonBackdrop(this);
    let save = loadSave();

    this.add
      .sprite(320, 108, 'knight_0')
      .setScale(3)
      .play('knight_idle');

    this.add
      .text(320, 158, 'VEIN & VALOR', {
        fontFamily: 'monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#e63946',
      })
      .setOrigin(0.5);

    this.add
      .text(320, 184, 'Your Blood Is Your Only Coin', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#d8b4bc',
      })
      .setOrigin(0.5);

    createButton(this, 320, 216, 170, 28, 'START RUN', () => {
      this.scene.start('BattleScene');
    }, {
      bgColor: 0x6b1424,
      hoverColor: 0x911d32,
      borderColor: 0xff4d6d,
      fontSize: '12px',
    });

    createButton(this, 320, 250, 170, 26, 'ALTAR / CAMP', () => {
      this.scene.start('CampScene');
    }, {
      fontSize: '11px',
    });

    createButton(this, 320, 282, 170, 26, 'COMPENDIUM', () => {
      this.scene.start('CompendiumScene');
    }, {
      fontSize: '11px',
    });

    const sfxBtn = createButton(
      this,
      90,
      330,
      110,
      24,
      `SFX: ${save.sfxEnabled ? 'ON' : 'OFF'}`,
      () => {
        save = loadSave();
        save.sfxEnabled = !save.sfxEnabled;
        writeSave(save);
        sfxBtn.txt.setText(`SFX: ${save.sfxEnabled ? 'ON' : 'OFF'}`);
      },
      { fontSize: '10px' }
    );

    let confirmReset = false;
    let resetTimer = null;
    const resetBtn = createButton(this, 550, 330, 124, 24, 'RESET SAVE', () => {
      if (!confirmReset) {
        confirmReset = true;
        resetBtn.txt.setText('CONFIRM RESET?');
        resetTimer = this.time.delayedCall(3000, () => {
          confirmReset = false;
          if (resetBtn.txt.scene) resetBtn.txt.setText('RESET SAVE');
        });
        return;
      }
      if (resetTimer) resetTimer.remove();
      save = resetSave();
      this.scene.restart();
    }, {
      bgColor: 0x261216,
      hoverColor: 0x4a1a22,
      borderColor: 0x6e2b36,
      fontSize: '10px',
    });

    if (save.bestWave > 0) {
      this.add
        .text(320, 330, `Best Wave: ${save.bestWave}  |  Essence: ${save.crimsonEssence}`, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#f4a261',
        })
        .setOrigin(0.5);
    }
  }
}
