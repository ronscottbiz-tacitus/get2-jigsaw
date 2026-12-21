/**
 * The overview: what Get2Puzzle is, shown by letting you play with it. Seen on
 * a first visit (tracked in localStorage) and from "About" afterwards. "Start
 * playing" goes to the picker; choosing a clip or a picture opens the picker
 * with that puzzle selected.
 */
import { MotionProvider } from '../../cut/motion';
import { Torn } from '../ui/Torn';
import { CuratedGrid } from './CuratedGrid';
import { Hero } from './Hero';
import { LiveRow } from './LiveRow';
import { Pricing } from './Pricing';
import { RotationDemo } from './RotationDemo';
import { Wager } from './Wager';

interface Props {
  onStart: () => void;
  /** Open the picker with this puzzle preselected. */
  onPick: (contentType: 'static' | 'video', src: string) => void;
}

export function Welcome({ onStart, onPick }: Props) {
  return (
    <MotionProvider>
      <div className="overview">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="topbar">
          <Torn seed={11} sides="bottom" depth={10} className="" />
          <div className="container">
            <a href="https://get2.one" target="_blank" rel="noopener noreferrer" aria-label="Get2, the studio behind this puzzle">
              <span className="mark" />
            </a>
            <button type="button" className="btn" onClick={onStart}>
              Start playing
            </button>
          </div>
        </header>
        <main id="main">
          <Hero onStart={onStart} />
          <RotationDemo />
          <LiveRow onPick={(src) => onPick('video', src)} />
          <CuratedGrid onPick={onPick} />
          <Wager />
          <Pricing onStart={onStart} />
        </main>
        <footer className="foot">
          <Torn seed={71} sides="top" depth={18} className="torn__face--kraft" />
          <div className="container foot__row">
            <p className="foot__name">
              <span className="mark foot__mark" role="img" aria-label="Get2" />
              <span>Puzzle</span>
            </p>
            <a href="https://get2.one" target="_blank" rel="noopener noreferrer">
              Made by Get2
            </a>
          </div>
        </footer>
      </div>
    </MotionProvider>
  );
}
