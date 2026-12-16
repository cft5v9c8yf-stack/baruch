import { describe, expect, it } from 'vitest';
import {
  bibleRefs,
  bookMarkdown,
  coverColor,
  COVER_COLORS,
  firstQuote,
  formatRelative,
  groupByMonth,
  groupReadByYear,
  insightMarkdown,
  lastPage,
  ownText,
  parseBackup,
  sanitize,
  searchInsights,
  splitMatch,
  type Book,
  type Insight,
} from './model';

const book = (p: Partial<Book> = {}): Book => ({
  id: 'b1',
  title: 'Gemeinsames Leben',
  author: 'Dietrich Bonhoeffer',
  status: 'reading',
  note: '',
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
  ...p,
});
const insight = (p: Partial<Insight> = {}): Insight => ({
  id: 'i1',
  bookId: 'b1',
  title: 'Das Wunschbild',
  html: '<p>Text</p>',
  pinned: false,
  createdAt: '2026-12-05T10:00:00.000Z',
  updatedAt: '2026-12-05T10:00:00.000Z',
  ...p,
});

describe('sanitize', () => {
  it('keeps the elements of the writing page and drops everything else', () => {
    const out = sanitize(
      '<div>Eins <b>fett</b> <span style="color:red">rot</span></div><script>alert(1)</script>' +
        '<blockquote data-page=" 26 " onclick="x"><p>Zitat</p></blockquote><a href="x">Link</a><mark>gold</mark>' +
        '<span class="bib">Röm 12,10</span><img src=x>',
    );
    expect(out).toBe(
      '<p>Eins <b>fett</b> rot</p>alert(1)<blockquote data-page="26"><p>Zitat</p></blockquote>Link<mark>gold</mark><span class="bib">Röm 12,10</span>',
    );
  });
  it('drops empty blocks and zero-width spaces', () => {
    expect(sanitize('<p></p><p>​A</p><span class="bib">​</span>')).toBe('<p>A</p>');
  });
  it('opens up a paragraph that holds a list', () => {
    expect(sanitize('<p>vor<ul><li>a</li></ul><p>nach</p></p>')).toBe('<p>vor</p><ul><li>a</li></ul><p>nach</p>');
  });
  it('turns strong and em into b and i', () => {
    expect(sanitize('<p><strong>a</strong><em>b</em></p>')).toBe('<p><b>a</b><i>b</i></p>');
  });
});

describe('reading an insight', () => {
  const html =
    '<blockquote data-page="26"><p>Wer seinen Traum …</p></blockquote><p>Mein Gedanke mit <span class="bib">Röm 12,10</span></p><ul><li>Eins</li></ul>';
  it('finds the quote with its page', () => {
    expect(firstQuote(html)).toEqual({ text: 'Wer seinen Traum …', page: '26' });
  });
  it('gives the own text without the quote', () => {
    expect(ownText(html)).toBe('Mein Gedanke mit Röm 12,10\nEins');
  });
  it('collects the Bible references once each', () => {
    expect(bibleRefs(`${html}<p><span class="bib">Röm 12,10</span> <span class="bib">Ps 133,1</span></p>`)).toEqual([
      'Röm 12,10',
      'Ps 133,1',
    ]);
  });
  it('knows the page last noted', () => {
    const a = insight({ id: 'a', html: '<blockquote data-page="17"><p>x</p></blockquote>', updatedAt: '2026-11-29T10:00:00.000Z' });
    const b = insight({ id: 'b', html: '<blockquote data-page="26"><p>y</p></blockquote>', updatedAt: '2026-12-05T10:00:00.000Z' });
    const c = insight({ id: 'c', html: '<p>ohne Seite</p>', updatedAt: '2026-12-06T10:00:00.000Z' });
    expect(lastPage([a, b, c])).toEqual({ page: '26', at: b.updatedAt });
    expect(lastPage([c])).toBeNull();
  });
});

describe('order', () => {
  it('groups by month, newest first, with the year only for other years', () => {
    const now = new Date('2026-12-05T12:00:00');
    const g = groupByMonth(
      [
        insight({ id: 'a', createdAt: '2026-11-20T10:00:00' }),
        insight({ id: 'b', createdAt: '2026-12-02T10:00:00' }),
        insight({ id: 'c', createdAt: '2025-12-02T10:00:00' }),
      ],
      (i) => i.createdAt,
      now,
    );
    expect(g.map((x) => [x.label, x.items.map((i) => i.id)])).toEqual([
      ['Dezember', ['b']],
      ['November', ['a']],
      ['Dezember 2025', ['c']],
    ]);
  });
  it('groups read books by year', () => {
    const g = groupReadByYear([
      book({ id: 'a', status: 'read', finishedAt: '2026-10-03T10:00:00' }),
      book({ id: 'b', status: 'read', finishedAt: '2025-11-03T10:00:00' }),
      book({ id: 'c', status: 'reading' }),
    ]);
    expect(g.map((x) => [x.year, x.books.map((b) => b.id)])).toEqual([
      [2026, ['a']],
      [2025, ['b']],
    ]);
  });
  it('says today, yesterday and the weekday', () => {
    const now = new Date('2026-12-05T12:00:00');
    expect(formatRelative('2026-12-05T08:00:00', now)).toBe('heute');
    expect(formatRelative('2026-12-04T08:00:00', now)).toBe('gestern');
    expect(formatRelative('2026-12-01T08:00:00', now)).toBe('Dienstag');
    expect(formatRelative('2026-11-20T08:00:00', now)).toBe('20. November');
  });
});

