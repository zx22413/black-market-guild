import { useEffect } from 'react';
import { CinnabarChop, GameTitle } from '../../skin/titleMark';
import qrUrl from './qr-video.svg';
import qrUrlEn from './qr-video-en.svg';

// The trailer's overlays (/v07.html?dev=trailer&part=card&card=…), saved as transparent PNGs by
// scripts/trailer/still.ts and laid over the footage by the edit:
//   card=caption&text=…   one line at the foot of the frame (&place=top: at the top); [brackets] mark the gold words
//   card=genre            what kind of game this is, over the opening's crane
//   card=end              the title, how to play and the QR code (to ?src=video; &lang=en: to ?src=video&lang=en); &lines=v08: the V0.8 trailer's lines

/** The lines and QR code, as the edit lays them (scripts/trailer/edit.ts asks for the same ones). */
export const END_LINES = { hook: '誰在護航？誰在打劫？', facts: '單人對電腦約 10 分鐘・免註冊・瀏覽器免費玩', scan: '掃描立即玩' } as const;

/** The V0.8 trailer's end card: a V0.8 match has no fixed length, so it names no minutes. */
export const END_LINES_V08 = { hook: '兩種暗潮，只會來一種', facts: '有新手教學・免註冊・瀏覽器免費玩', scan: '掃描立即玩' } as const;

/** &lang=en: the same end card in English; its two facts are joined by a middle dot. */
export const END_LINES_V08_EN = { hook: 'Two tides. Only one comes.', facts: 'Tutorial included · No sign-up · Free in your browser', scan: 'Scan to play' } as const;

type EndLines = { readonly hook: string; readonly facts: string; readonly scan: string };

/** "a[b]c" → text with the bracketed part in gold. */
function gold(text: string) {
  return text.split(/(\[[^\]]*\])/).map((part, i) => (part.startsWith('[') ? <em key={i}>{part.slice(1, -1)}</em> : <span key={i}>{part}</span>));
}

function useReady() {
  useEffect(() => {
    void document.fonts.ready.then(() => {
      document.documentElement.dataset.cardReady = '1';
    });
  }, []);
}

function Caption({ text, top, en }: { readonly text: string; readonly top: boolean; readonly en: boolean }) {
  useReady();
  return (
    <div className={`trailer-card caption ${top ? 'top' : ''} ${en ? 'en' : ''}`}>
      <p>{gold(text)}</p>
    </div>
  );
}

function Genre({ en }: { readonly en: boolean }) {
  useReady();
  return (
    <div className="trailer-card genre">
      <p className={`genre-kind${en ? ' en' : ''}`}>
        <span>{en ? 'A 4-player game of' : '4 人的'}</span>
        <span>
          {en ? (
            <>
              <em>sea trade</em> × <em>bluffing</em>
            </>
          ) : (
            <>
              <em>航運貿易</em> × <em>心理博弈</em>
            </>
          )}
        </span>
      </p>
    </div>
  );
}

function End({ lines: END_LINES, en }: { readonly lines: EndLines; readonly en: boolean }) {
  useReady();
  const sep = en ? ' · ' : '・';
  const cut = END_LINES.facts.indexOf(sep);
  return (
    <div className="trailer-card end">
      <div className="end-copy">
        <div className="end-title">
          {en ? <GameTitle lang="en" showZh={false} /> : <GameTitle />}
          <CinnabarChop className="end-chop" lang={en ? 'en' : 'zh'} />
        </div>
        <p className="end-hook">{END_LINES.hook}</p>
        <p className="end-facts">
          {/* One line on a wide screen; on a portrait one it breaks after the first fact. */}
          <span>{END_LINES.facts.slice(0, cut)}</span>
          <span className="end-sep">{sep.trim()}</span>
          <span>{END_LINES.facts.slice(cut + sep.length)}</span>
        </p>
        <figure className="end-qr">
          <img src={en ? qrUrlEn : qrUrl} className={en ? 'en' : undefined} alt="" />
          <figcaption>{END_LINES.scan}</figcaption>
        </figure>
      </div>
    </div>
  );
}

export function TrailerCard() {
  const q = new URLSearchParams(location.search);
  const card = q.get('card');
  const en = q.get('lang') === 'en';
  if (card === 'end') return <End lines={q.get('lines') === 'v08' ? (en ? END_LINES_V08_EN : END_LINES_V08) : END_LINES} en={en} />;
  if (card === 'genre') return <Genre en={en} />;
  return <Caption text={q.get('text') ?? ''} top={q.get('place') === 'top'} en={en} />;
}
