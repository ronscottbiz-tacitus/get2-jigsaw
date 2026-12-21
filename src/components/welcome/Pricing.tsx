/**
 * The close: what it costs, one look at the real board, and the way in.
 * Premium is named as coming, with no sign-up, until there is somewhere for a
 * sign-up to go (see `joinWaitlist` in src/content/tiers.ts: it only ever
 * wrote to the visitor's own browser).
 */
import { FREE_PERKS, PREMIUM_PERKS } from '../../content/tiers';

export function Pricing({ onStart }: { onStart: () => void }) {
  return (
    <section className="close" aria-labelledby="close-title">
      <div className="container close__grid">
        <div className="close__text">
          <h2 id="close-title">Play free.</h2>
          <ul className="close__list">
            {FREE_PERKS.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <button type="button" className="btn btn--primary" onClick={onStart}>
            Start playing
          </button>
          <p className="close__later">
            Premium is coming later. {PREMIUM_PERKS[0]}.
          </p>
        </div>
        <figure className="close__board">
          <img
            src="/uploads/screens/board.jpg"
            width={1600}
            height={1000}
            loading="lazy"
            alt="The game board with a Live jellyfish puzzle partly solved, loose pieces lying around it"
          />
        </figure>
      </div>
    </section>
  );
}
