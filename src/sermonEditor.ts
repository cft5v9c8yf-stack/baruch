/**
 * The building blocks of a sermon on the contenteditable body, on top of editor.ts:
 * Abschnitt (h2), Unterpunkt (h3), Anwendung (h4), Text (p), Leitsatz (p.leit), Kernsatz (p.kern).
 */
import { closestIn, currentQuote, exec, liftFromQuote, selRange, topBlock } from './editor';

export type SermonBlock = 'h2' | 'h3' | 'h4' | 'p' | 'leit' | 'kern' | 'quote' | 'ul' | 'ol';

export function sermonBlockAt(root: HTMLElement): SermonBlock {
  const r = selRange(root);
  if (!r) return 'p';
  const n = r.startContainer;
  if (closestIn(n, root, (e) => e.tagName === 'BLOCKQUOTE')) return 'quote';
  if (closestIn(n, root, (e) => e.tagName === 'UL')) return 'ul';
  if (closestIn(n, root, (e) => e.tagName === 'OL')) return 'ol';
  const top = topBlock(n, root);
  if (!top) return 'p';
  const t = top.tagName.toLowerCase();
  if (t === 'h2' || t === 'h3' || t === 'h4') return t;
  if (top.classList.contains('leit')) return 'leit';
  if (top.classList.contains('kern')) return 'kern';
  return 'p';
}

function restore(at: { sc: Node; so: number; ec: Node; eo: number } | null, root: HTMLElement): void {
  if (!at || !root.contains(at.sc) || !root.contains(at.ec)) return;
  try {
    const r = document.createRange();
    r.setStart(at.sc, at.so);
    r.setEnd(at.ec, at.eo);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  } catch {
    // the old place is gone
  }
}

/** Sets the block the caret is in; setting the kind it already is makes it plain text again. */
export function setSermonBlock(root: HTMLElement, kind: 'h2' | 'h3' | 'h4' | 'p' | 'leit' | 'kern'): void {
  if (currentQuote(root)) liftFromQuote(root);
  const r = selRange(root);
  if (!r) return;
  const top = topBlock(r.startContainer, root);
  if (!top || top.tagName === 'UL' || top.tagName === 'OL') {
    exec('formatBlock', kind.startsWith('h') ? kind.toUpperCase() : 'P');
    return;
  }
  const now = sermonBlockAt(root);
  const target = now === kind ? 'p' : kind;
  const at = { sc: r.startContainer, so: r.startOffset, ec: r.endContainer, eo: r.endOffset };
  const el = document.createElement(target.startsWith('h') ? target : 'p');
  if (target === 'leit' || target === 'kern') el.className = target;
  while (top.firstChild) el.appendChild(top.firstChild);
  if (!el.firstChild) el.innerHTML = '<br>';
  top.replaceWith(el);
  restore(at, root);
  if (!selRange(root)) {
    const rr = document.createRange();
    rr.selectNodeContents(el);
    rr.collapse(false);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(rr);
  }
}

/**
 * Enter at the end of a heading, a Leitsatz or a Kernsatz goes on in plain text
 * (the browser would carry the style on). Returns true when it did.
 */
export function plainAfterBlock(root: HTMLElement): boolean {
  const r = selRange(root);
  if (!r || !r.collapsed) return false;
  const top = topBlock(r.startContainer, root);
  if (!top) return false;
  const styled = ['H2', 'H3', 'H4'].includes(top.tagName) || (top.tagName === 'P' && (top.classList.contains('leit') || top.classList.contains('kern')));
  if (!styled) return false;
  const tail = document.createRange();
  tail.setStart(r.startContainer, r.startOffset);
  tail.setEndAfter(top.lastChild ?? top);
  if (tail.toString().replace(/​/g, '').trim()) return false;
  const p = document.createElement('p');
  p.innerHTML = '<br>';
  top.after(p);
  const c = document.createRange();
  c.setStart(p, 0);
  c.collapse(true);
  window.getSelection()?.removeAllRanges();
  window.getSelection()?.addRange(c);
  return true;
}

/**
 * Puts blocks of the notes sheet (already sanitized HTML) into the text: before or after the
 * given block, or after the block of the place given, or at the end. An empty line there is filled.
 */
export function insertBlocks(root: HTMLElement, html: string, at: { range?: Range | null; block?: Element | null; before?: boolean }): void {
  const t = document.createElement('template');
  t.innerHTML = html;
  const nodes = Array.from(t.content.children) as HTMLElement[];
  if (!nodes.length) return;
  const top = at.block && at.block.parentElement === root ? (at.block as HTMLElement) : at.range && root.contains(at.range.startContainer) ? topBlock(at.range.startContainer, root) : null;
  const empty = top && top.tagName === 'P' && !top.className && !top.textContent?.replace(/​/g, '').trim();
  if (top && empty) top.replaceWith(...nodes);
  else if (top && at.before) top.before(...nodes);
  else if (top) top.after(...nodes);
  else root.append(...nodes);
  const last = nodes[nodes.length - 1];
  const r = document.createRange();
  r.selectNodeContents(last);
  r.collapse(false);
  window.getSelection()?.removeAllRanges();
  window.getSelection()?.addRange(r);
  last.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
}
