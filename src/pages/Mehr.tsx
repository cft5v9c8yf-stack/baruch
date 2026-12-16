import { useEffect, useRef, useState, type ReactNode } from 'react';
import { db, deleteAll, exportBackup, importBackup, useLive } from '../db';
import { allToPrintDoc, bookMarkdown } from '../exportDoc';
import { parseBackup } from '../model';
import { makePdf, shareFile, shortDate } from '../printDoc';
import { applyTheme, readTheme, type Theme } from '../theme';
import { Icon } from '../ui/Icons';
import { ActionSheet, Head, saveFile, Segmented, Switch, toast } from '../ui/parts';
import { setPrediger, usePrediger } from '../predigerFlag';

const stamp = () => new Date().toISOString().slice(0, 10);

/** Where Schreiber runs: inside Claude (the test file), from the home screen, or in the browser. */
const INSTALL: 'framed' | 'installed' | 'browser' = (() => {
  try {
    if (window.self !== window.top) return 'framed';
  } catch {
    return 'framed';
  }
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
  return standalone ? 'installed' : 'browser';
})();

/** How Schreiber comes onto the home screen, as in Henoch: from the browser, without a store. */
function Install() {
  if (INSTALL === 'framed') {
    return (
      <p className="small muted">
        Diese Testfassung läuft in Claude und lässt sich nicht installieren. Deine Einträge bleiben nur in diesem Browser.
      </p>
    );
  }
  if (INSTALL === 'installed') {
    return <p className="small muted">Schreiber liegt auf deinem Startbildschirm und läuft auch ohne Internet.</p>;
  }
  return (
    <div className="install">
      <p className="small muted">
        Schreiber kommt nicht aus dem App Store, sondern aus dem Browser. Danach liegt es wie jede App auf dem Startbildschirm und läuft
        ohne Internet.
      </p>
      <p className="install-h">iPhone mit Safari</p>
      <ol className="install-steps">
        <li>Unten auf „Teilen“ tippen (das Quadrat mit dem Pfeil nach oben).</li>
        <li>„Zum Home-Bildschirm“ wählen.</li>
        <li>Oben rechts „Hinzufügen“.</li>
      </ol>
      <p className="install-h">Android mit Chrome</p>
      <ol className="install-steps">
        <li>Oben rechts das Menü (⋮) öffnen.</li>
        <li>„App installieren“ wählen, sonst „Zum Startbildschirm hinzufügen“.</li>
        <li>Mit „Installieren“ bestätigen.</li>
      </ol>
      <p className="small muted">
        Auf dem iPhone hat die App vom Home-Bildschirm einen eigenen Speicher. Was du schon im Browser festgehalten hast, nimmst du mit
        einer Sicherung mit.
      </p>
    </div>
  );
}

/** Data and app, built like „App und Daten“ in Henoch. */
export function Mehr() {
  const [open, setOpen] = useState<string | null>(null);
  const [wipe, setWipe] = useState(false);
  const [theme, setTheme] = useState<Theme>(readTheme);
  const prediger = usePrediger();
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
      .filter((b) => insights.some((i) => i.bookId === b.id))
      .map((b) => bookMarkdown(b, insights.filter((i) => i.bookId === b.id), { front: false }))
      .join('\n\n---\n\n');
    await saveFile(`schreiber-${stamp()}.md`, text);
  };
  const exportPdf = async () => {
    try {
      const blob = await makePdf(allToPrintDoc(await db.books.toArray(), await db.insights.toArray()));
      await shareFile(blob, `${shortDate(new Date().toISOString())}_Schreiber.pdf`);
    } catch (e) {
      console.error(e);
      toast('Das PDF ließ sich nicht erstellen');
    }
  };
  const exportJson = async () => {
    await saveFile(`schreiber-sicherung-${stamp()}.json`, JSON.stringify(await exportBackup(), null, 1), 'application/json');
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
      <Head title="Mehr" line="Schreiber" />
      <p className="lead">Deine Bücher und Erkenntnisse liegen nur auf diesem Gerät. Es gibt kein Konto und keine Übertragung.</p>

      <h2 className="lbl">Deine Daten</h2>
      <div className="grid2">
        <Tile icon="exp" title="Exportieren" sub="Als PDF, Text oder Sicherung" open={open === 'exp'} onToggle={() => toggle('exp')}>
          <button type="button" className="btn" onClick={() => void exportPdf()}>
            Als PDF
          </button>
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
        <Tile icon="cal" title="Prediger" sub={prediger ? 'Eingeschaltet' : 'Für Predigten und Dienste'} open={open === 'pred'} onToggle={() => toggle('pred')}>
          <Switch
            on={prediger}
            label="Prediger einschalten"
            hint="Dienste kommen unten in die Leiste, die Merkliste zu den Büchern."
            onChange={(v) => {
              setPrediger(v);
              toast(v ? 'Prediger eingeschaltet' : 'Prediger ausgeschaltet. Deine Dienste bleiben gesichert.');
            }}
          />
          <p className="small muted">
            Dienste eintragen, Notizen sammeln, die Predigt schreiben, proben, als Kanzelblatt drucken oder vom Tablet vortragen.
          </p>
        </Tile>
        <Tile
          icon="phone"
          title="App installieren"
          sub={INSTALL === 'installed' ? 'Installiert' : 'iPhone und Android'}
          open={open === 'inst'}
          onToggle={() => toggle('inst')}
        >
          <Install />
        </Tile>
      </div>
      <h2 className="lbl name-lbl">Über Schreiber</h2>
      <p className="small muted name-note">
        Ein Schreiber hält fest, was ihm gesagt wurde, wie Baruch, der Schreiber des Propheten Jeremia (Jeremia 36,4). So hältst
        du hier fest, was dir aus einem Buch wichtig wird.
      </p>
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
