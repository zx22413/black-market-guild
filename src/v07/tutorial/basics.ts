import { t } from '../../i18n';
import { loadWithin, sailing } from './allow';
import { BOT, F, R, SEATS, goods, nameOf, shortRules } from './seats';
import type { CoachStep, CoachTrigger, FocusTarget, GuideStep, TutorialScript } from './types';

// The guided match (docs/tutorial-outline.md §4): three rounds on the Lumber island that teach
// sailing, the market, goods and the ship types. Roles have lessons of their own (roleScenarios.ts).
//   1 sell · 2 wanted, goods, a storm sinks you, crowded wood falls · 3 the gambler against the albatross, a tailwind
//   and the gambler, your second arms crate is seized (§7.4), the final wealth. V0.8: voyages lose crates (game-design.md §8.1); skills and buildings are the
//   growth lesson (growth.ts), the dark tide its own lesson (tideLesson.ts).

const ROUNDS = 3;
const { successMin, dieMax } = R.sailing;
const ships = R.ships.types;
const harbourTax = R.islands.traits.lumber.shipCostDelta;
const table = R.v08.tables;
const lose = (ship: keyof typeof ships, final: number): number => table[ship].lose[final] ?? 0;
/** The lowest final value at which the gambler does not sink. */
const gamblerSafe = Object.keys(table.gambler.lose).map(Number).filter((f) => (table.gambler.lose[f] ?? -1) >= 0).sort((a, b) => a - b)[0] ?? dieMax;
const { tailwind } = R.voyageEvents;
const times = (ship: keyof typeof ships, final: number): number => (table[ship].multiplier[final] ?? 100) / 100;
/** Round 3: the market takes this many arms and you bring one more, so the lesson shows a crate seized (§7.4). */
const ARMS_DEMAND = 1;
const ARMS_LOADED = ARMS_DEMAND + 1;
const vande = nameOf(BOT.vande);
const tide = nameOf(BOT.tide);

const invest = (round: number): CoachTrigger => ({ kind: 'decision', round, phase: 'invest' });
const resolving = (round: number): CoachTrigger => ({ kind: 'resolution', round });
const voyage = (round: number): CoachTrigger => ({ kind: 'voyage', round, owners: ['p1'] });
const market = (round: number): CoachTrigger => ({ kind: 'market', round });
/** A step read on the whole table, before the camera dives to the ship pick (CoachStep.overview). */
const onTable = (s: CoachStep): CoachStep => ({ ...s, overview: true });

const step = (
  trigger: CoachTrigger,
  title: string,
  focus: readonly FocusTarget[],
  lines: readonly string[],
  todo?: string,
  guide?: readonly GuideStep[],
): CoachStep => ({
  trigger,
  title,
  focus,
  lines,
  ...(todo === undefined ? {} : { todo }),
  ...(guide === undefined ? {} : { guide }),
});

