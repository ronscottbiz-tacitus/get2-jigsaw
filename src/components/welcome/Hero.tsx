/**
 * The overview's hero: a real, playable Live puzzle. The picture is a looping
 * video, three of its twenty pieces are lying on the table the wrong way up,
 * and each tap turns one a quarter turn. The moment a piece is upright it
 * drops home. The footage keeps running inside the loose pieces too, which is
 * exactly what a Live puzzle does in the game.
 *
 * Everything is drawn on one canvas from one <video>; the loose pieces are
 * real buttons laid over it, so it plays from a keyboard.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MURMURATION_POSTER_SRC, MURMURATION_VIDEO_SRC } from '../../content/library';
import { cutBoard, fitCanvas, paintCut, readInk, type Ink, type LooseView } from '../../cut/cut';
import { PauseButton, prefersStill, useMotion } from '../../cut/motion';

const ROWS = 4;
const COLS = 5;

/** The three loose pieces: which, where they lie (centre, as a fraction of the
 * board) and how many quarter turns they are from upright. */
const LOOSE = [
  { id: '1-1', wide: [-0.07, 0.82], narrow: [0.17, 1.2], turns: 1 },
  { id: '2-3', wide: [0.2, 1.06], narrow: [0.5, 1.24], turns: 2 },
  { id: '0-3', wide: [0.985, 0.74], narrow: [0.83, 1.19], turns: 3 },
] as const;

interface Anim {
  cx: number;
  cy: number;
  rot: number;
  lift: number;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  narrow: boolean;
}

