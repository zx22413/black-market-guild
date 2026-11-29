import { joinClauses, labels, t } from '../../i18n';
import { priceAt, type GoodId, type Rules, type ShipTypeId, type V08BuildingId } from '../../v07/game';

// V0.8 prototype (rules.v08, an experiment, not rules): names and one-line effects of the three buildings and the five
// ship skills, worded from the rules' own numbers (docs/proposals/2026-11-v08-one-page.md is the summary they restate).

export const FACILITY_LABELS = labels<V08BuildingId>('facility', ['repairyard', 'armory', 'tradehouse']);

/** What the building does in an ordinary round. */
export function facilityText(rules: Rules, building: V08BuildingId): string {
  const v = rules.v08;
  switch (building) {
    case 'repairyard': {
      // v08.repairyard.freighter: the freighter never sinks, so its window starts at the lowest final.
      const extra = v.repairyard.freighter === 1 ? t('facility.repairyard.freighter', { min: rules.sailing.dieMin, to: v.repairyard.toFinal }) : '';
      return t('facility.repairyard.text', { from: v.repairyard.fromFinal, to: v.repairyard.toFinal, count: v.repairyard.save, extra });
    }
    case 'armory':
      return joinClauses(
        [
          armedText(rules),
          v.armory.counter === 1 ? t(v.armory.counterBlunts === 1 ? 'facility.armory.counterBlunt' : 'facility.armory.counterRepel', { fine: v.armory.counterFine }) : '',
          v.armory.halveAllLoot === 1 ? t(v.armory.refundSunkLoot === 1 ? 'facility.armory.halveLootRefund' : 'facility.armory.halveLoot') : '',
          v.armory.pirateToll === 1 ? t('facility.armory.pirateToll') : '',
          v.armory.halveCustoms === 1 ? t('facility.armory.halveCustoms') : '',
        ].filter(Boolean),
      );
    case 'tradehouse':
      return tradehouseText(rules);
  }
}

/** v08.tradehouse: the naming, 老字號 and 收購剩貨 sentences that are on (§10.14). */
function tradehouseText(rules: Rules): string {
  const house = rules.v08.tradehouse;
  const lowest = (good: GoodId) => priceAt(rules, good, 0);
  const buyout =
    house.buyoutFixed > 0 && house.buyoutChosen === 1
      ? t('facility.tradehouse.buyoutChosen', { gold: house.buyoutFixed })
      : house.buyoutFixed > 0
        ? t('facility.tradehouse.buyoutFixed', { gold: house.buyoutFixed })
        : house.buyoutFloor === 1
          ? t('facility.tradehouse.buyoutFloor', { arms: lowest('arms'), other: lowest('wood') })
          : house.buyoutPercent > 0
            ? t('facility.tradehouse.buyoutPercent', { percent: house.buyoutPercent })
            : '';
  return joinClauses(
    [house.named === 1 ? t('facility.tradehouse.named') : '', house.premiumCrates > 0 ? t('facility.tradehouse.premium', { count: house.premiumCrates }) : '', buyout].filter(Boolean),
  );
}

/** v08.armory.armedBonus / armedMaxFinal: the armed merchant's +1, or '' when it is off. */
function armedText(rules: Rules): string {
  const { armedBonus, armedMaxFinal } = rules.v08.armory;
  if (armedBonus === 0) return '';
  return armedMaxFinal > 0 ? t('facility.armory.armedCapped', { max: armedMaxFinal, bonus: armedBonus }) : t('facility.armory.armed', { bonus: armedBonus });
}

/** The tide the building shields its owner from, or null when the rules give it none. */
export function facilityShield(rules: Rules, building: V08BuildingId): string | null {
  const v = rules.v08;
  const shielded = building === 'repairyard' ? v.repairyard.immuneStormTide === 1 : building === 'armory' ? v.armory.immunePirateTide === 1 : v.tradehouse.immuneCrashTide === 1;
  return shielded ? t(`facility.shield.${building}`) : null;
}

export const SKILL_LABELS = labels<ShipTypeId>('skill', ['standard', 'gambler', 'freighter', 'hidden', 'breaker']);

/** What the ship's skill does once opened (it only acts when that ship sails). */
export function skillText(rules: Rules, ship: ShipTypeId): string {
  const v = rules.v08;
  switch (ship) {
    case 'standard':
      return t('skill.standard.text');
    case 'gambler':
      return t('skill.gambler.text', { min: v.raise.minFinal, multiplier: v.raise.multiplier / 100 });
    case 'freighter':
      return t('skill.freighter.text', { count: v.freighter.salvageL1 });
    case 'hidden':
      return t('skill.hidden.text', { exception: rules.islands.traits['smuggler-port'].armsUncoverable === 1 ? t('skill.hidden.exception') : '' });
    case 'breaker':
      return t('skill.breaker.text', { roll: v.breaker.extraFromL1, sides: v.breaker.extraDieSides });
  }
}
