/**
 * Cutting a picture into real pieces, for everywhere outside the game board:
 * the overview's playable puzzles, the Live strip and the picker's preview.
 *
 * A classic tab (narrow neck, round head), seeded, so a given cut always
 * comes out the same and a loose piece can be placed by design.
 */

export interface CutPiece {
  id: string;
  r: number;
  c: number;
  /** Padded bounding box, relative to the board's top left. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Outline inside that box. */
  d: string;
}

export interface Cut {
  w: number;
  h: number;
  pieces: CutPiece[];
}

/** Small seeded generator (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One cut between two corners: a classic jigsaw tab with a narrow neck and a round head. */
interface Tab {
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

type Pt = { x: number; y: number };

/**
 * The ten points of one tab edge, traced from P0 to P1 (the canonical
 * direction). Shape after the well-known jigsaw generator by Draradech: three
 * cubic Béziers, shoulder, neck, head. `unit` is the piece's short side, so a
 * tab is the same size on a long edge as on a short one.
 */
function tabPoints(P0: Pt, P1: Pt, tab: Tab, unit: number): Pt[] {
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
function tabPath(pts: Pt[], reverse: boolean): string {
  const q = reverse ? [...pts].reverse() : pts;
  const xy = (p: Pt) => `${f2(p.x)} ${f2(p.y)}`;
  return (
    ` C ${xy(q[1])} ${xy(q[2])} ${xy(q[3])}` +
    ` C ${xy(q[4])} ${xy(q[5])} ${xy(q[6])}` +
    ` C ${xy(q[7])} ${xy(q[8])} ${xy(q[9])}`
  );
}

export interface CutOptions {
  /**
   * Give the outside edges tabs too, as if these pieces were lifted from the
   * middle of a bigger puzzle. `bottom: 'in'` keeps the bottom edge to notches,
   * so nothing pokes into what sits below.
   */
  outer?: { top?: 'any' | 'in'; bottom?: 'any' | 'in' };
}

export function cutBoard(rows: number, cols: number, w: number, h: number, seed = 1, opts: CutOptions = {}): Cut {
  const rnd = seeded(seed);
  const j = () => (rnd() - 0.5) * 0.08; // jitter, in share of the short side
  const tab = (force?: 1 | -1): Tab => ({
    dir: force ?? (rnd() < 0.5 ? 1 : -1),
    t: 0.09 + rnd() * 0.02,
    a: j() * 0.5,
    b: j(),
    c: j() * 0.5,
    d: j() * 0.5,
    e: j() * 0.5,
  });
  const cw = w / cols;
  const ch = h / rows;
  const unit = Math.min(cw, ch);
  // canonical directions: horizontal cuts run left to right, vertical cuts top to bottom
  // hEdge[i][c] is the cut under row i-1 (i = 0 is the top border, i = rows the bottom)
  const hEdge: (Tab | null)[][] = Array.from({ length: rows + 1 }, (_, i) =>
    Array.from({ length: cols }, () => {
      if (i > 0 && i < rows) return tab();
      const side = i === 0 ? opts.outer?.top : opts.outer?.bottom;
      if (!side) return null;
      // a left-to-right cut bulges up for dir 1; "in" means into the piece
      return tab(side === 'in' ? (i === 0 ? -1 : 1) : undefined);
    }),
  );
  const vEdge: Tab[][] = Array.from({ length: rows }, () => Array.from({ length: cols - 1 }, () => tab()));

  const pad = unit * 0.42;
  const pieces: CutPiece[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const TL = { x: pad, y: pad };
      const TR = { x: pad + cw, y: pad };
      const BR = { x: pad + cw, y: pad + ch };
      const BL = { x: pad, y: pad + ch };
      const side = (from: Pt, to: Pt, t: Tab | null, reverse: boolean) => {
        if (!t) return ` L ${to.x} ${to.y}`;
        // build in canonical direction, then trace whichever way this piece runs
        const pts = reverse ? tabPoints(to, from, t, unit) : tabPoints(from, to, t, unit);
        return tabPath(pts, reverse);
      };
      const top = hEdge[r][c];
      const bottom = hEdge[r + 1][c];
      const left = c > 0 ? vEdge[r][c - 1] : null;
      const right = c < cols - 1 ? vEdge[r][c] : null;
      const d =
        `M ${TL.x} ${TL.y}` +
        side(TL, TR, top, false) + // left to right: canonical
        side(TR, BR, right, false) + // top to bottom: canonical
        side(BR, BL, bottom, true) + // right to left: reversed
        side(BL, TL, left, true) + // bottom to top: reversed
        ' Z';
      pieces.push({
        id: `${r}-${c}`,
        r,
        c,
        x: c * cw - pad,
        y: r * ch - pad,
        w: cw + pad * 2,
        h: ch + pad * 2,
        d,
      });
    }
  }
  return { w, h, pieces };
}

/* ---- drawing --------------------------------------------------------- */

export type Source = HTMLImageElement | HTMLVideoElement;

export function sourceSize(s: Source | null): { w: number; h: number } | null {
  if (!s) return null;
  if (s instanceof HTMLVideoElement) {
    return s.readyState >= 2 && s.videoWidth ? { w: s.videoWidth, h: s.videoHeight } : null;
  }
  return s.complete && s.naturalWidth ? { w: s.naturalWidth, h: s.naturalHeight } : null;
}

export interface Ink {
  well: string;
  wellShade: string;
  core: string;
  cut: string;
  light: string;
  shade: string;
  ring: string;
  /** The highlight for tables the blue would sink into. */
  ringOnDark: string;
}

/** Canvas can't read custom properties, so resolve the tokens once. */
export function readInk(): Ink {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    well: v('--color-well'),
    wellShade: v('--color-well-shade'),
    core: v('--color-core'),
    cut: v('--color-cut'),
    light: v('--color-cut-light'),
    shade: v('--color-shade'),
    ring: v('--color-focus'),
    ringOnDark: v('--color-accent'),
  };
}

