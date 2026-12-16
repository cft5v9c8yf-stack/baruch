import { useEffect, useRef } from 'react';
import { makePdf, shareFile, type PrintDoc } from '../printDoc';
import { toast } from './parts';

/**
 * „Als PDF sichern“ as in Henoch: the page is drawn on the device and handed to the share sheet
 * (Notizen, Dateien, …). It is drawn as soon as the export menu opens, so the tap opens the
 * share sheet at once: Safari opens it only within the tap itself.
 */
export function usePdf(open: boolean, make: () => { doc: PrintDoc; name: string } | null): () => void {
  const ready = useRef<Promise<{ blob: Blob; name: string } | null> | null>(null);
  const build = () => {
    const m = make();
    return m ? makePdf(m.doc).then((blob) => ({ blob, name: `${m.name}.pdf` })) : Promise.resolve(null);
  };
  useEffect(() => {
    if (!open) {
      ready.current = null;
      return;
    }
    const p = build();
    p.catch(() => undefined);
    ready.current = p;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return () => {
    const p = ready.current ?? build();
    void p
      .then((f) => f && shareFile(f.blob, f.name))
      .catch((e: unknown) => {
        console.error(e);
        toast('Das PDF ließ sich nicht erstellen');
      });
  };
}
