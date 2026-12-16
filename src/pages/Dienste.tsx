import { useState } from 'react';
import { db, useLive } from '../db';
import { formatLong, MONTHS } from '../model';
import { ART_LABEL, byMonth, dienstName, feast, fromIso, isoDay, monthGrid, splitDienste, type Dienst } from '../prediger';
import { go, type Route } from '../router';
import { Icon } from '../ui/Icons';
import { Head, Segmented } from '../ui/parts';
import { DienstForm, DienstRow, PlanSheet } from '../ui/prediger';

const VIEWS = [
  { value: 'vor', label: 'Vor mir' },
  { value: 'monat', label: 'Monat' },
  { value: 'gehalten', label: 'Gehalten' },
] as const;
type View = (typeof VIEWS)[number]['value'];

/** Dienste: what is before you, the month as a calendar, and what you have held. */
export function Dienste({ route }: { route: Route }) {
  const s = route.query.get('s');
  const view: View = s === 'monat' || s === 'gehalten' ? s : 'vor';
  const dienste = useLive(() => db.dienste.toArray());
  const ideen = useLive(() => db.notizen.where('dienstId').equals('').count());
  const [form, setForm] = useState<{ date?: string } | null>(null);
  const [plan, setPlan] = useState(false);
  if (!dienste) return null;
  const { vor, gehalten } = splitDienste(dienste);

  return (
    <>
      <Head
        title="Dienste"
        line={formatLong(new Date())}
        actions={
          <>
            <button type="button" className="ibtn muted-i" aria-label="Plan vom Papier übernehmen" onClick={() => setPlan(true)}>
              <Icon name="scan" size={25} />
            </button>
            <button type="button" className="ibtn gold-i" aria-label="Dienst eintragen" onClick={() => setForm({})}>
              <Icon name="plus" size={26} />
            </button>
          </>
        }
      />
      <Segmented label="Ansicht" options={VIEWS} value={view} onChange={(v) => go(v === 'vor' ? '/dienste' : `/dienste?s=${v}`, true)} className="s3" />

      {view === 'monat' ? (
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
          {!!ideen && (
            <button type="button" className="addrow quiet" onClick={() => go('/dienst/ideen')}>
              <span className="plus">
                <Icon name="notes" size={20} />
              </span>
              Gesammelt für später <span className="muted-n">{ideen}</span>
            </button>
          )}
        </>
      )}

      {form && <DienstForm date={form.date} onClose={() => setForm(null)} />}
      {plan && <PlanSheet onClose={() => setPlan(false)} />}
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
  for (const d of dienste) byDay.set(d.date, [...(byDay.get(d.date) ?? []), d].sort((a, b) => a.time.localeCompare(b.time)));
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
