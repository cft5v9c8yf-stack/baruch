/**
 * The operations of the writing page on its contenteditable body. Inline styles
 * that browsers do well (bold, italic, underline, lists, headings) go through
 * execCommand; the gold marker, Bible references and the quote block are done
 * here by hand, so they produce exactly the elements sanitize() keeps.
 */

export const EMPTY_BODY = '<p><br></p>';

export function selRange(root: HTMLElement): Range | null {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0);
  return root.contains(r.commonAncestorContainer) ? r : null;
}

export function closestIn(node: Node | null, root: HTMLElement, test: (el: Element) => boolean): Element | null {
  let n: Node | null = node;
  while (n && n !== root) {
    if (n.nodeType === Node.ELEMENT_NODE && test(n as Element)) return n as Element;
    n = n.parentNode;
  }
  return null;
}

/** The child of the body the caret is in (a paragraph, heading, list or quote). */
export function topBlock(node: Node | null, root: HTMLElement): HTMLElement | null {
  let n: Node | null = node;
  while (n && n.parentNode !== root) n = n.parentNode;
  return n && n.nodeType === Node.ELEMENT_NODE ? (n as HTMLElement) : null;
}

function placeCaret(node: Node, offset: number): void {
  const r = document.createRange();
  r.setStart(node, offset);
  r.collapse(true);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
}

function caretInto(el: Element): void {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.collapse(false);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(r);
}

