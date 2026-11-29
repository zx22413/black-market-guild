import { initLocale } from './locale';

// Imported first in main.tsx: ES modules run in import order, so the page's language is settled before any module
// that builds text at load time (the tutorial scripts) runs. The language only changes through a reload (locale.ts).
initLocale();
