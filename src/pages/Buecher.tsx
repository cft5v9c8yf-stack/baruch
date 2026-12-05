import { useState } from 'react';
import { db, useLive } from '../db';
import { formatLong, groupReadByYear, MONTHS, type BookStatus } from '../model';
import { go, type Route } from '../router';
import { BookForm, BookRow } from '../ui/cards';
import { Icon } from '../ui/Icons';
import { Head, SearchAction, Segmented } from '../ui/parts';

/** The three states of a book, as the switch on a book's own page shows them. */
export const STATUS_OPTIONS: { value: BookStatus; label: string }[] = [
  { value: 'reading', label: 'Ich lese gerade' },
  { value: 'wish', label: 'Merkliste' },
  { value: 'read', label: 'Gelesen' },
];

const SHELF: { value: 'reading' | 'read'; label: string }[] = [
  { value: 'reading', label: 'Ich lese gerade' },
  { value: 'read', label: 'Gelesen' },
];

/** Your books: what you are reading and what you have read. What you want to read has its own place. */
export function Buecher({ route }: { route: Route }) {
  const status = route.query.get('s') === 'read' ? 'read' : 'reading';
  const books = useLive(() => db.books.toArray());
  const [adding, setAdding] = useState(false);
  if (!books) return null;

  const reading = books.filter((b) => b.status === 'reading').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <>
      <Head title="Bücher" line={formatLong(new Date())} actions={<SearchAction />} />
      <Segmented
        label="Stand"
        options={SHELF}
        value={status}
        onChange={(v) => go(v === 'reading' ? '/buecher' : '/buecher?s=read', true)}
        className="s2"
      />
      {status === 'read' ? (
        <>
          {groupReadByYear(books).map((g) => (
            <section key={g.year}>
              <h2 className="month">{g.year}</h2>
              <div className="list">
                {g.books.map((b) => (
                  <BookRow key={b.id} book={b} line={`Gelesen im ${MONTHS[new Date(b.finishedAt ?? b.updatedAt).getMonth()]}`} />
                ))}
              </div>
            </section>
          ))}
          {!books.some((b) => b.status === 'read') && (
            <p className="empty">Wenn du ein Buch beendet hast, stelle es auf seiner Seite auf „Gelesen“.</p>
          )}
        </>
      ) : (
        <>
          <div className="list">
            {reading.map((b) => (
              <BookRow key={b.id} book={b} />
            ))}
          </div>
          {!reading.length && (
            <p className="empty">
              Du liest gerade nichts. Lege ein Buch an oder nimm eines von der Merkliste.
            </p>
          )}
          <button type="button" className="addrow" onClick={() => setAdding(true)}>
            <span className="plus">
              <Icon name="plus" size={20} />
            </span>
            Neues Buch
          </button>
        </>
      )}
      {adding && <BookForm initialStatus="reading" onClose={() => setAdding(false)} />}
    </>
  );
}

/** What you want to read: with a note, e.g. who recommended it. „Jetzt lesen“ moves it to Bücher. */
export function Merkliste() {
  const books = useLive(() => db.books.where('status').equals('wish').toArray());
  const [adding, setAdding] = useState(false);
  if (!books) return null;
  const sorted = [...books].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <Head title="Merkliste" line={formatLong(new Date())} actions={<SearchAction />} />
      {sorted.length ? (
        <div className="list first-list">
          {sorted.map((b) => (
            <BookRow key={b.id} book={b} line={b.note || undefined} from="merkliste" />
          ))}
        </div>
      ) : (
        <p className="empty">Noch nichts gemerkt. Was hat dir jemand empfohlen?</p>
      )}
      <button type="button" className="addrow" onClick={() => setAdding(true)}>
        <span className="plus">
          <Icon name="plus" size={20} />
        </span>
        Buch merken
      </button>
      {adding && <BookForm initialStatus="wish" onClose={() => setAdding(false)} />}
    </>
  );
}
