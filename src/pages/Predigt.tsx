import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { db, saveSermon, updateDienst, updateNotiz, useLive } from '../db';
import { bodyIsEmpty, EMPTY_BODY, exec, formatsAt, leaveQuoteOnEnter, NO_FORMATS, normalizeBlocks, plainNewLine, toggleBible, toggleMark, toggleQuote, type Formats } from '../editor';
import { dayLong, dienstName, feast, minutesFor, outline, sermonWords, type Notiz } from '../prediger';
import { back, go } from '../router';
import { insertNote, plainAfterBlock, sermonBlockAt, setSermonBlock, type SermonBlock } from '../sermonEditor';
import { Icon } from '../ui/Icons';
import { NotizAdd, NotizGroups } from '../ui/notizen';
import { Sheet, toast } from '../ui/parts';
import { useKeyboardInset } from '../ui/viewport';

/**
 * Writing the sermon: a whole page, the tools above the keyboard as on the writing page of
 * Schreiber, with the building blocks of the print layout. The notes are beside it on the iPad
 * and a tap away on the iPhone; a note goes into the text where the caret was.
 */
export function Predigt({ id }: { id: string }) {
  const d = useLive(() => db.dienste.get(id), [id]);
  const notes = useLive(() => db.notizen.where('dienstId').equals(id).toArray(), [id]);
  const body = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [titel, setTitel] = useState('');
  const [focused, setFocused] = useState(false);
  const [panel, setPanel] = useState(false);
  const [fmt, setFmt] = useState<Formats>(NO_FORMATS);
  const [block, setBlock] = useState<SermonBlock>('p');
  const [empty, setEmpty] = useState(true);
  const [stats, setStats] = useState({ words: 0, teile: [] as { titel: string; words: number }[] });
  const [notesOpen, setNotesOpen] = useState(false);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1000px)').matches);
  const last = useRef<Range | null>(null);
  const timer = useRef(0);
  const inset = useKeyboardInset();

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1000px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);

  useLayoutEffect(() => {
    if (loaded || !d || !body.current) return;
    body.current.innerHTML = d.html || EMPTY_BODY;
    setTitel(d.titel);
    setLoaded(true);
    setEmpty(bodyIsEmpty(body.current));
    setStats({ words: sermonWords(d.html), teile: outline(d.html) });
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      // ignore
    }
  }, [d, loaded]);

  const save = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!body.current || !loaded) return;
    await saveSermon(id, body.current.innerHTML);
  }, [id, loaded]);

  const later = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void save(), 600);
  }, [save]);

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

  const refresh = useCallback(() => {
    const root = body.current;
    if (!root) return;
    const sel = window.getSelection();
    if (sel?.rangeCount && root.contains(sel.anchorNode)) last.current = sel.getRangeAt(0).cloneRange();
    setFmt(formatsAt(root));
    setBlock(sermonBlockAt(root));
    setEmpty(bodyIsEmpty(root));
    const html = root.innerHTML;
    setStats({ words: sermonWords(html), teile: outline(html) });
  }, []);

  useEffect(() => {
    const on = () => refresh();
    document.addEventListener('selectionchange', on);
    return () => document.removeEventListener('selectionchange', on);
  }, [refresh]);

  function focusBody() {
    const root = body.current;
    if (!root) return;
    root.focus({ preventScroll: true });
    const sel = window.getSelection();
    if (sel && (!sel.rangeCount || !root.contains(sel.anchorNode))) {
      if (last.current && root.contains(last.current.startContainer)) {
        sel.removeAllRanges();
        sel.addRange(last.current);
      } else {
        const r = document.createRange();
        r.selectNodeContents(root.lastElementChild ?? root);
        r.collapse(false);
        sel.removeAllRanges();
        sel.addRange(r);
      }
    }
  }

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

  const openPanel = () => {
    const root = body.current;
    if (!root) return;
    const next = !panel;
    setPanel(next);
    root.inputMode = next ? 'none' : '';
    root.blur();
    focusBody();
  };

  const closeFully = () => {
    setPanel(false);
    if (body.current) body.current.inputMode = '';
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const onInsert = (n: Notiz) => {
    const root = body.current;
    if (!root) return;
    insertNote(root, n.text, n.art === 'zitat', last.current);
    normalizeBlocks(root);
    void updateNotiz(n.id, { used: true });
    setNotesOpen(false);
    refresh();
    later();
    toast('Eingefügt');
  };

  const leave = async () => {
    await save();
    back(`/dienst/${id}`);
  };

  if (d === null) return null;
  const teile = stats.teile.map((t) => t.titel);
  const tools = (focused || panel) && !notesOpen;
  const min = minutesFor(stats.words);

  const notesPane = notes && (
    <>
      <NotizAdd dienstId={id} />
      <NotizGroups notes={notes} teile={teile} onInsert={onInsert} />
      {!notes.length && <p className="hint left">Notizen zu dieser Predigt stehen hier. „Einfügen“ setzt sie dort in den Text, wo du zuletzt geschrieben hast.</p>}
    </>
  );

  return (
    <div className={`wr sermon-wr${wide ? ' wide' : ''}`}>
      <div className="ed-top">
        <button type="button" className="ibtn ed-x" aria-label="Schließen" onClick={() => void leave()}>
          <Icon name="x" />
        </button>
        <button type="button" className="ed-book" onClick={() => void leave()}>
          <span className="ed-book-t">{d ? `${feast(d.date) ?? dayLong(d.date)} · ${d.text || dienstName(d)}` : ''}</span>
        </button>
        <span className="ed-acts">
          {!wide && (
            <button type="button" className="ibtn" aria-label="Notizen" onClick={() => setNotesOpen(true)}>
              <Icon name="notes" size={24} />
            </button>
          )}
          <button
            type="button"
            className="ibtn"
            aria-label="Vortrag"
            disabled={!stats.words}
            onClick={() => void save().then(() => go(`/vortrag/${id}`))}
          >
            <Icon name="play" size={22} />
          </button>
          <button type="button" className="ibtn ed-ok" aria-label="Fertig" onClick={() => void leave()}>
            <Icon name="check" size={32} />
          </button>
        </span>
      </div>

      <div className="sermon-grid">
        {wide && <aside className="sermon-notes">{notesPane}</aside>}
        <div className="ed-page sermon-page" style={{ paddingBottom: tools ? inset + 140 + (panel ? 300 : 0) : 120 }}>
          {d && (
            <p className="ed-date">
              {dayLong(d.date)}
              {d.ort ? ` · ${d.ort}` : ''}
            </p>
          )}
          <textarea
            ref={fitTitle}
            className="ed-title"
            rows={1}
            placeholder="Titel der Predigt"
            value={titel}
            onChange={(e) => {
              setTitel(e.target.value);
              void updateDienst(id, { titel: e.target.value });
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                focusBody();
              }
            }}
            aria-label="Titel der Predigt"
          />
          {d?.text && <p className="sermon-text bible-ref">Predigt zu {d.text}</p>}
          {empty && (
            <div className="ghosts">
              <button type="button" className="ghost" onPointerDown={(e) => e.preventDefault()} onClick={() => run((r) => setSermonBlock(r, 'h2'))}>
                <span className="gh-h2">1</span>Abschnitt
              </button>
              <button type="button" className="ghost" onPointerDown={(e) => e.preventDefault()} onClick={() => (wide ? undefined : setNotesOpen(true))}>
                <Icon name="notes" size={18} />
                Aus den Notizen
              </button>
            </div>
          )}
          <div
            ref={body}
            className={`ed-body sermon${empty ? ' ph' : ''}`}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label="Predigt"
            data-placeholder="Der Einstieg …"
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(!!document.activeElement && (document.activeElement === body.current || !!document.activeElement.closest('.ed-tools'))), 0)}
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
              if (e.key === 'Enter' && !e.shiftKey && body.current && (leaveQuoteOnEnter(body.current) || plainAfterBlock(body.current))) {
                e.preventDefault();
                refresh();
                later();
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              exec('insertText', e.clipboardData.getData('text/plain'));
            }}
          />
        </div>
        {wide && (
          <aside className="sermon-outline">
            <h2 className="lbl">Gliederung</h2>
            {stats.teile.length ? (
              <ol className="ol-nav">
                {stats.teile.map((t, k) => (
                  <li key={`${t.titel}${k}`}>
                    <button
                      type="button"
                      onClick={() => {
                        const hs = body.current?.querySelectorAll('h2');
                        const target = t.titel === 'Einstieg' && k === 0 ? body.current?.firstElementChild : hs?.[stats.teile[0].titel === 'Einstieg' ? k - 1 : k];
                        target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                      }}
                    >
                      <span>{t.titel}</span>
                      <span>{minutesFor(t.words)} Min.</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="hint left">Mit „Abschnitt“ (unter Aa) gliederst du die Predigt.</p>
            )}
            <h2 className="lbl">Dauer</h2>
            <Duration min={min} plan={d?.minuten ?? 0} />
            {d?.lieder.trim() && (
              <>
                <h2 className="lbl">Lieder</h2>
                <p className="pre small">{d.lieder.trim()}</p>
              </>
            )}
          </aside>
        )}
      </div>

      {!tools && (
        <div className="sermon-status">
          {stats.words} Wörter · etwa {min} von {d?.minuten ?? 0} Min.
        </div>
      )}

      {tools && (
        <div className="ed-tools" style={{ bottom: panel ? 0 : inset }}>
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
            <Tb label="Kernsatz" on={block === 'kern'} onClick={() => run((r) => setSermonBlock(r, 'kern'))} gold>
              <Icon name="kern" size={22} />
            </Tb>
            <Tb label="Bibelstelle" on={fmt.bib} onClick={() => run(toggleBible)}>
              <span className="cross">†</span>
            </Tb>
            {!wide && (
              <Tb label="Notizen" onClick={() => setNotesOpen(true)}>
                <Icon name="notes" size={22} />
              </Tb>
            )}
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
              <div className="styles sermon-styles">
                <button type="button" className={`st s-h2${block === 'h2' ? ' on' : ''}`} onClick={() => run((r) => setSermonBlock(r, 'h2'))}>
                  Abschnitt
                </button>
                <button type="button" className={`st s-h3${block === 'h3' ? ' on' : ''}`} onClick={() => run((r) => setSermonBlock(r, 'h3'))}>
                  Unterpunkt
                </button>
                <button type="button" className={`st${block === 'p' ? ' on' : ''}`} onClick={() => run((r) => setSermonBlock(r, 'p'))}>
                  Text
                </button>
                <button type="button" className={`st s-h4${block === 'h4' ? ' on' : ''}`} onClick={() => run((r) => setSermonBlock(r, 'h4'))}>
                  Anwendung
                </button>
                <button type="button" className={`st s-leit${block === 'leit' ? ' on' : ''}`} onClick={() => run((r) => setSermonBlock(r, 'leit'))}>
                  Leitsatz
                </button>
                <button type="button" className={`st s-kern${block === 'kern' ? ' on' : ''}`} onClick={() => run((r) => setSermonBlock(r, 'kern'))}>
                  Kernsatz
                </button>
                <button type="button" className={`st q${block === 'quote' ? ' on' : ''}`} onClick={() => run((r) => toggleQuote(r))}>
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
                  <Pb label="Aufzählung" on={block === 'ul'} onClick={() => run(() => exec('insertUnorderedList'))}>
                    <Icon name="list" size={22} />
                  </Pb>
                  <Pb label="Nummern" on={block === 'ol'} onClick={() => run(() => exec('insertOrderedList'))}>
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
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {notesOpen && !wide && (
        <Sheet title="Notizen" onClose={() => setNotesOpen(false)}>
          <div className="sheet-notes">{notesPane}</div>
        </Sheet>
      )}
    </div>
  );
}

/** The title grows with its lines, from the first render on. */
function fitTitle(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
}

function Duration({ min, plan }: { min: number; plan: number }) {
  const max = Math.max(min, plan, 1) * 1.1;
  return (
    <div className="dur">
      <div className="dur-bar">
        <i style={{ width: `${(min / max) * 100}%` }} className={min > plan ? 'over' : ''} />
        {plan > 0 && <b style={{ left: `${(plan / max) * 100}%` }} />}
      </div>
      <p className="hint left">
        etwa {min} Min. geschrieben · geplant {plan}
      </p>
    </div>
  );
}

function Tb({ label, on, gold, end, onClick, children }: { label: string; on?: boolean; gold?: boolean; end?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`tb${on ? ' on' : ''}${gold ? ' gold' : ''}${end ? ' end' : ''}`} aria-label={label} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

function Pb({ label, on, gold, txt, onClick, children }: { label: string; on?: boolean; gold?: boolean; txt?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={`pb${on ? ' on' : ''}${gold ? ' mk' : ''}${txt ? ' txt' : ''}`} aria-label={txt ? undefined : label} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}
