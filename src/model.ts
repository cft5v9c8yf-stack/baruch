/** Books and insights, and the pure helpers around them (no database, no DOM state). */
import { inkIsEmpty, type Ink } from './ink';

export type BookStatus = 'reading' | 'wish' | 'read';

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  /** A short note, e.g. who recommended it. */
  note: string;
  createdAt: string;
  updatedAt: string;
  /** Set when the book is put on "Gelesen". */
  finishedAt?: string;
}

export interface Insight {
  id: string;
  bookId: string;
  title: string;
  /** Sanitised HTML of the body (see sanitize). */
  html: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  /** Handwriting on A4 sheets (Apple Pencil), below the text. */
  ink?: Ink;
}

export const STATUS_LABEL: Record<BookStatus, string> = {
  reading: 'Ich lese gerade',
  wish: 'Merkliste',
  read: 'Gelesen',
};

export const MONTHS = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** "Samstag, 5. Dezember" */
export function formatLong(d: Date): string {
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}

/** "5. Dezember" */
export function formatDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}

/** "heute", "gestern", the weekday within the last week, else "5. Dezember". */
export function formatRelative(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return 'heute';
  if (diff === 1) return 'gestern';
  if (diff > 1 && diff < 7) return WEEKDAYS[d.getDay()];
  return formatDay(iso);
}

/* ------------------------------------------------------------------ Umschläge */

/** The colours of Henoch for covers: blue, gold, green, grey. Never red (red is for the liturgy). */
export const COVER_COLORS = ['#2e4057', '#6b5413', '#3f5a2a', '#4a505b', '#3b4f6b', '#5a4a2a'];

export function coverColor(title: string): string {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return COVER_COLORS[h % COVER_COLORS.length];
}

/* ------------------------------------------------------------------ HTML */

const BLOCK_TAGS = new Set(['P', 'H3', 'UL', 'OL', 'BLOCKQUOTE']);
const ALLOWED = new Set(['P', 'BR', 'H3', 'B', 'STRONG', 'I', 'EM', 'U', 'MARK', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'SPAN', 'DIV']);

/**
 * Keeps only the few elements the writing page makes, without any attribute
 * except a quote's page and the class of a Bible reference. Everything else is
 * unwrapped to its text. DIV (what browsers make for a new line) becomes P.
 */
export function sanitize(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  const clean = (node: Node, doc: Document): Node[] => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = (node.textContent ?? '').replace(/​/g, '');
      return t ? [doc.createTextNode(t)] : [];
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return [];
    const el = node as Element;
    const kids = Array.from(el.childNodes).flatMap((c) => clean(c, doc));
    let tag = el.tagName;
    if (!ALLOWED.has(tag)) return kids;
    if (tag === 'SPAN' && !el.classList.contains('bib')) return kids;
    if (tag === 'DIV') tag = 'P';
    if (tag === 'STRONG') tag = 'B';
    if (tag === 'EM') tag = 'I';
    const out = doc.createElement(tag);
    if (tag === 'BLOCKQUOTE') {
      const page = (el.getAttribute('data-page') ?? '').trim().slice(0, 12);
      out.setAttribute('data-page', page);
    }
    if (tag === 'SPAN') out.className = 'bib';
    // A paragraph that holds a list or a quote (browsers make that) is opened up.
    if ((tag === 'P' || tag === 'H3') && kids.some((k) => k instanceof Element && BLOCK_TAGS.has(k.tagName))) {
      const outNodes: Node[] = [];
      let run: Element | null = null;
      for (const k of kids) {
        if (k instanceof Element && BLOCK_TAGS.has(k.tagName)) {
          run = null;
          outNodes.push(k);
        } else {
          if (!run) outNodes.push((run = doc.createElement(tag)));
          run.appendChild(k);
        }
      }
      return outNodes.filter((n) => n.textContent?.trim() || (n as Element).querySelector?.('br'));
    }
    kids.forEach((k) => out.appendChild(k));
    if (tag !== 'BR' && !out.textContent?.trim() && !out.querySelector('br')) return [];
    return [out];
  };
  const body = doc.body;
  const wrap = doc.createElement('div');
  Array.from(body.childNodes).flatMap((c) => clean(c, doc)).forEach((n) => wrap.appendChild(n));
  return wrap.innerHTML;
}

