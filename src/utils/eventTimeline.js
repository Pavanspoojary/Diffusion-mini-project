import { parseEventDateRange } from './calendarUtils.js';

const day = 86400000;

function midnight(key) {
  const date = new Date(key);
  if (!Number.isFinite(+date) || date.toISOString().slice(0, 10) !== key) return Infinity;
  return Date.parse(key + 'T00:00:00+05:30');
}

function minutes(clock) {
  const [, h, m, period] = clock.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i) || [];
  if (!h || (!m && !period) || +m > 59 || (period ? +h < 1 || +h > 12 : +h > 23)) return null;
  const hours = period ? +h % 12 + (/pm/i.test(period) ? 12 : 0) : +h;
  return hours * 60 + Number(m || 0);
}

export function eventDates(date) {
  const range = parseEventDateRange(date);
  return range && Number.isFinite(midnight(range.start)) && Number.isFinite(midnight(range.end))
    ? range : null;
}

function eventEnd(range, time = '') {
  const last = midnight(range.end);
  const clocks = (time || '').trim().split(/\s*(?:[-–—]|\bto\b)\s*/i);
  if (clocks.length === 2) {
    const [start, end] = clocks.map(minutes);
    if (end !== null) {
      const overnight = range.start === range.end && start !== null && end < start;
      return last + end * 60000 + (overnight ? day : 0);
    }
  }
  const duration = time?.match(/(\d+)\s*hours?\b.*starts?\s+([\d:]+\s*(?:am|pm)?)/i);
  if (duration) {
    const start = minutes(duration[2].trim());
    if (start !== null) return midnight(range.start) + (start + Number(duration[1]) * 60) * 60000;
  }
  return last + day;
}

export function partitionEvents(events, now) {
  const active = [], past = [];
  let nextChange = Infinity;
  for (const source of events) {
    // Older caches and database rows classified the Hyderabad hackathon as internal.
    const event = source.id === 'evt-cmr-hackfest-2027' && source.type === 'internal'
      ? { ...source, type: 'external', link: null, attendance: [] }
      : source;
    const deadline = (event.deadline || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    const clock = deadline.match(/\s+(\d{1,2}(?::\d{2}\s*(?:am|pm)?|\s*[ap]m))$/i);
    const cutoff = eventDates(clock ? deadline.slice(0, clock.index) : deadline);
    const closes = cutoff ? midnight(cutoff.end) + (clock ? minutes(clock[1]) ?? 1440 : 1440) * 60000 : Infinity;
    const range = eventDates(event.date);
    const ends = range ? eventEnd(range, event.time) : closes;
    if (ends <= now) {
      past.push({ event, date: range?.start || cutoff.end, deadlineOnly: !range, ends });
    } else {
      active.push({ ...event, registrationClosed: closes <= now });
      nextChange = Math.min(nextChange, ends, closes > now ? closes : Infinity);
    }
  }
  past.sort((a, b) => b.date.localeCompare(a.date) || b.ends - a.ends);
  return { active, past, nextChange };
}
