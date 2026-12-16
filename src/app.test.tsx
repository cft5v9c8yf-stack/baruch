import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { addBook, addDienst, addReihe, saveNotizbuch, db, deleteBook, deleteDienst, emptyDienst, exportBackup, importBackup, saveInsight, saveNotizen, saveSermon, setPinned, setProbe, setStatus, updateDienst } from './db';

beforeEach(async () => {
  await db.books.clear();
  await db.insights.clear();
  await db.dienste.clear();
  await db.reihen.clear();
  await db.notizbuch.clear();
  localStorage.clear();
  location.hash = '';
});
afterEach(() => cleanup());

describe('data', () => {
  it('keeps the handwriting when only the text is saved, and checks it from a backup', async () => {
    const b = await addBook({ title: 'A', author: '', status: 'reading', note: '' });
    const ink = { paper: 'karo' as const, sheets: [{ strokes: [{ tool: 'pen' as const, color: 'tinte', size: 0.6, pts: [1, 1, 0.5] }] }, { strokes: [] }] };
    const i = await saveInsight({ bookId: b.id, title: '', html: '', ink });
    expect((await db.insights.get(i.id))?.ink?.sheets).toHaveLength(1);
    await saveInsight({ id: i.id, bookId: b.id, title: 'x', html: '' });
    expect((await db.insights.get(i.id))?.ink).toBeTruthy();
    await saveInsight({ id: i.id, bookId: b.id, title: 'x', html: '', ink: undefined });
    expect((await db.insights.get(i.id))?.ink).toBeUndefined();
    const backup = await exportBackup();
    backup.insights[0] = { ...backup.insights[0], updatedAt: '2999-01-01', ink: { paper: 'punkt', sheets: [{ strokes: [{ bad: 1 }] }] } as never };
    await importBackup(backup);
    expect((await db.insights.get(i.id))?.ink).toBeUndefined();
  });

  it('notes when a book was read, and forgets it when taken back', async () => {
    const b = await addBook({ title: 'Nachfolge', author: 'Bonhoeffer', status: 'reading', note: '' });
    await setStatus(b.id, 'read');
    expect((await db.books.get(b.id))?.finishedAt).toBeTruthy();
    await setStatus(b.id, 'wish');
    expect((await db.books.get(b.id))?.finishedAt).toBeUndefined();
  });

  it('deletes a book with its insights', async () => {
    const b = await addBook({ title: 'A', author: '', status: 'reading', note: '' });
    await saveInsight({ bookId: b.id, title: 'x', html: '<p>y</p>' });
    await deleteBook(b.id);
    expect(await db.insights.count()).toBe(0);
  });

  it('restores a backup without losing what is newer here', async () => {
    const b = await addBook({ title: 'A', author: '', status: 'reading', note: '' });
    const i = await saveInsight({ bookId: b.id, title: 'alt', html: '<p>y</p>' });
    const backup = await exportBackup();
    await saveInsight({ id: i.id, bookId: b.id, title: 'neu', html: '<p>y</p>' });
    await importBackup(backup);
    expect((await db.insights.get(i.id))?.title).toBe('neu');
    await db.insights.clear();
    expect(await importBackup(backup)).toEqual({ books: 0, insights: 1 });
  });
});

