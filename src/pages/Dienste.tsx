import { useState } from 'react';
import { addReihe, db, useLive } from '../db';
import { formatLong, MONTHS } from '../model';
import { ART_LABEL, byMonth, dayShort, passages, reihenfolge, dienstName, feast, fromIso, isoDay, monthGrid, splitDienste, type Dienst, type Reihe } from '../prediger';
import { go, type Route } from '../router';
import { Icon } from '../ui/Icons';
import { Head, openCalendar, Segmented, Sheet } from '../ui/parts';
import { dienstIcs } from '../ics';
import { DienstForm, DienstRow, PlanSheet } from '../ui/prediger';

const VIEWS = [
  { value: 'vor', label: 'Vor mir' },
  { value: 'monat', label: 'Monat' },
  { value: 'reihen', label: 'Reihen' },
  { value: 'gehalten', label: 'Gehalten' },
] as const;
type View = (typeof VIEWS)[number]['value'];

/** Dienste: what is before you, the month as a calendar, the series, and what you have held. */
export function Dienste({ route }: { route: Route }) {
  const s = route.query.get('s');
  const view: View = s === 'monat' || s === 'gehalten' || s === 'reihen' ? s : 'vor';
  const dienste = useLive(() => db.dienste.toArray());
  const reihen = useLive(() => db.reihen.toArray());
  const buch = useLive(async () => (await db.notizbuch.get('frei')) ?? null);
  const [form, setForm] = useState<{ date?: string } | null>(null);
  const [plan, setPlan] = useState(false);
  const [neueReihe, setNeueReihe] = useState(false);
  if (!dienste || !reihen || buch === undefined) return null;
  const gedanken = passages(buch?.notizen ?? '');
  const { vor, gehalten } = splitDienste(dienste);

  return (
    <>
      <Head
        title="Dienste"
        line={formatLong(new Date())}
        actions={
          <>
            <button type="button" className="ibtn muted-i" aria-label="Notizbuch" onClick={() => go('/notizen/buch')}>
              <Icon name="notes" size={25} />
            </button>
            <button type="button" className="ibtn muted-i" aria-label="Plan vom Papier übernehmen" onClick={() => setPlan(true)}>
              <Icon name="scan" size={25} />
            </button>
            <button type="button" className="ibtn gold-i" aria-label="Dienst eintragen" onClick={() => setForm({})}>
              <Icon name="plus" size={26} />
            </button>
          </>
        }
      />
      <Segmented label="Ansicht" options={VIEWS} value={view} onChange={(v) => go(v === 'vor' ? '/dienste' : `/dienste?s=${v}`, true)} className="s4" />

      {view === 'reihen' ? (
        <Reihen reihen={reihen} dienste={dienste} onNew={() => setNeueReihe(true)} />
      ) : view === 'monat' ? (
        <Monat dienste={dienste} month={route.query.get('m')} onDay={(date) => setForm({ date })} />
      ) : view === 'gehalten' ? (
        <>
          {byMonth(gehalten).map((g) => (
            <section key={g.key}>
              <h2 className="month">{g.label}</h2>
              <div className="list">
                {g.items.map((d) => (
                  <DienstRow key={d.id} d={d} />
                ))}
              </div>
            </section>
          ))}
          {!gehalten.length && <p className="empty">Was du gehalten hast, steht hier, mit dem Text und wo es war.</p>}
        </>
      ) : (
        <>
          <button type="button" className="card nb nbk" onClick={() => go('/notizen/buch')}>
            <span className="nb-head">
              <Icon name="notes" size={22} />
              <b>Notizbuch</b>
              <Icon name="chev" size={20} className="chev" />
            </span>
            {gedanken.length ? (
              <span className="nb-text">
                {gedanken.slice(-3).map((p, i) => (
                  <span key={i} className={p.heading ? 'nb-h' : ''}>
                    {p.text}
                  </span>
                ))}
              </span>
            ) : (
              <span className="nb-empty">Für Gedanken, die noch zu keinem Dienst gehören, auch nachts.</span>
            )}
          </button>
          {byMonth(vor).map((g) => (
            <section key={g.key}>
              <h2 className="month">{g.label}</h2>
              <div className="list">
                {g.items.map((d) => (
                  <DienstRow key={d.id} d={d} />
                ))}
              </div>
            </section>
          ))}
          {!vor.length && (
            <div className="welcome small">
              <h2>Wann predigst du als Nächstes?</h2>
              <p>Trage deine Dienste ein, oder übernimm sie aus dem Predigtplan auf Papier.</p>
              <button type="button" className="btn primary wide" onClick={() => setPlan(true)}>
                Plan vom Papier übernehmen
              </button>
            </div>
          )}
          <button type="button" className="addrow" onClick={() => setForm({})}>
            <span className="plus">
              <Icon name="plus" size={20} />
            </span>
            Dienst eintragen
          </button>
          {vor.some((d) => d.date) && (
            <button type="button" className="addrow" onClick={() => void openCalendar('Dienste.ics', dienstIcs(vor))}>
              <span className="plus">
                <Icon name="cal" size={20} />
              </span>
              In den Kalender
            </button>
          )}
          {vor.some((d) => d.date) && <p className="hint left cal-hint">Die Dienste vor dir als Termine für den Kalender von iPhone und iPad. Ein Weg hinaus: was du danach hier änderst, trägst du im Kalender selbst nach.</p>}
        </>
      )}

      {form && <DienstForm date={form.date} onClose={() => setForm(null)} />}
      {plan && <PlanSheet onClose={() => setPlan(false)} />}
      {neueReihe && <ReiheForm onClose={() => setNeueReihe(false)} />}
    </>
  );
}

