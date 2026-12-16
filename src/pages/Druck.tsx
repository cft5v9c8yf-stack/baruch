import { useEffect, useMemo, useState } from 'react';
import '../druck/druck.css';
import { usePageRule } from '../druck/page';
import { db, useLive } from '../db';
import { dayLong, outline, type Dienst } from '../prediger';
import { back } from '../router';
import { Icon } from '../ui/Icons';
import { predigerName } from '../ui/prediger';

/** Title, subtitle and foot as the skill „Predigt drucken“ sets them. */
export function druckKopf(d: Dienst, name: string): { titel: string; unter: string; fuss: string } {
  const titel = d.titel || d.text || 'Predigt';
  const unter = [d.text ? `Predigt zu ${d.text}` : 'Predigt', name.trim()].filter(Boolean).join(' · ');
  const fuss = [d.titel, d.text].filter(Boolean).join(' · ') || titel;
  return { titel, unter, fuss };
}

/**
 * The manuscript in the print conventions: Bibelstellen in Montserrat green and in brackets,
 * the Leitsatz italic blue, the Kernsatz with the gold line, a quotation as a plain paragraph,
 * a closing „Amen.“ bold.
 */
export function druckHtml(html: string): string {
  const root = document.createElement('div');
  root.innerHTML = html;
  root.querySelectorAll('span.bib').forEach((s) => {
    const t = (s.textContent ?? '').trim().replace(/^\(|\)$/g, '');
    const ref = document.createElement('span');
    ref.className = 'ref';
    ref.textContent = `(${t})`;
    s.replaceWith(ref);
  });
  root.querySelectorAll('p.leit').forEach((p) => (p.className = 'fn'));
  root.querySelectorAll('blockquote').forEach((q) => {
    const p = document.createElement('p');
    const inner = (Array.from(q.children).length ? Array.from(q.children).map((c) => c.innerHTML).join(' ') : q.innerHTML).trim();
    p.innerHTML = /^[„"“»]/.test(q.textContent?.trim() ?? '') ? inner : `„${inner}“`;
    q.replaceWith(p);
  });
  root.querySelectorAll('mark').forEach((m) => m.replaceWith(...Array.from(m.childNodes)));
  const last = root.lastElementChild;
  if (last?.tagName === 'P' && /^\s*Amen\.?\s*$/i.test(last.textContent ?? '')) last.className = 'amen';
  return root.innerHTML;
}

const SHEET_PX = 1123; // 297 mm at 96 dpi

/** The print version of a sermon: the sheet as a preview, then Drucken → „Als PDF sichern“ or the printer. */
export function Druck({ id }: { id: string }) {
  const d = useLive(() => db.dienste.get(id), [id]);
  const [over, setOver] = useState(true);
  const [zoom, setZoom] = useState(1);
  usePageRule('size: A4 landscape; margin: 12mm 14mm 13mm 14mm;');

  useEffect(() => {
    const fit = () => setZoom(Math.min(1, (window.innerWidth - 24) / SHEET_PX));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const body = useMemo(() => (d ? druckHtml(d.html) : ''), [d]);
  if (!d) return <div className="druck" />;

  const k = druckKopf(d, predigerName());
  const teile = outline(d.html).filter((t) => t.titel !== 'Einstieg');
  const lieder = d.lieder.trim() ? d.lieder.trim().split(/\n+/) : [];
  const kern = d.kern?.trim() ?? '';
  const hasOver = Boolean(d.text || kern || teile.length || lieder.length);

  return (
    <div className="druck">
      <div className="druck-bar">
        <button className="btn quiet" onClick={() => back(`/dienst/${id}`)}>
          <Icon name="back" /> Zurück
        </button>
        <div className="acts">
          <button className="btn primary" onClick={() => window.print()}>
            <Icon name="print" /> Drucken
          </button>
        </div>
      </div>
      <div className="druck-opts">
        <label>
          <input type="checkbox" checked={over} disabled={!hasOver} onChange={(e) => setOver(e.target.checked)} /> Überblick oben
          (Predigttext, Kernaussage, Gliederung, Lied)
        </label>
      </div>
      <p className="druck-hint">
        DIN A4 quer, zwei Spalten. Im Druckfenster „Als PDF sichern“ oder einen Drucker wählen; Kopf- und Fußzeilen des Browsers
        ausschalten.
      </p>
      <div className="druck-sheet" style={{ ['--druck-zoom' as string]: String(zoom) }}>
        <article className="pd">
          <header className="pd-head">
            <h1>{k.titel}</h1>
            <span className="sub">{k.unter}</span>
          </header>
          <div className="pd-cols">
            {over && hasOver && (
              <div className="over">
                {d.text && (
                  <div className="row">
                    <span className="lab">Predigttext</span>
                    <span className="val">{d.text}</span>
                  </div>
                )}
                {kern && (
                  <div className="row">
                    <span className="lab">Kernaussage</span>
                    <span className="val">{kern}</span>
                  </div>
                )}
                {teile.length > 0 && (
                  <div className="row">
                    <span className="lab">Gliederung</span>
                    <span className="val">
                      {teile.map((t, i) => (
                        <span key={i}>
                          {i > 0 && <br />}
                          {t.titel}
                        </span>
                      ))}
                    </span>
                  </div>
                )}
                {lieder.length > 0 && (
                  <div className="row">
                    <span className="lab">Lied</span>
                    <span className="val">
                      {lieder.map((l, i) => (
                        <span key={i}>
                          {i > 0 && <br />}
                          {l}
                        </span>
                      ))}
                    </span>
                  </div>
                )}
              </div>
            )}
            <div dangerouslySetInnerHTML={{ __html: body }} />
          </div>
          <footer className="pd-foot">
            <span>{k.fuss}</span>
            <span>{[d.date ? dayLong(d.date) : '', d.ort].filter(Boolean).join(' · ')}</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
