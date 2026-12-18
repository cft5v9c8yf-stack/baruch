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
    // Calm: the width varies little, the line follows the pencil without its tremble.
    thinning: s.pen ? 0.3 : 0.15,
    smoothing: 0.72,
    streamline: 0.5,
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

/** Squares and dots every 5 mm, the large squares of the first school years 7 mm (Lineatur 7), lines every 8 mm. */
export const GRID = { karo: 5, grosskaro: 7, punkt: 5, linie: 8 } as const;

/** Every step from the edge onward, not on the edge itself: the paper is printed to its border, without a margin. */
function steps(g: number, len: number): number[] {
  const out: number[] = [];
  for (let k = 1; k * g < len - 0.01; k++) out.push(r1(k * g));
  return out;
}

/** The lines of the paper as one SVG path (for Linie, Karo, Großkaro); dots are separate. */
export function paperPath(paper: Paper): string {
  const { w, h } = A4;
  const parts: string[] = [];
  if (paper === 'linie') {
    for (const y of steps(GRID.linie, h)) parts.push(`M0 ${y}h${w}`);
  } else if (paper === 'karo' || paper === 'grosskaro') {
    const g = GRID[paper];
    for (const x of steps(g, w)) parts.push(`M${x} 0v${h}`);
    for (const y of steps(g, h)) parts.push(`M0 ${y}h${w}`);
  }
  return parts.join('');
}

/** The dots of Punkt, as one path of tiny round-capped lines. */
export function dotPath(): string {
  const g = GRID.punkt;
  const parts: string[] = [];
  for (const y of steps(g, A4.h)) for (const x of steps(g, A4.w)) parts.push(`M${x} ${y}h0`);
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
