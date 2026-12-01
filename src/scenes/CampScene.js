import * as Phaser from 'phaser';
import {
  ALTAR_UPGRADES,
  createRunHero,
  getAltarCost,
  loadSave,
  writeSave,
} from '../state/gameState.js';
import { createButton, drawDungeonBackdrop, playSfx } from '../ui/helpers.js';

const BONUS_META = {
  deepenedVeins: { step: 40, unit: 'HP' },
  sharpenedFang: { step: 2, unit: 'ATK' },
  pureBlood: { step: 10, unit: '%' },
  startingSurge: { step: 1, unit: 'LS' },
};

export class CampScene extends Phaser.Scene {
  constructor() {
    super('CampScene');
  }

  create() {
    drawDungeonBackdrop(this);
    this.save = loadSave();

    // Header
    this.add
      .text(16, 24, 'ALTAR OF REBIRTH', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e63946',
      })
      .setOrigin(0, 0.5);

    this.essenceText = this.add
      .text(624, 24, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f4a261',
      })
      .setOrigin(1, 0.5);

    // NPC Sister Morana
    this.add
      .sprite(76, 108, 'morana_0')
      .setScale(2.5)
      .play('morana_idle');

    this.add
      .text(118, 96, 'Sister Morana (Altar Keeper)', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f5e6e8',
      });

    this.add
      .text(118, 114, '"Offer your Crimson Essence to deepen your veins before the next descent."', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#c9a9b0',
        wordWrap: { width: 490 },
      });

    this.upgradeCards = [];
    ALTAR_UPGRADES.forEach((upg, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 175 + col * 290;
      const cy = 178 + row * 72;

      this.add.rectangle(cx, cy, 268, 60, 0x1c0f15, 0.95).setStrokeStyle(1, 0x5c2331);

      const titleTxt = this.add.text(cx - 122, cy - 18, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f5e6e8',
      });

      const descTxt = this.add.text(cx - 122, cy + 2, upg.desc, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#95d5b2',
      });

      const btn = createButton(
        this,
        cx + 76,
        cy,
        96,
        30,
        '',
        () => {
          const lv = this.save.altar[upg.key];
          const cost = getAltarCost(upg, lv);
          if (this.save.crimsonEssence < cost) return;
          this.save.crimsonEssence -= cost;
          this.save.altar[upg.key] = lv + 1;
          writeSave(this.save);
          playSfx(this, 'sfx_essence', 0.45);
          this.spawnUpgradeToast(cx, cy - 22, `+1 LV! (${upg.name})`);
          this.refreshUI();
        },
        { fontSize: '10px', sfx: 'sfx_essence' }
      );

      this.upgradeCards.push({ upg, titleTxt, descTxt, btn });
    });

    this.nextRunText = this.add
      .text(320, 290, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#d8b4bc',
      })
      .setOrigin(0.5);

    createButton(this, 320, 330, 190, 30, 'ENTER CATACOMB', () => {
      this.scene.start('BattleScene');
    }, {
      bgColor: 0x6b1424,
      hoverColor: 0x911d32,
      borderColor: 0xff4d6d,
      fontSize: '12px',
    });

    createButton(this, 78, 330, 100, 26, 'TITLE', () => {
      this.scene.start('TitleScene');
    }, { fontSize: '10px' });

    this.refreshUI();
  }

  spawnUpgradeToast(x, y, text) {
    const toast = this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#80ed99',
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.tweens.add({
      targets: toast,
      y: y - 18,
      alpha: 0,
      duration: 700,
      onComplete: () => toast.destroy(),
    });
  }

  refreshUI() {
    this.essenceText.setText(`Crimson Essence: ${this.save.crimsonEssence}  |  Best Wave: ${this.save.bestWave}`);
    for (const card of this.upgradeCards) {
      const lv = this.save.altar[card.upg.key];
      const cost = getAltarCost(card.upg, lv);
      const meta = BONUS_META[card.upg.key];
      const total = lv * meta.step;
      card.titleTxt.setText(`${card.upg.name} (Lv ${lv})`);
      card.descTxt.setText(`${card.upg.desc}\nTotal Bonus: +${total} ${meta.unit}`);
      card.btn.txt.setText(`Buy (${cost} Ess)`);
      card.btn.setEnabled(this.save.crimsonEssence >= cost);
    }

    const preview = createRunHero(this.save);
    const overhealPct = Math.round((preview.overhealBonus - 1) * 100);
    this.nextRunText.setText(
      `Next Run: ${preview.maxHp} HP | ${preview.atk} ATK | ${preview.lifesteal} LS | +${overhealPct}% Overheal`
    );
  }
}
