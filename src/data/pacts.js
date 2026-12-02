import { HELPER_NPCS } from './helpersNpc.js';

export const BLOOD_PACTS = [
  {
    id: 'frenzy_vein',
    name: 'Frenzy Vein',
    effectText: '+25% Attack Speed',
    costType: 'maxHpPct',
    costPct: 0.15,
    costLabel: '-15% Max HP',
    apply(hero) {
      hero.atkSpd = Number((hero.atkSpd * 1.25).toFixed(2));
    },
  },
  {
    id: 'crimson_edge',
    name: 'Crimson Edge',
    effectText: '+35% ATK',
    costType: 'currentHpPct',
    costPct: 0.30,
    costLabel: '-30% Current HP',
    apply(hero) {
      hero.atk = Math.round(hero.atk * 1.35);
    },
  },
  {
    id: 'vampiric_fang',
    name: 'Vampiric Fang',
    effectText: '+3 Lifesteal per hit',
    costType: 'maxHpPct',
    costPct: 0.25,
    costLabel: '-25% Max HP',
    apply(hero) {
      hero.lifesteal += 3;
    },
  },
  {
    id: 'glass_blade',
    name: 'Glass Blade',
    effectText: '2x ATK, +50% Dmg Taken',
    costType: 'currentHpPct',
    costPct: 0.20,
    costLabel: '-20% Current HP',
    apply(hero) {
      hero.atk = Math.round(hero.atk * 2);
      hero.damageTakenMult = Number((hero.damageTakenMult * 1.5).toFixed(2));
    },
  },
  {
    id: 'blood_harvest',
    name: 'Blood Harvest',
    effectText: '+50% Overheal → Essence',
    costType: 'maxHpPct',
    costPct: 0.15,
    costLabel: '-15% Max HP',
    apply(hero) {
      hero.overhealBonus = Number((hero.overhealBonus + 0.5).toFixed(2));
    },
  },
  {
    id: 'desperate_might',
    name: 'Desperate Might',
    effectText: '+1% ATK per 1% Missing HP',
    costType: 'currentHpPct',
    costPct: 0.40,
    costLabel: '-40% Current HP',
    apply(hero) {
      hero.desperateMight = true;
    },
  },
  {
    id: 'piggy_bank_flesh',
    name: 'Flesh Bank',
    effectText: '20% Spent HP → AoE Burst',
    costType: 'maxHpPct',
    costPct: 0.20,
    costLabel: '-20% Max HP',
    apply(hero) {
      hero.piggyBank = true;
    },
  },
  // Fase 2 Consumable Items
  {
    id: 'iron_flask',
    name: 'Iron Flask',
    category: 'consumable',
    effectText: '+1 Flask [Q]: Spend 30% HP → 2x Shield',
    costType: 'currentHpPct',
    costPct: 0.10,
    costLabel: '-10% Current HP',
    apply(hero) {
      hero.flaskCharges = (hero.flaskCharges || 0) + 1;
    },
  },
  {
    id: 'cursed_contract',
    name: 'Cursed Contract',
    category: 'consumable',
    effectText: 'Instant +1 Level (+20 Max HP, +1 ATK)',
    costType: 'maxHpPct',
    costPct: 0.20,
    costLabel: '-20% Max HP',
    apply(hero, scene) {
      if (scene && scene.grantLevelUp) {
        scene.grantLevelUp();
      } else {
        hero.level += 1;
        hero.maxHp += 20;
        hero.atk += 1;
      }
    },
  },
  {
    id: 'crimson_vial',
    name: 'Crimson Vial',
    category: 'consumable',
    effectText: 'Heal 50% Max HP immediately',
    costType: 'maxHpPct',
    costPct: 0.10,
    costLabel: '-10% Max HP',
    apply(hero, scene) {
      const amt = Math.round(hero.maxHp * 0.5);
      if (scene && scene.healHero) {
        scene.healHero(amt, true);
      } else {
        hero.hp = Math.min(hero.maxHp, hero.hp + amt);
      }
    },
  },
];

/** Compute exact HP cost for a pact/helper and whether hero can safely survive it. */
export function getPactCost(pact, hero) {
  if (pact.costType === 'maxHpPct') {
    const amount = Math.max(1, Math.round(hero.maxHp * pact.costPct));
    const canAfford = hero.maxHp - amount >= 20 && hero.hp > 1;
    return { amount, canAfford, field: 'maxHp' };
  }
  const amount = Math.max(1, Math.round(hero.hp * pact.costPct));
  const canAfford = hero.hp - amount >= 1;
  return { amount, canAfford, field: 'hp' };
}

/** Pick n unique random cards from Blood Pacts + unhired Helper NPCs. */
export function drawRandomPacts(count = 3, hiredHelperIds = new Set()) {
  const availableHelpers = HELPER_NPCS.filter((h) => !hiredHelperIds.has(h.id));
  const pool = [...BLOOD_PACTS, ...availableHelpers];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