export interface LooseView {
  piece: CutPiece;
  /** Centre of the piece, in board coordinates. */
  cx: number;
  cy: number;
  rot: number;
  /** 0 = lying on the table, 1 = held above it. */
  lift: number;
  active?: boolean;
}

const paths = new Map<string, Path2D>();
function pathFor(d: string): Path2D {
  let p = paths.get(d);
  if (!p) {
    if (paths.size > 600) paths.clear();
    p = new Path2D(d);
    paths.set(d, p);
  }
  return p;
}

/**
 * One frame of a cut picture: the board with a hole for every loose piece,
 * then the loose pieces on top as printed card. `focus` is the point of the
 * source kept in view when it is cropped to the board.
 */
export function paintCut(
  ctx: CanvasRenderingContext2D,
  cut: Cut,
  sources: (Source | null)[],
  loose: LooseView[],
  ink: Ink,
  opts: { cutAlpha?: number; focus?: [number, number] } = {},
) {
  const { w: W, h: H } = cut;
  const [fx, fy] = opts.focus ?? [0.5, 0.5];
  const src = sources.find((s) => sourceSize(s)) ?? null;
  const size = sourceSize(src);
  const k = size ? Math.max(W / size.w, H / size.h) : 1;
  const ox = size ? (size.w - W / k) * fx : 0;
  const oy = size ? (size.h - H / k) * fy : 0;

  if (src && size) ctx.drawImage(src, ox, oy, W / k, H / k, 0, 0, W, H);
  else {
    ctx.fillStyle = ink.well;
    ctx.fillRect(0, 0, W, H);
  }

  // holes: the table shows through, shaded from the top left
  const out = new Set(loose.map((l) => l.piece.id));
  for (const p of cut.pieces) {
    if (!out.has(p.id)) continue;
    const path = pathFor(p.d);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = ink.well;
    ctx.fill(path);
    ctx.clip(path);
    ctx.translate(3, 4);
    ctx.strokeStyle = ink.wellShade;
    ctx.lineWidth = 9;
    ctx.stroke(path);
    ctx.restore();
  }

  // the knife lines between pieces that are in
  const a = opts.cutAlpha ?? 1;
  if (a > 0.01) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.lineJoin = 'round';
    for (const p of cut.pieces) {
      if (out.has(p.id)) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      const path = pathFor(p.d);
      ctx.save();
      ctx.clip(path);
      ctx.translate(1.2, 1.4);
      ctx.strokeStyle = ink.light;
      ctx.lineWidth = 2;
      ctx.stroke(path);
      ctx.restore();
      ctx.strokeStyle = ink.cut;
      ctx.lineWidth = 1;
      ctx.stroke(path);
      ctx.restore();
    }
    ctx.restore();
  }

  for (const l of loose) {
    const p = l.piece;
    const path = pathFor(p.d);
    // the card keeps its proportions when the whole puzzle is drawn small
    const t = Math.min(1, Math.max(p.w, p.h) / 220);
    const place = (dx: number, dy: number) => {
      ctx.translate(l.cx + dx, l.cy + dy - l.lift * 8 * t);
      ctx.rotate((l.rot * Math.PI) / 180);
      ctx.scale(1 + l.lift * 0.05, 1 + l.lift * 0.05);
      ctx.translate(-p.w / 2, -p.h / 2);
    };
    // shadow + the card's pale core, a few pixels thick toward the viewer
    ctx.save();
    ctx.shadowColor = ink.shade;
    ctx.shadowBlur = (14 + l.lift * 22) * t;
    ctx.shadowOffsetX = (5 + l.lift * 8) * t;
    ctx.shadowOffsetY = (8 + l.lift * 18) * t;
    place(1.5 * t, 4.5 * t);
    ctx.fillStyle = ink.core;
    ctx.fill(path);
    ctx.restore();
    ctx.save();
    place(0, 0);
    ctx.save();
    ctx.clip(path);
    if (src && size) {
      ctx.drawImage(src, ox + p.x / k, oy + p.y / k, p.w / k, p.h / k, 0, 0, p.w, p.h);
    } else {
      ctx.fillStyle = ink.well;
      ctx.fillRect(0, 0, p.w, p.h);
    }
    ctx.strokeStyle = ink.light;
    ctx.lineWidth = 3;
    ctx.stroke(path);
    ctx.restore();
    if (l.active) {
      ctx.strokeStyle = ink.ring;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.stroke(path);
    }
    ctx.restore();
  }
}

/** Size a canvas to its CSS box at the screen's density (2x at most). */
export function fitCanvas(canvas: HTMLCanvasElement, w: number, h: number) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.max(1, Math.round(w * dpr));
  const ch = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  return dpr;
}
