import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db, setGehalten, useLive } from '../db';
import { dienstName, fmtMinSec, talkBlocks } from '../prediger';
import { back, go } from '../router';
import { Icon } from '../ui/Icons';
import { Segmented, Sheet } from '../ui/parts';

const PREFS = 'hl:vortrag';
interface Prefs {
  size: number;
  theme: 'dunkel' | 'hell';
}
function loadPrefs(): Prefs {
  try {
    return { size: 30, theme: 'dunkel', ...(JSON.parse(localStorage.getItem(PREFS) ?? '{}') as Partial<Prefs>) };
  } catch {
    return { size: 30, theme: 'dunkel' };
  }
}
function savePrefs(p: Prefs) {
  try {
    localStorage.setItem(PREFS, JSON.stringify(p));
  } catch {
    // ignore
  }
}

interface WakeLock {
  release(): Promise<void>;
}

/** Keeps the screen on while preaching, where the system allows it. */
function useWakeLock(on: boolean): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!on) return;
    const nav = navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<WakeLock> } };
    let lock: WakeLock | null = null;
    let gone = false;
    const get = () => {
      if (!nav.wakeLock || document.visibilityState !== 'visible') return;
      nav.wakeLock
        .request('screen')
        .then((l) => {
          if (gone) void l.release();
          else {
            lock = l;
            setHeld(true);
          }
        })
        .catch(() => setHeld(false));
    };
    get();
    document.addEventListener('visibilitychange', get);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', get);
      void lock?.release();
    };
  }, [on]);
  return held;
}

const clock = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

/**
 * Preaching from the tablet: the whole sermon in large type, the paragraph you are at bright,
 * what is said dim. A tap on the right (or a pedal, an arrow key) goes on, on the left back.
 * At the top the clock and the time against the plan; at the side the parts to jump to.
 */