function parse(html: string): HTMLElement {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div;
}

/** Plain text of the body, one block per line. */
export function plainText(html: string): string {
  const root = parse(html);
  const lines: string[] = [];
  const walk = (el: Element) => {
    for (const c of Array.from(el.children)) {
      if (['P', 'H3', 'LI'].includes(c.tagName)) lines.push(c.textContent?.trim() ?? '');
      else if (c.tagName === 'BLOCKQUOTE') {
        const page = c.getAttribute('data-page');
        lines.push(`„${c.textContent?.trim()}“${page ? ` (S. ${page})` : ''}`);
      } else if (c.children.length) walk(c);
      else lines.push(c.textContent?.trim() ?? '');
    }
  };
  walk(root);
  if (!root.children.length) lines.push(root.textContent?.trim() ?? '');
  return lines.filter(Boolean).join('\n');
}

/** The first quote from the book in an insight, with its page. */
export function firstQuote(html: string): { text: string; page: string } | null {
  const q = parse(html).querySelector('blockquote');
  if (!q) return null;
  return { text: q.textContent?.trim() ?? '', page: q.getAttribute('data-page') ?? '' };
}

/** Everything but the quotes, as plain text (the "own thought" on a card). */
export function ownText(html: string): string {
  const root = parse(html);
  root.querySelectorAll('blockquote').forEach((q) => q.remove());
  return plainText(root.innerHTML);
}

/** The Bible references written in the text, in order, without repeats. */
export function bibleRefs(html: string): string[] {
  const refs = Array.from(parse(html).querySelectorAll('span.bib')).map((s) => s.textContent?.trim() ?? '');
  return [...new Set(refs.filter(Boolean))];
}

/** The pages the insight names (its quotes), last one last. */
export function pages(html: string): string[] {
  return Array.from(parse(html).querySelectorAll('blockquote'))
    .map((q) => q.getAttribute('data-page') ?? '')
    .filter(Boolean);
}

export function isEmpty(title: string, html: string, ink?: Ink | null): boolean {
  return !title.trim() && !plainText(html).trim() && inkIsEmpty(ink);
}

/* ------------------------------------------------------------------ Ordnen */

export interface MonthGroup<T> {
  key: string;
  label: string;
  items: T[];
}

