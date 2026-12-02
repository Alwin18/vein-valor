export const HELPER_NPCS = [
  {
    id: 'blood_imp',
    name: 'Blood Imp',
    category: 'helper',
    spriteKey: 'chort',
    tint: 0xff5964,
    effectText: 'Helper: Fires bolt every 2s (80% ATK)',
    costType: 'maxHpPct',
    costPct: 0.15,
    costLabel: '-15% Max HP',
  },
  {
    id: 'siphon_wisp',
    name: 'Siphon Wisp',
    category: 'helper',
    spriteKey: 'angel',
    tint: 0x80ed99,
    effectText: 'Helper: +3 HP/s regen & +25% Blood Drop',
    costType: 'currentHpPct',
    costPct: 0.25,
    costLabel: '-25% Current HP',
  },
  {
    id: 'bone_golem',
    name: 'Bone Golem',
    category: 'helper',
    spriteKey: 'golem',
    tint: 0xb8c0cc,
    effectText: 'Helper: Blocks 3 hits at start of each wave',
    costType: 'currentHpPct',
    costPct: 0.30,
    costLabel: '-30% Current HP',
  },
];

export const RARE_RELICS = [
  {
    id: 'crimson_crown',
    name: 'Crimson Crown',
    effectText: '+40% ATK & +2 Lifesteal',
    apply(hero) {
      hero.atk = Math.round(hero.atk * 1.4);
      hero.lifesteal += 2;
    },
  },
  {
    id: 'immortal_heart',
    name: 'Immortal Heart',
    effectText: '+100 Max HP & Full Heal',
    apply(hero) {
      hero.maxHp += 100;
      hero.hp = hero.maxHp;
    },
  },
  {
    id: 'blood_jackpot',
    name: 'Essence Vault',
    effectText: '+25 Crimson Essence immediately',
    apply(_hero, scene) {
      if (scene) scene.runEssence += 25;
    },
  },
];
