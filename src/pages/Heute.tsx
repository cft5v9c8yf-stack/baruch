import { useState } from 'react';
import { db, useLive } from '../db';
import { formatLong, formatRelative, isEmpty, lastPage, type Book, type Insight } from '../model';
import { go } from '../router';
import { splitDienste } from '../prediger';
import { BookForm, BookRow, InsightCard } from '../ui/cards';
import { DienstRow } from '../ui/prediger';
import { AppIcon } from '../ui/Icons';
import { Cover, Head, SearchAction, WriteAction } from '../ui/parts';
import { usePrediger } from '../predigerFlag';

/** The start: what you are reading, what you wrote last, what you pinned, what you want to read. For looking, not for writing. */
export function Heute() {
  const books = useLive(() => db.books.toArray());
  const insights = useLive(() => db.insights.toArray());
  const all = useLive(() => db.dienste.toArray());
  const prediger = usePrediger();
  const [adding, setAdding] = useState(false);
  if (!books || !insights || !all) return null;
  // The services show only with the Prediger switched on; they stay saved when it is off.
  const dienste = prediger ? all : [];

  if (!books.length && !dienste.length) {
    return (
      <div className="welcome">
        <AppIcon size={96} />
        <h2>Was liest du gerade?</h2>
        <p>Halte fest, was dir aus einem Buch wichtig wird: einen Satz, eine Seite, einen Gedanken. Alles bleibt auf diesem Gerät.</p>
        <button type="button" className="btn primary wide" onClick={() => setAdding(true)}>
          Erstes Buch anlegen
        </button>
        {adding && <BookForm onClose={() => setAdding(false)} onSaved={(b) => go(`/buch/${b.id}`)} />}
      </div>
    );
  }

  const byId = new Map(books.map((b) => [b.id, b]));
  const reading = books.filter((b) => b.status === 'reading').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const wish = books.filter((b) => b.status === 'wish').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pinned = insights.filter((i) => i.pinned).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  // The newest, not a reminder of old ones. What is pinned stands under „Angeheftet“, not twice.
  const recent = insights
    .filter((i) => !i.pinned && !isEmpty(i.title, i.html, i.ink))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const today = new Date();
  // The next two services, as long as they are within four weeks: what to prepare.
  const next = splitDienste(dienste, today)
    .vor.filter((d) => (new Date(`${d.date}T12:00:00`).getTime() - today.getTime()) / 864e5 < 28)
    .slice(0, 2);

  return (
    <>
      <Head
        title="Heute"
        // As in Henoch: the Today page names the year, the other pages do not.
        line={`${formatLong(today)} ${today.getFullYear()}`}
        actions={
          <>
            <SearchAction />
            <WriteAction />
          </>
        }
      />
      <figure className="section-verse">
        <blockquote>Derselbe Baruch schrieb in ein Buch aus dem Munde Jeremia's alle Reden des HERRN, die er zu ihm geredet hatte.</blockquote>
        <figcaption>
          <span className="bible-ref">Jeremia 36,4</span>
        </figcaption>
      </figure>

      {next.length > 0 && (
        <section>
          <div className="sec">
            <h2 className="lbl">Deine nächsten Dienste</h2>
            <button type="button" className="all" onClick={() => go('/dienste')}>
              Alle
            </button>
          </div>
          <div className="list">
            {next.map((d) => (
              <DienstRow key={d.id} d={d} />
            ))}
          </div>
        </section>
      )}

      {reading.length > 0 && (
        <section>
          <div className="sec">
            <h2 className="lbl">Ich lese gerade</h2>
          </div>
          <div className="rail">
            {reading.map((b) => (
              <ReadingCard key={b.id} book={b} insights={insights.filter((i) => i.bookId === b.id)} />
            ))}
          </div>
        </section>
      )}

      {recent.length > 0 && (
        <section>
          <div className="sec">
            <h2 className="lbl">Zuletzt festgehalten</h2>
            {recent.length > 3 && (
              <button type="button" className="all" onClick={() => go('/erkenntnisse')}>
                Alle
              </button>
            )}
          </div>
          <div className="cards">
            {recent.slice(0, 3).map((i) => (
              <InsightCard key={i.id} insight={i} book={byId.get(i.bookId)} short />
            ))}
          </div>
        </section>
      )}

      {pinned.length > 0 && (
        <section>
          <div className="sec">
            <h2 className="lbl">Angeheftet</h2>
            {pinned.length > 3 && (
              <button type="button" className="all" onClick={() => go('/erkenntnisse?angeheftet=1')}>
                Alle
              </button>
            )}
          </div>
          <div className="cards">
            {pinned.slice(0, 3).map((i) => (
              <InsightCard key={i.id} insight={i} book={byId.get(i.bookId)} short />
            ))}
          </div>
        </section>
      )}

      {wish.length > 0 && (
        <section>
          <div className="sec">
            <h2 className="lbl">Merkliste</h2>
            {wish.length > 3 && (
              <button type="button" className="all" onClick={() => go(prediger ? '/buecher?s=wish' : '/merkliste')}>
                Alle
              </button>
            )}
          </div>
          <div className="list">
            {wish.slice(0, 3).map((b) => (
              <BookRow key={b.id} book={b} line={b.note || undefined} from="merkliste" />
            ))}
          </div>
        </section>
      )}

      {!reading.length && !recent.length && !pinned.length && !wish.length && (
        <p className="empty">Lege unter Bücher fest, was du gerade liest. Dann steht es hier.</p>
      )}
    </>
  );
}

function ReadingCard({ book, insights }: { book: Book; insights: Insight[] }) {
  const last = lastPage(insights);
  const line = last
    ? `Zuletzt S. ${last.page}, ${formatRelative(last.at)}`
    : insights.length
      ? `Zuletzt ${formatRelative(insights.reduce((a, b) => (a.updatedAt > b.updatedAt ? a : b)).updatedAt)}`
      : 'Noch nichts festgehalten';
  return (
    <button type="button" className="cc" onClick={() => go(`/buch/${book.id}`)}>
      <Cover book={book} size="m" />
      <span className="cc-tx">
        <b>{book.title}</b>
        {book.author && <small>{book.author}</small>}
        <span className="cc-last">{line}</span>
      </span>
    </button>
  );
}
