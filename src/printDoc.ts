/**
 * The common page for everything Schreiber exports as PDF, taken from Henoch (src/domain/printDoc.ts):
 * a narrow head with the mark of the app, the book on the right and a thin gold rule; the
 * title, date and body; at the foot the word of the app (Jeremia 36,4). A4, no ground
 * colour, one gold. The page is described here as blocks and drawn as a PDF file on the
 * device (pdfRender.ts); the file goes to the share sheet (Notizen, Dateien, …).
 */
export const APP_NAME = 'Schreiber';
export const APP_SUBTITLE = 'Erkenntnisse aus Büchern';

/** Jeremia 36,4 (Luther 1912), the word of the app, at the foot of every page. */
export const COMFORT = [
  { text: 'Derselbe Baruch schrieb in ein Buch aus dem Munde Jeremia’s alle Reden des HERRN, die er zu ihm geredet hatte.', ref: 'Jeremia\u00a036,4' },
] as const;

/** A piece of text with its emphasis. */
export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  /** Textmarker: a soft gold under the words. */
  mark?: boolean;
}

/** A path of a drawing, in the units of its box. */
export interface SvgPath {
  d: string;
  stroke?: string;
  fill?: string;
  width: number;
  opacity?: number;
}

export type Block =
  /** A small label in capitals over a part ("Handschrift"). */
  | { kind: 'label'; text: string }
  /** 1 a part with a rule above (a book in the whole export), 2 and 3 smaller headings. */
  | { kind: 'heading'; level: 1 | 2 | 3; text: string; runs: Run[] }
  /** The start of one entry among several: rule, title, date, verses. */
  | { kind: 'entry'; title: string; date?: string; verses?: string }
  | { kind: 'para'; runs: Run[] }
  /** A list; `numbered` counts instead of bullets. */
  | { kind: 'list'; items: { runs: Run[] }[]; numbered?: boolean }
  /** A quote from the book, its page after it. */
  | { kind: 'quote'; runs: Run[]; page?: string }
  /** Handwriting: the written part of a sheet, `top` and `height` in its units (mm). */
  | { kind: 'drawing'; width: number; top: number; height: number; paths: SvgPath[] };

export interface PrintDoc {
  /** Shown at the top right: the book, or "Erkenntnisse". */
  place: string;
  title: string;
  /** Under the title, e.g. "Dietrich Bonhoeffer · Mittwoch, 16. Dezember 2026". */
  subtitle?: string;
  /** Bible references under the date, in gold. */
  verses?: string;
  blocks: Block[];
  comfort?: readonly { text: string; ref: string }[];
}

/** A file name without characters a file system dislikes. */
export const safeName = (s: string) =>
  s
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
    .trim();

/** The day as JJMMTT, the way the files are named (as in Henoch). */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getFullYear() % 100)}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

/**
 * Hands a file to the share sheet (iPhone, iPad: Notizen, „In Dateien sichern“, …), or
 * downloads it where there is none. A share cancelled by the user is fine and says nothing.
 */
export async function shareFile(blob: Blob, filename: string): Promise<void> {
  const file = new File([blob], filename, { type: blob.type });
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename.replace(/\.[a-z]+$/, '') });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      // Not allowed here (no tap left, a browser without it): download instead.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** The page as a PDF file. pdf-lib is loaded only when a PDF is made, so the app starts as fast as before. */
export async function makePdf(doc: PrintDoc): Promise<Blob> {
  const { renderPdf } = await import('./pdfRender');
  const bytes = await renderPdf(doc);
  return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
}
