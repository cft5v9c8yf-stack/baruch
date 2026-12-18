/** IndexedDB (Dexie): everything stays on this device. Only this module talks to the database. */
import Dexie, { liveQuery, type Table } from 'dexie';
import { useEffect, useState } from 'react';
import { cleanInk, trimInk, type Ink } from './ink';
import { BACKUP_FORMAT, newId, pages, type Backup, type Book, type BookStatus, type Insight } from './model';
import { alteNotizenHtml, sanitizeSermon, type AlteNotiz, type Dienst, type DienstArt, type Gehalten, type Notizbuch, type Probe, type Reihe } from './prediger';

export class LesenDB extends Dexie {
  books!: Table<Book, string>;
  insights!: Table<Insight, string>;
  dienste!: Table<Dienst, string>;
  reihen!: Table<Reihe, string>;
  notizbuch!: Table<Notizbuch, string>;

  // Never renamed: otherwise the app no longer finds its entries. The working title stays as the
  // name, so entries already made remain. The preview keeps its entries in a database of its own.
  constructor(name = __PREVIEW__ ? 'henoch-lesen-vorschau' : 'henoch-lesen') {
    super(name);
    this.version(1).stores({
      books: 'id, status, updatedAt',
      insights: 'id, bookId, pinned, createdAt, updatedAt',
    });
    // Prediger (16.12.2026): services with their sermon, and the notes to them.
    this.version(2).stores({
      dienste: 'id, date, updatedAt',
      notizen: 'id, dienstId, createdAt, updatedAt',
    });
    // Notizblatt and Predigtreihen (16.12.2026): the note cards of a service become its notes sheet.
    this.version(3)
      .stores({ dienste: 'id, date, reiheId, updatedAt', reihen: 'id, updatedAt' })
      .upgrade(async (tx) => {
        const cards = (await tx.table('notizen').toArray()) as AlteNotiz[];
        await tx
          .table('dienste')
          .toCollection()
          .modify((d: Dienst & { minuten?: number }) => {
            const mine = cards.filter((n) => n.dienstId === d.id);
            d.notizen = sanitizeSermon((d.notizen ?? '') + alteNotizenHtml(mine));
            delete d.minuten;
          });
      });
    this.version(4).stores({ notizen: null });
    // The free notebook for thoughts without a service (16.12.2026).
    this.version(5).stores({ notizbuch: 'id' });
  }
}

export const db = new LesenDB();

/** Re-renders whenever what the query reads changes. undefined while loading. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

const now = () => new Date().toISOString();

export async function addBook(input: { title: string; author: string; status: BookStatus; note: string }): Promise<Book> {
  const t = now();
  const book: Book = {
    id: newId(),
    title: input.title.trim(),
    author: input.author.trim(),
    status: input.status,
    note: input.note.trim(),
    createdAt: t,
    updatedAt: t,
    finishedAt: input.status === 'read' ? t : undefined,
  };
  await db.books.add(book);
  return book;
}

export async function updateBook(id: string, patch: Partial<Pick<Book, 'title' | 'author' | 'note'>>): Promise<void> {
  await db.books.update(id, { ...patch, updatedAt: now() });
}

/** Putting a book on "Gelesen" notes when; taking it off forgets it. */
export async function setStatus(id: string, status: BookStatus): Promise<void> {
  const t = now();
  await db.books.update(id, { status, updatedAt: t, finishedAt: status === 'read' ? t : undefined });
}

export async function deleteBook(id: string): Promise<void> {
  await db.transaction('rw', db.books, db.insights, async () => {
    await db.insights.where('bookId').equals(id).delete();
    await db.books.delete(id);
  });
}

export async function saveInsight(input: { id?: string; bookId: string; title: string; html: string; ink?: Ink }): Promise<Insight> {
  const t = now();
  const old = input.id ? await db.insights.get(input.id) : undefined;
  // Without ink given, the handwriting stays as it is.
  const ink = 'ink' in input ? trimInk(input.ink) : old?.ink;
  const insight: Insight = old
    ? { ...old, bookId: input.bookId, title: input.title, html: input.html, ink, updatedAt: t }
    : { id: input.id ?? newId(), bookId: input.bookId, title: input.title, html: input.html, ink, pinned: false, createdAt: t, updatedAt: t };
  if (!insight.ink) delete insight.ink;
  await db.transaction('rw', db.books, db.insights, async () => {
    await db.insights.put(insight);
    // A book written in is "touched": it moves up among the books being read.
    if (pages(input.html).length || !old) await db.books.update(input.bookId, { updatedAt: t });
  });
  return insight;
}

