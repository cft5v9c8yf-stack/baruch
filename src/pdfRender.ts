/**
 * Draws the common page of printDoc as a PDF file with pdf-lib, on the device: a narrow
 * head with the mark of the app and the book, title and body, the word of the app at the
 * foot of every page. A4, no ground colour, one gold. Taken from Henoch
 * (src/domain/pdfRender.ts), with the mark of Schreiber, the Textmarker, the page of a quote
 * and the handwriting of Schreiber. The standard PDF fonts need no embedding.
 */
import {
  LineCapStyle,
  LineJoinStyle,
  PDFDocument,
  StandardFonts,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  setCharacterSpacing,
  setLineJoin,
  type PDFFont,
  type PDFPage,
  type RGB,
} from 'pdf-lib';
import { APP_NAME, APP_SUBTITLE, type Block, type PrintDoc, type Run, type SvgPath } from './printDoc';

const MM = 72 / 25.4;
const W = 210 * MM;
const H = 297 * MM;
const LEFT = 20 * MM;
const RIGHT = W - 20 * MM;
const WIDTH = RIGHT - LEFT;
/** Where the body starts and ends on every page: clear of the head and the foot. */
const TOP = H - 34 * MM;
const BOTTOM = 34 * MM;

const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = {
  ink: hex('#1d2330'),
  muted: hex('#636a76'),
  quiet: hex('#4a5160'),
  gold: hex('#7f6200'),
  goldLine: hex('#a78100'),
  sun: hex('#d4b13c'),
  arc: hex('#cfc8b8'),
  label: hex('#2e4057'),
  rule: hex('#ddd8ce'),
  box: hex('#8a8578'),
  done: hex('#4f7a17'),
  mark: hex('#f6e6a6'),
};

interface Fonts {
  serif: PDFFont;
  serifBold: PDFFont;
  serifItalic: PDFFont;
  serifBoldItalic: PDFFont;
  sans: PDFFont;
  sansBold: PDFFont;
}

interface Seg {
  text: string;
  font: PDFFont;
  mark?: boolean;
}

/** Only what the standard fonts can write (WinAnsi); anything else becomes a plain stand-in. */
function encodable(font: PDFFont, text: string): string {
  const set = new Set(font.getCharacterSet());
  let out = '';
  for (const ch of text.replace(/\t/g, ' ')) {
    const cp = ch.codePointAt(0)!;
    if (set.has(cp)) out += ch;
    else if (ch === '→') out += '->';
    else if (ch === '✓') out += 'x';
    else if (/\s/.test(ch)) out += ' ';
    else if (cp > 0xffff || /\p{Extended_Pictographic}/u.test(ch)) continue;
    else out += '?';
  }
  return out;
}

const fontOf = (f: Fonts, r: Run, base: 'serif' | 'sans' = 'serif') =>
  base === 'sans' ? (r.bold ? f.sansBold : f.sans) : r.bold && r.italic ? f.serifBoldItalic : r.bold ? f.serifBold : r.italic ? f.serifItalic : f.serif;

/** Splits runs into lines no wider than `max`, word by word; a word longer than a line is cut. */
function wrap(runs: readonly Run[], fonts: Fonts, size: number, max: number, base: 'serif' | 'sans' = 'serif'): Seg[][] {
  const lines: Seg[][] = [];
  let line: Seg[] = [];
  let width = 0;
  const push = () => {
    lines.push(line);
    line = [];
    width = 0;
  };
  for (const r of runs) {
    const font = fontOf(fonts, r, base);
    const parts = encodable(font, r.text).split(/(\n| +)/);
    for (const part of parts) {
      if (part === '') continue;
      if (part === '\n') {
        push();
        continue;
      }
      const space = /^ +$/.test(part);
      if (space && width === 0) continue;
      let w = font.widthOfTextAtSize(part, size);
      if (!space && width + w > max && width > 0) {
        // A word in several runs ("3,24" bold, "." plain) goes to the next line whole.
        let k = line.length;
        while (k > 0 && !/^ +$/.test(line[k - 1]!.text)) k--;
        const carry = k > 0 ? line.splice(k) : [];
        push();
        for (const c of carry) {
          line.push(c);
          width += c.font.widthOfTextAtSize(c.text, size);
        }
      }
      let word = part;
      // A single word wider than the line is broken where it must.
      while (!space && w > max) {
        let n = word.length - 1;
        while (n > 1 && font.widthOfTextAtSize(word.slice(0, n), size) > max) n--;
        line.push({ text: word.slice(0, n), font, mark: r.mark });
        push();
        word = word.slice(n);
        w = font.widthOfTextAtSize(word, size);
      }
      line.push({ text: word, font, mark: r.mark });
      width += w;
    }
  }
  if (line.length) lines.push(line);
  // No trailing spaces at the end of a line.
  return lines.map((l) => {
    while (l.length && /^ +$/.test(l[l.length - 1]!.text)) l.pop();
    return l;
  });
}

