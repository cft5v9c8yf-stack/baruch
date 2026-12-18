/** Line icons in the stroke of Henoch (1.7), and the sign of the app. */
const P: Record<string, string> = {
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
  back: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  chevd: '<path d="M7 10l5 5 5-5"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  pin: '<path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v8"/>',
  exp: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M12 17v-6M9.5 13.5L12 11l2.5 2.5"/>',
  del: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>',
  down2: '<path d="M12 4v10M8.5 10.5L12 14l3.5-3.5M4.5 15.5V20h15v-4.5"/>',
  sunrise: '<path d="M3 18h18M7 18a5 5 0 0110 0M12 4v6M9.5 7.5L12 10l2.5-2.5"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  bookmark: '<path d="M7 3.5h10v17l-5-3.6-5 3.6z"/>',
  shelf: '<path d="M4 4h4v16H4zM8 4h4v16H8z"/><path d="M13.5 6.2l3.8-1 3.7 13.6-3.8 1z"/>',
  insight: '<path d="M5 4.5h14v15H5z"/><path d="M8.5 9h1.8v2.2c0 1.2-.6 2-1.8 2.6M13 9h1.8v2.2c0 1.2-.6 2-1.8 2.6"/>',
  compose:
    '<path d="M11.5 4.5H6A1.5 1.5 0 0 0 4.5 6v12A1.5 1.5 0 0 0 6 19.5h12a1.5 1.5 0 0 0 1.5-1.5v-5.5"/><path d="M17.6 3.6l2.8 2.8-8.3 8.3-3.6.8.8-3.6z"/>',
  list: '<path d="M10 7h10M10 12h10M10 17h10"/><circle cx="5" cy="7" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17" r="1"/>',
  olist: '<path d="M10 7h10M10 12h10M10 17h10"/><path d="M4 5.5l1.5-1V9M4 15h2.5l-2.5 3h2.6"/>',
  marker: '<path d="M14.5 4.5l5 5-8 8H6.5v-5z"/><path d="M4 20.5h9"/>',
  // the field large (the side panes go) and back
  gross: '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  klein: '<path d="M19 5l-6 6M13 6v5h5M5 19l6-6M11 18v-5H6"/>',
  kbd: '<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M7 9h1M11 9h1M15 9h1M8 12.5h8M10 19.5l2 1.5 2-1.5"/>',
  indent: '<path d="M10 6h10M10 12h10M10 18h10M4 9l3 3-3 3"/>',
  outdent: '<path d="M10 6h10M10 12h10M10 18h10M7 9l-3 3 3 3"/>',
  edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/><path d="M14 7l3 3"/>',
  text: '<path d="M6 6h12M12 6v13"/>',
  page: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>',
  note: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M4.5 8h15M8 12h8M8 15.5h5.5"/>',
  pen: '<path d="M16.5 3.5l4 4L9 19l-5 1.2L5.2 15z"/><path d="M14 6l4 4"/>',
  eraser: '<path d="M8.5 20.5l-4.6-4.6a1.5 1.5 0 010-2.1L13.8 3.9a1.5 1.5 0 012.1 0l4.2 4.2a1.5 1.5 0 010 2.1L10.6 20.5zM8.5 20.5H20M8.8 8.9l6.3 6.3"/>',
  undo: '<path d="M9 7L5 11l4 4"/><path d="M5 11h9.5a4.5 4.5 0 010 9H12"/>',
  redo: '<path d="M15 7l4 4-4 4"/><path d="M19 11H9.5a4.5 4.5 0 000 9H12"/>',
  grid: '<rect x="4" y="3.5" width="16" height="17" rx="1.5"/><path d="M4 9h16M4 14.5h16M9.5 3.5v17M14.5 3.5v17"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>',
  print: '<path d="M7 8V3.5h10V8M7 17H4.5V9.5A1.5 1.5 0 016 8h12a1.5 1.5 0 011.5 1.5V17H17M7 13.5h10V21H7z"/>',
  scan: '<path d="M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.5A1.5 1.5 0 0120 5.5V8M20 16v2.5a1.5 1.5 0 01-1.5 1.5H16M8 20H5.5A1.5 1.5 0 014 18.5V16M8 9h8M8 12h8M8 15h5"/>',
  kern: '<path d="M6 4v16M10 8h9M10 12h9M10 16h6"/>',
  notes: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  save: '<path d="M5.5 4h10.2L19.5 7.8V18.5a1.5 1.5 0 01-1.5 1.5H6a1.5 1.5 0 01-1.5-1.5V5.5A1.5 1.5 0 016 4z"/><path d="M8 4v4.5h7V4M8 20v-6h8v6"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
  timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M10 3.5h4M17.5 7l1.2-1.2"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10.5v-6a1.5 1.5 0 013 0v6M14 10.5v-4a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-.5a6 6 0 01-4.8-2.4L4.3 15.4a1.6 1.6 0 012.4-2.1L8 14.6"/>',
};

export function Icon({ name, size = 24, className }: { name: string; size?: number; className?: string }) {
  return (
    <svg
      className={`i${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: P[name] }}
    />
  );
}

/**
 * The sign of the app in the tab bar: a scroll with the golden quill on it, writing at the end of a line.
 * Above the scroll the rings of Henoch's sun rise as over its horizon, thin and faint as in Henoch's bar.
 */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg className="i mark" width={size} height={size} viewBox="6 6 53 53" aria-hidden="true" focusable="false">
      <path className="rings" d="M18 31a14 14 0 0 1 28 0M24 31a8 8 0 0 1 16 0" />
      <path className="sheet" d="M14 31H50V53H14Z" />
      <path className="lines" d="M19 37.5H44M19 42.5H41M19 47.5H29" />
      <rect className="roll" x="9" y="28.5" width="6" height="27" rx="3" />
      <rect className="roll" x="49" y="28.5" width="6" height="27" rx="3" />
      <path className="quill" d="M37.5 34C40.5 23.5 46.5 15.5 56.5 9C55.8 20 50.2 28.8 40.5 35.5Z" />
      <path d="M31 47.5L53.5 11" />
    </svg>
  );
}

/** The app icon, large (first start): the scroll with the quill. Follows the light and the dark design. */
export function AppIcon({ size = 96 }: { size?: number }) {
  return (
    <svg className="app-icon" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Buchrolle mit Feder">
      <rect width="64" height="64" rx="14" fill="var(--ai-bg)" />
      <g stroke="var(--ai-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {/* The rings of Henoch's sun, rising over the scroll as over a horizon. */}
        <path d="M12 31a20 20 0 0 1 40 0M18 31a14 14 0 0 1 28 0M24 31a8 8 0 0 1 16 0" fill="none" stroke="var(--ai-rings)" strokeWidth="1.1" />
        <path d="M14 31H50V53H14Z" fill="var(--ai-sheet)" />
        <path d="M19 37.5H44M19 42.5H41M19 47.5H29" fill="none" strokeWidth="1.2" opacity="0.4" />
        <rect x="9" y="28.5" width="6" height="27" rx="3" fill="var(--ai-roll)" />
        <rect x="49" y="28.5" width="6" height="27" rx="3" fill="var(--ai-roll)" />
        <path d="M37.5 34C40.5 23.5 46.5 15.5 56.5 9C55.8 20 50.2 28.8 40.5 35.5Z" fill="var(--ai-gold)" stroke="none" />
        <path d="M31 47.5L53.5 11" fill="none" strokeWidth="2.2" />
      </g>
    </svg>
  );
}