const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

/** The month as a calendar, Monday first; Sundays and feasts in gold; a tap on a free day enters a service. */
function Monat({ dienste, month, onDay }: { dienste: Dienst[]; month: string | null; onDay: (date: string) => void }) {
  const today = isoDay(new Date());
  const base = month && /^\d{4}-\d{2}$/.test(month) ? fromIso(`${month}-01`) : fromIso(today);
  const y = base.getFullYear();
  const m = base.getMonth();
  const key = (yy: number, mm: number) => {
    const d = new Date(yy, mm, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };
  const byDay = new Map<string, Dienst[]>();
  for (const d of dienste.filter((x) => x.date)) byDay.set(d.date, [...(byDay.get(d.date) ?? []), d].sort((a, b) => a.time.localeCompare(b.time)));
  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="ibtn" aria-label="Voriger Monat" onClick={() => go(`/dienste?s=monat&m=${key(y, m - 1)}`, true)}>
          <Icon name="back" size={22} />
        </button>
        <b>
          {MONTHS[m]} {y}
        </b>
        <button type="button" className="ibtn" aria-label="Nächster Monat" onClick={() => go(`/dienste?s=monat&m=${key(y, m + 1)}`, true)}>
          <Icon name="chev" size={22} />
        </button>
      </div>
      <div className="cal-grid" role="grid">
        {WD.map((w) => (
          <span key={w} className="cal-wd">
            {w}
          </span>
        ))}
        {monthGrid(y, m).flat().map((day) => {
          const d = fromIso(day);
          const f = feast(day);
          const list = byDay.get(day) ?? [];
          const cls = ['cal-day', d.getMonth() !== m && 'out', day === today && 'today', d.getDay() === 0 && 'sun', day < today && 'past'].filter(Boolean).join(' ');
          return (
            <div key={day} className={cls} role="gridcell">
              <button type="button" className="cal-n" aria-label={`Dienst am ${d.getDate()}. ${MONTHS[d.getMonth()]} eintragen`} onClick={() => onDay(day)}>
                {d.getDate()}
              </button>
              {f && <span className="cal-f">{f}</span>}
              {list.map((x) => (
                <button key={x.id} type="button" className={`cal-ev ${x.art}${x.gehalten || day < today ? ' done' : ''}`} onClick={() => go(`/dienst/${x.id}`)}>
                  <b className="cal-ev-art">{x.time || ART_LABEL[x.art]}</b>
                  <b className="cal-ev-name">{x.titel ? dienstName(x) : `${ART_LABEL[x.art]}${x.ort ? ` · ${x.ort}` : ''}`}</b>
                  <small>
                    {x.time}
                    {x.text ? ` · ${x.text}` : ''}
                  </small>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <p className="cal-legend">
        <span className="predigt">Predigt</span>
        <span className="andacht">Andacht</span>
        <span className="bibelstunde">Bibelstunde</span>
      </p>
    </div>
  );
}

/** The series: what each goes through, how many sermons, which comes next. */
function Reihen({ reihen, dienste, onNew }: { reihen: Reihe[]; dienste: Dienst[]; onNew: () => void }) {
  const today = isoDay(new Date());
  const rows = reihen
    .map((r) => {
      const teile = reihenfolge(dienste.filter((d) => d.reiheId === r.id));
      const next = teile.find((d) => !d.gehalten && (!d.date || d.date >= today));
      const held = teile.filter((d) => d.gehalten || (d.date && d.date < today)).length;
      return { r, teile, next, held };
    })
    // Series with something still before you first, then the newest.
    .sort((a, b) => Number(!a.next) - Number(!b.next) || b.r.updatedAt.localeCompare(a.r.updatedAt));
  return (
    <>
      {rows.length ? (
        <div className="list first-list">
          {rows.map(({ r, teile, next, held }) => (
            <button key={r.id} type="button" className="br rh" onClick={() => go(`/reihe/${r.id}`)}>
              <span className="br-tx">
                <b>{r.titel || r.text || 'Predigtreihe'}</b>
                <small>
                  {r.text && r.titel ? <span className="bible-ref">{r.text}</span> : null}
                  {r.text && r.titel ? ' · ' : ''}
                  {teile.length === 1 ? '1 Predigt' : `${teile.length} Predigten`}
                  {held ? `, ${held} gehalten` : ''}
                  {next ? ` · als Nächstes: ${next.date ? dayShort(next.date) : next.titel || next.text || 'ohne Tag'}` : ''}
                </small>
              </span>
              <Icon name="chev" size={20} className="chev" />
            </button>
          ))}
        </div>
      ) : (
        <div className="welcome small">
          <h2>Predigtreihen</h2>
          <p>Durch ein Buch der Bibel oder ein Thema, über mehrere Sonntage: mit Notizen für die ganze Reihe und den Predigten darin, auch bevor ihr Tag feststeht.</p>
        </div>
      )}
      <button type="button" className="addrow" onClick={onNew}>
        <span className="plus">
          <Icon name="plus" size={20} />
        </span>
        Neue Reihe
      </button>
    </>
  );
}

/** A new series, or its name and text changed. */
export function ReiheForm({ reihe, onClose, onSave }: { reihe?: Reihe; onClose: () => void; onSave?: (v: { titel: string; text: string }) => Promise<void> }) {
  const [titel, setTitel] = useState(reihe?.titel ?? '');
  const [text, setText] = useState(reihe?.text ?? '');
  const ok = !!(titel.trim() || text.trim());
  return (
    <Sheet title={reihe ? 'Reihe bearbeiten' : 'Neue Predigtreihe'} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          if (onSave) void onSave({ titel, text }).then(onClose);
          else
            void addReihe({ titel, text }).then((r) => {
              onClose();
              go(`/reihe/${r.id}`);
            });
        }}
      >
        <label className="fl" htmlFor="rf-titel">
          Titel
        </label>
        <input id="rf-titel" className="in" value={titel} onChange={(e) => setTitel(e.target.value)} placeholder="z. B. Freude im Herrn" autoComplete="off" autoFocus />
        <label className="fl" htmlFor="rf-text">
          Buch oder Thema
        </label>
        <input id="rf-text" className="in" value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. Philipperbrief" autoComplete="off" />
        <button type="submit" className="btn primary wide" disabled={!ok}>
          {reihe ? 'Änderungen sichern' : 'Reihe anlegen'}
        </button>
      </form>
    </Sheet>
  );
}
