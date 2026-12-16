/** Notes to a sermon: written or spoken, each of a kind, placed in a part of the sermon. */
import { useEffect, useRef, useState } from 'react';
import { addNotiz, deleteNotiz, updateNotiz } from '../db';
import { formatRelative } from '../model';
import { NOTIZ_LABEL, type Notiz, type NotizArt } from '../prediger';
import { Icon } from './Icons';
import { ActionSheet, Sheet, toast } from './parts';

const ARTEN = Object.keys(NOTIZ_LABEL) as NotizArt[];

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
}

function recognition(): Recognition | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const R = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return R ? new R() : null;
}

/** Speaking into a field: what is said is written as text, German. */
export function useDictation(onText: (t: string) => void): { on: boolean; toggle: () => void } {
  const rec = useRef<Recognition | null>(null);
  const [on, setOn] = useState(false);
  const base = useRef('');
  useEffect(() => () => rec.current?.stop(), []);
  const toggle = () => {
    if (on) {
      rec.current?.stop();
      return;
    }
    const r = recognition();
    if (!r) {
      toast('Tippe ins Feld und sprich über das Mikrofon der Tastatur.');
      return;
    }
    r.lang = 'de-DE';
    r.continuous = true;
    r.interimResults = true;
    base.current = '';
    r.onresult = (e) => {
      let fin = '';
      let tmp = '';
      for (let i = 0; i < e.results.length; i++) {
        const x = e.results[i];
        if (x.isFinal) fin += x[0].transcript;
        else tmp += x[0].transcript;
      }
      onText((fin + tmp).trim());
    };
    r.onend = () => setOn(false);
    r.onerror = (e) => {
      setOn(false);
      if (e.error === 'not-allowed') toast('Das Mikrofon ist für Schreiber nicht erlaubt.');
    };
    rec.current = r;
    try {
      r.start();
      setOn(true);
    } catch {
      setOn(false);
    }
  };
  return { on, toggle };
}

/** Writing (or speaking) a new note. */
export function NotizAdd({ dienstId, teil = '', autoFocus = false, onDone }: { dienstId: string; teil?: string; autoFocus?: boolean; onDone?: () => void }) {
  const [text, setText] = useState('');
  const [art, setArt] = useState<NotizArt>('gedanke');
  const [spoken, setSpoken] = useState(false);
  const before = useRef('');
  const dict = useDictation((t) => {
    setText(`${before.current}${before.current && t ? ' ' : ''}${t}`);
    setSpoken(true);
  });
  const save = async () => {
    if (!text.trim()) return;
    await addNotiz({ dienstId, art, text, teil, gesprochen: spoken });
    setText('');
    setSpoken(false);
    onDone?.();
  };
  return (
    <form
      className="nadd"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="nadd-arts" role="group" aria-label="Art der Notiz">
        {ARTEN.map((a) => (
          <button key={a} type="button" className={`nk ${a}`} aria-pressed={art === a} onClick={() => setArt(a)}>
            {NOTIZ_LABEL[a]}
          </button>
        ))}
      </div>
      <textarea
        className="in ta"
        rows={3}
        value={text}
        autoFocus={autoFocus}
        onChange={(e) => setText(e.target.value)}
        placeholder={dict.on ? 'Ich höre zu …' : 'Was ist dir eingefallen?'}
        aria-label="Notiz"
      />
      <div className="nadd-row">
        <button
          type="button"
          className={`btn mic${dict.on ? ' on' : ''}`}
          aria-pressed={dict.on}
          onClick={() => {
            before.current = text.trim();
            dict.toggle();
          }}
        >
          <Icon name="mic" size={20} />
          {dict.on ? 'Fertig gesprochen' : 'Sprechen'}
        </button>
        <button type="submit" className="btn primary" disabled={!text.trim()}>
          Notiz sichern
        </button>
      </div>
    </form>
  );
}