describe('the app', () => {
  it('asks for the first book, and Heute fills', async () => {
    render(<App />);
    expect(await screen.findByText('Was liest du gerade?')).toBeTruthy();
    fireEvent.click(screen.getByText('Erstes Buch anlegen'));
    fireEvent.change(screen.getByLabelText('Titel'), { target: { value: 'Gemeinsames Leben' } });
    fireEvent.change(screen.getByLabelText('Autor'), { target: { value: 'Dietrich Bonhoeffer' } });
    await act(async () => {
      fireEvent.click(screen.getByText('Buch anlegen'));
    });
    await waitFor(() => expect(location.hash).toMatch(/^#\/buch\//));
    expect(await screen.findByText('Erkenntnis zu diesem Buch')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Gemeinsames Leben' })).toBeTruthy();
  });

  it('shows on Heute what is read, pinned and on the Merkliste, and has no write button there', async () => {
    const a = await addBook({ title: 'Gemeinsames Leben', author: 'Bonhoeffer', status: 'reading', note: '' });
    await addBook({ title: 'Wahres Christentum', author: 'Arndt', status: 'wish', note: 'Empfohlen von Thomas' });
    const i = await saveInsight({
      bookId: a.id,
      title: 'Das Wunschbild',
      html: '<blockquote data-page="26"><p>Wer seinen Traum …</p></blockquote>',
    });
    await setPinned(i.id, true);
    render(<App />);
    expect(await screen.findByText('Zuletzt S. 26, heute')).toBeTruthy();
    expect(screen.getByText('Wer seinen Traum …')).toBeTruthy();
    expect(screen.getByText('Empfohlen von Thomas')).toBeTruthy();
    expect(screen.queryByText('Erkenntnis festhalten')).toBeNull();
    expect(screen.getByLabelText('Erkenntnis aufschreiben')).toBeTruthy();
  });

  it('shows on Heute the newest insights that are not pinned, and the year in the date', async () => {
    const a = await addBook({ title: 'Gemeinsames Leben', author: 'Bonhoeffer', status: 'reading', note: '' });
    await saveInsight({ bookId: a.id, title: 'Dienst', html: '<p>Der erste Dienst ist das Hören.</p>' });
    const p = await saveInsight({ bookId: a.id, title: 'Angeheftet', html: '<p>Schon oben.</p>' });
    await setPinned(p.id, true);
    await saveInsight({ bookId: a.id, title: '', html: '<p></p>' });
    render(<App />);
    expect(await screen.findByText('Zuletzt festgehalten')).toBeTruthy();
    expect(screen.getByText('Dienst')).toBeTruthy();
    expect(screen.getAllByText('Angeheftet', { selector: '.qc-title' })).toHaveLength(1);
    expect(screen.queryByText('Ohne Titel')).toBeNull();
    expect(screen.getByText(new RegExp(`${new Date().getFullYear()}$`))).toBeTruthy();
  });

  it('searches the insights', async () => {
    const a = await addBook({ title: 'Gemeinsames Leben', author: '', status: 'reading', note: '' });
    await saveInsight({ bookId: a.id, title: 'Geschenk', html: '<p>Gemeinschaft ist Geschenk</p>' });
    await saveInsight({ bookId: a.id, title: 'Anderes', html: '<p>Nichts davon</p>' });
    location.hash = '#/erkenntnisse';
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Erkenntnisse durchsuchen'), { target: { value: 'geschenk' } });
    expect(await screen.findByText('1 Erkenntnis')).toBeTruthy();
  });
});

describe('the tab bar', () => {
  it('has five places with Heute in the middle, as in Henoch, and the Merkliste while the Prediger is off', async () => {
    render(<App />);
    const tabs = (await screen.findByRole('navigation', { name: 'Bereiche' })).querySelectorAll('a');
    expect(Array.from(tabs).map((a) => a.textContent)).toEqual(['Bücher', 'Erkenntnisse', 'Heute', 'Merkliste', 'Mehr']);
  });

  it('has the Merkliste in its own place, and Bücher without it', async () => {
    await addBook({ title: 'Wahres Christentum', author: 'Arndt', status: 'wish', note: 'Empfohlen von Thomas' });
    await addBook({ title: 'Nachfolge', author: 'Bonhoeffer', status: 'reading', note: '' });
    location.hash = '#/merkliste';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Merkliste' })).toBeTruthy();
    expect(screen.getByText('Empfohlen von Thomas')).toBeTruthy();
    cleanup();
    location.hash = '#/buecher';
    render(<App />);
    expect(await screen.findByText('Nachfolge')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Merkliste' })).toBeNull();
  });

  it('brings the Dienste into the bar when the Prediger is switched on under Mehr, and takes them away again', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 1,46–55' });
    location.hash = '#/mehr';
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Prediger/ }));
    fireEvent.click(screen.getByRole('switch', { name: /Prediger einschalten/ }));
    const nav = screen.getByRole('navigation', { name: 'Bereiche' });
    await waitFor(() => expect(Array.from(nav.querySelectorAll('a')).map((a) => a.textContent)).toEqual(['Bücher', 'Erkenntnisse', 'Heute', 'Dienste', 'Mehr']));
    fireEvent.click(screen.getByRole('switch', { name: /Prediger einschalten/ }));
    await waitFor(() => expect(Array.from(nav.querySelectorAll('a')).map((a) => a.textContent)).toContain('Merkliste'));
    // Off, its pages are not there; the services stay saved.
    cleanup();
    location.hash = `#/dienst/${d.id}`;
    render(<App />);
    expect(await screen.findByText(/Was liest du gerade/)).toBeTruthy();
    expect(await db.dienste.count()).toBe(1);
  });
});

