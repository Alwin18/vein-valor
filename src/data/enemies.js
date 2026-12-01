export const ENEMY_TYPES = {
  blood_slime: {
    id: 'blood_slime',
    name: 'Blood Slime',
    spriteKey: 'muddy',
    tint: 0xff5e6c,
    scale: 2.5,
    maxHp: 25,
    atk: 9,
    atkSpd: 0.8,
    xp: 10,
    bloodDrop: 8,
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
    maxHp: 35,
    atk: 12,
    atkSpd: 1.4,
    xp: 15,
    bloodDrop: 10,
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
    maxHp: 45,
    atk: 15,
    atkSpd: 1.0,
    xp: 20,
    bloodDrop: 12,
    essenceDrop: 0,
    leech: 2,
    isBoss: false,
  },
  iron_executioner: {
    id: 'iron_executioner',
    name: 'Iron Executioner',
    spriteKey: 'orc',
    tint: 0xd0d6e0,
    scale: 2.7,
    maxHp: 80,
    atk: 36,
    atkSpd: 0.5,
    xp: 30,
    bloodDrop: 20,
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
    maxHp: 220,
    atk: 42,
    atkSpd: 0.7,
    xp: 100,
    bloodDrop: 0,
    essenceDrop: 50,
    leech: 0,
    isBoss: true,
  },
};

const BASE_WAVES = [
  ['blood_slime', 'blood_slime', 'blood_slime'],
  ['blood_slime', 'blood_slime', 'bone_stalker'],
  ['bone_stalker', 'bone_stalker', 'leech_bat'],
  ['leech_bat', 'leech_bat', 'iron_executioner'],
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
