import * as Phaser from 'phaser';
import {
  absorbDamage,
  applyHeal,
  applySpendHp,
  computeEffectiveAtk,
  computeEffectiveAtkSpd,
  computeHeroHit,
  consumeFleshBurst,
} from '../data/combatRules.js';
import { getWaveEnemies } from '../data/enemies.js';
import { createRunHero, loadSave, writeSave } from '../state/gameState.js';
import {
  createActivePactsModal,
  createBloodPactModal,
  createGamblerModal,
  createPauseMenuModal,
  createRunSummaryModal,
} from '../ui/battleModals.js';
import {
  cgGameplayStart,
  cgGameplayStop,
  createButton,
  drawDungeonBackdrop,
  playSfx,
} from '../ui/helpers.js';

export class BattleScene extends Phaser.Scene {
  constructor() {
    super('BattleScene');
  }

  create() {
    drawDungeonBackdrop(this);
    this.save = loadSave();
    this.hero = createRunHero(this.save);
    this.wave = 1;
    this.kills = 0;
    this.runEssence = 0;
    this.pactCounts = new Map();
    this.hiredHelpers = new Set();
    this.helperSlots = [];
    this.golemBlocks = 0;
    this.paused = false;
    this.gameOver = false;
    this.modalContainer = null;
    this.pactsModalContainer = null;
    this.pauseMenuContainer = null;
    this.onboardingTip = null;
    this.lastControlStateKey = '';

    this.heroAtkTimer = 0;
    this.enemyAtkTimer = 0;
    this.impTimer = 0;
    this.wispTimer = 0;
    this.shieldTimer = 0;
    this.shieldCd = 0;

    this.createHUD();
    this.createArenaSprites();
    this.createControls();
    this.spawnWave();
    cgGameplayStart();

    this.input.keyboard.addCapture('TAB');
    this.input.keyboard.on('keydown-SPACE', () => this.triggerBloodSurge());
    this.input.keyboard.on('keydown-E', () => this.triggerBloodShield());
    this.input.keyboard.on('keydown-Q', () => this.triggerIronFlask());
    this.input.keyboard.on('keydown-TAB', (e) => {
      e?.preventDefault?.();
      this.toggleActivePactsModal();
    });
    this.input.keyboard.on('keydown-ESC', () => this.togglePauseMenu());
  }

  createHUD() {
    this.vignette = this.add
      .rectangle(320, 180, 636, 356)
      .setStrokeStyle(6, 0xe63946, 0)
      .setDepth(20);

    this.add.image(18, 16, 'heart_full').setScale(1.4);
    this.hpBarBg = this.add.rectangle(116, 16, 170, 14, 0x261016).setStrokeStyle(1, 0x6b2030);
    this.hpBarFill = this.add.rectangle(32, 16, 168, 12, 0xe63946).setOrigin(0, 0.5);
    this.hpText = this.add
      .text(116, 16, '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' })
      .setOrigin(0.5);

    this.xpBarBg = this.add.rectangle(116, 34, 170, 8, 0x1a1426).setStrokeStyle(1, 0x3b2c54);
    this.xpBarFill = this.add.rectangle(32, 34, 0, 6, 0x9b5de5).setOrigin(0, 0.5);
    this.xpText = this.add
      .text(208, 34, '', { fontFamily: 'monospace', fontSize: '9px', color: '#d0bfff' })
      .setOrigin(0, 0.5);

