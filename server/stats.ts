// The /stats dashboard's numbers (docs/online/public-launch-plan.md §4.4), read from the D1
// statistics. Only for whoever holds the Worker secret ADMIN_KEY.
import { LIVE_LOOKBACK_MS, liveReport, type OpenMatchRow } from '../src/analytics/live';
import { languageCondition, scopeSql } from '../src/analytics/scope';
import type { WindowRule } from './limits';

interface StatsEnv {
  readonly ANALYTICS: D1Database;
  readonly ADMIN_KEY?: string;
}

/** Wrong keys one IP address may try. */
const ADMIN_RULE: WindowRule = { limit: 10, windowMs: 60 * 1000 };
const DAYS_SHOWN = 30;

function sameKey(given: string, expected: string): boolean {
  const a = new TextEncoder().encode(given);
  const b = new TextEncoder().encode(expected);
  return a.byteLength === b.byteLength && crypto.subtle.timingSafeEqual(a, b);
}

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

type Row = Record<string, unknown>;

async function all(db: D1Database, sql: string, ...args: unknown[]): Promise<Row[]> {
  return (await db.prepare(sql).bind(...args).all<Row>()).results;
}

async function one(db: D1Database, sql: string, ...args: unknown[]): Promise<number> {
  const row = await db.prepare(sql).bind(...args).first<Row>();
  return Number(row?.n ?? 0);
}

const distinctClients = (db: D1Database, name: string) => one(db, 'SELECT COUNT(DISTINCT client) AS n FROM events WHERE name = ?', name);

/**
 * Browsers that could not create a WebGL context are almost always headless crawlers or link
 * previewers (no GPU), never players: they never reach the table. Visit-based numbers leave
 * them out so they do not dilute the funnel.
 */
const NOT_A_PLAYER = `client NOT IN (SELECT client FROM events WHERE name = 'client_error' AND json_extract(data, '$.message') LIKE '%Error creating WebGL context%')`;

/** Each player's latest online match in the lookback that has no end, with their latest event since. */
async function openOnlineMatches(db: D1Database, now: number): Promise<OpenMatchRow[]> {
  const rows = await all(
    db,
    `WITH starts AS (
       SELECT client, MAX(at) AS started FROM events
        WHERE name = 'match_start' AND json_extract(data, '$.mode') = 'online' AND at > ?
        GROUP BY client
     )
     SELECT s.client AS client, s.started AS started,
            (SELECT MAX(e.at) FROM events e WHERE e.client = s.client AND e.at >= s.started) AS last,
            (SELECT MAX(json_extract(e.data, '$.round')) FROM events e
               WHERE e.client = s.client AND e.name = 'round_end' AND e.at >= s.started) AS round
       FROM starts s
      WHERE NOT EXISTS (SELECT 1 FROM events e WHERE e.client = s.client AND e.at >= s.started
                          AND e.name IN ('match_end', 'match_quit', 'online_end'))`,
    now - LIVE_LOOKBACK_MS,
  );
  return rows.map((r) => ({ client: String(r.client), started: Number(r.started), last: Number(r.last ?? r.started), round: r.round === null ? null : Number(r.round) }));
}

/** The role ids the statistics count: the V0.7.1 five and the V0.7 two older builds may still report. */
const ROLE_KEYS = ['guard', 'pirate', 'smuggler', 'customs', 'diplomat', 'intel', 'broker'] as const;

/** The database as the dashboard's queries see it: through the language filter, when there is one. */
function scoped(db: D1Database, condition: string | null): D1Database {
  return { prepare: (sql: string) => db.prepare(scopeSql(sql, condition)) } as unknown as D1Database;
}

/**
 * Players by page language, whatever language the dashboard is filtered to: people who visited, started and finished a
 * match, finished the basics lesson, and the two kinds of rating. A browser is counted under each language it used.
 */
