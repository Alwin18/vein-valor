const STORAGE_KEY = 'vein_valor_save_v1';

const DEFAULT_SAVE = {
  crimsonEssence: 0,
  bestWave: 0,
  sfxEnabled: true,
  altar: {
    deepenedVeins: 0, // +40 Base Max HP per level
    sharpenedFang: 0, // +2 Base ATK per level
    pureBlood: 0,     // +10% Overheal -> Essence efficiency per level
    startingSurge: 0, // +1 Lifesteal per hit per level
  },
};

export const ALTAR_UPGRADES = [
  {
    key: 'deepenedVeins',
    name: 'Deepened Veins',
    desc: '+40 Base Max HP',
    baseCost: 10,
  },
  {
    key: 'sharpenedFang',
    name: 'Sharpened Fang',
    desc: '+2 Base ATK',
    baseCost: 15,
  },
  {
    key: 'pureBlood',
    name: 'Pure Blood',
    desc: '+10% Overheal → Essence',
    baseCost: 20,
  },
  {
    key: 'startingSurge',
    name: 'Starting Surge',
    desc: '+1 Lifesteal per hit',
    baseCost: 30,
  },
];

/** Load persistent save data from localStorage, merging with defaults. */
export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      altar: { ...DEFAULT_SAVE.altar, ...(parsed.altar || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

/** Persist save data to localStorage. */
export function writeSave(save) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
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
  const maxHp = 400 + save.altar.deepenedVeins * 40;
  return {
    maxHp,
    hp: maxHp,
    atk: 10 + save.altar.sharpenedFang * 2,
    atkSpd: 1.5,
    critChance: 0.05,
    lifesteal: save.altar.startingSurge,
    overhealBonus: 1 + save.altar.pureBlood * 0.1,
    damageTakenMult: 1.0,
    desperateMight: false,
    piggyBank: false,
    sacrificedPool: 0,
    shield: 0,
    level: 1,
    xp: 0,
    xpNeeded: 30,
  };
}
