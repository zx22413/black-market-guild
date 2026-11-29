import { useState } from 'react';
import { t, type MessageKey } from '../../i18n';
import { TUTORIALS, type TutorialId } from '../../v07/tutorial';
import { lessonSummary, lessonTitle } from './lessonText';
import { isLessonDone } from './progress';
import './tutorial.css';

// The list of lessons: the guided match, one lesson per role, then the island draft. Any lesson
// can be started or replayed at any time; a check mark shows the ones finished in this browser.

type GroupId = 'basics' | 'growth' | 'roles' | 'opening';

export const TUTORIAL_GROUPS: readonly { readonly id: GroupId; readonly ids: readonly TutorialId[] }[] = [
  { id: 'basics', ids: ['basics'] },
  { id: 'growth', ids: ['growth', 'tide'] },
  { id: 'roles', ids: ['guard', 'pirate', 'customs', 'smuggler', 'cover', 'diplomat'] },
  { id: 'opening', ids: ['islands'] },
];

/** The groups are split over pages so the list never needs a scroll bar: the basics and the draft, then the roles side by side. */
const PAGES: readonly (readonly GroupId[])[] = [['basics', 'growth', 'opening'], ['roles']];

interface TutorialMenuProps {
  readonly onStart: (id: TutorialId) => void;
  readonly onBack: () => void;
}

export function TutorialMenu({ onStart, onBack }: TutorialMenuProps) {
  const [page, setPage] = useState(0);
  const lesson = (item: (typeof TUTORIALS)[number]) => (
    <li key={item.id}>
      <button type="button" className="tut-lesson" onClick={() => onStart(item.id)}>
        <span className={isLessonDone(item.id) ? 'tut-done on' : 'tut-done'} aria-label={isLessonDone(item.id) ? t('tutui.menu.done') : t('tutui.menu.notDone')} />
        <span className="tut-lesson-text">
          <strong>{lessonTitle(item.id)}</strong>
          <small>{lessonSummary(item.id)}</small>
        </span>
      </button>
    </li>
  );

  return (
    <main className="menu-panel menu-page tut-menu">
      <h2>{t('tutui.menu.title')}</h2>
      <p className="menu-note">{t('tutui.menu.note')}</p>
      {TUTORIAL_GROUPS.filter((g) => PAGES[page]!.includes(g.id)).map((g) => (
        <section key={g.id}>
          <h3>{t(`tutui.menu.group.${g.id}` as MessageKey)}</h3>
          <ol className={g.ids.length > 2 ? 'tut-lessons tut-grid' : 'tut-lessons'}>{TUTORIALS.filter((item) => g.ids.includes(item.id)).map(lesson)}</ol>
        </section>
      ))}
      <div className="menu-foot">
        <button type="button" className="menu-small" onClick={onBack}>
          {t('tutui.menu.back')}
        </button>
        <span className="tut-pager">
          <button type="button" className="menu-small" disabled={page === 0} aria-label={t('tutui.menu.prev')} onClick={() => setPage(page - 1)}>
            ‹
          </button>
          <span aria-live="polite">
            {t('tutui.menu.page', { page: page + 1, total: PAGES.length })}
          </span>
          <button type="button" className="menu-small" disabled={page === PAGES.length - 1} aria-label={t('tutui.menu.nextPage')} onClick={() => setPage(page + 1)}>
            ›
          </button>
        </span>
      </div>
    </main>
  );
}
