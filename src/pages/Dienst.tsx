import { useState } from 'react';
import { db, deleteDienst, setGehalten, useLive } from '../db';
import { shortDate, safeName } from '../printDoc';
import {
  ART_LABEL,
  dayLong,
  dienstName,
  feast,
  fmtMinSec,
  minutesFor,
  outline,
  sermonMarkdown,
  sermonWords,
  whenLabel,
  type Dienst as DienstT,
} from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { NotizAdd, NotizGroups } from '../ui/notizen';
import { ActionSheet, Head, saveFile, toast } from '../ui/parts';
import { DienstForm, predigerName, Steps } from '../ui/prediger';

export function sermonBasename(d: DienstT): string {
  return `${shortDate(`${d.date}T12:00:00`)}_${safeName(d.titel || d.text || ART_LABEL[d.art]) || 'Predigt'}`;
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

/** One service: when, where, which text; the state of the preparation; the notes; the way to the sermon. */
export function Dienst({ id }: { id: string }) {
  const d = useLive(() => db.dienste.get(id), [id]);
  const notes = useLive(() => db.notizen.where('dienstId').equals(id === 'ideen' ? '' : id).toArray(), [id]);
  const all = useLive(() => db.dienste.toArray(), []);
  const [edit, setEdit] = useState(false);
  const [menu, setMenu] = useState(false);
  const [exp, setExp] = useState(false);
  const [adding, setAdding] = useState(false);

  if (id === 'ideen') {
    return (
      <>
        <Head title="Für später" line="Notizen, die noch zu keinem Dienst gehören" backTo={() => back('/dienste')} />
        <NotizAdd dienstId="" />
        {notes && <NotizGroups notes={notes} teile={[]} />}
      </>
    );
  }
  if (d === undefined && all) {
    // gone (deleted elsewhere)
    if (!all.some((x) => x.id === id)) {
      setTimeout(() => go('/dienste', true));
      return null;
    }
  }
  if (!d || !notes) return null;

  const teile = outline(d.html).map((t) => t.titel);
  const words = sermonWords(d.html);
  const f = feast(d.date);
  const norm = (s: string) => s.toLocaleLowerCase('de').replace(/\s+/g, '').replace(/[–-]/g, '-');
  const frueher = d.text
    ? (all ?? []).filter((x) => x.id !== d.id && x.text && norm(x.text) === norm(d.text) && x.date < d.date).sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const line = [f, `${dayLong(d.date)}${d.time ? `, ${d.time} Uhr` : ''}`, d.ort].filter(Boolean).join(' · ');

  return (
    <>
      <Head
        title={ART_LABEL[d.art]}
        backTo={() => back('/dienste')}
        actions={
          <button type="button" className="ibtn muted-i" aria-label="Mehr" onClick={() => setMenu(true)}>
            <Icon name="dots" size={26} />
          </button>
        }
      />
      <div className="dh">
        <p className="dh-line">
          <span className="dh-when">{whenLabel(d.date)}</span> · {line}
        </p>
        <h2 className="dh-title">{dienstName(d)}</h2>
        {d.text && d.titel && <p className="bible-ref dh-text">{d.text}</p>}
        <Steps d={d} notes={notes.length} />
        <dl className="kv">
          <dt>Dauer</dt>
          <dd>
            {d.minuten} Min. geplant
            {words > 0 && ` · etwa ${minutesFor(words)} geschrieben`}
          </dd>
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
        <div className="btnrow">
          <button type="button" className="btn primary" onClick={() => go(`/predigt/${d.id}`)}>
            {words ? 'Predigt öffnen' : 'Predigt schreiben'}
          </button>
          <button type="button" className="btn accent" disabled={!words} onClick={() => go(`/vortrag/${d.id}`)}>
            <Icon name="play" size={18} /> Vortrag
          </button>
        </div>
        <div className="btnrow">
          <button type="button" className="btn" onClick={() => setExp(true)} disabled={!words}>
            <Icon name="exp" size={20} /> Exportieren
          </button>
          <button type="button" className="btn" onClick={() => go(`/kanzel/${d.id}`)} disabled={!words}>
            <Icon name="print" size={20} /> Kanzelblatt
          </button>
        </div>
      </div>

      {d.gehalten && <GehaltenBox d={d} />}

      <div className="sec">
        <h2 className="lbl">Notizen{notes.length ? ` ${notes.length}` : ''}</h2>
        {!adding && (
          <button type="button" className="all" onClick={() => setAdding(true)}>
            + Notiz
          </button>
        )}
      </div>
      {(adding || !notes.length) && <NotizAdd dienstId={d.id} autoFocus={adding} onDone={() => setAdding(false)} />}
      <NotizGroups notes={notes} teile={teile} />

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
              : { label: 'Als gehalten eintragen', icon: 'tick', run: () => void setGehalten(d.id, { at: new Date().toISOString(), teile: [] }) },
            {
              label: 'Dienst löschen',
              icon: 'del',
              danger: 'Der Dienst und seine Predigt werden gelöscht. Die Notizen bleiben unter „Für später“.',
              run: () => void deleteDienst(d.id).then(() => go('/dienste', true)),
            },
          ]}
        />
      )}
      {exp && (
        <ActionSheet
          title="Exportieren"
          onClose={() => setExp(false)}
          actions={[
            { label: 'Kanzelblatt (A5, fürs Ringbuch)', icon: 'print', run: () => go(`/kanzel/${d.id}`) },
            { label: 'Druckfassung (A4 quer, zwei Spalten)', icon: 'print', run: () => go(`/druck/${d.id}`) },
            { label: 'Markdown für „Predigt drucken“', icon: 'exp', run: () => void exportMarkdown(d) },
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

/** After the service: how long each part took, against what was written. */
function GehaltenBox({ d }: { d: DienstT }) {
  const g = d.gehalten!;
  const total = g.teile.reduce((s, t) => s + t.sek, 0);
  const plan = new Map(outline(d.html).map((t) => [t.titel, minutesFor(t.words) * 60]));
  const max = Math.max(1, ...g.teile.map((t) => Math.max(t.sek, plan.get(t.titel) ?? 0)));
  return (
    <section className="held-box">
      <p className="badge-done">
        <Icon name="tick" size={16} /> Gehalten {dayLong(g.at.slice(0, 10))}
        {d.ort ? ` · ${d.ort}` : ''}
      </p>
      {total > 0 && (
        <>
          <p className="held-sum">
            <b>{Math.round(total / 60)} Min.</b> · geplant {d.minuten}
          </p>
          {g.teile.map((t) => {
            const p = plan.get(t.titel) ?? 0;
            return (
              <div key={t.titel} className="segbar">
                <span className="t">{t.titel}</span>
                <span className="bb">
                  <i style={{ width: `${(t.sek / max) * 100}%` }} />
                  {p > 0 && <b style={{ left: `${(p / max) * 100}%` }} />}
                </span>
                <span className="m">{fmtMinSec(t.sek)}</span>
              </div>
            );
          })}
          <p className="hint left">Der Strich zeigt, was das Geschriebene etwa braucht.</p>
        </>
      )}
    </section>
  );
}
