import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { db, deleteInsight, saveInsight, useLive } from '../db';
import {
  bodyIsEmpty,
  currentQuote,
  EMPTY_BODY,
  exec,
  formatsAt,
  leaveQuoteOnEnter,
  normalizeBlocks,
  plainAfterHeading,
  plainNewLine,
  NO_FORMATS,
  setBlock,
  toggleBible,
  toggleMark,
  toggleQuote,
  type Formats,
} from '../editor';
import { formatLong, isEmpty, matches, newId, sanitize, type Book, type BookStatus } from '../model';
import { back, go, type Route } from '../router';
import { BookForm } from '../ui/cards';
import { Icon } from '../ui/Icons';
import { Sheet, toast } from '../ui/parts';

const LAST_BOOK = 'hl:lastBook';

function rememberBook(id: string) {
  try {
    localStorage.setItem(LAST_BOOK, id);
  } catch {
    // ignore
  }
}
function lastBook(): string | null {
  try {
    return localStorage.getItem(LAST_BOOK);
  } catch {
    return null;
  }
}

/** How far the keyboard covers the page from below (iOS keeps the layout viewport). */
function useKeyboardInset(): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setInset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    on();
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    return () => {
      vv.removeEventListener('resize', on);
      vv.removeEventListener('scroll', on);
    };
  }, []);
  return inset;
}

/**
 * A whole page to write on, no form: the book as a pill on top, the date, a
 * large title, then the text. The tools stand above the keyboard; „Aa“ opens
 * the text styles in place of the keyboard. Saved as you write.
 */
