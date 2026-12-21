import { describe, expect, it } from 'vitest';
import { cutBoard } from './cut';

describe('cutBoard', () => {
  it('cuts one piece per cell and is the same every time for a seed', () => {
    const a = cutBoard(4, 5, 700, 520, 7);
    expect(a.pieces).toHaveLength(20);
    expect(cutBoard(4, 5, 700, 520, 7)).toEqual(a);
    expect(cutBoard(4, 5, 700, 520, 8)).not.toEqual(a);
  });

  it('gives neighbours the same curve, so a placed piece leaves no gap', () => {
    const { pieces } = cutBoard(1, 2, 400, 200, 3);
    const nums = (p: (typeof pieces)[number]) =>
      [...p.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(
        (m) => [Number(m[1]) + p.x, Number(m[2]) + p.y] as const,
      );
    // points on the shared edge, in board coordinates, tab included
    const shared = (pts: (readonly [number, number])[]) =>
      pts
        .filter(([x, y]) => Math.abs(x - 200) < 70 && y > 1 && y < 199)
        .map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`)
        .sort();
    const [l, r] = pieces.map((p) => shared(nums(p)));
    expect(l.length).toBeGreaterThan(6);
    expect(l).toEqual(r);
  });
});
