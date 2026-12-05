import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const HOUR = 60 * 60 * 1000;

/**
 * Registers the service worker. A new version is announced quietly and installed
 * only when you ask: never a reload in the middle of writing. As in Henoch.
 */
export function UpdateBanner() {
  const [updating, setUpdating] = useState(false);
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url: string, registration: ServiceWorkerRegistration | undefined) {
      if (!registration) return;
      // Look for updates now and then while the app is open.
      setInterval(() => {
        if (document.visibilityState === 'visible' && navigator.onLine) void registration.update();
      }, HOUR);
    },
  });

  if (!needRefresh) return null;
  return (
    <div className="update-banner" role="status">
      <span>Eine neue Version der App ist bereit.</span>
      <span className="button-row">
        <button
          type="button"
          className="btn primary"
          disabled={updating}
          aria-busy={updating}
          onClick={async () => {
            if (updating) return;
            setUpdating(true);
            await updateServiceWorker(true);
          }}
        >
          Jetzt aktualisieren
        </button>
        <button type="button" className="btn quiet" onClick={() => setNeedRefresh(false)}>
          Später
        </button>
      </span>
    </div>
  );
}
