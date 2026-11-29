import { useState } from 'react';
import { t } from '../../i18n';
import { analyticsOff, browserOptedOut, setAnalyticsOff } from './track';

// The main menu's quiet footnote about the anonymous statistics (docs/online/public-launch-plan.md
// §4.3): one small line; pressed, it says what is kept and offers 「不要記錄」.

export function PrivacyNote() {
  const [open, setOpen] = useState(false);
  const [off, setOff] = useState(analyticsOff);
  const askedByBrowser = browserOptedOut();
  return (
    <div className="menu-privacy">
      <button type="button" className="menu-privacy-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {t('menu.privacy.link')}
      </button>
      {open && (
        <div className="menu-privacy-card" role="dialog" aria-label={t('menu.privacy.link')}>
          <p>
            {t('menu.privacy.text')}
          </p>
          {askedByBrowser ? (
            <p>{t('menu.privacy.browserOff')}</p>
          ) : (
            <label className="menu-privacy-toggle">
              <input
                type="checkbox"
                checked={off}
                onChange={(e) => {
                  setAnalyticsOff(e.target.checked);
                  setOff(e.target.checked);
                }}
              />
              {t('menu.privacy.optOut')}
            </label>
          )}
          <button type="button" className="menu-small" onClick={() => setOpen(false)}>
            {t('menu.privacy.close')}
          </button>
        </div>
      )}
    </div>
  );
}
