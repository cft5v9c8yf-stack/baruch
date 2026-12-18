/** Building blocks of the Prediger: a service as a row, the form of a service, the plan from paper. */
import { useMemo, useState } from 'react';
import { addDienst, db, emptyDienst, updateDienst, useLive, type DienstInput } from '../db';
import {
  ART_LABEL,
  dayShort,
  feast,
  fromIso,
  fmtMinSec,
  minutesFor,
  parsePlan,
  sermonPlain,
  nextSunday,
  sermonWords,
  type Dienst,
  type DienstArt,
} from '../prediger';
import { go } from '../router';
import { Icon } from './Icons';
import { Segmented, Sheet, toast } from './parts';

export const ARTEN: { value: DienstArt; label: string }[] = [
  { value: 'predigt', label: 'Predigt' },
  { value: 'andacht', label: 'Andacht' },
  { value: 'bibelstunde', label: 'Bibelstunde' },
];

const NAME_KEY = 'hl:predigerName';

export function predigerName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}
export function setPredigerName(v: string): void {
  try {
    localStorage.setItem(NAME_KEY, v.trim());
  } catch {
    // ignore
  }
}

/** Whether the notes sheet holds anything. */
export function hasNotes(html: string): boolean {
  return sermonPlain(html).length > 0;
}

/** How far the preparation is: Notizen · Predigt · Geprobt · Gehalten. */
export function stand(d: Dienst): { label: string; done: boolean; now?: boolean }[] {
  const words = sermonWords(d.html);
  const written = words >= 400 || !!d.probe || !!d.gehalten;
  return [
    { label: 'Notizen', done: hasNotes(d.notizen) || words > 0 },
    { label: 'Predigt', done: written, now: words > 0 && !written },
    { label: 'Geprobt', done: !!d.probe },
    { label: 'Gehalten', done: !!d.gehalten },
  ];
}

export function Steps({ d }: { d: Dienst }) {
  return (
    <div className="steps" aria-label="Stand der Vorbereitung">
      {stand(d).map((s) => (
        <span key={s.label} className={s.done ? 'd' : s.now ? 'n' : ''}>
          {s.label}
        </span>
      ))}
    </div>
  );
}

/** „1.240 Wörter · etwa 10 Min.“, and the rehearsed time when there is one. */
export function umfang(d: Dienst): string {
  const words = sermonWords(d.html);
  if (!words) return '';
  const parts = [`${words.toLocaleString('de')} Wörter`, `geschätzt ${minutesFor(words)} Min.`];
  if (d.probe) parts.push(`geprobt ${fmtMinSec(d.probe.sek)}`);
  return parts.join(' · ');
}

/** A service as a row: the day, what and where, the text in gold. */
export function DienstRow({ d, nr }: { d: Dienst; nr?: number }) {
  const f = feast(d.date);
  const words = sermonWords(d.html);
  const what = d.titel || (nr ? d.text || `${nr}. Predigt` : '') || `${ART_LABEL[d.art]}${d.ort ? ` · ${d.ort}` : ''}`;
  const line = [
    nr && d.date ? dayShort(d.date) : '',
    d.time && d.date ? d.time : '',
    d.titel ? `${ART_LABEL[d.art]}${d.ort ? `, ${d.ort}` : ''}` : '',
    words ? `${words.toLocaleString('de')} Wörter` : '',
  ].filter(Boolean);
  return (
    <button type="button" className={`dr${d.gehalten ? ' held' : ''}`} onClick={() => go(`/dienst/${d.id}`)}>
      {nr ? (
        <span className="dr-day dr-nr">
          <small>Teil</small>
          <b>{nr}</b>
        </span>
      ) : (
        <span className="dr-day">
          <small>{d.date ? dayShort(d.date).split(' ')[0] : ''}</small>
          <b>{d.date ? fromIso(d.date).getDate() : '–'}</b>
        </span>
      )}
      <span className="dr-tx">
        {f && <span className="dr-fest">{f}</span>}
        <b>{what}</b>
        <em>
          {d.text && what !== d.text && <span className="bible-ref">{d.text}</span>}
          {d.text && what !== d.text && line.length ? ' · ' : ''}
          {line.join(' · ')}
        </em>
      </span>
      <span className={`dr-art ${d.art}`} aria-hidden="true" />
      <Icon name="chev" size={20} className="chev" />
    </button>
  );
}

