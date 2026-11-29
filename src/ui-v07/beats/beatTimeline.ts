import { RULES_CURRENT, shipFinalCap } from '../../v07/game';
import type { ShipBeat } from './shipBeat';
import { SHOW_TEMPO, slowed } from '../scene/showTempo';

// When each part of a ship beat appears. One thing happens at a time (the Balatro lesson in
// docs/ui/v07-layout-research.md §6): the start die, then each modifier, then the outcome, the
// cargo and every payment one by one. Pure, so the order and the pacing are testable.

export type CueKind = 'intro' | 'start' | 'gamble' | 'skill' | 'step' | 'outcome' | 'cargo' | 'drop' | 'cash' | 'goods' | 'done';

export interface Cue {
  readonly kind: CueKind;
  /** Index into `beat.steps`, `beat.dropped`, `beat.cash` or `beat.goods` for the matching kinds; 0 otherwise. */
  readonly index: number;
  /** Milliseconds from the start of the beat. */
  readonly at: number;
}

/** Durations in ms, slowed with the rest of the show by `SHOW_TEMPO`; one place to tune the pace. */
export const BEAT_PACE = slowed({
  intro: 700,
  start: 900,
  step: 1000,
  /**
   * The island's own step (the lighthouse's beam): the table goes dark and the beam has to swing onto the ship.
   */
  island: 2000,
  outcome: 1300,
  cargo: 1000,
  /**
   * 最後的大市集: the dice thrown and landing one after the other (in place of `start`), then the low one knocked away.
   * Both play in full at any speed, like a skill.
   */
  gambleThrow: 1100,
  gamblePick: 1300,
  /** V0.8 prototype: a ship skill going off on the die (a reroll, the extra die). */
  skill: 1500,
  /** V0.8 prototype: one crate falling into the sea. */
  drop: 1400,
  cash: 650,
  goods: 650,
});

/**
 * The die and what changes it (the start value, each modifier, the outcome) always stay on screen
 * at least this long, even on a fast-forwarded ship that does not involve you: the value is what
 * people read, and it flashed by too quickly when the pace was only divided by the speed.
 */
export const DIE_HOLD = 1000 * SHOW_TEMPO;
const DIE_CUES: ReadonlySet<CueKind> = new Set(['start', 'gamble', 'skill', 'step', 'outcome']);

/**
 * `money: false` leaves out the payments: in a full round they wait for the settlement, because
 * sales and most payouts use the price after the market moves (§7.3).
 */
export function beatCues(beat: ShipBeat, speed = 1, money = true): Cue[] {
  const cues: Cue[] = [];
  let at = 0;
  const push = (kind: CueKind, index: number, duration: number, hold = DIE_HOLD) => {
    cues.push({ kind, index, at });
    const scaled = duration / speed;
    at += DIE_CUES.has(kind) ? Math.max(scaled, hold) : scaled;
  };
  push('intro', 0, BEAT_PACE.intro);
  if (beat.gamble) {
    push('start', 0, BEAT_PACE.gambleThrow, BEAT_PACE.gambleThrow);
    push('gamble', 0, BEAT_PACE.gamblePick, BEAT_PACE.gamblePick);
  } else {
    push('start', 0, BEAT_PACE.start);
  }
  // V0.8 prototype: a skill that changes the die goes off right after the roll, before anything else touches it.
  beat.skills.forEach((skill, i) => {
    if (skill.at === 'die') push('skill', i, BEAT_PACE.skill, BEAT_PACE.skill);
  });
  // An island at work (the lighthouse's step, the cove's raiders, the fortress's guns, the armory's volley) plays in full.
  beat.steps.forEach((step, i) =>
    step.kind === 'island' || step.boosted.length > 0 || step.armory ? push('step', i, BEAT_PACE.island, BEAT_PACE.island) : push('step', i, BEAT_PACE.step),
  );
  if (beat.dropped.length > 0) {
    // V0.8 prototype: crates fall at sea, so the hold opens first, each lost crate drops, then the ship makes port.
    push('cargo', 0, BEAT_PACE.cargo);
    beat.dropped.forEach((_, i) => push('drop', i, BEAT_PACE.drop));
    push('outcome', 0, BEAT_PACE.outcome);
  } else {
    push('outcome', 0, BEAT_PACE.outcome);
    push('cargo', 0, BEAT_PACE.cargo);
  }
  if (money) {
    beat.cash.forEach((_, i) => push('cash', i, BEAT_PACE.cash));
    beat.goods.forEach((_, i) => push('goods', i, BEAT_PACE.goods));
  }
  push('done', 0, 0);
  return cues;
}

