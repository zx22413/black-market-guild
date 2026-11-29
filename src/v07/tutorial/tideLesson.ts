import type { Action, MaterialAction, Rules } from '../game';
import { t } from '../../i18n';
import { sailing, unitsOf } from './allow';
import { BOT, F, R, SEATS, goods, nameOf } from './seats';
import type { CoachStep, CoachTrigger, FocusTarget, GuideStep, TutorialScript } from './types';

// The dark tide lesson (docs/game-design.md §12; docs/tutorial-outline.md §4.3): the event deck on, squeezed into four
// rounds (暗潮將至 in round 2, 最後的大市集 in round 4).
//   1 the two public candidates; you bet on the storm tide with a repairyard
//   2 暗潮將至: no event, the storm tide is picked, half of every warehouse is lost at the round's end
//   3 the flip: the sweep plays as the round opens; 暴風雨 comes up and turns over to its dark side (every ship -2)
//   4 最後的大市集: the storm tide acts; your 3 loses 1 crate, the rival's 3 without a repairyard loses them all.

const ROUNDS = 4;
const e = R.v08.events;
const v = R.v08;
const REPAIRYARD: MaterialAction = { kind: 'build', building: 'repairyard' };
const vande = nameOf(BOT.vande);

/** The official rules with the event deck's windows squeezed into three rounds. */
const rules: Rules = {
  ...R,
  rounds: ROUNDS,
  v08: { ...v, events: { ...e, firstAdvanceFrom: 2, firstAdvanceTo: 2, secondAdvanceFrom: 4, secondAdvanceTo: 4, maxRounds: ROUNDS } },
};

const invest = (round: number): CoachTrigger => ({ kind: 'decision', round, phase: 'invest' });

const step = (trigger: CoachTrigger, title: string, focus: readonly FocusTarget[], lines: readonly string[], todo?: string, guide?: readonly GuideStep[]): CoachStep => ({
  trigger,
  title,
  focus,
  lines,
  ...(todo === undefined ? {} : { todo }),
  ...(guide === undefined ? {} : { guide }),
});

/** Round 1: sail the standard ship with any load, with or without the repairyard (ready only with it). */
const buildAndSail = (a: Action): boolean =>
  a.type === 'invest' &&
  (a.shipType ?? 'standard') === 'standard' &&
  unitsOf(a.load) > 0 &&
  (a.material === undefined || JSON.stringify(a.material) === JSON.stringify(REPAIRYARD)) &&
  a.privateLoad === undefined;
const built = (a: Action): boolean => buildAndSail(a) && a.type === 'invest' && a.material !== undefined;

const stormLoss = v.tables.standard.lose[2] ?? 0;

