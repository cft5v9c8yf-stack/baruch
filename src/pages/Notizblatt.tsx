import { useCallback } from 'react';
import { db, saveNotizen, useLive } from '../db';
import { dayLong, dienstName, feast, sermonWords } from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { RichEditor } from '../ui/RichEditor';

/**
 * The notes sheet: one big page for everything that comes to mind about the text, written
 * freely, on the iPad with room to spare. Its passages are later dragged into the sermon.
 * The same for a series (reihe): notes for all its sermons.
 */
export function Notizblatt({ id, reihe = false }: { id: string; reihe?: boolean }) {
  const d = useLive(async () => (reihe ? null : ((await db.dienste.get(id)) ?? null)), [id, reihe]);
  const r = useLive(async () => {
    if (reihe) return (await db.reihen.get(id)) ?? null;
    const x = await db.dienste.get(id);
    return x?.reiheId ? ((await db.reihen.get(x.reiheId)) ?? null) : null;
  }, [id, reihe]);
  const store = useCallback((html: string) => saveNotizen(id, html, reihe), [id, reihe]);
  if (d === undefined || r === undefined) return null;
  if (reihe ? !r : !d) return null;

  if (reihe && r) {
    return (
      <RichEditor
        kind="notizen"
        html={r.notizen}
        save={store}
        onClose={() => back(`/reihe/${id}`)}
        top={`Reihe · ${r.titel || r.text}`}
        label="Notizen zur Reihe"
        placeholder="Was die ganze Reihe trägt: Aufbau des Buches, Linien, Hintergrund …"
        head={
          <>
            <p className="ed-date">Notizen zur Predigtreihe</p>
            <h1 className="ed-title notes-title">{r.titel || 'Predigtreihe'}</h1>
            {r.text && <p className="sermon-text bible-ref">{r.text}</p>}
          </>
        }
        status={(s) => <>{s.words.toLocaleString('de')} Wörter</>}
      />
    );
  }

  const x = d!;
  return (
    <RichEditor
      kind="notizen"
      html={x.notizen}
      save={store}
      onClose={() => back(`/dienst/${id}`)}
      top={`${feast(x.date) ?? dayLong(x.date)} · ${x.text || dienstName(x)}`}
      label="Notizen"
      placeholder="Was dir zum Text einfällt: Beobachtungen, Fragen, Wortbedeutungen, Erlebtes, Zitate …"
      head={
        <>
          <p className="ed-date">
            {dayLong(x.date)}
            {x.ort ? ` · ${x.ort}` : ''}
            {r ? ` · ${r.titel}` : ''}
          </p>
          <h1 className="ed-title notes-title">Notizen</h1>
          {x.text && <p className="sermon-text bible-ref">{x.text}</p>}
        </>
      }
      acts={(_s, save) => (
        <>
          {r && (
            <button type="button" className="ibtn" aria-label="Notizen der Reihe" onClick={() => void save().then(() => go(`/notizen/reihe/${r.id}`))}>
              <Icon name="list" size={22} />
            </button>
          )}
          <button
            type="button"
            className="ed-go"
            aria-label={sermonWords(x.html) ? 'Zur Predigt' : 'Predigt schreiben'}
            onClick={() => void save().then(() => go(`/predigt/${id}`))}
          >
            <Icon name="compose" size={18} />
            <span>{sermonWords(x.html) ? 'Zur Predigt' : 'Predigt schreiben'}</span>
          </button>
        </>
      )}
      status={(s) => <>{s.words.toLocaleString('de')} Wörter Notizen</>}
    />
  );
}
