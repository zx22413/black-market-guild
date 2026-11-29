import { describe, expect, it } from 'vitest';
import { languageCondition, scopeSql } from '../../src/analytics/scope';

// The dashboard can look at one language: every query reads `events` through a filter (server/stats.ts). Events from
// before the language was recorded have none, and all of them came from the Chinese page.

describe('languageCondition', () => {
  it('filters English by its own tag', () => {
    expect(languageCondition('en')).toBe("lang = 'en'");
  });

  it('counts events with no language as Chinese', () => {
    expect(languageCondition('zh-Hant')).toBe("(lang = 'zh-Hant' OR lang IS NULL)");
  });

  it('does not filter for all, nothing, or anything it does not know (nothing from the request reaches the SQL)', () => {
    expect(languageCondition('all')).toBeNull();
    expect(languageCondition(null)).toBeNull();
    expect(languageCondition("en' OR 1=1 --")).toBeNull();
  });
});

describe('scopeSql', () => {
  const cond = "lang = 'en'";

  it('reads every `FROM events` through the filter, aliases kept', () => {
    expect(scopeSql("SELECT COUNT(*) AS n FROM events WHERE name = 'visit'", cond)).toBe("SELECT COUNT(*) AS n FROM (SELECT * FROM events WHERE lang = 'en') WHERE name = 'visit'");
    expect(scopeSql('SELECT MAX(e.at) FROM events e WHERE e.client = s.client', cond)).toBe("SELECT MAX(e.at) FROM (SELECT * FROM events WHERE lang = 'en') e WHERE e.client = s.client");
  });

  it('reaches the nested ones too', () => {
    const sql = "SELECT 1 FROM events WHERE client IN (SELECT client FROM events WHERE name = 'x')";
    const scoped = scopeSql(sql, cond);
    expect(scoped.match(/FROM \(SELECT \* FROM events WHERE lang = 'en'\)/g)).toHaveLength(2);
    expect(scoped.match(/FROM events/g)).toHaveLength(2);
  });

  it('leaves the query alone with no condition', () => {
    const sql = 'SELECT 1 FROM events';
    expect(scopeSql(sql, null)).toBe(sql);
  });
});