describe('the preacher, switched on', () => {
  beforeEach(() => localStorage.setItem('hl:prediger', '1'));

  it('has Dienste in the bar and the Merkliste under Bücher', async () => {
    await addBook({ title: 'Wahres Christentum', author: 'Arndt', status: 'wish', note: 'Empfohlen von Thomas' });
    await addBook({ title: 'Nachfolge', author: 'Bonhoeffer', status: 'reading', note: '' });
    location.hash = '#/buecher';
    render(<App />);
    const tabs = (await screen.findByRole('navigation', { name: 'Bereiche' })).querySelectorAll('a');
    expect(Array.from(tabs).map((a) => a.textContent)).toEqual(['Bücher', 'Erkenntnisse', 'Heute', 'Dienste', 'Mehr']);
    expect(await screen.findByText('Nachfolge')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Merkliste' }));
    expect(await screen.findByText('Empfohlen von Thomas')).toBeTruthy();
  });

  it('keeps services, notes and series in the backup', async () => {
    const r = await addReihe({ titel: 'Freude im Herrn', text: 'Philipperbrief' });
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), ort: 'Bethel', text: 'Lukas 1,46–55' });
    await saveNotizen(d.id, '<p>Maria singt, bevor sich etwas geändert hat.</p><script>x</script>');
    await saveNotizen(r.id, '<h2>Aufbau</h2>', true);
    await saveSermon(d.id, '<h2>Er hat</h2><p>Text</p><script>x</script>');
    expect((await db.dienste.get(d.id))?.html).toBe('<h2>Er hat</h2><p>Text</p>');
    expect((await db.dienste.get(d.id))?.notizen).toBe('<p>Maria singt, bevor sich etwas geändert hat.</p>');
    const backup = await exportBackup();
    expect(backup.dienste).toHaveLength(1);
    expect(backup.reihen).toHaveLength(1);
    await deleteDienst(d.id);
    await db.reihen.clear();
    expect(await db.dienste.count()).toBe(0);
    await importBackup(backup);
    expect((await db.dienste.get(d.id))?.ort).toBe('Bethel');
    expect((await db.reihen.get(r.id))?.notizen).toBe('<h2>Aufbau</h2>');
  });

  it('takes note cards of an older backup into the notes sheet', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 2' });
    const backup = await exportBackup();
    backup.dienste![0] = { ...backup.dienste![0], updatedAt: '2999-01-01', notizen: undefined as never, minuten: 20 } as never;
    backup.notizen = [
      { id: 'a', dienstId: d.id, art: 'gedanke', text: 'Erst dies', teil: '', used: false, createdAt: '1', updatedAt: '1' },
      { id: 'b', dienstId: d.id, art: 'zitat', text: '„Gott ist da“', teil: '', used: false, createdAt: '2', updatedAt: '2' },
    ];
    await importBackup(backup);
    const x = await db.dienste.get(d.id);
    expect(x?.notizen).toBe('<p>Erst dies</p><blockquote><p>„Gott ist da“</p></blockquote>');
    expect('minuten' in (x ?? {})).toBe(false);
  });

  it('takes the services from a pasted plan, only those with the name', async () => {
    localStorage.setItem('hl:predigerName', 'Andreas');
    location.hash = '#/dienste';
    render(<App />);
    fireEvent.click((await screen.findAllByText('Plan vom Papier übernehmen'))[0]);
    fireEvent.change(screen.getByLabelText('Text des Plans'), {
      target: { value: '10.01. 10:00 Gottesdienst Bethel Andreas Römer 8,28\n17.01. 10:00 Gottesdienst Bethel Thomas\n24.01. 19:30 Bibelstunde Andreas' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Plan lesen' }));
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: /2 Dienste übernehmen/ }));
    });
    await waitFor(async () => expect(await db.dienste.count()).toBe(2));
    const all = await db.dienste.orderBy('date').toArray();
    expect(all.map((x) => x.art)).toEqual(['predigt', 'bibelstunde']);
    expect(all[0].text).toBe('Römer 8,28');
  });

  it('shows a service with its notes, and the next services on Heute', async () => {
    const day = new Date(Date.now() + 5 * 864e5);
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    const d = await addDienst({ ...emptyDienst('predigt', iso), text: 'Lukas 2,1–20', titel: 'Euch ist heute' });
    await saveNotizen(d.id, '<p>σήμερον: heute, nicht einst.</p>');
    location.hash = `#/dienst/${d.id}`;
    render(<App />);
    expect(await screen.findByText('σήμερον: heute, nicht einst.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Predigt schreiben' })).toBeTruthy();
    cleanup();
    location.hash = '#/heute';
    render(<App />);
    expect(await screen.findByText('Deine nächsten Dienste')).toBeTruthy();
    expect(screen.getByText('Euch ist heute')).toBeTruthy();
  });

  it('opens the pulpit sheet from a service, with its pages numbered', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 1,46–55', titel: 'Meine Seele erhebt den Herrn' });
    await saveSermon(d.id, '<p>Maria singt.</p><h2>Er hat angesehen</h2><p>Text.</p><p>Amen.</p>');
    location.hash = `#/dienst/${d.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Drucken' }));
    await waitFor(() => expect(location.hash).toBe(`#/kanzel/${d.id}`));
    expect(await screen.findByLabelText('Seite 1 von 1')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Meine Seele erhebt den Herrn' })).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: /Erste Seite mit Ablauf/ }));
    expect(await screen.findByLabelText('Seite 1 von 2: Ablauf')).toBeTruthy();
  });

  it('writes the notes on a big sheet and offers its passages beside the sermon', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 1,46–55' });
    location.hash = `#/dienst/${d.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Notizen/ }));
    await waitFor(() => expect(location.hash).toBe(`#/notizen/${d.id}`));
    const sheet = await screen.findByRole('textbox', { name: 'Notizen' });
    sheet.innerHTML = '<p>Maria singt, bevor sich etwas geändert hat.</p><p>Die Niedrigkeit seiner Magd.</p>';
    fireEvent.input(sheet);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Fertig' }));
    });
    await waitFor(async () => expect((await db.dienste.get(d.id))?.notizen).toContain('Niedrigkeit'));
    cleanup();
    await saveSermon(d.id, '<p>Maria singt, bevor sich etwas geändert hat.</p>');
    location.hash = `#/predigt/${d.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Notizen' }));
    expect(await screen.findByText('schon drin')).toBeTruthy();
    const ins = screen.getAllByRole('button', { name: 'Einfügen' });
    expect(ins).toHaveLength(2);
    await act(async () => {
      fireEvent.click(ins[1]);
    });
    expect(screen.getByRole('textbox', { name: 'Predigt' }).textContent).toContain('Die Niedrigkeit seiner Magd.');
    expect(screen.getByText(/Wörter · geschätzt 1 Min\./)).toBeTruthy();
  });

  it('keeps a series with its sermons, also those without a day yet', async () => {
    const r = await addReihe({ titel: 'Freude im Herrn', text: 'Philipperbrief' });
    await addDienst({ ...emptyDienst('predigt', ''), reiheId: r.id, text: 'Philipper 1,1–11' });
    await addDienst({ ...emptyDienst('predigt', '2027-01-10'), reiheId: r.id, text: 'Philipper 1,12–26' });
    location.hash = '#/dienste?s=reihen';
    render(<App />);
    fireEvent.click(await screen.findByText('Freude im Herrn'));
    await waitFor(() => expect(location.hash).toBe(`#/reihe/${r.id}`));
    expect(await screen.findByText('Philipper 1,1–11')).toBeTruthy();
    expect(screen.getByText('Philipper 1,12–26')).toBeTruthy();
    cleanup();
    // Without a day it stands only in its series.
    location.hash = '#/dienste';
    render(<App />);
    expect(await screen.findByText('Philipper 1,12–26')).toBeTruthy();
    expect(screen.queryByText('Philipper 1,1–11')).toBeNull();
  });

  it('keeps a free notebook, with a new thought under the day, saved by hand', async () => {
    location.hash = '#/dienste';
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Notizbuch' }));
    await waitFor(() => expect(location.hash).toBe('#/notizen/buch'));
    fireEvent.click(await screen.findByRole('button', { name: 'Neuer Gedanke' }));
    const sheet = screen.getByRole('textbox', { name: 'Notizbuch' });
    expect(sheet.querySelector('h3')?.textContent).toMatch(/Dezember|Januar|\d{4}/);
    sheet.querySelector('p')!.textContent = 'Gnade vor Leistung';
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Zwischenspeichern' }));
    });
    expect((await db.notizbuch.get('frei'))?.notizen).toContain('Gnade vor Leistung');
    expect(screen.getByText('Gesichert')).toBeTruthy();
    act(() => sheet.blur());
    expect(await screen.findByText(/gesichert \d+:\d\d/)).toBeTruthy();
  });

  it('folds and moves the parts of the sermon from the sheet on the phone', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 1' });
    await saveSermon(d.id, '<p>Liebe Gemeinde</p><h2>Erstens</h2><p>eins</p><h2>Zweitens</h2><p>zwei</p>');
    location.hash = `#/predigt/${d.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Notizen' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Gliederung' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Erstens einklappen' }));
    const body = document.querySelector('.ed-body')!;
    expect(body.querySelector('h2.zu')?.textContent).toBe('Erstens');
    expect(await screen.findByRole('button', { name: 'Erstens aufklappen' })).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Zweitens nach oben' }));
    });
    expect(Array.from(body.querySelectorAll('h2'), (h) => h.textContent)).toEqual(['Zweitens', 'Erstens']);
    await waitFor(async () => expect((await db.dienste.get(d.id))?.html).toBe('<p>Liebe Gemeinde</p><h2>Zweitens</h2><p>zwei</p><h2>Erstens</h2><p>eins</p>'));
  });

  it('takes an earlier sermon as the start of a new one, asking before it replaces anything', async () => {
    const alt = await addDienst({ ...emptyDienst('predigt', '2023-12-17'), text: 'Lukas 1,46–55', titel: 'Magnificat', ort: 'Zion' });
    await saveSermon(alt.id, '<h2>Er hat angesehen</h2><p>Alter Text.</p>');
    await updateDienst(alt.id, { kern: 'Gott sieht.' });
    const neu = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 1,46-55' });
    location.hash = `#/dienst/${neu.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Mehr' }));
    fireEvent.click(await screen.findByRole('button', { name: /Predigt von früher übernehmen/ }));
    expect(await screen.findByText('gleicher Text')).toBeTruthy();
    await act(async () => {
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Magnificat/ }));
    });
    await waitFor(async () => expect((await db.dienste.get(neu.id))?.html).toBe('<h2>Er hat angesehen</h2><p>Alter Text.</p>'));
    const d = await db.dienste.get(neu.id);
    expect(d?.titel).toBe('Magnificat');
    expect(d?.kern).toBe('Gott sieht.');
    expect((await db.dienste.get(alt.id))?.html).toBe('<h2>Er hat angesehen</h2><p>Alter Text.</p>');

    // A second time, with a sermon there already: it asks first.
    fireEvent.click(await screen.findByRole('button', { name: 'Mehr' }));
    fireEvent.click(await screen.findByRole('button', { name: /Predigt von früher übernehmen/ }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /Magnificat/ }));
    expect(await screen.findByText(/wird durch „Magnificat“ ersetzt/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }));
  });

  it('marks a service preached from paper as held, with the time it took', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-11-29'), text: 'Sacharja 9' });
    location.hash = `#/dienst/${d.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Mehr' }));
    fireEvent.click(await screen.findByRole('button', { name: /Als gehalten eintragen/ }));
    fireEvent.change(await screen.findByLabelText('Dauer in Minuten'), { target: { value: '22,5' } });
    await act(async () => {
      fireEvent.click(screen.getAllByRole('button', { name: 'Als gehalten eintragen' }).at(-1)!);
    });
    await waitFor(async () => expect((await db.dienste.get(d.id))?.gehalten?.sek).toBe(1350));
    expect((await db.dienste.get(d.id))?.gehalten?.at.slice(0, 7)).toBe('2026-11');
  });

  it('keeps every rehearsal, the newest first on the service', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 1' });
    await saveSermon(d.id, '<p>Liebe Gemeinde.</p>');
    await setProbe(d.id, { at: '2026-12-14T19:00:00.000Z', sek: 190 });
    await setProbe(d.id, { at: '2026-12-15T19:00:00.000Z', sek: 164 });
    expect((await db.dienste.get(d.id))?.proben?.map((p) => p.sek)).toEqual([190, 164]);
    location.hash = `#/dienst/${d.id}`;
    render(<App />);
    expect((await screen.findByText(/Proben:/)).textContent).toMatch(/2:44.*3:10/);
  });

  it('finds an insight from a book beside the sermon and brings the quote with its source', async () => {
    const b = await addBook({ title: 'Nachfolge', author: 'Bonhoeffer', status: 'reading', note: '' });
    await saveInsight({ bookId: b.id, title: 'Billige Gnade', html: '<blockquote data-page="34"><p>Billige Gnade ist der Todfeind unserer Kirche.</p></blockquote><p>Mein Gedanke dazu.</p>' });
    await saveNotizbuch('<p>Ein Gedanke aus der Nacht.</p>');
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Römer 6' });
    location.hash = `#/predigt/${d.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Notizen' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Notizbuch' }));
    expect(await screen.findByText('Ein Gedanke aus der Nacht.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Bücher' }));
    fireEvent.change(await screen.findByLabelText('In deinen Büchern suchen'), { target: { value: 'todfeind' } });
    expect(await screen.findByText('Billige Gnade ist der Todfeind unserer Kirche.')).toBeTruthy();
    expect(screen.queryByText('Mein Gedanke dazu.')).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Einfügen' }));
    });
    const body = screen.getByRole('textbox', { name: 'Predigt' });
    expect(body.querySelector('blockquote')?.textContent).toContain('— Bonhoeffer, Nachfolge, S. 34');
  });

  it('keeps the core sentence of the sermon', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 2' });
    location.hash = `#/predigt/${d.id}`;
    render(<App />);
    fireEvent.change(await screen.findByPlaceholderText('Was soll bleiben? In einem Satz.'), { target: { value: 'Gott kommt klein.' } });
    await waitFor(async () => expect((await db.dienste.get(d.id))?.kern).toBe('Gott kommt klein.'));
  });

  it('changes the order of the sermons in a series', async () => {
    const r = await addReihe({ titel: 'Freude', text: 'Philipper' });
    await addDienst({ ...emptyDienst('predigt', '2027-01-10'), reiheId: r.id, text: 'Philipper 1' });
    await addDienst({ ...emptyDienst('predigt', '2027-01-24'), reiheId: r.id, text: 'Philipper 2' });
    location.hash = `#/reihe/${r.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reihenfolge ändern' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Teil 2 nach oben' }));
    });
    await waitFor(async () => {
      const list = (await db.dienste.toArray()).sort((a, b) => (a.folge ?? 9) - (b.folge ?? 9));
      expect(list.map((x) => x.text)).toEqual(['Philipper 2', 'Philipper 1']);
    });
  });

  it('rehearses with a timer and keeps the time on the service', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), text: 'Lukas 2' });
    await saveSermon(d.id, '<p>Euch ist heute der Heiland geboren.</p><p>Amen.</p>');
    location.hash = `#/vortrag/${d.id}`;
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Probe/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Beenden' }));
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: /Probe sichern/ }));
    });
    await waitFor(async () => expect((await db.dienste.get(d.id))?.probe?.sek).toBeGreaterThanOrEqual(0));
    expect((await db.dienste.get(d.id))?.gehalten).toBeUndefined();
  });
});
