import { useEffect, type RefObject } from 'react';

/**
 * Ensures mouse-wheel and trackpad scrolling always moves the target split pane
 * cleanly on desktop (including over number inputs or inside embedded webviews),
 * while preserving Ctrl/Cmd zoom and inner scrollable textareas.
 */
export function useWheelScroll<T extends HTMLElement>(ref: RefObject<T | null>): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (el.scrollHeight <= el.clientHeight + 1) return;

      const dy =
        e.deltaMode === 1
          ? e.deltaY * 40
          : e.deltaMode === 2
            ? e.deltaY * el.clientHeight
            : e.deltaY;
      if (dy === 0) return;

      // Allow inner multiline textareas to scroll when they have room in the wheel direction
      const target = e.target as HTMLElement | null;
      const textarea = target?.closest('textarea');
      if (textarea && textarea.scrollHeight > textarea.clientHeight + 2) {
        const canTextareaDown =
          dy > 0 && textarea.scrollTop + textarea.clientHeight < textarea.scrollHeight - 1;
        const canTextareaUp = dy < 0 && textarea.scrollTop > 0;
        if (canTextareaDown || canTextareaUp) return;
      }

      const maxScroll = el.scrollHeight - el.clientHeight;
      const canScrollDown = dy > 0 && el.scrollTop < maxScroll - 0.5;
      const canScrollUp = dy < 0 && el.scrollTop > 0.5;

      if (canScrollDown || canScrollUp) {
        e.preventDefault();
        el.scrollTop = Math.min(maxScroll, Math.max(0, el.scrollTop + dy));
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [ref]);
}
