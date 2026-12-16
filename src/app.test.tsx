import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { addBook, addDienst, addNotiz, db, deleteBook, deleteDienst, emptyDienst, exportBackup, importBackup, saveInsight, saveSermon, setPinned, setStatus } from './db';

beforeEach(async () => {
  await db.books.clear();
  await db.insights.clear();
  await db.dienste.clear();
  await db.notizen.clear();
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
  it('has five places with Heute in the middle, as in Henoch, and Dienste for the preacher', async () => {
    render(<App />);
    const tabs = (await screen.findByRole('navigation', { name: 'Bereiche' })).querySelectorAll('a');
    expect(Array.from(tabs).map((a) => a.textContent)).toEqual(['Bücher', 'Erkenntnisse', 'Heute', 'Dienste', 'Mehr']);
  });

  it('keeps the Merkliste under Bücher, and the old address still finds it', async () => {
    await addBook({ title: 'Wahres Christentum', author: 'Arndt', status: 'wish', note: 'Empfohlen von Thomas' });
    await addBook({ title: 'Nachfolge', author: 'Bonhoeffer', status: 'reading', note: '' });
    location.hash = '#/merkliste';
    render(<App />);
    expect(await screen.findByText('Empfohlen von Thomas')).toBeTruthy();
    expect(screen.queryByText('Nachfolge')).toBeNull();
    cleanup();
    location.hash = '#/buecher';
    render(<App />);
    expect(await screen.findByText('Nachfolge')).toBeTruthy();
    expect(screen.queryByText('Wahres Christentum')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Merkliste' }));
    expect(await screen.findByText('Empfohlen von Thomas')).toBeTruthy();
  });
});

describe('the preacher', () => {
  it('keeps services and notes in the backup, and a deleted service leaves its notes for later', async () => {
    const d = await addDienst({ ...emptyDienst('predigt', '2026-12-20'), ort: 'Bethel', text: 'Lukas 1,46–55' });
    await addNotiz({ dienstId: d.id, art: 'gedanke', text: 'Maria singt, bevor sich etwas geändert hat.' });
    await saveSermon(d.id, '<h2>Er hat</h2><p>Text</p><script>x</script>');
    expect((await db.dienste.get(d.id))?.html).toBe('<h2>Er hat</h2><p>Text</p>');
    const backup = await exportBackup();
    expect(backup.dienste).toHaveLength(1);
    expect(backup.notizen).toHaveLength(1);
    await deleteDienst(d.id);
    expect(await db.dienste.count()).toBe(0);
    expect((await db.notizen.toArray())[0].dienstId).toBe('');
    await importBackup(backup);
    expect((await db.dienste.get(d.id))?.ort).toBe('Bethel');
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
    await addNotiz({ dienstId: d.id, art: 'exegese', text: 'σήμερον: heute, nicht einst.' });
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
    fireEvent.click(await screen.findByRole('button', { name: 'Kanzelblatt' }));
    await waitFor(() => expect(location.hash).toBe(`#/kanzel/${d.id}`));
    expect(await screen.findByLabelText('Seite 1 von 1')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Meine Seele erhebt den Herrn' })).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: /Erste Seite mit Ablauf/ }));
    expect(await screen.findByLabelText('Seite 1 von 2: Ablauf')).toBeTruthy();
  });
});