/** New service or edit one: what, when, where, which text, the series, songs and arrangements. */
export function DienstForm({
  dienst,
  date,
  reiheId,
  onClose,
  stay = false,
}: {
  dienst?: Dienst;
  date?: string;
  /** A new sermon of this series. */
  reiheId?: string;
  onClose: () => void;
  /** Stay on the page (a series adding its parts) instead of opening the new service. */
  stay?: boolean;
}) {
  const [v, setV] = useState<DienstInput>(() =>
    dienst
      ? { art: dienst.art, date: dienst.date, time: dienst.time, ort: dienst.ort, text: dienst.text, titel: dienst.titel, lieder: dienst.lieder, absprache: dienst.absprache, reiheId: dienst.reiheId }
      : // a new service starts on the coming Sunday (an empty date field shows nothing on the iPad);
        // a sermon of a series may wait for its day
        { ...emptyDienst('predigt', date ?? (reiheId ? '' : nextSunday())), reiheId },
  );
  const orte = useLive(async () => [...new Set((await db.dienste.toArray()).map((d) => d.ort).filter(Boolean))], []);
  const reihen = useLive(() => db.reihen.toArray(), []);
  const set = <K extends keyof DienstInput>(k: K, x: DienstInput[K]) => setV((o) => ({ ...o, [k]: x }));
  // A sermon of a series may wait for its day; any other service needs one.
  const ready = !!v.date || !!v.reiheId;
  const save = async () => {
    if (!ready) return;
    if (dienst) await updateDienst(dienst.id, v);
    else {
      const d = await addDienst(v);
      if (!stay) go(`/dienst/${d.id}`);
    }
    onClose();
  };
  return (
    <Sheet title={dienst ? 'Dienst bearbeiten' : 'Neuer Dienst'} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Segmented
          label="Art"
          options={ARTEN}
          value={v.art}
          onChange={(a) => setV((o) => ({ ...o, art: a }))}
          className="s3"
        />
        <div className="two">
          <span>
            <label className="fl" htmlFor="df-date">
              Tag
            </label>
            <input id="df-date" className="in" type="date" value={v.date} onChange={(e) => set('date', e.target.value)} required={!v.reiheId} />
          </span>
          <span>
            <label className="fl" htmlFor="df-time">
              Uhrzeit
            </label>
            <input id="df-time" className="in" type="time" value={v.time} onChange={(e) => set('time', e.target.value)} />
          </span>
        </div>
        {v.date && feast(v.date) && <p className="df-fest">{feast(v.date)}</p>}
        <label className="fl" htmlFor="df-ort">
          Gemeinde
        </label>
        <input id="df-ort" className="in" value={v.ort} onChange={(e) => set('ort', e.target.value)} list="df-orte" autoComplete="off" />
        <datalist id="df-orte">
          {(orte ?? []).map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
        <label className="fl" htmlFor="df-text">
          Bibeltext
        </label>
        <input id="df-text" className="in" value={v.text} onChange={(e) => set('text', e.target.value)} placeholder="z. B. Lukas 1,46–55" autoComplete="off" />
        <label className="fl" htmlFor="df-titel">
          Titel <small>wenn schon da</small>
        </label>
        <input id="df-titel" className="in" value={v.titel} onChange={(e) => set('titel', e.target.value)} autoComplete="off" />
        {(reihen?.length ?? 0) > 0 && (
          <>
            <label className="fl" htmlFor="df-reihe">
              Predigtreihe
            </label>
            <select id="df-reihe" className="in" value={v.reiheId ?? ''} onChange={(e) => set('reiheId', e.target.value || undefined)}>
              <option value="">Keine</option>
              {reihen!.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.titel || r.text}
                </option>
              ))}
            </select>
          </>
        )}
        <label className="fl" htmlFor="df-lieder">
          Lieder <small>eins je Zeile</small>
        </label>
        <textarea id="df-lieder" className="in ta" rows={2} value={v.lieder} onChange={(e) => set('lieder', e.target.value)} />
        <label className="fl" htmlFor="df-abs">
          Absprachen <small>Lesung, Kinder, Technik …</small>
        </label>
        <textarea id="df-abs" className="in ta" rows={2} value={v.absprache} onChange={(e) => set('absprache', e.target.value)} />
        {v.reiheId && !v.date && <p className="hint left">Ohne Tag steht die Predigt nur in ihrer Reihe, bis du den Tag einträgst.</p>}
        <button type="submit" className="btn primary wide" disabled={!ready}>
          {dienst ? 'Änderungen sichern' : v.reiheId && !dienst ? 'Predigt eintragen' : 'Dienst eintragen'}
        </button>
      </form>
    </Sheet>
  );
}

/**
 * The plan from paper: the text copied from a photo (Live Text) is pasted here. Lines that
 * name the preacher are chosen; days already in the calendar are not.
 */
