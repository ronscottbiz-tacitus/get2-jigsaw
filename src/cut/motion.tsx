/**
 * One switch for everything on the overview that moves by itself. Starts off
 * for anyone who asked their system for reduced motion; the Pause control
 * beside each moving picture flips it for the whole page.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

const MotionContext = createContext<{ moving: boolean; toggle: () => void }>({
  moving: true,
  toggle: () => {},
});

export const prefersStill = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function MotionProvider({ children }: { children: ReactNode }) {
  const [moving, setMoving] = useState(() => !prefersStill());
  const value = useMemo(() => ({ moving, toggle: () => setMoving((m) => !m) }), [moving]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export const useMotion = () => useContext(MotionContext);

export function PauseButton({ what }: { what: string }) {
  const { moving, toggle } = useMotion();
  return (
    <button type="button" className="text-btn" onClick={toggle}>
      {moving ? 'Pause' : 'Play'} {what}
    </button>
  );
}
