import { t } from '../../i18n';
import { customsNaming, diplomatGuessing, roleOn } from './allow';
import { BOT, F, R, SEATS, fee, goods, nameOf, shortRules } from './seats';
import type { CoachStep, CoachTrigger, FocusTarget, GuideStep, TutorialScript } from './types';

// The role lessons (docs/tutorial-outline.md §5): each is one round in which your investment is
// played for you and you make one role decision, then see it resolve.

const ROUND1_DEMAND = goods({ wood: 2, iron: 1, spice: 2, arms: 1 });
const vande = nameOf(BOT.vande);
const tide = nameOf(BOT.tide);
const { guard, pirate, smuggler, diplomat } = R.roles;
const anchor = nameOf(BOT.anchor);
const refund = diplomat.refundPercent === 50 ? t('scenarios.refund.half') : `${diplomat.refundPercent}%`;
const lootPct = (final: number): number => pirate.lootPercentByFinal[final] ?? 0;

const DEPLOY: CoachTrigger = { kind: 'decision', round: 1, phase: 'role-deployment' };
const RESOLVING: CoachTrigger = { kind: 'resolution', round: 1 };
const END: CoachTrigger = { kind: 'end' };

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

/** Said before the first role a lesson asks for. */
const deployIntro = step(DEPLOY, t('scenarios.deploy.title'), [F.hand], [
  t('scenarios.deploy.line1'),
  t('scenarios.deploy.line2', { count: R.roles.cooldown }),
]);

/**
 * While the round resolves: what to watch, never the result (the explanation comes at the end).
 * The voyage event card opens the resolution, so it is lit with what moves the show on.
 */
const watch = (focus: readonly FocusTarget[], line: string, trigger: CoachTrigger = RESOLVING): CoachStep => step(trigger, t('scenarios.watch.title'), [...focus, F.event], [line]);
const voyaged = (owners: readonly string[], round = 1): CoachTrigger => ({ kind: 'voyage', round, owners });
const done = (next: string): CoachStep => step(END, t('scenarios.done.title'), [F.rank], [next]);

const scenario = (script: Omit<TutorialScript, 'rules' | 'seats'>): TutorialScript => ({ ...script, rules: shortRules(1), seats: SEATS });

export const GUARD: TutorialScript = scenario({
  id: 'guard',
  title: t('scenarios.guard.title'),
  summary: t('scenarios.guard.summary'),
  seed: 70201,
  rounds: [
    {
      demand: ROUND1_DEMAND,
      event: 'calm-seas',
      rolls: { p1: 1, [BOT.vande]: 5 },
      bots: { [BOT.vande]: { load: { iron: 1 } } },
      you: {
        invest: { demo: { load: { wood: 1, spice: 1 } }, choose: false },
        'role-deployment': { demo: { role: ['guard', 'p1'] }, choose: true, allow: roleOn('guard', ['p1']) },
      },
    },
  ],
  coach: [
    step(DEPLOY, t('scenarios.ownShip.title'), [F.island('p1')], [t('scenarios.ownShip.line')]),
    deployIntro,
    step(
      DEPLOY,
      t('scenarios.guard.title'),
      [F.hand, F.island('p1')],
      [t('scenarios.guard.explain', { mod: guard.modifier, ship: t('ship.standard') })],
      t('scenarios.guard.todo', { fee: fee('guard') }),
      [F.role('guard'), F.target('p1')],
    ),
    watch([], t('scenarios.guard.watch')),
    step(voyaged(['p1']), t('scenarios.guard.closeTitle'), [F.beat], [
      t('scenarios.guard.close1', { mod: guard.modifier }),
      t('scenarios.guard.close2', { event: R.voyageEvents.moonlessNight }),
    ]),
    done(t('scenarios.guard.next')),
  ],
});

