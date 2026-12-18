import { useCallback, useState } from 'react';
import { db, saveSermon, updateDienst, useLive } from '../db';
import { dayLong, dienstName, feast, fmtMinSec, minutesFor } from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { Passagen, useNoteSources } from '../ui/passagen';
import { KernFeld } from '../ui/prediger';
import { fitTitle, RichEditor, useBeside, type EditorApi, type EditorStats } from '../ui/RichEditor';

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
  const sources = useNoteSources({ dienst: d, reihe }, go);
  const wide = useBeside();
  if (!d || reihe === undefined || !sources) return null;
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
          <KernFeld d={d} />
        </>
      }
      acts={(stats, save) => (
        <button type="button" className="ibtn gold-i" aria-label="Vortragen oder proben" disabled={!stats.words} onClick={() => void save().then(() => go(`/vortrag/${id}`))}>
          <Icon name="play" />
        </button>
      )}
      side={(api, stats) => (
        <Passagen
          // On the iPhone there is no column at the right: the outline comes into the same sheet.
          sources={wide ? sources : [...sources, { key: 'gliederung', label: 'Gliederung', render: () => <Gliederung api={api} stats={stats} /> }]}
          sermon={stats.html}
          onInsert={api.insert}
        />
      )}
      right={(api, stats) => (
        <>
          <h2 className="lbl">Gliederung</h2>
          <Gliederung api={api} stats={stats} />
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

/** The parts of the sermon: tap to go there, fold to the heading, move up or down. */
function Gliederung({ api, stats }: { api: EditorApi; stats: EditorStats }) {
  return stats.teile.length ? (
    <ol className="ol-nav teile">
      {stats.teile.map((x, k) => {
        const n = stats.teile.length;
        const first = k === 0 || !!stats.teile[k - 1]?.lead;
        return (
          <li key={`${x.titel}${k}`} className={stats.zu[k] ? 'zu' : undefined}>
            {x.lead ? (
              <span className="tl-fold" aria-hidden="true" />
            ) : (
              <button
                type="button"
                className="tl-fold"
                aria-label={stats.zu[k] ? `${x.titel} aufklappen` : `${x.titel} einklappen`}
                aria-expanded={!stats.zu[k]}
                onClick={() => api.toggleTeil(k)}
              >
                <Icon name="chev" size={16} />
              </button>
            )}
            <button type="button" className="tl-go" onClick={() => api.scrollToTeil(k)}>
              <span>{x.titel}</span>
              <span>{x.words.toLocaleString('de')}</span>
            </button>
            {!x.lead && (
              <span className="tl-mv">
                <button type="button" className="tl-b" aria-label={`${x.titel} nach oben`} disabled={first} onClick={() => api.moveTeil(k, -1)}>
                  <Icon name="chevd" size={18} className="up" />
                </button>
                <button type="button" className="tl-b" aria-label={`${x.titel} nach unten`} disabled={k === n - 1} onClick={() => api.moveTeil(k, 1)}>
                  <Icon name="chevd" size={18} />
                </button>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  ) : (
    <p className="hint left">Mit „Abschnitt“ (unter Aa) gliederst du die Predigt.</p>
  
  );
}
