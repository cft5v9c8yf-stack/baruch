import { useEffect, useState } from 'react';

/**
 * The part of the screen that is really visible. On the iPhone and the iPad the keyboard
 * covers the page without making it smaller (the layout viewport stays); only the visual
 * viewport shrinks, and may be scrolled by offsetTop.
 */
function read() {
  const vv = window.visualViewport;
  if (!vv) return null;
  return { top: Math.round(vv.offsetTop), height: Math.round(vv.height), inset: Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) };
}

export function useVisualViewport() {
  const [view, setView] = useState(read);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setView(read());
    on();
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    return () => {
      vv.removeEventListener('resize', on);
      vv.removeEventListener('scroll', on);
    };
  }, []);
  return view;
}

/** How far the keyboard covers the page from below. */
export function useKeyboardInset(): number {
  return useVisualViewport()?.inset ?? 0;
}
