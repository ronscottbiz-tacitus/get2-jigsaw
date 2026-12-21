/**
 * Jigsaw piece-shape generation.
 *
 * The one rule that must not be broken: every *interior* edge's tab/notch shape
 * is generated exactly once (into the `hEdge` / `vEdge` tables) and then
 * referenced by BOTH cells that share it. If each piece generated its own edges,
 * adjacent tabs and notches would not line up and the solved image would show
 * seams. `buildEdge` is also written so that tracing an edge from either
 * direction (t and 1-t) lands on identical control points.
 *
 * Ported from `Jigsaw Board.dc.html` → `randEdgeParams`, `buildEdge`,
 * `generateGeometry`.
 */
import {
  BOARD_W,
  BOARD_H,
  DESKTOP_LAYOUT,
  type StageLayout,
} from './constants';
import type { Difficulty, EdgeParams, Piece } from './types';

type Pt = { x: number; y: number };

export function randEdgeParams(): EdgeParams {
  return {
    dir: Math.random() < 0.5 ? 1 : -1,
    size: 0.85 + Math.random() * 0.45,
    pinch: 0.15 + Math.random() * 0.75,
  };
}

/**
 * Append one edge (from `P0` to `P1`) to an SVG path `d` string. A border edge
 * is a straight line; an interior edge is a symmetric tab/notch made of three
 * cubic Béziers. `outward` flips the bump to the other side of the line.
 */
export function buildEdge(
  P0: Pt,
  P1: Pt,
  isBorder: boolean,
  outward: boolean,
  params: Partial<EdgeParams>,
): string {
  if (isBorder) return ` L ${P1.x} ${P1.y}`;
  const dx = P1.x - P0.x;
  const dy = P1.y - P0.y;
  const L = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / L;
  const uy = dy / L;
  const nx = uy;
  const ny = -ux;
  const pt = (t: number): Pt => ({ x: P0.x + ux * t * L, y: P0.y + uy * t * L });
  // fixed, direction-symmetric params (t and 1-t both land on identical points)
  // so a shared edge traced from either neighbouring piece produces the exact
  // same curve — no seam / gap between them.
  const tN1 = 0.34;
  const tN2 = 0.66;
  const tS1 = 0.27;
  const tS2 = 0.73;
  const size = params.size ?? 1;
  const pinch = params.pinch ?? 0.5;
  const r = size * 0.17 * L;
  const sign = outward ? 1 : -1;
  const sox = nx * sign;
  const soy = ny * sign;
  const S1 = pt(tS1);
  const A = pt(tN1);
  const B = pt(tN2);
  const S2 = pt(tS2);
  const pinchAmt = pinch * r * 0.85;
  const bulgeAmt = r * 1.5;
  const c1a = { x: S1.x - sox * pinchAmt, y: S1.y - soy * pinchAmt };
  const c1b = { x: A.x - sox * pinchAmt * 0.55, y: A.y - soy * pinchAmt * 0.55 };
  const c2a = { x: A.x + sox * bulgeAmt, y: A.y + soy * bulgeAmt };
  const c2b = { x: B.x + sox * bulgeAmt, y: B.y + soy * bulgeAmt };
  const c3a = { x: B.x - sox * pinchAmt * 0.55, y: B.y - soy * pinchAmt * 0.55 };
  const c3b = { x: S2.x - sox * pinchAmt, y: S2.y - soy * pinchAmt };
  const f = (n: number) => n.toFixed(2);
  return (
    ` L ${f(S1.x)} ${f(S1.y)} C ${f(c1a.x)} ${f(c1a.y)} ${f(c1b.x)} ${f(c1b.y)} ${f(A.x)} ${f(A.y)}` +
    ` C ${f(c2a.x)} ${f(c2a.y)} ${f(c2b.x)} ${f(c2b.y)} ${f(B.x)} ${f(B.y)}` +
    ` C ${f(c3a.x)} ${f(c3a.y)} ${f(c3b.x)} ${f(c3b.y)} ${f(S2.x)} ${f(S2.y)} L ${P1.x} ${P1.y}`
  );
}

/** One cut between two corners: a classic jigsaw tab with a narrow neck and a round head. */
export interface Tab {
  /** +1 bulges to the left of the canonical direction, -1 to the right. */
  dir: 1 | -1;
  /** Head size, as a share of the piece's short side. */
  t: number;
  /** Small offsets that keep every tab a little different. */
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
}

