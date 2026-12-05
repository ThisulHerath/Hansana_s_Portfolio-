import { useEffect } from 'react';

// Only animate explicit section links; wheel, touch and keyboard scrolling stay native.
export default function useAnchorScroll(root, paused) {
  useEffect(() => {
    const page = root.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let restore = null;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      restore?.();
      restore = null;
    };
    const click = event => {
      const link = event.target.closest?.('a[href^="#"]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const id = link.hash.slice(1);
      const target = document.getElementById(id);
      if (!target || !id) return;
      event.preventDefault();
      stop();
      const startY = scrollY;
      const offset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const endY = Math.max(0, Math.min(startY + target.getBoundingClientRect().top - offset, document.documentElement.scrollHeight - innerHeight));
      const distance = endY - startY;
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      const html = document.documentElement;
      const previous = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      restore = () => { html.style.scrollBehavior = previous; };
      const finish = () => {
        const hadTabIndex = target.hasAttribute('tabindex');
        if (!hadTabIndex) {
          target.setAttribute('tabindex', '-1');
          target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
        }
        target.focus({ preventScroll: true });
        stop();
      };
      if (paused || reduced.matches || Math.abs(distance) < 2) {
        window.scrollTo(0, endY);
        finish();
        return;
      }
      const duration = Math.min(950, Math.max(420, Math.abs(distance) * .22));
      let began;
      const tick = stamp => {
        began ??= stamp;
        const t = Math.min(1, (stamp - began) / duration);
        const eased = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo(0, startY + distance * eased);
        if (t < 1) frame = requestAnimationFrame(tick);
        else finish();
      };
      frame = requestAnimationFrame(tick);
    };
    const key = event => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(event.key)) stop();
    };
    page.addEventListener('click', click);
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchstart', stop, { passive: true });
    window.addEventListener('pointerdown', stop, { passive: true });
    window.addEventListener('keydown', key);
    window.addEventListener('popstate', stop);
    window.addEventListener('resize', stop);
    reduced.addEventListener('change', stop);
    return () => {
      stop();
      page.removeEventListener('click', click);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('pointerdown', stop);
      window.removeEventListener('keydown', key);
      window.removeEventListener('popstate', stop);
      window.removeEventListener('resize', stop);
      reduced.removeEventListener('change', stop);
    };
  }, [root, paused]);
}
