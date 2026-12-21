/**
 * Slim in-game top bar: back to the picker, what you're playing, progress,
 * timer, the live wager pot (only while a bet is in play) and settings.
 * Setup (difficulty, piece count, Classic/Live, image) lives in the picker now,
 * so nothing here restarts the puzzle.
 */
import { WAGER_POT } from '../../game/constants';
import { ChevronLeftIcon, SettingsIcon } from '../ui/icons';
import { Torn } from '../ui/Torn';

interface Props {
  title: string;
  metaLabel: string;
  solvedCount: number;
  totalPieces: number;
  timeLabel: string;
  timerHidden: boolean;
  onToggleTimer: () => void;
  wagerActive: boolean;
  wagerPot: number;
  wagerLost: boolean;
  isPhone: boolean;
  onBack: () => void;
  onOpenSettings: () => void;
}

export function GameBar(p: Props) {
  const done = p.totalPieces ? p.solvedCount / p.totalPieces : 0;
  return (
    <header className="gamebar">
      <Torn seed={17} sides="bottom" depth={8} className="" />
      <button type="button" className="gamebar__back" onClick={p.onBack} aria-label="Back to puzzles">
        <ChevronLeftIcon size={22} />
        <span>Puzzles</span>
      </button>
      <div className="gamebar__title">
        <h1>{p.title}</h1>
        <p>{p.metaLabel}</p>
      </div>
      <div className="gamebar__progress">
        <div
          className="meter"
          role="progressbar"
          aria-label="Pieces placed"
          aria-valuemin={0}
          aria-valuemax={p.totalPieces}
          aria-valuenow={p.solvedCount}
        >
          <span style={{ transform: `scaleX(${done})` }} />
        </div>
        <span className="gamebar__count">
          {p.solvedCount} of {p.totalPieces}
        </span>
      </div>
      <button
        type="button"
        className="gamebar__timer"
        onClick={p.onToggleTimer}
        title={p.timerHidden ? 'Show timer' : 'Hide timer'}
        aria-label={p.timerHidden ? 'Show timer' : 'Hide timer'}
      >
        {p.timerHidden ? 'Timer off' : p.timeLabel}
      </button>
      {p.wagerActive && (
        <div className={`pot${p.wagerLost ? ' is-lost' : ''}`} title="Wager pot">
          <strong>${p.wagerPot.toFixed(2)}</strong>
          {p.wagerLost ? (
            <span>Wager lost</span>
          ) : (
            <span className="meter meter--pot" aria-hidden="true">
              <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, p.wagerPot / WAGER_POT))})` }} />
            </span>
          )}
        </div>
      )}
      <button type="button" className="gamebar__settings" onClick={p.onOpenSettings} aria-label="Puzzle settings">
        <SettingsIcon size={22} />
      </button>
    </header>
  );
}
