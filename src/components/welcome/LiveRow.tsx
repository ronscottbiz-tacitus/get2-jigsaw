/**
 * "Live, moving puzzles." The five clips, cut as five neighbours from one
 * strip, so the tabs of one fit the next. Each plays only on screen; choosing
 * one opens the picker with it selected.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { VIDEOS } from '../../content/library';
import { cutBoard } from '../../cut/cut';
import { PauseButton, useMotion } from '../../cut/motion';
import { LiveVideo } from '../ui/LiveVideo';
import { Torn } from '../ui/Torn';

export function LiveRow({ onPick }: { onPick: (src: string) => void }) {
  const { moving } = useMotion();
  const strip = useRef<HTMLUListElement>(null);
  const [size, setSize] = useState({ w: 1312, h: 400 });

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const measure = () => {
      const first = el.firstElementChild as HTMLElement | null;
      if (first?.offsetWidth) setSize({ w: first.offsetWidth * VIDEOS.length, h: first.offsetWidth * 1.42 });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  const cut = useMemo(() => cutBoard(1, VIDEOS.length, size.w, size.h, 12, { outer: { top: 'any', bottom: 'in' } }), [size]);
  const cell = size.w / VIDEOS.length;

  return (
    <section className="live" aria-labelledby="live-title">
      <Torn seed={29} sides="both" depth={22} className="torn__face--night" />
      <div className="container live__head">
        <h2 id="live-title">Live, moving puzzles.</h2>
        <p className="lead">Five looping clips. The footage keeps running in every piece while you solve it.</p>
      </div>
      <div className="live__rail">
        <ul ref={strip} className="live__strip">
          {VIDEOS.map((v, i) => {
            const p = cut.pieces[i];
            return (
              <li key={v.key}>
                <button type="button" onClick={() => onPick(v.src)} aria-label={`Play ${v.name}`} style={{ paddingTop: size.h }}>
                  <span
                    className="live__piece"
                    style={{
                      left: p.x - i * cell,
                      top: p.y,
                      width: p.w,
                      height: p.h,
                      clipPath: `path('${p.d}')`,
                    }}
                  >
                    <LiveVideo src={v.src} poster={v.poster} paused={!moving} />
                  </span>
                  <span className="live__name">{v.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="container live__foot">
        <PauseButton what="the clips" />
      </div>
    </section>
  );
}