/** A note as a card. With onInsert (in the sermon) it can go into the text. */
export function NotizCard({ n, teile, onInsert }: { n: Notiz; teile: string[]; onInsert?: (n: Notiz) => void }) {
  const [menu, setMenu] = useState(false);
  const [edit, setEdit] = useState(false);
  return (
    <article className={`nt${n.used ? ' used' : ''}`}>
      <button type="button" className="nt-main" onClick={() => setMenu(true)}>
        <span className="nt-k">
          <span className={`nk-l ${n.art}`}>{NOTIZ_LABEL[n.art]}</span>
          <i>
            {n.used ? '✓ in der Predigt · ' : ''}
            {n.gesprochen ? 'gesprochen · ' : ''}
            {formatRelative(n.createdAt)}
          </i>
        </span>
        <span className="nt-t">{n.text}</span>
      </button>
      {onInsert && !n.used && (
        <button type="button" className="nt-ins" onClick={() => onInsert(n)}>
          Einfügen
        </button>
      )}
      {menu && (
        <ActionSheet
          title={NOTIZ_LABEL[n.art]}
          onClose={() => setMenu(false)}
          actions={[
            ...(onInsert ? [{ label: 'In die Predigt einfügen', icon: 'plus', run: () => onInsert(n) }] : []),
            { label: 'Bearbeiten', icon: 'edit', run: () => setEdit(true) },
            ...teile
              .filter((t) => t !== n.teil)
              .map((t) => ({ label: `Zu „${t}“`, icon: 'chev', run: () => void updateNotiz(n.id, { teil: t }) })),
            ...(n.teil ? [{ label: 'Nicht eingeordnet', icon: 'chev', run: () => void updateNotiz(n.id, { teil: '' }) }] : []),
            { label: n.used ? 'Noch nicht in der Predigt' : 'Ist in der Predigt', icon: 'tick', run: () => void updateNotiz(n.id, { used: !n.used }) },
            { label: 'Löschen', icon: 'del', danger: 'Die Notiz wird gelöscht.', run: () => void deleteNotiz(n.id) },
          ]}
        />
      )}
      {edit && <NotizEdit n={n} onClose={() => setEdit(false)} />}
    </article>
  );
}

function NotizEdit({ n, onClose }: { n: Notiz; onClose: () => void }) {
  const [text, setText] = useState(n.text);
  const [art, setArt] = useState(n.art);
  return (
    <Sheet title="Notiz bearbeiten" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void updateNotiz(n.id, { text: text.trim(), art }).then(onClose);
        }}
      >
        <div className="nadd-arts" role="group" aria-label="Art der Notiz">
          {ARTEN.map((a) => (
            <button key={a} type="button" className={`nk ${a}`} aria-pressed={art === a} onClick={() => setArt(a)}>
              {NOTIZ_LABEL[a]}
            </button>
          ))}
        </div>
        <textarea className="in ta" rows={5} value={text} onChange={(e) => setText(e.target.value)} aria-label="Notiz" />
        <button type="submit" className="btn primary wide" disabled={!text.trim()}>
          Sichern
        </button>
      </form>
    </Sheet>
  );
}

/** The notes grouped: first those not yet placed, then by part of the sermon. */
export function NotizGroups({ notes, teile, onInsert }: { notes: Notiz[]; teile: string[]; onInsert?: (n: Notiz) => void }) {
  const sorted = [...notes].sort((a, b) => Number(a.used) - Number(b.used) || b.createdAt.localeCompare(a.createdAt));
  const known = new Set(teile);
  const loose = sorted.filter((n) => !n.teil || !known.has(n.teil));
  return (
    <>
      {loose.length > 0 && (
        <section>
          {teile.length > 0 && <h3 className="ngrp">Noch nicht eingeordnet</h3>}
          {loose.map((n) => (
            <NotizCard key={n.id} n={n} teile={teile} onInsert={onInsert} />
          ))}
        </section>
      )}
      {teile.map((t) => {
        const list = sorted.filter((n) => n.teil === t);
        return list.length ? (
          <section key={t}>
            <h3 className="ngrp">{t}</h3>
            {list.map((n) => (
              <NotizCard key={n.id} n={n} teile={teile} onInsert={onInsert} />
            ))}
          </section>
        ) : null;
      })}
    </>
  );
}
