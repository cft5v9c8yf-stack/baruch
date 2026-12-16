import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { db, setGehalten, setProbe, useLive } from '../db';
import { dienstName, fmtMinSec, minutesFor, sermonWords, talkBlocks } from '../prediger';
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
 * Preaching from the tablet, or rehearsing: the whole sermon in large type, the paragraph you
 * are at bright, what is said dim. A tap on the right (or a pedal, an arrow key) goes on, on the
 * left back. At the top a timer runs, the time the words take beside it; no plan to keep to.
 * A rehearsal can be paused (a tap on the timer) and its time is kept on the service.
 */
export function Vortrag({ id }: { id: string }) {
  const d = useLive(() => db.dienste.get(id), [id]);
  const [prefs, setPrefsState] = useState(loadPrefs);
  const [phase, setPhase] = useState<'start' | 'talk'>('start');
  const [probe, setProbeMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [cur, setCur] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [ending, setEnding] = useState(false);
  const started = useRef(0);
  /** Seconds before the last pause; since when it runs again (0 while paused). */
  const acc = useRef(0);
  const since = useRef(0);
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

  const goTo = useCallback(
    (k: number) => {
      const n = Math.max(0, Math.min(blocks.length - 1, k));
      setCur(n);
    },
    [blocks],
  );

  // The paragraph you are at stands in the upper third.
  useEffect(() => {
    if (phase !== 'talk') return;
    const el = blockEls.current[cur];
    const box = pane.current;
    if (!el || !box) return;
    box.scrollTo?.({ top: el.offsetTop - box.clientHeight * 0.28, behavior: 'smooth' });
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

  const words = sermonWords(d.html);
  const est = minutesFor(words);
  const elapsed = () => acc.current + (since.current ? (Date.now() - since.current) / 1000 : 0);

  const begin = (asProbe: boolean) => {
    started.current = Date.now();
    since.current = started.current;
    acc.current = 0;
    setProbeMode(asProbe);
    setPaused(false);
    setCur(0);
    setPhase('talk');
  };

  const pause = () => {
    if (!probe) return;
    if (since.current) {
      acc.current = elapsed();
      since.current = 0;
      setPaused(true);
    } else {
      since.current = Date.now();
      setPaused(false);
    }
  };

  const finish = async (keep: boolean) => {
    const sek = Math.round(elapsed());
    if (keep && started.current) {
      if (probe) await setProbe(d.id, { at: new Date(started.current).toISOString(), sek });
      else await setGehalten(d.id, { at: new Date(started.current).toISOString(), sek });
    }
    go(`/dienst/${d.id}`, true);
  };

  if (phase === 'start') {
    return (
      <div className={`vt vt-start ${prefs.theme}`}>
        <button type="button" className="ibtn vt-x" aria-label="Zurück" onClick={() => back(`/dienst/${d.id}`)}>
          <Icon name="x" />
        </button>
        <div className="vt-card">
          <p className="vt-kicker">Vortragen</p>
          <h1>{dienstName(d)}</h1>
          {d.text && <p className="bible-ref">{d.text}</p>}
          {d.kern?.trim() && <p className="vt-kern">{d.kern.trim()}</p>}
          <p className="vt-plan">
            {words.toLocaleString('de')} Wörter · geschätzt {est} Min.
            {d.probe && <> · zuletzt geprobt {fmtMinSec(d.probe.sek)}</>}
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
          <div className="vt-go">
            <button type="button" className="btn" onClick={() => begin(true)} disabled={!blocks.length}>
              <Icon name="timer" size={20} /> Probe
            </button>
            <button type="button" className="btn primary" onClick={() => begin(false)} disabled={!blocks.length}>
              <Icon name="play" size={20} /> Predigen
            </button>
          </div>
          <p className="vt-hint">Bei der Probe läuft eine Uhr mit; ein Tipp auf die Uhr hält sie an. Am Ende steht die geprobte Zeit neben der geschätzten.</p>
        </div>
      </div>
    );
  }

  const el = elapsed();
  const curT = blocks[cur]?.teil ?? 0;

  return (
    <div className={`vt ${prefs.theme}`} style={{ ['--vt-size' as string]: `${prefs.size}px` }}>
      <header className="vt-bar">
        <button type="button" className="vt-end" onClick={() => setEnding(true)}>
          Beenden
        </button>
        <span className="vt-title">
          {probe && <span className="vt-probe">Probe</span>}
          {dienstName(d)}
        </span>
        <span className="vt-time">
          <button
            type="button"
            className={`vt-el${paused ? ' paused' : ''}`}
            aria-label={probe ? (paused ? 'Uhr weiterlaufen lassen' : 'Uhr anhalten') : 'Vergangene Zeit'}
            onClick={pause}
            disabled={!probe}
          >
            {paused ? 'Pause ' : ''}
            {fmtMinSec(el)}
          </button>
          <span className="vt-est">geschätzt {est} Min.</span>
          <b className="vt-clock">{clock(now)}</b>
        </span>
      </header>
      <p className="vt-sub">
        <span>
          {teile[curT]} · Teil {curT + 1} von {teile.length}
        </span>
        <span>{!awake && 'Bildschirm kann ausgehen'}</span>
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
        <Sheet title={probe ? 'Probe beenden?' : 'Predigt beenden?'} onClose={() => setEnding(false)}>
          <p className="vt-result">
            <b>{fmtMinSec(el)}</b> {probe ? 'geprobt' : 'gepredigt'} · geschätzt {est} Min.
          </p>
          <div className="acts-list">
            <button type="button" className="act-row" onClick={() => void finish(true)}>
              <Icon name="tick" size={22} />
              {probe ? 'Probe sichern' : 'Beenden und als gehalten sichern'}
            </button>
            <button type="button" className="act-row" onClick={() => void finish(false)}>
              <Icon name="x" size={22} />
              {probe ? 'Beenden, nichts sichern' : 'Beenden, nicht als gehalten sichern'}
            </button>
            <button type="button" className="act-row" onClick={() => setEnding(false)}>
              <Icon name="play" size={22} />
              {probe ? 'Weiter proben' : 'Weiter predigen'}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