function unwrap(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

/** The text nodes the range touches, split so that each lies wholly inside it. */
function textNodesIn(range: Range): Text[] {
  const root = range.commonAncestorContainer;
  const nodes: Text[] = [];
  if (root.nodeType === Node.TEXT_NODE) nodes.push(root as Text);
  else {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (range.intersectsNode(n)) nodes.push(n as Text);
  }
  const out: Text[] = [];
  for (let t of nodes) {
    if (t === range.endContainer && range.endOffset < t.length) t.splitText(range.endOffset);
    if (t === range.startContainer && range.startOffset > 0) {
      t = t.splitText(range.startOffset);
    }
    if (t.textContent) out.push(t);
  }
  return out;
}

/**
 * Wraps the selected text in an inline element (mark, span.bib), or takes the
 * wrapping away when the selection lies in one already.
 */
export function toggleInline(root: HTMLElement, make: () => HTMLElement, is: (el: Element) => boolean): void {
  const r = selRange(root);
  if (!r) return;
  const inside = closestIn(r.commonAncestorContainer, root, is);
  if (inside) {
    unwrap(inside);
    root.normalize();
    return;
  }
  if (r.collapsed) return;
  const texts = textNodesIn(r);
  if (!texts.length) return;
  // splitText may have moved the selection; it is set over the wrapped nodes afterwards.
  const wrapped: HTMLElement[] = [];
  for (const t of texts) {
    if (closestIn(t, root, is)) continue;
    const el = make();
    t.parentNode!.insertBefore(el, t);
    el.appendChild(t);
    wrapped.push(el);
  }
  if (wrapped.length) {
    const nr = document.createRange();
    nr.setStartBefore(wrapped[0]);
    nr.setEndAfter(wrapped[wrapped.length - 1]);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(nr);
  }
}

export const isMark = (el: Element) => el.tagName === 'MARK';
export const isBib = (el: Element) => el.tagName === 'SPAN' && el.classList.contains('bib');

export function toggleMark(root: HTMLElement): void {
  toggleInline(root, () => document.createElement('mark'), isMark);
}

/**
 * Bible reference: with a selection it is marked gold; with only the caret a
 * gold place opens and what is typed goes into it; inside one, the caret steps out.
 */
export function toggleBible(root: HTMLElement): void {
  const r = selRange(root);
  if (!r) return;
  const inside = closestIn(r.commonAncestorContainer, root, isBib);
  if (r.collapsed) {
    if (inside) {
      // Step out: a space after the reference, the caret behind it.
      const space = document.createTextNode(' ');
      inside.parentNode!.insertBefore(space, inside.nextSibling);
      placeCaret(space, 1);
      if (!inside.textContent?.replace(/​/g, '').trim()) inside.remove();
      return;
    }
    const span = document.createElement('span');
    span.className = 'bib';
    const z = document.createTextNode('​');
    span.appendChild(z);
    r.insertNode(span);
    placeCaret(z, 1);
    return;
  }
  toggleInline(
    root,
    () => {
      const s = document.createElement('span');
      s.className = 'bib';
      return s;
    },
    isBib,
  );
}

/** Puts the block the caret is in into a quote from the book, or takes it out again. */
export function toggleQuote(root: HTMLElement): HTMLElement | null {
  const r = selRange(root);
  if (!r) return null;
  const sc = r.startContainer;
  const so = r.startOffset;
  const bq = closestIn(sc, root, (e) => e.tagName === 'BLOCKQUOTE');
  if (bq) {
    // Out of the quote: its lines become paragraphs.
    const kids = Array.from(bq.childNodes);
    const frag = document.createDocumentFragment();
    let loose: HTMLParagraphElement | null = null;
    for (const k of kids) {
      if (k.nodeType === Node.ELEMENT_NODE && ['P', 'DIV', 'H3', 'UL', 'OL'].includes((k as Element).tagName)) {
        loose = null;
        frag.appendChild(k);
      } else {
        if (!loose) frag.appendChild((loose = document.createElement('p')));
        loose.appendChild(k);
      }
    }
    bq.replaceWith(frag);
    if (root.contains(sc)) placeCaret(sc, Math.min(so, sc.nodeType === Node.TEXT_NODE ? (sc as Text).length : sc.childNodes.length));
    return null;
  }
  const top = topBlock(sc, root);
  const quote = document.createElement('blockquote');
  quote.setAttribute('data-page', '');
  if (!top) {
    quote.innerHTML = EMPTY_BODY;
    root.appendChild(quote);
    caretInto(quote.firstChild as Element);
    return quote;
  }
  let block: HTMLElement = top;
  if (top.tagName === 'H3' || top.tagName === 'DIV') {
    const p = document.createElement('p');
    while (top.firstChild) p.appendChild(top.firstChild);
    top.replaceWith(p);
    block = p;
  }
  block.replaceWith(quote);
  quote.appendChild(block);
  // A line to go on writing after the quote.
  if (!quote.nextSibling) {
    const after = document.createElement('p');
    after.innerHTML = '<br>';
    quote.after(after);
  }
  if (root.contains(sc)) placeCaret(sc, Math.min(so, sc.nodeType === Node.TEXT_NODE ? (sc as Text).length : sc.childNodes.length));
  else caretInto(block);
  return quote;
}

/** Enter on an empty last line of a quote leaves the quote. Returns true when it did. */
export function leaveQuoteOnEnter(root: HTMLElement): boolean {
  const r = selRange(root);
  if (!r || !r.collapsed) return false;
  const bq = closestIn(r.startContainer, root, (e) => e.tagName === 'BLOCKQUOTE');
  if (!bq) return false;
  let line = closestIn(r.startContainer, root, (e) => e.parentNode === bq);
  if (!line || line.textContent?.replace(/​/g, '').trim()) return false;
  if (line !== bq.lastElementChild) return false;
  line.remove();
  if (!bq.textContent?.trim()) {
    const p = document.createElement('p');
    p.innerHTML = '<br>';
    bq.replaceWith(p);
    caretInto(p);
    return true;
  }
  let next = bq.nextElementSibling;
  if (!next || next.textContent?.trim()) {
    const p = document.createElement('p');
    p.innerHTML = '<br>';
    bq.after(p);
    next = p;
  }
  line = next;
  placeCaret(line, 0);
  return true;
}

/** The quote the caret is in, if any. */
export function currentQuote(root: HTMLElement): HTMLElement | null {
  const r = selRange(root);
  return r ? (closestIn(r.startContainer, root, (e) => e.tagName === 'BLOCKQUOTE') as HTMLElement | null) : null;
}

export type BlockKind = 'p' | 'h3' | 'quote' | 'ul' | 'ol';

export interface Formats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  mark: boolean;
  bib: boolean;
  block: BlockKind;
}

export const NO_FORMATS: Formats = { bold: false, italic: false, underline: false, mark: false, bib: false, block: 'p' };

/** What applies where the caret is: shown gold-edged in the bar and the panel. */
export function formatsAt(root: HTMLElement): Formats {
  const r = selRange(root);
  if (!r) return NO_FORMATS;
  const n = r.startContainer;
  const has = (t: (e: Element) => boolean) => !!closestIn(n, root, t);
  const q = (cmd: string) => {
    try {
      return document.queryCommandState(cmd);
    } catch {
      return false;
    }
  };
  let block: BlockKind = 'p';
  if (has((e) => e.tagName === 'BLOCKQUOTE')) block = 'quote';
  else if (has((e) => e.tagName === 'UL')) block = 'ul';
  else if (has((e) => e.tagName === 'OL')) block = 'ol';
  else if (has((e) => e.tagName === 'H3')) block = 'h3';
  return {
    bold: q('bold') || has((e) => e.tagName === 'B' || e.tagName === 'STRONG'),
    italic: q('italic') || has((e) => e.tagName === 'I' || e.tagName === 'EM'),
    underline: q('underline') || has((e) => e.tagName === 'U'),
    mark: has(isMark),
    bib: has(isBib),
    block,
  };
}

export function exec(cmd: string, value?: string): void {
  try {
    document.execCommand(cmd, false, value);
  } catch {
    // An old browser without the command: nothing happens.
  }
}

