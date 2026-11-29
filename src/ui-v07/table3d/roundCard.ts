import { labels, t } from '../../i18n';
import { TIDE_CARD, type FinalRoundEffect, type MatchEvent, type Rules, type TideKind, type VoyageEventId } from '../../v07/game';
import { VOYAGE_EVENT_LABELS, VOYAGE_EVENT_TEXT } from '../labels';
import { TIDE_LABELS, tideShield, tideText } from './tideModel';

// V0.8 prototype (rules.v08.events, an experiment, not rules): the card a round turns up, as the table shows it at the
// start of the resolution. Built from public events only; every number in a line is read from `rules`.

export type RoundCard =
  /**
   * A voyage event; `boss` when it shows its dark-tide side. `flipFrom` on the first boss side of a match: the event's
   * plain side, which the card shows first and is then turned over from.
   */
  | { readonly kind: 'voyage'; readonly event: VoyageEventId; readonly boss: boolean; readonly title: string; readonly lines: readonly string[]; readonly flipFrom?: { readonly title: string; readonly lines: readonly string[] } }
  /** 暗潮將至: the tide picked from the two candidates (null in a match without tide kinds). */
  | { readonly kind: 'rising'; readonly candidates: readonly TideKind[]; readonly tide: TideKind | null; readonly title: string; readonly lines: readonly string[] }
  /** The last round, with its effect (null: the round cap or an empty deck ended the match). */
  | { readonly kind: 'final'; readonly effect: FinalRoundEffect | null; readonly title: string; readonly lines: readonly string[] };

const signed = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);

/** The boss sides that have a name of their own (docs/proposals/2026-11-v08-one-page.md); the others keep the event's name. */
type NamedBossSide = 'sea-fog' | 'black-market-rush' | 'calm-seas';
const NAMED_BOSS_SIDES: readonly NamedBossSide[] = ['sea-fog', 'black-market-rush', 'calm-seas'];
const BOSS_TITLES = labels<NamedBossSide>('resolve.boss', NAMED_BOSS_SIDES);

export function bossTitle(event: VoyageEventId): string {
  return NAMED_BOSS_SIDES.includes(event as NamedBossSide) ? BOSS_TITLES[event as NamedBossSide] : VOYAGE_EVENT_LABELS[event];
}

/** A boss side's line, with the numbers of `rules`. */
export function bossText(rules: Rules, event: VoyageEventId): string {
  const e = rules.v08.events;
  switch (event) {
    case 'storm':
      return t('resolve.boss.allShips', { n: signed(e.bossStorm) });
    case 'tailwind':
      return t('resolve.boss.allShips', { n: signed(e.bossTailwind) });
    case 'sea-fog':
      // The pirate cove's own −1 stacks on the ambush (§9.1): its pirates are −3.
      return t('resolve.boss.pirate', { n: signed(e.bossPirate), cove: signed(e.bossPirate + rules.islands.traits['pirate-cove'].pirateModifier) });
    case 'moonless-night':
      return t('resolve.boss.guardsOut');
    case 'black-market-rush':
      // v08.events.bossCoveredArmsLoss (2026-11-28): covered ships lose arms crates too.
      return t('resolve.boss.rush', { count: -e.bossInspectionAllowance, extra: e.bossCoveredArmsLoss > 0 ? t('resolve.boss.rush.covered', { count: e.bossCoveredArmsLoss }) : '' });
    case 'calm-seas':
      // v08.events.bossDemandShift (2026-11-28) replaced the doubled drops in the current rules.
      return e.bossDemandShift !== 0 ? t('resolve.boss.demand', { n: signed(e.bossDemandShift) }) : t('resolve.boss.drops', { n: e.bossDropMultiplier });
  }
}

/** What the tide's own event card turns into once the season has begun (a boss side without a name of its own is 「暗潮面」). */
function flipLine(rules: Rules, event: VoyageEventId): string {
  const [plain, dark] = [VOYAGE_EVENT_LABELS[event], bossTitle(event)];
  return t('resolve.flip', { plain, dark: dark === plain ? t('resolve.flip.darkSide') : t('resolve.flip.named', { name: dark }), text: bossText(rules, event) });
}

function finalLines(rules: Rules, effect: FinalRoundEffect | null): string[] {
  const e = rules.v08.events;
  const open = t('resolve.final.openLine', { n: e.openMarketDemand });
  const gamble = t('resolve.final.gambleLine', { count: e.lastGambleDice });
  const last = t('resolve.final.endLine');
  if (effect === 'final-market') return [open, gamble, last];
  if (effect === 'open-market') return [open, last];
  if (effect === 'last-gamble') return [gamble, last];
  return [last];
}

const FINAL_TITLES: Readonly<Record<FinalRoundEffect, string>> = labels<FinalRoundEffect>('resolve.final', ['final-market', 'open-market', 'last-gamble']);

/** The cards `round` turned up, in the order they are shown (a round at the cap shows its event, then the ending). */
export function roundCards(events: readonly MatchEvent[], round: number, rules: Rules): RoundCard[] {
  const e = rules.v08.events;
  const cards: RoundCard[] = [];
  const candidates = events.flatMap((ev) => (ev.type === 'tide-candidates' ? ev.candidates : []));
  const boss = events.some((ev) => ev.type === 'boss-event' && ev.round === round);
  const firstBoss = boss && !events.some((ev) => ev.type === 'boss-event' && ev.round < round);
  for (const ev of events) {
    if (!('round' in ev) || ev.round !== round) continue;
    if (ev.type === 'voyage-event-revealed') {
      cards.push(
        boss
          ? { kind: 'voyage', event: ev.event, boss: true, title: bossTitle(ev.event), lines: [bossText(rules, ev.event)], ...(firstBoss ? { flipFrom: { title: VOYAGE_EVENT_LABELS[ev.event], lines: [VOYAGE_EVENT_TEXT[ev.event]] } } : {}) }
          : { kind: 'voyage', event: ev.event, boss: false, title: VOYAGE_EVENT_LABELS[ev.event], lines: [VOYAGE_EVENT_TEXT[ev.event]] },
      );
    } else if (ev.type === 'dark-tide-rising') {
      const picked = events.find((t) => t.type === 'tide-revealed' && t.round === round);
      const tide = picked?.type === 'tide-revealed' ? picked.tide : null;
      cards.push({
        kind: 'rising',
        candidates,
        tide,
        title: t('resolve.advance.rising'),
        lines: [
          t('resolve.rising.loss', { percent: e.warehouseLossPercent }),
          ...(tide === null
            ? [t('resolve.rising.season')]
            : [
                t('resolve.rising.each', { text: tideText(rules, tide) }),
                t('resolve.rising.shield', { shield: tideShield(rules, tide) }),
                ...(e.flipOnlyTideCard === 1 ? [flipLine(rules, TIDE_CARD[tide])] : []),
              ]),
        ],
      });
    } else if (ev.type === 'final-round') {
      cards.push({ kind: 'final', effect: ev.effect, title: ev.effect === null ? t('resolve.final.last') : FINAL_TITLES[ev.effect], lines: finalLines(rules, ev.effect) });
    }
  }
  return cards;
}

/** The tide's name for a card's heading. */
export const tideTitle = (tide: TideKind): string => TIDE_LABELS[tide];
