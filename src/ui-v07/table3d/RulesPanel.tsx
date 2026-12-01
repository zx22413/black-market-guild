import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { joinList, labels, t } from '../../i18n';
import { GOODS, RULES_CURRENT, SHIP_TYPE_IDS, TIDE_CARD, TIDE_KINDS, V08_BUILDING_IDS, eventsOn, type Goods, type IslandId, type RoleId, type Rules, type VoyageEventId } from '../../v07/game';
import { GOOD_LABELS, ISLAND_LABELS, ROLE_LABELS, SHIP_TYPE_LABELS, VOYAGE_EVENT_LABELS, VOYAGE_EVENT_TEXT, islandText, wealthRuleText } from '../labels';
import { soundEngine } from '../audio/soundEngine';
import { useSoundOnce } from '../audio/useUiSounds';
import { BrassCorner } from '../skin/ornaments';
import { goodDetail, marketRule } from '../table/goodText';
import { howToEntries } from '../table/howToText';
import { roleDetail } from '../table/roleText';
import { shipDetail, shipRuleIntro } from '../table/shipText';
import { FACILITY_LABELS, SKILL_LABELS, facilityShield, facilityText, skillText } from '../table/v08Text';
import { bossText, bossTitle } from './roundCard';
import { TIDE_LABELS, tideShield, tideText } from './tideModel';
import { GoodIcon } from './GoodIcon';
import { CloseIcon, IconDisc } from './icons';
import { IslandGlance } from './IslandGlance';
import { roleIconUrl } from './RoleBadges';
import { RulesPageTurn, type PageTurn } from './RulesPageTurn';
import { pageOffset, useRulesPages } from './useRulesPages';
import { onlineRules } from '../online/clockText';
import { track } from '../analytics/track';
import './rulesBook.css';

// The rules, for looking things up, as a ship's handbook: one chapter per kind of thing, and the
// book's thumb-index tabs are the chapter tabs (rulesBook.css). Every sentence comes from the texts
// the table already uses (labels.ts, roleText.ts, goodText.ts), so the book can never say something else.

/** A place in the book: a chapter and a page of it (the turning leaf shows two of these). */
interface RulesView {
  readonly tab: RulesTab;
  readonly page: number;
}

export type RulesTab = 'howto' | 'roles' | 'islands' | 'ships' | 'buildings' | 'goods' | 'events' | 'score' | 'online';

const RULES_TAB_IDS: readonly RulesTab[] = ['howto', 'roles', 'islands', 'ships', 'buildings', 'goods', 'events', 'score', 'online'];
const RULES_TAB_LABELS = labels<RulesTab>('resolve.rulesTab', RULES_TAB_IDS);

export const RULES_TABS: readonly { readonly id: RulesTab; readonly label: string }[] = RULES_TAB_IDS.map((id) => ({
  id,
  get label() {
    return RULES_TAB_LABELS[id];
  },
}));

const keysOf = <K extends string>(record: Readonly<Record<K, unknown>>): K[] => Object.keys(record) as K[];

/** A material cost in words: 「2 木材、1 鐵礦」. */
const costText = (cost: Goods): string =>
  joinList(GOODS.filter((g) => cost[g] > 0).map((g) => t('resolve.rules.cost', { n: cost[g], good: GOOD_LABELS[g] })));

/** §8.2, §10: the one material action a round, with the rules' numbers. */
function materialRule(rules: Rules): string {
  const v = rules.v08;
  return t('resolve.rules.material', { open: costText(v.costs.open), maxSkills: v.maxSkills, build: costText(v.costs.build.repairyard), maxBuildings: v.maxBuildings });
}

/** §12.1: the event deck, the two advance cards and the season, with the rules' numbers. */
function deckRules(rules: Rules): readonly { readonly title: string; readonly text: string }[] {
  const e = rules.v08.events;
  return [
    {
      title: t('resolve.rules.deck'),
      text: t('resolve.rules.deck.text', { a: e.firstAdvanceFrom, b: e.firstAdvanceTo, c: e.secondAdvanceFrom, d: e.secondAdvanceTo }),
    },
    {
      title: t('resolve.advance.rising'),
      text: t('resolve.rules.rising.text', { percent: e.warehouseLossPercent }),
    },
    {
      title: t('resolve.advance.final'),
      text: t('resolve.rules.final.text', { n: e.openMarketDemand, dice: e.lastGambleDice, freighter: SHIP_TYPE_LABELS.freighter }),
    },
  ];
}