function drawPaths(page: PDFPage, paths: readonly SvgPath[], x: number, top: number, scale: number) {
  page.pushOperators(pushGraphicsState(), setLineJoin(LineJoinStyle.Round));
  for (const p of paths) {
    page.drawSvgPath(p.d, {
      x,
      y: top,
      scale,
      ...(p.fill ? { color: hex(p.fill) } : {}),
      ...(p.stroke ? { borderColor: hex(p.stroke), borderWidth: p.width, borderLineCap: LineCapStyle.Round } : {}),
      ...(p.opacity !== undefined ? { borderOpacity: p.opacity } : {}),
    });
  }
  page.pushOperators(popGraphicsState());
}

/** The mark of Schreiber, the scroll with the golden quill (ui/Icons.tsx, AppIcon), on its 6…59 box. */
const MARK: SvgPath[] = [
  { d: 'M12 31a20 20 0 0 1 40 0M18 31a14 14 0 0 1 28 0M24 31a8 8 0 0 1 16 0', stroke: '#d9d3c8', width: 1.1 },
  { d: 'M14 31H50V53H14Z', fill: '#fffdf8', stroke: '#1d2330', width: 2 },
  { d: 'M19 37.5H44M19 42.5H41M19 47.5H29', stroke: '#a5a7ad', width: 1.2 },
  { d: 'M12 28.5a3 3 0 0 1 3 3v21a3 3 0 0 1-6 0v-21a3 3 0 0 1 3-3z', fill: '#e8e3db', stroke: '#1d2330', width: 2 },
  { d: 'M52 28.5a3 3 0 0 1 3 3v21a3 3 0 0 1-6 0v-21a3 3 0 0 1 3-3z', fill: '#e8e3db', stroke: '#1d2330', width: 2 },
  { d: 'M37.5 34C40.5 23.5 46.5 15.5 56.5 9C55.8 20 50.2 28.8 40.5 35.5Z', fill: '#c49c00', width: 0 },
  { d: 'M31 47.5L53.5 11', stroke: '#1d2330', width: 2.2 },
];