export async function setPinned(id: string, pinned: boolean): Promise<void> {
  await db.insights.update(id, { pinned });
}

export async function deleteInsight(id: string): Promise<void> {
  await db.insights.delete(id);
}

/* ------------------------------------------------------------------ Prediger */

export type DienstInput = Pick<Dienst, 'art' | 'date' | 'time' | 'ort' | 'text' | 'titel' | 'lieder' | 'absprache'> & { reiheId?: string; kern?: string };

export function emptyDienst(art: DienstArt = 'predigt', date = ''): DienstInput {
  return { art, date, time: art === 'bibelstunde' ? '19:30' : '10:00', ort: '', text: '', titel: '', lieder: '', absprache: '' };
}

export async function addDienst(input: DienstInput): Promise<Dienst> {
  const t = now();
  const d: Dienst = { id: newId(), ...input, notizen: '', html: '', createdAt: t, updatedAt: t };
  if (!d.reiheId) delete d.reiheId;
  await db.dienste.add(d);
  return d;
}

export async function updateDienst(id: string, patch: Partial<DienstInput>): Promise<void> {
  const d = await db.dienste.get(id);
  if (!d) return;
  const next: Dienst = { ...d, ...patch, updatedAt: now() };
  if (!next.reiheId) delete next.reiheId;
  await db.dienste.put(next);
}

export async function saveSermon(id: string, html: string): Promise<void> {
  await db.dienste.update(id, { html: sanitizeSermon(html), updatedAt: now() });
}

/** The notes sheet of a service, or of a series (reihe: true). */
export async function saveNotizen(id: string, html: string, reihe = false): Promise<void> {
  const patch = { notizen: sanitizeSermon(html), updatedAt: now() };
  if (reihe) await db.reihen.update(id, patch);
  else await db.dienste.update(id, patch);
}

export async function saveNotizbuch(html: string): Promise<void> {
  const old = await db.notizbuch.get('frei');
  await db.notizbuch.put({ ...old, id: 'frei', notizen: sanitizeSermon(html), updatedAt: now() });
}

/** The handwriting beside the notes of a service, a series or the notebook; none when empty. */
export async function saveNotizenInk(art: 'dienst' | 'reihe' | 'buch', id: string, ink: Ink | undefined): Promise<void> {
  const kept = trimInk(ink);
  const at = now();
  if (art === 'buch') {
    await db.transaction('rw', db.notizbuch, async () => {
      const old = (await db.notizbuch.get('frei')) ?? { id: 'frei' as const, notizen: '', updatedAt: at };
      const { ink: _old, ...rest } = old;
      await db.notizbuch.put(kept ? { ...rest, ink: kept, updatedAt: at } : { ...rest, updatedAt: at });
    });
    return;
  }
  const table = art === 'reihe' ? db.reihen : db.dienste;
  await table.update(id, { notizenInk: kept, updatedAt: at });
}

/** The sermons of a series in the order given, numbered by hand. */
export async function setReihenfolge(ids: string[]): Promise<void> {
  await db.transaction('rw', db.dienste, async () => {
    for (let k = 0; k < ids.length; k++) await db.dienste.update(ids[k], { folge: k });
  });
}

/** Saves a rehearsal; the earlier ones are kept (the last ten). */
export async function setProbe(id: string, probe: Probe): Promise<void> {
  await db.transaction('rw', db.dienste, async () => {
    const d = await db.dienste.get(id);
    if (!d) return;
    const before = d.proben ?? (d.probe ? [d.probe] : []);
    await db.dienste.update(id, { probe, proben: [...before, probe].slice(-10), updatedAt: now() });
  });
}

/**
 * Takes the sermon of an earlier service as the start of this one: the manuscript, and what is
 * still empty here (title, core sentence, notes). Lieder, Absprachen, rehearsals stay as they are.
 */
export async function predigtUebernehmen(id: string, vonId: string): Promise<void> {
  await db.transaction('rw', db.dienste, async () => {
    const d = await db.dienste.get(id);
    const von = await db.dienste.get(vonId);
    if (!d || !von) return;
    await db.dienste.update(id, {
      html: von.html,
      titel: d.titel.trim() ? d.titel : von.titel,
      kern: d.kern?.trim() ? d.kern : von.kern,
      notizen: d.notizen.trim() ? d.notizen : von.notizen,
      updatedAt: now(),
    });
  });
}

export async function setGehalten(id: string, gehalten: Gehalten | undefined): Promise<void> {
  const d = await db.dienste.get(id);
  if (!d) return;
  const next: Dienst = { ...d, updatedAt: now() };
  if (gehalten) next.gehalten = gehalten;
  else delete next.gehalten;
  await db.dienste.put(next);
}