/**
 * The ten points of one tab edge, traced from P0 to P1 (the canonical
 * direction). Shape after the well-known jigsaw generator by Draradech: three
 * cubic Béziers, shoulder, neck, head. `unit` is the piece's short side, so a
 * tab is the same size on a long edge as on a short one.
 */
export function tabPoints(P0: Pt, P1: Pt, tab: Tab, unit: number): Pt[] {
  const dx = P1.x - P0.x;
  const dy = P1.y - P0.y;
  const L = Math.hypot(dx, dy);
  const ux = dx / L;
  const uy = dy / L;
  // normal to the left of the direction of travel
  const nx = uy * tab.dir;
  const ny = -ux * tab.dir;
  const k = unit / L; // head size and offsets scale with the short side
  const t = tab.t * k;
  const { a, b, c, d, e } = { a: tab.a * k, b: tab.b * k, c: tab.c * k, d: tab.d * k, e: tab.e * k };
  const P = (along: number, across: number): Pt => ({
    x: P0.x + ux * along * L + nx * across * L,
    y: P0.y + uy * along * L + ny * across * L,
  });
  return [
    P(0, 0),
    P(0.2, a),
    P(0.5 + b + d, -t + c),
    P(0.5 - t + b, t + c),
    P(0.5 - 2 * t + b - d, 3 * t + c),
    P(0.5 + 2 * t + b - d, 3 * t + c),
    P(0.5 + t + b, t + c),
    P(0.5 + b + d, -t + c),
    P(0.8, e),
    P(1, 0),
  ];
}

const f2 = (n: number) => n.toFixed(2);

/** Path commands (after the start point) for a tab, forwards or reversed. */
export function tabPath(pts: Pt[], reverse: boolean): string {
  const q = reverse ? [...pts].reverse() : pts;
  const xy = (p: Pt) => `${f2(p.x)} ${f2(p.y)}`;
  return (
    ` C ${xy(q[1])} ${xy(q[2])} ${xy(q[3])}` +
    ` C ${xy(q[4])} ${xy(q[5])} ${xy(q[6])}` +
    ` C ${xy(q[7])} ${xy(q[8])} ${xy(q[9])}`
  );
}

/** A random tab for the game board, same family as the overview's seeded cuts. */
export function randTab(rnd: () => number = Math.random): Tab {
  const j = () => (rnd() - 0.5) * 0.08;
  return { dir: rnd() < 0.5 ? 1 : -1, t: 0.09 + rnd() * 0.02, a: j() * 0.5, b: j(), c: j() * 0.5, d: j() * 0.5, e: j() * 0.5 };
}

export interface PuzzleGeometry {
  pieces: Piece[];
  cellW: number;
  cellH: number;
  /** distance within which the magnetic pull toward a home/neighbour engages. */
  magnetRadius: number;
  /** hard tolerance for a connect / final snap. */
  snapTol: number;
}

/**
 * Build a full set of pieces for a `rows`x`cols` puzzle at the given difficulty.
 * The piece bounding box is padded by `min(cellW, cellH) * 0.4` on every side so
 * it always fully contains the tab bulge (an undersized pad causes visible gaps
 * between solved pieces). Pieces are positioned by shared grid coordinates, not
 * by an individually-computed offset.
 */
