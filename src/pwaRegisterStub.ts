/** One file and tests only: stands in for virtual:pwa-register/react (no service worker there). */
export function useRegisterSW(_options?: unknown) {
  const noop = () => {};
  return {
    needRefresh: [false, noop] as const,
    offlineReady: [false, noop] as const,
    updateServiceWorker: async (_reload?: boolean) => {},
  };
}
