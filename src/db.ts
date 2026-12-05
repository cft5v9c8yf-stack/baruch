/** IndexedDB (Dexie): everything stays on this device. Only this module talks to the database. */
import Dexie, { liveQuery, type Table } from 'dexie';
import { useEffect, useState } from 'react';
import { BACKUP_FORMAT, newId, pages, type Backup, type Book, type BookStatus, type Insight } from './model';

export class LesenDB extends Dexie {
  books!: Table<Book, string>;
  insights!: Table<Insight, string>;

  // Never renamed: otherwise the app no longer finds its entries. The working title stays as the
  // name, so entries already made remain. The preview keeps its entries in a database of its own.
  constructor(name = __PREVIEW__ ? 'henoch-lesen-vorschau' : 'henoch-lesen') {
    super(name);
    this.version(1).stores({
      books: 'id, status, updatedAt',
      insights: 'id, bookId, pinned, createdAt, updatedAt',
    });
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

export async function saveInsight(input: { id?: string; bookId: string; title: string; html: string }): Promise<Insight> {
  const t = now();
  const old = input.id ? await db.insights.get(input.id) : undefined;
  const insight: Insight = old
    ? { ...old, bookId: input.bookId, title: input.title, html: input.html, updatedAt: t }
    : { id: input.id ?? newId(), bookId: input.bookId, title: input.title, html: input.html, pinned: false, createdAt: t, updatedAt: t };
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

export async function exportBackup(): Promise<Backup> {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: now(),
    books: await db.books.toArray(),
    insights: await db.insights.toArray(),
  };
}

/** Adds the backup's entries; an entry already here is replaced by the newer of the two. */
export async function importBackup(b: Backup): Promise<{ books: number; insights: number }> {
  let books = 0;
  let insights = 0;
  await db.transaction('rw', db.books, db.insights, async () => {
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
        await db.insights.put(x);
        insights++;
      }
    }
  });
  return { books, insights };
}

export async function deleteAll(): Promise<void> {
  await db.transaction('rw', db.books, db.insights, async () => {
    await db.insights.clear();
    await db.books.clear();
  });
}