/** The entries of one chapter, as `<li>`s. */
export function RulesEntries({ tab }: { readonly tab: RulesTab }) {
  switch (tab) {
    case 'howto':
      return (
        <>
          {howToEntries(RULES_CURRENT).map((item) => (
            <li key={item.id}>
              <b>{item.title}</b>
              <p>{item.text}</p>
            </li>
          ))}
        </>
      );
    case 'roles':
      return (
        <>
          {keysOf<RoleId>(ROLE_LABELS).map((role) => (
            <li key={role}>
              <b>
                <IconDisc src={roleIconUrl(role)} badge />
                {ROLE_LABELS[role]}
              </b>
              <p className="role-detail">{roleDetail(role, RULES_CURRENT)}</p>
            </li>
          ))}
        </>
      );
    case 'islands':
      return (
        <>
          {keysOf<IslandId>(ISLAND_LABELS).map((island) => (
            <li key={island}>
              <b>{ISLAND_LABELS[island]}</b>
              <IslandGlance island={island} />
              <p>
                {t('resolve.rank.islandText', { pro: islandText(RULES_CURRENT, island).pro, con: islandText(RULES_CURRENT, island).con })}
              </p>
            </li>
          ))}
        </>
      );
    case 'ships':
      return (
        <>
          <li>
            <b>{t('resolve.rules.pick')}</b>
            <p>{shipRuleIntro(RULES_CURRENT)}</p>
          </li>
          {SHIP_TYPE_IDS.map((ship) => (
            <li key={ship}>
              <b>{SHIP_TYPE_LABELS[ship]}</b>
              <p>{shipDetail(ship, RULES_CURRENT)}</p>
              {RULES_CURRENT.v08.skills === 1 && (
                <p>
                  {t('resolve.rules.skill', { skill: SKILL_LABELS[ship], text: skillText(RULES_CURRENT, ship) })}
                </p>
              )}
            </li>
          ))}
        </>
      );
    case 'buildings':
      return (
        <>
          <li>
            <b>{t('resolve.rules.material.title')}</b>
            <p>{materialRule(RULES_CURRENT)}</p>
          </li>
          {V08_BUILDING_IDS.map((building) => {
            const shield = facilityShield(RULES_CURRENT, building);
            return (
              <li key={building}>
                <b>{FACILITY_LABELS[building]}</b>
                <p>
                  {t('resolve.rules.building', { text: facilityText(RULES_CURRENT, building), shield: shield ? t('resolve.rules.season', { shield }) : '' })}
                </p>
              </li>
            );
          })}
        </>
      );
    case 'goods':
      return (
        <>
          <li>
            <b>{t('resolve.rules.prices')}</b>
            <p>{marketRule(RULES_CURRENT)}</p>
          </li>
          {GOODS.map((good) => (
            <li key={good}>
              <b>
                <GoodIcon good={good} size="lg" tip={false} />
                {GOOD_LABELS[good]}
              </b>
              <p>{goodDetail(good, RULES_CURRENT)}</p>
            </li>
          ))}
        </>
      );
    case 'events':
      return (
        <>
          {eventsOn(RULES_CURRENT) &&
            deckRules(RULES_CURRENT).map((rule) => (
              <li key={rule.title}>
                <b>{rule.title}</b>
                <p>{rule.text}</p>
              </li>
            ))}
          {keysOf<VoyageEventId>(VOYAGE_EVENT_LABELS).map((event) => (
            <li key={event}>
              <b>{VOYAGE_EVENT_LABELS[event]}</b>
              <p>{VOYAGE_EVENT_TEXT[event]}</p>
            </li>
          ))}
          {eventsOn(RULES_CURRENT) &&
            TIDE_KINDS.map((tide) => {
              const card = TIDE_CARD[tide];
              return (
                <li key={tide}>
                  <b>{TIDE_LABELS[tide]}</b>
                  <p>
                    {t('resolve.rules.tide', {
                      text: tideText(RULES_CURRENT, tide),
                      shield: tideShield(RULES_CURRENT, tide),
                      tide: TIDE_LABELS[tide],
                      event: VOYAGE_EVENT_LABELS[card],
                      dark: bossTitle(card) === VOYAGE_EVENT_LABELS[card] ? t('resolve.flip.darkSide') : t('resolve.flip.named', { name: bossTitle(card) }),
                      boss: bossText(RULES_CURRENT, card),
                    })}
                  </p>
                </li>
              );
            })}
        </>
      );
    case 'score':
      return (
        <li>
          <b>{t('resolve.rules.score')}</b>
          <p>{wealthRuleText()}</p>
        </li>
      );
    case 'online':
      return (
        <>
          {onlineRules().map((rule) => (
            <li key={rule.title}>
              <b>{rule.title}</b>
              <p>{rule.text}</p>
            </li>
          ))}
        </>
      );
  }
}

interface RulesPanelProps {
  readonly onClose: () => void;
  /** Where the book was opened, for the statistics: the main menu or a match table. */
  readonly where?: 'menu' | 'table';
}

