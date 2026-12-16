/**
 * Passages beside the editor: the notes sheet of the service, of its series, the free notebook,
 * and the insights from your books (with a search). Each can be dragged into the text (iPad:
 * hold and drag) or put in with „Einfügen“ where the caret was. What stands in the text
 * already is marked, not hidden.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { db, useLive } from '../db';
import { searchInsights, type Book } from '../model';
import { insightPassages, passages, passageUsed, sermonPlain, type Passage } from '../prediger';
import { Icon } from './Icons';
import { Segmented } from './parts';
import { PASSAGE_TYPE } from './RichEditor';

export type NotesSource =
  | {
      key: string;
      label: string;
      html: string;
      /** Where its notes sheet opens. */
      open: () => void;
      empty: string;
    }
  | { key: 'buecher'; label: string }
  /** Something else in the same sheet, e.g. the outline of the sermon on the iPhone. */
  | { key: string; label: string; render: () => ReactNode };

export function Passagen({ sources, sermon, onInsert, title = 'Notizen' }: { sources: NotesSource[]; sermon: string; onInsert: (html: string) => void; title?: string }) {
  const [k, setK] = useState(sources[0]?.key ?? '');
  const src = sources.find((s) => s.key === k) ?? sources[0];
  const plain = useMemo(() => sermonPlain(sermon), [sermon]);
  if (!src) return null;
  return (
    <div className="pg">
      <div className="pg-head">
        <h2 className="lbl">{title}</h2>
        {'open' in src && (
          <button type="button" className="linkbtn pg-open" onClick={src.open}>
            Öffnen
          </button>
        )}
      </div>
      {sources.length > 1 && (
        <Segmented
          label="Woher"
          options={sources.map((s) => ({ value: s.key, label: s.label }))}
          value={src.key}
          onChange={setK}
          className={`pg-seg s${Math.min(5, sources.length)}`}
        />
      )}
      {'render' in src ? src.render() : 'open' in src ? <Sheet html={src.html} empty={src.empty} plain={plain} onInsert={onInsert} /> : <Buecher plain={plain} onInsert={onInsert} />}
    </div>
  );
}

function Sheet({ html, empty, plain, onInsert }: { html: string; empty: string; plain: string; onInsert: (html: string) => void }) {
  const list = useMemo(() => passages(html), [html]);
  if (!list.length) return <p className="hint left">{empty}</p>;
  return (
    <>
      <p className="hint left pg-hint">Halte eine Passage und ziehe sie hinüber, oder tippe auf „Einfügen“.</p>
      <PassageList list={list} plain={plain} onInsert={onInsert} />
    </>
  );
}

/** Your books: what you took from them, found by a word, a title or an author. */
function Buecher({ plain, onInsert }: { plain: string; onInsert: (html: string) => void }) {
  const [q, setQ] = useState('');
  const books = useLive(() => db.books.toArray());
  const insights = useLive(() => db.insights.toArray());
  const groups = useMemo(() => {
    if (!books || !insights) return [];
    const byId = new Map<string, Book>(books.map((b) => [b.id, b]));
    const found = searchInsights(insights, byId, q)
      .filter((i) => i.html.trim())
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, q.trim() ? 40 : 12);
    return found
      .map((i) => {
        const b = byId.get(i.bookId);
        const list = insightPassages(i.html, b);
        // With a word searched for, only the passages that hold it, unless it is in the book's name.
        const own = q.trim() && !`${b?.title} ${b?.author} ${i.title}`.toLocaleLowerCase('de').includes(q.trim().toLocaleLowerCase('de'));
        return { i, b, list: own ? list.filter((p) => p.text.toLocaleLowerCase('de').includes(q.trim().toLocaleLowerCase('de'))) : list };
      })
      .filter((g) => g.list.length);
  }, [books, insights, q]);
  if (!books || !insights) return null;
  return (
    <>
      <label className="pg-search">
        <Icon name="search" size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Wort, Buch oder Autor" aria-label="In deinen Büchern suchen" enterKeyHint="search" />
      </label>
      {!insights.length ? (
        <p className="hint left">Was du aus deinen Büchern festhältst, steht hier bereit: Zitate mit Buch und Seite.</p>
      ) : !groups.length ? (
        <p className="hint left">Nichts gefunden.</p>
      ) : (
        <>
          {!q.trim() && <p className="hint left pg-hint">Zuletzt festgehalten. Ein Zitat kommt mit Buch und Seite hinüber.</p>}
          {groups.map(({ i, b, list }) => (
            <section key={i.id} className="pg-book">
              <p className="pg-src">
                <b>{b?.title ?? 'Ohne Buch'}</b>
                {b?.author ? ` · ${b.author}` : ''}
                {i.title ? <span> · {i.title}</span> : null}
              </p>
              <PassageList list={list} plain={plain} onInsert={onInsert} />
            </section>
          ))}
        </>
      )}
    </>
  );
}

