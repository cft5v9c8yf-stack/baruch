import { useState } from 'react';
import { db, deleteDienst, predigtUebernehmen, setGehalten, useLive } from '../db';
import { shortDate, safeName } from '../printDoc';
import {
  ART_LABEL,
  dayLong,
  dayShort,
  dienstName,
  feast,
  fmtMinSec,
  passages,
  reihenfolge,
  sermonMarkdown,
  sermonWords,
  isoDay,
  whenLabel,
  type Dienst as DienstT,
} from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { ActionSheet, Head, openCalendar, saveFile, Sheet, toast } from '../ui/parts';
import { dienstIcs } from '../ics';
import { DienstForm, predigerName, Steps, umfang } from '../ui/prediger';

export function sermonBasename(d: DienstT): string {
  return `${d.date ? shortDate(`${d.date}T12:00:00`) : 'Reihe'}_${safeName(d.titel || d.text || ART_LABEL[d.art]) || 'Predigt'}`;
}

/** Markdown in the conventions of „Predigt drucken“, as a file for Claude (or anyone). */
export async function exportMarkdown(d: DienstT): Promise<void> {
  const name = predigerName();
  const head = [
    `<!-- Predigt drucken: titel="${d.titel || d.text || 'Predigt'}" untertitel="${[d.text ? `Predigt zu ${d.text}` : 'Predigt', name].filter(Boolean).join(' · ')}" fuss="${[d.titel, d.text].filter(Boolean).join(' · ')}" -->`,
    '',
  ].join('\n');
  await saveFile(`${sermonBasename(d)}.md`, head + sermonMarkdown(d));
}

