import { loadWithin, roleOn } from './allow';
import { GOODS, RULES_CURRENT, type Action, type MaterialAction, type Rules } from '../game';
import { BOT, SEATS, goods, trailerRules } from './seats';
import type { SeatPlan, TutorialScript, YouPhase } from './types';

// Not a lesson: the scripted match the promo trailer is filmed from (src/ui-v07/dev/trailer,
// docs/promo/launch-kit.md §5). It uses the tutorial's machinery only to fix the hidden draws, so
// everything on screen is the real engine playing real actions.
//
// Round 1: everyone ships wood and spice past the demand, and both prices fall.
// Round 2, in a storm: every role at the table lands on your ship. Your 4 takes your own guard
// (+1), a pirate (−1) and the storm (−1) and arrives on a 3, catching the smuggler aboard; 凡德商行's
// 2 is struck by lightning down to a 1 and sinks.

export const TRAILER: TutorialScript = {
  id: 'trailer',
  title: '宣傳片',
  summary: '宣傳片拍攝用的劇本局（不在教學選單裡）。',
  seed: 80101,
  rules: trailerRules(2),
  seats: SEATS,
  rounds: [
    {
      demand: goods({ wood: 1, iron: 1, spice: 1, arms: 1 }),
      event: 'calm-seas',
      rolls: { p1: 6, [BOT.vande]: 6, [BOT.tide]: 6, [BOT.anchor]: 6 },
      bots: {
        [BOT.vande]: { load: { wood: 1, spice: 1 } },
        [BOT.tide]: { load: { wood: 1, spice: 1 } },
        [BOT.anchor]: { load: { wood: 1, spice: 1 } },
      },
      you: { invest: { demo: { load: { wood: 1, spice: 1 } }, choose: true, allow: loadWithin({ wood: 1, spice: 1 }) } },
    },
    {
      demand: goods({ wood: 1, iron: 1, spice: 2, arms: 2 }),
      event: 'storm',
      rolls: { p1: 4, [BOT.vande]: 2, [BOT.tide]: 6, [BOT.anchor]: 5 },
      bots: {
        [BOT.vande]: { load: { iron: 2 }, role: ['customs', 'p1'], named: 'iron' },
        [BOT.tide]: { load: { spice: 2 }, role: ['pirate', 'p1'] },
        [BOT.anchor]: { load: { arms: 2 }, role: ['smuggler', 'p1'] },
      },
      you: {
        invest: { demo: { load: { wood: 1, iron: 1 } }, choose: false },
        'role-deployment': { demo: { role: ['guard', 'p1'] }, choose: true, allow: roleOn('guard', ['p1']) },
      },
    },
  ],
  coach: [],
};

// ── V0.8 (docs/promo/trailer-v08-plan.md) ──
// The official rules with the event deck squeezed into three rounds, like the dark tide lesson (tideLesson.ts):
// 暗潮將至 in round 2, 最後的大市集 in round 3; the candidates are the storm and the pirate tides.
//
// Round 1: you open the gambler's skill with 2 iron and sail it without raising: a 5 arrives at ×1.5. Everyone ships
//   wood and spice, both prices fall; 凡德商行's 信天翁號 rolls a 3 and loses 2 crates.
// Round 2: 暗潮將至 picks the storm tide. Your gambler rests, you sail 信天翁號 and guard it; every role is revealed.
//   Half of every warehouse goes at the round's end (the sweep plays as round 3 opens).
// Round 3: 最後的大市集. Your raised gambler keeps a 6 of two dice: ×4. 凡德商行's ship keeps a 1 and sinks.

const V08_ROUNDS = 3;
const v08Events = RULES_CURRENT.v08.events;
const trailerV08Rules: Rules = {
  ...RULES_CURRENT,
  rounds: V08_ROUNDS,
  v08: {
    ...RULES_CURRENT.v08,
    events: { ...v08Events, firstAdvanceFrom: 2, firstAdvanceTo: 2, secondAdvanceFrom: 3, secondAdvanceTo: 3, maxRounds: V08_ROUNDS },
  },
};
const OPEN_GAMBLER: MaterialAction = { kind: 'open', ship: 'gambler' };

/** The table builds the choice a click at a time: keep every step on the way to the scripted one (its ship, then the skill or the raise, the crates one by one). */
const building =
  (plan: SeatPlan) =>
  (action: Action): boolean =>
    action.type === 'invest' &&
    (action.shipType ?? 'standard') === (plan.ship ?? 'standard') &&
    (action.material === undefined || JSON.stringify(action.material) === JSON.stringify(plan.material ?? null)) &&
    (action.raise !== true || plan.raise === true) &&
    action.privateLoad === undefined &&
    GOODS.every((g) => action.load[g] <= (plan.load?.[g] ?? 0));
const yourInvest = (plan: SeatPlan): YouPhase => ({ demo: plan, choose: true, allow: building(plan) });

export const TRAILER_V08: TutorialScript = {
  id: 'trailer',
  title: '宣傳片（V0.8）',
  summary: 'V0.8 宣傳片拍攝用的劇本局（不在教學選單裡）。',
  seed: 80802,
  rules: trailerV08Rules,
  seats: SEATS,
  tideCandidates: ['storm', 'pirate'],
  rounds: [
    {
      demand: goods({ wood: 1, iron: 1, spice: 1, arms: 1 }),
      event: 'calm-seas',
      rolls: { p1: 5, [BOT.vande]: 3, [BOT.tide]: 6, [BOT.anchor]: 6 },
      bots: {
        [BOT.vande]: { load: { wood: 1, iron: 1, spice: 1 } },
        [BOT.tide]: { load: { wood: 1, spice: 1 } },
        [BOT.anchor]: { load: { wood: 1, spice: 1 } },
      },
      you: { invest: yourInvest({ ship: 'gambler', material: OPEN_GAMBLER, load: { wood: 1, spice: 1 } }) },
    },
    {
      demand: goods({ wood: 1, iron: 1, spice: 2, arms: 1 }),
      event: 'advance',
      rolls: { p1: 5, [BOT.vande]: 6, [BOT.tide]: 6, [BOT.anchor]: 5 },
      bots: {
        [BOT.vande]: { load: { iron: 2 }, role: ['customs', BOT.tide], named: 'spice' },
        [BOT.tide]: { load: { spice: 2 }, role: ['pirate', 'p1'] },
        [BOT.anchor]: { load: { arms: 1 }, role: ['smuggler', BOT.anchor] },
      },
      you: {
        invest: yourInvest({ load: { wood: 1, spice: 1 } }),
        'role-deployment': { demo: { role: ['guard', 'p1'] }, choose: true, allow: roleOn('guard', ['p1']) },
      },
    },
    {
      demand: goods({ wood: 1, iron: 1, spice: 1, arms: 1 }),
      event: 'advance',
      rolls: { p1: 6, [BOT.vande]: 1, [BOT.tide]: 4, [BOT.anchor]: 5 },
      bots: {
        [BOT.vande]: { load: { iron: 2 } },
        [BOT.tide]: { load: { spice: 1 } },
        [BOT.anchor]: { load: { arms: 1 } },
      },
      you: { invest: yourInvest({ ship: 'gambler', raise: true, load: { wood: 1, spice: 1, arms: 2 } }) },
    },
  ],
  coach: [],
};
