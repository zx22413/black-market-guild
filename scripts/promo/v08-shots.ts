import { launch } from '../trailer/cdp';
import { catalogs } from '../../src/i18n/catalogs';
import { createI18n } from '../../src/i18n/core';
import { args, bytes, fs, proc } from '../trailer/node';

// Stills for the V0.8 announcement (docs/game-design.md §8.1, §8.2, §10, §12), taken from the dev previews, the real
// main menu and a real match (you against three bots, V0.8 rules); no game state is faked. Needs the dev server (npm run dev):
//
//   node --experimental-websocket --import tsx scripts/promo/v08-shots.ts --out promo-out/v08 [--base http://localhost:5173]
//     [--seed 18] [--lang en] [--only ships,menu,covers,covers-en,match,cover] [--burst <dir>]
//
// --only runs some of the stages (the composed cover only reads the JPGs the other stages saved); --burst also saves a
// frame every few seconds of the match to <dir>, to look for moments the named shots missed.

const opts = args();
const out = opts.get('out')?.[0];
if (!out) throw new Error('--out is required');
const base = opts.get('base')?.[0] ?? 'http://localhost:5173';
/** --lang en: every page opens in English (&lang=en) and the buttons the script presses are looked up in the English catalog. */
const en = opts.get('lang')?.[0] === 'en';
const i18n = createI18n({ catalogs, locale: en ? 'en' : 'zh-Hant' });
const L = (key: Parameters<typeof i18n.t>[0]): string => i18n.t(key);
const seed = Number(opts.get('seed')?.[0] ?? 18);
const only = opts.get('only')?.[0]?.split(',') ?? ['ships', 'menu', 'covers', 'match', 'cover'];
const burst = opts.get('burst')?.[0] ?? null;
const SHIPS = ['standard', 'gambler', 'freighter', 'hidden', 'breaker'] as const;

fs.mkdirSync(out, { recursive: true });
if (burst) fs.mkdirSync(burst, { recursive: true });
const page = await launch(1920, 1080);
await page.send('Page.enable');
await page.send('Runtime.enable');
const viewport = (width: number, height: number, scale: number): Promise<unknown> =>
  page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
await viewport(1920, 1080, 1);