export const BASICS: TutorialScript = {
  id: 'basics',
  title: t('lessons.basics.title'),
  summary: t('lessons.basics.summary'),
  seed: 70101,
  rules: shortRules(ROUNDS),
  seats: SEATS,
  rounds: [
    {
      // Round 1: little crowding, your ship arrives (6) and you end the richest.
      demand: goods({ wood: 2, iron: 1, spice: 2, arms: 1 }),
      event: 'calm-seas',
      rolls: { p1: 6 },
      bots: { [BOT.vande]: { load: { iron: 1 } } },
      you: { invest: { demo: { load: { wood: 1, spice: 1 } }, choose: true, allow: loadWithin({ wood: 1, spice: 1 }) } },
    },
    {
      // Round 2: two bots crowd wood past the demand (the storm costs each of them a crate, 2 still arrive); the storm
      // turns your 2 into a 1.
      demand: goods({ wood: 1, iron: 2, spice: 1, arms: 1 }),
      event: 'storm',
      rolls: { p1: 2 },
      bots: { [BOT.vande]: { load: { wood: 2 } }, [BOT.tide]: { load: { wood: 2 } } },
      you: { invest: { demo: { load: { wood: 1, arms: 1 } }, choose: true, allow: loadWithin({ wood: 1, arms: 1 }) } },
    },
    {
      // Round 3: a tailwind lifts your 4 to a 5, and the gambler pays ×1.5. The market takes 1 arms and you bring 2
      // (no one else brings any): the bank seizes the second crate (game-design.md §7.4).
      demand: goods({ wood: 1, iron: 1, spice: 2, arms: ARMS_DEMAND }),
      event: 'tailwind',
      rolls: { p1: 4 },
      bots: { [BOT.anchor]: { load: { iron: 1 } } },
      you: {
        invest: {
          demo: { ship: 'gambler', load: { spice: 1, arms: 2 } },
          choose: true,
          // No more arms than the lesson's two, so exactly one crate is seized whatever else you load.
          allow: (action) => sailing('gambler')(action) && action.type === 'invest' && action.load.arms <= ARMS_LOADED,
          ready: (action) => sailing('gambler')(action) && action.type === 'invest' && action.load.arms === ARMS_LOADED,
        },
      },
    },
  ],
  coach: [
    // ── Round 1: sail and sell ──
    onTable(step(invest(1), t('lessons.basics.welcome.title'), [F.round], [
      t('lessons.basics.welcome.l1'),
      t('lessons.basics.welcome.l2', { rounds: ROUNDS }),
    ])),
    onTable(step(invest(1), t('lessons.basics.island.title'), [F.island('p1'), F.plate('p1')], [
      t('lessons.basics.island.l1', { count: R.islands.traits.lumber.capacityDelta, tax: harbourTax }),
    ])),
    onTable(step(invest(1), t('lessons.basics.prices.title'), [F.market], [
      t('lessons.basics.prices.l1'),
      t('lessons.basics.prices.l2'),
    ])),
    step(
      invest(1),
      t('lessons.basics.pick.title'),
      [F.hand],
      [
        t('lessons.basics.pick.l1'),
        t('lessons.basics.pick.l2', { from: lose('standard', 4), to: lose('standard', 2) }),
        t('lessons.basics.pick.l3'),
      ],
      t('lessons.basics.pick.todo'),
      [F.ship('standard'), F.shipNext, F.crate('wood'), F.crate('spice')],
    ),
    {
      ...step(resolving(1), t('lessons.basics.dice.title'), [], [
        t('lessons.basics.dice.l1'),
        t('lessons.basics.dice.l2'),
      ]),
      diagram: { kind: 'die', successMin, dieMax },
    },
    step(resolving(1), t('lessons.basics.event.title'), [F.event], [
      t('lessons.basics.event.l1'),
    ]),
    step(resolving(1), t('lessons.basics.results.title'), [F.log, F.rank], [
      t('lessons.basics.results.l1'),
    ]),
    step(market(1), t('lessons.basics.moves.title'), [F.marketCard], [
      t('lessons.basics.moves.l1'),
      t('lessons.basics.moves.l2'),
    ]),

    // ── Round 2: wanted, goods, a storm ──
    step(invest(2), t('lessons.basics.wanted.title'), [F.rank, F.market], [
      t('lessons.basics.wanted.l1', { bonus: R.wanted.lootBonus }),
    ]),
    step(
      invest(2),
      t('lessons.basics.goods.title'),
      [F.hand],
      [
        t('lessons.basics.goods.l1'),
        t('lessons.basics.goods.l2', { storm: R.voyageEvents.storm }),
      ],
      t('lessons.basics.goods.todo'),
      [F.ship('standard'), F.shipNext, F.crate('wood'), F.crate('arms')],
    ),
    step(resolving(2), t('lessons.basics.storm.title'), [F.event], [
      t('lessons.basics.storm.l1'),
    ]),
    step(voyage(2), t('lessons.basics.wreck.title'), [F.beat], [
      t('lessons.basics.wreck.l1'),
      t('lessons.basics.wreck.l2'),
    ]),
    step(market(2), t('lessons.basics.wood.title'), [F.marketCard], [
      t('lessons.basics.wood.l1', { a: vande, b: tide }),
    ]),

    // ── Round 3: another ship ──
    step(invest(3), t('lessons.basics.other.title'), [F.ship('standard'), F.ship('gambler')], [
      t('lessons.basics.other.l1', { x5: times('gambler', 5), x6: times('gambler', 6), below: gamblerSafe - 1 }),
      t('lessons.basics.other.l2'),
    ]),
    step(
      invest(3),
      t('lessons.basics.gamble.title'),
      [F.ship('gambler')],
      [
        t('lessons.basics.gamble.l1', { tailwind, safe: gamblerSafe - tailwind }),
        t('lessons.basics.gamble.l2', { count: ARMS_DEMAND, loaded: ARMS_LOADED }),
      ],
      t('lessons.basics.gamble.todo', { count: ARMS_LOADED }),
      [F.ship('gambler'), F.shipNext, F.crate('arms', ARMS_LOADED)],
    ),
    step(resolving(3), t('lessons.basics.tail.title'), [F.event], [t('lessons.basics.tail.l1')]),
    step(voyage(3), t('lessons.basics.won.title'), [F.beat], [
      t('lessons.basics.won.l1', { x5: times('gambler', 5), below: gamblerSafe - tailwind - 1 }),
    ]),
    step(market(3), t('lessons.basics.seized.title'), [F.marketCard], [
      t('lessons.basics.seized.l1', { demand: ARMS_DEMAND, loaded: ARMS_LOADED, count: ARMS_LOADED - ARMS_DEMAND }),
      t('lessons.basics.seized.l2'),
    ]),
    step({ kind: 'end' }, t('lessons.basics.net.title'), [F.rank], [
      t('lessons.basics.net.l1'),
      t('lessons.basics.net.l2'),
    ]),
  ],
};
