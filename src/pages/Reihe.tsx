import { useState } from 'react';
import { db, deleteReihe, setReihenfolge, updateReihe, useLive } from '../db';
import { moveInOrder, passages, reihenfolge } from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { ActionSheet, Head } from '../ui/parts';
import { DienstForm, DienstRow } from '../ui/prediger';
import { ReiheForm } from './Dienste';

/** A series of sermons: its notes for all parts, and its sermons in order, with a day or still without. */
export function Reihe({ id }: { id: string }) {
  const r = useLive(async () => (await db.reihen.get(id)) ?? null, [id]);
  const teile = useLive(() => db.dienste.where('reiheId').equals(id).toArray(), [id]);
  const [menu, setMenu] = useState(false);
  const [edit, setEdit] = useState(false);
  const [adding, setAdding] = useState(false);
  const [ordnen, setOrdnen] = useState(false);
  if (r === null) {
    setTimeout(() => go('/dienste?s=reihen', true));
    return null;
  }
  if (!r || !teile) return null;
  const list = reihenfolge(teile);
  const notes = passages(r.notizen).slice(0, 3);
  const name = r.titel || r.text || 'Predigtreihe';

  return (
    <>
      <Head
        title="Reihe"
        backTo={() => back('/dienste?s=reihen')}
        actions={
          <button type="button" className="ibtn muted-i" aria-label="Mehr" onClick={() => setMenu(true)}>
            <Icon name="dots" size={26} />
          </button>
        }
      />
      <div className="dh">
        <p className="dh-line">Predigtreihe · {list.length === 1 ? '1 Predigt' : `${list.length} Predigten`}</p>
        <h2 className="dh-title">{name}</h2>
        {r.text && r.titel && <p className="bible-ref dh-text">{r.text}</p>}
      </div>

      <button type="button" className="card nb" onClick={() => go(`/notizen/reihe/${r.id}`)}>
        <span className="nb-head">
          <Icon name="notes" size={22} />
          <b>Notizen zur Reihe</b>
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
          <span className="nb-empty">Was die ganze Reihe trägt: Aufbau, Linien, Hintergrund. Beim Schreiben jeder Predigt der Reihe stehen sie bereit.</span>
        )}
      </button>

      <div className="sec">
        <h2 className="lbl">Predigten</h2>
        {list.length > 1 && (
          <button type="button" className="all" onClick={() => setOrdnen((x) => !x)}>
            {ordnen ? 'Fertig' : 'Reihenfolge ändern'}
          </button>
        )}
      </div>
      {list.length > 0 && (
        <div className="list">
          {list.map((d, i) =>
            ordnen ? (
              <div key={d.id} className="reorder">
                <DienstRow d={d} nr={i + 1} />
                <span className="mv">
                  <button type="button" className="ibtn" aria-label={`Teil ${i + 1} nach oben`} disabled={i === 0} onClick={() => void setReihenfolge(moveInOrder(list, i, -1))}>
                    <Icon name="chevd" size={20} className="up" />
                  </button>
                  <button type="button" className="ibtn" aria-label={`Teil ${i + 1} nach unten`} disabled={i === list.length - 1} onClick={() => void setReihenfolge(moveInOrder(list, i, 1))}>
                    <Icon name="chevd" size={20} />
                  </button>
                </span>
              </div>
            ) : (
              <DienstRow key={d.id} d={d} nr={i + 1} />
            ),
          )}
        </div>
      )}
      <button type="button" className="addrow" onClick={() => setAdding(true)}>
        <span className="plus">
          <Icon name="plus" size={20} />
        </span>
        Predigt hinzufügen
      </button>
      <p className="hint left">
        Jede Predigt öffnest du mit einem Tipp; dort unter ⋯ „Bearbeiten“: Tag, Text, Titel. Eine Predigt ohne Tag steht nur hier, mit Tag auch bei deinen Diensten.
      </p>

      {adding && <DienstForm reiheId={r.id} stay onClose={() => setAdding(false)} />}
      {edit && <ReiheForm reihe={r} onClose={() => setEdit(false)} onSave={(v) => updateReihe(r.id, v)} />}
      {menu && (
        <ActionSheet
          title={name}
          onClose={() => setMenu(false)}
          actions={[
            { label: 'Bearbeiten', icon: 'edit', run: () => setEdit(true) },
            {
              label: 'Reihe löschen',
              icon: 'del',
              danger: 'Die Reihe und ihre Notizen werden gelöscht. Predigten mit Tag oder Text bleiben als Dienste stehen.',
              run: () => void deleteReihe(r.id).then(() => go('/dienste?s=reihen', true)),
            },
          ]}
        />
      )}
    </>
  );
}
