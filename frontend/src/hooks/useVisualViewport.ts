import { useEffect } from 'react';

/**
 * Pin the app shell to the visible viewport.
 * A phone keyboard and a collapsing address bar change visualViewport
 * without resizing the layout viewport, which is what was scrolling the
 * target-word banner away and covering the message box.
 */
export function useVisualViewport(): void {
  useEffect(() => {
    const root = document.documentElement;
    let height = '';
    let top = '';
    let width = '';
    let left = '';

    const apply = () => {
      const viewport = window.visualViewport;
      if (!viewport) return;
      const nextHeight = `${Math.round(viewport.height)}px`;
      const nextTop = `${Math.round(viewport.offsetTop)}px`;
      const nextWidth = `${Math.round(viewport.width)}px`;
      const nextLeft = `${Math.round(viewport.offsetLeft)}px`;
      if (viewport.height > 0 && nextHeight !== height) {
        height = nextHeight;
        root.style.setProperty('--vv-height', nextHeight);
      }
      if (nextTop !== top) {
        top = nextTop;
        root.style.setProperty('--vv-top', nextTop);
      }
      if (viewport.width > 0 && nextWidth !== width) {
        width = nextWidth;
        root.style.setProperty('--vv-width', nextWidth);
      }
      if (nextLeft !== left) {
        left = nextLeft;
        root.style.setProperty('--vv-left', nextLeft);
      }
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
    };

    apply();
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', apply);
    viewport?.addEventListener('scroll', apply);
    window.addEventListener('scroll', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      viewport?.removeEventListener('resize', apply);
      viewport?.removeEventListener('scroll', apply);
      window.removeEventListener('scroll', apply);
      window.removeEventListener('orientationchange', apply);
      root.style.removeProperty('--vv-height');
      root.style.removeProperty('--vv-top');
      root.style.removeProperty('--vv-width');
      root.style.removeProperty('--vv-left');
    };
  }, []);
}
