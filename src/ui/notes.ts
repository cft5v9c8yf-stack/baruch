/**
 * To Apple Notizen: through the share sheet (Teilen, then Notizen), the text with the
 * handwriting as pictures, one per sheet. Where there is no share sheet (a computer, inside
 * Claude), the note is copied with its pictures and pasted into Notizen.
 */
import { A4, dotPath, inkIsEmpty, markerPath, paperPath, penPath, type Ink } from '../ink';
import { useEffect, useState } from 'react';
import { toast } from './parts';

/** Notes are white paper: the light colours, always. */
const PEN: Record<string, string> = { tinte: '#1d2330', blau: '#234a8a', gold: '#8a6a00', gruen: '#3f6a1f' };
const MARK: Record<string, string> = { gelb: 'rgba(255,210,0,0.42)', himmel: 'rgba(11,200,255,0.3)', lind: 'rgba(154,205,50,0.4)' };
const RULE = '#b8c6d3';

/** One sheet as a standalone SVG, the paper printed as in the app. */
export function sheetSvg(ink: Ink, k: number, scale = 1): string {
  const sh = ink.sheets[k];
  const lines = paperPath(ink.paper);
  const w = A4.w * scale;
  const h = A4.h * scale;
  const marks = sh.strokes
    .filter((s) => s.tool === 'marker')
    .map((s) => `<path d="${markerPath(s)}" fill="none" stroke="${MARK[s.color] ?? MARK.gelb}" stroke-width="${s.size}" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
  const pens = sh.strokes
    .filter((s) => s.tool === 'pen')
    .map((s) => `<path d="${penPath(s)}" fill="${PEN[s.color] ?? PEN.tinte}"/>`)
    .join('');
  // Lines in px of the picture: a hair, as printed.
  const hair = (0.6 / scale).toFixed(3);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${A4.w} ${A4.h}">` +
    `<rect width="${A4.w}" height="${A4.h}" fill="#ffffff"/>` +
    (ink.paper === 'punkt' ? `<path d="${dotPath()}" stroke="#9fb0c0" stroke-width="0.6" stroke-linecap="round"/>` : '') +
    (lines ? `<path d="${lines}" fill="none" stroke="${RULE}" stroke-width="${hair}"/>` : '') +
    marks +
    pens +
    `</svg>`
  );
}

/** One sheet as a PNG, A4 at 150 dpi (1240 × 1754). */
export async function sheetPng(ink: Ink, k: number): Promise<Blob> {
  const scale = 1240 / A4.w;
  const svg = sheetSvg(ink, k, scale);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = Math.round(A4.w * scale);
  c.height = Math.round(A4.h * scale);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Bild'))), 'image/png'));
}

export interface NotePack {
  title: string;
  text: string;
  files: File[];
}

/** Text and pictures, made before the tap: the share sheet must open within the tap itself. */
export async function makeNote(title: string, text: string, inks: (Ink | undefined)[], base: string): Promise<NotePack> {
  const files: File[] = [];
  const written = inks.filter((x): x is Ink => !inkIsEmpty(x));
  for (const ink of written) {
    for (let k = 0; k < ink.sheets.length; k++) {
      try {
        const blob = await sheetPng(ink, k);
        files.push(new File([blob], `${base}-${files.length + 1}.png`, { type: 'image/png' }));
      } catch {
        // A picture that cannot be made is left out; the text still goes.
      }
    }
  }
  return { title, text, files };
}

const framed = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

/** Opens the share sheet (choose Notizen there); else copies the note to paste in Notizen. */
export async function toNotes(pack: NotePack): Promise<void> {
  const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
  if (!framed && typeof nav.share === 'function') {
    const withFiles = { title: pack.title, text: pack.text, files: pack.files };
    const data = pack.files.length && nav.canShare?.(withFiles) ? withFiles : { title: pack.title, text: pack.text };
    try {
      await nav.share(data);
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  await copyNote(pack);
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function dataUrl(f: Blob): Promise<string> {
  return new Promise((res) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.readAsDataURL(f);
  });
}

/** Copied as rich text (title bold, pictures inline) and as plain text. */
async function copyNote(pack: NotePack): Promise<void> {
  const [first, ...rest] = pack.text.trimEnd().split('\n');
  const pics = await Promise.all(pack.files.map(dataUrl));
  const html =
    `<h1>${esc(first)}</h1>` +
    rest.map((l) => (l ? `<div>${esc(l)}</div>` : '<div><br></div>')).join('') +
    pics.map((src) => `<div><img src="${src}" width="620"></div>`).join('');
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([pack.text], { type: 'text/plain' }),
        }),
      ]);
    } else {
      await navigator.clipboard.writeText(pack.text);
    }
    toast('Kopiert. In Notizen einsetzen.');
  } catch {
    toast('Kopieren ging hier nicht.');
  }
}

/**
 * The note made ready while the export menu is open, so a tap opens the share sheet at once
 * (Safari opens it only within the tap).
 */
export function useNotePack(open: boolean, make: () => Promise<NotePack>): () => void {
  const [pack, setPack] = useState<NotePack | null>(null);
  useEffect(() => {
    if (!open) return;
    let on = true;
    void make().then((p) => on && setPack(p));
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return () => void (pack ? toNotes(pack) : make().then(toNotes));
}