export async function renderPdf(doc: PrintDoc): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(doc.title);
  pdf.setCreator(APP_NAME);
  pdf.setProducer(APP_NAME);
  const fonts: Fonts = {
    serif: await pdf.embedFont(StandardFonts.TimesRoman),
    serifBold: await pdf.embedFont(StandardFonts.TimesRomanBold),
    serifItalic: await pdf.embedFont(StandardFonts.TimesRomanItalic),
    serifBoldItalic: await pdf.embedFont(StandardFonts.TimesRomanBoldItalic),
    sans: await pdf.embedFont(StandardFonts.Helvetica),
    sansBold: await pdf.embedFont(StandardFonts.HelveticaBold),
  };

  let page!: PDFPage;
  let y = TOP;

  /** Text with letter spacing, as the small capitals of the labels. */
  const spaced = (text: string, x: number, at: number, size: number, font: PDFFont, color: RGB, spacing: number) => {
    page.pushOperators(pushGraphicsState(), setCharacterSpacing(spacing));
    page.drawText(encodable(font, text), { x, y: at, size, font, color });
    page.pushOperators(setCharacterSpacing(0), popGraphicsState());
  };
  const spacedWidth = (text: string, size: number, font: PDFFont, spacing: number) =>
    font.widthOfTextAtSize(encodable(font, text), size) + spacing * Math.max(0, [...text].length - 1);

  const headAndFoot = () => {
    // Head: the mark, "Henoch" and the subtitle on the left, the place on the right, a gold rule under it.
    const markW = 11 * MM;
    const markTop = H - 12 * MM;
    const ms = markW / 53;
    drawPaths(page, MARK, LEFT - 6 * ms, markTop + 6 * ms, ms);
    const tx = LEFT + markW + 3.2 * MM;
    page.drawText(APP_NAME, { x: tx, y: markTop - 5.2 * MM, size: 13, font: fonts.serifBold, color: C.ink });
    spaced(APP_SUBTITLE.toUpperCase(), tx, markTop - 8.8 * MM, 6.5, fonts.sansBold, C.muted, 1.3);
    const place = doc.place.toUpperCase();
    spaced(place, RIGHT - spacedWidth(place, 7, fonts.sansBold, 1.54), markTop - 8.8 * MM, 7, fonts.sansBold, C.gold, 1.54);
    const ruleY = markTop - 11.6 * MM;
    page.drawLine({ start: { x: LEFT, y: ruleY }, end: { x: RIGHT, y: ruleY }, thickness: 0.25 * MM, color: C.goldLine });

    // Foot: a short gold line, the word of comfort centred under it.
    const comfort = doc.comfort ?? [];
    if (!comfort.length) return;
    const size = 8.5;
    const lead = size * 1.4;
    const max = W - 60 * MM;
    const lines = comfort.flatMap((c) => wrap([{ text: `${c.text} `, italic: true }, { text: c.ref, bold: true }], fonts, size, max));
    let fy = 11 * MM + lead * (lines.length - 1);
    page.drawLine({ start: { x: W / 2 - 6 * MM, y: fy + lead + 1.5 * MM }, end: { x: W / 2 + 6 * MM, y: fy + lead + 1.5 * MM }, thickness: 0.25 * MM, color: C.goldLine });
    for (const line of lines) {
      const segs = line.map((s) => ({ ...s, size: s.font === fonts.serifBold ? 7.5 : size }));
      const lw = segs.reduce((a, s) => a + s.font.widthOfTextAtSize(s.text, s.size), 0);
      let x = W / 2 - lw / 2;
      for (const s of segs) {
        const bold = s.font === fonts.serifBold;
        page.drawText(s.text, { x, y: fy, size: s.size, font: bold ? fonts.sansBold : fonts.serifItalic, color: bold ? C.gold : C.quiet });
        x += (bold ? fonts.sansBold : fonts.serifItalic).widthOfTextAtSize(s.text, s.size);
      }
      fy -= lead;
    }
  };

  const newPage = () => {
    page = pdf.addPage([W, H]);
    y = TOP;
    headAndFoot();
  };
  /** Room for `h` more on this page, else on to the next. */
  const need = (h: number) => {
    if (y - h < BOTTOM) newPage();
  };

  const lines = (runs: readonly Run[], size: number, color: RGB, opts: { indent?: number; lead?: number; base?: 'serif' | 'sans'; keep?: number } = {}) => {
    const indent = opts.indent ?? 0;
    const lead = opts.lead ?? size * 1.55;
    const wrapped = wrap(runs, fonts, size, WIDTH - indent, opts.base);
    wrapped.forEach((line, i) => {
      need(i === 0 ? lead * Math.min(wrapped.length, opts.keep ?? 1) : lead);
      y -= lead;
      let x = LEFT + indent;
      for (const s of line) {
        // The Textmarker: a soft gold under the lower part of the letters, as in the app.
        if (s.mark) page.drawRectangle({ x, y: y + lead - size * 1.05 - size * 0.18, width: s.font.widthOfTextAtSize(s.text, size), height: size * 0.62, color: C.mark });
        page.drawText(s.text, { x, y: y + lead - size * 1.05, size, font: s.font, color });
        x += s.font.widthOfTextAtSize(s.text, size);
      }
    });
  };

  const label = (text: string, gapBefore: number) => {
    // A label never stands alone at the foot of a page.
    need(gapBefore + 8.5 + 3 * MM + 2 * 17.8);
    y -= gapBefore + 8.5;
    spaced(text.toUpperCase(), LEFT, y, 8.5, fonts.sansBold, C.label, 1.53);
    y -= 3 * MM;
  };

  /** Handwriting: the written part of a sheet, as wide as the text, not taller than 180 mm. */
  const drawingSize = (b: Extract<Block, { kind: 'drawing' }>) => {
    const scale = Math.min(WIDTH / b.width, (180 * MM) / b.height);
    return { scale, h: b.height * scale };
  };

  const drawDrawing = (b: Extract<Block, { kind: 'drawing' }>) => {
    const { scale, h } = drawingSize(b);
    const w = b.width * scale;
    need(h + 4 * MM);
    const x = LEFT + (WIDTH - w) / 2;
    page.drawRectangle({ x: LEFT, y: y - h, width: WIDTH, height: h, borderColor: C.rule, borderWidth: 0.2 * MM });
    // The drawing's origin lies above the box by its top: only the written part falls inside.
    drawPaths(page, b.paths, x, y + b.top * scale, scale);
    y -= h + 4 * MM;
  };

  newPage();
  // Title, date, verses.
  lines([{ text: doc.title, bold: true }], 16, C.ink, { lead: 16 * 1.22 });
  if (doc.subtitle) {
    y -= 1.5 * MM;
    lines([{ text: doc.subtitle, italic: true }], 9.5, C.muted, { lead: 9.5 * 1.4 });
  }
  if (doc.verses) {
    y -= 3 * MM;
    lines([{ text: doc.verses, italic: true }], 11.5, C.gold);
  }
  y -= 5 * MM;

  let first = true;
  doc.blocks.forEach((b, i) => {
    switch (b.kind) {
      case 'label': {
        // A label over a drawing goes with it to the next page.
        const next = doc.blocks[i + 1];
        if (next?.kind === 'drawing') need((first ? 0 : 6 * MM) + 8.5 + 3 * MM + drawingSize(next).h + 4 * MM);
        label(b.text, first ? 0 : 6 * MM);
        break;
      }
      case 'heading': {
        if (b.level === 1) {
          need(14 * MM + 3 * 17.8);
          y -= 10 * MM;
          page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: 0.2 * MM, color: C.rule });
          label(b.text, 3 * MM);
        } else {
          y -= b.level === 2 ? 5 * MM : 3 * MM;
          const size = b.level === 2 ? 12 : 10.5;
          lines(b.runs, size, C.ink, { lead: size * 1.3, base: b.level === 2 ? 'serif' : 'sans', keep: 3 });
          y -= 1.5 * MM;
        }
        break;
      }
      case 'entry': {
        if (!first) {
          need(16 * MM + 3 * 17.8);
          y -= 6 * MM;
          page.drawLine({ start: { x: LEFT, y }, end: { x: RIGHT, y }, thickness: 0.2 * MM, color: C.rule });
          y -= 5 * MM;
        }
        lines([{ text: b.title, bold: true }], 13, C.ink, { lead: 13 * 1.3, keep: 4 });
        if (b.date) lines([{ text: b.date, italic: true }], 9.5, C.muted, { lead: 9.5 * 1.45 });
        if (b.verses) {
          y -= 1 * MM;
          lines([{ text: b.verses, italic: true }], 11.5, C.gold);
        }
        y -= 2 * MM;
        break;
      }
      case 'para':
        lines(b.runs, 11.5, C.ink);
        y -= 3 * MM;
        break;
      case 'list':
        b.items.forEach((it, k) => {
          const lead = 11.5 * 1.55;
          need(lead);
          if (b.numbered) {
            page.drawText(`${k + 1}.`, { x: LEFT, y: y - 11.5 * 1.05 + 0.3, size: 10.5, font: fonts.sansBold, color: C.gold });
          } else {
            page.drawText('•', { x: LEFT + 1 * MM, y: y - 11.5 * 1.05 + 0.3, size: 11.5, font: fonts.serif, color: C.goldLine });
          }
          lines(it.runs, 11.5, C.ink, { indent: 6 * MM });
          y -= 1.5 * MM;
        });
        y -= 2.5 * MM;
        break;
      case 'quote': {
        const top = y;
        y -= 1.5 * MM;
        lines(b.runs.map((r) => ({ ...r, italic: true })), 11.5, C.quiet, { indent: 4 * MM });
        if (b.page) {
          // The page of the quote, small and gold, as under a quote in the app.
          need(5 * MM);
          y -= 4.5 * MM;
          spaced(`S. ${b.page}`.toUpperCase(), LEFT + 4 * MM, y + 1 * MM, 7.5, fonts.sansBold, C.gold, 1.2);
        }
        if (top - y < 200) page.drawLine({ start: { x: LEFT + 0.25 * MM, y: top - 2 * MM }, end: { x: LEFT + 0.25 * MM, y: y + 1 * MM }, thickness: 0.5 * MM, color: C.goldLine });
        y -= 3 * MM;
        break;
      }
      case 'drawing':
        drawDrawing(b);
        break;
    }
    first = false;
  });

  return pdf.save({ objectsPerTick: Infinity });
}
