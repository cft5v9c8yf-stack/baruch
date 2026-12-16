/**
 * Prediger is an add-on to Schreiber: switched on under Mehr, it brings the Dienste into the
 * bar at the bottom; switched off, Schreiber is as before and the Merkliste has its place
 * there again. The services stay saved either way.
 */
import { useSyncExternalStore } from 'react';

const KEY = 'hl:prediger';
const EVENT = 'hl:prediger';

export function predigerOn(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setPrediger(on: boolean): void {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Blocked storage: nothing to keep.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key.endsWith('prediger')) cb();
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', onStorage);
  };
}

export function usePrediger(): boolean {
  return useSyncExternalStore(subscribe, predigerOn, () => false);
}