export function RulesPanel({ onClose: close, where = 'table' }: RulesPanelProps) {
  const [tab, setTab] = useState<RulesTab>('howto');
  // Which chapters people look up: a hint at what confuses them. The book opens on the how-to page by
  // itself, so that first view is logged as 'open' and only a chapter picked after it counts as a read.
  const opened = useRef(false);
  useEffect(() => {
    track('rules_open', { chapter: opened.current ? tab : 'open', where });
    opened.current = true;
  }, [tab, where]);
  // The book opens, turns to a chapter and shuts with the sounds of a real one.
  const onClose = useCallback(() => {
    soundEngine.playSfx('book-close');
    close();
  }, [close]);
  // A chapter change turns a real page (RulesPageTurn), unless motion is turned down.
  const spread = useRef<HTMLDivElement>(null);
  // A chapter longer than one spread runs over to more pages: wheel, arrow keys, swipe or the buttons.
  const viewport = useRef<HTMLDivElement>(null);
  const [turn, setTurn] = useState<(PageTurn<RulesView> & { readonly key: number }) | null>(null);
  // Turns a leaf from one view of the book to another (a chapter, or a page of the same chapter);
  // false while one is still under way, so a flip is refused until it has landed.
  const startTurn = (from: RulesView, to: RulesView): boolean => {
    if (turn) return false;
    soundEngine.playSfx('book-flip');
    const el = spread.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    const order = (v: RulesView) => RULES_TABS.findIndex((r) => r.id === v.tab) * 1000 + v.page;
    setTurn({
      key: performance.now(),
      from,
      to,
      forward: order(to) > order(from),
      single: matchMedia('(max-width: 640px)').matches,
      box: { top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, height: el.offsetHeight },
    });
    return true;
  };
  const pages = useRulesPages(viewport, tab, (from, to) => startTurn({ tab, page: from }, { tab, page: to }));
  const turnTo = (next: RulesTab) => {
    if (next === tab || !startTurn({ tab, page: pages.index }, { tab: next, page: 0 })) return;
    setTab(next);
  };
  useSoundOnce('book-open');
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const labelOf = (id: RulesTab) => RULES_TABS.find((r) => r.id === id)?.label ?? '';
  const label = labelOf(tab);
  // The pager's row is there on every copy of the page (the turning leaf's too) so the text breaks
  // at the same place; only the live page has its buttons.
  const page = (view: RulesView, live = false): ReactNode => (
    <>
      <header className="rules-run">
        <span>{t('resolve.menu.rules')}</span>
        <span>{labelOf(view.tab)}</span>
      </header>
      <div ref={live ? viewport : (el) => { el?.scrollTo({ left: pageOffset(el, view.page), behavior: 'instant' }); }} className="rules-viewport">
        <ul className="rules-list rules-pages">
          <RulesEntries tab={view.tab} />
        </ul>
      </div>
      <footer className="rules-pager">
        {live && pages.count > 1 && (
          <>
            <button type="button" className="rules-flip" aria-label={t('resolve.rules.prev')} title={t('resolve.rules.prev')} disabled={pages.index === 0} onClick={() => { soundEngine.playSfx('book-flip'); pages.flip(-1); }}>
              ‹
            </button>
            <span aria-live="polite">{t('resolve.rules.pageOf', { n: pages.index + 1, total: pages.count })}</span>
            <button type="button" className="rules-flip" aria-label={t('resolve.rules.next')} title={t('resolve.rules.next')} disabled={pages.index === pages.count - 1} onClick={() => { soundEngine.playSfx('book-flip'); pages.flip(1); }}>
              ›
            </button>
          </>
        )}
      </footer>
    </>
  );
  return (
    <div className="beat-backdrop rules-backdrop" role="dialog" aria-modal="true" aria-label={t('resolve.menu.rules')} onClick={onClose}>
      <div className="rules-book" onClick={(e) => e.stopPropagation()}>
        <nav className="rules-index" role="tablist" aria-label={t('resolve.rules.chapters')}>
          {RULES_TABS.map((r) => (
            <button key={r.id} type="button" role="tab" aria-selected={tab === r.id} className={`rules-tab ${tab === r.id ? 'on' : ''}`} onClick={() => turnTo(r.id)}>
              {r.label}
            </button>
          ))}
        </nav>
        <div className="rules-cover">
          <div ref={spread} className="rules-spread" role="tabpanel" aria-label={label}>
            {page({ tab, page: pages.index }, true)}
          </div>
          {turn && <RulesPageTurn key={turn.key} turn={turn} page={(view) => page(view)} onDone={() => setTurn(null)} />}
          <button type="button" className="rules-close" aria-label={t('resolve.rules.close')} title={t('resolve.rules.close')} onClick={onClose}>
            <CloseIcon />
          </button>
          <BrassCorner at="tl" />
          <BrassCorner at="bl" />
        </div>
      </div>
    </div>
  );
}
