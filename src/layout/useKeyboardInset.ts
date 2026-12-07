import { useEffect } from 'react';

/**
 * How much of the bottom of the page the on-screen keyboard covers, kept in
 * `--mgk-keyboard-inset` so toasts can sit above it.
 */
export function useKeyboardInset(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const style = document.documentElement.style;
    const update = () => {
      const covered = window.innerHeight - viewport.height - viewport.offsetTop;
      style.setProperty(
        '--mgk-keyboard-inset',
        `${Math.max(0, Math.round(covered))}px`,
      );
    };
    update();
    viewport.addEventListener('resize', update);
    viewport.addEventListener('scroll', update);
    return () => {
      viewport.removeEventListener('resize', update);
      viewport.removeEventListener('scroll', update);
      style.removeProperty('--mgk-keyboard-inset');
    };
  }, []);
}
