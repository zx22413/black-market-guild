import { useState } from 'react';
import { flushNow, track } from './track';
import type { MatchMode } from './matchStats';
import { i18n, t, type Locale } from '../../i18n';

// The result screen's one-tap question (docs/online/public-launch-plan.md §4.4): 👍／👎, an
// optional line, and the outside survey once its link exists. Asked until answered once.

/** The outside survey, one Google form per language (docs/promo/survey.md); when a language's is empty its link stays hidden. */
export const SURVEY_URLS: Readonly<Record<Locale, string>> = {
  'zh-Hant': 'https://forms.gle/ZYxcUvH2yiC6Yysr8',
  en: 'https://forms.gle/mNu5G4joedUHpMVk6',
};

/** The survey link for `locale`. */
export const surveyUrl = (locale: Locale): string => SURVEY_URLS[locale];

const ANSWERED_KEY = 'bmg7.feedback.answered';
const TEXT_MAX = 200;

function answeredBefore(): boolean {
  try {
    return localStorage.getItem(ANSWERED_KEY) === '1';
  } catch {
    return false;
  }
}

function rememberAnswered(): void {
  try {
    localStorage.setItem(ANSWERED_KEY, '1');
  } catch {
    // Blocked storage: the question comes back next match.
  }
}

export function FeedbackBox({ mode }: { readonly mode: MatchMode }) {
  const [hidden] = useState(answeredBefore);
  const [like, setLike] = useState<boolean | null>(null);
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);
  if (hidden) return null;

  const send = (withText: boolean) => {
    if (like === null) return;
    track('feedback', { like, text: withText ? text.trim().slice(0, TEXT_MAX) : '', mode });
    flushNow();
    rememberAnswered();
    setSent(true);
  };

  if (sent) {
    return (
      <div className="feedback-box">
        <p>{t('menu.feedback.thanks')}</p>
        {surveyUrl(i18n.locale()) && (
          <a href={surveyUrl(i18n.locale())} target="_blank" rel="noreferrer">
            {t('menu.feedback.survey')}
          </a>
        )}
      </div>
    );
  }
  return (
    <div className="feedback-box">
      <p>{t('menu.feedback.ask')}</p>
      <div className="feedback-choices" role="radiogroup" aria-label={t('menu.feedback.askAria')}>
        <button type="button" role="radio" aria-checked={like === true} className={like === true ? 'on' : ''} onClick={() => setLike(true)}>
          {t('menu.feedback.like')}
        </button>
        <button type="button" role="radio" aria-checked={like === false} className={like === false ? 'on' : ''} onClick={() => setLike(false)}>
          {t('menu.feedback.dislike')}
        </button>
      </div>
      {like !== null && (
        <>
          <textarea
            value={text}
            maxLength={TEXT_MAX}
            rows={2}
            placeholder={like ? t('menu.feedback.likePlaceholder') : t('menu.feedback.dislikePlaceholder')}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="feedback-send">
            <button type="button" onClick={() => send(false)}>
              {t('menu.feedback.skip')}
            </button>
            <button type="button" className="primary" onClick={() => send(true)}>
              {t('menu.feedback.send')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
