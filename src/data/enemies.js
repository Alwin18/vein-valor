export const ENEMY_TYPES = {
  blood_slime: {
    id: 'blood_slime',
    name: 'Blood Slime',
    spriteKey: 'muddy',
    tint: 0xff5e6c,
    scale: 2.5,
    maxHp: 85,
    atk: 14,
    atkSpd: 0.85,
    xp: 12,
    bloodDrop: 12,
    essenceDrop: 0,
    leech: 0,
    isBoss: false,
  },
  bone_stalker: {
    id: 'bone_stalker',
    name: 'Bone Stalker',
    spriteKey: 'skelet',
    tint: 0xffffff,
    scale: 2.5,
    maxHp: 125,
    atk: 18,
    atkSpd: 1.3,
    xp: 18,
    bloodDrop: 16,
    essenceDrop: 0,
    leech: 0,
    isBoss: false,
  },
  leech_bat: {
    id: 'leech_bat',
    name: 'Leech Imp',
    spriteKey: 'imp',
    tint: 0xd96bff,
    scale: 2.5,
    maxHp: 165,
    atk: 22,
    atkSpd: 1.0,
    xp: 25,
    bloodDrop: 20,
    essenceDrop: 0,
    leech: 4,
    isBoss: false,
  },
  iron_executioner: {
    id: 'iron_executioner',
    name: 'Iron Executioner',
    spriteKey: 'orc',
    tint: 0xd0d6e0,
    scale: 2.7,
    maxHp: 280,
    atk: 45,
    atkSpd: 0.55,
    xp: 40,
    bloodDrop: 32,
    essenceDrop: 0,
    leech: 0,
    isBoss: false,
  },
  crimson_warden: {
    id: 'crimson_warden',
    name: 'Crimson Warden',
    spriteKey: 'boss',
    tint: 0xff3b5c,
    scale: 2.6,
    maxHp: 750,
    atk: 56,
    atkSpd: 0.75,
    xp: 120,
    bloodDrop: 0,
    essenceDrop: 60,
    leech: 0,
    isBoss: true,
  },
};

const BASE_WAVES = [
  ['blood_slime', 'blood_slime', 'blood_slime', 'blood_slime'],
  ['blood_slime', 'blood_slime', 'bone_stalker', 'bone_stalker'],
  ['bone_stalker', 'bone_stalker', 'leech_bat', 'leech_bat'],
  ['leech_bat', 'leech_bat', 'iron_executioner', 'iron_executioner'],
  ['crimson_warden'],
];

/** Build enemy list for any wave (1-based), scaling every 5-wave cycle. */
export function getWaveEnemies(wave) {
  const idx = (wave - 1) % 5;
  const cycle = Math.floor((wave - 1) / 5);
  const hpMult = Math.pow(1.25, cycle);
  const atkMult = Math.pow(1.15, cycle);

  return BASE_WAVES[idx].map((id) => {
    const base = ENEMY_TYPES[id];
    return {
      ...base,
      maxHp: Math.round(base.maxHp * hpMult),
      hp: Math.round(base.maxHp * hpMult),
      atk: Math.round(base.atk * atkMult),
      enraged: false,
    };
  });
}
