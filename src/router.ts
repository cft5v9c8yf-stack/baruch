/**
 * A small hash router: works in one file, on a phone's home screen and inside a
 * Claude artifact alike. Routes:
 *   #/            Heute
 *   #/buecher     Bücher (?s=read)
 *   #/merkliste   Merkliste (unter Bücher, wie #/buecher?s=wish)
 *   #/dienste     Dienste (?s=gehalten | ?s=monat&m=2026-12)
 *   #/dienst/:id  Ein Dienst mit Notizen
 *   #/predigt/:id Die Predigt schreiben
 *   #/vortrag/:id Vortragen
 *   #/druck/:id   Druckfassung
 *   #/kanzel/:id  Kanzelblatt A5
 *   #/buch/:id    Ein Buch (?von=merkliste)
 *   #/erkenntnisse  (?q=…)
 *   #/e/:id       Eine Erkenntnis lesen
 *   #/schreiben   (?buch=:id &id=:insight &waehlen=1)
 *   #/mehr
 */
import { useEffect, useState } from 'react';

export interface Route {
  path: string;
  parts: string[];
  query: URLSearchParams;
}

function read(): Route {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs) };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function go(to: string, replace = false): void {
  markMoved();
  const hash = `#${to}`;
  if (replace) {
    history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else location.hash = hash;
}

/** Back where there is a history in this app; otherwise to the given place. */
export function back(fallback: string): void {
  if (history.length > 1 && sessionStorage.getItem('hl:moved')) history.back();
  else go(fallback, true);
}

export function markMoved(): void {
  try {
    sessionStorage.setItem('hl:moved', '1');
  } catch {
    // ignore
  }
}

export type Section = 'buecher' | 'erkenntnisse' | 'heute' | 'dienste' | 'mehr';

export function sectionOf(r: Route): Section | null {
  switch (r.parts[0]) {
    case undefined:
      return 'heute';
    case 'buecher':
      return 'buecher';
    case 'buch':
    case 'merkliste':
      return 'buecher';
    case 'dienste':
    case 'dienst':
      return 'dienste';
    case 'erkenntnisse':
    case 'e':
      return 'erkenntnisse';
    case 'mehr':
      return 'mehr';
    default:
      return null;
  }
}
