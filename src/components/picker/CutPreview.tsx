/**
 * The puzzle you are about to start, already cut: the chosen picture with real
 * knife lines at the chosen piece count, and a few pieces lying out turned the
 * way this difficulty will hand them to you. Live clips keep playing in it.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { cutBoard, fitCanvas, paintCut, readInk, type LooseView } from '../../cut/cut';
import { prefersStill } from '../../cut/motion';
import { BOARD_H, BOARD_W, PIECE_COUNT_PRESETS } from '../../game/constants';
import type { Difficulty } from '../../game/types';

const TURNED: Record<Difficulty, number[]> = {
  easy: [0, 0, 0],
  moderate: [90, 180, -90],
  hard: [37, 158, -64],
};
/** Cell (as a share of the grid) → resting place (as a share of the board). */
const OUT = [
  { r: 0.35, c: 0.2, x: 0.13, y: 1.06 },
  { r: 0.6, c: 0.55, x: 0.55, y: 1.1 },
  { r: 0.15, c: 0.75, x: 0.9, y: 0.94 },
];

interface Props {
  src: string;
  poster: string;
  video: boolean;
  name: string;
  pieceCount: number;
  difficulty: Difficulty;
}

export function CutPreview({ src, poster, video, name, pieceCount, difficulty }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const [w, setW] = useState(0);
  const [rows, cols] = PIECE_COUNT_PRESETS[pieceCount] ?? PIECE_COUNT_PRESETS[48];

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const measure = () => setW(Math.round(el.clientWidth));
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  const boardW = w;
  const boardH = (boardW * BOARD_H) / BOARD_W;
  const height = (w * 283) / 416; // matches .preview's aspect ratio
  const cut = useMemo(
    () => (boardW ? cutBoard(rows, cols, boardW, boardH, 90 + rows) : null),
    [rows, cols, boardW, boardH],
  );
  const turned = useRef(TURNED[difficulty]);
  turned.current = TURNED[difficulty];

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !cut) return;
    const ink = readInk();
    const still = prefersStill();
    const img = new Image();
    let dirty = true;
    img.onload = () => (dirty = true);
    img.src = poster;
    const loose = OUT.map((o) => {
      const r = Math.round(o.r * (rows - 1));
      const k = Math.round(o.c * (cols - 1));
      const piece = cut.pieces.find((p) => p.r === r && p.c === k)!;
      const home = { cx: piece.x + piece.w / 2, cy: piece.y + piece.h / 2 };
      const room = cut.h * 1.17 - Math.max(piece.w, piece.h) / 2;
      const rest = { cx: o.x * cut.w, cy: Math.min(o.y * cut.h, room) };
      return { piece, rest, at: { ...(still ? rest : home), rot: 0, lift: 0 } };
    });
    let raf = 0;
    let last = 0;
    let painted = 0;
    let visible = true;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (!visible) return;
      let busy = false;
      loose.forEach((l, i) => {
        const e = still ? 1 : 1 - Math.exp(-dt * 9);
        const far = Math.hypot(l.rest.cx - l.at.cx, l.rest.cy - l.at.cy);
        const off = turned.current[i] - l.at.rot;
        if (far > 0.3 || Math.abs(off) > 0.3 || l.at.lift > 0.02) busy = true;
        l.at.cx += (l.rest.cx - l.at.cx) * e;
        l.at.cy += (l.rest.cy - l.at.cy) * e;
        l.at.rot += off * e;
        l.at.lift += (Math.min(1, far / 80) - l.at.lift) * e;
      });
      const playing = !!clip.current && !clip.current.paused;
      if (!busy && !dirty && !(playing && now - painted > 32)) return;
      dirty = false;
      painted = now;
      const dpr = fitCanvas(c, w, height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, height);
      const views: LooseView[] = loose.map((l) => ({ piece: l.piece, ...l.at }));
      paintCut(ctx, cut, [clip.current, img], views, ink, { cutAlpha: rows > 6 ? 0.75 : 1 });
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([x]) => {
      visible = x.isIntersecting;
      dirty = true;
      const v = clip.current;
      if (!v || still) return;
      if (visible) void v.play().catch(() => {});
      else v.pause();
    });
    io.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [cut, rows, cols, poster, src, w, height]);

  return (
    <div className="preview" ref={holder}>
      <canvas ref={canvas} role="img" aria-label={`${name}, cut into ${pieceCount} pieces`} />
      {video && (
        <video key={src} ref={clip} className="visually-hidden" src={src} poster={poster} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
      )}
    </div>
  );
}
