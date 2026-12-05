import { useEffect, useRef, useState, type ReactNode } from 'react';
import { db, deleteAll, exportBackup, importBackup, useLive } from '../db';
import { bookMarkdown, parseBackup } from '../model';
import { applyTheme, readTheme, type Theme } from '../theme';
import { Icon } from '../ui/Icons';
import { ActionSheet, Head, saveFile, Segmented, toast } from '../ui/parts';

const stamp = () => new Date().toISOString().slice(0, 10);

/** Data and app, built like „App und Daten“ in Henoch. */
export function Mehr() {
  const [open, setOpen] = useState<string | null>(null);
  const [wipe, setWipe] = useState(false);
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const counts = useLive(async () => ({ books: await db.books.count(), insights: await db.insights.count() }));

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted, () => setPersisted(null));
  }, []);

  const toggle = (k: string) => setOpen(open === k ? null : k);

  const exportText = async () => {
    const books = await db.books.toArray();
    const insights = await db.insights.toArray();
    const text = books
      .sort((a, b) => a.title.localeCompare(b.title, 'de'))
      .map((b) => bookMarkdown(b, insights.filter((i) => i.bookId === b.id)))
      .join('\n\n---\n\n');
    await saveFile(`baruch-${stamp()}.md`, text);
  };
  const exportJson = async () => {
    await saveFile(`baruch-sicherung-${stamp()}.json`, JSON.stringify(await exportBackup(), null, 1), 'application/json');
  };
  const restore = async (f: File) => {
    try {
      const r = await importBackup(parseBackup(await f.text()));
      toast(`Eingespielt: ${r.books} Bücher, ${r.insights} Erkenntnisse`);
    } catch (e) {
      toast((e as Error).message || 'Die Datei ließ sich nicht lesen.');
    }
  };

  return (
    <>
      <Head title="Mehr" line="Baruch" />
      <p className="lead">Deine Bücher und Erkenntnisse liegen nur auf diesem Gerät. Es gibt kein Konto und keine Übertragung.</p>

      <h2 className="lbl">Deine Daten</h2>
      <div className="grid2">
        <Tile icon="exp" title="Exportieren" sub="Als Text oder Sicherung" open={open === 'exp'} onToggle={() => toggle('exp')}>
          <button type="button" className="btn" onClick={() => void exportText()}>
            Als Text
          </button>
          <button type="button" className="btn" onClick={() => void exportJson()}>
            Sicherung
          </button>
        </Tile>
        <Tile icon="down2" title="Sicherung einspielen" sub="Aus einer Datei" open={open === 'imp'} onToggle={() => toggle('imp')}>
          <p className="small muted">Bücher und Erkenntnisse kommen dazu; was schon da ist, bleibt.</p>
          <button type="button" className="btn" onClick={() => file.current?.click()}>
            Datei wählen
          </button>
          <input
            ref={file}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void restore(f);
              e.target.value = '';
            }}
          />
        </Tile>
        <Tile
          icon="check"
          title="Speicherung"
          sub={persisted ? 'Zugesagt' : 'Nicht zugesagt'}
          open={open === 'store'}
          onToggle={() => toggle('store')}
        >
          <p className="small muted">
            {persisted
              ? 'Das Gerät hat zugesagt, deine Einträge nicht von selbst zu löschen.'
              : 'Bitte das Gerät, deine Einträge nicht von selbst zu löschen, wenn der Speicher knapp wird. Sicher ist nur die Sicherung.'}
          </p>
          {!persisted && (
            <button
              type="button"
              className="btn"
              onClick={() =>
                void navigator.storage?.persist?.().then((ok) => {
                  setPersisted(ok);
                  toast(ok ? 'Zugesagt' : 'Das Gerät hat nicht zugesagt');
                })
              }
            >
              Zusage erbitten
            </button>
          )}
        </Tile>
        <Tile icon="del" title="Alles löschen" sub="Alle Bücher und Erkenntnisse" open={false} onToggle={() => setWipe(true)} />
      </div>

      <h2 className="lbl">Die App</h2>
      <div className="grid2">
        <Tile
          icon="sunrise"
          title="Farbschema"
          sub={theme === 'system' ? 'System' : theme === 'light' ? 'Hell' : 'Dunkel'}
          open={open === 'theme'}
          onToggle={() => toggle('theme')}
        >
          <Segmented
            label="Farbschema"
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Hell' },
              { value: 'dark', label: 'Dunkel' },
            ]}
            value={theme}
            onChange={(t) => {
              setTheme(t);
              applyTheme(t);
            }}
            className="seg-grid seg-grid-3"
          />
        </Tile>
        <Tile icon="phone" title="App installieren" sub="iPhone und Android" open={open === 'inst'} onToggle={() => toggle('inst')}>
          <p className="small muted">
            Diese Testfassung läuft in Claude und lässt sich noch nicht installieren. Deine Einträge bleiben nur in diesem Browser.
          </p>
        </Tile>
      </div>
      <h2 className="lbl name-lbl">Der Name</h2>
      <blockquote className="verse name-verse">
        <p>Derselbe Baruch schrieb in ein Buch aus dem Munde Jeremia's alle Reden des HERRN, die er zu ihm geredet hatte.</p>
        <cite>Jeremia 36,4</cite>
      </blockquote>
      <p className="small muted name-note">Baruch war der Schreiber des Propheten Jeremia. Er hielt fest, was ihm wichtig gesagt wurde.</p>
      {counts && (
        <p className="count">
          {counts.books === 1 ? '1 Buch' : `${counts.books} Bücher`} ·{' '}
          {counts.insights === 1 ? '1 Erkenntnis' : `${counts.insights} Erkenntnisse`}
        </p>
      )}
      {wipe && (
        <ActionSheet
          title="Alles löschen"
          onClose={() => setWipe(false)}
          actions={[
            {
              label: 'Alles löschen',
              icon: 'del',
              danger: 'Alle Bücher und Erkenntnisse auf diesem Gerät werden gelöscht. Das lässt sich nicht rückgängig machen. Sichere vorher, was du behalten willst.',
              run: () => void deleteAll().then(() => toast('Alles gelöscht')),
            },
          ]}
        />
      )}
    </>
  );
}

function Tile({
  icon,
  title,
  sub,
  open,
  onToggle,
  children,
}: {
  icon: string;
  title: string;
  sub: string;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  return (
    <div className={`card gc${open ? ' open' : ''}`}>
      <button type="button" className="gc-head" aria-expanded={children ? open : undefined} onClick={onToggle}>
        <span className="tt">
          <Icon name={icon} />
          <h3>{title}</h3>
        </span>
        <p>{sub}</p>
        <Icon name={children ? 'down' : 'chev'} size={20} className="chev" />
      </button>
      {open && children && <div className="gc-body">{children}</div>}
    </div>
  );
}