export function generateGeometry(
  rows: number,
  cols: number,
  difficulty: Difficulty,
  layout: StageLayout = DESKTOP_LAYOUT,
): PuzzleGeometry {
  const cellW = BOARD_W / cols;
  const cellH = BOARD_H / rows;
  const pad = Math.min(cellW, cellH) * 0.4;
  const boxW = cellW + 2 * pad;
  const boxH = cellH + 2 * pad;

  // shared per-edge tables: one entry per interior boundary, referenced by both
  // neighbours below. Each tab is built in its canonical direction (left to
  // right, top to bottom) and traced backwards by the piece that runs the other
  // way, so both neighbours get exactly the same curve.
  const unit = Math.min(cellW, cellH);
  const hEdge: Tab[][] = [];
  for (let r = 0; r < rows - 1; r++) {
    hEdge.push([]);
    for (let c = 0; c < cols; c++) hEdge[r].push(randTab());
  }
  const vEdge: Tab[][] = [];
  for (let r = 0; r < rows; r++) {
    vEdge.push([]);
    for (let c = 0; c < cols - 1; c++) vEdge[r].push(randTab());
  }
  const side = (from: Pt, to: Pt, t: Tab | null, reverse: boolean) => {
    if (!t) return ` L ${to.x} ${to.y}`;
    const pts = reverse ? tabPoints(to, from, t, unit) : tabPoints(from, to, t, unit);
    return tabPath(pts, reverse);
  };

  const traySlots = layout.tray
    ? trayScatterSlots(rows * cols, boxW, boxH, layout.tray)
    : null;

  const pieces: Piece[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellLeft = c * cellW;
      const cellTop = r * cellH;
      const TL = { x: pad, y: pad };
      const TR = { x: pad + cellW, y: pad };
      const BR = { x: pad + cellW, y: pad + cellH };
      const BL = { x: pad, y: pad + cellH };
      const topEdge = r > 0 ? hEdge[r - 1][c] : null;
      const rightEdge = c < cols - 1 ? vEdge[r][c] : null;
      const bottomEdge = r < rows - 1 ? hEdge[r][c] : null;
      const leftEdge = c > 0 ? vEdge[r][c - 1] : null;
      const d =
        side(TL, TR, topEdge, false) +
        side(TR, BR, rightEdge, false) +
        side(BR, BL, bottomEdge, true) +
        side(BL, TL, leftEdge, true);
      const pathD = `M ${TL.x} ${TL.y} ${d} Z`;
      const homeLeft = layout.boardX + cellLeft - pad;
      const homeTop = layout.boardY + cellTop - pad;
      let rotation = 0;
      if (difficulty === 'moderate') rotation = 90 * Math.floor(Math.random() * 4);
      else if (difficulty === 'hard') rotation = Math.random() * 360;
      const slot = traySlots ? traySlots[r * cols + c] : null;
      const scatterLeft = slot
        ? slot.left
        : Math.round(Math.random() * (layout.w - boxW));
      const scatterTop = slot
        ? slot.top
        : Math.round(Math.random() * (layout.h - boxH));
      const staggerDelay = Math.round(Math.random() * 150);
      const animDur = 480 + Math.round(Math.random() * 240);
      pieces.push({
        id: `${r}-${c}`,
        groupId: `${r}-${c}`,
        homeLeft,
        homeTop,
        curLeft: homeLeft,
        curTop: homeTop,
        scatterLeft,
        scatterTop,
        scatterRotation: rotation,
        rotation: 0,
        solved: false,
        boxW,
        boxH,
        bgPosX: -(cellLeft - pad),
        bgPosY: -(cellTop - pad),
        pathD,
        staggerDelay,
        animDur,
        zOrder: 0,
      });
    }
  }

  return {
    pieces,
    cellW,
    cellH,
    magnetRadius: Math.min(cellW, cellH) * 0.9,
    snapTol: Math.max(14, Math.min(cellW, cellH) * 0.24),
  };
}

/**
 * Spread `n` pieces evenly across a tray region (the phone layout's area below
 * the board): a jittered grid sized to the tray's aspect, slots shuffled so
 * neighbours on the board don't land next to each other. Unlike the desktop's
 * fully random scatter this keeps pieces from piling up on a small screen.
 * Returns the top-left of each piece's padded bounding box, kept inside the
 * tray.
 */
export function trayScatterSlots(
  n: number,
  boxW: number,
  boxH: number,
  tray: { x: number; y: number; w: number; h: number },
): { left: number; top: number }[] {
  const cols = Math.max(1, Math.round(Math.sqrt((n * tray.w) / tray.h)));
  const rows = Math.max(1, Math.ceil(n / cols));
  const stepX = tray.w / cols;
  const stepY = tray.h / rows;
  const slots: { left: number; top: number }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = tray.x + stepX * (c + 0.5) + (Math.random() - 0.5) * stepX * 0.2;
      const cy = tray.y + stepY * (r + 0.5) + (Math.random() - 0.5) * stepY * 0.2;
      const left = Math.round(
        Math.min(tray.x + tray.w - boxW, Math.max(tray.x, cx - boxW / 2)),
      );
      const top = Math.round(
        Math.min(tray.y + tray.h - boxH, Math.max(tray.y, cy - boxH / 2)),
      );
      slots.push({ left, top });
    }
  }
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  return slots.slice(0, n);
}
