import { useEffect } from 'react';

/**
 * Sets the printed page (@page) while a print view is open, and only then:
 * the sermon prints on A4 across, the pulpit sheet on A5 or two A5 on A4 across.
 */
export function usePageRule(rule: string): void {
  useEffect(() => {
    const el = document.createElement('style');
    el.dataset.page = '';
    el.textContent = `@page { ${rule} }`;
    document.head.appendChild(el);
    return () => el.remove();
  }, [rule]);
}