export function Hero({ onStart }: { onStart: () => void }) {
  const { moving } = useMotion();
  const section = useRef<HTMLElement>(null);
  const boardEl = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const poster = useRef<HTMLImageElement | null>(null);
  const pieceBtns = useRef<(HTMLButtonElement | null)[]>([]);

  const [box, setBox] = useState<Box | null>(null);
  const [turns, setTurns] = useState<number[]>(() => LOOSE.map((l) => l.turns));
  const [home, setHome] = useState<boolean[]>(() => LOOSE.map(() => false));
  const [focused, setFocused] = useState<number | null>(null);
  const solved = home.every(Boolean);

  const cut = useMemo(
    () => (box ? cutBoard(ROWS, COLS, box.w, box.h, 41) : null),
    [box?.w, box?.h], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // live values the draw loop reads without re-subscribing
  const anim = useRef<Anim[]>([]);
  const live = useRef({ turns, home, focused, moving, cutAlpha: 1 });
  live.current = { ...live.current, turns, home, focused, moving };

  const measure = useCallback(() => {
    const s = section.current?.getBoundingClientRect();
    const b = boardEl.current?.getBoundingClientRect();
    if (!s || !b || !b.width) return;
    const next = {
      x: Math.round(b.left - s.left),
      y: Math.round(b.top - s.top),
      w: Math.round(b.width),
      h: Math.round(b.height),
      narrow: window.innerWidth < 960,
    };
    setBox((prev) =>
      prev && (Object.keys(next) as (keyof Box)[]).every((k) => prev[k] === next[k]) ? prev : next,
    );
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (section.current) ro.observe(section.current);
    if (boardEl.current) ro.observe(boardEl.current);
    void document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    const img = new Image();
    img.src = MURMURATION_POSTER_SRC;
    poster.current = img;
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const el = section.current;
    let seen = true;
    const sync = () => {
      if (moving && seen) void v.play().catch(() => {});
      else v.pause();
    };
    sync();
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sync();
    });
    if (el) io.observe(el);
    // browsers that withheld autoplay get another try on the first gesture
    window.addEventListener('pointerdown', sync, { once: true });
    return () => {
      io.disconnect();
      window.removeEventListener('pointerdown', sync);
    };
  }, [moving]);

  // a piece that is upright goes home shortly after its last turn lands
  useEffect(() => {
    const ready = turns.findIndex((t, i) => t === 0 && !home[i]);
    if (ready < 0) return;
    const to = window.setTimeout(() => {
      setHome((h) => h.map((v, i) => v || i === ready));
      if (document.activeElement === pieceBtns.current[ready]) {
        const next = home.findIndex((v, i) => !v && i !== ready);
        pieceBtns.current[next]?.focus();
      }
    }, prefersStill() ? 0 : 260);
    return () => clearTimeout(to);
  }, [turns, home]);

  useEffect(() => {
    if (!cut || !box) return;
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    const el = section.current;
    if (!c || !ctx || !el) return;
    let ink: Ink = readInk();
    const still = prefersStill();
    const pieces = LOOSE.map((l) => cut.pieces.find((p) => p.id === l.id)!);
    const rest = (i: number) => {
      const at = box.narrow ? LOOSE[i].narrow : LOOSE[i].wide;
      return { cx: at[0] * cut.w, cy: at[1] * cut.h };
    };
    const homeAt = (i: number) => ({
      cx: pieces[i].x + pieces[i].w / 2,
      cy: pieces[i].y + pieces[i].h / 2,
    });
    const target = (i: number): Anim => {
      const s = live.current;
      const at = s.home[i] ? homeAt(i) : rest(i);
      return { ...at, rot: -s.turns[i] * 90, lift: s.focused === i && !s.home[i] ? 0.6 : 0 };
    };
    // the opening move: the pieces start in the picture and come loose
    if (!anim.current.length) {
      anim.current = LOOSE.map((_, i) => (still ? target(i) : { ...homeAt(i), rot: 0, lift: 0 }));
    } else {
      anim.current = LOOSE.map((_, i) => target(i));
    }

    let raf = 0;
    let last = 0;
    let lastPaint = 0;
    let visible = true;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      if (!visible) return;
      let busy = false;
      anim.current.forEach((a, i) => {
        const t = target(i);
        const ease = still ? 1 : 1 - Math.exp(-dt * (live.current.home[i] ? 11 : 8));
        const turn = still ? 1 : 1 - Math.exp(-dt * 13);
        const far = Math.hypot(t.cx - a.cx, t.cy - a.cy);
        if (far > 0.4 || Math.abs(t.rot - a.rot) > 0.3 || Math.abs(t.lift - a.lift) > 0.02) busy = true;
        a.cx += (t.cx - a.cx) * ease;
        a.cy += (t.cy - a.cy) * ease;
        a.rot += (t.rot - a.rot) * turn;
        // held higher the further it still has to travel
        a.lift += (Math.max(t.lift, Math.min(1, far / 90)) - a.lift) * ease;
      });
      const allIn = live.current.home.every(Boolean) && !busy;
      const ca = live.current.cutAlpha;
      const nextCa = ca + ((allIn ? 0 : 1) - ca) * (still ? 1 : 1 - Math.exp(-dt * 3));
      live.current.cutAlpha = nextCa;
      if (!busy && Math.abs(nextCa - ca) < 0.002 && now - lastPaint < (live.current.moving ? 32 : 400)) return;
      lastPaint = now;

      const r = el.getBoundingClientRect();
      const dpr = fitCanvas(c, r.width, r.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      ctx.translate(box.x, box.y);
      const loose: LooseView[] = [];
      anim.current.forEach((a, i) => {
        const h = homeAt(i);
        const seated = live.current.home[i] && Math.hypot(h.cx - a.cx, h.cy - a.cy) < 1;
        if (!seated) loose.push({ piece: pieces[i], ...a, active: live.current.focused === i });
      });
      loose.sort((a, b) => a.lift - b.lift);
      paintCut(ctx, cut, [video.current, poster.current], loose, ink, {
        cutAlpha: nextCa,
        focus: [0.6, 0.35],
      });
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const recolour = () => (ink = readInk());
    window.addEventListener('resize', recolour);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', recolour);
    };
  }, [cut, box]);

  const turn = (i: number) => {
    if (home[i] || turns[i] === 0) return;
    setTurns((t) => t.map((v, j) => (j === i ? v - 1 : v)));
  };

  const breakUp = () => {
    setHome(LOOSE.map(() => false));
    setTurns(LOOSE.map((l) => l.turns));
  };

  const left = home.filter((h) => !h).length;
  const words = ['', 'One loose piece', 'Two loose pieces', 'Three loose pieces'];

  return (
    <section className="hero" ref={section} aria-labelledby="hero-title">
      <canvas ref={canvas} className="hero__canvas" aria-hidden="true" />
      <video
        ref={video}
        className="visually-hidden"
        src={MURMURATION_VIDEO_SRC}
        poster={MURMURATION_POSTER_SRC}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="container hero__grid">
        <div className="hero__text">
          <h1 id="hero-title">Puzzles that move.</h1>
          <p className="lead">Turn the loose pieces and they drop into a moving picture.</p>
          <div className="hero__actions">
            <button type="button" className="btn btn--primary" onClick={onStart}>
              Start playing
            </button>
          </div>
        </div>
        <div className="hero__table">
          <div className="hero__board" ref={boardEl} role="img" aria-label="A jigsaw of starlings over fields at sunset" />
          {box && cut && (
            <div className="hero__pieces" style={{ width: box.w, height: box.h }}>
              {LOOSE.map((l, i) => {
                const p = cut.pieces.find((q) => q.id === l.id)!;
                const at = box.narrow ? l.narrow : l.wide;
                const side = Math.max(p.w, p.h) * 0.74;
                return home[i] ? null : (
                  <button
                    key={l.id}
                    type="button"
                    ref={(el) => {
                      pieceBtns.current[i] = el;
                    }}
                    className="hero__piece"
                    aria-label={`Turn piece ${i + 1}. ${turns[i]} quarter ${turns[i] === 1 ? 'turn' : 'turns'} to go`}
                    style={{
                      width: side,
                      height: side,
                      transform: `translate(${at[0] * cut.w - side / 2}px, ${at[1] * cut.h - side / 2}px)`,
                    }}
                    onClick={() => turn(i)}
                    onPointerEnter={() => setFocused(i)}
                    onPointerLeave={() => setFocused((f) => (f === i ? null : f))}
                    onFocus={() => setFocused(i)}
                    onBlur={() => setFocused((f) => (f === i ? null : f))}
                  />
                );
              })}
            </div>
          )}
          <div className={`hero__status${solved ? ' is-solved' : ''}`}>
            <p role="status">
              {solved ? 'Solved. Yours can have 25, 48 or 96 pieces.' : `${words[left]}. Tap to turn.`}
            </p>
            {solved && (
              <button type="button" className="text-btn" onClick={breakUp}>
                Break it up again
              </button>
            )}
            <PauseButton what="the video" />
          </div>
        </div>
      </div>
    </section>
  );
}
