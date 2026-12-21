/**
 * "Pick a puzzle" — where every round starts. Classic / Live tabs, category
 * filters, the library as a grid (with your best time on anything you've
 * solved at the current setup), and a setup panel: difficulty, piece count and
 * the optional $5 wager, decided BEFORE the clock starts. A saved in-progress
 * puzzle shows as a "Continue" card on top.
 *
 * The setup panel shows the chosen picture already cut (CutPreview), so every
 * setting changes something you can see.
 *
 * Desktop: grid + sticky setup panel side by side. Phone: grid, then the setup
 * panel, with a sticky Start bar pinned to the bottom of the screen.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_DIFFICULTY,
  DEFAULT_PIECE_COUNT,
  DEFAULT_PIECE_COUNT_PHONE,
  MOBILE_BREAKPOINT,
  WAGER_STAKE,
  formatMoney,
  isPhoneViewport,
  wagerParSeconds,
} from '../../game/constants';
import type { ContentType, Difficulty, PuzzleConfig } from '../../game/types';
import {
  CATEGORIES,
  IMAGES,
  VIDEOS,
  type Category,
} from '../../content/library';
import {
  bestTimeForConfig,
  getLastSetup,
  getWagerBalance,
  setLastSetup,
} from '../../game/persistence';
import { LiveVideo } from '../ui/LiveVideo';
import { Torn } from '../ui/Torn';
import { Wordmark } from '../ui/Wordmark';
import { CutPreview } from './CutPreview';

export interface ResumeInfo {
  title: string;
  summary: string;
  thumb: string;
}

interface Props {
  /** Preselect this item (e.g. a tile tapped on the overview page). */
  initial?: { contentType: ContentType; src: string };
  resume: ResumeInfo | null;
  onResume: () => void;
  onStart: (config: PuzzleConfig) => void;
  onOverview: () => void;
}

interface Tile {
  id: string;
  contentType: ContentType;
  src: string;
  thumb: string;
  name: string;
  category: string;
}

const CATEGORY_SHORT: Record<Category, string> = {
  'Landscapes / Nature': 'Landscapes',
  'Animals / Wildlife': 'Animals',
  'Architecture / Cityscapes': 'Cities',
  'Space / Cosmic': 'Space',
  'Abstract / Pattern Art': 'Abstract',
  'Florals / Botanical': 'Florals',
};

const CLASSIC_TILES: Tile[] = IMAGES.map((i) => ({
  id: `img-${i.key}`,
  contentType: 'static',
  src: i.full,
  thumb: i.thumb,
  name: i.name,
  category: i.category,
}));
const LIVE_TILES: Tile[] = VIDEOS.map((v) => ({
  id: `vid-${v.key}`,
  contentType: 'video',
  src: v.src,
  thumb: v.poster,
  name: v.name,
  category: 'Live',
}));