async function byLanguage(db: D1Database) {
  return all(
    db,
    `SELECT COALESCE(lang, 'zh-Hant') AS lang,
            COUNT(DISTINCT CASE WHEN name = 'visit' AND ${NOT_A_PLAYER} THEN client END) AS visitors,
            COUNT(DISTINCT CASE WHEN name = 'match_start' THEN client END) AS started,
            COUNT(DISTINCT CASE WHEN name = 'match_end' THEN client END) AS finished,
            COUNT(DISTINCT CASE WHEN name = 'tutorial_done' AND json_extract(data, '$.lesson') = 'basics' THEN client END) AS basics,
            SUM(name = 'feedback' AND json_extract(data, '$.like') = 1) AS likes,
            SUM(name = 'feedback' AND json_extract(data, '$.like') = 0) AS dislikes
       FROM events GROUP BY 1 ORDER BY visitors DESC`,
  );
}

async function collect(raw: D1Database, since: string, condition: string | null) {
  const db = scoped(raw, condition);
  const [visitors, started, finished, again, invited, guestsFinished, bots] = await Promise.all([
    one(db, `SELECT COUNT(DISTINCT client) AS n FROM events WHERE name = 'visit' AND ${NOT_A_PLAYER}`),
    distinctClients(db, 'match_start'),
    distinctClients(db, 'match_end'),
    one(db, "SELECT COUNT(*) AS n FROM (SELECT client FROM events WHERE name = 'match_start' GROUP BY client HAVING COUNT(*) >= 2)"),
    distinctClients(db, 'invite_copy'),
    one(
      db,
      `SELECT COUNT(DISTINCT client) AS n FROM events WHERE name = 'online_end' AND client IN
         (SELECT client FROM events WHERE name = 'room_join' AND json_extract(data, '$.role') = 'guest')`,
    ),
    one(db, `SELECT COUNT(DISTINCT client) AS n FROM events WHERE name = 'visit' AND NOT (${NOT_A_PLAYER})`),
  ]);
  const [daily, quits, quitPhases, tutorials, chapters, roleSums, likes, comments, errors, ready, modes, sources, welcome] = await Promise.all([
    all(
      db,
      `SELECT day, json_extract(data, '$.device') AS device, COUNT(DISTINCT client) AS n FROM events
         WHERE name = 'visit' AND day >= ? AND ${NOT_A_PLAYER} GROUP BY day, device ORDER BY day`,
      since,
    ),
    all(db, `SELECT json_extract(data, '$.round') AS round, COUNT(*) AS n FROM events WHERE name = 'match_quit' GROUP BY round ORDER BY round`),
    // The phase a match was left in; since V0.7.1 the investment is split into invest-ship and invest-cargo.
    all(db, `SELECT json_extract(data, '$.phase') AS phase, COUNT(*) AS n FROM events WHERE name = 'match_quit' GROUP BY phase ORDER BY n DESC`),
    all(
      db,
      `SELECT json_extract(data, '$.lesson') AS lesson,
              SUM(name = 'tutorial_start') AS started, SUM(name = 'tutorial_done') AS done
         FROM events WHERE name IN ('tutorial_start', 'tutorial_done') GROUP BY lesson ORDER BY started DESC`,
    ),
    all(db, `SELECT json_extract(data, '$.chapter') AS chapter, COUNT(*) AS n FROM events WHERE name = 'rules_open' GROUP BY chapter ORDER BY n DESC`),
    // How often each role was deployed, summed over finished matches (the roles field of match_end).
    // One row of sums: D1 allows only five terms in a compound SELECT.
    all(
      db,
      `SELECT ${ROLE_KEYS.map((r) => `SUM(json_extract(data, '$.roles.${r}')) AS ${r}`).join(', ')}
         FROM events WHERE name = 'match_end'`,
    ),
    all(db, `SELECT json_extract(data, '$.like') AS like, COUNT(*) AS n FROM events WHERE name = 'feedback' GROUP BY like`),
    all(
      db,
      `SELECT day, json_extract(data, '$.like') AS like, json_extract(data, '$.text') AS text FROM events
         WHERE name = 'feedback' AND json_extract(data, '$.text') != '' ORDER BY at DESC LIMIT 30`,
    ),
    all(
      db,
      `SELECT json_extract(data, '$.message') AS message, json_extract(data, '$.screen') AS screen, COUNT(*) AS n FROM events
         WHERE name = 'client_error' AND day >= ? GROUP BY message, screen ORDER BY n DESC LIMIT 15`,
      since,
    ),
    all(db, `SELECT json_extract(data, '$.mode') AS mode, COUNT(*) AS n, AVG(json_extract(data, '$.ms')) AS avg FROM events WHERE name = 'table_ready' GROUP BY mode`),
    all(
      db,
      `SELECT json_extract(data, '$.mode') AS mode, SUM(name = 'match_start') AS started, SUM(name = 'match_end') AS finished
         FROM events WHERE name IN ('match_start', 'match_end') GROUP BY mode`,
    ),
    // Where visitors came from: the `?src=` tag of a shared link, or the referring domain.
    all(
      db,
      `SELECT json_extract(data, '$.from') AS source, COUNT(DISTINCT client) AS n FROM events
         WHERE name = 'visit' AND ${NOT_A_PLAYER} GROUP BY source ORDER BY n DESC LIMIT 15`,
    ),
    // The first-visit tutorial prompt: browsers that saw it, what they answered, and who of the
    // "tutorial" answerers went on to finish the basics lesson.
    all(
      db,
      `SELECT json_extract(data, '$.pick') AS pick, COUNT(DISTINCT client) AS n,
              COUNT(DISTINCT CASE WHEN client IN
                (SELECT client FROM events WHERE name = 'tutorial_done' AND json_extract(data, '$.lesson') = 'basics')
                THEN client END) AS basics
         FROM events WHERE name = 'menu_pick' AND json_extract(data, '$.pick') LIKE 'welcome-%' GROUP BY pick`,
    ),
  ]);
  const now = Date.now();
  return {
    // Matches in progress are all matches: a deploy ends them whatever language they are in.
    live: liveReport(await openOnlineMatches(raw, now), now),
    languages: await byLanguage(raw),
    lang: condition === null ? 'all' : condition.includes("'en'") ? 'en' : 'zh-Hant',
    funnel: { visitors, started, finished, again, invited, guestsFinished },
    bots,
    daily,
    quits,
    quitPhases,
    tutorials,
    chapters,
    roleUse: ROLE_KEYS.map((role) => ({ role, n: Number(roleSums[0]?.[role] ?? 0) })),
    likes,
    comments,
    errors,
    ready,
    modes,
    sources,
    welcome,
  };
}

export async function serveStats(
  request: Request,
  env: StatsEnv,
  allowed: (key: string, rule: WindowRule) => Promise<boolean>,
  ip: string,
): Promise<Response> {
  if (!env.ADMIN_KEY) return json({ error: '伺服器尚未設定 ADMIN_KEY' }, 503);
  const given = (request.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!sameKey(given, env.ADMIN_KEY)) {
    if (!(await allowed(`admin:${ip}`, ADMIN_RULE))) return json({ error: '嘗試太多次，請稍後再試' }, 429);
    return json({ error: '管理密碼錯誤' }, 403);
  }
  const since = new Date(Date.now() + 8 * 3600_000 - DAYS_SHOWN * 86_400_000).toISOString().slice(0, 10);
  try {
    const lang = new URL(request.url).searchParams.get('lang');
    return json({ since, ...(await collect(env.ANALYTICS, since, languageCondition(lang))) });
  } catch (error) {
    console.error('stats query failed', error);
    return json({ error: '讀取統計失敗' }, 500);
  }
}
