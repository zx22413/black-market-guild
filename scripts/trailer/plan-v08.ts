import type { Bed, Card, CutTime, Format, Shot, Take } from './plan';

// The V0.8 trailer's edit (docs/promo/trailer-v08-plan.md), read by make.ts with --plan v08. Same shape as plan.ts
// (the V0.7.1 trailer, kept so it can be filmed again). The game take plays TRAILER_V08 (src/v07/tutorial/trailer.ts);
// its shots are timed from the moments the page marks (`anchor`), the nearest one before each: a slow-motion clip
// shifts the page's later moments. Film at 60 fps: the decisions' timing depends on the
// frame step, so a contact sheet at a low fps marks different times (a 60 fps run with --every 240 gives the marks fast).

export type { Bed, Card, CutTime, Format, Shot, Take } from './plan';

const PAGES = {
  open: 'dev=trailer&part=open',
  game: 'dev=trailer&part=game&script=v08',
  // 凡德商行's ship going down on a 1 in round 3, with no labels (no bolt in V0.8), from two of the montage's angles.
  'strike-low': 'dev=trailer&part=strike&angle=low&script=v08',
  'strike-close': 'dev=trailer&part=strike&angle=close&script=v08',
  end: 'dev=trailer&part=end',
} as const;
export type TakeId = keyof typeof PAGES;

/** As in plan.ts: the match on a narrower page scaled up (wide), every page phone-sized (tall). */
export function takeOf(id: TakeId, format: Format): Take {
  if (format === 'tall') return { page: `${PAGES[id]}&format=tall`, size: '432x768', scale: 2.5 };
  return id === 'game' ? { page: PAGES[id], size: '1088x612', scale: 1920 / 1088 } : { page: PAGES[id], size: '1280x720', scale: 1.5 };
}
export const TAKE_IDS = Object.keys(PAGES) as TakeId[];

/** Anchored shots count from their mark, so the phone layout needs no offset. */
export const shotIn = (shot: Shot, _format: Format): Shot => shot;

/** Page order per take (anchored clips are filmed in the order given); the cut's order is ORDER. */
export const SHOTS: readonly Shot[] = [
  // Storm, your ship setting out, the crane up over the table.
  { name: 'open', take: 'open', from: 0, to: 4600, slow: 1 },
  // Round 1: you pick 孤注號 and open its skill with 2 iron: the ship changes.
  { name: 'ship', take: 'game', anchor: 'shown-0', from: 300, to: 3800, slow: 0.8 },
  // You load wood and spice and seal it.
  { name: 'invest', take: 'game', anchor: 'ship-next', from: 200, to: 2900, slow: 0.8 },
  // 凡德商行's 信天翁號 rolls a 3: two crates go overboard, it arrives.
  { name: 'rival-drop', take: 'game', anchor: 'voyage-1-p1', from: 5800, to: 12300, slow: 0.6 },
  // The market card: everyone brought wood and spice, both prices fall.
  { name: 'market', take: 'game', anchor: 'voyage-1-p4', from: 6300, to: 11300, slow: 0.6 },
  // Round 2 opens on 暗潮將至: the storm tide is picked from the two candidates.
  { name: 'tide', take: 'game', anchor: 'shown-1', from: 500, to: 4300, slow: 0.9 },
  // Your guard on your own ship, sealed.
  { name: 'deploy', take: 'game', anchor: 'invest-seal-2', from: 2000, to: 5200, slow: 0.75 },
  // Every role lands on its ship.
  { name: 'reveal', take: 'game', anchor: 'deploy-seal', from: 3000, to: 12000, slow: 0.25 },
  // Round 3 opens: the tide sweeps half of every warehouse.
  { name: 'sweep', take: 'game', anchor: 'shown-2', from: 700, to: 4900, slow: 0.6 },
  // 最後的大市集.
  { name: 'final', take: 'game', anchor: 'shown-2', from: 5700, to: 8500, slow: 0.9 },
  // Your 孤注號 loaded full, then raised.
  { name: 'raise', take: 'game', anchor: 'ship-pick-3', from: 3100, to: 6300, slow: 0.8 },
  // Your raised 孤注號: two dice, the 6 kept; then 抵達 at ×4. The die tumbles once more between the two (cut out).
  { name: 'yours-dice', take: 'game', anchor: 'resolution-3', from: 4500, to: 6900, slow: 1 },
  { name: 'yours-arrive', take: 'game', anchor: 'resolution-3', from: 7900, to: 10100, slow: 1 },
  // 凡德商行: two dice, both 1; the montage cuts in; back to the table for its 「沉沒」.
  { name: 'rival-dice', take: 'game', anchor: 'resolution-3', from: 13000, to: 15500, slow: 1 },
  { name: 'montage-wait', take: 'strike-low', from: 4500, to: 5500, slow: 1 },
  { name: 'montage-sink', take: 'strike-close', from: 5700, to: 7200, slow: 1.2 },
  { name: 'rival-sink', take: 'game', anchor: 'resolution-3', from: 17500, to: 19500, slow: 1 },
  // Clear sky under the end card, held on it.
  { name: 'end', take: 'end', from: 0, to: 5000, slow: 1 },
];

