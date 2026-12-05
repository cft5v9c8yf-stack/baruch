import { useEffect, useRef, useState } from 'react';
import { db, deleteInsight, setPinned, useLive } from '../db';
import {
  excerpt,
  formatLong,
  groupByMonth,
  plainText,
  searchBooks,
  searchInsights,
  splitMatch,
  type Insight,
} from '../model';
import { go, type Route } from '../router';
import { BookRow, SwipeCard } from '../ui/cards';
import { Icon } from '../ui/Icons';
import { ActionSheet, Head, toast, WriteAction } from '../ui/parts';

function Marked({ text, query }: { text: string; query: string }) {
  return (
    <>
      {splitMatch(text, query).map((p, k) => (p.hit ? <mark key={k}>{p.t}</mark> : <span key={k}>{p.t}</span>))}
    </>
  );
}

/** Your collection: everything you took from all your books, to read again; the search on top. */
export function Erkenntnisse({ route }: { route: Route }) {
  const books = useLive(() => db.books.toArray());
  const insights = useLive(() => db.insights.toArray());
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [asking, setAsking] = useState<Insight | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const pinnedOnly = route.query.get('angeheftet') === '1';

  useEffect(() => {
    if (route.query.get('suche') === '1') field.current?.focus();
  }, [route]);

  if (!books || !insights) return null;
  const byId = new Map(books.map((b) => [b.id, b]));
  const q = query.trim();
  const pool = pinnedOnly ? insights.filter((i) => i.pinned) : insights;

  const pin = async (i: Insight) => {
    await setPinned(i.id, !i.pinned);
    toast(i.pinned ? 'Gelöst' : 'Angeheftet');
  };

  return (
    <>
      <Head title="Erkenntnisse" line={formatLong(new Date())} actions={<WriteAction />} />
      <label className="in sf">
        <Icon name="search" size={20} />
        <input
          ref={field}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Erkenntnisse durchsuchen"
          aria-label="Erkenntnisse durchsuchen"
          enterKeyHint="search"
        />
        {query && (
          <button type="button" className="ibtn muted-i" aria-label="Suche leeren" onClick={() => setQuery('')}>
            <Icon name="x" size={18} />
          </button>
        )}
      </label>
      {pinnedOnly && (
        <button type="button" className="chip" onClick={() => go('/erkenntnisse', true)}>
          Nur angeheftete <Icon name="x" size={16} />
        </button>
      )}

      {q ? (
        <Results query={q} insights={searchInsights(pool, byId, q)} books={searchBooks(books, q)} byId={byId} />
      ) : pool.length ? (
        groupByMonth(pool, (i) => i.createdAt).map((g) => (
          <section key={g.key}>
            <h2 className="month">{g.label}</h2>
            <div className="cards">
              {g.items.map((i) => (
                <SwipeCard
                  key={i.id}
                  insight={i}
                  book={byId.get(i.bookId)}
                  open={open === i.id}
                  onOpen={(on) => setOpen(on ? i.id : null)}
                  onPin={() => void pin(i)}
                  onDelete={() => setAsking(i)}
                />
              ))}
            </div>
          </section>
        ))
      ) : (
        <p className="empty">
          {books.length
            ? 'Noch keine Erkenntnisse. Öffne unter Bücher ein Buch und halte fest, was du mitnimmst.'
            : 'Lege zuerst unter Bücher an, was du liest.'}
        </p>
      )}
      {pool.length > 0 && !q && <p className="hint">Nach rechts wischen heftet an, nach links löscht.</p>}

      {asking && (
        <ActionSheet
          title={asking.title || 'Erkenntnis'}
          onClose={() => {
            setAsking(null);
            setOpen(null);
          }}
          actions={[
            {
              label: 'Erkenntnis löschen',
              icon: 'del',
              danger: 'Diese Erkenntnis wird gelöscht.',
              run: () => void deleteInsight(asking.id).then(() => toast('Gelöscht')),
            },
          ]}
        />
      )}
    </>
  );
}

function Results({
  query,
  insights,
  books,
  byId,
}: {
  query: string;
  insights: Insight[];
  books: import('../model').Book[];
  byId: Map<string, import('../model').Book>;
}) {
  if (!insights.length && !books.length) return <p className="empty">Nichts gefunden.</p>;
  return (
    <>
      {insights.length > 0 && (
        <>
          <h2 className="lbl">{insights.length === 1 ? '1 Erkenntnis' : `${insights.length} Erkenntnisse`}</h2>
          <div className="list">
            {insights
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .map((i) => {
                const b = byId.get(i.bookId);
                const text = plainText(i.html);
                const inText = text.toLocaleLowerCase('de').includes(query.toLocaleLowerCase('de'));
                return (
                  <button key={i.id} type="button" className="entry" onClick={() => go(`/e/${i.id}`)}>
                    <h3>
                      <Marked text={i.title || excerpt(text, '', 30)} query={query} />
                    </h3>
                    <p className="meta">
                      {inText ? <Marked text={excerpt(text, query)} query={query} /> : <Marked text={b ? `${b.title}${b.author ? ` · ${b.author}` : ''}` : ''} query={query} />}
                    </p>
                  </button>
                );
              })}
          </div>
        </>
      )}
      {books.length > 0 && (
        <>
          <h2 className="lbl">Bücher</h2>
          <div className="list">
            {books.map((b) => (
              <BookRow key={b.id} book={b} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
