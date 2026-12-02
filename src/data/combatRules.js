/** Compute effective ATK including Desperate Might bonus. */
export function computeEffectiveAtk(hero) {
  let atk = hero.atk;
  if (hero.desperateMight) {
    const missingPct = Math.max(0, (hero.maxHp - hero.hp) / hero.maxHp);
    atk = Math.round(atk * (1 + missingPct));
  }
  return atk;
}

/** Compute effective attack speed including Adrenaline (<30% HP). */
export function computeEffectiveAtkSpd(hero) {
  return hero.hp / hero.maxHp < 0.3 ? hero.atkSpd * 1.5 : hero.atkSpd;
}

/** Compute a hero hit (supports Surge multiplier and deterministic crit override for tests). */
export function computeHeroHit(hero, mult = 1, roll = Math.random()) {
  let dmg = Math.round(computeEffectiveAtk(hero) * mult);
  const isCrit = roll < hero.critChance;
  if (isCrit) dmg *= 2;
  return { dmg, isCrit };
}

/** Apply incoming enemy damage through tempShield -> shield -> hp. */
export function absorbDamage(hero, rawAtk) {
  let dmg = Math.round(rawAtk * hero.damageTakenMult);
  for (const key of ['tempShield', 'shield']) {
    if (dmg <= 0) break;
    const cur = hero[key] || 0;
    if (cur > 0) {
      const absorbed = Math.min(cur, dmg);
      hero[key] -= absorbed;
      dmg -= absorbed;
    }
  }
  if (dmg > 0) {
    hero.hp = Math.max(0, hero.hp - dmg);
  }
  return { hpDamage: dmg, blockedAll: dmg === 0 };
}

/** Heal hero and optionally convert overflow into Crimson Essence. */
export function applyHeal(hero, amount, allowOverheal = true) {
  if (amount <= 0) return { healed: 0, essenceGained: 0 };
  const missing = Math.max(0, hero.maxHp - hero.hp);
  const healed = Math.min(missing, amount);
  const overheal = amount - healed;

  hero.hp += healed;

  let essenceGained = 0;
  if (allowOverheal && overheal > 0) {
    essenceGained = Math.max(1, Math.round(overheal * hero.overhealBonus * hero.essenceMult));
  }
  return { healed, essenceGained };
}

/** Spend hero HP or Max HP safely and charge Flesh Bank pool if active. */
export function applySpendHp(hero, amount, field = 'hp') {
  if (field === 'maxHp') {
    hero.maxHp = Math.max(20, hero.maxHp - amount);
    hero.hp = Math.min(hero.hp, hero.maxHp);
  } else {
    hero.hp = Math.max(1, hero.hp - amount);
  }

  if (hero.piggyBank) {
    hero.sacrificedPool += Math.round(amount * 0.2);
  }
}

/** Consume Flesh Bank pool when >= 25 and return AoE burst damage, or 0. */
export function consumeFleshBurst(hero) {
  if (!hero.piggyBank || hero.sacrificedPool < 25) return 0;
  const burst = hero.sacrificedPool * 2;
  hero.sacrificedPool = 0;
  return burst;
}
