import { useState } from 'react';
import { addBook, updateBook } from '../db';
import { firstQuote, formatDay, ownText, type Book, type BookStatus, type Insight } from '../model';
import { go } from '../router';
import { Icon } from './Icons';
import { InkThumb } from './Ink';
import { Cover, Segmented, Sheet } from './parts';
import { useSwipeActions } from './useSwipeActions';

/**
 * An insight as a card: the quote set like a page of the book with the golden
 * mark in the margin, under it the own thought, under that small the source.
 * Without a quote: the title and the thought.
 */
export function InsightCard({
  insight,
  book,
  context = 'all',
  short = false,
}: {
  insight: Insight;
  book?: Book;
  /** "book": on the book's own page, the source names page and title instead of the book. */
  context?: 'all' | 'book';
  short?: boolean;
}) {
  const q = firstQuote(insight.html);
  const own = ownText(insight.html);
  const page = q?.page ? `S. ${q.page}` : '';
  const src =
    context === 'book'
      ? [page, insight.title || formatDay(insight.createdAt)].filter(Boolean).join(' · ')
      : [book?.title, page].filter(Boolean).join(' · ');
  return (
    <article
      className={`qc${q ? '' : ' plain'}${short ? ' short' : ''}`}
      onClick={() => go(`/e/${insight.id}`)}
      role="link"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && go(`/e/${insight.id}`)}
    >
      {insight.pinned && <Icon name="pin" size={18} className="qc-pin" />}
      {q ? (
        <>
          <span className="qc-hang" aria-hidden="true">
            “
          </span>
          <p className="qc-q">{q.text}</p>
          {!short && own && <p className="qc-own">{own}</p>}
        </>
      ) : (
        <>
          <p className="qc-title">{insight.title || own.split('\n')[0] || (insight.ink ? 'Mit der Hand geschrieben' : 'Ohne Titel')}</p>
          {own && insight.title && <p className="qc-own">{own}</p>}
        </>
      )}
      {insight.ink && !short && <InkThumb ink={insight.ink} />}
      {src && <p className="qc-src">{src}</p>}
    </article>
  );
}

/** An insight card that is swiped: to the right it is pinned (or loosed), to the left „Löschen“ shows. */
export function SwipeCard({
  insight,
  book,
  open,
  onOpen,
  onPin,
  onDelete,
}: {
  insight: Insight;
  book?: Book;
  open: boolean;
  onOpen: (on: boolean) => void;
  onPin: () => void;
  onDelete: () => void;
}) {
  const { offset, dragging, handlers } = useSwipeActions({
    revealed: open,
    onReveal: onOpen,
    onSwipeRight: onPin,
    width: 96,
    rightWidth: 96,
  });
  return (
    <div className="sw">
      <div className="sw-under" aria-hidden={offset === 0}>
        <div className="sw-act pin" style={{ opacity: offset > 0 ? 1 : 0 }}>
          <Icon name="pin" size={22} />
          <span>{insight.pinned ? 'Lösen' : 'Anheften'}</span>
        </div>
        <button type="button" className="sw-act del" style={{ opacity: offset < 0 ? 1 : 0 }} onClick={onDelete} tabIndex={open ? 0 : -1}>
          <Icon name="del" size={22} />
          <span>Löschen</span>
        </button>
      </div>
      <div
        className="sw-front"
        {...handlers}
        style={{ transform: `translateX(${offset}px)`, transition: dragging ? 'none' : 'transform .22s ease' }}
      >
        <InsightCard insight={insight} book={book} />
      </div>
    </div>
  );
}

export function BookRow({ book, line, from }: { book: Book; line?: string; from?: 'merkliste' }) {
  return (
    <button type="button" className="br" onClick={() => go(`/buch/${book.id}${from ? `?von=${from}` : ''}`)}>
      <Cover book={book} />
      <span className="br-tx">
        <b>{book.title}</b>
        {book.author && <small>{book.author}</small>}
        {line && <em>{line}</em>}
      </span>
      <Icon name="chev" size={20} className="chev" />
    </button>
  );
}

const WHERE: { value: BookStatus; label: string }[] = [
  { value: 'reading', label: 'Ich lese gerade' },
  { value: 'wish', label: 'Merkliste' },
];

/** New book, or edit one: title, author, where it goes, a note if you like. */
export function BookForm({
  book,
  initialStatus = 'reading',
  onClose,
  onSaved,
}: {
  book?: Book;
  initialStatus?: BookStatus;
  onClose: () => void;
  onSaved?: (b: Book) => void;
}) {
  const [title, setTitle] = useState(book?.title ?? '');
  const [author, setAuthor] = useState(book?.author ?? '');
  const [note, setNote] = useState(book?.note ?? '');
  const [status, setStatus] = useState<BookStatus>(initialStatus === 'read' ? 'reading' : initialStatus);
  const save = async () => {
    if (!title.trim()) return;
    if (book) {
      await updateBook(book.id, { title: title.trim(), author: author.trim(), note: note.trim() });
      onSaved?.({ ...book, title, author, note });
    } else {
      const b = await addBook({ title, author, status, note });
      onSaved?.(b);
    }
    onClose();
  };
  return (
    <Sheet title={book ? 'Buch bearbeiten' : 'Neues Buch'} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="fl" htmlFor="bf-title">
          Titel
        </label>
        <input id="bf-title" className="in" value={title} onChange={(e) => setTitle(e.target.value)} autoComplete="off" />
        <label className="fl" htmlFor="bf-author">
          Autor
        </label>
        <input id="bf-author" className="in" value={author} onChange={(e) => setAuthor(e.target.value)} autoComplete="off" />
        {!book && (
          <>
            <p className="fl">Wohin</p>
            <Segmented label="Wohin" options={WHERE} value={status} onChange={setStatus} className="fit" />
          </>
        )}
        <label className="fl" htmlFor="bf-note">
          Notiz <small>wenn du magst</small>
        </label>
        <input
          id="bf-note"
          className="in"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="z. B. empfohlen von …"
          autoComplete="off"
        />
        <button type="submit" className="btn primary wide" disabled={!title.trim()}>
          {book ? 'Änderungen sichern' : 'Buch anlegen'}
        </button>
      </form>
    </Sheet>
  );
}
