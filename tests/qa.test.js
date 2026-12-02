import test from 'node:test';
import assert from 'node:assert/strict';
import {
  absorbDamage,
  applyHeal,
  applySpendHp,
  computeEffectiveAtk,
  computeEffectiveAtkSpd,
  computeHeroHit,
  consumeFleshBurst,
} from '../src/data/combatRules.js';
import { ENEMY_TYPES, getWaveEnemies } from '../src/data/enemies.js';
import { HELPER_NPCS, RARE_RELICS } from '../src/data/helpersNpc.js';
import { BLOOD_PACTS, drawRandomPacts, getPactCost } from '../src/data/pacts.js';
import { ALTAR_UPGRADES, createRunHero, getAltarCost, loadSave } from '../src/state/gameState.js';

function freshHero(overrides = {}) {
  const hero = createRunHero(loadSave());
  return { ...hero, ...overrides };
}

test('QA: Lifesteal / Regen (allowOverheal=false) heals HP without granting Essence', () => {
  const hero = freshHero({ hp: 400, maxHp: 400, overhealBonus: 2.0, essenceMult: 2.0 });
  const res = applyHeal(hero, 5, false);
  assert.equal(res.healed, 0);
  assert.equal(res.essenceGained, 0);
  assert.equal(hero.hp, 400);
});

test('QA: Enemy Blood Drop (allowOverheal=true) converts overflow into Essence with Altar multipliers', () => {
  const hero = freshHero({ hp: 395, maxHp: 400, overhealBonus: 1.5, essenceMult: 2.0 });
  const res = applyHeal(hero, 15, true);
  assert.equal(res.healed, 5);
  assert.equal(hero.hp, 400);
  assert.equal(res.essenceGained, Math.round(10 * 1.5 * 2.0));
});

test('QA: tempShield absorbs before wave shield and expiring tempShield preserves wave shield', () => {
  const hero = freshHero({ hp: 400, maxHp: 400, shield: 50, tempShield: 40 });
  const r1 = absorbDamage(hero, 30);
  assert.equal(r1.blockedAll, true);
  assert.equal(hero.tempShield, 10);
  assert.equal(hero.shield, 50);

  // Temp shield expires
  hero.tempShield = 0;
  assert.equal(hero.shield, 50);

  const r2 = absorbDamage(hero, 70);
  assert.equal(r2.hpDamage, 20);
  assert.equal(hero.shield, 0);
  assert.equal(hero.hp, 380);
});

test('QA: Glass Blade amplifies incoming damage before shield absorption and clamps HP at 0', () => {
  const hero = freshHero({ hp: 30, shield: 10 });
  const glass = BLOOD_PACTS.find((p) => p.id === 'glass_blade');
  glass.apply(hero);
  assert.equal(hero.atk, 20);
  assert.equal(hero.damageTakenMult, 1.5);

  const res = absorbDamage(hero, 40); // 40 * 1.5 = 60 -> 10 shield, 50 hp dmg -> clamped 0
  assert.equal(res.hpDamage, 50);
  assert.equal(hero.hp, 0);
});

test('QA: Desperate Might, Adrenaline (<30% HP), Crit, and Blood Surge stack accurately', () => {
  const hero = freshHero({ atk: 20, maxHp: 400, hp: 100, critChance: 0.25, desperateMight: true });
  // Missing 75% HP -> ATK = round(20 * 1.75) = 35
  assert.equal(computeEffectiveAtk(hero), 35);
  // HP 25% (<30%) -> Adrenaline 1.5x SPD
  assert.equal(computeEffectiveAtkSpd(hero), 1.5);
  // Blood Surge (3x) + Crit (roll < 0.25 -> 2x) = 35 * 3 * 2 = 210
  const hit = computeHeroHit(hero, 3, 0.1);
  assert.equal(hit.isCrit, true);
  assert.equal(hit.dmg, 210);
});

test('QA: Flesh Bank charges from HP spent between waves and triggers AoE burst >= 25', () => {
  const hero = freshHero({ maxHp: 400, hp: 400 });
  const bank = BLOOD_PACTS.find((p) => p.id === 'piggy_bank_flesh');
  bank.apply(hero);

  applySpendHp(hero, 80, 'maxHp'); // 20% = 16
  assert.equal(hero.maxHp, 320);
  assert.equal(consumeFleshBurst(hero), 0);

  applySpendHp(hero, 50, 'hp'); // +10 -> 26
  assert.equal(hero.hp, 270);
  assert.equal(consumeFleshBurst(hero), 52);
  assert.equal(hero.sacrificedPool, 0);
});

test('QA: All 10 Blood Pacts, 3 Helper NPCs, and 8 Altar upgrades have valid metadata and effects', () => {
  assert.equal(BLOOD_PACTS.length, 10);
  assert.equal(HELPER_NPCS.length, 3);
  assert.equal(ALTAR_UPGRADES.length, 8);

  const hero = freshHero();
  for (const pact of BLOOD_PACTS) {
    const cost = getPactCost(pact, hero);
    assert.ok(cost.amount > 0);
    assert.equal(cost.canAfford, true);
    pact.apply(hero);
  }
  assert.ok(hero.atk > 10);
  assert.ok(hero.atkSpd > 1.0);
  assert.ok(hero.lifesteal >= 3);
  assert.equal(hero.flaskCharges, 1);

  for (const helper of HELPER_NPCS) {
    const cost = getPactCost(helper, hero);
    assert.ok(cost.amount > 0);
  }
  for (const upg of ALTAR_UPGRADES) {
    assert.ok(upg.note && upg.note.length > 0);
    assert.ok(getAltarCost(upg, 0) === upg.baseCost);
  }
});

test('QA: Full 5-wave simulation runs cleanly with no NaN, valid HP bounds, and Essence gain', () => {
  const hero = freshHero();
  let runEssence = 0;

  for (let wave = 1; wave <= 5; wave++) {
    const enemies = getWaveEnemies(wave);
    assert.ok(enemies.length >= 1);
    for (const enemy of enemies) {
      let ticks = 0;
      while (enemy.hp > 0 && hero.hp > 0 && ticks < 200) {
        ticks++;
        const { dmg } = computeHeroHit(hero, 1, 0.99);
        enemy.hp = Math.max(0, enemy.hp - dmg);
        if (hero.lifesteal > 0) {
          applyHeal(hero, hero.lifesteal, false);
        }
        if (enemy.hp > 0 && ticks % 2 === 0) {
          absorbDamage(hero, enemy.atk);
        }
      }
      if (hero.hp <= 0) break;
      const drop = applyHeal(hero, enemy.bloodDrop, true);
      runEssence += drop.essenceGained + Math.round(enemy.essenceDrop * hero.essenceMult);
      assert.ok(Number.isFinite(hero.hp) && hero.hp >= 0 && hero.hp <= hero.maxHp);
    }
    if (hero.hp <= 0) break;
    applyHeal(hero, Math.round(hero.maxHp * 0.2), false);
    const hand = drawRandomPacts(3, new Set());
    assert.equal(hand.length, 3);
  }

  assert.ok(runEssence > 0);
  assert.ok(Object.keys(ENEMY_TYPES).length === 9);
  assert.equal(RARE_RELICS.length, 3);
});
