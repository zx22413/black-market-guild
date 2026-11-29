import { LOCALE_NAMES, i18n, t } from '../../i18n';
import { otherLocale, switchLocale } from './locale';

// The language switch in the menu corner: it names the language it would switch to, in that language's own words
// (English / 繁體中文), so someone who cannot read the current page can still find it.
export function LanguageToggle({ className }: { readonly className?: string }) {
  const target = otherLocale(i18n.locale());
  return (
    <button type="button" className={className} lang={target === 'en' ? 'en' : 'zh-Hant'} aria-label={t('menu.language')} onClick={() => switchLocale(target)}>
      {LOCALE_NAMES[target]}
    </button>
  );
}
