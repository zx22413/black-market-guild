import { tutorialById, type TutorialId } from '../../v07/tutorial';

// The lesson names and blurbs the tutorial list (and the "next lesson" button) shows, by lesson id: the script's own
// title and summary (src/v07/tutorial, read through the message catalogs when the page loaded).

export const lessonTitle = (id: TutorialId): string => tutorialById(id).title;
export const lessonSummary = (id: TutorialId): string => tutorialById(id).summary;
