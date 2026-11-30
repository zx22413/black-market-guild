import { t, type MessageKey } from '../../i18n';
import type { Rules } from '../../v07/game';
import { wealthRuleText } from '../labels';

// The "How to Play" page of the rules book (docs/ui/rules-howto-draft.md): one match told in time order,
// before the look-up chapters. It adds no rule; every number comes from `rules` and the win line is the
// same sentence the score chapter shows (docs/game-design.md §3, §5, §9.3, §12.1, §13).

export interface HowToEntry {
  readonly id: string;
  readonly title: string;
  readonly text: string;
}

type Params = Readonly<Record<string, string | number>>;

const key = (suffix: string): MessageKey => `resolve.howto.${suffix}` as MessageKey;

const entry = (id: string, text: string): HowToEntry => ({ id, title: t(key(id)), text });

/** The entries of the how-to page, top to bottom. */
export function howToEntries(rules: Rules): readonly HowToEntry[] {
  const e = rules.v08.events;
  const body = (id: string, params?: Params): HowToEntry => entry(id, t(key(`${id}.text`), params));
  return [
    body('goal'),
    body('start', { cash: rules.startingCash }),
    body('round'),
    body('step1'),
    body('step2'),
    body('step3', { cooldown: rules.roles.cooldown }),
    body('step4'),
    body('step5'),
    body('middle', { a: e.firstAdvanceFrom, b: e.firstAdvanceTo, c: e.secondAdvanceFrom, d: e.secondAdvanceTo, percent: e.warehouseLossPercent }),
    entry('win', wealthRuleText()),
    body('tips'),
  ];
}
