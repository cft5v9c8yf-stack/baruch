import { useState } from 'react';
import { db, useLive } from '../db';
import { formatLong, groupReadByYear, MONTHS, type Book, type BookStatus } from '../model';
import { go, type Route } from '../router';
import { BookForm, BookRow } from '../ui/cards';
import { Icon } from '../ui/Icons';
import { Head, SearchAction, Segmented } from '../ui/parts';
import { usePrediger } from '../predigerFlag';

/** The three states of a book, as the switch on a book's own page shows them. */
export const STATUS_OPTIONS: { value: BookStatus; label: string }[] = [
  { value: 'reading', label: 'Ich lese gerade' },
  { value: 'wish', label: 'Merkliste' },
  { value: 'read', label: 'Gelesen' },
];

/** With the Prediger on, the Merkliste stands here: its place in the bar goes to Dienste. */
const SHELF3: { value: BookStatus; label: string }[] = [
  { value: 'reading', label: 'Ich lese gerade' },
  { value: 'wish', label: 'Merkliste' },
  { value: 'read', label: 'Gelesen' },
];
const SHELF2: { value: BookStatus; label: string }[] = [
  { value: 'reading', label: 'Ich lese gerade' },
  { value: 'read', label: 'Gelesen' },
];

/** Your books: what you are reading, what you want to read, what you have read. */
export function Buecher({ route, wish = false }: { route: Route; wish?: boolean }) {
  const prediger = usePrediger();
  const q = route.query.get('s');
  const status: BookStatus = prediger && (wish || q === 'wish') ? 'wish' : q === 'read' ? 'read' : 'reading';
  const books = useLive(() => db.books.toArray());
  const [adding, setAdding] = useState(false);
  if (!books) return null;

  const reading = books.filter((b) => b.status === 'reading').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <>
      <Head title="Bücher" line={formatLong(new Date())} actions={<SearchAction />} />
      <Segmented
        label="Stand"
        options={prediger ? SHELF3 : SHELF2}
        value={status}
        onChange={(v) => go(v === 'reading' ? '/buecher' : `/buecher?s=${v}`, true)}
        className={prediger ? 's3' : 's2'}
      />
      {status === 'wish' ? (
        <MerklisteBody books={books} />
      ) : status === 'read' ? (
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

/** The Merkliste in its own place in the bar, as long as the Prediger is off. */
export function Merkliste() {
  const books = useLive(() => db.books.toArray());
  if (!books) return null;
  return (
    <>
      <Head title="Merkliste" line={formatLong(new Date())} actions={<SearchAction />} />
      <MerklisteBody books={books} />
    </>
  );
}

/** What you want to read: with a note, e.g. who recommended it. „Ich lese gerade“ on its page moves it on. */
function MerklisteBody({ books: all }: { books: Book[] }) {
  const [adding, setAdding] = useState(false);
  const sorted = all.filter((b) => b.status === 'wish').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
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
