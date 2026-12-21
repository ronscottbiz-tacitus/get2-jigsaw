/**
 * A muted, looping Live clip for grids and previews. The poster shows until
 * the video is actually presenting frames, and the clip only plays while it's
 * on screen (IntersectionObserver), so a grid never decodes clips you can't
 * see. Respects prefers-reduced-motion by staying on the poster.
 */
import { useEffect, useRef, useState } from 'react';
import { prefersStill } from '../../cut/motion';

interface Props {
  src: string;
  poster: string;
  className?: string;
  /** Hold the current frame. */
  paused?: boolean;
}

export function LiveVideo({ src, poster, className = '', paused = false }: Props) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const held = useRef(paused);
  const seen = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || prefersStill() || typeof IntersectionObserver === 'undefined') return;
    setPlaying(false);
    // set .src imperatively; a missing file just leaves the poster showing
    v.src = src;
    const onPlaying = () => setPlaying(true);
    v.addEventListener('playing', onPlaying);
    const sync = () => {
      if (seen.current && !held.current) void v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        seen.current = entry.isIntersecting;
        sync();
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    // browsers that withheld muted autoplay get another try on first gesture
    window.addEventListener('pointerdown', sync, { once: true });
    return () => {
      io.disconnect();
      v.removeEventListener('playing', onPlaying);
      window.removeEventListener('pointerdown', sync);
      v.pause();
    };
  }, [src]);

  useEffect(() => {
    held.current = paused;
    const v = ref.current;
    if (!v || prefersStill() || !v.src) return;
    if (paused) v.pause();
    else if (seen.current) void v.play().catch(() => {});
  }, [paused]);

  return (
    <span className={`clip ${className}`} style={{ backgroundImage: `url('${poster}')` }}>
      <video
        ref={ref}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        tabIndex={-1}
        className={playing ? 'is-playing' : undefined}
      />
    </span>
  );
}
