import * as Phaser from 'phaser';
import { ENEMY_TYPES } from '../data/enemies.js';
import { HELPER_NPCS, RARE_RELICS } from '../data/helpersNpc.js';
import { BLOOD_PACTS } from '../data/pacts.js';
import { ALTAR_UPGRADES } from '../state/gameState.js';
import { createButton, createPager, drawDungeonBackdrop } from '../ui/helpers.js';

const PAGE_SIZE = 4;

function describeEnemy(e) {
  const notes = [];
  if (e.isBoss) notes.push('Boss: Enrages below 40% HP (+40% SPD)');
  if (e.leech > 0) notes.push(`Heals +${e.leech} HP per hit`);
  if (e.bloodDrop > 0) notes.push(`Drops +${e.bloodDrop} HP`);
  notes.push(`Drops +${e.essenceDrop} Essence`);
  return notes.join(' | ');
}

export class CompendiumScene extends Phaser.Scene {
  constructor() {
    super('CompendiumScene');
  }

  create() {
    drawDungeonBackdrop(this);
    this.activeTab = 'enemies';
    this.page = 0;

    this.add
      .text(16, 24, 'COMPENDIUM', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e63946',
      })
      .setOrigin(0, 0.5);

    this.tabBtns = {
      enemies: createButton(this, 240, 24, 110, 26, 'ENEMIES', () => this.switchTab('enemies'), {
        fontSize: '10px',
      }),
      pacts: createButton(this, 360, 24, 120, 26, 'PACTS & ITEMS', () => this.switchTab('pacts'), {
        fontSize: '10px',
      }),
      altar: createButton(this, 480, 24, 104, 26, 'ALTAR', () => this.switchTab('altar'), {
        fontSize: '10px',
      }),
    };

    this.listContainer = this.add.container(0, 0);

    createButton(this, 88, 330, 130, 26, 'BACK TO TITLE', () => {
      this.scene.start('TitleScene');
    }, { fontSize: '10px' });

    this.pager = createPager(this, 532, 330, (dir) => {
      const next = this.page + dir;
      if (next < 0 || next >= this.totalPages) return;
      this.page = next;
      this.renderList();
    });

    this.switchTab('enemies');
  }

  switchTab(tab) {
    this.activeTab = tab;
    this.page = 0;

    for (const [key, btn] of Object.entries(this.tabBtns)) {
      const active = key === tab;
      btn.bg.setFillStyle(active ? 0x6b1424 : 0x2b1620);
      btn.bg.setStrokeStyle(2, active ? 0xff4d6d : 0x9e2a3b);
    }

    this.renderList();
  }

  getEntries() {
    if (this.activeTab === 'enemies') {
      return Object.values(ENEMY_TYPES).map((e) => ({
        spriteKey: e.spriteKey,
        tint: e.tint,
        title: `${e.name}${e.isBoss ? ' [BOSS]' : ''}`,
        titleColor: e.isBoss ? '#ffbe0b' : '#ffb3c1',
        line1: `HP ${e.maxHp} | ATK ${e.atk} | SPD ${e.atkSpd}/s | XP ${e.xp}`,
        line2: describeEnemy(e),
      }));
    }

    if (this.activeTab === 'pacts') {
      const pacts = BLOOD_PACTS.map((p) => ({
        title: `${p.category === 'consumable' ? '[ITEM]' : '[PACT]'} ${p.name}`,
        titleColor: p.category === 'consumable' ? '#f4a261' : '#f5e6e8',
        line1: `Cost: ${p.costLabel}`,
        line2: p.effectText,
      }));
      const helpers = HELPER_NPCS.map((h) => ({
        spriteKey: h.spriteKey,
        tint: h.tint,
        title: `[HELPER] ${h.name}`,
        titleColor: '#4cc9f0',
        line1: `Hire Cost: ${h.costLabel}`,
        line2: h.effectText,
      }));
      const relics = RARE_RELICS.map((r) => ({
        title: `[RELIC] ${r.name}`,
        titleColor: '#ffbe0b',
        line1: 'Source: The Gambler Event (50% win on 30% HP wager)',
        line2: r.effectText,
      }));
      return [...pacts, ...helpers, ...relics];
    }

    return ALTAR_UPGRADES.map((u) => ({
      title: u.name,
      titleColor: '#f5e6e8',
      line1: `Effect: ${u.desc} | Base Cost: ${u.baseCost} Ess | Max: ${u.maxLevel ? `Lv ${u.maxLevel}` : '∞'}`,
      line2: u.note || '',
    }));
  }

  renderList() {
    this.listContainer.removeAll(true);
    const entries = this.getEntries();
    this.totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
    const slice = entries.slice(this.page * PAGE_SIZE, (this.page + 1) * PAGE_SIZE);

    slice.forEach((item, idx) => {
      const cy = 84 + idx * 58;
      const card = this.add.rectangle(320, cy, 596, 50, 0x1c0f15, 0.95).setStrokeStyle(1, 0x5c2331);
      this.listContainer.add(card);

      let textX = 36;
      if (item.spriteKey) {
        const spr = this.add
          .sprite(48, cy, `${item.spriteKey}_0`)
          .setScale(1.6)
          .setTint(item.tint ?? 0xffffff)
          .play(`${item.spriteKey}_idle`);
        this.listContainer.add(spr);
        textX = 76;
      }

      const title = this.add.text(textX, cy - 17, item.title, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: item.titleColor,
      });
      const line1 = this.add.text(textX, cy - 2, item.line1, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#95d5b2',
      });
      const line2 = this.add.text(textX, cy + 11, item.line2, {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#d8b4bc',
      });

      this.listContainer.add([title, line1, line2]);
    });

    this.pager.update(this.page, this.totalPages);
  }
}
