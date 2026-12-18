/**
 * Writing with the Apple Pencil beside typed notes: the sheets of handwriting, whether the pencil
 * is in hand, its tools, undo and redo, and saving a moment after the last stroke. As on the
 * writing page of an insight (Schreiben), here for the notes of a service, a series and the
 * notebook.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { inkIsEmpty, newInk, type Ink, type Paper } from '../ink';
import { InkEditor, InkTools, InkView, loadPrefs, savePrefs, type InkPrefs } from './Ink';
import { ActionSheet } from './parts';

export interface InkPadSource {
  /** The handwriting stored so far. */
  ink: Ink | undefined;
  save: (ink: Ink | undefined) => Promise<void>;
}

/* Keyboard or handwriting: what you wrote with last, the notes open with next time. */
const HAND = 'hl:notizen-hand';
function readHand(): boolean {
  try {
    return localStorage.getItem(HAND) === '1';
  } catch {
    return false;
  }
}
function keepHand(on: boolean) {
  try {
    localStorage.setItem(HAND, on ? '1' : '0');
  } catch {
    // kept for this visit only
  }
}

export function useInkPad(src: InkPadSource | undefined) {
  // Opening in handwriting: a sheet to write on is there (saved only once written on).
  const [first] = useState(() => (src && readHand() ? (src.ink ?? newInk('leer')) : src?.ink));
  const [ink, setInkState] = useState<Ink | undefined>(first);
  const inkRef = useRef<Ink | undefined>(first);
  const [penMode, setPenMode] = useState(() => !!src && readHand());
  const [prefs, setPrefsState] = useState<InkPrefs>(loadPrefs);
  const [, setHist] = useState(0);
  const undoStack = useRef<(Ink | undefined)[]>([]);
  const redoStack = useRef<(Ink | undefined)[]>([]);
  const timer = useRef(0);
  const dirty = useRef(false);
  const saveRef = useRef(src?.save);
  saveRef.current = src?.save;

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!dirty.current || !saveRef.current) return;
    dirty.current = false;
    await saveRef.current(inkRef.current);
  }, []);

  const later = () => {
    dirty.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 800);
  };

  // Saved when the page goes, too.
  useEffect(() => () => void flush(), [flush]);

  /** A change to the handwriting; commit: one step to undo (a stroke, a rubbing out, a page). */
  const setInk = (next: Ink | undefined, commit = true, before = inkRef.current) => {
    if (commit) {
      undoStack.current.push(before);
      if (undoStack.current.length > 200) undoStack.current.shift();
      redoStack.current = [];
    }
    inkRef.current = next;
    setInkState(next);
    setHist((h) => h + 1);
    later();
  };

  // While rubbing out, the sheets change as you go; the step to undo starts before the first change.
  const eraseStart = useRef<Ink | undefined | null>(null);
  const onInk = (next: Ink, commit: boolean) => {
    if (!commit) {
      if (eraseStart.current === null) eraseStart.current = inkRef.current;
      inkRef.current = next;
      setInkState(next);
      return;
    }
    const before = eraseStart.current ?? inkRef.current;
    eraseStart.current = null;
    setInk(next, true, before);
  };

  const step = (from: React.MutableRefObject<(Ink | undefined)[]>, to: React.MutableRefObject<(Ink | undefined)[]>) => {
    if (!from.current.length) return;
    to.current.push(inkRef.current);
    const x = from.current.pop();
    inkRef.current = x;
    setInkState(x);
    setHist((h) => h + 1);
    later();
  };

  const setPrefs = (p: InkPrefs) => {
    setPrefsState(p);
    savePrefs(p);
  };

  /** Takes up the pencil: a first sheet is there to write on. */
  const start = () => {
    (document.activeElement as HTMLElement | null)?.blur();
    setPenMode(true);
    keepHand(true);
    if (!inkRef.current) setInk(newInk('leer'));
  };

  const stop = () => {
    setPenMode(false);
    keepHand(false);
    // A sheet never written on is not kept.
    if (inkRef.current && inkIsEmpty(inkRef.current)) setInk(undefined, false);
    void flush();
  };

  const addSheet = () => {
    const cur = inkRef.current ?? newInk('leer');
    setInk({ ...cur, sheets: [...cur.sheets, { strokes: [] }] });
    setTimeout(() => {
      const pages = document.querySelectorAll('.ink-full .ink-page');
      pages[pages.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const deleteSheet = (i: number) => {
    const cur = inkRef.current;
    if (!cur) return;
    const sheets = cur.sheets.filter((_, k) => k !== i);
    setInk(sheets.length ? { ...cur, sheets } : undefined);
    if (!sheets.length) setPenMode(false);
  };

  const setPaper = (paper: Paper) => {
    setPrefs({ ...prefs, paper });
    const cur = inkRef.current;
    if (cur && cur.paper !== paper) setInk({ ...cur, paper });
  };

  return {
    on: !!src,
    ink,
    penMode,
    start,
    stop,
    flush,
    /** In the field itself, as in Henoch: the tools of the pencil, then the sheets. */
    editor: () =>
      penMode && ink ? (
        <InkField
          ink={ink}
          prefs={prefs}
          canUndo={undoStack.current.length > 0}
          canRedo={redoStack.current.length > 0}
          onPrefs={setPrefs}
          onPaper={setPaper}
          onUndo={() => step(undoStack, redoStack)}
          onRedo={() => step(redoStack, undoStack)}
          onText={stop}
          onInk={onInk}
          onPen={start}
          onAddSheet={addSheet}
          onDeleteSheet={deleteSheet}
        />
      ) : null,
    view: () => (ink && !penMode && !inkIsEmpty(ink) ? <InkView ink={ink} onPen={start} /> : null),
  };
}

function InkField(p: {
  ink: Ink;
  prefs: InkPrefs;
  canUndo: boolean;
  canRedo: boolean;
  onPrefs: (x: InkPrefs) => void;
  onPaper: (x: Paper) => void;
  onUndo: () => void;
  onRedo: () => void;
  onText: () => void;
  onInk: (ink: Ink, commit: boolean) => void;
  onPen: () => void;
  onAddSheet: () => void;
  onDeleteSheet: (i: number) => void;
}) {
  const [drop, setDrop] = useState<number | null>(null);
  return (
    <>
      <div className="ink-inline">
        <div className="ink-inline-tools">
          <InkTools
            prefs={p.prefs}
            paper={p.ink.paper}
            canUndo={p.canUndo}
            canRedo={p.canRedo}
            onPrefs={p.onPrefs}
            onPaper={p.onPaper}
            onUndo={p.onUndo}
            onRedo={p.onRedo}
            onText={p.onText}
          />
        </div>
        <div className="ink-inline-page">
          <InkEditor
            ink={p.ink}
            prefs={p.prefs}
            active
            onChange={p.onInk}
            onPen={p.onPen}
            onAddSheet={p.onAddSheet}
            onDeleteSheet={(i) => (inkIsEmpty({ ...p.ink, sheets: [p.ink.sheets[i]] }) ? p.onDeleteSheet(i) : setDrop(i))}
          />
        </div>
      </div>
      {drop !== null && (
        <ActionSheet
          title={`Blatt ${drop + 1}`}
          onClose={() => setDrop(null)}
          actions={[
            {
              label: 'Blatt entfernen',
              icon: 'del',
              danger: 'Was auf diesem Blatt steht, wird gelöscht. Mit „Rückgängig“ holst du es zurück.',
              run: () => p.onDeleteSheet(drop),
            },
          ]}
        />
      )}
    </>
  );
}
