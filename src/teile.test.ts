import { describe, expect, it } from 'vitest';
import { sanitizeSermon } from './prediger';
import { abschnitte, moveAbschnitt, setZu, zuFlags } from './teile';

const root = (html: string) => {
  const d = document.createElement('div');
  d.innerHTML = html;
  return d;
};
const text = (d: Element) => Array.from(d.children, (c) => c.textContent).join('|');
const SERMON = '<p>Einstieg</p><h2>A</h2><p>a1</p><p>a2</p><h2>B</h2><p>b1</p><h2>C</h2>';

describe('Teile der Predigt', () => {
  it('group each Abschnitt with what follows; the Einstieg stays out', () => {
    expect(abschnitte(root(SERMON)).map((t) => t.length)).toEqual([3, 2, 1]);
  });

  it('move a part with all its text, the Einstieg stays first', () => {
    const d = root(SERMON);
    expect(moveAbschnitt(d, 0, 1)).toBe(true);
    expect(text(d)).toBe('Einstieg|B|b1|A|a1|a2|C');
    expect(moveAbschnitt(d, 2, -1)).toBe(true);
    expect(text(d)).toBe('Einstieg|B|b1|C|A|a1|a2');
    expect(moveAbschnitt(d, 0, -1)).toBe(false);
    expect(moveAbschnitt(d, 2, 1)).toBe(false);
  });

  it('fold to the heading, move folded, and leave no trace in what is saved', () => {
    const d = root(SERMON);
    setZu(d, 0, true);
    expect(zuFlags(d)).toEqual([true, false, false]);
    expect(d.querySelectorAll('.zu-b').length).toBe(2);
    moveAbschnitt(d, 0, 1);
    expect(zuFlags(d)).toEqual([false, true, false]);
    expect(sanitizeSermon(d.innerHTML)).toBe('<p>Einstieg</p><h2>B</h2><p>b1</p><h2>A</h2><p>a1</p><p>a2</p><h2>C</h2>');
    const neu = document.createElement('p');
    neu.textContent = 'a3';
    d.querySelector('h2.zu')!.after(neu);
    // Written into the folded part: it opens.
    expect(zuFlags(d)).toEqual([false, false, false]);
    expect(d.querySelector('.zu, .zu-b')).toBeNull();
  });

  it('keep Leitsatz and Kernsatz when a folded part is saved', () => {
    const d = root('<h2>A</h2><p class="kern">K</p><p class="leit">L</p>');
    setZu(d, 0, true);
    expect(sanitizeSermon(d.innerHTML)).toBe('<h2>A</h2><p class="kern">K</p><p class="leit">L</p>');
  });
});
