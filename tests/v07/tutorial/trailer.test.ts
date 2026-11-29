import { describe, expect, it } from 'vitest';
import type { MatchEvent } from '../../../src/v07/game';
import { TRAILER, TRAILER_V08, TUTORIALS, playTutorial } from '../../../src/v07/tutorial';

// The trailer is filmed from this script (docs/promo/launch-kit.md §5): if a rule change moves any
// of these beats, the video no longer shows what the game does.

const log = playTutorial(TRAILER);
const shipOf = (round: number, owner: string) =>
  log.events.flatMap((e) => (e.type === 'ships-launched' && e.round === round ? e.ships : [])).find((s) => s.owner === owner)!.id;
const modifier = (round: number, owner: string) =>
  log.events.flatMap((e) => (e.type === 'voyage-modifiers' && e.round === round ? e.modifiers : [])).find((m) => m.shipId === shipOf(round, owner));
const outcome = (round: number, owner: string) =>
  log.events.find((e): e is Extract<MatchEvent, { type: 'ship-resolved' }> => e.type === 'ship-resolved' && e.shipId === shipOf(round, owner))?.outcome;
const market = (round: number) => log.events.find((e): e is Extract<MatchEvent, { type: 'market-settled' }> => e.type === 'market-settled' && e.round === round)!;

describe('the trailer script', () => {
  it('is not offered as a lesson', () => {
    expect(TUTORIALS).not.toContain(TRAILER);
  });

  it('crashes wood and spice in round 1', () => {
    const { priceBefore, priceAfter } = market(1);
    expect(priceAfter.wood).toBe(priceBefore.wood - 1);
    expect(priceAfter.spice).toBe(priceBefore.spice - 2);
  });

  it('lands your ship on a 3 through guard, pirate and storm in round 2', () => {
    expect(modifier(2, 'p1')).toMatchObject({ base: 4, guard: 1, pirate: -1, event: -1, final: 3 });
    expect(outcome(2, 'p1')).toBe('arrived');
    expect(log.events.some((e) => e.type === 'smuggling-settled' && e.round === 2 && e.result === 'caught')).toBe(true);
  });

  it('sinks 凡德商行 to the storm alone in round 2', () => {
    expect(modifier(2, 'p2')).toMatchObject({ base: 2, guard: 0, pirate: 0, event: -1, final: 1 });
    expect(outcome(2, 'p2')).toBe('sank');
  });
});

// The V0.8 trailer (docs/promo/trailer-v08-plan.md).
describe('the V0.8 trailer script', () => {
  const v08 = playTutorial(TRAILER_V08);
  const ev = v08.events;
  const ship = (round: number, owner: string) =>
    ev.flatMap((e) => (e.type === 'ships-launched' && e.round === round ? e.ships : [])).find((s) => s.owner === owner)!;
  const resolved = (round: number, owner: string) =>
    ev.find((e): e is Extract<MatchEvent, { type: 'ship-resolved' }> => e.type === 'ship-resolved' && e.shipId === ship(round, owner).id)!;
  const lostCrates = (round: number, owner: string): number => {
    const r = resolved(round, owner);
    return r.outcome === 'arrived' ? Object.values(r.lost ?? {}).reduce((a, b) => a + b, 0) : -1;
  };

  it('is not offered as a lesson and ends after round 3', () => {
    expect(TUTORIALS).not.toContain(TRAILER_V08);
    expect(v08.finalState.phase).toBe('game-over');
    expect(v08.finalState.round).toBe(3);
  });

  it('opens your gambler in round 1, which arrives whole on a 5, while 凡德商行 loses 2 crates on a 3', () => {
    expect(ev.find((e) => e.type === 'materials-used' && e.round === 1)).toMatchObject({ uses: [{ playerId: 'p1', material: { kind: 'open', ship: 'gambler' } }] });
    expect(ship(1, 'p1').type).toBe('gambler');
    expect(lostCrates(1, 'p1')).toBe(0);
    expect(lostCrates(1, 'p2')).toBe(2);
  });

  it('picks the storm tide at 暗潮將至 in round 2 and halves the warehouses', () => {
    expect(ev.find((e) => e.type === 'tide-candidates')).toMatchObject({ candidates: ['storm', 'pirate'] });
    expect(ev.find((e) => e.type === 'tide-revealed')).toMatchObject({ round: 2, tide: 'storm' });
    expect(ev.find((e) => e.type === 'dark-tide-loss')).toMatchObject({ round: 2 });
  });

  it('ends on 最後的大市集: your raised gambler wins 4 crates on a 6, 凡德商行 sinks on a 1', () => {
    expect(ev.find((e) => e.type === 'final-round')).toMatchObject({ round: 3, effect: 'final-market' });
    expect(ship(3, 'p1')).toMatchObject({ type: 'gambler', raised: true });
    expect(ev.find((e) => e.type === 'v08-effect' && e.round === 3 && e.effect === 'raise-won')).toMatchObject({ playerId: 'p1', crates: 4 });
    expect(resolved(3, 'p2').outcome).toBe('sank');
  });
});
