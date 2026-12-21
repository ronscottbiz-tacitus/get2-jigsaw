/**
 * The in-play tools, as card-stock keys on a strip of paper under the table:
 * Rotate (Moderate only; Hard spins via the on-piece handle, Easy doesn't
 * rotate), Hint, Ghost preview and Sound. On phones Sound moves into settings
 * and a "More" button opens them, so every key stays thumb-sized. Once the
 * puzzle is solved the strip carries the way on instead.
 */
import type { ReactNode } from 'react';
import type { Difficulty } from '../../game/types';
import { BulbIcon, EyeIcon, MoreIcon, RotateIcon, VolumeIcon, VolumeOffIcon } from '../ui/icons';

interface Props {
  difficulty: Difficulty;
  canRotate: boolean;
  onRotate: () => void;
  hintsRemaining: number;
  hintAvailable: boolean;
  onHint: () => void;
  showGhost: boolean;
  onToggleGhost: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  isPhone: boolean;
  onOpenSettings: () => void;
  tip: string | null;
  solved: boolean;
  /** Solved, with the results still up: they carry the actions, not this strip. */
  quiet: boolean;
  onAllPuzzles: () => void;
  onNext?: () => void;
}

function Key({
  children,
  ariaLabel,
  onClick,
  disabled,
  pressed,
  primary,
  title,
}: {
  children: ReactNode;
  ariaLabel?: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  primary?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      className={`btn key${primary ? ' btn--primary' : ''}`}
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled || undefined}
      aria-pressed={pressed}
      aria-label={ariaLabel}
      title={title}
    >
      {children}
    </button>
  );
}

export function Dock(p: Props) {
  if (p.quiet) return <div className="dock" />;
  if (p.solved) {
    return (
      <nav className="dock" aria-label="What next">
        <p className="dock__tip" />
        <div className="dock__keys">
          {p.onNext && (
            <Key primary onClick={p.onNext}>
              Next puzzle
            </Key>
          )}
          <Key onClick={p.onAllPuzzles}>All puzzles</Key>
        </div>
      </nav>
    );
  }
  return (
    <nav className="dock" aria-label="Puzzle tools">
      <p className="dock__tip" aria-live="polite">
        {p.tip}
      </p>
      <div className="dock__keys">
        {p.difficulty === 'moderate' && (
          <Key
            primary
            onClick={p.onRotate}
            disabled={!p.canRotate}
            title={p.canRotate ? 'Turn the selected piece a quarter' : 'Select a piece first'}
          >
            {!p.isPhone && <RotateIcon />}
            Rotate
          </Key>
        )}
        <Key
          onClick={p.onHint}
          disabled={!p.hintAvailable || p.hintsRemaining <= 0}
          ariaLabel={`Hint, ${p.hintsRemaining} left`}
          title={p.hintsRemaining <= 0 ? 'Out of hints. Buy more in settings' : 'Show where a piece goes'}
        >
          {!p.isPhone && <BulbIcon />}
          Hint
          <span className="key__count">{p.hintsRemaining}</span>
        </Key>
        <Key onClick={p.onToggleGhost} pressed={p.showGhost} title="Faint preview of the finished picture">
          {!p.isPhone && <EyeIcon />}
          Ghost
        </Key>
        {p.isPhone ? (
          <Key ariaLabel="More options" onClick={p.onOpenSettings}>
            <MoreIcon size={20} />
          </Key>
        ) : (
          <Key
            ariaLabel={p.soundMuted ? 'Sound off' : 'Sound on'}
            title={p.soundMuted ? 'Sound off' : 'Sound on'}
            onClick={p.onToggleSound}
          >
            {p.soundMuted ? <VolumeOffIcon /> : <VolumeIcon />}
          </Key>
        )}
      </div>
    </nav>
  );
}