/** How many cues have started at `elapsed` ms (at least 1 once the beat begins). */
export function cuesStarted(cues: readonly Cue[], elapsed: number): number {
  const n = cues.findIndex((c) => c.at > elapsed);
  return n < 0 ? cues.length : n;
}

/** What the beat shows once `started` cues have begun; shared by the card, the panel and the 3D scene. */
export interface BeatView {
  readonly started: number;
  readonly showStart: boolean;
  /** Modifier steps applied so far. */
  readonly stepsShown: number;
  /** The die value on screen (clamped to 1 and the ship's top, see `dieTop`), or null before the start cue. */
  readonly die: number | null;
  readonly showOutcome: boolean;
  readonly showCargo: boolean;
  /**
   * 最後的大市集: the dice are on the table ('thrown'), then the high one is taken ('picked'); null before the throw,
   * once anything else has happened to the die, and on a ship that threw one die.
   */
  readonly gamble: 'thrown' | 'picked' | null;
  /** V0.8 prototype: lost crates dropped so far (of `beat.dropped`). */
  readonly dropsShown: number;
  /** V0.8 prototype: die skills gone off so far (of the beat's skills that show with the die). */
  readonly skillsShown: number;
  readonly cashShown: number;
  readonly goodsShown: number;
  readonly done: boolean;
}

/**
 * The highest value the die shows for this beat: the die's top face, or for an uncapped type (the tsunami) its
 * meter's top (9). Never below the beat's own final, so an island that lifts the cap still shows what it paid.
 */
export function dieTop(beat: ShipBeat): number {
  const cap = shipFinalCap(RULES_CURRENT, beat.type);
  const meterTop = Math.max(...Object.keys(RULES_CURRENT.ships.types[beat.type].curve).map(Number));
  return Math.max(Math.min(cap, meterTop), RULES_CURRENT.sailing.dieMax, beat.final);
}

export function beatView(beat: ShipBeat, cues: readonly Cue[], started: number): BeatView {
  const shown = cues.slice(0, started);
  const count = (kind: CueKind) => shown.filter((c) => c.kind === kind).length;
  const stepsShown = count('step');
  const current = stepsShown > 0 ? beat.steps[stepsShown - 1] : undefined;
  const showStart = count('start') > 0;
  const skillsShown = count('skill');
  const pending = beat.skills.filter((m) => m.at === 'die').slice(skillsShown);
  const pendingExtra = pending.reduce((n, m) => n + m.added, 0);
  // The engine's start is the roll after a reroll; until the reroll goes off the dice thrown are what is on the table.
  const rolled = beat.gamble && pending.some((m) => m.effect === 'reroll') ? beat.gamble.value : beat.start - pendingExtra;
  const showOutcome = count('outcome') > 0;
  const showCargo = count('cargo') > 0;
  const touched = stepsShown + skillsShown > 0 || showOutcome || showCargo;
  return {
    started,
    showStart,
    stepsShown,
    // Until the extra die goes off the die shows the roll without it (the engine's start already has it added).
    die: !showStart ? null : current ? Math.min(dieTop(beat), Math.max(1, current.value)) : rolled,
    showOutcome,
    showCargo,
    gamble: !beat.gamble || !showStart || touched ? null : count('gamble') > 0 ? 'picked' : 'thrown',
    dropsShown: count('drop'),
    skillsShown,
    cashShown: count('cash'),
    goodsShown: count('goods'),
    done: count('done') > 0,
  };
}

/**
 * Whether the die shown rolls in with a tumble: a ship's one die, until a step moves it. In the final market the dice
 * were already thrown and the high one kept, so the die left once the tag moves on lands as it is.
 */
export function dieTumbles(beat: ShipBeat, view: BeatView): boolean {
  return view.stepsShown === 0 && view.gamble === null && beat.gamble === null;
}
