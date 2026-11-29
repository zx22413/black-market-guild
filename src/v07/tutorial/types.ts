import type { DecisionContext } from '../bots';
import type { Action, DecisionPhase, GoodId, Goods, IslandId, MaterialAction, PlayerId, RoleId, Rules, ShipTypeId, TideKind, V08BuildingId, VoyageEventId } from '../game';

// The beginner tutorial (docs/tutorial-outline.md): a scripted match whose hidden draws are fixed
// and whose bots follow a plan, so every lesson plays out as written. A script never sets anything
// public (cash, stock, prices): those still come from real actions through the engine.

/** `trailer` is not a lesson: the promo video's scripted match (src/ui-v07/dev/trailer), never in TUTORIALS. */
export type TutorialId = 'basics' | 'growth' | 'tide' | 'guard' | 'pirate' | 'customs' | 'smuggler' | 'cover' | 'diplomat' | 'islands' | 'trailer';

/** One seat's choices for one round; anything left out means: stay in port, deploy nothing. */
export interface SeatPlan {
  /** The ship type it sails; the standard 信天翁號 when left out. */
  readonly ship?: ShipTypeId;
  readonly load?: Partial<Goods>;
  /** V0.8: the round's material action (open a ship skill or build), none when left out. */
  readonly material?: MaterialAction;
  /** V0.8: the gambler's raise (its skill must be open). */
  readonly raise?: true;
  /** A role and the owner of the ship it targets. */
  readonly role?: readonly [RoleId, PlayerId];
  /** Customs only: the good it names. */
  readonly named?: GoodId;
  /** Diplomat only: the role it guesses is aimed at its ship. */
  readonly guess?: RoleId;
}

/** What the person at the tutorial does in one decision phase. */
export interface YouPhase {
  /** The action the script expects; played for you when `choose` is false. */
  readonly demo: SeatPlan;
  /** You make this decision on the table, among the actions `allow` keeps. */
  readonly choose: boolean;
  readonly allow?: (action: Action, context: DecisionContext) => boolean;
  /** The choice is complete: 「提交」 lights up. Choosing what the demo does, when left out. */
  readonly ready?: (action: Action, context: DecisionContext) => boolean;
}

export interface RoundScript {
  /** The demand card turned this round (§7.2). */
  readonly demand: Goods;
  /** The voyage event drawn this round (§12), or an advance card (暗潮將至, then 最後的大市集) when the event deck is on. */
  readonly event: VoyageEventId | 'advance';
  /** Raw 1d6 per ship owner; owners left out roll 6. */
  readonly rolls?: Readonly<Record<PlayerId, number>>;
  /** Bot seats' choices by player id. */
  readonly bots?: Readonly<Record<PlayerId, SeatPlan>>;
  /** Your decisions; phases left out are played for you with an empty plan. */
  readonly you?: Partial<Record<Exclude<DecisionPhase, 'island-choice'>, YouPhase>>;
}

export interface TutorialSeat {
  readonly name: string;
  /** The island this seat plays (dealt in its draft offers). */
  readonly island: IslandId;
  /** The other island in its offers; any island no seat plays when left out. */
  readonly offer?: IslandId;
}

/** Where a host step belongs in the match (§5). */
export type CoachTrigger =
  /** Before your decision of that phase (the island draft is round 0); the decision waits until the step is read. */
  | { readonly kind: 'decision'; readonly round: number; readonly phase: DecisionPhase }
  /** While that round's resolution plays. */
  | { readonly kind: 'resolution'; readonly round: number }
  /**
   * When the result of every listed player's ship has shown in that round's voyage (the show waits
   * there until the step is read). A round that plays out without them shows it at the end.
   */
  | { readonly kind: 'voyage'; readonly round: number; readonly owners: readonly PlayerId[] }
  /** When that round's resolution reaches the market card (it waits there until the step is read). */
  | { readonly kind: 'market'; readonly round: number }
  /** When the dark tide's sweep (what 暗潮將至 took from the warehouses) has played as that round opens; that round's cards wait until the step is read. */
  | { readonly kind: 'sweep'; readonly round: number }
  /** After the last resolution has played. */
  | { readonly kind: 'end' };

/**
 * What a step lights up; the rest of the screen goes dark. Named by meaning, not by screen
 * position: the table decides where each one is drawn.
 */