/** One service: when, where, which text; the way from the notes to the sermon, to paper or to the pulpit. */
export function Dienst({ id }: { id: string }) {
  const d = useLive(() => db.dienste.get(id), [id]);
  const all = useLive(() => db.dienste.toArray(), []);
  const reihe = useLive(async () => {
    const x = await db.dienste.get(id);
    return x?.reiheId ? ((await db.reihen.get(x.reiheId)) ?? null) : null;
  }, [id]);
  const [edit, setEdit] = useState(false);
  const [menu, setMenu] = useState(false);
  const [exp, setExp] = useState(false);
  const [held, setHeld] = useState(false);
  const [take, setTake] = useState(false);

  if (d === undefined && all) {
    // gone (deleted elsewhere)
    if (!all.some((x) => x.id === id)) {
      setTimeout(() => go('/dienste', true));
      return null;
    }
  }
  if (!d || reihe === undefined) return null;

  const words = sermonWords(d.html);
  const f = feast(d.date);
  const norm = (s: string) => s.toLocaleLowerCase('de').replace(/\s+/g, '').replace(/[–-]/g, '-');
  const frueher = d.text
    ? (all ?? []).filter((x) => x.id !== d.id && x.date && x.text && norm(x.text) === norm(d.text) && x.date < d.date).sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const line = [f, d.date ? `${dayLong(d.date)}${d.time ? `, ${d.time} Uhr` : ''}` : 'Noch ohne Tag', d.ort].filter(Boolean).join(' · ');
  const reiheTeile = reihe ? (all ?? []).filter((x) => x.reiheId === reihe.id) : [];
  const nr = reihe ? reihenfolge(reiheTeile).findIndex((x) => x.id === d.id) + 1 : 0;
  const notes = passages(d.notizen).slice(0, 3);
  const size = umfang(d);

  return (
    <>
      <Head
        title={ART_LABEL[d.art]}
        backTo={() => back(reihe && !d.date ? `/reihe/${reihe.id}` : '/dienste')}
        actions={
          <button type="button" className="ibtn muted-i" aria-label="Mehr" onClick={() => setMenu(true)}>
            <Icon name="dots" size={26} />
          </button>
        }
      />
      <div className="dh">
        <p className="dh-line">
          {d.date && (
            <>
              <span className="dh-when">{whenLabel(d.date)}</span> ·{' '}
            </>
          )}
          {line}
        </p>
        <h2 className="dh-title">{dienstName(d)}</h2>
        {d.text && d.titel && <p className="bible-ref dh-text">{d.text}</p>}
        {d.kern?.trim() && <p className="dh-kern">{d.kern.trim()}</p>}
        {reihe && (
          <button type="button" className="dh-reihe" onClick={() => go(`/reihe/${reihe.id}`)}>
            <Icon name="list" size={16} /> Teil {nr} der Reihe „{reihe.titel || reihe.text}“
          </button>
        )}
        <Steps d={d} />
      </div>

      <button type="button" className="card nb" onClick={() => go(`/notizen/${d.id}`)}>
        <span className="nb-head">
          <Icon name="notes" size={22} />
          <b>Notizen</b>
          <Icon name="chev" size={20} className="chev" />
        </span>
        {notes.length ? (
          <span className="nb-text">
            {notes.map((p, i) => (
              <span key={i} className={p.heading ? 'nb-h' : ''}>
                {p.text}
              </span>
            ))}
          </span>
        ) : (
          <span className="nb-empty">Alles, was dir zum Text einfällt, auf einem großen Blatt.</span>
        )}
      </button>

      <div className="btnrow">
        <button type="button" className="btn primary" onClick={() => go(`/predigt/${d.id}`)}>
          <Icon name="compose" size={20} /> {words ? 'Predigt öffnen' : 'Predigt schreiben'}
        </button>
      </div>
      {size && <p className="dh-size">{size}</p>}
      {(d.proben?.length ?? 0) > 1 && (
        <p className="dh-proben">
          Proben:{' '}
          {[...d.proben!].reverse().map((p, k) => (
            <span key={p.at}>
              {k ? ' · ' : ''}
              {fmtMinSec(p.sek)} <small>{dayShort(p.at.slice(0, 10))}</small>
            </span>
          ))}
        </p>
      )}
      <div className="btnrow three">
        <button type="button" className="btn" onClick={() => go(`/kanzel/${d.id}`)} disabled={!words}>
          <Icon name="print" size={20} /> Drucken
        </button>
        <button type="button" className="btn accent" disabled={!words} onClick={() => go(`/vortrag/${d.id}`)}>
          <Icon name="play" size={18} /> Vortragen
        </button>
        <button type="button" className="btn" onClick={() => setExp(true)} disabled={!words}>
          <Icon name="exp" size={20} /> Teilen
        </button>
      </div>

      {(d.lieder.trim() || d.absprache.trim()) && (
        <dl className="kv">
          {d.lieder.trim() && (
            <>
              <dt>Lieder</dt>
              <dd className="pre">{d.lieder.trim()}</dd>
            </>
          )}
          {d.absprache.trim() && (
            <>
              <dt>Absprachen</dt>
              <dd className="pre">{d.absprache.trim()}</dd>
            </>
          )}
        </dl>
      )}

      {d.gehalten && (
        <p className="held-box badge-done">
          <Icon name="tick" size={16} /> Gehalten {dayLong(d.gehalten.at.slice(0, 10))}
          {d.ort ? ` · ${d.ort}` : ''}
          {d.gehalten.sek ? ` · ${fmtMinSec(d.gehalten.sek)}` : ''}
        </p>
      )}

      {frueher.length > 0 && (
        <>
          <h2 className="lbl">Dieser Text früher</h2>
          <div className="list">
            {frueher.map((x) => (
              <button key={x.id} type="button" className="br" onClick={() => go(`/dienst/${x.id}`)}>
                <span className="br-tx">
                  <b>{dienstName(x)}</b>
                  <small>
                    {dayLong(x.date)}
                    {x.ort ? ` · ${x.ort}` : ''}
                  </small>
                </span>
                <Icon name="chev" size={20} className="chev" />
              </button>
            ))}
          </div>
        </>
      )}

      {edit && <DienstForm dienst={d} onClose={() => setEdit(false)} />}
      {menu && (
        <ActionSheet
          title={dienstName(d)}
          onClose={() => setMenu(false)}
          actions={[
            { label: 'Bearbeiten', icon: 'edit', run: () => setEdit(true) },
            d.gehalten
              ? { label: 'Doch nicht gehalten', icon: 'undo', run: () => void setGehalten(d.id, undefined) }
              : { label: 'Als gehalten eintragen', icon: 'tick', run: () => setHeld(true) },
            { label: 'Predigt von früher übernehmen', icon: 'page', run: () => setTake(true) },
            {
              label: 'Dienst löschen',
              icon: 'del',
              danger: 'Der Dienst mit seinen Notizen und seiner Predigt wird gelöscht.',
              run: () => void deleteDienst(d.id).then(() => go(reihe ? `/reihe/${reihe.id}` : '/dienste', true)),
            },
          ]}
        />
      )}
      {held && <GehaltenSheet d={d} onClose={() => setHeld(false)} />}
      {take && <UebernehmenSheet d={d} all={all ?? []} onClose={() => setTake(false)} />}
      {exp && (
        <ActionSheet
          title="Drucken und teilen"
          onClose={() => setExp(false)}
          actions={[
            { label: 'Kanzelblatt (A5, fürs Ringbuch)', icon: 'print', run: () => go(`/kanzel/${d.id}`) },
            { label: 'Druckfassung (A4 quer, zwei Spalten)', icon: 'print', run: () => go(`/druck/${d.id}`) },
            { label: 'Markdown für „Predigt drucken“', icon: 'exp', run: () => void exportMarkdown(d) },
            ...(d.date ? [{ label: 'In den Kalender', icon: 'cal', run: () => void openCalendar(`${sermonBasename(d)}.ics`, dienstIcs([d])) }] : []),
            {
              label: 'Text kopieren',
              icon: 'page',
              run: () =>
                void navigator.clipboard
                  .writeText(sermonMarkdown(d, { ueberblick: false }))
                  .then(() => toast('Kopiert'))
                  .catch(() => toast('Kopieren ging hier nicht')),
            },
          ]}
        />
      )}
    </>
  );
}