/** The rival sinks before your raise comes in. */
export const ORDER: readonly string[] = [
  'open',
  'ship',
  'invest',
  'rival-drop',
  'market',
  'tide',
  'deploy',
  'reveal',
  'sweep',
  'final',
  'raise',
  'rival-dice',
  'montage-wait',
  'montage-sink',
  'rival-sink',
  'yours-dice',
  'yours-arrive',
  'end',
];

export const CARDS: readonly Card[] = [
  { card: 'genre', shot: 'open', at: 2.1 },
  { card: 'caption', text: '材料賣掉，或讓船[變強]', shot: 'ship', at: 0.1, place: 'top' },
  { card: 'caption', text: '島上產的貨，裝船運去[黑市]', shot: 'invest', at: 0.1, place: 'top' },
  { card: 'caption', text: '骰子決定掉[幾箱]貨', shot: 'rival-drop', at: 0.1 },
  { card: 'caption', text: '大家運同一種貨，價格就[崩]', shot: 'market', at: 0.1 },
  { card: 'caption', text: '每局中途，[暗潮]來襲', shot: 'tide', at: 0.3 },
  { card: 'caption', text: '所有人[秘密]派出角色', shot: 'deploy', at: 0.1, place: 'top' },
  { card: 'caption', text: '倉庫的貨，少[一半]', shot: 'sweep', at: 0.1 },
  { card: 'caption', text: '最後一回合，擲[兩顆骰]取高的', shot: 'final', at: 0.3 },
  { card: 'caption', text: '加注：骰到 6，賣 [4 倍]', shot: 'raise', at: 0.1, place: 'top' },
  { card: 'caption', text: '骰到 [1] 船就沉了', shot: 'rival-dice', at: 0.1 },
  { card: 'caption', text: '你能平安[到港]嗎？', shot: 'yours-dice', at: 0.1 },
  { card: 'end', shot: 'end', at: 0.3, lines: 'v08' },
];

/** The English trailer's cards (make.ts --lang en): the same cuts, English captions; the end card reads &lang=en itself. */
export const CARDS_EN: readonly Card[] = [
  { card: 'genre', shot: 'open', at: 2.1 },
  { card: 'caption', text: 'Sell materials, or make your ship [stronger]', shot: 'ship', at: 0.1, place: 'top' },
  { card: 'caption', text: 'Load goods, ship them to the [Black Market]', shot: 'invest', at: 0.1, place: 'top' },
  { card: 'caption', text: 'The dice decide [how many] crates you lose', shot: 'rival-drop', at: 0.1 },
  { card: 'caption', text: 'Everyone ships the same goods, prices [crash]', shot: 'market', at: 0.1 },
  { card: 'caption', text: 'Midway, the [Undertow] rises', shot: 'tide', at: 0.3 },
  { card: 'caption', text: 'Everyone sends a role in [secret]', shot: 'deploy', at: 0.1, place: 'top' },
  { card: 'caption', text: 'Warehouses lose [half] their goods', shot: 'sweep', at: 0.1 },
  { card: 'caption', text: 'Final round: roll [two dice], keep the higher', shot: 'final', at: 0.3 },
  { card: 'caption', text: 'Raise: roll a 6, sell for [4×]', shot: 'raise', at: 0.1, place: 'top' },
  { card: 'caption', text: 'Roll a [1] and the ship sinks', shot: 'rival-dice', at: 0.1 },
  { card: 'caption', text: 'Will you make [port]?', shot: 'yours-dice', at: 0.1 },
  { card: 'end', shot: 'end', at: 0.3, lines: 'v08' },
];

/** Cards that run on into later shots. */
export const CARRY_ON: Readonly<Record<string, string>> = { deploy: 'reveal', 'rival-dice': 'rival-sink', 'yours-dice': 'yours-arrive' };

export const SKIP_SOUNDS: ReadonlySet<string> = new Set(['bubble', 'produce', 'ui-turn']);

export const BEDS: readonly Bed[] = [
  // The storm alone under the opening; it comes back with the storm tide and blows to the end.
  { file: 'event-storm.ogg', from: ['open', 0], to: ['ship', 0.3], gain: 0.75, fadeIn: 0.2, fadeOut: 0.5 },
  { file: 'event-storm.ogg', from: ['tide', 0.5], to: ['end', 0.5], gain: 0.6, fadeIn: 1, fadeOut: 1 },
  // The menu's tune from round 1 to the end card, held low while the tide turns up.
  { file: 'music-cover.ogg', from: ['ship', -0.2], to: ['end', 1.2], gain: 0.75, fadeIn: 0.5, fadeOut: 1.4, duck: { from: ['tide', 0], to: ['final', 0], level: 0.4 } },
];

export const HITS: readonly { readonly file: string; readonly at: CutTime; readonly gain: number; readonly fadeIn?: number }[] = [
  { file: 'sfx-event-storm.ogg', at: ['open', 0], gain: 1 },
  { file: 'sfx-sink.ogg', at: ['montage-sink', 0], gain: 0.9 },
  { file: 'sfx-match-end-horn.ogg', at: ['end', 0.1], gain: 0.85, fadeIn: 0.8 },
];
