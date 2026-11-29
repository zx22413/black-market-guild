import { joinList, t } from '../../i18n';
import type { RoleId, Rules } from '../../v07/game';
import { ROLE_LABELS } from '../labels';

// What each role says about itself in the description strip above the hand (§9.4). Built from the
// rule numbers, so the words never drift from the engine.

const signed = (n: number): string => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;

/** The full description of a role: target, effect and the numbers that matter. */
export function roleDetail(role: RoleId, rules: Rules): string {
  const { guard, pirate, smuggler, diplomat } = rules.roles;
  const refund = diplomat.refundPercent === 50 ? t('shared.role.refundHalf') : t('shared.role.refundPercent', { percent: diplomat.refundPercent });
  const pct = (final: number) => pirate.lootPercentByFinal[final] ?? 0;
  switch (role) {
    case 'customs':
      return t('shared.role.customs');
    case 'guard':
      return t('shared.role.guard', { modifier: guard.modifier, event: t('event.moonless-night'), moonless: signed(rules.voyageEvents.moonlessNight) });
    case 'pirate':
      return t('shared.role.pirate', { modifier: signed(pirate.modifier), pct1: pct(1), pct2: pct(2), bonus: rules.wanted.lootBonus });
    case 'smuggler':
      return t('shared.role.smuggler', { value: smuggler.goodsValue, fine: smuggler.fine });
    case 'diplomat':
      return t('shared.role.diplomat', {
        roles: joinList([ROLE_LABELS.guard, ROLE_LABELS.pirate, ROLE_LABELS.smuggler, ROLE_LABELS.customs]),
        take: diplomat.take,
        refund,
      });
  }
}
