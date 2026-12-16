/**
 * Die Dienste als Kalenderdatei (.ics, RFC 5545) für den Kalender von iPhone und iPad:
 * ein Weg hinaus, kein Abgleich. Jeder Dienst hat eine feste Kennung (UID); manche Kalender
 * ersetzen damit einen schon eingespielten Termin, der von iOS legt ihn womöglich doppelt an.
 * Zeiten ohne Zeitzone („schwebend“): sie gelten in der Zeitzone des Geräts, wie auf dem Plan.
 */
import { ART_LABEL, feast, type Dienst } from './prediger';

/** How long a service stands in the calendar, in minutes (the whole service, not the sermon). */
const DAUER: Record<Dienst['art'], number> = { predigt: 90, andacht: 45, bibelstunde: 90 };

function esc(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Lines of at most 75 bytes, continued with a space (RFC 5545, 3.1). */
function fold(line: string): string {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = '';
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const two = (n: number) => String(n).padStart(2, '0');
const local = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** What the calendar shows: „Predigt · Bethel“, and in the note text, title, core, songs, arrangements. */
function event(d: Dienst, stamp: Date): string[] {
  const [y, m, t] = d.date.split('-').map(Number);
  const lines = ['BEGIN:VEVENT', `UID:${d.id}@schreiber`, `DTSTAMP:${utc(stamp)}`];
  if (d.time) {
    const [hh, mm] = d.time.split(':').map(Number);
    const start = new Date(y, m - 1, t, hh, mm);
    const end = new Date(start.getTime() + DAUER[d.art] * 60000);
    lines.push(`DTSTART:${local(start)}`, `DTEND:${local(end)}`);
  } else {
    const next = new Date(y, m - 1, t + 1);
    lines.push(`DTSTART;VALUE=DATE:${d.date.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${local(next).slice(0, 8)}`);
  }
  lines.push(`SUMMARY:${esc([ART_LABEL[d.art], d.ort].filter(Boolean).join(' · '))}`);
  if (d.ort) lines.push(`LOCATION:${esc(d.ort)}`);
  const note = [
    d.text,
    d.titel && `„${d.titel}“`,
    feast(d.date),
    d.kern && `Kernaussage: ${d.kern}`,
    d.lieder.trim() && `Lieder:\n${d.lieder.trim()}`,
    d.absprache.trim() && `Absprachen:\n${d.absprache.trim()}`,
  ].filter(Boolean);
  if (note.length) lines.push(`DESCRIPTION:${esc(note.join('\n'))}`);
  lines.push('END:VEVENT');
  return lines;
}

/** A calendar file with the given services; those without a day are left out. */
export function dienstIcs(list: Dienst[], stamp = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Schreiber//Prediger//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Dienste'];
  for (const d of list) if (d.date) lines.push(...event(d, stamp));
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