export function Schreiben({ route }: { route: Route }) {
  const editId = route.query.get('id');
  const [id] = useState(() => editId ?? newId());
  const [loaded, setLoaded] = useState(!editId);
  const [bookId, setBookId] = useState<string | null>(route.query.get('buch'));
  const [title, setTitle] = useState('');
  const [createdAt, setCreatedAt] = useState(() => new Date().toISOString());
  const [empty, setEmpty] = useState(true);
  const [picking, setPicking] = useState(route.query.get('waehlen') === '1');
  const [focused, setFocused] = useState(false);
  const [panel, setPanel] = useState(false);
  const [fmt, setFmt] = useState<Formats>(NO_FORMATS);
  const [quotePage, setQuotePage] = useState<string | null>(null);
  // The quote whose page is being written: the caret is then in the page field, not the quote.
  const quoteEl = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const saved = useRef(!!editId);
  // The text as last seen: the page may already be gone when the last save runs.
  const html = useRef('');
  const timer = useRef(0);
  const state = useRef({ bookId, title });
  state.current = { bookId, title };
  const inset = useKeyboardInset();
  const books = useLive(() => db.books.toArray());
  const book = books?.find((b) => b.id === bookId);

  // Load an insight to edit, or choose a book for a new one.
  useEffect(() => {
    if (editId) {
      void db.insights.get(editId).then((i) => {
        if (!i) {
          go('/erkenntnisse', true);
          return;
        }
        setBookId(i.bookId);
        setTitle(i.title);
        setCreatedAt(i.createdAt);
        if (body.current) body.current.innerHTML = i.html || EMPTY_BODY;
        html.current = i.html;
        setEmpty(bodyIsEmpty(body.current!));
        setLoaded(true);
      });
    }
  }, [editId]);

  useEffect(() => {
    if (editId || bookId || !books) return;
    // No book given: the one last written in, else the first being read.
    const last = lastBook();
    const pick =
      books.find((b) => b.id === last) ??
      books.filter((b) => b.status === 'reading').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ??
      books[0];
    if (pick) setBookId(pick.id);
    else setPicking(true);
  }, [books, bookId, editId]);

  useLayoutEffect(() => {
    if (!editId && body.current && !body.current.innerHTML) body.current.innerHTML = EMPTY_BODY;
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      // ignore
    }
  }, [editId]);

  // The caret stands in the text at once (when no book has to be chosen first).
  useEffect(() => {
    if (!editId && !picking && body.current) focusBody();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picking]);

  const save = useCallback(async () => {
    window.clearTimeout(timer.current);
    const { bookId: b, title: t } = state.current;
    if (body.current) html.current = body.current.innerHTML;
    if (!b) return;
    const clean = sanitize(html.current);
    if (isEmpty(t, clean)) {
      if (saved.current && !editId) {
        await deleteInsight(id);
        saved.current = false;
      }
      return;
    }
    await saveInsight({ id, bookId: b, title: t.trim(), html: clean });
    saved.current = true;
    rememberBook(b);
  }, [id, editId]);

  const later = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void save(), 600);
  }, [save]);

  // Save on leaving, however the page is left.
  useEffect(() => {
    const flush = () => void save();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, [save]);

  useEffect(() => {
    if (loaded) later();
  }, [title, bookId, loaded, later]);

  const refresh = useCallback(() => {
    const root = body.current;
    if (!root) return;
    html.current = root.innerHTML;
    // While the page field is written in, the selection is there: keep what is shown.
    if (document.activeElement?.closest('.ed-tools')) return;
    setFmt(formatsAt(root));
    const q = currentQuote(root);
    quoteEl.current = q;
    setQuotePage(q ? (q.getAttribute('data-page') ?? '') : null);
    setEmpty(bodyIsEmpty(root));
  }, []);

  useEffect(() => {
    const on = () => refresh();
    document.addEventListener('selectionchange', on);
    return () => document.removeEventListener('selectionchange', on);
  }, [refresh]);

  function editorHasFocus(): boolean {
    const a = document.activeElement;
    return !!a && (a === body.current || !!a.closest('.ed-tools'));
  }

  /** From the page field back to the end of its quote. */
  function backToQuote() {
    const q = quoteEl.current;
    if (!q || !body.current?.contains(q)) return focusBody();
    body.current.focus({ preventScroll: true });
    const r = document.createRange();
    r.selectNodeContents(q.lastElementChild ?? q);
    r.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  }

  function focusBody() {
    const root = body.current;
    if (!root) return;
    root.focus({ preventScroll: true });
    const sel = window.getSelection();
    if (sel && (!sel.rangeCount || !root.contains(sel.anchorNode))) {
      const r = document.createRange();
      r.selectNodeContents(root.lastElementChild ?? root);
      r.collapse(false);
      sel.removeAllRanges();
      sel.addRange(r);
    }
  }

  /** Runs an operation on the text and keeps everything in step. */
  const run = (op: (root: HTMLDivElement) => void) => {
    const root = body.current;
    if (!root) return;
    if (document.activeElement !== root) focusBody();
    op(root);
    normalizeBlocks(root);
    if (!root.firstElementChild) root.innerHTML = EMPTY_BODY;
    refresh();
    later();
  };

  const toggleKeyboard = (show: boolean) => {
    const root = body.current;
    if (!root) return;
    // inputmode "none" hides the keyboard but keeps the caret, so the styles work where you write.
    root.inputMode = show ? '' : 'none';
    root.blur();
    focusBody();
  };

  const openPanel = () => {
    if (panel) {
      setPanel(false);
      toggleKeyboard(true);
    } else {
      setPanel(true);
      toggleKeyboard(false);
    }
  };

  const closeFully = () => {
    setPanel(false);
    if (body.current) body.current.inputMode = '';
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const finish = async () => {
    await save();
    if (saved.current) go(`/e/${id}`, true);
    else back('/');
  };

  const leave = async () => {
    await save();
    if (saved.current) toast('Gesichert');
    back(bookId ? `/buch/${bookId}` : '/');
  };

  const setPage = (v: string) => {
    const q = quoteEl.current;
    if (q && body.current?.contains(q)) q.setAttribute('data-page', v.trim());
    if (body.current) html.current = body.current.innerHTML;
    setQuotePage(v);
    later();
  };

  const tools = focused || panel;

  return (
    <div className="wr">
      <div className="ed-top">
        <button type="button" className="ibtn ed-x" aria-label="Schließen" onClick={() => void leave()}>
          <Icon name="x" />
        </button>
        <button type="button" className="ed-book" onClick={() => setPicking(true)}>
          <span className="spine" aria-hidden="true" />
          <span className="ed-book-t">{book?.title ?? 'Buch wählen'}</span>
          <Icon name="chevd" size={16} />
        </button>
        <button type="button" className="ibtn ed-ok" aria-label="Fertig" onClick={() => void finish()}>
          <Icon name="check" size={32} />
        </button>
      </div>

      <div className="ed-page" style={{ paddingBottom: tools ? inset + 140 + (panel ? 260 : 0) : 120 }}>
        <p className="ed-date">{formatLong(new Date(createdAt))}</p>
        <textarea
          ref={titleRef}
          className="ed-title"
          rows={1}
          placeholder="Titel"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              focusBody();
            }
          }}
          aria-label="Titel"
        />
        {empty && (
          <div className="ghosts">
            <button
              type="button"
              className="ghost"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => run((root) => toggleQuote(root))}
            >
              <span className="qq">“</span>Zitat aus dem Buch
            </button>
            <button
              type="button"
              className="ghost"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => run((root) => toggleBible(root))}
            >
              <span className="cross">†</span>Bibelstelle
            </button>
          </div>
        )}
        <div
          ref={body}
          className={`ed-body${empty ? ' ph' : ''}`}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Text"
          data-placeholder="Was nimmst du mit?"
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(editorHasFocus()), 0)}
          onInput={(e) => {
            const root = body.current;
            if (root) {
              if ((e.nativeEvent as InputEvent).inputType === 'insertParagraph') plainNewLine(root);
              normalizeBlocks(root);
            }
            refresh();
            later();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && body.current && (leaveQuoteOnEnter(body.current) || plainAfterHeading(body.current))) {
              e.preventDefault();
              refresh();
              later();
            }
          }}
          onPaste={(e) => {
            // Only the text: no colours, fonts or links from elsewhere.
            e.preventDefault();
            exec('insertText', e.clipboardData.getData('text/plain'));
          }}
        />
      </div>

      {tools && (
        <div className="ed-tools" style={{ bottom: panel ? 0 : inset }}>
          {quotePage !== null && (
            <label className="pagebar" onPointerDown={(e) => e.stopPropagation()}>
              <span>Seite</span>
              <input
                inputMode="numeric"
                value={quotePage}
                placeholder="–"
                onChange={(e) => setPage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    backToQuote();
                  }
                }}
                onBlur={() => setTimeout(() => setFocused(editorHasFocus()), 0)}
                aria-label="Seite des Zitats"
              />
              <small>des Zitats</small>
            </label>
          )}
          <div className="tbar" role="toolbar" aria-label="Werkzeuge" onPointerDown={(e) => e.preventDefault()}>
            <Tb label="Textstil" on={panel} onClick={openPanel}>
              <span className="aa">Aa</span>
            </Tb>
            <span className="sep" />
            <Tb label="Fett" on={fmt.bold} onClick={() => run(() => exec('bold'))}>
              <b className="gl">F</b>
            </Tb>
            <Tb label="Kursiv" on={fmt.italic} onClick={() => run(() => exec('italic'))}>
              <i className="gl">K</i>
            </Tb>
            <Tb label="Textmarker" on={fmt.mark} onClick={() => run(toggleMark)} gold>
              <Icon name="marker" size={22} />
            </Tb>
            <span className="sep" />
            <Tb label="Liste" on={fmt.block === 'ul'} onClick={() => run(() => exec('insertUnorderedList'))}>
              <Icon name="list" size={22} />
            </Tb>
            <Tb label="Zitat aus dem Buch" on={fmt.block === 'quote'} onClick={() => run((r) => toggleQuote(r))}>
              <span className="qq">“</span>
            </Tb>
            <Tb label="Bibelstelle" on={fmt.bib} onClick={() => run(toggleBible)}>
              <span className="cross">†</span>
            </Tb>
            <Tb label="Tastatur ausblenden" end onClick={closeFully}>
              <Icon name="kbd" size={22} />
            </Tb>
          </div>
          {panel && (
            <div className="panel" onPointerDown={(e) => e.preventDefault()}>
              <div className="pn-head">
                <b>Textstil</b>
                <button type="button" className="ibtn round" aria-label="Textstil schließen" onClick={openPanel}>
                  <Icon name="x" size={18} />
                </button>
              </div>
              <div className="styles">
                <button
                  type="button"
                  className="st t"
                  onClick={() => {
                    setPanel(false);
                    if (body.current) body.current.inputMode = '';
                    titleRef.current?.focus();
                  }}
                >
                  Titel
                </button>
                <button type="button" className={`st h${fmt.block === 'h3' ? ' on' : ''}`} onClick={() => run((r) => setBlock(r, 'h3'))}>
                  Überschrift
                </button>
                <button type="button" className={`st${fmt.block === 'p' ? ' on' : ''}`} onClick={() => run((r) => setBlock(r, 'p'))}>
                  Text
                </button>
                <button type="button" className={`st q${fmt.block === 'quote' ? ' on' : ''}`} onClick={() => run((r) => toggleQuote(r))}>
                  Zitat
                </button>
              </div>
              <div className="pn-row">
                <div className="grp4">
                  <Pb label="Fett" on={fmt.bold} onClick={() => run(() => exec('bold'))}>
                    <b className="gl">F</b>
                  </Pb>
                  <Pb label="Kursiv" on={fmt.italic} onClick={() => run(() => exec('italic'))}>
                    <i className="gl">K</i>
                  </Pb>
                  <Pb label="Unterstrichen" on={fmt.underline} onClick={() => run(() => exec('underline'))}>
                    <u className="gl">U</u>
                  </Pb>
                  <Pb label="Textmarker" on={fmt.mark} onClick={() => run(toggleMark)} gold>
                    <Icon name="marker" size={22} />
                  </Pb>
                </div>
              </div>
              <div className="pn-row">
                <div className="grp4">
                  <Pb label="Aufzählung" on={fmt.block === 'ul'} onClick={() => run(() => exec('insertUnorderedList'))}>
                    <Icon name="list" size={22} />
                  </Pb>
                  <Pb label="Nummern" on={fmt.block === 'ol'} onClick={() => run(() => exec('insertOrderedList'))}>
                    <Icon name="olist" size={22} />
                  </Pb>
                </div>
                <div className="grp4">
                  <Pb label="Einrücken" onClick={() => run(() => exec('indent'))}>
                    <Icon name="indent" size={22} />
                  </Pb>
                  <Pb label="Ausrücken" onClick={() => run(() => exec('outdent'))}>
                    <Icon name="outdent" size={22} />
                  </Pb>
                </div>
              </div>
              <div className="pn-row">
                <div className="grp4">
                  <Pb label="Bibelstelle" on={fmt.bib} onClick={() => run(toggleBible)} txt>
                    <span className="cross">†</span>Bibelstelle
                  </Pb>
                  <Pb
                    label="Seite"
                    on={quotePage !== null}
                    onClick={() => {
                      if (quotePage === null) run((r) => toggleQuote(r));
                      setPanel(false);
                      if (body.current) body.current.inputMode = '';
                      setTimeout(() => document.querySelector<HTMLInputElement>('.pagebar input')?.focus(), 50);
                    }}
                    txt
                  >
                    <span className="pg">S.</span>Seite
                  </Pb>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {picking && (
        <BookPicker
          books={books ?? []}
          current={bookId}
          onPick={(b) => {
            setBookId(b.id);
            rememberBook(b.id);
            setPicking(false);
          }}
          onClose={() => {
            setPicking(false);
            if (!bookId) back('/');
          }}
        />
      )}
    </div>
  );
}

