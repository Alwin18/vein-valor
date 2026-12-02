import * as Phaser from 'phaser';
import {
  ALTAR_UPGRADES,
  createRunHero,
  getAltarCost,
  loadSave,
  writeSave,
} from '../state/gameState.js';
import { createButton, drawDungeonBackdrop, playSfx } from '../ui/helpers.js';

const PAGE_SIZE = 8; // 2x4 grid max per page

export class CampScene extends Phaser.Scene {
  constructor() {
    super('CampScene');
  }

  create() {
    drawDungeonBackdrop(this);
    this.save = loadSave();
    this.page = 0;
    this.totalPages = Math.max(1, Math.ceil(ALTAR_UPGRADES.length / PAGE_SIZE));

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

    // Compact Sister Morana header so 2x4 grid fits cleanly
    this.add.sprite(42, 70, 'morana_0').setScale(1.8).play('morana_idle');
    this.add.text(68, 58, 'Sister Morana (Altar Keeper)', {
      fontFamily: 'monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#f5e6e8',
    });
    this.add.text(68, 73, '"Offer your Crimson Essence to deepen your veins before the next descent."', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#c9a9b0',
    });

    this.gridContainer = this.add.container(0, 0);

    this.nextRunText = this.add
      .text(320, 290, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#d8b4bc',
      })
      .setOrigin(0.5);

    createButton(
      this,
      320,
      330,
      190,
      30,
      'ENTER CATACOMB',
      () => this.scene.start('BattleScene'),
      {
        bgColor: 0x6b1424,
        hoverColor: 0x911d32,
        borderColor: 0xff4d6d,
        fontSize: '12px',
      }
    );

    createButton(this, 78, 330, 100, 26, 'TITLE', () => this.scene.start('TitleScene'), {
      fontSize: '10px',
    });

    this.prevBtn = createButton(
      this,
      478,
      330,
      44,
      26,
      '<',
      () => {
        if (this.page <= 0) return;
        this.page -= 1;
        this.renderPage();
      },
      { fontSize: '11px' }
    );
    this.pageText = this.add
      .text(532, 330, '', { fontFamily: 'monospace', fontSize: '10px', color: '#f5e6e8' })
      .setOrigin(0.5);
    this.nextBtn = createButton(
      this,
      586,
      330,
      44,
      26,
      '>',
      () => {
        if (this.page >= this.totalPages - 1) return;
        this.page += 1;
        this.renderPage();
      },
      { fontSize: '11px' }
    );

    this.renderPage();
  }

  renderPage() {
    this.gridContainer.removeAll(true);
    const start = this.page * PAGE_SIZE;
    const items = ALTAR_UPGRADES.slice(start, start + PAGE_SIZE);

    this.upgradeCards = items.map((upg, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 166 + col * 308;
      const cy = 114 + row * 46;

      const bg = this.add.rectangle(cx, cy, 294, 40, 0x1c0f15, 0.95).setStrokeStyle(1, 0x5c2331);
      const titleTxt = this.add.text(cx - 138, cy - 13, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f5e6e8',
      });
      const descTxt = this.add.text(cx - 138, cy + 3, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#95d5b2',
      });

      const btn = createButton(
        this,
        cx + 96,
        cy,
        88,
        26,
        '',
        () => {
          const lv = this.save.altar[upg.key];
          if (upg.maxLevel !== null && lv >= upg.maxLevel) return;
          const cost = getAltarCost(upg, lv);
          if (this.save.crimsonEssence < cost) return;
          this.save.crimsonEssence -= cost;
          this.save.altar[upg.key] = lv + 1;
          writeSave(this.save);
          playSfx(this, 'sfx_essence', 0.45);
          this.spawnUpgradeToast(cx, cy - 16, `+1 LV! (${upg.name})`);
          this.refreshUI();
        },
        { fontSize: '9px', sfx: 'sfx_essence' }
      );

      this.gridContainer.add([bg, titleTxt, descTxt, btn.container]);
      return { upg, titleTxt, descTxt, btn };
    });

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
    this.essenceText.setText(
      `Crimson Essence: ${this.save.crimsonEssence}  |  Best Wave: ${this.save.bestWave}`
    );

    for (const card of this.upgradeCards) {
      const lv = this.save.altar[card.upg.key];
      const isMax = card.upg.maxLevel !== null && lv >= card.upg.maxLevel;
      const cost = getAltarCost(card.upg, lv);
      const rawTotal = lv * card.upg.step;
      const totalStr = Number.isInteger(rawTotal) ? rawTotal : rawTotal.toFixed(2);

      card.titleTxt.setText(
        isMax ? `${card.upg.name} (Lv ${lv} MAX)` : `${card.upg.name} (Lv ${lv})`
      );
      card.descTxt.setText(`${card.upg.desc} | Tot: +${totalStr}${card.upg.unit}`);
      card.btn.txt.setText(isMax ? 'MAX' : `Buy (${cost})`);
      card.btn.setEnabled(!isMax && this.save.crimsonEssence >= cost);
    }

    this.pageText.setText(`${this.page + 1}/${this.totalPages}`);
    this.prevBtn.setEnabled(this.page > 0);
    this.nextBtn.setEnabled(this.page < this.totalPages - 1);

    const p = createRunHero(this.save);
    const critPct = Math.round(p.critChance * 100);
    const overhealPct = Math.round((p.overhealBonus - 1) * 100);
    this.nextRunText.setText(
      `Next: ${p.maxHp} HP | ${p.atk} ATK | ${p.atkSpd.toFixed(2)}/s | ${critPct}% Crit | ${p.waveShield} Shd | ${p.lifesteal} LS | +${overhealPct}% OH | ${p.essenceMult.toFixed(2)}x Ess`
    );
  }
}