describe('covers', () => {
  it('are never red and always the same for a title', () => {
    // Red stays with the liturgy in Henoch.
    expect(COVER_COLORS).not.toContain('#8c2f2f');
    expect(COVER_COLORS.every((c) => parseInt(c.slice(1, 3), 16) <= parseInt(c.slice(3, 5), 16) + 0x20)).toBe(true);
    expect(coverColor('Nachfolge')).toBe(coverColor('Nachfolge'));
  });
});

describe('search', () => {
  const books = new Map([['b1', book()]]);
  it('finds in title, text and book, ignoring case and accents', () => {
    const list = [insight({ id: 'a', html: '<p>christliche Gemeinschaft</p>' }), insight({ id: 'b', title: 'Anderes', html: '<p>nichts</p>', bookId: 'x' })];
    expect(searchInsights(list, books, 'GEMEINSCHAFT').map((i) => i.id)).toEqual(['a']);
    expect(searchInsights(list, books, 'bonhoeffer').map((i) => i.id)).toEqual(['a']);
  });
  it('marks the matches', () => {
    expect(splitMatch('Gemeinschaft ist Geschenk', 'gemeinschaft')).toEqual([
      { t: 'Gemeinschaft', hit: true },
      { t: ' ist Geschenk', hit: false },
    ]);
    expect(splitMatch('Über alles', 'uber')).toEqual([
      { t: 'Über', hit: true },
      { t: ' alles', hit: false },
    ]);
  });
});

describe('export', () => {
  it('writes an insight as Markdown', () => {
    const md = insightMarkdown(
      insight({ html: '<blockquote data-page="26"><p>Zitat</p></blockquote><h3>Was ich mitnehme</h3><ul><li><b>Dankbar</b> sein</li></ul><p><mark>gold</mark></p>' }),
      book(),
    );
    expect(md).toContain('## Das Wunschbild');
    expect(md).toContain('*Gemeinsames Leben, Dietrich Bonhoeffer · 5. Dezember 2026*');
    expect(md).toContain('> Zitat (S. 26)');
    expect(md).toContain('### Was ich mitnehme');
    expect(md).toContain('- **Dankbar** sein');
    expect(md).toContain('==gold==');
  });
  it('writes a book with its insights, oldest first', () => {
    const md = bookMarkdown(book(), [
      insight({ id: 'b', title: 'Zweite', createdAt: '2026-12-05T10:00:00.000Z' }),
      insight({ id: 'a', title: 'Erste', createdAt: '2026-12-01T10:00:00.000Z' }),
    ]);
    expect(md.indexOf('Erste')).toBeLessThan(md.indexOf('Zweite'));
    expect(md.startsWith('# Gemeinsames Leben')).toBe(true);
  });
  it('refuses a file that is no backup', () => {
    expect(() => parseBackup('{"format":"tagzeiten"}')).toThrow('keine Sicherung');
  });
});

describe('Notizen', () => {
  const book = { id: 'b', title: 'Nachfolge', author: 'Dietrich Bonhoeffer', status: 'reading' as const, note: '', createdAt: '', updatedAt: '' };
  const i = {
    id: '1', bookId: 'b', title: 'Billige Gnade', pinned: false, createdAt: '2026-12-16T10:00:00', updatedAt: '2026-12-16T10:00:00',
    html: '<blockquote data-page="29">Billige Gnade ist der Todfeind.</blockquote><p>Gnade <b>kostet</b>.</p><ul><li>eins</li><li>zwei</li></ul>',
  };
  it('puts the title on the first line, then source and day', async () => {
    const { insightNote } = await import('./model');
    expect(insightNote(i, book)).toBe(
      'Billige Gnade\nNachfolge · Dietrich Bonhoeffer · Mittwoch, 16. Dezember 2026\n\n„Billige Gnade ist der Todfeind.“ (S. 29)\n\nGnade kostet.\n• eins\n• zwei\n',
    );
  });
  it('names the handwriting, and makes one note of a book', async () => {
    const { insightNote, bookNote } = await import('./model');
    const ink = { paper: 'karo' as const, sheets: [{ strokes: [] }, { strokes: [] }] };
    expect(insightNote({ ...i, title: '', html: '', ink }, book)).toBe(
      'Nachfolge\nDietrich Bonhoeffer · Mittwoch, 16. Dezember 2026\n\n(Mit der Hand geschrieben: 2 Blätter, in den Bildern)\n',
    );
    const note = bookNote(book, [i, { ...i, id: '2', title: '', html: '<p>Später</p>', createdAt: '2026-12-17T10:00:00' }]);
    expect(note.startsWith('Nachfolge\nDietrich Bonhoeffer\n\nBillige Gnade\n16. Dezember\n')).toBe(true);
    expect(note).toContain('———\n\n17. Dezember\n\nSpäter');
  });
});
