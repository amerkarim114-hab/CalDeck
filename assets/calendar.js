/* CalDeck date engine — pure functions for month grids, recurrence and ICS export.
   Dates are handled as local calendar days (YYYY-MM-DD) plus an optional time. */

export function pad(n) { return String(n).padStart(2, '0'); }

export function isoDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d, n) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

export function addMonths(d, n) {
  const day = d.getDate();
  const x = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const lastDay = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(day, lastDay));
  return x;
}

/** Six-week grid for a month, starting on the given weekday (0 = Sunday). */
export function monthGrid(year, month, weekStart = 6) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() - weekStart + 7) % 7;
  const start = addDays(first, -offset);
  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    days.push({
      date: isoDate(d),
      day: d.getDate(),
      inMonth: d.getMonth() === month,
      weekday: d.getDay(),
      weekend: d.getDay() === 5 || d.getDay() === 6
    });
  }
  return days;
}

export function weekNumber(d) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const diff = date - firstThursday;
  return 1 + Math.round(diff / (7 * 86400000));
}

/** Does an event fall on this ISO day, honouring its recurrence rule? */
export function occursOn(event, isoDay) {
  const start = parseDate(event.date);
  const day = parseDate(isoDay);
  if (day < start) return false;
  const rule = event.recurrence || 'none';
  if (rule === 'none') return isoDay === event.date;
  if (rule === 'daily') return true;
  if (rule === 'weekly') return day.getDay() === start.getDay();
  if (rule === 'monthly') {
    const lastDay = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
    const wanted = Math.min(start.getDate(), lastDay);
    return day.getDate() === wanted;
  }
  return false;
}

/** Expand the events that happen on one day, sorted by time. */
export function eventsForDay(events, isoDay) {
  return events
    .filter((e) => occursOn(e, isoDay))
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
}

function icsDate(iso, time, addMinutes = 0) {
  const d = parseDate(iso);
  let hh = 0, mm = 0;
  if (time) { [hh, mm] = time.split(':').map(Number); }
  const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm + addMinutes);
  const z = (n) => pad(n);
  return `${dt.getFullYear()}${z(dt.getMonth() + 1)}${z(dt.getDate())}T${z(dt.getHours())}${z(dt.getMinutes())}00`;
}

/** RFC 5545 export. Recurrence becomes an RRULE so calendar apps repeat it too. */
export function toICS(events, calendarName = 'CalDeck') {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Eng Amer Karim//CalDeck//EN',
    `X-WR-CALNAME:${calendarName}`,
    'CALSCALE:GREGORIAN'
  ];
  const rrule = { daily: 'FREQ=DAILY', weekly: 'FREQ=WEEKLY', monthly: 'FREQ=MONTHLY' };
  for (const e of events) {
    const minutes = Number(e.duration || 60);
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${e.id}@caldeck`);
    lines.push(`DTSTAMP:${icsDate(e.date, e.time || '00:00')}`);
    lines.push(`DTSTART:${icsDate(e.date, e.time || '00:00')}`);
    lines.push(`DTEND:${icsDate(e.date, e.time || '00:00', minutes)}`);
    lines.push(`SUMMARY:${(e.title || 'Event').replace(/\n/g, ' ')}`);
    if (e.notes) lines.push(`DESCRIPTION:${e.notes.replace(/\n/g, '\\n')}`);
    if (rrule[e.recurrence]) lines.push(`RRULE:${rrule[e.recurrence]}`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Simple natural-language date parse for the quick-add box: "25/12 18:30". */
export function parseQuick(text, today = new Date()) {
  const m = text.match(/(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?(?:\s+(\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]) - 1;
  let year = m[3] ? Number(m[3]) : today.getFullYear();
  if (year < 100) year += 2000;
  const time = m[4] ? `${pad(Number(m[4]))}:${m[5]}` : '';
  return { date: isoDate(new Date(year, month, day)), time };
}
