import { useEffect, useMemo, useState } from 'react';
import type { PlayerId } from '../../../v07/game';
import { TRAILER, TRAILER_V08 } from '../../../v07/tutorial';
import { startTutorialSession } from '../../session/tutorialSession';
import { Table3DScreen } from '../../table3d/Table3DScreen';
import { CURSOR_TRAVEL, autoClick, type ClickStep, type CursorMove } from './autoClick';
import { mark, markReady } from './director';

// The trailer's match (/v07.html?dev=trailer&part=game): the real table playing the TRAILER
// script (src/v07/tutorial/trailer.ts), your two decisions clicked by a visible cursor. The
// capture films it and notes the moments the edit cuts to.

const STEPS: readonly ClickStep[] = [
  // Round 1: pick 信天翁號, go on to the cargo, load wood and spice, seal it.
  { selector: '[data-ship-card="standard"]', wait: 900, mark: 'ship-pick' },
  { selector: '[data-focus="ship-next"]', wait: 500, mark: 'ship-next' },
  { selector: '[data-cargo-card="wood"]', wait: 600, mark: 'invest-wood' },
  { selector: '[data-cargo-card="spice"]', wait: 250, mark: 'invest-spice' },
  { selector: '[data-focus="submit"]', wait: 350, mark: 'invest-seal', last: true },
  // Round 2: your guard on your own ship, sealed.
  { selector: '[data-role-card="guard"]', wait: 900, mark: 'deploy-guard' },
  { selector: '[data-target="p1"]', wait: 250, mark: 'deploy-target' },
  { selector: '[data-focus="submit"]', wait: 350, mark: 'deploy-seal', last: true },
];

/** 「仍要提交」 on the reminder that materials are left unused, when it comes up. */
const SUBMIT_ANYWAY: ClickStep = { selector: '.reminder .beat-foot button:not(.primary)', wait: 300, optional: 900 };
/** A held round card (暗潮將至, 最後的大市集), closed once it can be after a read. */
const closeCard = (mark: string): ClickStep => ({ selector: '.event-card-veil.round-veil-held.ready', wait: 2200, mark });
const cargo = (good: string, mark?: string): ClickStep => ({ selector: `[data-cargo-card="${good}"]`, wait: 250, ...(mark ? { mark } : {}) });

// &script=v08: the V0.8 trailer (TRAILER_V08, docs/promo/trailer-v08-plan.md).
const STEPS_V08: readonly ClickStep[] = [
  // Round 1: pick 孤注號, open its skill (the ship changes), go on, load wood and spice, seal.
  { selector: '[data-ship-card="gambler"]', wait: 900, mark: 'ship-pick' },
  { selector: '[data-focus="skill-gambler"] .ship-skill-open', wait: 500, mark: 'skill-open' },
  { selector: '[data-focus="ship-next"]', wait: 900, mark: 'ship-next' },
  cargo('wood', 'invest-wood'),
  cargo('spice'),
  { selector: '[data-focus="submit"]', wait: 350, mark: 'invest-seal', last: true },
  SUBMIT_ANYWAY,
  closeCard('tide-card'),
  // Round 2: 信天翁號 with wood and spice, then your guard on your own ship.
  { selector: '[data-ship-card="standard"]', wait: 900, mark: 'ship-pick-2' },
  { selector: '[data-focus="ship-next"]', wait: 400 },
  cargo('wood'),
  cargo('spice'),
  { selector: '[data-focus="submit"]', wait: 350, mark: 'invest-seal-2', last: true },
  SUBMIT_ANYWAY,
  { selector: '[data-role-card="guard"]', wait: 900, mark: 'deploy-guard' },
  { selector: '[data-target="p1"]', wait: 250, mark: 'deploy-target' },
  { selector: '[data-focus="submit"]', wait: 350, mark: 'deploy-seal', last: true },
  closeCard('final-card'),
  // Round 3, the last market: 孤注號 loaded full, then raised.
  { selector: '[data-ship-card="gambler"]', wait: 900, mark: 'ship-pick-3' },
  { selector: '[data-focus="ship-next"]', wait: 400 },
  cargo('wood'),
  cargo('spice'),
  cargo('arms'),
  cargo('arms'),
  // The raise needs crates aboard first.
  { selector: '[data-focus="raise"]', wait: 400, mark: 'raise' },
  { selector: '[data-focus="submit"]', wait: 350, mark: 'invest-seal-3', last: true },
  SUBMIT_ANYWAY,
];

/** The presses of the resolution (「開始航程」, the bill) go on by themselves after this long. */
const AUTO_ADVANCE_SECONDS = 2;

function Cursor({ move }: { readonly move: CursorMove | null }) {
  if (!move) return null;
  return (
    <svg
      className={`trailer-cursor ${move.pressed ? 'pressed' : ''} ${move.hidden ? 'hidden' : ''}`}
      style={{ transform: `translate(${move.x}px, ${move.y}px)`, transitionDuration: `${CURSOR_TRAVEL}ms` }}
      width="34"
      height="40"
      viewBox="0 0 17 20"
      aria-hidden="true"
    >
      <path d="M1 1 L1 16 L5 12 L8 19 L11 18 L8 11 L14 11 Z" fill="#fff" stroke="#1b1b1b" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function TrailerGame() {
  const v08 = new URLSearchParams(location.search).get('script') === 'v08';
  const script = v08 ? TRAILER_V08 : TRAILER;
  const session = useMemo(() => startTutorialSession(script), [script]);
  const [ready, setReady] = useState(false);
  const [cursor, setCursor] = useState<CursorMove | null>(null);
  useEffect(() => {
    if (!ready) return undefined;
    markReady();
    return autoClick(v08 ? STEPS_V08 : STEPS, setCursor);
  }, [ready, v08]);
  return (
    <>
      <Table3DScreen
        session={session}
        onExit={() => undefined}
        // The result card closes the match (the store screenshots use it; the trailer cuts away before).
        showResult
        rounds={script.rules.rounds}
        skipIslandReveal
        skipIslandMoments
        autoAdvanceSeconds={AUTO_ADVANCE_SECONDS}
        onReady={() => setReady(true)}
        onMarket={(round) => mark(`market-${round}`)}
        onStarted={(round) => mark(`resolution-${round}`)}
        onVoyage={(round: number, owner: PlayerId) => mark(`voyage-${round}-${owner}`)}
        onShown={(round, ended) => mark(ended ? 'ended' : `shown-${round}`)}
      />
      <Cursor move={cursor} />
    </>
  );
}
