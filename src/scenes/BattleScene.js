import * as Phaser from 'phaser';
import { getWaveEnemies } from '../data/enemies.js';
import { drawRandomPacts, getPactCost } from '../data/pacts.js';
import { createRunHero, loadSave, writeSave } from '../state/gameState.js';
import { createButton, drawDungeonBackdrop, playSfx } from '../ui/helpers.js';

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
    this.activePacts = [];
    this.paused = false;
    this.gameOver = false;

    this.heroAtkTimer = 0;
    this.enemyAtkTimer = 0;
    this.shieldTimer = 0;
    this.shieldCd = 0;

    this.createHUD();
    this.createArenaSprites();
    this.createControls();
    this.spawnWave();

    this.input.keyboard.on('keydown-SPACE', () => this.triggerBloodSurge());
    this.input.keyboard.on('keydown-E', () => this.triggerBloodShield());
    this.input.keyboard.on('keydown-ESC', () => this.togglePauseMenu());
  }

  createHUD() {
    // Low-HP red vignette border
    this.vignette = this.add
      .rectangle(320, 180, 636, 356)
      .setStrokeStyle(6, 0xe63946, 0)
      .setDepth(20);

    // Top Left: Hero HP & XP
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

    // Top Center: Wave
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

    // Top Right: Run Crimson Essence
    this.add.image(492, 24, 'essence_icon').setScale(1.8).setTint(0xff4d6d);
    this.essenceText = this.add
      .text(506, 24, '', { fontFamily: 'monospace', fontSize: '11px', color: '#f4a261' })
      .setOrigin(0, 0.5);
  }

  createArenaSprites() {
    // Hero
    this.heroSprite = this.add.sprite(170, 188, 'knight_0').setScale(3).play('knight_idle');
    this.add
      .text(170, 134, 'Kaelen (You)', { fontFamily: 'monospace', fontSize: '10px', color: '#f5e6e8' })
      .setOrigin(0.5);

    this.shieldBarText = this.add
      .text(170, 148, '', { fontFamily: 'monospace', fontSize: '9px', color: '#4cc9f0' })
      .setOrigin(0.5);

    this.heroStatsText = this.add
      .text(170, 242, '', { fontFamily: 'monospace', fontSize: '9px', color: '#d8b4bc', align: 'center' })
      .setOrigin(0.5);

    this.adrenalineBadge = this.add
      .text(170, 260, 'ADRENALINE +50% SPD!', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffbe0b',
      })
      .setOrigin(0.5)
      .setVisible(false);

    // Enemy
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
      105,
      330,
      176,
      36,
      'BLOOD SURGE [Space]',
      () => this.triggerBloodSurge(),
      { bgColor: 0x5c111e, hoverColor: 0x85182b, borderColor: 0xff4d6d, fontSize: '10px', sfx: 'sfx_surge' }
    );

    this.shieldBtn = createButton(
      this,
      295,
      330,
      176,
      36,
      'BLOOD SHIELD [E]',
      () => this.triggerBloodShield(),
      { bgColor: 0x162a3a, hoverColor: 0x204059, borderColor: 0x4cc9f0, fontSize: '10px', sfx: 'sfx_shield' }
    );

    this.pactSummaryText = this.add
      .text(404, 330, 'Pacts: None', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#c9a9b0',
        wordWrap: { width: 220 },
      })
      .setOrigin(0, 0.5);
  }

  spawnWave() {
    this.waveEnemies = getWaveEnemies(this.wave);
    this.enemyIndex = 0;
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
  }

  getEffectiveAtk() {
    let atk = this.hero.atk;
    if (this.hero.desperateMight) {
      const missingPct = Math.max(0, (this.hero.maxHp - this.hero.hp) / this.hero.maxHp);
      atk = Math.round(atk * (1 + missingPct));
    }
    return atk;
  }

  getEffectiveAtkSpd() {
    const lowHp = this.hero.hp / this.hero.maxHp < 0.3;
    return lowHp ? this.hero.atkSpd * 1.5 : this.hero.atkSpd;
  }

  update(_time, delta) {
    if (this.paused || this.gameOver || !this.enemy || this.enemy.hp <= 0) return;

    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - delta);
      if (this.shieldTimer === 0) this.hero.shield = 0;
    }
    if (this.shieldCd > 0) {
      this.shieldCd = Math.max(0, this.shieldCd - delta);
    }

    // Hero auto-attack
    const heroInterval = 1000 / this.getEffectiveAtkSpd();
    this.heroAtkTimer += delta;
    if (this.heroAtkTimer >= heroInterval) {
      this.heroAtkTimer -= heroInterval;
      this.heroAttack(1);
    }

    if (!this.enemy || this.enemy.hp <= 0) return;

    // Boss Enrage (< 40% HP)
    let enemySpd = this.enemy.atkSpd;
    if (this.enemy.isBoss && this.enemy.hp / this.enemy.maxHp < 0.4) {
      this.enemy.enraged = true;
      enemySpd = 1.0;
    }

    // Enemy auto-attack
    const enemyInterval = 1000 / enemySpd;
    this.enemyAtkTimer += delta;
    if (this.enemyAtkTimer >= enemyInterval) {
      this.enemyAtkTimer -= enemyInterval;
      this.enemyAttack();
    }

    this.refreshControls();
  }

  heroAttack(mult = 1, isSurge = false) {
    if (!this.enemy || this.enemy.hp <= 0) return;

    let dmg = Math.round(this.getEffectiveAtk() * mult);
    const isCrit = Math.random() < this.hero.critChance;
    if (isCrit) dmg *= 2;

    this.damageEnemy(dmg, isCrit || isSurge ? '#ffbe0b' : '#ffffff', isCrit ? `${dmg}!` : `${dmg}`);
    this.spawnSlashEffect(isSurge || isCrit);

    if (this.hero.lifesteal > 0) {
      this.healHero(this.hero.lifesteal, false);
    }

    this.tweens.add({
      targets: this.heroSprite,
      x: 215,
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

    let dmg = Math.round(this.enemy.atk * this.hero.damageTakenMult);
    if (this.hero.shield > 0) {
      const absorbed = Math.min(this.hero.shield, dmg);
      this.hero.shield -= absorbed;
      dmg -= absorbed;
    }

    if (dmg > 0) {
      this.hero.hp = Math.max(0, this.hero.hp - dmg);
      this.flashSprite(this.heroSprite);
      this.spawnFloatingText(170, 155, `-${dmg}`, '#ff4d6d');
    } else {
      this.spawnFloatingText(170, 155, 'BLOCKED', '#4cc9f0');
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
    if (this.paused || this.gameOver || !this.enemy) return;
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
    this.hero.shield += Math.round(this.hero.maxHp * 0.35);
    this.shieldTimer = 5000;
    this.shieldCd = 8000;
    playSfx(this, 'sfx_shield', 0.45);
    this.spawnFloatingText(170, 140, `+${this.hero.shield} SHIELD`, '#4cc9f0');
    this.refreshUI();
  }

  spendHp(amount, field = 'hp') {
    if (field === 'maxHp') {
      this.hero.maxHp = Math.max(20, this.hero.maxHp - amount);
      this.hero.hp = Math.min(this.hero.hp, this.hero.maxHp);
    } else {
      this.hero.hp = Math.max(1, this.hero.hp - amount);
    }

    this.spawnFloatingText(170, 175, `-${amount} HP`, '#e63946');

    if (this.hero.piggyBank && this.enemy && this.enemy.hp > 0) {
      this.hero.sacrificedPool += Math.round(amount * 0.2);
      if (this.hero.sacrificedPool >= 25) {
        const burst = this.hero.sacrificedPool * 2;
        this.hero.sacrificedPool = 0;
        this.spawnFloatingText(320, 130, `FLESH BURST ${burst}!`, '#ff9f1c');
        this.damageEnemy(burst, '#ff9f1c', `${burst}!`);
      }
    }
    this.refreshUI();
  }

  healHero(amount, showFloat = true) {
    if (amount <= 0) return;
    const missing = this.hero.maxHp - this.hero.hp;
    const healed = Math.min(missing, amount);
    const overheal = amount - healed;

    this.hero.hp += healed;
    if (showFloat && healed > 0) {
      this.spawnFloatingText(170, 142, `+${healed} HP`, '#80ed99');
    }

    if (overheal > 0) {
      const gained = Math.max(1, Math.round(overheal * this.hero.overhealBonus));
      this.runEssence += gained;
      playSfx(this, 'sfx_essence', 0.35);
      this.spawnFloatingText(170, 126, `+${gained} Essence`, '#f4a261');
    }
  }

  onEnemyKilled() {
    this.kills += 1;
    if (this.enemy.bloodDrop > 0) {
      this.healHero(this.enemy.bloodDrop, true);
    }
    if (this.enemy.essenceDrop > 0) {
      this.runEssence += this.enemy.essenceDrop;
      playSfx(this, 'sfx_essence', 0.5);
      this.spawnFloatingText(465, 135, `+${this.enemy.essenceDrop} Essence!`, '#f4a261');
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
        this.spawnFloatingText(320, 110, `WAVE ${this.wave} CLEARED!`, '#ffbe0b');
        this.time.delayedCall(650, () => this.openBloodPactModal());
      }
    });
  }

  spawnSlashEffect(isHeavy = false) {
    const hiltX = this.enemySprite.x - 6;
    const hiltY = this.enemySprite.y + 20;
    const arcColor = isHeavy ? 0xff4d6d : 0xffffff;
    const radius = isHeavy ? 46 : 36;

    // Curved slash arc centered on the sword hilt, tracing the blade tip (-135° to -15°)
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

    // Sword pivots from the exact same hilt and sweeps across the arc (-45° to +75°)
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

    // Pixel blood burst particles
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

  addXp(amount) {
    this.hero.xp += amount;
    while (this.hero.xp >= this.hero.xpNeeded) {
      this.hero.xp -= this.hero.xpNeeded;
      this.hero.level += 1;
      this.hero.xpNeeded = 30 + (this.hero.level - 1) * 20;
      this.hero.maxHp += 20;
      this.hero.atk += 1;
      this.healHero(Math.round(this.hero.maxHp * 0.1), false);
      playSfx(this, 'sfx_level_up', 0.45);
      this.spawnFloatingText(170, 112, `LEVEL UP! Lv ${this.hero.level}`, '#c77dff');
    }
  }

  openBloodPactModal() {
    this.paused = true;
    this.modalContainer = this.add.container(0, 0).setDepth(50);

    const backdrop = this.add.rectangle(320, 180, 640, 360, 0x090407, 0.86).setInteractive();
    const panel = this.add.rectangle(320, 180, 560, 270, 0x1a0d13).setStrokeStyle(2, 0x9e2a3b);

    const vael = this.add.sprite(84, 86, 'vael_0').setScale(2.2).play('vael_idle');
    const title = this.add.text(118, 70, `WAVE ${this.wave} CLEARED — VAEL, THE BLOOD BROKER`, {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#e63946',
    });
    const quote = this.add.text(118, 88, '"Choose a Blood Pact... if your veins can afford it."', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#c9a9b0',
    });

    this.modalContainer.add([backdrop, panel, vael, title, quote]);
    this.pactCardContainer = this.add.container(0, 0);
    this.modalContainer.add(this.pactCardContainer);

    const renderCards = () => {
      this.pactCardContainer.removeAll(true);
      const choices = drawRandomPacts(3);

      choices.forEach((pact, i) => {
        const cx = 148 + i * 172;
        const cy = 182;
        const costInfo = getPactCost(pact, this.hero);

        const cardBg = this.add.rectangle(cx, cy, 156, 128, 0x26121a).setStrokeStyle(1, 0x7a2232);
        const nameTxt = this.add
          .text(cx, cy - 44, pact.name, {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#f5e6e8',
            align: 'center',
          })
          .setOrigin(0.5);
        const effTxt = this.add
          .text(cx, cy - 14, pact.effectText, {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: '#95d5b2',
            align: 'center',
            wordWrap: { width: 140 },
          })
          .setOrigin(0.5);
        const costTxt = this.add
          .text(cx, cy + 16, `${pact.costLabel} (-${costInfo.amount})`, {
            fontFamily: 'monospace',
            fontSize: '9px',
            fontStyle: 'bold',
            color: '#ff4d6d',
            align: 'center',
          })
          .setOrigin(0.5);

        const buyBtn = createButton(
          this,
          cx,
          cy + 44,
          120,
          24,
          costInfo.canAfford ? 'ACCEPT PACT' : 'TOO WEAK',
          () => {
            this.spendHp(costInfo.amount, costInfo.field);
            pact.apply(this.hero);
            this.activePacts.push(pact.name);
            playSfx(this, 'sfx_pact_buy', 0.45);
            this.closeModalAndNextWave();
          },
          { enabled: costInfo.canAfford, fontSize: '9px', sfx: 'sfx_pact_buy' }
        );

        this.pactCardContainer.add([cardBg, nameTxt, effTxt, costTxt, buyBtn.container]);
      });

      const rerollCost = Math.max(1, Math.round(this.hero.hp * 0.15));
      const canReroll = this.hero.hp - rerollCost >= 1;
      const rerollBtn = createButton(
        this,
        240,
        282,
        150,
        26,
        `REROLL (-${rerollCost} HP)`,
        () => {
          this.spendHp(rerollCost, 'hp');
          renderCards();
        },
        { enabled: canReroll, fontSize: '10px' }
      );

      const skipBtn = createButton(
        this,
        408,
        282,
        130,
        26,
        'SKIP (FREE)',
        () => this.closeModalAndNextWave(),
        { fontSize: '10px' }
      );

      this.pactCardContainer.add([rerollBtn.container, skipBtn.container]);
    };

    renderCards();
  }

  closeModalAndNextWave() {
    if (this.modalContainer) {
      this.modalContainer.destroy();
      this.modalContainer = null;
    }
    this.wave += 1;
    this.paused = false;
    this.spawnWave();
  }

  togglePauseMenu() {
    if (this.gameOver || this.modalContainer) return;

    if (this.pauseMenuContainer) {
      this.closePauseMenu();
      return;
    }

    this.paused = true;
    this.refreshControls();

    const menu = this.add.container(0, 0).setDepth(55);
    menu.add(this.add.rectangle(320, 180, 640, 360, 0x090407, 0.82).setInteractive());
    menu.add(this.add.rectangle(320, 180, 260, 196, 0x1a0d13).setStrokeStyle(2, 0x9e2a3b));

    menu.add(
      this.add
        .text(320, 112, 'PAUSED', {
          fontFamily: 'monospace',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#e63946',
        })
        .setOrigin(0.5)
    );

    const resumeBtn = createButton(
      this,
      320,
      154,
      170,
      28,
      'LANJUTKAN',
      () => this.closePauseMenu(),
      { bgColor: 0x6b1424, hoverColor: 0x911d32, borderColor: 0xff4d6d, fontSize: '11px' }
    );

    const finishBtn = createButton(
      this,
      320,
      192,
      170,
      28,
      'SELESAI',
      () => {
        this.closePauseMenu();
        this.onHeroDeath(true);
      },
      { fontSize: '11px' }
    );

    const quitBtn = createButton(
      this,
      320,
      230,
      170,
      28,
      'QUIT',
      () => this.scene.start('TitleScene'),
      { bgColor: 0x261216, hoverColor: 0x4a1a22, borderColor: 0x6e2b36, fontSize: '11px' }
    );

    menu.add([resumeBtn.container, finishBtn.container, quitBtn.container]);
    this.pauseMenuContainer = menu;
  }

  closePauseMenu() {
    if (this.pauseMenuContainer) {
      this.pauseMenuContainer.destroy();
      this.pauseMenuContainer = null;
    }
    this.paused = false;
    this.refreshControls();
  }

  onHeroDeath(voluntary = false) {
    this.gameOver = true;
    this.paused = true;

    this.save.crimsonEssence += this.runEssence;
    if (this.wave > this.save.bestWave) {
      this.save.bestWave = this.wave;
    }
    writeSave(this.save);

    const overlay = this.add.container(0, 0).setDepth(60);
    overlay.add(this.add.rectangle(320, 180, 640, 360, 0x090407, 0.88).setInteractive());
    overlay.add(this.add.rectangle(320, 180, 380, 210, 0x1a0d13).setStrokeStyle(2, 0xe63946));

    overlay.add(
      this.add
        .text(320, 108, voluntary ? 'RUN ENDED' : 'YOUR VEINS RAN DRY', {
          fontFamily: 'monospace',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#e63946',
        })
        .setOrigin(0.5)
    );

    overlay.add(
      this.add
        .text(
          320,
          164,
          `Wave Reached: ${this.wave}\nEnemies Slain: ${this.kills}\nCrimson Essence Gained: +${this.runEssence}`,
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#f5e6e8',
            align: 'center',
            lineSpacing: 6,
          }
        )
        .setOrigin(0.5)
    );

    const campBtn = createButton(
      this,
      235,
      244,
      145,
      30,
      'RETURN TO ALTAR',
      () => this.scene.start('CampScene'),
      { bgColor: 0x6b1424, hoverColor: 0x911d32, borderColor: 0xff4d6d, fontSize: '10px' }
    );
    const retryBtn = createButton(
      this,
      405,
      244,
      145,
      30,
      'QUICK RETRY',
      () => this.scene.restart(),
      { fontSize: '10px' }
    );

    overlay.add([campBtn.container, retryBtn.container]);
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

    this.shieldBarText.setText(this.hero.shield > 0 ? `Shield: ${this.hero.shield}` : '');
    const effSpd = this.getEffectiveAtkSpd().toFixed(2);
    this.heroStatsText.setText(
      `ATK ${this.getEffectiveAtk()} | SPD ${effSpd}/s | LS ${this.hero.lifesteal}`
    );
    this.adrenalineBadge.setVisible(hpRatio < 0.3 && this.hero.hp > 0);
    this.vignette.setStrokeStyle(6, 0xe63946, hpRatio < 0.25 ? 0.65 : 0);

    if (this.enemy) {
      const eRatio = Math.max(0, this.enemy.hp / this.enemy.maxHp);
      this.enemyHpFill.width = Math.max(0, 118 * eRatio);
      this.enemyNameText.setText(`${this.enemy.name}${this.enemy.enraged ? ' [ENRAGED]' : ''}`);
      this.enemyHpText.setText(`${this.enemy.hp} / ${this.enemy.maxHp}`);
    }

    const pactLabel = this.activePacts.length > 0 ? this.activePacts.join(', ') : 'None';
    this.pactSummaryText.setText(`Pacts: ${pactLabel}`);
    this.refreshControls();
  }

  refreshControls() {
    const surgeCost = Math.max(10, Math.round(this.hero.hp * 0.1));
    this.surgeBtn.txt.setText(`SURGE (-${surgeCost} HP) [Space]`);
    this.surgeBtn.setEnabled(!this.paused && this.hero.hp > surgeCost);

    const shieldCost = Math.round(this.hero.maxHp * 0.15);
    const cdSec = Math.ceil(this.shieldCd / 1000);
    this.shieldBtn.txt.setText(
      this.shieldCd > 0 ? `SHIELD (${cdSec}s)` : `SHIELD (-${shieldCost} HP) [E]`
    );
    this.shieldBtn.setEnabled(!this.paused && this.shieldCd <= 0 && this.hero.hp > shieldCost);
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