export function PlanSheet({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [name, setName] = useState(predigerName);
  const [read, setRead] = useState(false);
  const [off, setOff] = useState<Set<number>>(new Set());
  const [all, setAll] = useState(false);
  const existing = useLive(() => db.dienste.toArray(), []);
  const rows = useMemo(() => (read ? parsePlan(text, name) : []), [read, text, name]);
  const taken = (r: (typeof rows)[number]) => !!existing?.some((d) => d.date === r.date && (!r.time || !d.time || d.time === r.time));
  const chosen = (k: number) => {
    const r = rows[k];
    const base = r.mine && !taken(r) && !r.unsicher;
    return off.has(k) ? !base : base;
  };
  const toggle = (k: number) =>
    setOff((o) => {
      const n = new Set(o);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const shown = rows.map((r, k) => ({ r, k })).filter(({ r }) => all || r.mine);
  const count = rows.filter((_, k) => chosen(k)).length;

  const take = async () => {
    setPredigerName(name);
    let n = 0;
    for (let k = 0; k < rows.length; k++) {
      if (!chosen(k)) continue;
      const r = rows[k];
      await addDienst({ ...emptyDienst(r.art, r.date), time: r.time || emptyDienst(r.art).time, ort: r.ort, text: r.text });
      n++;
    }
    toast(n === 1 ? '1 Dienst übernommen' : `${n} Dienste übernommen`);
    onClose();
  };

  return (
    <Sheet title="Plan übernehmen" onClose={onClose}>
      {!read ? (
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            setPredigerName(name);
            setRead(true);
          }}
        >
          <ol className="howto">
            <li>Den Plan mit der Kamera fotografieren.</li>
            <li>In Fotos das Bild öffnen, auf den Text tippen und halten, „Alle auswählen“, „Kopieren“.</li>
            <li>Hier einfügen.</li>
          </ol>
          <label className="fl" htmlFor="pl-text">
            Text des Plans
          </label>
          <textarea
            id="pl-text"
            className="in ta plan"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'10.01. 10:00 Hohenstein – Andreas\n17.01. 10:00 Bergen – Thomas'}
          />
          <label className="fl" htmlFor="pl-name">
            Dein Name im Plan <small>damit nur deine Dienste gewählt sind</small>
          </label>
          <input id="pl-name" className="in" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
          <button type="submit" className="btn primary wide" disabled={!text.trim()}>
            Plan lesen
          </button>
        </form>
      ) : (
        <div className="form">
          <p className="plan-sum">
            {rows.length === 1 ? '1 Termin' : `${rows.length} Termine`}
            {name.trim() ? (
              <>
                , davon <b>{rows.filter((r) => r.mine).length} mit „{name.trim()}“</b>
              </>
            ) : null}
            .{' '}
            {rows.length > 0 && name.trim() && (
              <button type="button" className="linkbtn" onClick={() => setAll((x) => !x)}>
                {all ? 'Nur deine' : 'Alle anzeigen'}
              </button>
            )}
          </p>
          {!rows.length && <p className="empty">Im Text stand kein Tag wie „10.01.“ oder „10. Januar“.</p>}
          <div className="plan-rows">
            {shown.map(({ r, k }) => (
              <button key={k} type="button" className={`plan-row${chosen(k) ? ' on' : ''}`} aria-pressed={chosen(k)} onClick={() => toggle(k)}>
                <span className="tick" aria-hidden="true">
                  {chosen(k) && <Icon name="tick" size={16} />}
                </span>
                <span className="dr-day">
                  <small>{dayShort(r.date).split(' ')[0]}</small>
                  <b>{fromIso(r.date).getDate()}</b>
                  <small>{dayShort(r.date).split(' ').slice(2).join(' ')}</small>
                </span>
                <span className="dr-tx">
                  <b>
                    {ART_LABEL[r.art]}
                    {r.ort ? ` · ${r.ort}` : ''}
                  </b>
                  <em>
                    {r.time || '–'}
                    {r.text && (
                      <>
                        {' · '}
                        <span className="bible-ref">{r.text}</span>
                      </>
                    )}
                    {taken(r) && <span className="note-sky"> · steht schon im Kalender</span>}
                    {r.unsicher && <span className="note-sky"> · {r.unsicher}</span>}
                  </em>
                </span>
              </button>
            ))}
          </div>
          <p className="hint">Was falsch gelesen ist, änderst du danach am Dienst.</p>
          <div className="confirm-row">
            <button type="button" className="btn" onClick={() => setRead(false)}>
              Zurück
            </button>
            <button type="button" className="btn primary" disabled={!count} onClick={() => void take()}>
              {count === 1 ? '1 Dienst übernehmen' : `${count} Dienste übernehmen`}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** „Kernaussage in einem Satz“: the sentence the sermon is to leave; saved as it is typed. */
export function KernFeld({ d }: { d: Dienst }) {
  const [v, setV] = useState(d.kern ?? '');
  const fit = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };
  return (
    <label className="kern-feld">
      <span>Kernaussage</span>
      <textarea
        ref={fit}
        rows={1}
        value={v}
        placeholder="Was soll bleiben? In einem Satz."
        onChange={(e) => {
          setV(e.target.value);
          fit(e.target);
          void updateDienst(d.id, { kern: e.target.value });
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            (document.querySelector('.ed-body') as HTMLElement | null)?.focus();
          }
        }}
      />
    </label>
  );
}