const evaluate = async <T>(expression: string): Promise<T> =>
  (await page.send<{ result: { value: T } }>('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const open = async (path: string, settle: number): Promise<void> => {
  const loaded = page.once('Page.loadEventFired');
  await page.send('Page.navigate', { url: path.startsWith('file:') ? path : `${base}${en ? `${path}${path.includes('?') ? '&' : '?'}lang=en` : path}` });
  await loaded;
  await sleep(settle);
};
const save = async (name: string, dir = out): Promise<void> => {
  const shot = await page.send<{ data: string }>('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
  fs.writeFileSync(`${dir}/${name}.jpg`, bytes(shot.data));
  console.log(`saved ${dir}/${name}.jpg`);
};
const byText = (text: string, exact = true) =>
  `[...document.querySelectorAll('button')].find((b) => ${exact ? `b.textContent.trim() === ${JSON.stringify(text)}` : `b.textContent.includes(${JSON.stringify(text)})`})`;
const press = (expression: string) => evaluate(`${expression}?.click() ?? false`);
const has = (expression: string) => evaluate<boolean>(`!!(${expression})`);
const waitFor = async (expression: string, timeout = 40_000): Promise<void> => {
  const started = Date.now();
  while (!(await has(expression))) {
    if (Date.now() - started > timeout) throw new Error(`never saw: ${expression}\nbuttons: ${await buttons()}`);
    await sleep(250);
  }
};
const buttons = () => evaluate<string>(`[...document.querySelectorAll('button')].map((b) => b.className + '|' + b.textContent.trim().slice(0, 20)).join(' ; ')`);

// The five ships with their skill opened (§8.2: the ship on the table changes to its upgraded look), one close-up each,
// over the real island bases (standard and breaker sit at seat 0, then gambler, freighter, hidden at seats 1 to 3).
if (only.includes('ships')) {
  const ISLANDS = 'lighthouse,spice-isles,fortress,pirate-cove';
  for (const ship of SHIPS) {
    // `side` holds the camera beside the ship at deck height (the same frame every run; `close` circles it).
    // (The standard ship's side frame cuts its bow off, so it keeps the circling close-up.)
    const view = ship === 'standard' ? 'close' : 'side';
    await open(`/v07.html?dev=ships&view=${view}&ship=${ship}&skill&islands=${ISLANDS}`, 7000);
    await save(`ship-skill-${ship}`);
  }
}

// The real main menu over the live table, then the dev log over it (its newest entry is V0.8).
if (only.includes('menu')) {
  await open('/', 1500);
  await evaluate(`document.querySelector('.start-gate')?.click()`);
  await sleep(4000);
  // A fresh browser profile is asked 「第一次遊玩嗎？」 first.
  await press(byText(L('menu.welcome.skip')));
  await sleep(2500);
  await save('menu-table');
  await press(byText(L('menu.devlog'), false));
  await sleep(2500);
  await save('devlog-popup');
}

// The store covers (the lobby's title card over the islands at three sizes) and the share-link card.
if (only.includes('covers')) {
  await viewport(1280, 720, 1.5);
  await open('/v07.html?dev=trailer&part=cover', 7000);
  await save('cover-wide-1920x1080');
  await viewport(630, 500, 2);
  await open('/v07.html?dev=trailer&part=cover', 7000);
  await save('cover-itch-1260x1000');
  await viewport(540, 960, 2);
  await open('/v07.html?dev=trailer&part=cover&format=tall', 7000);
  await save('cover-tall-1080x1920');
  await viewport(1200, 630, 1);
  await open('/v07.html?dev=og-card', 16000);
  await save('og-card');
  await viewport(1920, 1080, 1);
}

// The English store covers (&lang=en: CONTRABAY without Chinese, the English chop and lines), three sizes.
if (only.includes('covers-en')) {
  await viewport(1280, 720, 1.5);
  await open('/v07.html?dev=trailer&part=cover&lang=en', 7000);
  await save('cover-wide-1920x1080-en');
  await viewport(630, 500, 2);
  await open('/v07.html?dev=trailer&part=cover&lang=en', 7000);
  await save('cover-itch-1260x1000-en');
  await viewport(540, 960, 2);
  await open('/v07.html?dev=trailer&part=cover&format=tall&lang=en', 7000);
  await save('cover-tall-1080x1920-en');
  await viewport(1920, 1080, 1);
}

// A real match played to the end. You pick the ships, open skills, build and load; the shows run as in the game, and
// each V0.8 moment is saved when it is on screen: the two candidate tides, the material action, a building on your
// island, crates dropped and ships sunk, 暗潮將至 and the warehouses swept, a boss face, 最後的大市集, the 查緝 stamp, the result.
if (only.includes('match')) await playMatch();

async function playMatch(): Promise<void> {
  await open(`/v07.html?dev=round3d&seed=${seed}`, 2000);
  await waitFor(`document.querySelectorAll('.isle-slot').length === 2`);
  await sleep(1500);
  await press(`document.querySelectorAll('.isle-slot')[1]`);
  await sleep(800);
  await waitFor(`${byText(L('invest.draft.confirm'))}`);
  await press(byText(L('invest.draft.confirm')));
  await waitFor(`${byText(L('invest.reveal.start'))}`);
  await sleep(3000);
  await press(byText(L('invest.reveal.start')));
  // The table from above as round 1 begins, the two candidate tides in the corner (§12.2).
  await sleep(2600);
  await save('game-tide-candidates');

  const saved = new Set<string>();
  const once = async (name: string): Promise<void> => {
    if (saved.has(name)) return;
    saved.add(name);
    await save(name);
  };
  const doneShip = new Set<number>();
  const doneCargo = new Set<number>();
  const doneRoles = new Set<number>();
  const crateBeats = new Set<string>();
  const dropBeats = new Set<string>();
  let lastBurst = 0;
  let burstIndex = 0;
  let idleSince = Date.now();
  let lastSign = '';
  let lastActed = Date.now();
  const started = Date.now();

  for (;;) {
    if (Date.now() - started > 25 * 60_000) throw new Error('the match took too long');
    const s = await evaluate<{
      round: number;
      ships: number;
      cargo: number;
      roles: boolean;
      sail: boolean;
      next: boolean;
      rising: boolean;
      final: boolean;
      flip: boolean;
      bossAuto: boolean;
      ready: boolean;
      beat: string | null;
      drop: boolean;
      lostArrived: boolean;
      receipt: boolean;
      receiptInspection: boolean;
      sunk: boolean;
      stamp: boolean;
      sweep: boolean;
      result: boolean;
      sign: string;
    }>(`(() => {
      const q = (s) => document.querySelector(s);
      const round = Number(${en ? '/Round\\s*(\\d+)/' : '/第\\s*(\\d+)\\s*回合/'}.exec(q('.hud-round, body')?.innerText ?? '')?.[1] ?? 0);
      return {
        round,
        ships: document.querySelectorAll('.ship-card').length,
        cargo: document.querySelectorAll('.cargo-card').length,
        roles: !!q('.dep-card.none') && !q('.ship-card') && !!q('.seal-submit'),
        sail: !![...document.querySelectorAll('button')].find((b) => b.textContent.includes(${JSON.stringify(L('resolve.startVoyage'))})),
        next: !q('.ship-card') && !![...document.querySelectorAll('button.primary')].find((b) => b.textContent.trim() === ${JSON.stringify(L('invest.invest.continue'))}),
        rising: !!q('.round-veil-rising'),
        final: !!q('.round-veil-final'),
        flip: !!q('.round-veil-flip'),
        bossAuto: !!q('.round-veil-boss'),
        ready: !!q('.round-veil-held.ready'),
        beat: q('.beat-tag-say small')?.textContent ?? null,
        drop: !!q('.drop-word'),
        lostArrived: !!q('.beat-stamp.up') && !!q('.beat-crate.lost'),
        receipt: !!q('.receipt-lines'),
        receiptInspection: [...document.querySelectorAll('.receipt-note')].some((n) => n.textContent.includes(${JSON.stringify(en ? 'Inspect' : '查')})),
        sunk: !!q('.beat-stamp.down'),
        stamp: !!q('.mk-stamp'),
        sweep: !!q('.tide-sweep-label'),
        result: !!q('.result-stamp'),
        sign: document.body.innerText.slice(0, 4000),
      };
    })()`);
    let acted = true;

    if (s.result) {
      await sleep(3500);
      await once('game-result');
      return;
    } else if (s.rising && !saved.has('game-tide-incoming-1')) {
      // 暗潮將至: the card coming in, then turned to the tide this match got, then held for a click.
      await sleep(900);
      await once('game-tide-incoming-1');
      await sleep(1600);
      await once('game-tide-incoming-2');
      await waitFor(`document.querySelector('.round-veil-held.ready')`, 20_000);
      await sleep(600);
      await once('game-tide-incoming');
      await press(`document.querySelector('.round-veil-held.ready')`);
    } else if (s.final && !saved.has('game-final-market')) {
      await sleep(1200);
      await once('game-final-market-1');
      await waitFor(`document.querySelector('.round-veil-held.ready')`, 20_000);
      await sleep(600);
      await once('game-final-market');
      await press(`document.querySelector('.round-veil-held.ready')`);
    } else if ((s.flip || s.bossAuto) && !saved.has('game-boss-card')) {
      // A boss face: the plain side turned over (the first one of a match), or the boss side straight away.
      await sleep(s.flip ? 2600 : 1300);
      await once('game-boss-card');
      await sleep(900);
      await once('game-boss-card-2');
    } else if (s.ready) {
      await press(`document.querySelector('.round-veil-held.ready')`);
    } else if (s.sweep && !saved.has('game-tide-sweep')) {
      // 暗潮將至 at the end of its round: the water over each island and the crates carried out (warehouses halved).
      await sleep(350);
      await once('game-tide-sweep');
      await sleep(700);
      await once('game-tide-sweep-2');
    } else if (s.stamp && !saved.has('game-inspection')) {
      // The stamp lands a little after the arms price has settled.
      await sleep(2500);
      await once('game-inspection');
    } else if (s.lostArrived && !crateBeats.has(`${s.round}|${s.beat}`) && crateBeats.size < 4) {
      // A ship in with crates crossed out on its tag: the dice, the modifiers and what went into the sea (§8.1).
      crateBeats.add(`${s.round}|${s.beat}`);
      await sleep(700);
      await once(crateBeats.size === 1 ? 'game-voyage-crates' : `game-voyage-crates-${crateBeats.size}`);
    } else if (s.drop && !dropBeats.has(`${s.round}|${s.beat}`) && dropBeats.size < 3) {
      // A crate going under, its −1 over the water.
      dropBeats.add(`${s.round}|${s.beat}`);
      await sleep(250);
      await once(dropBeats.size === 1 ? 'game-voyage-drop' : `game-voyage-drop-${dropBeats.size}`);
    } else if (s.receipt) {
      // Your bill for the round; it notes the arms 查緝 took (§7.4).
      await sleep(1800);
      if (s.receiptInspection) await once('game-inspection-receipt');
      await press(`document.querySelector('.beat-backdrop')`);
      await sleep(800);
    } else if (s.sunk && !saved.has('game-voyage-sunk')) {
      await sleep(400);
      await once('game-voyage-sunk');
    } else if (s.ships >= 5 && !doneShip.has(s.round)) {
      doneShip.add(s.round);
      await pickShip(s.round, once);
    } else if (s.cargo >= 4 && !doneCargo.has(s.round)) {
      doneCargo.add(s.round);
      await loadCargo(s.round, once);
    } else if (s.roles && !doneRoles.has(s.round)) {
      doneRoles.add(s.round);
      await press(`document.querySelector('.dep-card.none')`);
      await sleep(700);
      await press(`document.querySelector('.seal-submit')`);
    } else if (s.next) {
      // The market card waits for 繼續 when it has something to show (the 查緝 stamp).
      await sleep(1500);
      await press(`[...document.querySelectorAll('button.primary')].find((b) => b.textContent.trim() === ${JSON.stringify(L('invest.invest.continue'))})`);
      await sleep(800);
    } else if (s.sail) {
      await sleep(1200);
      await press(byText(L('resolve.startVoyage'), false));
    } else {
      acted = false;
    }

    // Stuck only when nothing is done and nothing on the page changes (the shows run long on their own).
    if (acted || s.sign !== lastSign) idleSince = Date.now();
    lastSign = s.sign;
    if (acted) lastActed = Date.now();
    if (Date.now() - idleSince > 45_000 || Date.now() - lastActed > 240_000) {
      await save(`stuck-${burstIndex}`, burst ?? out);
      throw new Error(`nothing to do for 45 s (round ${s.round})\nbuttons: ${await buttons()}`);
    }
    if (burst && Date.now() - lastBurst > 2500) {
      lastBurst = Date.now();
      await save(`r${s.round}-${String(burstIndex++).padStart(3, '0')}`, burst);
    }
    await sleep(250);
  }
}

/** Round 1: the breaker, its skill being opened (then taken back: this round builds); later rounds the standard ship, skill opened when it can be. */
async function pickShip(round: number, once: (name: string) => Promise<void>): Promise<void> {
  await sleep(4000);
  if (round === 1) {
    await once('game-tide-candidates-2');
    await press(`document.querySelectorAll('.ship-card')[4]`);
    await sleep(1500);
    await press(`document.querySelector('.ship-skill-open')`);
    await sleep(4500);
    await once('game-material-skill');
    await press(`document.querySelector('.ship-skill-open')`);
    await sleep(1200);
  } else {
    await press(`document.querySelectorAll('.ship-card')[0]`);
    await sleep(1500);
    if (await has(`document.querySelector('.ship-skill-open')?.textContent.trim().startsWith(${JSON.stringify(L('invest.skill.open'))})`)) {
      await press(`document.querySelector('.ship-skill-open')`);
      await sleep(4500);
    }
  }
  await press(byText(L('invest.invest.toCargo')));
}

/** Round 1 builds 修船廠 (§10) and looks at it; every round loads arms first, then whatever is left, up to the hold. */
async function loadCargo(round: number, once: (name: string) => Promise<void>): Promise<void> {
  await sleep(3500);
  if (round === 1) {
    await press(`document.querySelector('.mat-head')`);
    await sleep(1500);
    await once('game-material');
    await press(`document.querySelectorAll('.mat-card.build')[0]`);
    await sleep(3800);
    await once('game-building-panel');
    await press(`document.querySelector('.mat-head')`);
    await sleep(1500);
    await once('game-building');
    await press(byText(L('invest.invest.backToShip')));
    await sleep(2500);
  }
  for (let i = 0; i < 6; i++) {
    const clicked = await evaluate<boolean>(`(() => {
      const card = document.querySelector('.cargo-card.good-arms:not(.off)') ?? document.querySelector('.cargo-card:not(.off)');
      if (!card) return false;
      card.click();
      return true;
    })()`);
    if (!clicked) break;
    await sleep(700);
  }
  await sleep(800);
  await press(`document.querySelector('.seal-submit')`);
  // 「材料夠了」 but no material action this round: the game asks once more.
  await sleep(1200);
  await press(byText(L('shared.reminder.submit')));
}

// The cover: the version title over four panels of the update, laid out as a page of its own.
if (only.includes('cover')) {
  // [file, title, caption, the part of the 1920×1080 frame shown (object-view-box)]
  const PANELS = en
    ? ([
        ['ship-skill-breaker', 'Ship Skills', 'Spend 2 iron to open a skill: the ship changes its look', 'inset(0 770px 0 150px)'],
        ['game-building', 'Buildings', '2 wood and 1 iron build one, and it shows on your island', 'inset(150px 560px 80px 560px)'],
        ['game-voyage-crates-3', 'Crate Count', 'The final roll sinks the ship or drops crates, cheapest first', 'inset(150px 470px 280px 850px)'],
        ['game-tide-incoming', 'Undertow Rising', 'Every warehouse loses half; the Undertow strikes each round after', 'inset(300px 700px 220px 700px)'],
      ] as const)
    : ([
        ['ship-skill-breaker', '船技能', '付 2 鐵礦開技能，船換上升級的樣子', 'inset(0 770px 0 150px)'],
        ['game-building', '建築', '2 木材、1 鐵礦蓋一棟，島上看得到', 'inset(150px 560px 80px 560px)'],
        ['game-voyage-crates-3', '件數制', '依最終值沉沒或掉幾箱，先掉最便宜的', 'inset(150px 470px 280px 850px)'],
        ['game-tide-incoming', '暗潮將至', '倉庫每種貨各損失一半，下一回合起暗潮來襲', 'inset(300px 700px 220px 700px)'],
      ] as const);
  const cards = PANELS.map(
    ([file, name, note, box]) =>
      `<figure><img src="file://${proc.cwd()}/${out}/${file}.jpg" style="object-view-box:${box}"><figcaption><b>${name}</b><span>${note}</span></figcaption></figure>`,
  ).join('');
  const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;width:1920px;height:1080px;background:#10262c;color:#f4ead2;font-family:'PingFang TC','Noto Sans TC',sans-serif;overflow:hidden}
header{padding:50px 90px 24px}h1{margin:0;font-size:110px;letter-spacing:6px}h1 small{font-size:48px;color:#d9b25a;margin-left:24px;letter-spacing:2px}
p{margin:14px 0 0;font-size:44px;color:#e8dab8}
main{display:flex;gap:22px;padding:0 90px}figure{margin:0;flex:1;border:4px solid #4a2f1b;border-radius:14px;overflow:hidden;background:#2a190d}
img{display:block;width:100%;height:470px;object-fit:cover}
figcaption{padding:16px 18px;display:flex;flex-direction:column;gap:6px}figcaption b{font-size:40px;color:#d9b25a}figcaption span{font-size:27px}
footer{position:absolute;left:90px;bottom:22px;font-size:34px;color:#d9b25a}
</style><header>${en ? '<h1>CONTRABAY<small>V0.8 Undertow Rising</small></h1><p>Crates you can see, materials that upgrade, an Undertow that strikes mid-game</p>' : '<h1>暗潮商戰<small>V0.8 暗潮來襲</small></h1><p>掉貨看得見、材料能變強、每局中途暗潮來襲</p>'}</header><main>${cards}</main><footer>contrabay.lbdog.uk</footer>`;
  fs.writeFileSync(`${out}/cover.html`, html);
  await viewport(1920, 1080, 1);
  await open(`file://${proc.cwd()}/${out}/cover.html`, 1500);
  await save(en ? 'cover-v08-1920x1080-en' : 'cover-v08-1920x1080');
  fs.rmSync(`${out}/cover.html`, { recursive: false, force: true });
}
page.close();