export const PIRATE: TutorialScript = scenario({
  id: 'pirate',
  title: t('scenarios.pirate.title'),
  summary: t('scenarios.pirate.summary'),
  seed: 70202,
  rounds: [
    {
      demand: ROUND1_DEMAND,
      event: 'calm-seas',
      rolls: { [BOT.vande]: 2, [BOT.tide]: 6 },
      bots: { [BOT.vande]: { load: { wood: 2 } }, [BOT.tide]: { load: { iron: 1 } } },
      you: {
        invest: { demo: {}, choose: false },
        'role-deployment': { demo: { role: ['pirate', BOT.vande] }, choose: true, allow: roleOn('pirate', [BOT.vande]) },
      },
    },
  ],
  coach: [
    step(DEPLOY, t('scenarios.notSailing.title'), [F.island(BOT.vande), F.island(BOT.tide)], [t('scenarios.pirate.sailing', { vande, tide })]),
    deployIntro,
    step(
      DEPLOY,
      t('scenarios.pirate.title'),
      [F.hand, F.island(BOT.vande)],
      [
        t('scenarios.pirate.explain1', { mod: pirate.modifier, sink: lootPct(1) }),
        t('scenarios.pirate.explain2', { dock: lootPct(2), bonus: R.wanted.lootBonus }),
      ],
      t('scenarios.pirate.todo', { vande, fee: fee('pirate') }),
      [F.role('pirate'), F.target(BOT.vande)],
    ),
    watch([], t('scenarios.pirate.watch', { vande, mod: pirate.modifier })),
    step(voyaged([BOT.vande]), t('scenarios.pirate.hitTitle'), [F.beat], [
      t('scenarios.pirate.hit1', { vande, mod: pirate.modifier, sink: lootPct(1) }),
      t('scenarios.pirate.hit2', { fog: R.voyageEvents.seaFog }),
    ]),
    done(t('scenarios.pirate.next')),
  ],
});

export const CUSTOMS: TutorialScript = scenario({
  id: 'customs',
  title: t('scenarios.customs.title'),
  summary: t('scenarios.customs.summary'),
  seed: 70203,
  rounds: [
    {
      demand: ROUND1_DEMAND,
      event: 'calm-seas',
      rolls: { [BOT.vande]: 6 },
      bots: { [BOT.vande]: { load: { arms: 1, wood: 1 } } },
      you: {
        invest: { demo: {}, choose: false },
        'role-deployment': {
          demo: { role: ['customs', BOT.vande], named: 'arms' },
          choose: true,
          allow: roleOn('customs', [BOT.vande]),
          ready: customsNaming('arms', BOT.vande),
        },
      },
    },
  ],
  coach: [
    step(DEPLOY, t('scenarios.notSailing.title'), [F.island(BOT.vande)], [t('scenarios.customs.sailing', { vande })]),
    deployIntro,
    step(
      DEPLOY,
      t('scenarios.customs.title'),
      [F.hand, F.island(BOT.vande)],
      [
        t('scenarios.customs.explain1'),
        t('scenarios.customs.explain2', { fine: smuggler.fine }),
      ],
      t('scenarios.customs.todo', { vande, arms: t('good.arms'), fee: fee('customs') }),
      [F.role('customs'), F.target(BOT.vande), F.naming('arms')],
    ),
    watch([], t('scenarios.customs.watch', { vande })),
    step(voyaged([BOT.vande]), t('scenarios.customs.seizeTitle'), [F.beat], [t('scenarios.customs.seize', { vande })]),
    done(t('scenarios.customs.next')),
  ],
});

export const SMUGGLER: TutorialScript = scenario({
  id: 'smuggler',
  title: t('scenarios.smuggler.title'),
  summary: t('scenarios.smuggler.summary'),
  seed: 70204,
  rounds: [
    {
      demand: ROUND1_DEMAND,
      event: 'black-market-rush',
      rolls: { [BOT.vande]: 5, [BOT.tide]: 5 },
      bots: { [BOT.vande]: { load: { wood: 2 } }, [BOT.tide]: { load: { iron: 1 } }, [BOT.anchor]: { role: ['customs', BOT.tide], named: 'iron' } },
      you: {
        invest: { demo: {}, choose: false },
        'role-deployment': {
          demo: { role: ['smuggler', BOT.vande] },
          choose: true,
          allow: roleOn('smuggler', [BOT.vande, BOT.tide]),
          ready: roleOn('smuggler', [BOT.vande, BOT.tide]),
        },
      },
    },
  ],
  coach: [
    step(DEPLOY, t('scenarios.notSailing.title'), [F.island(BOT.vande), F.island(BOT.tide)], [t('scenarios.smuggler.sailing', { vande, tide })]),
    deployIntro,
    step(
      DEPLOY,
      t('scenarios.smuggler.title'),
      [F.hand, F.island(BOT.vande), F.island(BOT.tide)],
      [
        t('scenarios.smuggler.explain1', { value: smuggler.goodsValue }),
        t('scenarios.smuggler.explain2', { fine: smuggler.fine }),
      ],
      t('scenarios.smuggler.todo'),
      [F.role('smuggler'), [F.target(BOT.vande), F.target(BOT.tide)]],
    ),
    watch([], t('scenarios.smuggler.watch')),
    step(voyaged([BOT.vande, BOT.tide]), t('scenarios.smuggler.revealTitle'), [F.beat], [
      t('scenarios.smuggler.reveal1', { anchor, tide, vande }),
      t('scenarios.smuggler.reveal2', { value: smuggler.goodsValue, rush: R.voyageEvents.blackMarketRushGoodsValue }),
    ]),
    done(t('scenarios.smuggler.next')),
  ],
});

