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
    quickenedPulse: 0,
    bloodAegis: 0,
    crimsonGreed: 0,
    fatalEdge: 0,
  },
};

export const ALTAR_UPGRADES = [
  {
    key: 'deepenedVeins',
    name: 'Deepened Veins',
    desc: '+40 Base Max HP',
    note: 'Increases starting Max HP (life + in-run currency).',
    baseCost: 10,
    step: 40,
    unit: 'HP',
    maxLevel: null,
  },
  {
    key: 'sharpenedFang',
    name: 'Sharpened Fang',
    desc: '+2 Base ATK',
    note: 'Increases starting base attack damage.',
    baseCost: 15,
    step: 2,
    unit: 'ATK',
    maxLevel: null,
  },
  {
    key: 'pureBlood',
    name: 'Pure Blood',
    desc: '+10% Overheal → Essence',
    note: 'Increases Crimson Essence gained from Overheal.',
    baseCost: 20,
    step: 10,
    unit: '%',
    maxLevel: null,
  },
  {
    key: 'startingSurge',
    name: 'Starting Surge',
    desc: '+1 Lifesteal per hit',
    note: 'Restores HP on every hero hit from Wave 1.',
    baseCost: 30,
    step: 1,
    unit: 'LS',
    maxLevel: 100,
  },
  {
    key: 'quickenedPulse',
    name: 'Quickened Pulse',
    desc: '+0.08 Base ATK SPD',
    note: 'Increases base attacks per second from Wave 1.',
    baseCost: 20,
    step: 0.08,
    unit: '/s',
    maxLevel: 100,
  },
  {
    key: 'bloodAegis',
    name: 'Blood Aegis',
    desc: '+25 Wave Shield',
    note: 'Grants automatic Shield at the start of every wave.',
    baseCost: 25,
    step: 25,
    unit: 'Shd',
    maxLevel: 100,
  },
  {
    key: 'crimsonGreed',
    name: 'Crimson Greed',
    desc: '+15% Total Essence',
    note: 'Multiplies all Essence from kills, Bosses, and Overheal.',
    baseCost: 25,
    step: 15,
    unit: '%',
    maxLevel: 100,
  },
  {
    key: 'fatalEdge',
    name: 'Fatal Edge',
    desc: '+4% Crit Chance',
    note: 'Increases base 2x critical hit chance (caps at 100%).',
    baseCost: 25,
    step: 4,
    unit: '%',
    maxLevel: 100,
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
  const a = save.altar;
  const maxHp = 400 + a.deepenedVeins * UPGRADE_BY_KEY.deepenedVeins.step;
  return {
    maxHp,
    hp: maxHp,
    atk: 10 + a.sharpenedFang * UPGRADE_BY_KEY.sharpenedFang.step,
    atkSpd: Number((1.0 + a.quickenedPulse * UPGRADE_BY_KEY.quickenedPulse.step).toFixed(2)),
    // shortcut: critChance caps at 100% (Lv 24+) while maxLevel is 100
    critChance: Math.min(1, Number((0.05 + (a.fatalEdge * UPGRADE_BY_KEY.fatalEdge.step) / 100).toFixed(2))),
    lifesteal: a.startingSurge * UPGRADE_BY_KEY.startingSurge.step,
    overhealBonus: 1 + (a.pureBlood * UPGRADE_BY_KEY.pureBlood.step) / 100,
    essenceMult: Number((1 + (a.crimsonGreed * UPGRADE_BY_KEY.crimsonGreed.step) / 100).toFixed(2)),
    waveShield: a.bloodAegis * UPGRADE_BY_KEY.bloodAegis.step,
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
