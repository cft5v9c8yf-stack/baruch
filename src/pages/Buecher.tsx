import { useState } from 'react';
import { db, useLive } from '../db';
import { formatLong, groupReadByYear, MONTHS, type BookStatus } from '../model';
import { go, type Route } from '../router';
import { BookForm, BookRow } from '../ui/cards';
import { Icon } from '../ui/Icons';
import { Head, SearchAction, Segmented } from '../ui/parts';

export const STATUS_OPTIONS: { value: BookStatus; label: string }[] = [
  { value: 'reading', label: 'Ich lese gerade' },
  { value: 'wish', label: 'Merkliste' },
  { value: 'read', label: 'Gelesen' },
];

/** Your books: what you are reading, what you want to read, what you have read. */
export function Buecher({ route }: { route: Route }) {
  const s = route.query.get('s');
  const status: BookStatus = s === 'wish' || s === 'read' ? s : 'reading';
  const books = useLive(() => db.books.toArray());
  const [adding, setAdding] = useState(false);
  if (!books) return null;

  const shown = books
    .filter((b) => b.status === status)
    .sort((a, b) => (status === 'wish' ? b.createdAt.localeCompare(a.createdAt) : b.updatedAt.localeCompare(a.updatedAt)));

  return (
    <>
      <Head title="Bücher" line={formatLong(new Date())} actions={<SearchAction />} />
      <Segmented
        label="Stand"
        options={STATUS_OPTIONS}
        value={status}
        onChange={(v) => go(v === 'reading' ? '/buecher' : `/buecher?s=${v}`, true)}
        className="s3"
      />
      {status === 'read' ? (
        groupReadByYear(books).map((g) => (
          <section key={g.year}>
            <h2 className="month">{g.year}</h2>
            <div className="list">
              {g.books.map((b) => (
                <BookRow key={b.id} book={b} line={`Gelesen im ${MONTHS[new Date(b.finishedAt ?? b.updatedAt).getMonth()]}`} />
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="list">
          {shown.map((b) => (
            <BookRow key={b.id} book={b} line={status === 'wish' && b.note ? b.note : undefined} />
          ))}
        </div>
      )}
      {status === 'read' && !shown.length && (
        <p className="empty">Wenn du ein Buch beendet hast, stelle es auf seiner Seite auf „Gelesen“.</p>
      )}
      {status !== 'read' && (
        <button type="button" className="addrow" onClick={() => setAdding(true)}>
          <span className="plus">
            <Icon name="plus" size={20} />
          </span>
          Neues Buch
        </button>
      )}
      {adding && <BookForm initialStatus={status} onClose={() => setAdding(false)} />}
    </>
  );
}
