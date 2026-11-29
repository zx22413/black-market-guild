import { Suspense, lazy, useState } from 'react';
import { i18n, t } from '../../i18n';
import { SoundToggle } from '../audio/SoundToggle';
import { LanguageToggle } from '../i18n/LanguageToggle';
import { CinnabarChop, GameTitle } from '../skin/titleMark';
import { isLessonDone } from '../tutorial/progress';
import { markTutorialAsked, shouldAskTutorial } from '../tutorial/welcome';
import { track } from '../analytics/track';
import { WelcomePrompt } from './WelcomePrompt';
import { PrivacyNote } from '../analytics/PrivacyNote';
import { LATEST_VERSION } from '../devlog/entries';
import { hasUnseenDevLog } from '../devlog/seen';

// The title panel over the live table: one big "back to the room" when this browser was in an
// online room, then single player, online, and the tutorial (marked as the place to start until
// its first lesson is done). The rule book is a small button in the corner.

const RulesPanel = lazy(() => import('../table3d/RulesPanel').then((m) => ({ default: m.RulesPanel })));
const DevLogPanel = lazy(() => import('../devlog/DevLogPanel').then((m) => ({ default: m.DevLogPanel })));

interface MainMenuProps {
  /** The online room this browser last sat in, if any. */
  readonly lastRoom: string | null;
  readonly onRejoin: (code: string) => void;
  readonly onLocal: () => void;
  readonly onOnline: () => void;
  readonly onTutorial: () => void;
}

export function MainMenu({ lastRoom, onRejoin, onLocal, onOnline, onTutorial }: MainMenuProps) {
  const [rules, setRules] = useState(false);
  const [devlog, setDevlog] = useState(false);
  const [unseen, setUnseen] = useState(() => hasUnseenDevLog(LATEST_VERSION));
  const newcomer = !isLessonDone('basics');
  const [welcome, setWelcome] = useState(() => shouldAskTutorial(!newcomer));
  const answer = (pick: string, then?: () => void) => {
    markTutorialAsked();
    track('menu_pick', { pick });
    setWelcome(false);
    then?.();
  };
  return (
    <main className="menu-panel menu-title">
      <header className="menu-logo">
        <span className="menu-title-mark">
          <h1>
            <GameTitle lang={i18n.locale() === 'en' ? 'en' : 'zh'} />
          </h1>
          <CinnabarChop className="menu-title-chop" />
        </span>
        {/* What the game is, for someone who just arrived (the same words as the link preview's cover). */}
        <p className="menu-pitch">{t('menu.pitch')}</p>
        <p>{t('menu.subtitle')}</p>
      </header>
      <nav className="menu-actions" aria-label={t('menu.aria')}>
        {lastRoom && (
          <button type="button" className="menu-action primary rejoin" onClick={() => onRejoin(lastRoom)}>
            {t('menu.rejoin')} <span className="menu-code">{lastRoom}</span>
          </button>
        )}
        <button type="button" className={`menu-action ${lastRoom ? '' : 'primary'}`} onClick={onLocal}>
          {t('menu.local')}
          <small>{t('menu.local.note')}</small>
        </button>
        <button type="button" className="menu-action" onClick={onOnline}>
          {t('menu.online')}
          <small>{t('menu.online.note')}</small>
        </button>
        <button type="button" className="menu-action" onClick={onTutorial}>
          {t('menu.tutorial')}
          {newcomer && <span className="menu-tag">{t('menu.tutorial.tag')}</span>}
        </button>
      </nav>
      <footer className="menu-corner">
        <SoundToggle className="menu-icon" />
        <LanguageToggle className="menu-icon" />
        <button type="button" className="menu-icon" onClick={() => setRules(true)}>
          {t('menu.rules')}
        </button>
        <button
          type="button"
          className="menu-icon"
          onClick={() => {
            setUnseen(false);
            setDevlog(true);
          }}
        >
          {t('menu.devlog')}
          {unseen && <span className="devlog-dot" role="img" aria-label={t('menu.devlog.new')} />}
        </button>
      </footer>
      <PrivacyNote />
      {welcome && <WelcomePrompt onTutorial={() => answer('welcome-tutorial', onTutorial)} onSkip={() => answer('welcome-skip')} />}
      {devlog && (
        <Suspense fallback={null}>
          <DevLogPanel onClose={() => setDevlog(false)} />
        </Suspense>
      )}
      {rules && (
        <Suspense fallback={null}>
          <RulesPanel onClose={() => setRules(false)} where="menu" />
        </Suspense>
      )}
    </main>
  );
}
