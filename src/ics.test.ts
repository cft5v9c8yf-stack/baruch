import { describe, expect, it } from 'vitest';
import { dienstIcs } from './ics';
import type { Dienst } from './prediger';

const d = (p: Partial<Dienst>): Dienst => ({
  id: 'x1',
  art: 'predigt',
  date: '2026-12-20',
  time: '10:00',
  ort: 'Bethel',
  text: 'Lukas 1,46–55',
  titel: 'Meine Seele erhebt den Herrn',
  lieder: 'EG 11\nEG 13',
  absprache: 'Kollekte; Diakonie',
  notizen: '',
  html: '',
  createdAt: '',
  updatedAt: '',
  ...p,
});
const stamp = new Date('2026-12-16T09:00:00Z');

describe('Dienste als Kalenderdatei', () => {
  it('makes one event per service with a day, at its local time, with a fixed id', () => {
    const ics = dienstIcs([d({ kern: 'Gottes Blick macht groß, was klein ist.' }), d({ id: 'x2', date: '' })], stamp);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain('UID:x1@schreiber');
    expect(ics).toContain('DTSTART:20261220T100000');
    expect(ics).toContain('DTEND:20261220T113000');
    expect(ics).toContain('DTSTAMP:20261216T090000Z');
    expect(ics).toContain('SUMMARY:Predigt · Bethel');
    expect(ics).toContain('LOCATION:Bethel');
    const desc = ics.replace(/\r\n /g, '').match(/DESCRIPTION:(.*)/)![1];
    expect(desc).toBe('Lukas 1\\,46–55\\n„Meine Seele erhebt den Herrn“\\n4. Advent\\nKernaussage: Gottes Blick macht groß\\, was klein ist.\\nLieder:\\nEG 11\\nEG 13\\nAbsprachen:\\nKollekte\\; Diakonie');
  });

  it('makes a day-long event when there is no time, and keeps every line short', () => {
    const ics = dienstIcs([d({ time: '', art: 'andacht', absprache: 'x'.repeat(200) })], stamp);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261220');
    expect(ics).toContain('DTEND;VALUE=DATE:20261221');
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