/** Preached from paper: the day, and how long it took if you know it. */
function GehaltenSheet({ d, onClose }: { d: DienstT; onClose: () => void }) {
  const today = isoDay(new Date());
  const [day, setDay] = useState(d.date && d.date <= today ? d.date : today);
  const [min, setMin] = useState('');
  const save = async () => {
    const [y, m, t] = day.split('-').map(Number);
    const [hh, mm] = (d.time || '10:00').split(':').map(Number);
    const sek = Math.round(parseFloat(min.replace(',', '.')) * 60);
    await setGehalten(d.id, sek > 0 ? { at: new Date(y, m - 1, t, hh, mm).toISOString(), sek } : { at: new Date(y, m - 1, t, hh, mm).toISOString() });
    toast('Als gehalten eingetragen');
    onClose();
  };
  return (
    <Sheet title="Als gehalten eintragen" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="two">
          <span>
            <label className="fl" htmlFor="gh-day">
              Gehalten am
            </label>
            <input id="gh-day" className="in" type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} required />
          </span>
          <span>
            <label className="fl" htmlFor="gh-min">
              Dauer in Minuten
            </label>
            <input id="gh-min" className="in" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} placeholder="z. B. 25" />
          </span>
        </div>
        <button type="submit" className="btn primary wide" disabled={!day}>
          Als gehalten eintragen
        </button>
      </form>
    </Sheet>
  );
}

/** An earlier sermon as the start of this one: the same text first, then all the others. */
function UebernehmenSheet({ d, all, onClose }: { d: DienstT; all: DienstT[]; onClose: () => void }) {
  const [pick, setPick] = useState<DienstT | null>(null);
  const norm = (s: string) => s.toLocaleLowerCase('de').replace(/\s+/g, '').replace(/[–-]/g, '-');
  const same = (x: DienstT) => !!d.text && norm(x.text) === norm(d.text);
  const list = all
    .filter((x) => x.id !== d.id && sermonWords(x.html) > 0)
    .sort((a, b) => Number(same(b)) - Number(same(a)) || (b.date || '0').localeCompare(a.date || '0'));
  const words = sermonWords(d.html);
  const take = async (von: DienstT) => {
    await predigtUebernehmen(d.id, von.id);
    toast('Übernommen');
    onClose();
  };
  return (
    <Sheet title="Predigt von früher übernehmen" onClose={onClose}>
      {pick ? (
        <div className="confirm">
          <p>
            Deine Predigt hier ({words.toLocaleString('de')} Wörter) wird durch „{dienstName(pick)}“ ersetzt. Titel, Kernaussage und Notizen bleiben, wo du schon etwas
            stehen hast.
          </p>
          <div className="confirm-row">
            <button type="button" className="btn" onClick={() => setPick(null)}>
              Abbrechen
            </button>
            <button type="button" className="btn danger" onClick={() => void take(pick)}>
              Ersetzen
            </button>
          </div>
        </div>
      ) : list.length ? (
        <>
          <p className="hint left">Die Predigt kommt als Anfang hierher; was du daran änderst, bleibt bei diesem Dienst.</p>
          <div className="list">
            {list.map((x) => (
              <button key={x.id} type="button" className="br" onClick={() => (words ? setPick(x) : void take(x))}>
                <span className="br-tx">
                  <b>{dienstName(x)}</b>
                  <small>
                    {[x.text, x.date ? dayLong(x.date) : 'ohne Tag', x.ort, `${sermonWords(x.html).toLocaleString('de')} Wörter`].filter(Boolean).join(' · ')}
                  </small>
                </span>
                {same(x) && <span className="tx-same">gleicher Text</span>}
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="hint left">Noch keine andere Predigt geschrieben.</p>
      )}
    </Sheet>
  );
}