export async function deleteDienst(id: string): Promise<void> {
  await db.dienste.delete(id);
}

export async function addReihe(input: { titel: string; text: string }): Promise<Reihe> {
  const t = now();
  const r: Reihe = { id: newId(), titel: input.titel.trim(), text: input.text.trim(), notizen: '', createdAt: t, updatedAt: t };
  await db.reihen.add(r);
  return r;
}

export async function updateReihe(id: string, patch: Partial<Pick<Reihe, 'titel' | 'text'>>): Promise<void> {
  await db.reihen.update(id, { ...patch, updatedAt: now() });
}

/** The series goes; its sermons stay, as services of their own (those without a day are deleted with it only if empty). */
export async function deleteReihe(id: string): Promise<void> {
  await db.transaction('rw', db.dienste, db.reihen, async () => {
    const parts = await db.dienste.where('reiheId').equals(id).toArray();
    for (const d of parts) {
      const blank = !d.date && !d.html.trim() && !d.notizen.trim();
      if (blank) await db.dienste.delete(d.id);
      else {
        const { reiheId: _drop, ...rest } = d;
        await db.dienste.put({ ...rest, updatedAt: now() });
      }
    }
    await db.reihen.delete(id);
  });
}

export async function exportBackup(): Promise<Backup> {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: now(),
    books: await db.books.toArray(),
    insights: await db.insights.toArray(),
    dienste: await db.dienste.toArray(),
    reihen: await db.reihen.toArray(),
    notizbuch: await db.notizbuch.toArray(),
  };
}

/** Adds the backup's entries; an entry already here is replaced by the newer of the two. */
export async function importBackup(b: Backup): Promise<{ books: number; insights: number; dienste?: number }> {
  let books = 0;
  let insights = 0;
  let dienste = 0;
  await db.transaction('rw', [db.books, db.insights, db.dienste, db.reihen, db.notizbuch], async () => {
    for (const x of b.notizbuch ?? []) {
      const old = await db.notizbuch.get(x.id);
      if (!old || old.updatedAt < x.updatedAt) {
        const ink = cleanInk(x.ink);
        await db.notizbuch.put({ id: 'frei', notizen: sanitizeSermon(x.notizen ?? ''), updatedAt: x.updatedAt, ...(ink ? { ink } : {}) });
      }
    }
    // Note cards of the first build come along into the notes sheet of their service.
    const cards = (b.notizen ?? []) as AlteNotiz[];
    for (const x of b.dienste ?? []) {
      const old = await db.dienste.get(x.id);
      if (!old || old.updatedAt < x.updatedAt) {
        const { minuten: _m, notizenInk: rawInk, ...rest } = x as Dienst & { minuten?: number };
        const notes = (x.notizen ?? '') + alteNotizenHtml(cards.filter((n) => n.dienstId === x.id));
        const ink = cleanInk(rawInk);
        await db.dienste.put({ ...rest, html: sanitizeSermon(x.html ?? ''), notizen: sanitizeSermon(notes), ...(ink ? { notizenInk: ink } : {}) });
        dienste++;
      }
    }
    for (const x of b.reihen ?? []) {
      const old = await db.reihen.get(x.id);
      if (!old || old.updatedAt < x.updatedAt) {
        const { notizenInk: rawInk, ...rest } = x;
        const ink = cleanInk(rawInk);
        await db.reihen.put({ ...rest, notizen: sanitizeSermon(x.notizen ?? ''), ...(ink ? { notizenInk: ink } : {}) });
      }
    }
    for (const x of b.books) {
      const old = await db.books.get(x.id);
      if (!old || old.updatedAt < x.updatedAt) {
        await db.books.put(x);
        books++;
      }
    }
    for (const x of b.insights) {
      const old = await db.insights.get(x.id);
      if (!old || old.updatedAt < x.updatedAt) {
        const ink = cleanInk(x.ink);
        const { ink: _drop, ...rest } = x;
        await db.insights.put(ink ? { ...rest, ink } : rest);
        insights++;
      }
    }
  });
  return dienste ? { books, insights, dienste } : { books, insights };
}

export async function deleteAll(): Promise<void> {
  await db.transaction('rw', [db.books, db.insights, db.dienste, db.reihen, db.notizbuch], async () => {
    await db.notizbuch.clear();
    await db.reihen.clear();
    await db.dienste.clear();
    await db.insights.clear();
    await db.books.clear();
  });
}
