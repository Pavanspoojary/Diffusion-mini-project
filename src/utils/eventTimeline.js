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

const grace = 30 * 60000;
const campusTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'
});

export function attendanceStatus(event, now = Date.now()) {
  const range = event?.type === 'internal' && eventDates(event.date);
  const time = event?.time?.trim() || '';
  const start = /^all day$/i.test(time) ? 0 : minutes(time.split(/\s*(?:[-–—]|\bto\b)\s*/i)[0]);
  const unavailable = 'Attendance unavailable. Ask the organizer to confirm the schedule.';
  if (!range || start === null || event.id === 'evt-cmr-hackfest-2027')
    return { entry: unavailable, exit: unavailable, message: unavailable };
  const starts = midnight(range.start) + start * 60000;
  const ends = eventEnd(range, time);
  const until = ends + grace;
  const early = now < starts ? `Check-in opens ${campusTime.format(starts)} IST.` : '';
  const entry = early || (now >= ends ? 'Check-in has closed.' : '');
  const exit = early || (now >= until ? 'Check-out has closed.' : '');
  return {
    starts, ends, until, entry, exit,
    message: exit || `${entry || 'Check-in open.'} Check out by ${campusTime.format(until)} IST.`
  };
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
    const attendance = event.type === 'internal' ? attendanceStatus(event, now) : null;
    const expires = attendance?.until ?? ends;
    if (expires <= now) {
      past.push({ event, date: range?.start || cutoff.end, deadlineOnly: !range, ends });
    } else {
      active.push({ ...event, attendanceWindow: attendance, registrationClosed: closes <= now || ends <= now });
      nextChange = Math.min(nextChange, expires, ends > now ? ends : Infinity,
        attendance?.starts > now ? attendance.starts : Infinity, closes > now ? closes : Infinity);
    }
  }
  past.sort((a, b) => b.date.localeCompare(a.date) || b.ends - a.ends);
  return { active, past, nextChange };
}

// Only the most recent threshold matters when the app resumes or a student checks in late.
export function checkoutSchedule(events, usn, now) {
  const due = [];
  let next = Infinity;
  if (!usn) return { due, next };
  for (const event of events) {
    const window = event.attendanceWindow;
    if (!window || window.exit || now >= window.until) continue;
    const record = event.attendance?.find(row => row.usn?.trim().toUpperCase() === usn.trim().toUpperCase());
    if (!record?.checkIn || record.status !== 'Checked In' ||
        (record.checkOut && record.checkOut !== 'In Progress' && record.checkOut !== '—')) continue;
    const { until } = window;
    next = Math.min(next, until);
    let stage;
    for (const minutes of [60, 30, 10]) {
      const at = until - minutes * 60000;
      if (at > now) {
        next = Math.min(next, at);
        break;
      }
      stage = minutes;
    }
    if (stage) due.push({ event, until, stage });
  }
  return { due: due.sort((a, b) => a.until - b.until), next };
}