export type FocusTarget =
  | { readonly kind: 'market' }
  | { readonly kind: 'price'; readonly good: GoodId }
  | { readonly kind: 'island'; readonly player: PlayerId }
  | { readonly kind: 'plate'; readonly player: PlayerId }
  | { readonly kind: 'rank' }
  | { readonly kind: 'log' }
  | { readonly kind: 'round' }
  /** The bottom bar: the decision's summary and submit, or the resolution's progress. */
  | { readonly kind: 'bar' }
  /** The role cards. */
  | { readonly kind: 'hand' }
  /** The decision's submit button, lit once your choice is complete. */
  | { readonly kind: 'submit' }
  /** A role card in the hand ('none' is 「不部署」). */
  | { readonly kind: 'role'; readonly role: RoleId | 'none' }
  /** The 「＋」 over a player's ship, to send the picked role there. */
  | { readonly kind: 'target'; readonly player: PlayerId }
  /** A warehouse stack, until `count` of its crates are on the ship. */
  | { readonly kind: 'crate'; readonly good: GoodId; readonly count: number }
  /** The clock over a warehouse stack: how many rounds until the island next makes that good. */
  | { readonly kind: 'restock'; readonly good: GoodId }
  /** A choice in the list at your ship after it is picked: a good customs names, a role a diplomat guesses. */
  | { readonly kind: 'naming'; readonly value: string }
  /** A ship's card in the ship pick. */
  | { readonly kind: 'ship'; readonly ship: ShipTypeId }
  /** The button that goes from the ship pick on to loading the cargo. */
  | { readonly kind: 'ship-next' }
  /** The market card of a resolution: how each price moved. */
  | { readonly kind: 'market-card' }
  /** The voyage beat's tag over a ship: its die, steps and result.  */
  | { readonly kind: 'beat' }
  /** The voyage event card, while it is shown at the start of a resolution. */
  | { readonly kind: 'event' }
  /** What moves the resolution on (「繼續」「開始航程」, the receipt's 「點任意處繼續」). */
  | { readonly kind: 'advance' }
  /** The receipt's 「點任意處繼續」, once it has shown: only ringed, the table is not dimmed. */
  | { readonly kind: 'tap' }
  /** The island draft's two cards, and the reveal of everyone's islands. */
  | { readonly kind: 'draft' }
  | { readonly kind: 'reveal' }
  /** The rules book button. */
  | { readonly kind: 'rules' }
  /** V0.8: the 「蓋建築」 panel at the loading step, and one building in it. */
  | { readonly kind: 'materials' }
  | { readonly kind: 'material'; readonly building: V08BuildingId }
  /** V0.8: a ship's skill row on its card in the ship pick (with its 「開啟」 button). */
  | { readonly kind: 'skill'; readonly ship: ShipTypeId }
  /** V0.8: the gambler's 「加注」 switch on its tag while loading. */
  | { readonly kind: 'raise' }
  /** V0.8: the dark tide chip under the voyage event (the candidates, then the tide). */
  | { readonly kind: 'tide' }
  /** V0.8: the two advance cards' pips under the round label. */
  | { readonly kind: 'pips' }
  /** The warehouse panel beside the ship pick. */
  | { readonly kind: 'stock' }
  /** A question the table asks before going on (「還沒做完」, submit anyway?). */
  | { readonly kind: 'dialog' };

/** Some targets lit together: done once any of them is (a choice between ships, say). */
export type GuideStep = FocusTarget | readonly FocusTarget[];

/** One thing the host explains; `todo` is what to do next, kept on screen while you do it. */
export interface CoachStep {
  readonly trigger: CoachTrigger;
  /** Lit while the step is read (and, for the last step before a decision, while you decide). */
  readonly focus: readonly FocusTarget[];
  readonly title: string;
  readonly lines: readonly string[];
  readonly todo?: string;
  /** A picture under the lines: the die's final value against where a ship arrives or sinks. */
  readonly diagram?: { readonly kind: 'die'; readonly successMin: number; readonly dieMax: number };
  /**
   * While you carry out `todo`: what to click, in order. Only the first one not done yet is lit
   * (then 「提交」 once the choice is complete); without it the step's `focus` stays lit.
   */
  readonly guide?: readonly GuideStep[];
  /**
   * Read on the whole table, before your decision comes on it: the camera stays on the overview
   * (your island, its badge and plate in view) instead of diving to the ship pick first.
   */
  readonly overview?: boolean;
}

export interface TutorialScript {
  readonly id: TutorialId;
  readonly title: string;
  /** One line for the tutorial menu. */
  readonly summary: string;
  readonly seed: number;
  /** The rules the match runs with: the official numbers, only fewer rounds. */
  readonly rules: Rules;
  /** Seat 1 (`p1`) is always you; the others are bots. */
  readonly seats: readonly TutorialSeat[];
  readonly rounds: readonly RoundScript[];
  readonly coach: readonly CoachStep[];
  /** You pick your island from the draft yourself (otherwise seat 1's island is picked for you). */
  readonly youDraft?: boolean;
  /** Show the reveal of everyone's islands before round 1 (lessons that are not about islands skip it). */
  readonly showIslandReveal?: boolean;
  /**
   * V0.8, a lesson with the event deck on: the two public tide candidates in this order. Which one 暗潮將至 picks
   * still comes from the match rng, so the lesson's test pins it.
   */
  readonly tideCandidates?: readonly [TideKind, TideKind];
}

export const YOU: PlayerId = 'p1';
