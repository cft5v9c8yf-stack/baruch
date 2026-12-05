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
  kbd: '<rect x="3" y="5" width="18" height="11" rx="2"/><path d="M7 9h1M11 9h1M15 9h1M8 12.5h8M10 19.5l2 1.5 2-1.5"/>',
  indent: '<path d="M10 6h10M10 12h10M10 18h10M4 9l3 3-3 3"/>',
  outdent: '<path d="M10 6h10M10 12h10M10 18h10M7 9l-3 3 3 3"/>',
  edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/><path d="M14 7l3 3"/>',
  text: '<path d="M6 6h12M12 6v13"/>',
  page: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/>',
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

/** The sign of the app in the tab bar: the hand with the golden quill. */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg className="i mark" width={size} height={size} viewBox="4 3 56 56" aria-hidden="true" focusable="false">
      {/* The rings of Henoch's sun, here around the quill: thin and faint, as in Henoch's sign in the bar. */}
      <path className="rings" d="M17 33a12 12 0 0 1 24 0M11 33a18 18 0 0 1 36 0" />
      <path className="quill" d="M27 32C30 21 39 11 54 5C52 19 43 28 29 33Z" />
      <path d="M12 52L47 15" />
      <path className="hand" d="M20.4 43.6C23 40.8 26 37.6 28.9 34.9C32 33 36 33 40 34.2C46 35.8 51.5 38.2 56 40.4L53 57.4C49.5 58.4 46 58.8 43 58.5C38 57.6 34 56 31 54C28.5 52.4 26.6 51.4 24.8 50.6C22.8 49.8 21.6 48.6 21.4 47.2C19.8 46.8 19.4 45 20.4 43.6Z" />
      <path className="finger" d="M21.4 47.2C24.5 44.2 28 40.5 32.6 38.2M27.4 51.6C29.4 50 31.8 49.4 34.6 49.6" />
      <path d="M4 55H24" />
    </svg>
  );
}

/** The app icon, large (first start). Follows the light and the dark design. */
export function AppIcon({ size = 96 }: { size?: number }) {
  return (
    <svg className="app-icon" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Hand mit Feder">
      <rect width="64" height="64" rx="14" fill="var(--ai-bg)" />
      <g stroke="var(--ai-ink)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {/* The rings of Henoch's sun, around the quill. */}
        <path d="M18 34a12 12 0 0 1 24 0M12 34a18 18 0 0 1 36 0M6 34a24 24 0 0 1 48 0" fill="none" stroke="var(--ai-rings)" strokeWidth="1.1" />
        <path d="M28 33C31 21 40 11 55 5C53 19 44 29 30 34Z" fill="var(--ai-gold)" stroke="none" />
        <path d="M13 53L48 16" fill="none" />
        {/* The hand holds the pen: the index finger along it, a curled finger below. Finer than the pen. */}
        <g strokeWidth="1.6">
          <path d="M21.4 44.6C24 41.8 27 38.6 29.9 35.9C33 34 37 34 41 35.2C49 37.6 58 41.5 68 45.5V68C58 63 50 60.5 44 59.5C39 58.6 35 57 32 55C29.5 53.4 27.6 52.4 25.8 51.6C23.8 50.8 22.6 49.6 22.4 48.2C20.8 47.8 20.4 46 21.4 44.6Z" fill="var(--ai-hand)" />
          <path d="M22.4 48.2C25.5 45.2 29 41.5 33.6 39.2M28.4 52.6C30.4 51 32.8 50.4 35.6 50.6" fill="none" />
        </g>
        <path d="M5 56H25" strokeWidth="3" />
      </g>
    </svg>
  );
}
