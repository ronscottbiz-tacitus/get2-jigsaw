import { useEffect, type RefObject } from 'react';

/** Keep the keyboard inside an open dialog, close it on Escape, and hand focus
 * back to whatever opened it. */
export function useDialogFocus(ref: RefObject<HTMLElement>, onClose: () => void, active = true) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    const opener = document.activeElement as HTMLElement | null;
    el.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const stops = [...el.querySelectorAll<HTMLElement>('button, input, a[href]')].filter(
        (n) => !n.hasAttribute('disabled'),
      );
      if (!stops.length) return;
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === el)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus?.({ preventScroll: true });
    };
    // the handler only needs the first onClose: it dispatches to class state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, active]);
}