    this.waveText = this.add
      .text(350, 20, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f5e6e8',
      })
      .setOrigin(0.5);

    this.enemyCountText = this.add
      .text(350, 36, '', { fontFamily: 'monospace', fontSize: '9px', color: '#c9a9b0' })
      .setOrigin(0.5);

    this.add.image(492, 24, 'essence_icon').setScale(1.8).setTint(0xff4d6d);
    this.essenceText = this.add
      .text(506, 24, '', { fontFamily: 'monospace', fontSize: '11px', color: '#f4a261' })
      .setOrigin(0, 0.5);
  }

  createArenaSprites() {
    this.heroSprite = this.add.sprite(184, 188, 'knight_0').setScale(3).play('knight_idle');
    this.add
      .text(184, 134, 'Kaelen (You)', { fontFamily: 'monospace', fontSize: '10px', color: '#f5e6e8' })
      .setOrigin(0.5);

    this.shieldBarText = this.add
      .text(184, 148, '', { fontFamily: 'monospace', fontSize: '9px', color: '#4cc9f0' })
      .setOrigin(0.5);

    this.heroStatsText = this.add
      .text(184, 242, '', { fontFamily: 'monospace', fontSize: '9px', color: '#d8b4bc', align: 'center' })
      .setOrigin(0.5);

    this.adrenalineBadge = this.add
      .text(184, 268, 'ADRENALINE +50% SPD!', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffbe0b',
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.enemySprite = this.add.sprite(465, 188, 'muddy_0').setFlipX(true);
    this.enemyNameText = this.add
      .text(465, 122, '', { fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#ffb3c1' })
      .setOrigin(0.5);

    this.enemyHpBg = this.add.rectangle(465, 138, 120, 10, 0x261016).setStrokeStyle(1, 0x6b2030);
    this.enemyHpFill = this.add.rectangle(406, 138, 118, 8, 0xff4d6d).setOrigin(0, 0.5);
    this.enemyHpText = this.add
      .text(465, 240, '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffb3c1' })
      .setOrigin(0.5);
  }

  createControls() {
    this.surgeBtn = createButton(
      this,
      86,
      330,
      142,
      36,
      'SURGE [Space]',
      () => this.triggerBloodSurge(),
      { bgColor: 0x5c111e, hoverColor: 0x85182b, borderColor: 0xff4d6d, fontSize: '9px', sfx: 'sfx_surge' }
    );

    this.shieldBtn = createButton(
      this,
      238,
      330,
      142,
      36,
      'SHIELD [E]',
      () => this.triggerBloodShield(),
      { bgColor: 0x162a3a, hoverColor: 0x204059, borderColor: 0x4cc9f0, fontSize: '9px', sfx: 'sfx_shield' }
    );

    this.flaskBtn = createButton(
      this,
      384,
      330,
      126,
      36,
      'FLASK (0) [Q]',
      () => this.triggerIronFlask(),
      { bgColor: 0x2b2112, hoverColor: 0x47361c, borderColor: 0xf4a261, fontSize: '9px', sfx: 'sfx_shield' }
    );

    this.pactsBtn = createButton(
      this,
      534,
      330,
      148,
      36,
      'PACTS (0)\n[Tab]',
      () => this.toggleActivePactsModal(),
      { fontSize: '9px' }
    );
  }

  spawnWave() {
    this.waveEnemies = getWaveEnemies(this.wave);
    this.enemyIndex = 0;
    if (this.hiredHelpers.has('bone_golem')) {
      this.golemBlocks = 3;
    }
    if (this.hero.waveShield > 0) {
      this.hero.shield += this.hero.waveShield;
      this.spawnFloatingText(184, 140, `+${this.hero.waveShield} AEGIS`, '#4cc9f0');
    }
    if (this.wave === 1 && !this.shownOnboardingTip) {
      this.shownOnboardingTip = true;
      this.onboardingTip = this.add
        .text(320, 68, 'Auto-battle active! Tap SURGE [Space] to spend HP for 3x damage.', {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#ffbe0b',
          backgroundColor: '#1a0d13',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(25);
      this.time.delayedCall(6000, () => {
        if (this.onboardingTip) {
          this.onboardingTip.destroy();
          this.onboardingTip = null;
        }
      });
    }
    this.spawnCurrentEnemy();
  }

  spawnCurrentEnemy() {
    this.enemy = this.waveEnemies[this.enemyIndex];
    this.enemyAtkTimer = 0;
    this.tweens.killTweensOf(this.enemySprite);
    this.enemySprite
      .setAlpha(1)
      .setAngle(0)
      .setScale(this.enemy.scale)
      .setTint(this.enemy.tint)
      .play(`${this.enemy.spriteKey}_idle`);
    this.refreshUI();
    this.tryFleshBurst();
  }

  getEffectiveAtk() {
    return computeEffectiveAtk(this.hero);
  }

  getEffectiveAtkSpd() {
    return computeEffectiveAtkSpd(this.hero);
  }

  update(_time, delta) {
    if (this.paused || this.gameOver || !this.enemy || this.enemy.hp <= 0) return;

    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - delta);
      if (this.shieldTimer === 0) {
        this.hero.tempShield = 0;
        this.refreshUI();
      }
    }
    if (this.shieldCd > 0) {
      this.shieldCd = Math.max(0, this.shieldCd - delta);
    }

    this.updateHelpers(delta);

    const heroInterval = 1000 / this.getEffectiveAtkSpd();
    this.heroAtkTimer += delta;
    if (this.heroAtkTimer >= heroInterval) {
      this.heroAtkTimer -= heroInterval;
      this.heroAttack(1);
    }

    if (!this.enemy || this.enemy.hp <= 0) {
      this.refreshControls();
      return;
    }

    let enemySpd = this.enemy.atkSpd;
    if (this.enemy.isBoss && this.enemy.hp / this.enemy.maxHp < 0.4) {
      if (!this.enemy.enraged) {
        this.enemy.enraged = true;
        this.refreshUI();
      }
      enemySpd = this.enemy.atkSpd * 1.4;
    }

    const enemyInterval = 1000 / enemySpd;
    this.enemyAtkTimer += delta;
    if (this.enemyAtkTimer >= enemyInterval) {
      this.enemyAtkTimer -= enemyInterval;
      this.enemyAttack();
    }

    this.refreshControls();
  }

  updateHelpers(delta) {
    if (this.hiredHelpers.has('blood_imp')) {
      this.impTimer += delta;
      if (this.impTimer >= 2000) {
        this.impTimer -= 2000;
        const impDmg = Math.max(8, Math.round(this.getEffectiveAtk() * 0.8));
        const bolt = this.add.rectangle(108, 168, 8, 5, 0xff4d6d).setDepth(24);
        this.tweens.add({
          targets: bolt,
          x: this.enemySprite.x,
          y: this.enemySprite.y,
          duration: 140,
          onComplete: () => {
            bolt.destroy();
            if (!this.gameOver && !this.paused) this.damageEnemy(impDmg, '#ff758f', `${impDmg}`);
          },
        });
      }
    }

    if (this.hiredHelpers.has('siphon_wisp')) {
      this.wispTimer += delta;
      if (this.wispTimer >= 1000) {
        this.wispTimer -= 1000;
        this.healHero(3, false, false);
        this.refreshUI();
      }
    }
  }

  heroAttack(mult = 1, isSurge = false) {
    if (!this.enemy || this.enemy.hp <= 0) return;

    const { dmg, isCrit } = computeHeroHit(this.hero, mult);

    this.damageEnemy(dmg, isCrit || isSurge ? '#ffbe0b' : '#ffffff', isCrit ? `${dmg}!` : `${dmg}`);
    this.spawnSlashEffect(isSurge || isCrit);

    if (this.hero.lifesteal > 0) {
      this.healHero(this.hero.lifesteal, true, false);
      this.refreshUI();
    }

    this.tweens.add({
      targets: this.heroSprite,
      x: 222,
      duration: 85,
      yoyo: true,
      ease: 'Power2',
    });
    playSfx(this, isSurge ? 'sfx_surge' : 'sfx_hit', isSurge ? 0.5 : 0.3);
  }

  damageEnemy(amount, color = '#ffffff', label = null) {
    if (!this.enemy || this.enemy.hp <= 0) return;
    this.enemy.hp = Math.max(0, this.enemy.hp - amount);
    this.flashSprite(this.enemySprite);
    this.spawnFloatingText(465, 155, label ?? `-${amount}`, color);

    if (this.enemy.hp <= 0) {
      this.onEnemyKilled();
    } else {
      this.refreshUI();
    }
  }

  enemyAttack() {
    if (this.gameOver || !this.enemy) return;

    if (this.golemBlocks > 0) {
      this.golemBlocks -= 1;
      this.spawnFloatingText(184, 155, 'GOLEM BLOCK!', '#b8c0cc');
      this.refreshUI();
      return;
    }

    const { hpDamage } = absorbDamage(this.hero, this.enemy.atk);

    if (hpDamage > 0) {
      this.flashSprite(this.heroSprite);
      this.spawnFloatingText(184, 155, `-${hpDamage}`, '#ff4d6d');
    } else {
      this.spawnFloatingText(184, 155, 'BLOCKED', '#4cc9f0');
    }

    if (this.enemy.leech > 0 && this.enemy.hp > 0) {
      this.enemy.hp = Math.min(this.enemy.maxHp, this.enemy.hp + this.enemy.leech);
    }

    if (this.hero.hp <= 0) {
      this.onHeroDeath();
      return;
    }
    this.refreshUI();
  }

  triggerBloodSurge() {
    if (this.paused || this.gameOver || !this.enemy || this.enemy.hp <= 0) return;
    if (this.onboardingTip) {
      this.onboardingTip.destroy();
      this.onboardingTip = null;
    }
    const cost = Math.max(10, Math.round(this.hero.hp * 0.1));
    if (this.hero.hp <= cost) return;

    this.spendHp(cost, 'hp');
    this.cameras.main.shake(110, 0.008);
    this.heroAttack(3, true);
  }

  triggerBloodShield() {
    if (this.paused || this.gameOver || this.shieldCd > 0) return;
    const cost = Math.round(this.hero.maxHp * 0.15);
    if (this.hero.hp <= cost) return;

    this.spendHp(cost, 'hp');
    const gain = Math.round(this.hero.maxHp * 0.35);
    this.hero.tempShield = (this.hero.tempShield || 0) + gain;
    this.shieldTimer = 5000;
    this.shieldCd = 8000;
    playSfx(this, 'sfx_shield', 0.45);
    this.spawnFloatingText(184, 140, `+${gain} SHIELD`, '#4cc9f0');
    this.refreshUI();
  }

  triggerIronFlask() {
    if (this.paused || this.gameOver || this.hero.flaskCharges <= 0) return;
    const cost = Math.max(1, Math.round(this.hero.hp * 0.3));
    if (this.hero.hp <= cost) return;

    this.hero.flaskCharges -= 1;
    this.spendHp(cost, 'hp');
    const shieldGain = cost * 2;
    this.hero.tempShield = (this.hero.tempShield || 0) + shieldGain;
    this.shieldTimer = Math.max(this.shieldTimer, 6000);
    playSfx(this, 'sfx_shield', 0.5);
    this.spawnFloatingText(184, 138, `FLASK +${shieldGain} SHIELD`, '#f4a261');
    this.refreshUI();
  }

  spendHp(amount, field = 'hp') {
    applySpendHp(this.hero, amount, field);
    this.spawnFloatingText(184, 175, `-${amount} HP`, '#e63946');
    this.tryFleshBurst();
    this.refreshUI();
  }

  tryFleshBurst() {
    if (!this.enemy || this.enemy.hp <= 0) return;
    const burst = consumeFleshBurst(this.hero);
    if (burst <= 0) return;

    this.spawnFloatingText(320, 130, `FLESH BURST ${burst}!`, '#ff9f1c');
    this.damageEnemy(burst, '#ff9f1c', `${burst}!`);
  }

  healHero(amount, showFloat = true, allowOverheal = true) {
    const { healed, essenceGained } = applyHeal(this.hero, amount, allowOverheal);
    if (showFloat && healed > 0) {
      this.spawnFloatingText(184, 142, `+${healed} HP`, '#80ed99');
    }

    if (essenceGained > 0) {
      this.runEssence += essenceGained;
      playSfx(this, 'sfx_essence', 0.35);
      this.spawnFloatingText(184, 126, `+${essenceGained} Essence`, '#f4a261');
    }
  }

  onEnemyKilled() {
    this.kills += 1;
    if (this.enemy.bloodDrop > 0) {
      const mult = this.hiredHelpers.has('siphon_wisp') ? 1.25 : 1;
      this.healHero(Math.round(this.enemy.bloodDrop * mult), true);
    }
    if (this.enemy.essenceDrop > 0) {
      const gained = Math.max(1, Math.round(this.enemy.essenceDrop * this.hero.essenceMult));
      this.runEssence += gained;
      playSfx(this, 'sfx_essence', 0.5);
      this.spawnFloatingText(465, 135, `+${gained} Essence!`, '#f4a261');
    }

    this.addXp(this.enemy.xp);
    this.refreshUI();

    this.playEnemyDeathEffect(() => {
      if (this.gameOver) return;
      if (this.enemyIndex + 1 < this.waveEnemies.length) {
        this.enemyIndex += 1;
        this.spawnCurrentEnemy();
      } else {
        this.paused = true;
        this.healHero(Math.round(this.hero.maxHp * 0.2), true, false);
        this.refreshUI();
        this.spawnFloatingText(320, 110, `WAVE ${this.wave} CLEARED!`, '#ffbe0b');
        this.time.delayedCall(650, () => this.openPostWaveFlow());
      }
    });
  }

  openPostWaveFlow() {
    cgGameplayStop();
    const triggerGambler = this.wave >= 2 && this.wave % 5 !== 0 && Math.random() < 0.35;
    if (triggerGambler) {
      this.modalContainer = createGamblerModal(this, {
        hero: this.hero,
        onSpendHp: (amount, field) => this.spendHp(amount, field),
        onWinRelic: (relic) => {
          relic.apply(this.hero, this);
          this.pactCounts.set(relic.name, (this.pactCounts.get(relic.name) || 0) + 1);
          this.refreshUI();
        },
        onClose: () => {
          if (this.modalContainer) {
            this.modalContainer.destroy();
            this.modalContainer = null;
          }
          this.openBloodPactModal();
        },
      });
      return;
    }
    this.openBloodPactModal();
  }

  hireHelper(helper) {
    if (this.hiredHelpers.has(helper.id)) return;
    this.hiredHelpers.add(helper.id);
    if (helper.id === 'bone_golem') {
      this.golemBlocks = 3;
    }

    const slotIdx = this.helperSlots.length;
    const hx = 96;
    const hy = 154 + slotIdx * 38;
    const sprite = this.add
      .sprite(hx, hy, `${helper.spriteKey}_0`)
      .setScale(1.9)
      .setTint(helper.tint)
      .play(`${helper.spriteKey}_idle`);
    this.helperSlots.push(sprite);
  }

  spawnSlashEffect(isHeavy = false) {
    const hiltX = this.enemySprite.x - 6;
    const hiltY = this.enemySprite.y + 20;
    const arcColor = isHeavy ? 0xff4d6d : 0xffffff;
    const radius = isHeavy ? 46 : 36;

    const arc = this.add.graphics({ x: hiltX, y: hiltY }).setDepth(25);
    arc.lineStyle(isHeavy ? 6 : 4, arcColor, 0.9);
    arc.beginPath();
    arc.arc(0, 0, radius, Phaser.Math.DegToRad(-135), Phaser.Math.DegToRad(-15), false);
    arc.strokePath();

    this.tweens.add({
      targets: arc,
      alpha: 0,
      scaleX: 1.15,
      scaleY: 1.15,
      duration: 160,
      ease: 'Power2',
      onComplete: () => arc.destroy(),
    });

    const sword = this.add
      .image(hiltX, hiltY, isHeavy ? 'sword_surge' : 'sword_normal')
      .setOrigin(0.5, 0.9)
      .setScale(isHeavy ? 2.3 : 1.9)
      .setAngle(-45)
      .setDepth(26);

    this.tweens.add({
      targets: sword,
      angle: 75,
      alpha: 0,
      duration: 160,
      ease: 'Power2',
      onComplete: () => sword.destroy(),
    });
  }

  playEnemyDeathEffect(onComplete) {
    const x = this.enemySprite.x;
    const y = this.enemySprite.y;

    this.enemySprite.anims.stop();
    this.tweens.add({
      targets: this.enemySprite,
      scaleX: 0.1,
      scaleY: 0.1,
      alpha: 0,
      angle: 20,
      duration: 240,
      ease: 'Power2',
      onComplete,
    });

    for (let i = 0; i < 10; i++) {
      const p = this.add
        .rectangle(x, y, 4, 4, i % 2 === 0 ? 0xe63946 : 0xff758f)
        .setDepth(24);
      const angle = (Math.PI * 2 * i) / 10 + Phaser.Math.FloatBetween(-0.2, 0.2);
      const dist = Phaser.Math.Between(18, 42);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        duration: 280,
        onComplete: () => p.destroy(),
      });
    }

    const skull = this.add.image(x, y - 8, 'skull').setScale(1.8).setDepth(27);
    this.tweens.add({
      targets: skull,
      y: y - 34,
      alpha: 0,
      duration: 500,
      onComplete: () => skull.destroy(),
    });
  }

  grantLevelUp() {
    this.hero.level += 1;
    this.hero.xpNeeded = 30 + (this.hero.level - 1) * 20;
    this.hero.maxHp += 20;
    this.hero.atk += 1;
    this.healHero(Math.round(this.hero.maxHp * 0.1), false, false);
    playSfx(this, 'sfx_level_up', 0.45);
    this.spawnFloatingText(184, 112, `LEVEL UP! Lv ${this.hero.level}`, '#c77dff');
  }

  addXp(amount) {
    this.hero.xp += amount;
    while (this.hero.xp >= this.hero.xpNeeded) {
      this.hero.xp -= this.hero.xpNeeded;
      this.grantLevelUp();
    }
  }

  openBloodPactModal() {
    this.paused = true;
    this.refreshControls();
    this.modalContainer = createBloodPactModal(this, {
      wave: this.wave,
      hero: this.hero,
      hiredHelperIds: this.hiredHelpers,
      onSpendHp: (amount, field) => this.spendHp(amount, field),
      onAcceptCard: (card) => {
        if (card.category === 'helper') {
          this.hireHelper(card);
        } else {
          card.apply(this.hero, this);
        }
        this.pactCounts.set(card.name, (this.pactCounts.get(card.name) || 0) + 1);
      },
      onClose: () => this.closeModalAndNextWave(),
    });
  }

  closeModalAndNextWave() {
    if (this.modalContainer) {
      this.modalContainer.destroy();
      this.modalContainer = null;
    }
    this.wave += 1;
    this.paused = false;
    this.spawnWave();
    cgGameplayStart();
  }

  toggleActivePactsModal() {
    if (this.gameOver || this.modalContainer || this.pauseMenuContainer) return;
    if (this.pactsModalContainer) {
      this.closeActivePactsModal();
      return;
    }

    this.paused = true;
    cgGameplayStop();
    this.refreshControls();
    this.pactsModalContainer = createActivePactsModal(this, {
      pactCounts: this.pactCounts,
      onClose: () => this.closeActivePactsModal(),
    });
  }

  closeActivePactsModal() {
    if (this.pactsModalContainer) {
      this.pactsModalContainer.destroy();
      this.pactsModalContainer = null;
    }
    this.paused = false;
    cgGameplayStart();
    this.refreshControls();
  }

  togglePauseMenu() {
    if (this.gameOver || this.modalContainer) return;
    if (this.pactsModalContainer) {
      this.closeActivePactsModal();
      return;
    }
    if (this.pauseMenuContainer) {
      this.closePauseMenu();
      return;
    }

    this.paused = true;
    cgGameplayStop();
    this.refreshControls();
    this.pauseMenuContainer = createPauseMenuModal(this, {
      onResume: () => this.closePauseMenu(),
      onFinish: () => {
        this.closePauseMenu();
        this.onHeroDeath(true);
      },
      onQuit: () => this.scene.start('TitleScene'),
    });
  }

  closePauseMenu() {
    if (this.pauseMenuContainer) {
      this.pauseMenuContainer.destroy();
      this.pauseMenuContainer = null;
    }
    this.paused = false;
    cgGameplayStart();
    this.refreshControls();
  }

  onHeroDeath(voluntary = false) {
    this.gameOver = true;
    this.paused = true;
    cgGameplayStop();
    this.refreshControls();

    this.save.crimsonEssence += this.runEssence;
    if (this.wave > this.save.bestWave) {
      this.save.bestWave = this.wave;
    }
    writeSave(this.save);

    createRunSummaryModal(this, {
      voluntary,
      wave: this.wave,
      kills: this.kills,
      runEssence: this.runEssence,
      onAltar: () => this.scene.start('CampScene'),
      onRetry: () => this.scene.restart(),
    });
  }

  refreshUI() {
    const hpRatio = Math.max(0, this.hero.hp / this.hero.maxHp);
    this.hpBarFill.width = Math.max(0, 168 * hpRatio);
    this.hpText.setText(`${this.hero.hp} / ${this.hero.maxHp} HP`);

    const xpRatio = Math.min(1, this.hero.xp / this.hero.xpNeeded);
    this.xpBarFill.width = 168 * xpRatio;
    this.xpText.setText(`Lv ${this.hero.level} (${this.hero.xp}/${this.hero.xpNeeded})`);

    this.waveText.setText(`WAVE ${this.wave}${this.enemy?.isBoss ? ' (BOSS)' : ''}`);
    this.enemyCountText.setText(`Enemy ${this.enemyIndex + 1} / ${this.waveEnemies.length}`);
    this.essenceText.setText(`Essence: +${this.runEssence}`);

    const totalShield = this.hero.shield + (this.hero.tempShield || 0);
    const shieldParts = [];
    if (totalShield > 0) shieldParts.push(`Shield: ${totalShield}`);
    if (this.golemBlocks > 0) shieldParts.push(`Golem: ${this.golemBlocks}`);
    this.shieldBarText.setText(shieldParts.join(' | '));

    const effSpd = this.getEffectiveAtkSpd().toFixed(2);
    const critPct = Math.round(this.hero.critChance * 100);
    this.heroStatsText.setText(
      `ATK ${this.getEffectiveAtk()} | SPD ${effSpd}/s\nLS ${this.hero.lifesteal} | CRIT ${critPct}%`
    );
    this.adrenalineBadge.setVisible(hpRatio < 0.3 && this.hero.hp > 0);
    this.vignette.setStrokeStyle(6, 0xe63946, hpRatio < 0.25 ? 0.65 : 0);

    if (this.enemy) {
      const eRatio = Math.max(0, this.enemy.hp / this.enemy.maxHp);
      this.enemyHpFill.width = Math.max(0, 118 * eRatio);
      this.enemyNameText.setText(`${this.enemy.name}${this.enemy.enraged ? ' [ENRAGED]' : ''}`);
      this.enemyHpText.setText(`${this.enemy.hp} / ${this.enemy.maxHp}`);
    }

    let totalPacts = 0;
    for (const c of this.pactCounts.values()) totalPacts += c;
    this.pactsBtn.txt.setText(`PACTS (${totalPacts})\n[Tab]`);
    this.refreshControls();
  }

  refreshControls() {
    const enemyAlive = Boolean(this.enemy && this.enemy.hp > 0);
    const cdSec = Math.ceil(this.shieldCd / 1000);
    const key = `${this.paused}|${enemyAlive}|${this.hero.hp}|${this.hero.maxHp}|${cdSec}|${this.hero.flaskCharges}`;
    if (key === this.lastControlStateKey) return;
    this.lastControlStateKey = key;

    const surgeCost = Math.max(10, Math.round(this.hero.hp * 0.1));
    this.surgeBtn.txt.setText(`SURGE (-${surgeCost} HP)\n[Space]`);
    this.surgeBtn.setEnabled(!this.paused && enemyAlive && this.hero.hp > surgeCost);

    const shieldCost = Math.round(this.hero.maxHp * 0.15);
    this.shieldBtn.txt.setText(
      this.shieldCd > 0 ? `SHIELD (${cdSec}s)\n[E]` : `SHIELD (-${shieldCost} HP)\n[E]`
    );
    this.shieldBtn.setEnabled(!this.paused && this.shieldCd <= 0 && this.hero.hp > shieldCost);

    const flaskCost = Math.max(1, Math.round(this.hero.hp * 0.3));
    this.flaskBtn.txt.setText(`FLASK (${this.hero.flaskCharges})\n[Q]`);
    this.flaskBtn.setEnabled(
      !this.paused && this.hero.flaskCharges > 0 && this.hero.hp > flaskCost
    );
  }

  flashSprite(sprite) {
    sprite.setTintFill(0xffffff);
    this.time.delayedCall(75, () => {
      if (!sprite.scene) return;
      if (sprite === this.enemySprite && this.enemy) {
        sprite.setTint(this.enemy.tint);
      } else {
        sprite.clearTint();
      }
    });
  }

  spawnFloatingText(x, y, text, color) {
    const txt = this.add
      .text(x + Phaser.Math.Between(-14, 14), y, text, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.tweens.add({
      targets: txt,
      y: y - 24,
      alpha: 0,
      duration: 650,
      onComplete: () => txt.destroy(),
    });
  }
}
