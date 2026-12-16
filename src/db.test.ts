import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { LesenDB } from './db';

describe('the database upgrade', () => {
  it('moves the note cards of a service into its notes sheet and drops the planned minutes', async () => {
    const name = `upgrade-${Math.random()}`;
    const old = new Dexie(name);
    old.version(2).stores({
      books: 'id, status, updatedAt',
      insights: 'id, bookId, pinned, createdAt, updatedAt',
      dienste: 'id, date, updatedAt',
      notizen: 'id, dienstId, createdAt, updatedAt',
    });
    await old.open();
    await old.table('dienste').add({ id: 'd1', art: 'predigt', date: '2026-12-20', time: '10:00', ort: '', text: 'Lukas 1', titel: '', minuten: 20, lieder: '', absprache: '', html: '', createdAt: '1', updatedAt: '1' });
    await old.table('notizen').bulkAdd([
      { id: 'n2', dienstId: 'd1', art: 'zitat', text: 'Magnificat', teil: '', used: false, createdAt: '2', updatedAt: '2' },
      { id: 'n1', dienstId: 'd1', art: 'gedanke', text: 'Maria <singt>', teil: '', used: false, createdAt: '1', updatedAt: '1' },
      { id: 'n3', dienstId: '', art: 'frage', text: 'Für später', teil: '', used: false, createdAt: '3', updatedAt: '3' },
    ]);
    old.close();

    const db = new LesenDB(name);
    const d = await db.dienste.get('d1');
    expect(d?.notizen).toBe('<p>Maria &lt;singt&gt;</p><blockquote><p>Magnificat</p></blockquote>');
    expect(d && 'minuten' in d).toBe(false);
    expect(db.tables.map((t) => t.name)).not.toContain('notizen');
    expect(await db.reihen.count()).toBe(0);
    db.close();
  });
});
