import { t } from '../../i18n';
import { F, R, SEATS, goods, shortRules } from './seats';
import type { TutorialScript } from './types';

// The island draft (§11.1, docs/tutorial-outline.md §7): you pick one of two islands, then every
// island is revealed at once. The lesson ends there, before round 1 is played.

const yard = R.islands.traits.lumber;
const lighthouse = R.islands.traits.lighthouse;
const { offered } = R.islands;

export const ISLANDS: TutorialScript = {
  id: 'islands',
  title: t('lessons.islands.title'),
  summary: t('lessons.islands.summary'),
  seed: 70301,
  rules: shortRules(1),
  seats: [{ ...SEATS[0]!, offer: 'lighthouse' }, ...SEATS.slice(1)],
  youDraft: true,
  showIslandReveal: true,
  rounds: [
    {
      demand: goods({ wood: 2, iron: 1, spice: 2, arms: 1 }),
      event: 'calm-seas',
      // The lesson ends at round 1's investment: it is offered so the last step can wait on it.
      you: { invest: { demo: {}, choose: true, allow: () => true, ready: () => false } },
    },
  ],
  coach: [
    {
      trigger: { kind: 'decision', round: 0, phase: 'island-choice' },
      title: t('lessons.islands.draft.title', { offered }),
      focus: [F.draft],
      lines: [
        t('lessons.islands.draft.l1', { offered }),
        t('lessons.islands.draft.l2'),
      ],
    },
    {
      trigger: { kind: 'decision', round: 0, phase: 'island-choice' },
      title: t('lessons.islands.trade.title'),
      focus: [F.draft],
      lines: [
        t('lessons.islands.trade.l1'),
        t('lessons.islands.trade.l2', {
          count: yard.capacityDelta,
          tax: yard.shipCostDelta,
          min: R.v08.islands.ownShipMinRaw,
          mod: lighthouse.ownShipModifier,
          cap: lighthouse.ownShipFinalCap,
        }),
      ],
      todo: t('lessons.islands.trade.todo'),
    },
    {
      trigger: { kind: 'decision', round: 1, phase: 'invest' },
      title: t('lessons.islands.reveal.title'),
      focus: [F.reveal, F.rules],
      lines: [
        t('lessons.islands.reveal.l1'),
      ],
    },
  ],
};
