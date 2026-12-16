/**
 * The notes sheet beside the sermon, in passages: each can be dragged into the text (iPad: hold
 * and drag) or put in with „Einfügen“ where the caret was. What stands in the sermon already is
 * marked, not hidden.
 */
import { useMemo, useState } from 'react';
import { passages, passageUsed, sermonPlain } from '../prediger';
import { Icon } from './Icons';
import { Segmented } from './parts';
import { PASSAGE_TYPE } from './RichEditor';

export interface NotesSource {
  key: string;
  label: string;
  html: string;
  /** Where its notes sheet opens. */
  open: () => void;
}

export function Passagen({ sources, sermon, onInsert }: { sources: NotesSource[]; sermon: string; onInsert: (html: string) => void }) {
  const [k, setK] = useState(sources[0]?.key ?? '');
  const src = sources.find((s) => s.key === k) ?? sources[0];
  const list = useMemo(() => passages(src?.html ?? ''), [src?.html]);
  const plain = useMemo(() => sermonPlain(sermon), [sermon]);
  if (!src) return null;
  return (
    <div className="pg">
      <div className="pg-head">
        <h2 className="lbl">Notizen</h2>
        <button type="button" className="linkbtn pg-open" onClick={src.open}>
          Notizblatt öffnen
        </button>
      </div>
      {sources.length > 1 && (
        <Segmented label="Welche Notizen" options={sources.map((s) => ({ value: s.key, label: s.label }))} value={src.key} onChange={setK} className="s2 pg-seg" />
      )}
      {list.length ? (
        <>
          <p className="hint left pg-hint">Halte eine Passage und ziehe sie in die Predigt, oder tippe auf „Einfügen“.</p>
          <ul className="pg-list">
            {list.map((p, i) => {
              const used = passageUsed(p, plain);
              return (
                <li
                  key={`${i}${p.text.slice(0, 20)}`}
                  className={`pg-item${p.heading ? ' pg-h' : ''}${used ? ' used' : ''}`}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(PASSAGE_TYPE, p.html);
                    e.dataTransfer.setData('text/plain', p.text);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                >
                  <span className="pg-grip" aria-hidden="true">
                    <Icon name="grip" size={16} />
                  </span>
                  <div className="pg-body" dangerouslySetInnerHTML={{ __html: p.html }} />
                  <span className="pg-foot">
                    {used && (
                      <span className="pg-used">
                        <Icon name="tick" size={14} /> in der Predigt
                      </span>
                    )}
                    <button type="button" className="pg-ins" onClick={() => onInsert(p.html)}>
                      Einfügen
                    </button>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="hint left">
          Das Notizblatt ist noch leer. Was dir zum Text einfällt, schreibst du dort auf; hier kannst du es dann in die Predigt ziehen.
        </p>
      )}
    </div>
  );
}