export function Vortrag({ id }: { id: string }) {
  const d = useLive(() => db.dienste.get(id), [id]);
  const [prefs, setPrefsState] = useState(loadPrefs);
  const [phase, setPhase] = useState<'start' | 'talk'>('start');
  const [cur, setCur] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [ending, setEnding] = useState(false);
  const started = useRef(0);
  const teilSek = useRef<number[]>([]);
  const teilStart = useRef(0);
  const curTeil = useRef(0);
  const blockEls = useRef<(HTMLElement | null)[]>([]);
  const pane = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const pinch = useRef<{ dist: number; size: number } | null>(null);
  const awake = useWakeLock(phase === 'talk');

  const { blocks, teile } = useMemo(() => talkBlocks(d?.html ?? ''), [d?.html]);

  const setPrefs = (p: Prefs) => {
    setPrefsState(p);
    savePrefs(p);
  };

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  /** Time spent in the part left is added to it. */
  const switchTeil = useCallback((next: number) => {
    const t = Date.now();
    teilSek.current[curTeil.current] = (teilSek.current[curTeil.current] ?? 0) + (t - teilStart.current) / 1000;
    curTeil.current = next;
    teilStart.current = t;
  }, []);

  const goTo = useCallback(
    (k: number) => {
      const n = Math.max(0, Math.min(blocks.length - 1, k));
      setCur(n);
      if (blocks[n] && blocks[n].teil !== curTeil.current) switchTeil(blocks[n].teil);
    },
    [blocks, switchTeil],
  );

  // The paragraph you are at stands in the upper third.
  useEffect(() => {
    if (phase !== 'talk') return;
    const el = blockEls.current[cur];
    const box = pane.current;
    if (!el || !box) return;
    box.scrollTo({ top: el.offsetTop - box.clientHeight * 0.28, behavior: 'smooth' });
  }, [cur, phase, prefs.size]);

  useEffect(() => {
    if (phase !== 'talk') return;
    const key = (e: KeyboardEvent) => {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) {
        e.preventDefault();
        goTo(cur + 1);
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        goTo(cur - 1);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [phase, cur, goTo]);

  if (!d) return null;

  const begin = () => {
    started.current = Date.now();
    teilStart.current = started.current;
    teilSek.current = [];
    curTeil.current = blocks[0]?.teil ?? 0;
    setCur(0);
    setPhase('talk');
  };

  const finish = async (keep: boolean) => {
    if (keep && started.current) {
      switchTeil(curTeil.current);
      await setGehalten(d.id, {
        at: new Date(started.current).toISOString(),
        teile: teile.map((titel, k) => ({ titel, sek: Math.round(teilSek.current[k] ?? 0) })),
      });
    }
    go(`/dienst/${d.id}`, true);
  };

  const plan = d.minuten * 60;
  const endPlan = new Date((started.current || now.getTime()) + plan * 1000);

  if (phase === 'start') {
    return (
      <div className={`vt vt-start ${prefs.theme}`}>
        <button type="button" className="ibtn vt-x" aria-label="Zurück" onClick={() => back(`/dienst/${d.id}`)}>
          <Icon name="x" />
        </button>
        <div className="vt-card">
          <p className="vt-kicker">Vortrag</p>
          <h1>{dienstName(d)}</h1>
          {d.text && <p className="bible-ref">{d.text}</p>}
          <p className="vt-plan">
            {d.minuten} Min. geplant · Ende etwa {clock(endPlan)}
          </p>
          <p className="fl">Schrift</p>
          <div className="vt-size">
            <button type="button" className="btn" aria-label="Kleiner" onClick={() => setPrefs({ ...prefs, size: Math.max(18, prefs.size - 2) })}>
              A−
            </button>
            <span style={{ fontSize: prefs.size }}>Gott füllt</span>
            <button type="button" className="btn" aria-label="Größer" onClick={() => setPrefs({ ...prefs, size: Math.min(56, prefs.size + 2) })}>
              A+
            </button>
          </div>
          <Segmented
            label="Hell oder dunkel"
            options={[
              { value: 'dunkel', label: 'Dunkel' },
              { value: 'hell', label: 'Hell' },
            ]}
            value={prefs.theme}
            onChange={(t) => setPrefs({ ...prefs, theme: t })}
            className="s2"
          />
          <p className="vt-hint">Tipp: Schalte vorher den Fokus „Nicht stören“ ein. Weiter geht es mit einem Tipp rechts, zurück links, oder mit einem Pedal.</p>
          <button type="button" className="btn primary wide" onClick={begin} disabled={!blocks.length}>
            <Icon name="play" size={20} /> Beginnen
          </button>
        </div>
      </div>
    );
  }

  const el = (Date.now() - started.current) / 1000;
  const left = plan - el;
  const frac = Math.min(1, el / Math.max(1, plan));
  const curT = blocks[cur]?.teil ?? 0;

  return (
    <div className={`vt ${prefs.theme}`} style={{ ['--vt-size' as string]: `${prefs.size}px` }}>
      <header className="vt-bar">
        <button type="button" className="vt-end" onClick={() => setEnding(true)}>
          Beenden
        </button>
        <span className="vt-title">{dienstName(d)}</span>
        <span className={`vt-time${left < 120 ? ' late' : ''}`}>
          <span className="vt-line">
            <i style={{ width: `${frac * 100}%` }} />
          </span>
          <span className="vt-el">{fmtMinSec(el)}</span>
          <b className="vt-clock">{clock(now)}</b>
        </span>
      </header>
      <p className="vt-sub">
        <span>
          {teile[curT]} · Teil {curT + 1} von {teile.length}
        </span>
        <span>
          Ende geplant {clock(endPlan)}
          {!awake && ' · Bildschirm kann ausgehen'}
        </span>
      </p>
      <div
        ref={pane}
        className="vt-pane"
        onPointerDown={() => {
          moved.current = false;
        }}
        onScroll={() => {
          moved.current = true;
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            const [a, b] = [e.touches[0], e.touches[1]];
            pinch.current = { dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), size: prefs.size };
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinch.current) {
            const [a, b] = [e.touches[0], e.touches[1]];
            const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            const size = Math.round(Math.max(18, Math.min(56, (pinch.current.size * dist) / pinch.current.dist)));
            if (size !== prefs.size) setPrefsState({ ...prefs, size });
            moved.current = true;
          }
        }}
        onTouchEnd={(e) => {
          if (pinch.current && e.touches.length < 2) {
            savePrefs(prefs);
            pinch.current = null;
          }
        }}
        onClick={(e) => {
          if (moved.current) return;
          const w = (e.currentTarget as HTMLElement).clientWidth;
          if (e.clientX - e.currentTarget.getBoundingClientRect().left > w * 0.35) goTo(cur + 1);
          else goTo(cur - 1);
        }}
      >
        {blocks.map((b, k) => {
          const cls = `vb ${b.kind} ${k < cur ? 'past' : k === cur ? 'now' : k === cur + 1 ? 'next' : 'later'}`;
          const ref = (x: HTMLElement | null) => {
            blockEls.current[k] = x;
          };
          if (b.kind === 'h2') return <h2 key={k} ref={ref} className={cls} dangerouslySetInnerHTML={{ __html: b.html }} />;
          if (b.kind === 'h3' || b.kind === 'h4') return <h3 key={k} ref={ref} className={cls} dangerouslySetInnerHTML={{ __html: b.html }} />;
          if (b.kind === 'list') return <div key={k} ref={ref} className={cls} dangerouslySetInnerHTML={{ __html: b.html }} />;
          return <p key={k} ref={ref} className={cls} dangerouslySetInnerHTML={{ __html: b.html }} />;
        })}
        <p className="vb amen-space" />
      </div>
      <nav className="vt-map" aria-label="Teile der Predigt">
        {teile.map((t, k) => (
          <button
            key={`${t}${k}`}
            type="button"
            className={k === curT ? 'on' : k < curT ? 'done' : ''}
            onClick={() => goTo(blocks.findIndex((b) => b.teil === k))}
            title={t}
          >
            {k + 1}
          </button>
        ))}
      </nav>
      {ending && (
        <Sheet title="Predigt beenden?" onClose={() => setEnding(false)}>
          <div className="acts-list">
            <button type="button" className="act-row" onClick={() => void finish(true)}>
              <Icon name="tick" size={22} />
              Beenden und als gehalten sichern
            </button>
            <button type="button" className="act-row" onClick={() => void finish(false)}>
              <Icon name="x" size={22} />
              Nur eine Probe: nichts sichern
            </button>
            <button type="button" className="act-row" onClick={() => setEnding(false)}>
              <Icon name="play" size={22} />
              Weiter predigen
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
