import { BOARD_H, BOARD_OFFSET_X, BOARD_OFFSET_Y, BOARD_W, wagerColorFor, wagerUrgency } from '../game/constants';

interface Props {
  active: boolean;
  potNow: number;
  parSec: number;
  elapsedSec: number;
  boardX?: number;
  boardY?: number;
}

const PERIMETER = 2 * (BOARD_W + BOARD_H);

/** Point at arc-length `len` around the board's perimeter, starting at the
 * top-left corner and proceeding clockwise — matches the direction a native
 * <rect> path is drawn in, so the ember marker tracks the stroke exactly. */
function pointOnPerimeter(len: number): { x: number; y: number } {
  const l = ((len % PERIMETER) + PERIMETER) % PERIMETER;
  if (l <= BOARD_W) return { x: l, y: 0 };
  if (l <= BOARD_W + BOARD_H) return { x: BOARD_W, y: l - BOARD_W };
  if (l <= 2 * BOARD_W + BOARD_H) {
    return { x: BOARD_W - (l - BOARD_W - BOARD_H), y: BOARD_H };
  }
  return { x: 0, y: BOARD_H - (l - 2 * BOARD_W - BOARD_H) };
}

/**
 * Perimeter-tracing fuse overlay for wager mode. Sits on top of the board's
 * dashed outline and burns down (via strokeDasharray/strokeDashoffset) as
 * `elapsedSec` runs from 0 to `2 * parSec` — the same interval over which
 * `wagerPot` decays from $10 to $0 — so the visual and the payout hit zero
 * at the same instant with no separate math.
 */
export function FuseGauge({
  active,
  potNow,
  parSec,
  elapsedSec,
  boardX = BOARD_OFFSET_X,
  boardY = BOARD_OFFSET_Y,
}: Props) {
  if (!active) return null;

  const totalBurnSec = parSec * 2;
  const progress =
    totalBurnSec > 0 ? Math.min(1, Math.max(0, elapsedSec / totalBurnSec)) : 0;
  const urgency = wagerUrgency(potNow);
  const color = wagerColorFor(urgency);
  const burnedOut = progress >= 1;
  const tip = pointOnPerimeter(PERIMETER * (1 - progress));
  const strokeWidth = 5 + urgency * 2;
  const wick = { x: 0, y: 0, width: BOARD_W, height: BOARD_H, rx: 4, fill: 'none' } as const;

  return (
    <svg
      className="fuse"
      width={BOARD_W}
      height={BOARD_H}
      viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
      style={{ left: boardX, top: boardY }}
      aria-hidden="true"
    >
      {burnedOut ? (
        <rect {...wick} className="fuse__ash" strokeWidth={5} />
      ) : (
        <>
          <rect
            {...wick}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={PERIMETER}
            strokeDashoffset={PERIMETER * progress}
          />
          <circle cx={tip.x} cy={tip.y} r={7 + urgency * 3} fill={color} className="fuse__ember" />
        </>
      )}
    </svg>
  );
}
