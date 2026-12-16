/**
 * Die Teile einer Predigt im Editor verschieben und einklappen. Ein Teil ist ein Abschnitt (h2)
 * mit allem, was bis zum nächsten Abschnitt folgt; was davor steht, ist der Einstieg und bleibt vorn.
 * Eingeklappt wird nur im Editor: die Klassen „zu“ fallen beim Sichern weg (sanitizeSermon).
 */

/** The Abschnitte at the top level, each with the blocks that belong to it. */
export function abschnitte(root: Element): Element[][] {
  const out: Element[][] = [];
  for (const el of Array.from(root.children)) {
    if (el.tagName === 'H2') out.push([el]);
    else if (out.length) out[out.length - 1].push(el);
  }
  return out;
}

/** Moves the i-th Abschnitt one place up (-1) or down (+1); false when it is at the end already. */
export function moveAbschnitt(root: Element, i: number, step: -1 | 1): boolean {
  const all = abschnitte(root);
  const j = i + step;
  if (!all[i] || !all[j]) return false;
  const [a, b] = step < 0 ? [all[j], all[i]] : [all[i], all[j]];
  // b goes before a: the two change places.
  for (const el of b) root.insertBefore(el, a[0]);
  return true;
}

/** Folds the i-th Abschnitt (its heading stays) or opens it again. */
export function setZu(root: Element, i: number, zu: boolean): void {
  const teil = abschnitte(root)[i];
  if (!teil) return;
  const [h, ...rest] = teil;
  h.classList.toggle('zu', zu);
  for (const el of rest) el.classList.toggle('zu-b', zu);
}

/**
 * Which Abschnitte are folded. Writing into a folded part (Enter after its heading) opens it,
 * so nothing is ever typed out of sight.
 */
export function zuFlags(root: Element): boolean[] {
  return abschnitte(root).map(([h, ...rest]) => {
    let zu = h.classList.contains('zu');
    if (zu && rest.some((el) => !el.classList.contains('zu-b'))) {
      zu = false;
      h.classList.remove('zu');
    }
    for (const el of rest) el.classList.toggle('zu-b', zu);
    return zu;
  });
}
