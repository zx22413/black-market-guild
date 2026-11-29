import { quitPhaseLabel, quitPhaseOrder } from './phases';
import './stats.css';

// The /stats dashboard (docs/online/public-launch-plan.md §4.4): asks for the admin key once,
// keeps it in this browser, and draws the numbers from /api/stats with plain DOM and SVG.

type Row = Record<string, unknown>;

interface LiveMatch {
  readonly startedMinutesAgo: number;
  readonly lastMinutesAgo: number;
  readonly round: number | null;
}

interface Stats {
  readonly since: string;
  /** The language the numbers are filtered to: 'all', 'zh-Hant' or 'en'. */
  readonly lang: string;
  /** Players by page language, whatever the filter is. */
  readonly languages: readonly Row[];
  readonly live: { readonly active: readonly LiveMatch[]; readonly quiet: readonly LiveMatch[] };
  readonly funnel: Readonly<Record<'visitors' | 'started' | 'finished' | 'again' | 'invited' | 'guestsFinished', number>>;
  readonly daily: readonly Row[];
  readonly quits: readonly Row[];
  readonly quitPhases: readonly Row[];
  readonly tutorials: readonly Row[];
  readonly chapters: readonly Row[];
  readonly roleUse: readonly Row[];
  readonly likes: readonly Row[];
  readonly comments: readonly Row[];
  readonly errors: readonly Row[];
  readonly ready: readonly Row[];
  readonly modes: readonly Row[];
  readonly sources: readonly Row[];
  readonly welcome: readonly Row[];
}

const KEY = 'bmg7.admin.key';
const root = document.getElementById('stats')!;

const LESSONS: Readonly<Record<string, string>> = {
  basics: '基礎',
  guard: '護衛',
  pirate: '海盜',
  customs: '海關',
  smuggler: '走私商人',
  diplomat: '外交官',
  intel: '情報商人（V0.7）',
  'arms-cover': '軍火掩護（V0.7）',
  broker: '莊家（V0.7）',
  islands: '開局選島',
};
const ROLE_NAMES: Readonly<Record<string, string>> = {
  guard: '護衛',
  pirate: '海盜',
  smuggler: '走私商人',
  customs: '海關',
  diplomat: '外交官',
  intel: '情報商人（V0.7）',
  broker: '莊家（V0.7）',
};
const CHAPTERS: Readonly<Record<string, string>> = { roles: '角色', islands: '島嶼', ships: '船', buildings: '建築（舊）', goods: '貨品', events: '事件', score: '計分', online: '連線' };
const MODES: Readonly<Record<string, string>> = { local: '單機', hotseat: '同機輪流', online: '線上' };
const LANGUAGES: readonly (readonly [string, string])[] = [
  ['all', '全部'],
  ['zh-Hant', '繁體中文'],
  ['en', 'English'],
];
const LANGUAGE_NAMES: Readonly<Record<string, string>> = { 'zh-Hant': '繁體中文', en: 'English' };
/** The language the numbers are filtered to; the choice lasts while the tab is open. */
let filterLang = (() => {
  try {
    return sessionStorage.getItem('bmg7.stats.lang') ?? 'all';
  } catch {
    return 'all';
  }
})();

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Readonly<Record<string, string>> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  node.append(...children);
  return node;
}

const num = (value: unknown): number => Number(value ?? 0) || 0;
const pct = (part: number, whole: number): string => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '—');

function card(title: string, body: Node, wide = false, note?: string): HTMLElement {
  return el('section', { class: wide ? 'card wide' : 'card' }, el('h2', {}, title), body, ...(note ? [el('p', { class: 'empty' }, note)] : []));
}

/** Horizontal bars: one per item, scaled to the largest. */
function bars(items: readonly { readonly label: string; readonly value: number; readonly note?: string }[]): Node {
  if (items.length === 0) return el('p', { class: 'empty' }, '還沒有資料');
  const max = Math.max(...items.map((i) => i.value), 1);
  return el(
    'div',
    { class: 'bars' },
    ...items.map((item) => {
      const fill = el('div', { class: 'fill' });
      fill.style.width = `${(item.value / max) * 100}%`;
      return el('div', { class: 'bar' }, el('span', { class: 'label', title: item.label }, item.label), el('div', { class: 'track' }, fill), el('span', { class: 'num' }, item.note ?? String(item.value)));
    }),
  );
}