/**
 * The cover lesson: the market takes no arms this round, so the one crate you carry is over the demand (§7.4), and a
 * rival's customs names it (§9.4). Your smuggler on your own ship keeps it from both (§9.5).
 */
const COVER_DEMAND = goods({ wood: 2, iron: 1, spice: 2, arms: 0 });
const MARKET: CoachTrigger = { kind: 'market', round: 1 };

export const COVER: TutorialScript = scenario({
  id: 'cover',
  title: t('scenarios.cover.title'),
  summary: t('scenarios.cover.summary'),
  seed: 70206,
  rounds: [
    {
      demand: COVER_DEMAND,
      event: 'calm-seas',
      rolls: { p1: 6 },
      bots: { [BOT.anchor]: { role: ['customs', 'p1'], named: 'arms' } },
      you: {
        invest: { demo: { load: { wood: 1, arms: 1 } }, choose: false },
        'role-deployment': { demo: { role: ['smuggler', 'p1'] }, choose: true, allow: roleOn('smuggler', ['p1']) },
      },
    },
  ],
  coach: [
    step(DEPLOY, t('scenarios.cover.tooMuchTitle'), [F.island('p1'), F.market], [
      t('scenarios.cover.tooMuch1'),
      t('scenarios.cover.tooMuch2', { demand: COVER_DEMAND.arms }),
    ]),
    deployIntro,
    step(
      DEPLOY,
      t('scenarios.cover.title'),
      [F.hand, F.island('p1')],
      [
        t('scenarios.cover.explain1'),
        t('scenarios.cover.explain2'),
      ],
      t('scenarios.cover.todo'),
      [F.role('smuggler'), F.target('p1')],
    ),
    watch([], t('scenarios.cover.watch')),
    step(voyaged(['p1']), t('scenarios.cover.missTitle'), [F.beat], [t('scenarios.cover.miss', { anchor })]),
    step(MARKET, t('scenarios.cover.inspectTitle'), [F.marketCard], [t('scenarios.cover.inspect')]),
    done(t('scenarios.cover.next')),
  ],
});

export const DIPLOMAT: TutorialScript = scenario({
  id: 'diplomat',
  title: t('scenarios.diplomat.title'),
  summary: t('scenarios.diplomat.summary'),
  seed: 70205,
  rounds: [
    {
      demand: ROUND1_DEMAND,
      event: 'calm-seas',
      rolls: { p1: 5 },
      bots: { [BOT.tide]: { role: ['pirate', 'p1'] } },
      you: {
        invest: { demo: { load: { wood: 1, spice: 1 } }, choose: false },
        'role-deployment': {
          demo: { role: ['diplomat', 'p1'], guess: 'pirate' },
          choose: true,
          allow: roleOn('diplomat', ['p1']),
          ready: diplomatGuessing('pirate', 'p1'),
        },
      },
    },
  ],
  coach: [
    step(DEPLOY, t('scenarios.ownShip.title'), [F.island('p1')], [t('scenarios.ownShip.line')]),
    deployIntro,
    step(
      DEPLOY,
      t('scenarios.diplomat.title'),
      [F.hand, F.island('p1')],
      [
        t('scenarios.diplomat.explain1'),
        t('scenarios.diplomat.explain2', { take: diplomat.take, refund }),
      ],
      t('scenarios.diplomat.todo', { pirate: t('role.pirate'), fee: fee('diplomat') }),
      [F.role('diplomat'), F.target('p1'), F.naming('pirate')],
    ),
    watch([], t('scenarios.diplomat.watch')),
    step(voyaged(['p1']), t('scenarios.diplomat.hitTitle'), [F.beat], [t('scenarios.diplomat.hit', { tide, mod: pirate.modifier, take: diplomat.take })]),
    done(t('scenarios.diplomat.next')),
  ],
});

export const ROLE_SCENARIOS: readonly TutorialScript[] = [GUARD, PIRATE, CUSTOMS, SMUGGLER, COVER, DIPLOMAT];
