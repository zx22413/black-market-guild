import { CinnabarChop, GameTitle } from '../../skin/titleMark';
import { MenuScene } from '../../menu/MenuScene';
import '../../menu/menu.css';
import { markReady } from './director';

// The store cover (/v07.html?dev=trailer&part=cover): the lobby as a player first sees it, the
// title card over the four islands circling the market, without the buttons. Filmed like the
// trailer (a frame at a set time), so the orbit stops where the islands sit best.

export function TrailerCover() {
  // &lang=en: the English cover (CONTRABAY without Chinese, the English chop and lines).
  const q = new URLSearchParams(location.search);
  const en = q.get('lang') === 'en';
  const tall = q.get('format') === 'tall';
  return (
    <>
      <div className="menu-backdrop ready" aria-hidden="true">
        <MenuScene view={{ stage: 'title' }} onReady={markReady} />
      </div>
      <main className="menu-panel menu-title trailer-cover-panel" style={en ? { width: tall ? 390 : 340 } : undefined}>
        <header className="menu-logo">
          <span className="menu-title-mark">
            <h1>
              {en ? <GameTitle lang="en" showZh={false} /> : <GameTitle />}
            </h1>
            <CinnabarChop className="menu-title-chop" lang={en ? 'en' : 'zh'} />
          </span>
          <p className="menu-pitch">{en ? (
              <>
                Everyone schemes.
                <br />
                The dice decide.
              </>
            ) : (
              '各懷鬼胎，讓骰子決定命運'
            )}</p>
          <p>{en ? 'No sign-up · Free in your browser' : '有新手教學・免註冊・瀏覽器免費玩'}</p>
        </header>
      </main>
    </>
  );
}
