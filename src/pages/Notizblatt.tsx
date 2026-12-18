import { useCallback } from 'react';
import { db, saveNotizbuch, saveNotizen, saveNotizenInk, useLive } from '../db';
import { formatLong } from '../model';
import { dayLong, dienstName, feast, sermonWords } from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { Passagen, useNoteSources } from '../ui/passagen';
import { KernFeld } from '../ui/prediger';
import { RichEditor } from '../ui/RichEditor';

export type Blatt = 'dienst' | 'reihe' | 'buch';

/**
 * The notes sheet: one big page for everything that comes to mind about the text, written
 * freely, on the iPad with room to spare. Its passages are later dragged into the sermon.
 * Beside it (a sheet on the iPhone): the notebook, the series, your books with a search.
 * The same page holds the notes of a series (reihe) and the free notebook (buch), for the
 * thought at night that belongs to no service yet.
 */
export function Notizblatt({ id, art = 'dienst' }: { id: string; art?: Blatt }) {
  const d = useLive(async () => (art === 'dienst' ? ((await db.dienste.get(id)) ?? null) : null), [id, art]);
  const r = useLive(async () => {
    if (art === 'reihe') return (await db.reihen.get(id)) ?? null;
    if (art === 'buch') return null;
    const x = await db.dienste.get(id);
    return x?.reiheId ? ((await db.reihen.get(x.reiheId)) ?? null) : null;
  }, [id, art]);
  const buch = useLive(async () => (art === 'buch' ? ((await db.notizbuch.get('frei')) ?? { id: 'frei' as const, notizen: '', updatedAt: '' }) : null), [art]);
  const store = useCallback((html: string) => (art === 'buch' ? saveNotizbuch(html) : saveNotizen(id, html, art === 'reihe')), [id, art]);
  const sources = useNoteSources({ dienst: d ?? undefined, reihe: art === 'reihe' ? null : r, ohne: art }, go);
  if (d === undefined || r === undefined || buch === undefined || !sources) return null;

  const side = (api: { insert: (h: string) => void }, stats: { html: string }) => <Passagen title="Daneben" sources={sources} sermon={stats.html} onInsert={api.insert} />;
  const words = (s: { words: number }) => <>{s.words.toLocaleString('de')} Wörter</>;

  if (art === 'buch' && buch) {
    return (
      <RichEditor
        kind="notizen"
        html={buch.notizen}
        save={store}
        onClose={() => back('/dienste')}
        top="Notizbuch"
        label="Notizbuch"
        placeholder="Was dir einfällt, auch nachts: ein Gedanke, ein Bild, ein Text, der dich nicht loslässt …"
        head={
          <>
            <p className="ed-date">Für Gedanken, die noch zu keinem Dienst gehören</p>
            <h1 className="ed-title notes-title">Notizbuch</h1>
          </>
        }
        append={{ label: 'Neuer Gedanke', html: () => `<h3>${formatLong(new Date())}</h3><p><br></p>` }}
        ink={{ ink: buch.ink, save: (x) => saveNotizenInk('buch', 'frei', x) }}
        side={side}
        sideLabel="Daneben"
        status={words}
      />
    );
  }

  if (art === 'reihe') {
    if (!r) return null;
    return (
      <RichEditor
        kind="notizen"
        html={r.notizen}
        save={store}
        onClose={() => back(`/reihe/${id}`)}
        top={`Reihe · ${r.titel || r.text}`}
        label="Notizen zur Reihe"
        ink={{ ink: r.notizenInk, save: (x) => saveNotizenInk('reihe', id, x) }}
        placeholder="Was die ganze Reihe trägt: Aufbau des Buches, Linien, Hintergrund …"
        head={
          <>
            <p className="ed-date">Notizen zur Predigtreihe</p>
            <h1 className="ed-title notes-title">{r.titel || 'Predigtreihe'}</h1>
            {r.text && <p className="sermon-text bible-ref">{r.text}</p>}
          </>
        }
        side={side}
        sideLabel="Daneben"
        status={words}
      />
    );
  }

  if (!d) return null;
  return (
    <RichEditor
      kind="notizen"
      html={d.notizen}
      save={store}
      onClose={() => back(`/dienst/${id}`)}
      top={`${feast(d.date) ?? dayLong(d.date)} · ${d.text || dienstName(d)}`}
      label="Notizen"
      ink={{ ink: d.notizenInk, save: (x) => saveNotizenInk('dienst', id, x) }}
      placeholder="Was dir zum Text einfällt: Beobachtungen, Fragen, Wortbedeutungen, Erlebtes, Zitate …"
      head={
        <>
          <p className="ed-date">
            {dayLong(d.date)}
            {d.ort ? ` · ${d.ort}` : ''}
            {r ? ` · ${r.titel}` : ''}
          </p>
          <h1 className="ed-title notes-title">Notizen</h1>
          {d.text && <p className="sermon-text bible-ref">{d.text}</p>}
          <KernFeld d={d} />
        </>
      }
      acts={(_s, save) => (
        <button
          type="button"
          className="ibtn gold-i"
          aria-label={sermonWords(d.html) ? 'Zur Predigt' : 'Predigt schreiben'}
          title={sermonWords(d.html) ? 'Zur Predigt' : 'Predigt schreiben'}
          onClick={() => void save().then(() => go(`/predigt/${id}`))}
        >
          <Icon name="compose" />
        </button>
      )}
      side={side}
      sideLabel="Daneben"
      status={(s) => <>{s.words.toLocaleString('de')} Wörter Notizen</>}
    />
  );
}
