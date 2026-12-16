import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, deleteAll, importBackup } from './db';
import { ladeMuster, musterBackup } from './muster';
import { predigerOn } from './predigerFlag';

describe('Musterdaten for the artifact', () => {
  beforeEach(async () => {
    await deleteAll();
    localStorage.clear();
  });

  it('fill books, services, a series and the notebook once, and switch the preacher on', async () => {
    await ladeMuster();
    expect(await db.books.count()).toBe(6);
    expect(await db.insights.count()).toBe(7);
    expect(await db.dienste.count()).toBe(10);
    expect(await db.reihen.count()).toBe(1);
    expect((await db.notizbuch.get('frei'))?.notizen).toContain('Gnade ist kein Lohn');
    expect((await db.dienste.get('m-magnificat'))?.html).toContain('class="kern"');
    expect(predigerOn()).toBe(true);
  });

  it('change nothing when loaded a second time', async () => {
    await ladeMuster();
    await db.dienste.update('m-silvester', { titel: 'Meins', updatedAt: '2027-01-01T00:00:00.000Z' });
    const r = await importBackup(musterBackup());
    expect(r.books + r.insights + (r.dienste ?? 0)).toBe(0);
    expect((await db.dienste.get('m-silvester'))?.titel).toBe('Meins');
  });
});