/**
 * Takes the line the caret is in out of its quote: the lines before it stay a
 * quote (with the page), the lines after it become a quote of their own.
 */
export function liftFromQuote(root: HTMLElement): void {
  const r = selRange(root);
  if (!r) return;
  const bq = closestIn(r.startContainer, root, (e) => e.tagName === 'BLOCKQUOTE') as HTMLElement | null;
  if (!bq) return;
  const line = closestIn(r.startContainer, root, (e) => e.parentNode === bq);
  if (!line || bq.children.length <= 1 || !(line instanceof HTMLElement) || line.tagName !== 'P') {
    toggleQuote(root);
    return;
  }
  const sc = r.startContainer;
  const so = r.startOffset;
  const rest = Array.from(bq.children).slice(Array.from(bq.children).indexOf(line) + 1);
  bq.after(line);
  if (rest.length) {
    const tail = document.createElement('blockquote');
    tail.setAttribute('data-page', '');
    rest.forEach((x) => tail.appendChild(x));
    line.after(tail);
  }
  if (!bq.textContent?.trim()) bq.remove();
  placeCaret(sc, so);
}

/** Heading or plain text for the block the caret is in. */
export function setBlock(root: HTMLElement, kind: 'p' | 'h3'): void {
  if (currentQuote(root)) liftFromQuote(root);
  exec('formatBlock', kind === 'h3' ? 'H3' : 'P');
}

/** Enter at the end of a heading goes on in plain text. Returns true when it did. */
export function plainAfterHeading(root: HTMLElement): boolean {
  const r = selRange(root);
  if (!r || !r.collapsed) return false;
  const h = closestIn(r.startContainer, root, (e) => e.tagName === 'H3');
  if (!h) return false;
  const tail = document.createRange();
  tail.setStart(r.startContainer, r.startOffset);
  tail.setEndAfter(h.lastChild ?? h);
  if (tail.toString().trim()) return false;
  const p = document.createElement('p');
  p.innerHTML = '<br>';
  h.after(p);
  placeCaret(p, 0);
  return true;
}

/** Nothing written in the body (only empty lines). */
export function bodyIsEmpty(root: HTMLElement): boolean {
  return !root.textContent?.replace(/​/g, '').trim() && !root.querySelector('blockquote');
}

const BLOCKS = new Set(['P', 'DIV', 'H3', 'UL', 'OL', 'BLOCKQUOTE']);

/** Keeps the selection across moving nodes about (moved nodes keep their identity). */
function keepSelection(root: HTMLElement, fn: () => void): void {
  const r = selRange(root);
  const at = r ? { sc: r.startContainer, so: r.startOffset, ec: r.endContainer, eo: r.endOffset } : null;
  fn();
  if (at && root.contains(at.sc) && root.contains(at.ec)) {
    const n = document.createRange();
    try {
      n.setStart(at.sc, at.so);
      n.setEnd(at.ec, at.eo);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(n);
    } catch {
      // the old place is gone: leave the caret where the browser put it
    }
  }
}

/**
 * Repairs what browsers sometimes make: a list or quote inside a paragraph.
 * The paragraph is opened up; loose text around the block becomes a paragraph of its own.
 */
export function normalizeBlocks(root: HTMLElement): void {
  const bad = Array.from(root.querySelectorAll('p, h3')).filter((p) =>
    Array.from(p.children).some((c) => BLOCKS.has(c.tagName)),
  );
  if (!bad.length) return;
  keepSelection(root, () => {
    for (const p of bad) {
      const parent = p.parentNode!;
      let loose: HTMLElement | null = null;
      for (const k of Array.from(p.childNodes)) {
        if (k.nodeType === Node.ELEMENT_NODE && BLOCKS.has((k as Element).tagName)) {
          loose = null;
          parent.insertBefore(k, p);
        } else if (k.nodeType === Node.TEXT_NODE && !k.textContent?.trim() && !loose) {
          p.removeChild(k);
        } else {
          if (!loose) {
            loose = document.createElement(p.tagName.toLowerCase());
            parent.insertBefore(loose, p);
          }
          loose.appendChild(k);
        }
      }
      p.remove();
    }
  });
}

/**
 * After Enter the browser carries the gold marker and a Bible reference into
 * the new line; a new line starts plain.
 */
export function plainNewLine(root: HTMLElement): void {
  const r = selRange(root);
  if (!r || !r.collapsed) return;
  const line = closestIn(r.startContainer, root, (e) => ['P', 'LI', 'H3', 'DIV'].includes(e.tagName));
  if (!line || line.textContent?.replace(/\u200B/g, '').trim()) return;
  if (!line.querySelector('mark, span.bib')) return;
  line.innerHTML = '<br>';
  placeCaret(line, 0);
}
