import { useState } from 'react';
import { db, deleteBook, setStatus, useLive } from '../db';
import { bookMarkdown, bookNote } from '../model';
import { makeNote, useNotePack } from '../ui/notes';
import { back, go } from '../router';
import { BookForm, InsightCard } from '../ui/cards';
import { Icon } from '../ui/Icons';
import { ActionSheet, Cover, fileName, Head, saveFile, Segmented, toast } from '../ui/parts';
import { STATUS_OPTIONS } from './Buecher';

/** One book: its cover and state, and everything you took from it. Here you write. */
export function Buch({ id }: { id: string }) {
  const book = useLive(() => db.books.get(id).then((x) => x ?? null), [id]);
  const insights = useLive(() => db.insights.where('bookId').equals(id).toArray(), [id]);
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [exp, setExp] = useState(false);
  const notes = useNotePack(exp, () => {
    const list = [...(insights ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return makeNote(book?.title ?? 'Buch', book ? bookNote(book, list) : '', list.map((i) => i.ink), fileName(book?.title ?? 'buch', '').slice(0, -1));
  });
  if (book === undefined || insights === undefined) return null;
  if (!book) {
    return (
      <>
        <Head title="Bücher" backTo={() => go('/buecher', true)} />
        <p className="empty">Dieses Buch gibt es nicht mehr.</p>
      </>
    );
  }
  const sorted = [...insights].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <Head title="Bücher" backTo={() => back('/buecher')} />
      {/* On the iPad lying: the book at the left, its insights at the right (tablet.css). */}
      <div className="book-page">
      <div className="book-side">
      <div className="bh">
        <Cover book={book} size="l" />
        <div className="bh-tx">
          <h2>{book.title}</h2>
          {book.author && <p>{book.author}</p>}
          {book.note && <p className="bh-note">{book.note}</p>}
          <div className="bh-acts">
            <button
              type="button"
              className="ibtn gold-i"
              aria-label="Exportieren"
              disabled={!sorted.length}
              onClick={() => setExp(true)}
            >
              <Icon name="exp" />
            </button>
            <button type="button" className="ibtn gold-i" aria-label="Mehr" onClick={() => setMenu(true)}>
              <Icon name="dots" />
            </button>
          </div>
        </div>
      </div>
      <Segmented
        label="Stand"
        options={STATUS_OPTIONS}
        value={book.status}
        onChange={(v) => {
          void setStatus(book.id, v);
          if (v === 'read') toast('Unter „Gelesen“ abgelegt');
          else if (v === 'reading' && book.status === 'wish') toast('Jetzt unter Bücher');
          else if (v === 'wish') toast('Auf die Merkliste gesetzt');
        }}
        className="s3"
      />
      </div>
      <div className="book-main">
      <h2 className="lbl">Erkenntnisse</h2>
      {sorted.length ? (
        <div className="cards">
          {sorted.map((i) => (
            <InsightCard key={i.id} insight={i} book={book} context="book" />
          ))}
        </div>
      ) : (
        <p className="empty">Noch nichts festgehalten. Was nimmst du aus diesem Buch mit?</p>
      )}
      </div>
      </div>
      <div className="fab">
        <button type="button" className="btn primary wide" onClick={() => go(`/schreiben?buch=${book.id}`)}>
          Erkenntnis zu diesem Buch
        </button>
      </div>
      {exp && (
        <ActionSheet
          title="Exportieren"
          onClose={() => setExp(false)}
          actions={[
            { label: 'In Notizen sichern', icon: 'note', run: notes },
            { label: 'Als Textdatei', icon: 'page', run: () => void saveFile(fileName(book.title, 'md'), bookMarkdown(book, sorted)) },
          ]}
        />
      )}
      {menu && (
        <ActionSheet
          title={book.title}
          onClose={() => setMenu(false)}
          actions={[
            { label: 'Bearbeiten', icon: 'edit', run: () => setEditing(true) },
            {
              label: 'Buch löschen',
              icon: 'del',
              danger: sorted.length
                ? `Das Buch und seine ${sorted.length === 1 ? 'eine Erkenntnis' : `${sorted.length} Erkenntnisse`} werden gelöscht.`
                : 'Das Buch wird gelöscht.',
              run: async () => {
                await deleteBook(book.id);
                go('/buecher', true);
              },
            },
          ]}
        />
      )}
      {editing && <BookForm book={book} onClose={() => setEditing(false)} />}
    </>
  );
}
