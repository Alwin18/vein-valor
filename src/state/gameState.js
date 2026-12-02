const STORAGE_KEY = 'vein_valor_save_v1';

const DEFAULT_SAVE = {
  crimsonEssence: 0,
  bestWave: 0,
  sfxEnabled: true,
  altar: {
    deepenedVeins: 0,
    sharpenedFang: 0,
    pureBlood: 0,
    startingSurge: 0,
  },
};

export const ALTAR_UPGRADES = [
  {
    key: 'deepenedVeins',
    name: 'Deepened Veins',
    desc: '+40 Base Max HP',
    baseCost: 10,
    step: 40,
    unit: 'HP',
  },
  {
    key: 'sharpenedFang',
    name: 'Sharpened Fang',
    desc: '+2 Base ATK',
    baseCost: 15,
    step: 2,
    unit: 'ATK',
  },
  {
    key: 'pureBlood',
    name: 'Pure Blood',
    desc: '+10% Overheal → Essence',
    baseCost: 20,
    step: 10,
    unit: '%',
  },
  {
    key: 'startingSurge',
    name: 'Starting Surge',
    desc: '+1 Lifesteal per hit',
    baseCost: 30,
    step: 1,
    unit: 'LS',
  },
];

const UPGRADE_BY_KEY = Object.fromEntries(ALTAR_UPGRADES.map((u) => [u.key, u]));

let cachedSfxEnabled = null;

/** Load persistent save data from localStorage, merging with defaults. */
export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedSfxEnabled = DEFAULT_SAVE.sfxEnabled;
      return structuredClone(DEFAULT_SAVE);
    }
    const parsed = JSON.parse(raw);
    const merged = {
      ...DEFAULT_SAVE,
      ...parsed,
      altar: { ...DEFAULT_SAVE.altar, ...(parsed.altar || {}) },
    };
    cachedSfxEnabled = Boolean(merged.sfxEnabled);
    return merged;
  } catch {
    cachedSfxEnabled = DEFAULT_SAVE.sfxEnabled;
    return structuredClone(DEFAULT_SAVE);
  }
}

/** Return cached SFX flag without re-parsing localStorage on every hit. */
export function isSfxEnabled() {
  if (cachedSfxEnabled === null) loadSave();
  return cachedSfxEnabled;
}

/** Persist save data to localStorage safely; returns false if storage fails. */
export function writeSave(save) {
  cachedSfxEnabled = Boolean(save.sfxEnabled);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

/** Reset save data to defaults. */
export function resetSave() {
  const fresh = structuredClone(DEFAULT_SAVE);
  writeSave(fresh);
  return fresh;
}

/** Calculate upgrade cost: ceil(baseCost * 1.5^level). */
export function getAltarCost(upgrade, level) {
  return Math.ceil(upgrade.baseCost * Math.pow(1.5, level));
}

/** Build starting hero stats for a new run using Altar meta-upgrades. */
export function createRunHero(save) {
  const maxHp = 400 + save.altar.deepenedVeins * UPGRADE_BY_KEY.deepenedVeins.step;
  return {
    maxHp,
    hp: maxHp,
    atk: 10 + save.altar.sharpenedFang * UPGRADE_BY_KEY.sharpenedFang.step,
    atkSpd: 1.0,
    critChance: 0.05,
    lifesteal: save.altar.startingSurge * UPGRADE_BY_KEY.startingSurge.step,
    overhealBonus: 1 + (save.altar.pureBlood * UPGRADE_BY_KEY.pureBlood.step) / 100,
    damageTakenMult: 1.0,
    desperateMight: false,
    piggyBank: false,
    sacrificedPool: 0,
    shield: 0,
    flaskCharges: 0,
    level: 1,
    xp: 0,
    xpNeeded: 30,
  };
}
