import { describe, expect, it } from 'vitest';
import { RULES_V08, priceAt, type MatchEvent, type MatchState, type V08EventsState, type VoyageEventId } from '../../../src/v07/game';
import { G, edit, find, plain, playRound, withDemand } from './helpers';

// game-design.md §12.1: 嚴查, the inspection tide's boss side of 黑市熱絡, lowers the allowance; covers keep their arms
// (2026-11-29). The switch v08.events.bossCoveredArmsLoss (on 2026-11-28 → 29) also takes crates off covered ships.

const V08 = RULES_V08;
const STRICT = { ...V08, v08: { ...V08.v08, events: { ...V08.v08.events, bossCoveredArmsLoss: 1 } } };

/** Round 1 in phase II under the inspection tide, arms demand 2, everyone holding 3 arms. */
const inInspectionTide = (rules = V08): MatchState => {
  const base = withDemand(plain(4, rules), G(2, 2, 2, 2));
  const stocked = base.players.reduce((s, p) => edit(s, p.id, { stock: G(3, 3, 1, 3) }), base);
  const patch: Partial<V08EventsState> = { phaseTwoFrom: 1, tide: 'inspection' };
  return { ...stocked, v08Events: { ...stocked.v08Events!, ...patch } };
};
const crates = (events: readonly MatchEvent[], effect: 'inspected' | 'inspection-covered', playerId: string): number =>
  find(events, 'v08-effect')
    .filter((e) => e.effect === effect && e.playerId === playerId)
    .reduce((n, e) => n + e.crates, 0);
/** p1 covers its own ship with its smuggler and carries `armsP1`; p2 carries `armsP2` uncovered. */
const sail = (voyageEvent: VoyageEventId, loadP1 = G(0, 0, 0, 3), armsP2 = 1, rules = STRICT) =>
  playRound(inInspectionTide(rules), { loads: { p1: loadP1, p2: G(0, 0, 0, armsP2) }, voyageEvent, roles: { p1: ['smuggler', 'p1'] } });

const sale = (events: readonly MatchEvent[], playerId: string): number =>
  find(events, 'cash-changed').filter((e) => e.reason === 'sale' && e.playerId === playerId).reduce((n, e) => n + e.amount, 0);

describe('V0.8 嚴查 in the current rules: covers keep their arms', () => {
  it('has the covered-ship loss off', () => {
    expect(V08.v08.events.bossCoveredArmsLoss).toBe(0);
  });

  it('seizes every uncovered crate and leaves the covered ship whole (the worked example in §12.1)', () => {
    const { state, events } = sail('black-market-rush', G(0, 0, 0, 3), 1, V08);
    expect(crates(events, 'inspected', 'p1')).toBe(0);
    expect(crates(events, 'inspected', 'p2')).toBe(1);
    expect(find(events, 'market-settled')[0]!.arrived.arms).toBe(4);
    expect(sale(events, 'p1')).toBe(3 * priceAt(V08, 'arms', state.prices.arms));
  });
});

describe('V0.8 嚴查 with v08.events.bossCoveredArmsLoss on: a covered ship loses one arms crate', () => {
  it('takes one crate off the covered ship and every uncovered crate', () => {
    const { state, events } = sail('black-market-rush');
    expect(crates(events, 'inspected', 'p1')).toBe(1);
    expect(crates(events, 'inspected', 'p2')).toBe(1);
    // p1 sells the other two at the new price; seized crates still count as arrivals (4 against demand 2).
    expect(find(events, 'market-settled')[0]!.arrived.arms).toBe(4);
    expect(sale(events, 'p1')).toBe(2 * priceAt(V08, 'arms', state.prices.arms));
  });

  it('reports what the cover still kept: what it would have lost, less the crate 嚴查 took', () => {
    const { events } = sail('black-market-rush');
    // Uncovered, all 4 crates would go (allowance 0 − 1 − 1 against demand 2): 3 from p1, so the cover kept 2.
    expect(crates(events, 'inspection-covered', 'p1')).toBe(2);
  });

  it('leaves the covered ship alone without 嚴查 (查緝潮 alone)', () => {
    const { events } = sail('calm-seas');
    expect(crates(events, 'inspected', 'p1')).toBe(0);
    expect(crates(events, 'inspected', 'p2')).toBe(1);
  });

  it('takes nothing from a covered ship with no arms aboard', () => {
    const { events } = sail('black-market-rush', G(1), 1);
    expect(crates(events, 'inspected', 'p1')).toBe(0);
  });
});
