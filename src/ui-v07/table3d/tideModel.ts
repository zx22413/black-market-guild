import { labels, t } from '../../i18n';
import type { MatchEvent, Rules, TideKind } from '../../v07/game';

// V0.8 prototype (rules.v08.events, an experiment, not rules): what the table knows about the dark tide, rebuilt from
// public events only. The two candidates are public from the start and stay in view (a threat known in advance has
// to stay on screen: docs/proposals/2026-11-similar-games-comparison.md §2), then the one that was picked.

export interface TideStatus {
  /** The two candidate kinds; empty when the match has no tides. */
  readonly candidates: readonly TideKind[];
  /** The tide picked when 暗潮將至 was revealed; null before. */
  readonly tide: TideKind | null;
  /** The round 暗潮將至 was revealed in (the tide acts from the round after); null before. */
  readonly risingRound: number | null;
  /** The last round, once it is known; null before. */
  readonly finalRound: number | null;
}

export function tideStatus(events: readonly MatchEvent[]): TideStatus {
  let status: TideStatus = { candidates: [], tide: null, risingRound: null, finalRound: null };
  for (const e of events) {
    if (e.type === 'tide-candidates') status = { ...status, candidates: e.candidates };
    else if (e.type === 'tide-revealed') status = { ...status, tide: e.tide };
    else if (e.type === 'dark-tide-rising') status = { ...status, risingRound: e.round };
    else if (e.type === 'final-round') status = { ...status, finalRound: e.round };
  }
  return status;
}

export const TIDE_LABELS: Readonly<Record<TideKind, string>> = labels<TideKind>('resolve.tide', ['storm', 'pirate', 'inspection', 'crash']);

/**
 * What stops a tide for its owner (game-design.md §12.2), read from the rules: the repairyard and the tradehouse when
 * their shields are on, the armory only if v08.armory.immunePirateTide is (off since 2026-11-22), cover for inspection.
 */
export function tideShield(rules: Rules, tide: TideKind): string {
  switch (tide) {
    case 'storm':
      return rules.v08.repairyard.immuneStormTide === 1 ? t('facility.repairyard') : t('resolve.shield.none');
    case 'pirate':
      return rules.v08.armory.immunePirateTide === 1 ? t('facility.armory') : t('resolve.shield.none');
    case 'inspection':
      return t('resolve.shield.cover');
    case 'crash':
      return rules.v08.tradehouse.immuneCrashTide === 1 ? t('facility.tradehouse') : t('resolve.shield.none');
  }
}

/** A tide's effect in every round it acts, with the numbers of `rules` (never written out by hand). */
export function tideText(rules: Rules, tide: TideKind): string {
  const e = rules.v08.events;
  switch (tide) {
    case 'storm':
      return t('resolve.tide.storm.text', { from: e.tideStormLossFrom, to: e.tideStormLossTo, count: e.tideStormExtraLoss });
    case 'pirate':
      return e.tidePirateArrivalCrates > 0
        ? t('resolve.tide.pirate.crates', { count: e.tidePirateArrivalCrates })
        : t('resolve.tide.pirate.percent', { percent: e.tidePirateArrivalLoot });
    case 'inspection':
      return t('resolve.tide.inspection.text', { count: -e.tideInspection });
    case 'crash':
      return t('resolve.tide.crash.text', { n: e.tideDropMultiplier });
  }
}

/** The round label of the HUD: the prototype's match has no fixed length, so no 「／6」; the last round says so. */
export function roundLabel(round: number, totalRounds: number, status: TideStatus, openEnded: boolean): string {
  if (round === 0) return t('resolve.round.pickIsland');
  if (!openEnded) return t('resolve.round.of', { round, total: totalRounds });
  return status.finalRound === round ? t('resolve.round.last', { round }) : t('resolve.round.n', { round });
}

/** One of the event deck's two advance cards (game-design.md §12.1), as the pips under the round label show it. */
export interface AdvanceCard {
  readonly id: 'rising' | 'final';
  readonly title: string;
  /** Turned up already. */
  readonly drawn: boolean;
  /** The round it came up in, or the rounds it can still come up in. */
  readonly line: string;
}

const window = (from: number, to: number): string => (from === to ? t('resolve.advance.window.one', { from }) : t('resolve.advance.window.range', { from, to }));

/**
 * The deck's two advance cards in order, 暗潮將至 then 最後的大市集: which have come up (from public events only), and
 * for one still in the deck the rounds the rules allow it (public: the windows are in the rulebook, the card's place is not).
 */
export function advanceCards(rules: Rules, status: TideStatus): readonly [AdvanceCard, AdvanceCard] {
  const e = rules.v08.events;
  return [
    {
      id: 'rising',
      title: t('resolve.advance.rising'),
      drawn: status.risingRound !== null,
      line: status.risingRound !== null ? t('resolve.advance.drawn', { round: status.risingRound }) : window(e.firstAdvanceFrom, e.firstAdvanceTo),
    },
    {
      id: 'final',
      title: t('resolve.advance.final'),
      drawn: status.finalRound !== null,
      line: status.finalRound !== null ? t('resolve.advance.drawnFinal', { round: status.finalRound }) : window(e.secondAdvanceFrom, e.secondAdvanceTo),
    },
  ];
}
