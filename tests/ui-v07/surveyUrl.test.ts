import { describe, expect, it } from 'vitest';
import { SURVEY_URLS, surveyUrl } from '../../src/ui-v07/analytics/FeedbackBox';

// Each language sends players to a survey written in that language (docs/promo/survey.md).

describe('surveyUrl', () => {
  it('has a different Google form for each language', () => {
    expect(surveyUrl('zh-Hant')).toBe('https://forms.gle/ZYxcUvH2yiC6Yysr8');
    expect(surveyUrl('en')).toBe('https://forms.gle/mNu5G4joedUHpMVk6');
    expect(new Set(Object.values(SURVEY_URLS)).size).toBe(Object.keys(SURVEY_URLS).length);
  });
});
