import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALTAR_UPGRADES,
  createRunHero,
  getAltarCost,
  isSfxEnabled,
  loadSave,
  resetSave,
  writeSave,
} from '../src/state/gameState.js';
import { getWaveEnemies } from '../src/data/enemies.js';
import { RARE_RELICS } from '../src/data/helpersNpc.js';
import { BLOOD_PACTS, drawRandomPacts, getPactCost } from '../src/data/pacts.js';

function createMockStorage(shouldThrowOnSet = false) {
  const store = new Map();
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      if (shouldThrowOnSet) throw new Error('QuotaExceededError');
      store.set(k, String(v));
    },
  };
}

test('createRunHero applies all 8 Altar upgrades and caps critChance at 1.0', () => {
  const save = {
    crimsonEssence: 50,
    bestWave: 5,
    sfxEnabled: true,
    altar: {
      deepenedVeins: 2,
      sharpenedFang: 3,
      pureBlood: 2,
      startingSurge: 1,
      quickenedPulse: 5,
      bloodAegis: 3,
      crimsonGreed: 4,
      fatalEdge: 30,
    },
  };
  const hero = createRunHero(save);
  assert.equal(hero.maxHp, 480);
  assert.equal(hero.hp, 480);
  assert.equal(hero.atk, 16);
  assert.equal(hero.lifesteal, 1);
  assert.ok(Math.abs(hero.overhealBonus - 1.2) < 1e-9);
  assert.equal(hero.atkSpd, 1.4);
  assert.equal(hero.waveShield, 75);
  assert.equal(hero.essenceMult, 1.6);
  assert.equal(hero.critChance, 1);
});

test('getAltarCost scales by 1.5x rounded up', () => {
  const veins = ALTAR_UPGRADES.find((u) => u.key === 'deepenedVeins');
  assert.equal(getAltarCost(veins, 0), 10);
  assert.equal(getAltarCost(veins, 1), 15);
  assert.equal(getAltarCost(veins, 2), 23);
});

test('getWaveEnemies builds 4 normal enemies or 1 Boss across Waves 1-10 and scales on cycle 2', () => {
  const w1 = getWaveEnemies(1);
  assert.equal(w1.length, 4);
  assert.equal(w1[0].isBoss, false);

  const w5 = getWaveEnemies(5);
  assert.equal(w5.length, 1);
  assert.equal(w5[0].id, 'crimson_warden');
  assert.equal(w5[0].isBoss, true);
  assert.equal(w5[0].maxHp, 750);

  const w10 = getWaveEnemies(10);
  assert.equal(w10.length, 1);
  assert.equal(w10[0].id, 'blood_ogre');
  assert.equal(w10[0].isBoss, true);
  assert.equal(w10[0].maxHp, 1350);

  const w15 = getWaveEnemies(15);
  assert.equal(w15[0].id, 'crimson_warden');
  assert.equal(w15[0].maxHp, Math.round(750 * 1.3));
  assert.equal(w15[0].atk, Math.round(56 * 1.18));
});

test('getPactCost enforces safe HP thresholds and drawRandomPacts excludes hired helpers', () => {
  const maxHpPact = BLOOD_PACTS.find((p) => p.costType === 'maxHpPct');
  const curHpPact = BLOOD_PACTS.find((p) => p.costType === 'currentHpPct');

  assert.equal(getPactCost(maxHpPact, { maxHp: 22, hp: 22 }).canAfford, false);
  assert.equal(getPactCost(maxHpPact, { maxHp: 400, hp: 400 }).canAfford, true);
  assert.equal(getPactCost(curHpPact, { maxHp: 400, hp: 1 }).canAfford, false);

  const hired = new Set(['blood_imp', 'siphon_wisp', 'bone_golem']);
  const hand = drawRandomPacts(3, hired);
  assert.equal(hand.length, 3);
  assert.equal(new Set(hand.map((p) => p.id)).size, 3);
  assert.equal(hand.some((p) => hired.has(p.id)), false);

  const vial = BLOOD_PACTS.find((p) => p.id === 'crimson_vial');
  const hurtHero = { maxHp: 400, hp: 50 };
  vial.apply(hurtHero);
  assert.equal(hurtHero.hp, 250);
});

test('writeSave and loadSave handle storage errors gracefully and cache SFX state', () => {
  globalThis.localStorage = createMockStorage(false);
  const initial = resetSave();
  initial.sfxEnabled = false;
  assert.equal(writeSave(initial), true);
  assert.equal(isSfxEnabled(), false);

  const reloaded = loadSave();
  assert.equal(reloaded.sfxEnabled, false);

  globalThis.localStorage = createMockStorage(true);
  assert.equal(writeSave(reloaded), false);
});

test('consumables and RARE_RELICS apply expected stat and essence changes', () => {
  const hero = { maxHp: 400, hp: 200, atk: 10, lifesteal: 0, level: 1, flaskCharges: 0 };
  const mockScene = { runEssence: 0 };

  const flask = BLOOD_PACTS.find((p) => p.id === 'iron_flask');
  flask.apply(hero);
  assert.equal(hero.flaskCharges, 1);

  const contract = BLOOD_PACTS.find((p) => p.id === 'cursed_contract');
  contract.apply(hero);
  assert.equal(hero.level, 2);
  assert.equal(hero.maxHp, 420);
  assert.equal(hero.atk, 11);

  for (const relic of RARE_RELICS) {
    relic.apply(hero, mockScene);
  }
  assert.equal(hero.atk, Math.round(11 * 1.4));
  assert.equal(hero.lifesteal, 2);
  assert.equal(hero.maxHp, 520);
  assert.equal(hero.hp, 520);
  assert.equal(mockScene.runEssence, 25);
});
