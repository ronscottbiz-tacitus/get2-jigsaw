/**
 * A sheet with a torn edge: seeded noise along the top and/or bottom, with a
 * paler fibre layer standing a couple of pixels proud behind it.
 */
import { useMemo, type CSSProperties } from 'react';
import { seeded } from '../../cut/cut';

function edge(seed: number, depth: number, n = 90): number[] {
  const rnd = seeded(seed);
  const slow = Array.from({ length: Math.ceil(n / 9) + 2 }, rnd);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / 9;
    const k = Math.floor(t);
    const f = t - k;
    const s = slow[k] + (slow[k + 1] - slow[k]) * (f * f * (3 - 2 * f));
    return (s * 0.75 + rnd() * 0.25) * depth;
  });
}

export function tornPath(seed: number, sides: 'top' | 'bottom' | 'both', depth = 14, proud = 0): string {
  const pts: string[] = [];
  const n = 90;
  if (sides === 'bottom') pts.push('0% 0%', '100% 0%');
  else edge(seed, depth, n).forEach((y, i) => pts.push(`${((i / n) * 100).toFixed(2)}% ${Math.max(0, y - proud).toFixed(1)}px`));
  if (sides === 'top') pts.push('100% 100%', '0% 100%');
  else
    edge(seed + 7, depth, n)
      .reverse()
      .forEach((y, i) => pts.push(`${(100 - (i / n) * 100).toFixed(2)}% calc(100% - ${Math.max(0, y - proud).toFixed(1)}px)`));
  return `polygon(${pts.join(', ')})`;
}

export function Torn({
  seed,
  sides,
  depth = 14,
  className,
}: {
  seed: number;
  sides: 'top' | 'bottom' | 'both';
  depth?: number;
  className: string;
}) {
  const [fringe, face] = useMemo<CSSProperties[]>(
    () => [
      { clipPath: tornPath(seed, sides, depth, 2.5) },
      { clipPath: tornPath(seed, sides, depth) },
    ],
    [seed, sides, depth],
  );
  return (
    <span className="torn" aria-hidden="true">
      <span className="torn__fringe" style={fringe} />
      <span className={`torn__face ${className}`} style={face} />
    </span>
  );
}
