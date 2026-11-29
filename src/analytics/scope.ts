// Looking at the statistics through one language (docs/online/public-launch-plan.md §4.4): the dashboard's queries all
// read `events`, so a language filter is one subquery put in place of every `FROM events`. Pure string work, shared by
// the Worker and its tests.

/**
 * The SQL condition for a language the dashboard was asked for, or null for no filter. Only the two known tags give a
 * condition (nothing from the request is put in the SQL). Events from before the language was recorded have none; all
 * of them came from the Chinese page, so they count as Chinese.
 */
export function languageCondition(lang: string | null): string | null {
  if (lang === 'en') return "lang = 'en'";
  if (lang === 'zh-Hant') return "(lang = 'zh-Hant' OR lang IS NULL)";
  return null;
}

/** `sql` with every `FROM events` reading only the events that meet `condition` (aliases after it stay as written). */
export function scopeSql(sql: string, condition: string | null): string {
  if (condition === null) return sql;
  return sql.replace(/\bFROM events\b/g, () => `FROM (SELECT * FROM events WHERE ${condition})`);
}
