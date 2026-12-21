/**
 * "Curated images. Every difficulty." The twelve photographs as one run of
 * type, each name led by a piece cut from its own picture. Choosing a name
 * opens the picker with that puzzle selected.
 */
import { useMemo } from 'react';
import { IMAGES } from '../../content/library';
import { cutBoard } from '../../cut/cut';

/** Pictures whose subject sits off centre: [background-size, position]. */
const CROP: Record<string, [string, string]> = {
  'snow-leopard': ['auto 140%', '100% 0%'],
  'solar-sys': ['auto 100%', '12% 50%'],
};
const W = 112;
const H = 88;

export function CuratedGrid({ onPick }: { onPick: (contentType: 'static' | 'video', src: string) => void }) {
  // the middle piece of a small board has a tab or a notch on all four sides
  const shapes = useMemo(
    () => IMAGES.map((_, i) => cutBoard(3, 3, W * 3, H * 3, 60 + i).pieces[4]),
    [],
  );
  return (
    <section className="library" aria-labelledby="library-title">
      <div className="container">
        <div className="library__head">
          <h2 id="library-title">Curated images. Every difficulty.</h2>
          <p className="lead">Two each of landscapes, animals, cities, space, abstracts and florals.</p>
        </div>
        <ul className="library__run">
          {IMAGES.map((im, i) => {
            const p = shapes[i];
            return (
              <li key={im.key}>
                <button type="button" onClick={() => onPick('static', im.full)} aria-label={`Play ${im.name}`}>
                  <span className="library__chip">
                    <span
                      style={{
                        width: p.w,
                        height: p.h,
                        clipPath: `path('${p.d}')`,
                        backgroundImage: `url('${im.thumb}')`,
                        backgroundSize: CROP[im.key]?.[0],
                        backgroundPosition: CROP[im.key]?.[1],
                      }}
                    />
                  </span>
                  {im.name}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