function Tb({
  label,
  on,
  end,
  gold,
  onClick,
  children,
}: {
  label: string;
  on?: boolean;
  end?: boolean;
  gold?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`tb${on ? ' on' : ''}${end ? ' end' : ''}${gold ? ' gold' : ''}`}
      aria-label={label}
      aria-pressed={on}
      title={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Pb({
  label,
  on,
  gold,
  txt,
  onClick,
  children,
}: {
  label: string;
  on?: boolean;
  gold?: boolean;
  txt?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`pb${on ? ' on' : ''}${gold ? ' mk' : ''}${txt ? ' txt' : ''}`}
      aria-label={label}
      aria-pressed={on}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** „Zu welchem Buch?“: a search, the books being read, the Merkliste, and a new book. */
function BookPicker({
  books,
  current,
  onPick,
  onClose,
}: {
  books: Book[];
  current: string | null;
  onPick: (b: Book) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const groups: { status: BookStatus; label: string }[] = [
    { status: 'reading', label: 'Ich lese gerade' },
    { status: 'wish', label: 'Merkliste' },
    { status: 'read', label: 'Gelesen' },
  ];
  if (adding) return <BookForm onClose={() => setAdding(false)} onSaved={onPick} />;
  return (
    <Sheet title="Zu welchem Buch?" onClose={onClose}>
      <label className="find">
        <Icon name="search" size={20} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buch suchen" aria-label="Buch suchen" />
      </label>
      <div className="pick-list">
        {groups.map((g) => {
          const list = books
            .filter((b) => b.status === g.status && matches(`${b.title} ${b.author}`, q))
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          if (!list.length) return null;
          return (
            <section key={g.status}>
              <h3 className="lbl">{g.label}</h3>
              {list.map((b) => (
                <button key={b.id} type="button" className="brow" onClick={() => onPick(b)}>
                  <span className="spine" aria-hidden="true" />
                  <span>
                    <b>{b.title}</b>
                    {b.author && <small>{b.author}</small>}
                  </span>
                  {b.id === current && <Icon name="tick" size={20} className="tickmark" />}
                </button>
              ))}
            </section>
          );
        })}
      </div>
      <button type="button" className="addrow" onClick={() => setAdding(true)}>
        <span className="plus">
          <Icon name="plus" size={20} />
        </span>
        Neues Buch
      </button>
    </Sheet>
  );
}
