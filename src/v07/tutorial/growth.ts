import type { Action, Goods, MaterialAction } from '../game';
import { joinList, t } from '../../i18n';
import { unitsOf } from './allow';
import { F, R, SEATS, goods, shortRules } from './seats';
import type { CoachStep, CoachTrigger, FocusTarget, GuideStep, TutorialScript } from './types';

// The growth lesson (docs/game-design.md §8.2, §10; docs/tutorial-outline.md §4.2): two rounds on the Shipyard island.
//   1 the material action: build the repairyard, and a 3 that would lose 2 crates loses only 1
//   2 open the gambler's skill and raise: a 6 arrives at ×4.

const ROUNDS = 2;
const v = R.v08;
const REPAIRYARD: MaterialAction = { kind: 'build', building: 'repairyard' };
const OPEN_GAMBLER: MaterialAction = { kind: 'open', ship: 'gambler' };

const invest = (round: number): CoachTrigger => ({ kind: 'decision', round, phase: 'invest' });
const voyage = (round: number): CoachTrigger => ({ kind: 'voyage', round, owners: ['p1'] });

const step = (trigger: CoachTrigger, title: string, focus: readonly FocusTarget[], lines: readonly string[], todo?: string, guide?: readonly GuideStep[]): CoachStep => ({
  trigger,
  title,
  focus,
  lines,
  ...(todo === undefined ? {} : { todo }),
  ...(guide === undefined ? {} : { guide }),
});

const cost = (c: Goods): string =>
  joinList(
    (['wood', 'iron', 'spice', 'arms'] as const)
      .filter((g) => c[g] > 0)
      .map((g) => t('lessons.cost.item', { n: c[g], good: t(`good.${g}`) })),
  );
const same = (a: MaterialAction | undefined, b: MaterialAction): boolean => JSON.stringify(a ?? null) === JSON.stringify(b);
const within = (load: Goods, max: Partial<Goods>): boolean => (Object.keys(load) as (keyof Goods)[]).every((g) => load[g] <= (max[g] ?? 0));

/** Sail `ship` with a load within `max`, with no material action or the scripted one (so the table can add it last). */
const sailWith =
  (ship: 'standard' | 'gambler', max: Partial<Goods>, material: MaterialAction, raise: 'any' | 'never') =>
  (a: Action): boolean =>
    a.type === 'invest' &&
    (a.shipType ?? 'standard') === ship &&
    unitsOf(a.load) > 0 &&
    within(a.load, max) &&
    (a.material === undefined || same(a.material, material)) &&
    (raise === 'any' || a.raise !== true) &&
    a.privateLoad === undefined;

const done =
  (ship: 'standard' | 'gambler', material: MaterialAction, raise: boolean) =>
  (a: Action): boolean =>
    a.type === 'invest' && (a.shipType ?? 'standard') === ship && unitsOf(a.load) > 0 && same(a.material, material) && (a.raise === true) === raise;

const saved = (v.tables.standard.lose[2] ?? 0) - v.repairyard.save;

export const GROWTH: TutorialScript = {
  id: 'growth',
  title: t('lessons.growth.title'),
  summary: t('lessons.growth.summary'),
  seed: 70801,
  rules: shortRules(ROUNDS),
  seats: SEATS,
  rounds: [
    {
      // Round 1: you build the repairyard and sail spice and arms; a 2 loses 2 crates, the repairyard saves one.
      demand: goods({ wood: 1, iron: 1, spice: 2, arms: 1 }),
      event: 'calm-seas',
      rolls: { p1: 2 },
      you: {
        invest: {
          demo: { material: REPAIRYARD, load: { spice: 1, arms: 1 } },
          choose: true,
          allow: sailWith('standard', { spice: 1, arms: 1 }, REPAIRYARD, 'never'),
          ready: done('standard', REPAIRYARD, false),
        },
      },
    },
    {
      // Round 2: you open the gambler's skill with 2 iron and raise; a 6 arrives at ×4.
      demand: goods({ wood: 2, iron: 1, spice: 2, arms: 1 }),
      event: 'calm-seas',
      rolls: { p1: 6 },
      you: {
        invest: {
          demo: { ship: 'gambler', material: OPEN_GAMBLER, raise: true, load: { wood: 1, spice: 1, arms: 1 } },
          choose: true,
          allow: sailWith('gambler', { wood: 1, spice: 1, arms: 1 }, OPEN_GAMBLER, 'any'),
          ready: done('gambler', OPEN_GAMBLER, true),
        },
      },
    },
  ],
  coach: [
    // ── Round 1: build ──
    step(invest(1), t('lessons.growth.materials.title'), [F.stock], [
      t('lessons.growth.materials.l1'),
      t('lessons.growth.materials.l2', { open: cost(v.costs.open), build: cost(v.costs.build.repairyard), count: v.maxBuildings }),
    ]),
    step(
      invest(1),
      t('lessons.growth.build.title'),
      [F.materials],
      [
        t('lessons.growth.build.l1', { from: v.repairyard.fromFinal, to: v.repairyard.toFinal, count: v.repairyard.save }),
      ],
      t('lessons.growth.build.todo'),
      [F.ship('standard'), F.shipNext, F.crate('spice'), F.crate('arms'), F.materials, F.material('repairyard')],
    ),
    step(voyage(1), t('lessons.growth.lost.title'), [F.beat], [
      t('lessons.growth.lost.l1', { lost: v.tables.standard.lose[2] ?? 0, count: saved }),
    ]),

    // ── Round 2: a ship skill ──
    step(
      invest(2),
      t('lessons.growth.skill.title'),
      [F.ship('gambler')],
      [
        t('lessons.growth.skill.l1'),
        t('lessons.growth.skill.l2', { min: v.raise.minFinal, mult: v.raise.multiplier / 100 }),
      ],
      t('lessons.growth.skill.todo', { cost: cost(v.costs.open) }),
      [F.ship('gambler'), F.skill('gambler'), F.shipNext, F.crate('wood'), F.crate('spice'), F.crate('arms'), F.raise],
    ),
    step(voyage(2), t('lessons.growth.won.title'), [F.beat], [t('lessons.growth.won.l1', { mult: v.raise.multiplier / 100, below: v.raise.minFinal - 1 })]),
    step({ kind: 'end' }, t('lessons.growth.end.title'), [F.rank], [
      t('lessons.growth.end.l1'),
      t('lessons.growth.end.l2'),
    ]),
  ],
};
