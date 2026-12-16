/**
 * Handwriting: A4 sheets written on with the Apple Pencil (or a finger), as strokes in
 * millimetres. Pure helpers only: the drawing itself is in ui/Ink.tsx.
 */
import { getStroke } from 'perfect-freehand';

/** A4 in millimetres. */
export const A4 = { w: 210, h: 297 } as const;

export type Paper = 'leer' | 'linie' | 'karo' | 'grosskaro' | 'punkt';
export type Tool = 'pen' | 'marker';

export const PAPERS: { value: Paper; label: string }[] = [
  { value: 'karo', label: 'Karo' },
  { value: 'grosskaro', label: 'Großkaro' },
  { value: 'punkt', label: 'Punkt' },
  { value: 'linie', label: 'Linie' },
  { value: 'leer', label: 'Leer' },
];

/**
 * Colours by name, not by value: they follow the light and the dark design (app.css, .k-…).
 * The colours of Henoch: ink, blue, gold, green. Never red.
 */
export const PEN_COLORS = ['tinte', 'blau', 'gold', 'gruen'] as const;
export const MARKER_COLORS = ['gelb', 'himmel', 'lind'] as const;
export const COLOR_LABEL: Record<string, string> = {
  tinte: 'Tinte',
  blau: 'Blau',
  gold: 'Gold',
  gruen: 'Grün',
  gelb: 'Gelb',
  himmel: 'Himmelblau',
  lind: 'Lindgrün',
};

/** Widths in millimetres. */
export const PEN_SIZES = [0.35, 0.6, 1] as const;
export const MARKER_SIZES = [3.5, 5, 7] as const;

export interface Stroke {
  tool: Tool;
  color: string;
  /** Width in mm. */
  size: number;
  /** x, y (mm, one decimal) and pressure (0–1, two decimals), one after the other. */
  pts: number[];
  /** Pressure was measured (Apple Pencil); otherwise it is simulated from the speed. */
  pen?: boolean;
}

export interface InkSheet {
  strokes: Stroke[];
}

export interface Ink {
  paper: Paper;
  sheets: InkSheet[];
}

export function newInk(paper: Paper = 'karo'): Ink {
  return { paper, sheets: [{ strokes: [] }] };
}

export function inkIsEmpty(ink: Ink | undefined | null): boolean {
  return !ink || ink.sheets.every((s) => !s.strokes.length);
}

export function strokeCount(ink: Ink | undefined | null): number {
  return ink ? ink.sheets.reduce((n, s) => n + s.strokes.length, 0) : 0;
}

/** For saving: without trailing empty sheets; nothing when nothing is written. */
export function trimInk(ink: Ink | undefined | null): Ink | undefined {
  if (inkIsEmpty(ink)) return undefined;
  const sheets = [...ink!.sheets];
  while (sheets.length > 1 && !sheets[sheets.length - 1].strokes.length) sheets.pop();
  return { paper: ink!.paper, sheets };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Adds a point unless it is closer than 0.1 mm to the last one. Kept to 0.01 mm: with small
 * handwriting a coarser grid makes slow strokes tremble.
 */
export function addPoint(pts: number[], x: number, y: number, p: number): boolean {
  const n = pts.length;
  if (n >= 3) {
    const dx = x - pts[n - 3];
    const dy = y - pts[n - 2];
    if (dx * dx + dy * dy < 0.01) return false;
  }
  pts.push(r2(x), r2(y), r2(Math.min(1, Math.max(0, p))));
  return true;
}

/**
 * The points for drawing. The pencil's pressure jumps from event to event; taken as it comes
 * the line swells into lumps. So it is smoothed, and only moves the width a little, as with a
 * fine pen: pressing harder makes the line a little bolder, not twice as thick.
 */
function triples(pts: number[], pen: boolean): number[][] {
  const out: number[][] = [];
  let sp = -1;
  for (let i = 0; i + 2 < pts.length; i += 3) {
    const raw = pts[i + 2];
    // The first event of the pencil often reports no pressure at all.
    sp = sp < 0 ? (raw > 0 ? raw : 0.5) : sp * 0.75 + raw * 0.25;
    out.push([pts[i], pts[i + 1], pen ? 0.3 + sp * 0.5 : 0.5]);
  }
  return out;
}

/** The outline of a pen stroke as an SVG path (filled), a little bolder with the pressure. */
export function penPath(s: Stroke, last = true): string {
  const outline = getStroke(triples(s.pts, !!s.pen), {
    size: s.size * 1.25,
    thinning: s.pen ? 0.45 : 0.2,
    smoothing: 0.62,
    streamline: 0.32,
    simulatePressure: false,
    // A short taper at the start, as the pen meets the paper; the end stays round.
    start: { taper: s.size * 3, cap: true },
    end: { cap: true },
    last,
  });
  return outlinePath(outline);
}

function outlinePath(o: number[][]): string {
  if (!o.length) return '';
  if (o.length < 3) {
    const [x, y] = o[0];
    return `M${x.toFixed(2)} ${y.toFixed(2)}h0.01`;
  }
  const f = (n: number) => n.toFixed(2);
  let d = `M${f(o[0][0])} ${f(o[0][1])}Q`;
  for (let i = 0; i < o.length; i++) {
    const [x0, y0] = o[i];
    const [x1, y1] = o[(i + 1) % o.length];
    d += `${f(x0)} ${f(y0)} ${f((x0 + x1) / 2)} ${f((y0 + y1) / 2)} `;
  }
  return `${d}Z`;
}

/** A marker stroke is drawn as a wide line (stroke, not fill), straight-edged like a felt tip. */
export function markerPath(s: Stroke): string {
  const p = triples(s.pts, false);
  if (!p.length) return '';
  const f = (n: number) => n.toFixed(1);
  if (p.length === 1) return `M${f(p[0][0])} ${f(p[0][1])}h0.1`;
  // Smoothed through the midpoints.
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const mx = (p[i][0] + p[i + 1][0]) / 2;
    const my = (p[i][1] + p[i + 1][1]) / 2;
    d += `Q${f(p[i][0])} ${f(p[i][1])} ${f(mx)} ${f(my)}`;
  }
  const z = p[p.length - 1];
  return `${d}L${f(z[0])} ${f(z[1])}`;
}

function segDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  let t = len ? ((px - ax) * dx + (py - ay) * dy) / len : 0;
  t = Math.max(0, Math.min(1, t));
  const x = ax + t * dx - px;
  const y = ay + t * dy - py;
  return x * x + y * y;
}

/** Whether the eraser at (x, y) with radius r (mm) touches the stroke. */
export function hits(s: Stroke, x: number, y: number, r: number): boolean {
  const reach = r + s.size / 2;
  const reach2 = reach * reach;
  const p = s.pts;
  if (p.length === 3) return (p[0] - x) ** 2 + (p[1] - y) ** 2 <= reach2;
  for (let i = 0; i + 5 < p.length; i += 3) {
    if (segDist2(x, y, p[i], p[i + 1], p[i + 3], p[i + 4]) <= reach2) return true;
  }
  return false;
}

/** The part of a sheet that is written on, with a margin (for the small picture on a card). */
export function bounds(sheet: InkSheet, margin = 6): { x: number; y: number; w: number; h: number } | null {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const s of sheet.strokes) {
    for (let i = 0; i + 2 < s.pts.length; i += 3) {
      x0 = Math.min(x0, s.pts[i]);
      y0 = Math.min(y0, s.pts[i + 1]);
      x1 = Math.max(x1, s.pts[i]);
      y1 = Math.max(y1, s.pts[i + 1]);
    }
  }
  if (x0 === Infinity) return null;
  x0 = Math.max(0, x0 - margin);
  y0 = Math.max(0, y0 - margin);
  x1 = Math.min(A4.w, x1 + margin);
  y1 = Math.min(A4.h, y1 + margin);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/* ------------------------------------------------------------------ Papier */

/** The printed area, as on a pad from the shop: a margin all round. */
export const RULED = { x: 10, y: 14, w: 190, h: 273 } as const;
/** Squares and dots every 5 mm, the large squares of the first school years 7 mm (Lineatur 7), lines every 8 mm. */
export const GRID = { karo: 5, grosskaro: 7, punkt: 5, linie: 8 } as const;

/** The lines of the paper as one SVG path (for Linie, Karo, Großkaro); dots are separate. */
export function paperPath(paper: Paper): string {
  const { x, y, w, h } = RULED;
  const parts: string[] = [];
  if (paper === 'linie') {
    for (let yy = y + GRID.linie; yy <= y + h + 0.01; yy += GRID.linie) parts.push(`M${x} ${yy}h${w}`);
  } else if (paper === 'karo' || paper === 'grosskaro') {
    // Whole squares only, the grid centred in the printed area.
    const g = GRID[paper];
    const gw = Math.floor(w / g) * g;
    const gh = Math.floor(h / g) * g;
    const x0 = r1(x + (w - gw) / 2);
    const y0 = r1(y + (h - gh) / 2);
    for (let k = 0; k * g <= gw + 0.01; k++) parts.push(`M${r1(x0 + k * g)} ${y0}v${gh}`);
    for (let k = 0; k * g <= gh + 0.01; k++) parts.push(`M${x0} ${r1(y0 + k * g)}h${gw}`);
  }
  return parts.join('');
}

/** The dots of Punkt, as one path of tiny round-capped lines. */
export function dotPath(): string {
  const { x, y, w, h } = RULED;
  const g = GRID.punkt;
  const parts: string[] = [];
  for (let yy = y; yy <= y + h + 0.01; yy += g) for (let xx = x; xx <= x + w + 0.01; xx += g) parts.push(`M${xx} ${yy}h0`);
  return parts.join('');
}

/** Checks an ink read from a backup: anything odd is left out rather than drawn wrongly. */
export function cleanInk(x: unknown): Ink | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Partial<Ink>;
  // „Raute“ was there for a day; it became Großkaro.
  const raw = (o.paper as string) === 'raute' ? 'grosskaro' : o.paper;
  const paper = PAPERS.some((p) => p.value === raw) ? (raw as Paper) : 'leer';
  if (!Array.isArray(o.sheets)) return undefined;
  const sheets = o.sheets.map((sh) => ({
    strokes: (Array.isArray(sh?.strokes) ? sh.strokes : []).filter(
      (s: Stroke) =>
        s &&
        (s.tool === 'pen' || s.tool === 'marker') &&
        typeof s.color === 'string' &&
        typeof s.size === 'number' &&
        Array.isArray(s.pts) &&
        s.pts.every((n) => typeof n === 'number' && Number.isFinite(n)),
    ),
  }));
  return trimInk({ paper, sheets });
}