const TIERS: { id: Difficulty; label: string; sub: string }[] = [
  { id: 'easy', label: 'Easy', sub: 'No rotation' },
  { id: 'moderate', label: 'Moderate', sub: 'Quarter turns' },
  { id: 'hard', label: 'Hard', sub: 'Free spin' },
];
const COUNTS = [25, 48, 96];

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function useIsPhone() {
  const [phone, setPhone] = useState(isPhoneViewport);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
    const on = (e: MediaQueryListEvent) => setPhone(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return phone;
}

export function Picker({ initial, resume, onResume, onStart, onOverview }: Props) {
  const isPhone = useIsPhone();
  const last = useMemo(getLastSetup, []);

  const initialTile =
    (initial &&
      [...CLASSIC_TILES, ...LIVE_TILES].find(
        (t) => t.contentType === initial.contentType && t.src === initial.src,
      )) ||
    CLASSIC_TILES[0];

  const [mode, setMode] = useState<ContentType>(initialTile.contentType);
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [selectedId, setSelectedId] = useState(initialTile.id);
  const [difficulty, setDifficulty] = useState<Difficulty>(last?.difficulty ?? DEFAULT_DIFFICULTY);
  const [pieceCount, setPieceCount] = useState<number>(
    last?.pieceCount ?? (isPhoneViewport() ? DEFAULT_PIECE_COUNT_PHONE : DEFAULT_PIECE_COUNT),
  );
  const [wager, setWager] = useState(false);
  const balance = useMemo(getWagerBalance, []);

  const tiles =
    mode === 'video'
      ? LIVE_TILES
      : CLASSIC_TILES.filter((t) => category === 'all' || t.category === category);
  const selected =
    [...CLASSIC_TILES, ...LIVE_TILES].find((t) => t.id === selectedId) ?? CLASSIC_TILES[0];
  const par = wagerParSeconds(pieceCount, difficulty);
  const selectedBest = bestTimeForConfig(selected.contentType, selected.src, difficulty, pieceCount);

  const switchMode = (m: ContentType) => {
    setMode(m);
    if (selected.contentType !== m) {
      setSelectedId((m === 'video' ? LIVE_TILES : CLASSIC_TILES)[0].id);
    }
  };

  const start = () => {
    setLastSetup({ difficulty, pieceCount });
    onStart({
      contentType: selected.contentType,
      src: selected.src,
      difficulty,
      pieceCount,
      wager,
    });
  };

  const setup = (
    <aside className="setup" aria-label="Puzzle setup">
      <CutPreview
        src={selected.src}
        poster={selected.thumb}
        video={selected.contentType === 'video'}
        name={selected.name}
        pieceCount={pieceCount}
        difficulty={difficulty}
      />
      <div className="setup__name">
        <h2>{selected.name}</h2>
        <p>{selectedBest != null ? `Your best here: ${fmt(selectedBest)}` : 'Not solved at this setup yet'}</p>
      </div>

      <fieldset className="choice">
        <legend>Difficulty</legend>
        {TIERS.map((t) => (
          <button key={t.id} type="button" className="pill" aria-pressed={difficulty === t.id} onClick={() => setDifficulty(t.id)}>
            {t.label}
            <small>{t.sub}</small>
          </button>
        ))}
      </fieldset>

      <fieldset className="choice">
        <legend>Pieces</legend>
        {COUNTS.map((n) => (
          <button key={n} type="button" className="pill" aria-pressed={pieceCount === n} onClick={() => setPieceCount(n)}>
            {n}
          </button>
        ))}
        {isPhone && pieceCount === 96 && (
          <p className="choice__note">96 pieces get very small on a phone. 25 or 48 plays best here.</p>
        )}
      </fieldset>

      <label className="stake">
        <input type="checkbox" name="wager" checked={wager} onChange={() => setWager((w) => !w)} />
        <span>
          <strong>Wager ${WAGER_STAKE} on this one</strong>
          <span>
            Your ${WAGER_STAKE} is matched into a $10 pot that shrinks as you play. Beat {fmt(par)} to come out
            ahead. Play money only.
          </span>
        </span>
      </label>

      {!isPhone && (
        <button type="button" className="btn btn--primary btn--wide" onClick={start}>
          Start puzzle
        </button>
      )}
    </aside>
  );

  return (
    <div className="picker">
      <header className="topbar">
        <Torn seed={11} sides="bottom" depth={10} className="" />
        <div className="container">
          <button type="button" className="picker__home" onClick={onOverview} aria-label="About Get2Puzzle">
            <Wordmark />
          </button>
          <div className="picker__aside">
            {balance !== 0 && (
              <span className="picker__balance">
                {isPhone ? '' : 'Wager balance '}
                {formatMoney(balance)}
              </span>
            )}
            <button type="button" className="text-btn" onClick={onOverview}>
              About Get2Puzzle
            </button>
          </div>
        </div>
      </header>

      <div className="container picker__body">
        <main>
          {resume && (
            <section className="resume" aria-label="Puzzle in progress">
              <img src={resume.thumb} alt="" width={600} height={335} />
              <div>
                <h2>{resume.title}</h2>
                <p>{resume.summary}</p>
              </div>
              <button type="button" className="btn" onClick={onResume}>
                Continue
              </button>
            </section>
          )}
          <div className="picker__head">
            <h1>Pick a puzzle</h1>
            <div className="pills" role="tablist" aria-label="Puzzle type">
              {(
                [
                  ['static', 'Classic'],
                  ['video', 'Live'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  className="pill"
                  aria-selected={mode === id}
                  onClick={() => switchMode(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {mode === 'static' ? (
            <div className="filters" role="group" aria-label="Category">
              {(['all', ...CATEGORIES] as const).map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>
                  {c === 'all' ? 'All' : CATEGORY_SHORT[c]}
                </button>
              ))}
            </div>
          ) : (
            <p className="picker__live">
              Every piece is a sliver of a looping video. The picture keeps moving while you solve it.
            </p>
          )}
          <div className="tiles">
            {tiles.map((t) => {
              const on = t.id === selected.id;
              const best = bestTimeForConfig(t.contentType, t.src, difficulty, pieceCount);
              return (
                <button
                  key={t.id}
                  type="button"
                  className="tile"
                  aria-pressed={on}
                  onClick={() => setSelectedId(t.id)}
                  onDoubleClick={() => {
                    setSelectedId(t.id);
                    if (!isPhone) setTimeout(start, 0);
                  }}
                >
                  <span className="tile__picture">
                    {t.contentType === 'video' ? (
                      <LiveVideo src={t.src} poster={t.thumb} />
                    ) : (
                      <img src={t.thumb} alt="" loading="lazy" width={600} height={335} />
                    )}
                  </span>
                  <span className="tile__name">{t.name}</span>
                  {best != null && <span className="tile__best">Best {fmt(best)}</span>}
                </button>
              );
            })}
          </div>
          {isPhone && setup}
        </main>
        {!isPhone && setup}
      </div>

      {isPhone && (
        <div className="startbar">
          <img src={selected.thumb} alt="" width={600} height={335} />
          <p>
            <strong>{selected.name}</strong>
            <span>
              {TIERS.find((t) => t.id === difficulty)!.label}, {pieceCount} pieces
              {wager ? ', $5 wager' : ''}
            </span>
          </p>
          <button type="button" className="btn btn--primary" onClick={start}>
            Start
          </button>
        </div>
      )}
    </div>
  );
}
