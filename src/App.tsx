import { useEffect, useRef } from 'react';
import { Buch } from './pages/Buch';
import { Buecher } from './pages/Buecher';
import { Dienst } from './pages/Dienst';
import { Dienste } from './pages/Dienste';
import { Druck } from './pages/Druck';
import { Kanzel } from './pages/Kanzel';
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

/** Five places as in Henoch, Heute in the middle with the sign of the app. */
export const TABS: { id: Section; label: string; to: string; icon: string | null }[] = [
  { id: 'buecher', label: 'Bücher', to: '/buecher', icon: 'shelf' },
  { id: 'erkenntnisse', label: 'Erkenntnisse', to: '/erkenntnisse', icon: 'insight' },
  { id: 'heute', label: 'Heute', to: '/', icon: null },
  { id: 'dienste', label: 'Dienste', to: '/dienste', icon: 'cal' },
  { id: 'mehr', label: 'Mehr', to: '/mehr', icon: 'dots' },
];

function Page({ route }: { route: Route }) {
  const [a, b] = route.parts;
  switch (a) {
    case undefined:
      return <Heute />;
    case 'buecher':
      return <Buecher route={route} />;
    case 'buch':
      return <Buch id={b} />;
    case 'merkliste':
      return <Buecher route={route} wish />;
    case 'dienste':
      return <Dienste route={route} />;
    case 'dienst':
      return <Dienst id={b} />;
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
  const section = sectionOf(route);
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
  if (route.parts[0] === 'predigt') return <Predigt key={route.parts[1]} id={route.parts[1]} />;
  if (route.parts[0] === 'vortrag') return <Vortrag key={route.parts[1]} id={route.parts[1]} />;
  if (route.parts[0] === 'druck') return <Druck key={route.parts[1]} id={route.parts[1]} />;
  if (route.parts[0] === 'kanzel') return <Kanzel key={route.parts[1]} id={route.parts[1]} />;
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
          <Page route={route} />
        </main>
        <footer className="solas" lang="la">
          <span>Sola scriptura</span> · <span>Sola gratia</span> · <span>Sola fide</span> · <span>Solus Christus</span>
        </footer>
      </div>
      <nav className="tabs" aria-label="Bereiche">
        <ul>
          {TABS.map((t) => (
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
