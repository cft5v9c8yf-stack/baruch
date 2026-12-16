import { useCallback, useState } from 'react';
import { db, saveSermon, updateDienst, useLive } from '../db';
import { dayLong, dienstName, feast, fmtMinSec, minutesFor } from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { Passagen, type NotesSource } from '../ui/passagen';
import { fitTitle, RichEditor, type EditorStats } from '../ui/RichEditor';

/** „1.240 Wörter · geschätzt 10 Min.“ and, after a rehearsal, how long it took. */
export function Umfang({ stats, probe }: { stats: EditorStats; probe?: number }) {
  return (
    <>
      {stats.words.toLocaleString('de')} Wörter · geschätzt {minutesFor(stats.words)} Min.
      {probe !== undefined && <> · geprobt {fmtMinSec(probe)}</>}
    </>
  );
}

/**
 * Writing the sermon: the big editor, the notes sheet beside it in passages (dragged in, or
 * „Einfügen“), the outline at the right. Words and the time they take below; no plan to keep to.
 */
export function Predigt({ id }: { id: string }) {
  const d = useLive(() => db.dienste.get(id), [id]);
  const reihe = useLive(async () => {
    const x = await db.dienste.get(id);
    return x?.reiheId ? ((await db.reihen.get(x.reiheId)) ?? null) : null;
  }, [id]);
  const [titel, setTitel] = useState<string | null>(null);
  const store = useCallback((html: string) => saveSermon(id, html), [id]);
  if (!d || reihe === undefined) return null;

  const sources: NotesSource[] = [{ key: 'dienst', label: 'Dieser Dienst', html: d.notizen, open: () => go(`/notizen/${id}`) }];
  if (reihe) sources.push({ key: 'reihe', label: `Reihe`, html: reihe.notizen, open: () => go(`/notizen/reihe/${reihe.id}`) });
  const t = titel ?? d.titel;

  return (
    <RichEditor
      kind="predigt"
      html={d.html}
      save={store}
      onClose={() => back(`/dienst/${id}`)}
      top={`${feast(d.date) ?? dayLong(d.date)} · ${d.text || dienstName(d)}`}
      label="Predigt"
      placeholder="Der Einstieg …"
      head={
        <>
          <p className="ed-date">
            {dayLong(d.date)}
            {d.ort ? ` · ${d.ort}` : ''}
            {reihe ? ` · ${reihe.titel}` : ''}
          </p>
          <textarea
            ref={fitTitle}
            className="ed-title"
            rows={1}
            placeholder="Titel der Predigt"
            value={t}
            onChange={(e) => {
              setTitel(e.target.value);
              void updateDienst(id, { titel: e.target.value });
              e.target.style.height = 'auto';
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                (document.querySelector('.ed-body') as HTMLElement | null)?.focus();
              }
            }}
            aria-label="Titel der Predigt"
          />
          {d.text && <p className="sermon-text bible-ref">Predigt zu {d.text}</p>}
        </>
      }
      acts={(stats, save) => (
        <button type="button" className="ibtn" aria-label="Vortragen oder proben" disabled={!stats.words} onClick={() => void save().then(() => go(`/vortrag/${id}`))}>
          <Icon name="play" size={22} />
        </button>
      )}
      side={(api, stats) => <Passagen sources={sources} sermon={stats.html} onInsert={api.insert} />}
      right={(api, stats) => (
        <>
          <h2 className="lbl">Gliederung</h2>
          {stats.teile.length ? (
            <ol className="ol-nav">
              {stats.teile.map((x, k) => (
                <li key={`${x.titel}${k}`}>
                  <button type="button" onClick={() => api.scrollToTeil(k)}>
                    <span>{x.titel}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="hint left">Mit „Abschnitt“ (unter Aa) gliederst du die Predigt.</p>
          )}
          <h2 className="lbl">Umfang</h2>
          <p className="small umfang">
            <Umfang stats={stats} probe={d.probe?.sek} />
          </p>
          {d.lieder.trim() && (
            <>
              <h2 className="lbl">Lieder</h2>
              <p className="pre small">{d.lieder.trim()}</p>
            </>
          )}
        </>
      )}
      status={(stats) => <Umfang stats={stats} probe={d.probe?.sek} />}
    />
  );
}
