/**
 * The optional $5 wager, worked out live. Choose a puzzle, drag the moment you
 * finish, and see what is left of the $10 pot. Every figure comes from the
 * same functions that settle the bet in the game.
 */
import { useState, type CSSProperties } from 'react';
import { WAGER_POT, WAGER_STAKE, wagerNet, wagerParSeconds, wagerPot } from '../../game/constants';
import type { Difficulty } from '../../game/types';
import { Torn } from '../ui/Torn';

const COUNTS = [25, 48, 96];
const TIERS: [Difficulty, string][] = [
  ['easy', 'Easy'],
  ['moderate', 'Moderate'],
  ['hard', 'Hard'],
];

const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

export function Wager() {
  const [count, setCount] = useState(48);
  const [tier, setTier] = useState<Difficulty>('moderate');
  /** Finish time as a share of the pot's whole life. */
  const [share, setShare] = useState(0.3);
  const par = wagerParSeconds(count, tier);
  const at = Math.round(par * 2 * share);
  const pot = wagerPot(at, par);
  const net = wagerNet(at, par);
  const said =
    Math.abs(net) < 0.005 ? 'You break even.' : net > 0 ? `You win $${net.toFixed(2)}.` : `You lose $${Math.abs(net).toFixed(2)}.`;

  return (
    <section className="wager" aria-labelledby="wager-title">
      <Torn seed={53} sides="both" depth={20} className="torn__face--pear" />
      <div className="container wager__grid">
        <div className="wager__text">
          <h2 id="wager-title">Bet five on yourself.</h2>
          <p className="lead">
            Play money, matched to a ${WAGER_POT} pot that burns down while you solve.
          </p>
          <div className="pills" role="group" aria-label="Pieces">
            {COUNTS.map((n) => (
              <button key={n} type="button" className="pill" aria-pressed={count === n} onClick={() => setCount(n)}>
                {n} pieces
              </button>
            ))}
          </div>
          <div className="pills" role="group" aria-label="Wager difficulty">
            {TIERS.map(([id, name]) => (
              <button key={id} type="button" className="pill" aria-pressed={tier === id} onClick={() => setTier(id)}>
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="wager__pot">
          <output className="wager__figure" htmlFor="wager-finish">
            ${pot.toFixed(2)}
          </output>
          <p className="wager__said">
            Finish in {clock(at)}. {said}
          </p>
          <label className="wager__fuse">
            <span className="visually-hidden">When you finish</span>
            <input
              id="wager-finish"
              name="finish"
              type="range"
              className="slider"
              min={0}
              max={1}
              step={0.01}
              value={share}
              aria-valuetext={`Finish in ${clock(at)}, pot $${pot.toFixed(2)}`}
              style={{ '--burnt': `${share * 100}%` } as CSSProperties}
              onChange={(e) => setShare(Number(e.target.value))}
            />
          </label>
          <dl className="wager__marks">
            <div>
              <dt>Start</dt>
              <dd>${WAGER_POT} pot</dd>
            </div>
            <div>
              <dt>{clock(par)}</dt>
              <dd>${WAGER_STAKE}, even</dd>
            </div>
            <div>
              <dt>{clock(par * 2)}</dt>
              <dd>Nothing left</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
