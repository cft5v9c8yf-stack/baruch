import { useEffect, useRef } from 'react';
import { Buch } from './pages/Buch';
import { Buecher, Merkliste } from './pages/Buecher';
import { Dienst } from './pages/Dienst';
import { Dienste } from './pages/Dienste';
import { Druck } from './pages/Druck';
import { Kanzel } from './pages/Kanzel';
import { Notizblatt } from './pages/Notizblatt';
import { Reihe } from './pages/Reihe';
import { Predigt } from './pages/Predigt';
import { Vortrag } from './pages/Vortrag';
import { Erkenntnisse } from './pages/Erkenntnisse';
import { Heute } from './pages/Heute';
import { Lesen } from './pages/Lesen';
import { Mehr } from './pages/Mehr';
import { Schreiben } from './pages/Schreiben';
import { go, markMoved, sectionOf, useRoute, type Route, type Section } from './router';
import { Icon, Mark } from './ui/Icons';
import { UpdateBanner } from './UpdateBanner';
import { usePrediger } from './predigerFlag';

type Tab = { id: Section; label: string; to: string; icon: string | null };

/** Five places as in Henoch, Heute in the middle with the sign of the app. */
export const TABS: Tab[] = [
  { id: 'buecher', label: 'Bücher', to: '/buecher', icon: 'shelf' },
  { id: 'erkenntnisse', label: 'Erkenntnisse', to: '/erkenntnisse', icon: 'insight' },
  { id: 'heute', label: 'Heute', to: '/', icon: null },
  { id: 'merkliste', label: 'Merkliste', to: '/merkliste', icon: 'bookmark' },
  { id: 'mehr', label: 'Mehr', to: '/mehr', icon: 'dots' },
];

/** With the Prediger switched on (Mehr), Dienste take the place of the Merkliste; it moves under Bücher. */
export const TABS_PREDIGER: Tab[] = TABS.map((t) =>
  t.id === 'merkliste' ? { id: 'dienste', label: 'Dienste', to: '/dienste', icon: 'cal' } : t,
);

/** The pages of the Prediger, there only while it is switched on. */
const PREDIGER_PAGES = new Set(['dienste', 'dienst', 'reihe', 'notizen', 'predigt', 'vortrag', 'druck', 'kanzel']);

function Page({ route, prediger }: { route: Route; prediger: boolean }) {
  const [a, b] = route.parts;
  if (!prediger && a && PREDIGER_PAGES.has(a)) return <Heute />;
  switch (a) {
    case undefined:
      return <Heute />;
    case 'buecher':
      return <Buecher route={route} />;
    case 'buch':
      return <Buch id={b} />;
    case 'merkliste':
      return prediger ? <Buecher route={route} wish /> : <Merkliste />;
    case 'dienste':
      return <Dienste route={route} />;
    case 'dienst':
      return <Dienst id={b} />;
    case 'reihe':
      return <Reihe id={b} />;
    case 'erkenntnisse':
      return <Erkenntnisse route={route} />;
    case 'e':
      return <Lesen id={b} />;
    case 'mehr':
      return <Mehr />;
    default:
      return <Heute />;
  }
}

export function App() {
  const route = useRoute();
  const prediger = usePrediger();
  const section = sectionOf(route, prediger);
  const tabs = prediger ? TABS_PREDIGER : TABS;
  const full = prediger ? route.parts[0] : undefined;
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    markMoved();
    window.scrollTo(0, 0);
  }, [route.path]);

  if (route.parts[0] === 'schreiben') return <Schreiben key={route.query.toString()} route={route} />;
  // The sermon, the talk and the print have the whole screen, as the writing page has.
  if (full === 'notizen') {
    const [, a, b] = route.parts;
    if (a === 'buch') return <Notizblatt key={route.path} id="frei" art="buch" />;
    if (a === 'reihe') return <Notizblatt key={route.path} id={b} art="reihe" />;
    return <Notizblatt key={route.path} id={a} />;
  }
  if (full === 'predigt') return <Predigt key={route.parts[1]} id={route.parts[1]} />;
  if (full === 'vortrag') return <Vortrag key={route.parts[1]} id={route.parts[1]} />;
  if (full === 'druck') return <Druck key={route.parts[1]} id={route.parts[1]} />;
  if (full === 'kanzel') return <Kanzel key={route.parts[1]} id={route.parts[1]} />;
  const reading = route.parts[0] === 'e';

  return (
    <>
      {/* data-page: which page is open, for the wider layouts on the iPad (tablet.css). */}
      <div className={`wrap${reading ? ' wrap-view' : ''}`} data-page={route.parts[0] ?? 'heute'}>
        {__PREVIEW__ && (
          <p className="demo-banner">
            Vorschau einer neuen Fassung. Deine Einträge hier sind getrennt von denen in Schreiber und bleiben nur auf diesem Gerät.
          </p>
        )}
        <UpdateBanner />
        <main id="main">
          <Page route={route} prediger={prediger} />
        </main>
        <footer className="solas" lang="la">
          <span>Sola scriptura</span> · <span>Sola gratia</span> · <span>Sola fide</span> · <span>Solus Christus</span>
        </footer>
      </div>
      <nav className="tabs" aria-label="Bereiche">
        <ul>
          {tabs.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.to}`}
                aria-current={section === t.id ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  go(t.to);
                }}
              >
                <span className="tab-icon">{t.icon ? <Icon name={t.icon} size={30} /> : <Mark size={32} />}</span>
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
