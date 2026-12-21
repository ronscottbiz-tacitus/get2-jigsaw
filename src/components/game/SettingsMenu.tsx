/**
 * Everything you set once and forget mid-puzzle: board surface, sound, timer,
 * buying hints with the wager balance, restarting, and the how-to-play line.
 * A panel under the top bar on desktop, a bottom sheet on phones.
 */
import { useRef } from 'react';
import { BG_PRESETS, bgCssFor, formatMoney } from '../../game/constants';
import { CloseIcon } from '../ui/icons';
import { useDialogFocus } from '../ui/useDialogFocus';

interface Props {
  isPhone: boolean;
  helpText: string;
  bgColor: string;
  onSetBgColor: (hex: string) => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  timerHidden: boolean;
  onToggleTimer: () => void;
  hintPackSize: number;
  hintPackPrice: number;
  wagerBalance: number;
  onBuyHints: () => void;
  onRestart: () => void;
  onOverview?: () => void;
  onClose: () => void;
}

function Switch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" role="switch" className="switch" aria-checked={on} onClick={onClick}>
      {label}
      <span className="switch__track" aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

export function SettingsMenu(p: Props) {
  const panel = useRef<HTMLDivElement>(null);
  useDialogFocus(panel, p.onClose);
  const canBuy = p.wagerBalance >= p.hintPackPrice;

  return (
    <div className="settings" onClick={p.onClose}>
      <div
        ref={panel}
        className="settings__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Puzzle settings"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h2>Settings</h2>
          <button type="button" className="icon-btn" onClick={p.onClose} aria-label="Close settings">
            <CloseIcon size={20} />
          </button>
        </header>
        <p className="settings__help">{p.helpText}</p>

        <fieldset className="surfaces">
          <legend>Table</legend>
          {BG_PRESETS.map((b) => (
            <button
              key={b.hex}
              type="button"
              onClick={() => p.onSetBgColor(b.hex)}
              aria-label={b.name}
              title={b.name}
              aria-pressed={b.hex === p.bgColor}
              style={{ background: b.css ?? bgCssFor(b.hex, 60) }}
            />
          ))}
        </fieldset>

        <div className="settings__switches">
          <Switch on={!p.soundMuted} onClick={p.onToggleSound} label="Sound" />
          <Switch on={!p.timerHidden} onClick={p.onToggleTimer} label="Show timer" />
        </div>

        <div className="settings__hints">
          <p>
            <strong>
              {p.hintPackSize} more hints for ${p.hintPackPrice.toFixed(2)}
            </strong>
            <span>Wager balance {formatMoney(p.wagerBalance)}</span>
          </p>
          <button type="button" className="pill" onClick={canBuy ? p.onBuyHints : undefined} disabled={!canBuy}>
            Buy
          </button>
        </div>

        <div className="settings__more">
          <button type="button" className="pill" onClick={p.onRestart}>
            Restart puzzle
          </button>
          {p.onOverview && (
            <button type="button" className="text-btn" onClick={p.onOverview}>
              About Get2Puzzle
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
