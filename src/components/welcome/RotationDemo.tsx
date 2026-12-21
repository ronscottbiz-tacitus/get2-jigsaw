/**
 * "Rotation changes everything." One piece is missing from the fox, and it is
 * handed back to you on each difficulty: Easy only has to be placed, Moderate
 * turns in quarter steps, Hard spins freely and has to be eased upright. Hard
 * uses the game's own tolerance, so what counts as straight here counts there.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { imageBySrc, fullSrcForKey } from '../../content/library';
import { cutBoard, fitCanvas, paintCut, readInk } from '../../cut/cut';
import { prefersStill } from '../../cut/motion';
import { isRotationOk } from '../../game/snap';
import type { Difficulty } from '../../game/types';

const FOX = fullSrcForKey('fox');
const TIERS: { id: Difficulty; name: string; line: string; start: number }[] = [
  { id: 'easy', name: 'Easy', line: 'Every piece arrives the right way up. Just find its place.', start: 0 },
  { id: 'moderate', name: 'Moderate', line: 'Pieces arrive turned. Bring each one round a quarter turn at a time.', start: 180 },
  { id: 'hard', name: 'Hard', line: 'Pieces arrive at any angle. Spin each one until it sits straight.', start: 137 },
];

export function RotationDemo() {
  const [tier, setTier] = useState<Difficulty>('moderate');
  const [rot, setRot] = useState(180);
  const [home, setHome] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const t = TIERS.find((x) => x.id === tier)!;

  const pick = (id: Difficulty) => {
    setTier(id);
    setRot(TIERS.find((x) => x.id === id)!.start);
    setHome(false);
  };

  // upright → home, on the game's own tolerance
  useEffect(() => {
    if (home || tier === 'easy' || !isRotationOk(rot, tier)) return;
    const to = window.setTimeout(() => {
      setRot(Math.round(rot / 360) * 360);
      setHome(true);
    }, tier === 'hard' ? 450 : 240);
    return () => clearTimeout(to);
  }, [rot, tier, home]);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      if (w && h) setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);

  // the board leaves a margin of table for the loose piece to lie on
  const cut = useMemo(
    () => (size ? cutBoard(3, 3, size.w * 0.86, size.h * 0.86, 23) : null),
    [size],
  );
  const live = useRef({ rot, home, tier });
  live.current = { rot, home, tier };
  const anim = useRef<{ cx: number; cy: number; rot: number; lift: number } | null>(null);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || !cut || !size) return;
    const ink = readInk();
    const still = prefersStill();
    const img = new Image();
    let dirty = true;
    img.onload = () => (dirty = true);
    img.src = FOX;
    const piece = cut.pieces.find((p) => p.id === '1-1')!;
    const at = { cx: piece.x + piece.w / 2, cy: piece.y + piece.h / 2 };
    const rest = { cx: cut.w * 0.94, cy: cut.h * 0.93 };
    let raf = 0;
    let last = 0;
    let visible = true;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (!visible) return;
      const s = live.current;
      const to = { ...(s.home ? at : rest), rot: s.rot };
      const a = (anim.current ??= { ...to, lift: 0 });
      const far = Math.hypot(to.cx - a.cx, to.cy - a.cy);
      const off = Math.abs(to.rot - a.rot);
      if (far < 0.3 && off < 0.2 && a.lift < 0.01 && !dirty) return;
      dirty = false;
      const e = still ? 1 : 1 - Math.exp(-dt * 9);
      a.cx += (to.cx - a.cx) * e;
      a.cy += (to.cy - a.cy) * e;
      a.rot += (to.rot - a.rot) * (still ? 1 : 1 - Math.exp(-dt * 14));
      a.lift += (Math.min(1, far / 120) - a.lift) * e;
      const dpr = fitCanvas(c, size.w, size.h);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size.w, size.h);
      const seated = s.home && far < 1;
      paintCut(ctx, cut, [img], seated ? [] : [{ piece, ...a }], ink, { focus: [0.44, 0.3] });
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([x]) => {
      visible = x.isIntersecting;
      dirty = true;
    });
    io.observe(c);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [cut, size]);

  return (
    <section className="turn" aria-labelledby="turn-title">
      <div className="container turn__grid">
        <div className="turn__picture" ref={holder}>
          <canvas
            ref={canvas}
            role="img"
            aria-label={`${imageBySrc(FOX)?.name ?? 'Fox'} puzzle, ${home ? 'complete' : 'with one piece missing'}`}
          />
        </div>
        <div className="turn__text">
          <h2 id="turn-title">Rotation changes everything.</h2>
          <div className="pills" role="group" aria-label="Difficulty">
            {TIERS.map((x) => (
              <button key={x.id} type="button" className="pill" aria-pressed={tier === x.id} onClick={() => pick(x.id)}>
                {x.name}
              </button>
            ))}
          </div>
          <p className="lead turn__line">{t.line}</p>
          <div className="turn__control">
            {home ? (
              <button type="button" className="btn" onClick={() => pick(tier)}>
                Take it out again
              </button>
            ) : tier === 'easy' ? (
              <button type="button" className="btn" onClick={() => setHome(true)}>
                Drop it in
              </button>
            ) : tier === 'moderate' ? (
              <button type="button" className="btn" onClick={() => setRot((r) => r + 90)}>
                Turn it a quarter
              </button>
            ) : (
              <label className="turn__spin">
                <span>Spin the piece</span>
                <input
                  type="range"
                  name="spin"
                  className="slider"
                  min={0}
                  max={359}
                  value={((rot % 360) + 360) % 360}
                  aria-valuetext={`${Math.round(rot)} degrees from upright`}
                  onChange={(e) => setRot(Number(e.target.value))}
                />
              </label>
            )}
            <p className="turn__said" role="status">
              {home ? 'Straight, and home.' : ''}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