/** Newest first, grouped by month ("Dezember", with the year when it is not this year). */
export function groupByMonth<T>(items: T[], date: (t: T) => string, now = new Date()): MonthGroup<T>[] {
  const sorted = [...items].sort((a, b) => date(b).localeCompare(date(a)));
  const groups: MonthGroup<T>[] = [];
  for (const it of sorted) {
    const d = new Date(date(it));
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      const label = d.getFullYear() === now.getFullYear() ? MONTHS[d.getMonth()] : `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      g = { key, label, items: [] };
      groups.push(g);
    }
    g.items.push(it);
  }
  return groups;
}

/** Read books by the year they were finished, newest first. */
export function groupReadByYear(books: Book[]): { year: number; books: Book[] }[] {
  const read = books
    .filter((b) => b.status === 'read')
    .sort((a, b) => (b.finishedAt ?? b.updatedAt).localeCompare(a.finishedAt ?? a.updatedAt));
  const out: { year: number; books: Book[] }[] = [];
  for (const b of read) {
    const y = new Date(b.finishedAt ?? b.updatedAt).getFullYear();
    let g = out[out.length - 1];
    if (!g || g.year !== y) out.push((g = { year: y, books: [] }));
    g.books.push(b);
  }
  return out;
}

/** The page last noted for a book and when: from its newest insight that names one. */
export function lastPage(insights: Insight[]): { page: string; at: string } | null {
  const sorted = [...insights].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  for (const i of sorted) {
    const p = pages(i.html);
    if (p.length) return { page: p[p.length - 1], at: i.updatedAt };
  }
  return null;
}

/* ------------------------------------------------------------------ Suchen */

function norm(s: string): string {
  return s.toLocaleLowerCase('de').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function matches(text: string, query: string): boolean {
  const q = norm(query.trim());
  return !q || norm(text).includes(q);
}

export function searchInsights(insights: Insight[], books: Map<string, Book>, query: string): Insight[] {
  if (!query.trim()) return insights;
  return insights.filter((i) => {
    const b = books.get(i.bookId);
    return matches(`${i.title}\n${plainText(i.html)}\n${b?.title ?? ''}\n${b?.author ?? ''}`, query);
  });
}

export function searchBooks(books: Book[], query: string): Book[] {
  if (!query.trim()) return [];
  return books.filter((b) => matches(`${b.title}\n${b.author}\n${b.note}`, query));
}

/** Splits text around the matches of the query, for marking them. */
export function splitMatch(text: string, query: string): { t: string; hit: boolean }[] {
  const q = norm(query.trim());
  const chars = Array.from(text);
  const folded = chars.map((c) => norm(c));
  // Only where every character folds to one (German text does), positions line up.
  if (!q || folded.some((f) => f.length !== 1)) return [{ t: text, hit: false }];
  const joined = folded.join('');
  const out: { t: string; hit: boolean }[] = [];
  let i = 0;
  for (let pos = joined.indexOf(q); pos !== -1; pos = joined.indexOf(q, pos + q.length)) {
    if (pos > i) out.push({ t: chars.slice(i, pos).join(''), hit: false });
    out.push({ t: chars.slice(pos, pos + q.length).join(''), hit: true });
    i = pos + q.length;
  }
  if (i < chars.length) out.push({ t: chars.slice(i).join(''), hit: false });
  return out;
}

/** A short excerpt of the text around the first match. */
export function excerpt(text: string, query: string, around = 40): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const q = norm(query.trim());
  const k = q ? norm(flat).indexOf(q) : -1;
  if (k < 0) return flat.length > around * 2 ? `${flat.slice(0, around * 2)} …` : flat;
  const a = Math.max(0, k - around);
  const e = Math.min(flat.length, k + q.length + around);
  return `${a > 0 ? '… ' : ''}${flat.slice(a, e)}${e < flat.length ? ' …' : ''}`;
}

/* ------------------------------------------------------------------ Export */

export function insightMarkdown(i: Insight, book?: Book): string {
  const root = parse(i.html);
  const lines: string[] = [];
  if (i.title.trim()) lines.push(`## ${i.title.trim()}`, '');
  lines.push(`*${book ? `${book.title}${book.author ? `, ${book.author}` : ''} · ` : ''}${formatDay(i.createdAt)} ${new Date(i.createdAt).getFullYear()}*`, '');
  const inline = (el: Element): string =>
    Array.from(el.childNodes)
      .map((n) => {
        if (n.nodeType === Node.TEXT_NODE) return n.textContent ?? '';
        const e = n as Element;
        const inner = inline(e);
        switch (e.tagName) {
          case 'B': return `**${inner}**`;
          case 'I': return `*${inner}*`;
          case 'MARK': return `==${inner}==`;
          case 'BR': return '\n';
          default: return inner;
        }
      })
      .join('');
  for (const c of Array.from(root.children)) {
    if (c.tagName === 'H3') lines.push(`### ${inline(c)}`, '');
    else if (c.tagName === 'BLOCKQUOTE') {
      const p = c.getAttribute('data-page');
      lines.push(`> ${inline(c).trim()}${p ? ` (S. ${p})` : ''}`, '');
    } else if (c.tagName === 'UL' || c.tagName === 'OL') {
      Array.from(c.children).forEach((li, k) => lines.push(`${c.tagName === 'OL' ? `${k + 1}.` : '-'} ${inline(li)}`));
      lines.push('');
    } else lines.push(inline(c), '');
  }
  const n = i.ink?.sheets.length ?? 0;
  if (n) lines.push(`*Dazu ${n === 1 ? 'ein Blatt' : `${n} Blätter`} mit der Hand geschrieben, in Baruch zu sehen.*`, '');
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export function bookMarkdown(book: Book, insights: Insight[]): string {
  const head = `# ${book.title}\n${book.author ? `\n${book.author}\n` : ''}`;
  const body = [...insights]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((i) => insightMarkdown(i))
    .join('\n---\n\n');
  return `${head}\n${body}`;
}

/* ------------------------------------------------------------------ Notizen */

/** "Mittwoch, 16. Dezember 2026" */
function longWithYear(iso: string): string {
  const d = new Date(iso);
  return `${formatLong(d)} ${d.getFullYear()}`;
}

/** The body as lines for a note: quotes in „“ with their page, lists with bullets. */
function noteBody(html: string): string[] {
  const root = parse(html);
  const out: string[] = [];
  for (const c of Array.from(root.children)) {
    const t = (c.textContent ?? '').trim();
    if (c.tagName === 'BLOCKQUOTE') {
      const p = c.getAttribute('data-page');
      out.push('', `„${t}“${p ? ` (S. ${p})` : ''}`, '');
    } else if (c.tagName === 'UL' || c.tagName === 'OL') {
      Array.from(c.children).forEach((li, k) => out.push(`${c.tagName === 'OL' ? `${k + 1}.` : '•'} ${(li.textContent ?? '').trim()}`));
    } else if (c.tagName === 'H3') out.push('', t);
    else if (t) out.push(t);
  }
  if (!root.children.length && root.textContent?.trim()) out.push(root.textContent.trim());
  return out;
}

function tidy(lines: string[]): string {
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

function handNote(i: Insight): string[] {
  const n = i.ink?.sheets.length ?? 0;
  return n ? ['', n === 1 ? '(Mit der Hand geschrieben: im Bild)' : `(Mit der Hand geschrieben: ${n} Blätter, in den Bildern)`] : [];
}

/**
 * One insight as a note for Apple Notizen. The first line becomes the title of the note there,
 * so it is the insight's title (or the book's), then the source and the day.
 */
export function insightNote(i: Insight, book?: Book): string {
  const head = i.title.trim() || book?.title || 'Erkenntnis';
  const src = [i.title.trim() ? book?.title : '', book?.author].filter(Boolean).join(' · ');
  return tidy([head, [src, longWithYear(i.createdAt)].filter(Boolean).join(' · '), '', ...noteBody(i.html), ...handNote(i)]);
}

/** All insights of a book as one note: the book as the title, then oldest first. */
export function bookNote(book: Book, insights: Insight[]): string {
  const parts = [...insights]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((i) => [i.title.trim() || formatDay(i.createdAt), i.title.trim() ? formatDay(i.createdAt) : '', '', ...noteBody(i.html), ...handNote(i)].filter((l, k) => k !== 1 || l));
  const lines = [book.title, book.author, ''];
  parts.forEach((p, k) => lines.push(...(k ? ['', '———', ''] : []), ...p));
  return tidy(lines);
}

/** Kept from the working title „Henoch Lesen“: backups already made must still load. Never rename. */
export const BACKUP_FORMAT = 'henoch-lesen';

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: 1;
  exportedAt: string;
  books: Book[];
  insights: Insight[];
}

export function parseBackup(text: string): Backup {
  const data = JSON.parse(text) as Partial<Backup>;
  if (data.format !== BACKUP_FORMAT || !Array.isArray(data.books) || !Array.isArray(data.insights)) {
    throw new Error('Das ist keine Sicherung von Baruch.');
  }
  return data as Backup;
}