const DATE_LINE = /^\d{1,2}\. \p{L}+ \d{4}$/u;

function PassageList({ list, plain, onInsert }: { list: Passage[]; plain: string; onInsert: (html: string) => void }) {
  return (
    <ul className="pg-list">
      {list.map((p, i) => {
        // A date line of the notebook („2. Dezember 2026“) only marks when a thought came:
        // a small line between them, nothing to drag.
        if (p.heading && DATE_LINE.test(p.text))
          return (
            <li key={`${i}${p.text}`} className="pg-date">
              {p.text}
            </li>
          );
        const used = passageUsed(p, plain);
        return (
          <li
            key={`${i}${p.text.slice(0, 20)}`}
            className={`pg-item${p.heading ? ' pg-h' : ''}${used ? ' used' : ''}`}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(PASSAGE_TYPE, p.html);
              e.dataTransfer.setData('text/plain', p.text);
              e.dataTransfer.effectAllowed = 'copy';
            }}
          >
            <span className="pg-grip" aria-hidden="true">
              <Icon name="grip" size={16} />
            </span>
            <div className="pg-body" dangerouslySetInnerHTML={{ __html: p.html }} />
            <span className="pg-foot">
              {used && (
                <span className="pg-used">
                  <Icon name="tick" size={14} /> schon drin
                </span>
              )}
              <button type="button" className="pg-ins" onClick={() => onInsert(p.html)}>
                Einfügen
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const EMPTY = {
  dienst: 'Das Notizblatt ist noch leer. Was dir zum Text einfällt, schreibst du dort auf; hier ziehst du es dann herüber.',
  reihe: 'Die Notizen zur Reihe sind noch leer.',
  buch: 'Das Notizbuch ist noch leer: für Gedanken, die noch zu keinem Dienst gehören.',
};

/**
 * Where passages come from, beside an editor: the service's notes sheet, its series, the free
 * notebook, your books. `ohne` leaves out the sheet being edited.
 */
export function useNoteSources(o: { dienst?: { id: string; notizen: string }; reihe?: { id: string; notizen: string } | null; ohne?: 'dienst' | 'reihe' | 'buch' }, go: (to: string) => void): NotesSource[] | undefined {
  const buch = useLive(async () => (await db.notizbuch.get('frei')) ?? null);
  if (buch === undefined) return undefined;
  const out: NotesSource[] = [];
  if (o.dienst && o.ohne !== 'dienst') out.push({ key: 'dienst', label: 'Dienst', html: o.dienst.notizen, open: () => go(`/notizen/${o.dienst!.id}`), empty: EMPTY.dienst });
  if (o.reihe && o.ohne !== 'reihe') out.push({ key: 'reihe', label: 'Reihe', html: o.reihe.notizen, open: () => go(`/notizen/reihe/${o.reihe!.id}`), empty: EMPTY.reihe });
  if (o.ohne !== 'buch') out.push({ key: 'notizbuch', label: 'Notizbuch', html: buch?.notizen ?? '', open: () => go('/notizen/buch'), empty: EMPTY.buch });
  out.push({ key: 'buecher', label: 'Bücher' });
  return out;
}