export const TIDE: TutorialScript = {
  id: 'tide',
  title: t('lessons.tide.title'),
  summary: t('lessons.tide.summary'),
  seed: 70802,
  rules,
  seats: SEATS,
  tideCandidates: ['storm', 'crash'],
  rounds: [
    {
      // Round 1: the candidates are public; you build the repairyard and sail; a 6 arrives whole.
      demand: goods({ wood: 1, iron: 1, spice: 2, arms: 1 }),
      event: 'calm-seas',
      rolls: { p1: 6 },
      bots: { [BOT.vande]: { load: { iron: 1 } } },
      you: {
        invest: {
          demo: { material: REPAIRYARD, load: { spice: 1, arms: 1 } },
          choose: true,
          allow: buildAndSail,
          ready: built,
        },
      },
    },
    {
      // Round 2: 暗潮將至 (no event); you ship what you can before half the warehouse is lost.
      demand: goods({ wood: 2, iron: 2, spice: 2, arms: 1 }),
      event: 'advance',
      rolls: { p1: 6 },
      you: { invest: { demo: { load: { iron: 1, spice: 1, arms: 1 } }, choose: true, allow: sailing('standard') } },
    },
    {
      // Round 3: the tide's first round; 暴風雨 comes up and flips to its dark side (-2): your 6 arrives as a 4.
      demand: goods({ wood: 1, iron: 2, spice: 1, arms: 1 }),
      event: 'storm',
      rolls: { p1: 6 },
      you: { invest: { demo: { load: { iron: 1, spice: 1, arms: 1 } }, choose: true, allow: sailing('standard') } },
    },
    {
      // Round 4: 最後的大市集 under the storm tide; you and 凡德商行 both end on a 2.
      demand: goods({ wood: 1, iron: 1, spice: 1, arms: 1 }),
      event: 'advance',
      rolls: { p1: 2, [BOT.vande]: 2 },
      bots: { [BOT.vande]: { load: { iron: 2 } } },
      you: { invest: { demo: { load: { iron: 1, spice: 1, arms: 1 } }, choose: true, allow: sailing('standard') } },
    },
  ],
  coach: [
    // ── Round 1: the candidates and the bet ──
    step(invest(1), t('lessons.tide.candidates.title'), [F.tide], [
      t('lessons.tide.candidates.l1', { from: R.v08.events.firstAdvanceFrom, to: R.v08.events.firstAdvanceTo }),
      t('lessons.tide.candidates.l2', { rounds: ROUNDS }),
    ]),
    step(
      invest(1),
      t('lessons.tide.bet.title'),
      [F.materials],
      [
        t('lessons.tide.bet.l1'),
        t('lessons.tide.bet.l2'),
      ],
      t('lessons.tide.bet.todo'),
      [F.ship('standard'), F.shipNext, F.crate('spice'), F.crate('arms'), F.materials, F.material('repairyard')],
    ),

    // ── Round 2: 暗潮將至 ──
    step(invest(2), t('lessons.tide.rising.title'), [F.tide], [
      t('lessons.tide.rising.l1'),
      t('lessons.tide.rising.l2', { pct: e.warehouseLossPercent }),
    ]),
    step(invest(2), t('lessons.tide.pips.title'), [F.pips], [
      t('lessons.tide.pips.l1'),
      t('lessons.tide.pips.l2'),
    ]),
    step(
      invest(2),
      t('lessons.tide.ship.title'),
      [F.hand],
      [t('lessons.tide.ship.l1', { boss: e.bossStorm })],
      t('lessons.tide.sail.todo'),
      [F.ship('standard'), F.shipNext],
    ),

    // ── Round 3: the flip ──
    // The tide's sweep plays as round 3 opens; the host speaks once it has played.
    // Read on the overview: the camera stays on the whole table, where the seats' plates are.
    { ...step({ kind: 'sweep', round: 3 }, t('lessons.tide.sweep.title'), [F.plate('p1'), F.plate(BOT.vande), F.plate(BOT.tide), F.plate(BOT.anchor)], [t('lessons.tide.sweep.l1', { pct: e.warehouseLossPercent })]), overview: true },
    step(invest(3), t('lessons.tide.flip.title'), [F.tide], [
      t('lessons.tide.flip.l1'),
      t('lessons.tide.flip.l2', { storm: R.voyageEvents.storm, boss: e.bossStorm }),
    ]),
    step(
      invest(3),
      t('lessons.tide.try.title'),
      [F.hand],
      [t('lessons.tide.try.l1')],
      t('lessons.tide.sail.todo'),
      [F.ship('standard'), F.shipNext],
    ),
    step({ kind: 'resolution', round: 3 }, t('lessons.tide.flipped.title'), [F.event], [
      t('lessons.tide.flipped.l1'),
      t('lessons.tide.flipped.l2', { boss: e.bossStorm, left: 6 + e.bossStorm }),
    ]),

    // ── Round 4: 最後的大市集 ──
    step(invest(4), t('lessons.tide.bazaar.title'), [F.event, F.round, F.pips], [
      t('lessons.tide.bazaar.l1'),
      t('lessons.tide.bazaar.l2', { demand: e.openMarketDemand, dice: e.lastGambleDice }),
    ]),
    step(
      invest(4),
      t('lessons.tide.last.title'),
      [F.hand],
      [t('lessons.tide.last.l1', { from: e.tideStormLossFrom, to: e.tideStormLossTo, count: e.tideStormExtraLoss })],
      t('lessons.tide.sail.todo'),
      [F.ship('standard'), F.shipNext],
    ),
    step({ kind: 'voyage', round: 4, owners: ['p1', BOT.vande] }, t('lessons.tide.diff.title'), [F.beat], [
      t('lessons.tide.diff.l1', { name: vande, loss: stormLoss, extra: e.tideStormExtraLoss }),
      t('lessons.tide.diff.l2', { count: v.repairyard.save, lost: stormLoss - v.repairyard.save }),
    ]),
    step({ kind: 'end' }, t('lessons.tide.end.title'), [F.rank], [
      t('lessons.tide.end.l1'),
    ]),
  ],
};
