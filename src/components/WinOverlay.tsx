/**
 * Completion: two parts.
 *  - <WinReveal> sits inside the (scaled) stage: the finished picture (or the
 *    looping video) dissolves in over the pieces, so the cut lines heal, and
 *    the die's punched-out bits fly off once.
 *  - <WinCard> is the results, rendered OUTSIDE the stage so it stays readable
 *    where the stage is scaled down. On a desktop it stands beside the finished
 *    picture, never over it; on a phone it is a bottom sheet. Finish time,
 *    personal best, wager result, this config's best times, and "Up next" so a
 *    solve leads straight into another puzzle.
 */
import { useRef, type CSSProperties } from 'react';
import { BOARD_H, BOARD_W, formatMoney } from '../game/constants';
import { CloseIcon } from './ui/icons';
import { useDialogFocus } from './ui/useDialogFocus';

/* ----------------------------------------------------------------------- */

interface RevealProps {
  isImageMode: boolean;
  imageSrc: string;
  poster?: string;
  boardX: number;
  boardY: number;
  setRevealVideoRef: (el: HTMLVideoElement | null) => void;
}

/** Bits punched out of the sheet by the cutting die, thrown once on a solve.
 * Fixed angles, so it looks the same every time you win. */
const CHADS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.16;
  const reach = 1 + (i % 4) * 0.12;
  return {
    '--x': `${Math.cos(angle) * 520 * reach}px`,
    '--y': `${Math.sin(angle) * 340 * reach}px`,
    '--turn': `${(i % 2 ? 1 : -1) * (160 + i * 23)}deg`,
    '--size': `${26 + (i % 4) * 8}px`,
  } as CSSProperties;
});

export function WinReveal({ isImageMode, imageSrc, poster, boardX, boardY, setRevealVideoRef }: RevealProps) {
  return (
    <>
      <div className="chads" aria-hidden="true" style={{ left: boardX + BOARD_W / 2, top: boardY + BOARD_H / 2 }}>
        {CHADS.map((c, i) => (
          <span key={i} style={c} />
        ))}
      </div>
      <div className="reveal" style={{ left: boardX, top: boardY, width: BOARD_W, height: BOARD_H }}>
        {isImageMode ? (
          <div style={{ backgroundImage: `url('${imageSrc}')` }} />
        ) : (
          <video ref={setRevealVideoRef} poster={poster} muted loop playsInline autoPlay />
        )}
      </div>
    </>
  );
}

/* ----------------------------------------------------------------------- */

export interface UpNextItem {
  key: string;
  label: string;
  thumb: string;
  live: boolean;
  onPick: () => void;
}

interface CardProps {
  title: string;
  metaLabel: string;
  timeLabel: string;
  bestTimes: number[];
  currentTime: number;
  /** net $ from a wager round that just resolved (+won / −lost); null if none. */
  wagerResultNet?: number | null;
  wagerBalance: number;
  upNext: UpNextItem[];
  isPhone: boolean;
  onAllPuzzles: () => void;
  onDismiss: () => void;
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function WinCard(p: CardProps) {
  const panel = useRef<HTMLElement>(null);
  // a sheet over the board on a phone; a panel beside it everywhere else
  useDialogFocus(panel, p.onDismiss, p.isPhone);
  const isBest = p.bestTimes.length > 0 && p.bestTimes[0] === p.currentTime;
  const badge = p.bestTimes.length === 1 ? 'Your first solve here.' : isBest ? 'A new personal best.' : null;
  const wagerWon = p.wagerResultNet != null && p.wagerResultNet >= 0;
  const wagerText =
    p.wagerResultNet == null
      ? null
      : `${p.wagerResultNet >= 0 ? '+' : '−'}$${Math.abs(p.wagerResultNet).toFixed(2)}`;
  const thisIndex = p.bestTimes.indexOf(p.currentTime);
  const next = p.upNext[0];

  return (
    <section ref={panel} className="results" role={p.isPhone ? 'dialog' : 'region'} aria-label="Puzzle solved" tabIndex={-1}>
      <button type="button" className="icon-btn results__close" onClick={p.onDismiss} aria-label="Close and view the finished puzzle" title="View the finished puzzle">
        <CloseIcon size={20} />
      </button>
      <div className="results__head">
        <h2 role="status">Solved in {p.timeLabel}</h2>
        <p>
          {p.title}, {p.metaLabel}
        </p>
        {badge && <p className="results__badge">{badge}</p>}
      </div>

      {wagerText != null && (
        <div className={`results__wager${wagerWon ? '' : ' is-lost'}`}>
          <p>Wager {wagerWon ? 'won' : 'lost'}</p>
          <strong>{wagerText}</strong>
          <p>Balance now {formatMoney(p.wagerBalance)}</p>
        </div>
      )}

      {p.bestTimes.length > 0 && (
        <div className="results__times">
          <h3>Best times</h3>
          <ol>
            {p.bestTimes.slice(0, 3).map((t, i) => (
              <li key={i} aria-current={i === thisIndex || undefined}>
                {fmt(t)}
                {i === thisIndex && <span>this one</span>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {p.upNext.length > 0 && (
        <div className="results__next">
          <h3>Up next</h3>
          <div>
            {p.upNext.map((u) => (
              <button key={u.key} type="button" className="tile" onClick={u.onPick}>
                <span className="tile__picture">
                  <img src={u.thumb} alt="" />
                </span>
                <span className="tile__name">{u.label}</span>
                {u.live && <span className="tile__best">Live</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="results__actions">
        {next && (
          <button type="button" className="btn btn--primary" onClick={next.onPick}>
            Next puzzle
          </button>
        )}
        <button type="button" className="btn" onClick={p.onAllPuzzles}>
          All puzzles
        </button>
      </div>
    </section>
  );
}