/** Daily visitors as stacked columns, phones and computers. */
function dailyChart(rows: readonly Row[], since: string): Node {
  const days: string[] = [];
  for (let d = new Date(`${since}T00:00:00Z`); days.length < 31; d = new Date(d.getTime() + 86_400_000)) days.push(d.toISOString().slice(0, 10));
  const of = (day: string, device: string) => num(rows.find((r) => r.day === day && r.device === device)?.n);
  const totals = days.map((d) => of(d, 'phone') + of(d, 'desktop'));
  if (totals.every((t) => t === 0)) return el('p', { class: 'empty' }, '還沒有資料');
  const max = Math.max(...totals, 1);
  const w = 640;
  const h = 160;
  const col = w / days.length;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h + 18}`);
  svg.setAttribute('width', '100%');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '每日進站人數');
  days.forEach((day, i) => {
    let y = h;
    (['desktop', 'phone'] as const).forEach((device) => {
      const n = of(day, device);
      if (n === 0) return;
      const bh = (n / max) * (h - 14);
      const rect = document.createElementNS(ns, 'rect');
      rect.setAttribute('x', String(i * col + 2));
      rect.setAttribute('y', String(y - bh));
      rect.setAttribute('width', String(col - 4));
      rect.setAttribute('height', String(bh));
      rect.setAttribute('fill', device === 'phone' ? 'var(--b)' : 'var(--a)');
      const tip = document.createElementNS(ns, 'title');
      tip.textContent = `${day} ${device === 'phone' ? '手機' : '電腦'} ${n} 人`;
      rect.append(tip);
      svg.append(rect);
      y -= bh;
    });
    if (i % 5 === 0 && i < days.length - 3) {
      const label = document.createElementNS(ns, 'text');
      label.setAttribute('x', String(i * col + 2));
      label.setAttribute('y', String(h + 14));
      label.textContent = day.slice(5);
      svg.append(label);
    }
  });
  const legend = el('div', { class: 'legend' }, el('span', {}, el('i', { style: 'background:var(--a)' }), '電腦'), el('span', {}, el('i', { style: 'background:var(--b)' }), '手機'));
  return el('div', {}, svg, legend);
}

/** Before a deploy: online matches that are probably running (a deploy would end them). */
function liveCard(live: Stats['live']): HTMLElement {
  const count = live.active.length;
  const row = (m: LiveMatch) =>
    el('tr', {}, el('td', {}, `${m.startedMinutesAgo} 分鐘前開局`), el('td', {}, m.round === null ? '第 1 回合前' : `打完第 ${m.round} 回合`), el('td', {}, `最後動作 ${m.lastMinutesAgo} 分鐘前`));
  const verdict = el('p', { class: `live-verdict ${count > 0 ? 'busy' : 'clear'}` }, count > 0 ? `大概有 ${count} 局正在進行，部署會中斷它們` : '目前看起來沒有人在線上對局，可以部署');
  return card(
    '目前線上對局（部署前看這裡）',
    el(
      'div',
      {},
      verdict,
      ...(count > 0 ? [el('table', {}, ...live.active.map(row))] : []),
      ...(live.quiet.length > 0 ? [el('p', { class: 'sub' }, `另有 ${live.quiet.length} 局開了沒結束、但已超過 15 分鐘沒動作（多半已離開）`)] : []),
      el('p', { class: 'sub' }, '由統計推算：關閉「匿名統計」的人看不到，只能當參考。單機對局在瀏覽器裡跑，部署通常不影響。'),
    ),
    true,
  );
}

/** Players by page language side by side: the answer to "how many English players are there, and do they get as far?" */
function languageCard(rows: readonly Row[]): HTMLElement {
  if (rows.length === 0) return card('各語言（人數）', el('p', { class: 'empty' }, '還沒有資料'), true);
  const th = (text: string) => el('th', {}, text);
  const cells = (r: Row) => {
    const visitors = num(r.visitors);
    const started = num(r.started);
    const finished = num(r.finished);
    const likes = num(r.likes);
    const dislikes = num(r.dislikes);
    return [
      el('td', {}, LANGUAGE_NAMES[String(r.lang)] ?? String(r.lang)),
      el('td', {}, String(visitors)),
      el('td', {}, `${started}（${pct(started, visitors)}）`),
      el('td', {}, `${finished}（${pct(finished, started)}）`),
      el('td', {}, String(num(r.basics))),
      el('td', {}, likes + dislikes > 0 ? `👍 ${likes} · 👎 ${dislikes}（${pct(likes, likes + dislikes)}）` : '—'),
    ];
  };
  return card(
    '各語言（人數）',
    el(
      'div',
      {},
      el('table', {}, el('tr', {}, th('語言'), th('進站'), th('開始對局'), th('打完一局'), th('完成基礎課'), th('一鍵評分')), ...rows.map((r) => el('tr', {}, ...cells(r)))),
      el(
        'p',
        { class: 'sub' },
        '依事件送出時頁面的語言算，人數以瀏覽器計：同一個瀏覽器兩種語言都用過會各算一次。語言記錄上線前的事件都算繁體中文（那時只有中文版）。不受上面的語言篩選影響。',
      ),
    ),
    true,
  );
}

/** The language filter: which language every other number on the page is about. */
function languageFilter(): HTMLElement {
  return el(
    'div',
    { class: 'filter', role: 'group', 'aria-label': '語言' },
    ...LANGUAGES.map(([value, label]) => {
      const b = el('button', { type: 'button', ...(value === filterLang ? { 'aria-pressed': 'true' } : { 'aria-pressed': 'false' }) }, label);
      b.addEventListener('click', () => {
        filterLang = value;
        try {
          sessionStorage.setItem('bmg7.stats.lang', value);
        } catch {
          // Without session storage the choice lasts until the next refresh.
        }
        void load();
      });
      return b;
    }),
  );
}

function render(stats: Stats): void {
  const f = stats.funnel;
  const funnel = bars([
    { label: '進站', value: f.visitors },
    { label: '開始對局', value: f.started, note: `${f.started}（${pct(f.started, f.visitors)}）` },
    { label: '打完一局', value: f.finished, note: `${f.finished}（${pct(f.finished, f.started)}）` },
    { label: '再玩一局', value: f.again, note: `${f.again}（${pct(f.again, f.finished)}）` },
    { label: '邀請朋友', value: f.invited, note: `${f.invited}（${pct(f.invited, f.finished)}）` },
    { label: '朋友玩完', value: f.guestsFinished },
  ]);
  const likes = num(stats.likes.find((r) => num(r.like) === 1)?.n);
  const dislikes = num(stats.likes.find((r) => num(r.like) === 0)?.n);
  const comments = stats.comments.length
    ? el(
        'table',
        {},
        ...stats.comments.map((c) =>
          el('tr', {}, el('td', {}, String(c.day ?? '')), el('td', { class: num(c.like) === 1 ? 'like' : 'dislike' }, num(c.like) === 1 ? '👍' : '👎'), el('td', {}, String(c.text ?? ''))),
        ),
      )
    : el('p', { class: 'empty' }, '還沒有留言');
  const errors = stats.errors.length
    ? el('table', {}, ...stats.errors.map((e) => el('tr', {}, el('td', {}, String(e.n)), el('td', {}, String(e.screen ?? '')), el('td', {}, String(e.message ?? '')))))
    : el('p', { class: 'empty' }, '最近 30 天沒有錯誤');

  root.replaceChildren(
    el(
      'div',
      { class: 'head' },
      el(
        'div',
        {},
        el('h1', {}, '遊玩統計'),
        el('p', { class: 'sub' }, `每日圖表從 ${stats.since} 起；漏斗與其他數字是全部期間（人數以瀏覽器計）`),
        languageFilter(),
        el('p', { class: 'sub' }, stats.lang === 'all' ? '下面的數字包含所有語言。' : `下面的數字只算「${LANGUAGE_NAMES[stats.lang] ?? stats.lang}」（目前線上對局與各語言對照不受影響）。`),
      ),
      el('div', {}, refreshButton(), logoutButton()),
    ),
    el(
      'div',
      { class: 'grid' },
      liveCard(stats.live),
      languageCard(stats.languages),
      card('漏斗', funnel),
      card('一鍵評分', el('div', {}, bars([{ label: '👍 好玩', value: likes }, { label: '👎 不太行', value: dislikes }]), el('p', { class: 'sub' }, `好評 ${pct(likes, likes + dislikes)}`))),
      card('每日進站人數', dailyChart(stats.daily, stats.since), true),
      card('從哪裡來（人數）', bars(stats.sources.map((s) => ({ label: String(s.source ?? '') || '直接開網址', value: num(s.n) })))),
      card('中途離開時的回合', bars(stats.quits.map((q) => ({ label: num(q.round) === 0 ? '開局前' : `第 ${num(q.round)} 回合`, value: num(q.n) })))),
      card(
        '中途離開時的階段',
        bars([...stats.quitPhases].sort((a, b) => quitPhaseOrder(a.phase) - quitPhaseOrder(b.phase)).map((q) => ({ label: quitPhaseLabel(q.phase), value: num(q.n) }))),
      ),
      card(
        '各模式完成率',
        bars(stats.modes.map((m) => ({ label: MODES[String(m.mode)] ?? String(m.mode), value: num(m.finished), note: `${num(m.finished)}/${num(m.started)}（${pct(num(m.finished), num(m.started))}）` }))),
      ),
      card(
        '教學完成率',
        bars(stats.tutorials.map((t) => ({ label: LESSONS[String(t.lesson)] ?? String(t.lesson), value: num(t.done), note: `${num(t.done)}/${num(t.started)}` }))),
      ),
      card('第一次遊玩提示', welcomeBars(stats.welcome)),
      card(
        '規則書最常翻的章節',
        bars(stats.chapters.filter((c) => c.chapter !== 'open').map((c) => ({ label: CHAPTERS[String(c.chapter)] ?? String(c.chapter), value: num(c.n) }))),
        false,
        '只算翻頁。「打開書本」另計，因為書一打開就是角色頁；改版前的紀錄把這次開啟算進角色，角色的數字會偏高。',
      ),
      card('各角色出手次數（完成的對局）', bars(stats.roleUse.filter((r) => num(r.n) > 0).map((r) => ({ label: ROLE_NAMES[String(r.role)] ?? String(r.role), value: num(r.n) })))),
      card(
        '3D 桌面載入時間（平均）',
        bars(stats.ready.map((r) => ({ label: MODES[String(r.mode)] ?? String(r.mode), value: num(r.avg), note: `${(num(r.avg) / 1000).toFixed(1)} 秒` }))),
      ),
      card('最新留言', comments, true),
      card('錯誤（最近 30 天）', errors, true),
    ),
  );
}

/** The first-visit prompt: who saw it, what they chose, and how many tutorial takers finished the basics lesson. */
function welcomeBars(rows: readonly Row[]): Node {
  const row = (pick: string): Row | undefined => rows.find((r) => r.pick === pick);
  const shown = num(row('welcome-shown')?.n);
  const tutorial = row('welcome-tutorial');
  return el(
    'div',
    {},
    bars([
      { label: '看到提示', value: shown },
      { label: '進入新手教學', value: num(tutorial?.n), note: `${num(tutorial?.n)}（${pct(num(tutorial?.n), shown)}）` },
      { label: '我會玩了', value: num(row('welcome-skip')?.n), note: `${num(row('welcome-skip')?.n)}（${pct(num(row('welcome-skip')?.n), shown)}）` },
      { label: '選教學後完成基礎課', value: num(tutorial?.basics), note: `${num(tutorial?.basics)}/${num(tutorial?.n)}` },
    ]),
    el('p', { class: 'sub' }, '人數以瀏覽器計；看到提示但沒回答就離開的人，是「看到」減去兩個答案。'),
  );
}

function refreshButton(): HTMLButtonElement {
  const b = el('button', { type: 'button' }, '重新整理');
  b.addEventListener('click', () => void load());
  return b;
}

function logoutButton(): HTMLButtonElement {
  const b = el('button', { type: 'button' }, '登出');
  b.addEventListener('click', () => {
    localStorage.removeItem(KEY);
    login();
  });
  return b;
}

function login(message = ''): void {
  const input = el('input', { type: 'password', placeholder: '管理密碼', autocomplete: 'current-password', 'aria-label': '管理密碼' });
  const form = el('form', { class: 'login' }, input, el('button', { type: 'submit' }, '查看'));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    localStorage.setItem(KEY, input.value);
    void load();
  });
  root.replaceChildren(el('h1', {}, '遊玩統計'), el('p', { class: 'sub' }, '輸入管理密碼（Worker secret ADMIN_KEY）'), form, ...(message ? [el('p', { class: 'error' }, message)] : []));
  input.focus();
}

async function load(): Promise<void> {
  const key = localStorage.getItem(KEY);
  if (!key) {
    login();
    return;
  }
  try {
    const response = await fetch(`/api/stats?lang=${encodeURIComponent(filterLang)}`, { headers: { Authorization: `Bearer ${key}` } });
    const body = (await response.json()) as Stats & { error?: string };
    if (!response.ok) {
      if (response.status === 403) localStorage.removeItem(KEY);
      login(body.error ?? `讀取失敗（${response.status}）`);
      return;
    }
    render(body);
  } catch {
    login('連不上伺服器');
  }
}

void load();
