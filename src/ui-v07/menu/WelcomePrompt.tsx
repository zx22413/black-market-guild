import { useEffect } from 'react';
import { t } from '../../i18n';
import { track } from '../analytics/track';

// The one-time question over the main menu for a first-time visitor: take the tutorial, or already
// know the game (tutorial/welcome.ts remembers the answer).

interface WelcomePromptProps {
  readonly onTutorial: () => void;
  readonly onSkip: () => void;
}

export function WelcomePrompt({ onTutorial, onSkip }: WelcomePromptProps) {
  // Counted apart from the answers so the stats can tell who left without choosing.
  useEffect(() => track('menu_pick', { pick: 'welcome-shown' }), []);
  return (
    <div className="menu-welcome" role="dialog" aria-modal="true" aria-labelledby="menu-welcome-title">
      <div className="menu-panel menu-welcome-card">
        <h2 id="menu-welcome-title">{t('menu.welcome.title')}</h2>
        <p>{t('menu.welcome.text')}</p>
        <div className="menu-actions">
          <button type="button" className="menu-action primary" onClick={onTutorial}>
            {t('menu.welcome.tutorial')}
          </button>
          <button type="button" className="menu-action" onClick={onSkip}>
            {t('menu.welcome.skip')}
          </button>
        </div>
      </div>
    </div>
  );
}
