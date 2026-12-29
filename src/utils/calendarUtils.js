export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

export const WEEKDAY_SHORT_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const TIMEZONE_OPTIONS = [
  { value: 'local', label: 'Local Time' },
  { value: 'Asia/Kolkata', label: 'IST (UTC+5:30)' },
  { value: 'UTC', label: 'UTC (UTC+0)' },
  { value: 'America/New_York', label: 'EST/EDT (New York)' },
  { value: 'America/Los_Angeles', label: 'PST/PDT (Los Angeles)' },
  { value: 'Europe/London', label: 'GMT/BST (London)' },
  { value: 'Asia/Singapore', label: 'SGT (UTC+8)' }
];

const MONTH_LOOKUP = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11
};

export function pad2(num) {
  return String(num).padStart(2, '0');
}

export function toDateKey(year, monthIndex, day) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function parseDateKey(dateKey) {
  if (!dateKey || typeof dateKey !== 'string') return null;
  const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function resolveTimeZone(timeZone = 'local') {
  if (!timeZone || timeZone === 'local') {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    } catch {
      return 'Asia/Kolkata';
    }
  }
  return timeZone;
}

export function getTimeZoneDisplayLabel(timeZone = 'local') {
  const resolved = resolveTimeZone(timeZone);
  const found = TIMEZONE_OPTIONS.find((opt) => opt.value === timeZone);
  if (timeZone === 'local') {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: resolved,
        timeZoneName: 'short'
      }).formatToParts(new Date());
      const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
      return tzPart ? `Local (${tzPart})` : `Local (${resolved})`;
    } catch {
      return 'Local Time';
    }
  }
  return found ? found.label : resolved;
}

export function formatDateKeyInTimeZone(timestampOrDate, timeZone = 'local') {
  const date = timestampOrDate instanceof Date
    ? timestampOrDate
    : new Date(typeof timestampOrDate === 'number' ? timestampOrDate : Number(timestampOrDate));

  if (Number.isNaN(date.getTime())) return null;

  const tz = resolveTimeZone(timeZone);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  } catch {
    return toDateKey(date.getFullYear(), date.getMonth(), date.getDate());
  }
}

export function getYearMonthInTimeZone(timestampOrDate = new Date(), timeZone = 'local') {
  const key = formatDateKeyInTimeZone(timestampOrDate, timeZone);
  const parsed = parseDateKey(key);
  if (parsed) return { year: parsed.year, month: parsed.month };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
}

export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getMonthBounds(year, monthIndex) {
  const days = getDaysInMonth(year, monthIndex);
  return {
    startKey: toDateKey(year, monthIndex, 1),
    endKey: toDateKey(year, monthIndex, days)
  };
}

export function formatDateKeyLabel(dateKey, includeYear = true) {
  const parsed = parseDateKey(dateKey);
  if (!parsed) return '';
  const monthShort = MONTH_SHORT_NAMES[parsed.month];
  return includeYear
    ? `${monthShort} ${parsed.day}, ${parsed.year}`
    : `${monthShort} ${parsed.day}`;
}

export function formatRangeLabel(startKey, endKey) {
  if (!startKey) return '';
  if (!endKey || startKey === endKey) {
    return formatDateKeyLabel(startKey, true);
  }
  const s = parseDateKey(startKey);
  const e = parseDateKey(endKey);
  if (!s || !e) return '';
  if (s.year === e.year) {
    if (s.month === e.month) {
      return `${MONTH_SHORT_NAMES[s.month]} ${s.day} – ${e.day}, ${s.year}`;
    }
    return `${MONTH_SHORT_NAMES[s.month]} ${s.day} – ${MONTH_SHORT_NAMES[e.month]} ${e.day}, ${s.year}`;
  }
  return `${formatDateKeyLabel(startKey, true)} – ${formatDateKeyLabel(endKey, true)}`;
}

export function formatTimestampInTimeZone(timestamp, timeZone = 'local') {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const tz = resolveTimeZone(timeZone);
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function formatRelativeTime(timestampOrDate, fallback = 'Just now', nowMs = Date.now()) {
  if (!timestampOrDate) return fallback;
  const ts = typeof timestampOrDate === 'number' ? timestampOrDate : Date.parse(timestampOrDate);
  if (!Number.isFinite(ts)) return fallback;
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  const d = new Date(ts);
  const sameYear = d.getFullYear() === new Date(nowMs).getFullYear();
  return d.toLocaleDateString('en-US', sameYear
    ? { month: 'short', day: 'numeric' }
    : { month: 'short', day: 'numeric', year: 'numeric' });
}

export function countDaysInclusive(startKey, endKey) {
  const s = parseDateKey(startKey);
  const e = parseDateKey(endKey);
  if (!s || !e) return 0;
  const msStart = Date.UTC(s.year, s.month, s.day);
  const msEnd = Date.UTC(e.year, e.month, e.day);
  return Math.max(1, Math.round((msEnd - msStart) / 86400000) + 1);
}

/**
 * Parses human-readable event date strings like:
 * - "Nov 07, 2026"
 * - "Dec 19, 2026"
 * - "Jan 08 - 09, 2027"
 * - "Dec 28, 2026 - Jan 02, 2027"
 * - "November 7, 2026"
 * - "2026-12-19"
 */
export function parseEventDateRange(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const cleaned = dateStr.trim();

  // ISO YYYY-MM-DD (optionally range)
  const isoRange = cleaned.match(/^(\d{4}-\d{2}-\d{2})(?:\s*(?:-|–|to)\s*(\d{4}-\d{2}-\d{2}))?$/i);
  if (isoRange) {
    const start = isoRange[1];
    const end = isoRange[2] || start;
    return start <= end ? { start, end } : { start: end, end: start };
  }

  // Same-month range: "Jan 08 - 09, 2027" or "January 8-9, 2027"
  const sameMonthRange = cleaned.match(
    /^([A-Za-z]+)\s+(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2}),?\s+(\d{4})$/i
  );
  if (sameMonthRange) {
    const month = MONTH_LOOKUP[sameMonthRange[1].toLowerCase()];
    const day1 = Number(sameMonthRange[2]);
    const day2 = Number(sameMonthRange[3]);
    const year = Number(sameMonthRange[4]);
    if (month !== undefined && day1 >= 1 && day2 >= 1) {
      const start = toDateKey(year, month, day1);
      const end = toDateKey(year, month, day2);
      return start <= end ? { start, end } : { start: end, end: start };
    }
  }

  // Cross-month same-year range: "Dec 28 - Jan 02, 2027" or "Nov 12 - Nov 15, 2026"
  const crossMonthSameYear = cleaned.match(
    /^([A-Za-z]+)\s+(\d{1,2})\s*(?:-|–|to)\s*([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i
  );
  if (crossMonthSameYear) {
    const m1 = MONTH_LOOKUP[crossMonthSameYear[1].toLowerCase()];
    const d1 = Number(crossMonthSameYear[2]);
    const m2 = MONTH_LOOKUP[crossMonthSameYear[3].toLowerCase()];
    const d2 = Number(crossMonthSameYear[4]);
    const endYear = Number(crossMonthSameYear[5]);
    if (m1 !== undefined && m2 !== undefined) {
      const startYear = m1 > m2 ? endYear - 1 : endYear;
      const start = toDateKey(startYear, m1, d1);
      const end = toDateKey(endYear, m2, d2);
      return start <= end ? { start, end } : { start: end, end: start };
    }
  }

  // Full two-date range: "Dec 28, 2026 - Jan 02, 2027"
  const twoFullDates = cleaned.match(
    /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\s*(?:-|–|to)\s*([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i
  );
  if (twoFullDates) {
    const m1 = MONTH_LOOKUP[twoFullDates[1].toLowerCase()];
    const d1 = Number(twoFullDates[2]);
    const y1 = Number(twoFullDates[3]);
    const m2 = MONTH_LOOKUP[twoFullDates[4].toLowerCase()];
    const d2 = Number(twoFullDates[5]);
    const y2 = Number(twoFullDates[6]);
    if (m1 !== undefined && m2 !== undefined) {
      const start = toDateKey(y1, m1, d1);
      const end = toDateKey(y2, m2, d2);
      return start <= end ? { start, end } : { start: end, end: start };
    }
  }

  // Single "Month DD, YYYY" or "Month DD YYYY"
  const singleMonthFirst = cleaned.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/i);
  if (singleMonthFirst) {
    const month = MONTH_LOOKUP[singleMonthFirst[1].toLowerCase()];
    const day = Number(singleMonthFirst[2]);
    const year = Number(singleMonthFirst[3]);
    if (month !== undefined && day >= 1 && day <= 31) {
      const key = toDateKey(year, month, day);
      return { start: key, end: key };
    }
  }

  // Single "DD Month YYYY"
  const singleDayFirst = cleaned.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/i);
  if (singleDayFirst) {
    const day = Number(singleDayFirst[1]);
    const month = MONTH_LOOKUP[singleDayFirst[2].toLowerCase()];
    const year = Number(singleDayFirst[3]);
    if (month !== undefined && day >= 1 && day <= 31) {
      const key = toDateKey(year, month, day);
      return { start: key, end: key };
    }
  }

  return null;
}

/**
 * Extracts explicit dates with year mentioned inside notice title/text
 * (e.g. "Join us on November 7, 2026...").
 */
export function extractMentionedDateRangesFromText(text) {
  if (!text || typeof text !== 'string') return [];
  const results = [];
  const monthNamesPattern =
    'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec';
  const regex = new RegExp(
    `\\b(${monthNamesPattern})\\s+(\\d{1,2})(?:\\s*(?:-|–|to)\\s*(\\d{1,2}))?,?\\s+(\\d{4})\\b`,
    'gi'
  );

  let match;
  while ((match = regex.exec(text)) !== null) {
    const month = MONTH_LOOKUP[match[1].toLowerCase()];
    const day1 = Number(match[2]);
    const day2 = match[3] ? Number(match[3]) : day1;
    const year = Number(match[4]);
    if (month !== undefined && day1 >= 1 && day1 <= 31 && day2 >= 1 && day2 <= 31) {
      const start = toDateKey(year, month, day1);
      const end = toDateKey(year, month, day2);
      results.push(start <= end ? { start, end } : { start: end, end: start });
    }
  }

  return results;
}

export function getNoticeDateRanges(notice, timeZone = 'local') {
  const ranges = [];
  const seen = new Set();

  const pushUnique = (range) => {
    if (!range || !range.start || !range.end) return;
    const id = `${range.start}:${range.end}`;
    if (!seen.has(id)) {
      seen.add(id);
      ranges.push(range);
    }
  };

  if (notice?.timestamp) {
    const postedKey = formatDateKeyInTimeZone(notice.timestamp, timeZone);
    if (postedKey) {
      pushUnique({ start: postedKey, end: postedKey });
    }
  }

  if (notice?.eventDate) {
    const parsed = parseEventDateRange(notice.eventDate);
    if (parsed) pushUnique(parsed);
  }

  const combinedText = [notice?.articleTitle, notice?.text].filter(Boolean).join(' ');
  extractMentionedDateRangesFromText(combinedText).forEach(pushUnique);

  return ranges;
}

export function getEventDateRange(event) {
  if (!event?.date) return null;
  return parseEventDateRange(event.date);
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && aEnd >= bStart;
}

export function createDefaultCalendarFilter(timeZone = 'local') {
  const { year, month } = getYearMonthInTimeZone(new Date(), timeZone);
  return {
    mode: 'all', // 'all' | 'month' | 'date' | 'range'
    year,
    month,
    startDate: null,
    endDate: null,
    timeframe: 'all', // 'all' | 'past' | 'upcoming'
    dateSort: 'default', // 'default' | 'asc' | 'desc'
    eventType: 'all', // 'all' | 'internal' | 'external'
    timeZone
  };
}

export function isCalendarFilterActive(filter) {
  if (!filter) return false;
  return (
    filter.mode !== 'all' ||
    filter.timeframe !== 'all' ||
    filter.dateSort !== 'default' ||
    (filter.eventType && filter.eventType !== 'all')
  );
}

export function getCalendarFilterTargetRange(filter) {
  if (!filter || filter.mode === 'all') return null;
  if (filter.mode === 'month') {
    const { startKey, endKey } = getMonthBounds(filter.year, filter.month);
    return { start: startKey, end: endKey };
  }
  if (filter.mode === 'date' && filter.startDate) {
    return { start: filter.startDate, end: filter.startDate };
  }
  if (filter.mode === 'range' && filter.startDate && filter.endDate) {
    return filter.startDate <= filter.endDate
      ? { start: filter.startDate, end: filter.endDate }
      : { start: filter.endDate, end: filter.startDate };
  }
  return null;
}

export function matchesCalendarFilter(ranges, filter) {
  if (!filter) return true;
  const list = Array.isArray(ranges) ? ranges : ranges ? [ranges] : [];
  if (list.length === 0) return filter.mode === 'all' && filter.timeframe === 'all';

  const targetRange = getCalendarFilterTargetRange(filter);
  const todayKey = formatDateKeyInTimeZone(Date.now(), filter.timeZone);

  return list.some((r) => {
    if (!r || !r.start || !r.end) return false;

    if (targetRange && !rangesOverlap(r.start, r.end, targetRange.start, targetRange.end)) {
      return false;
    }

    if (filter.timeframe === 'past' && todayKey) {
      if (r.end >= todayKey) return false;
    } else if (filter.timeframe === 'upcoming' && todayKey) {
      if (r.end < todayKey) return false;
    }

    return true;
  });
}

export function formatCalendarSummary(filter) {
  if (!filter) return 'All dates';
  const parts = [];

  if (filter.mode === 'month') {
    parts.push(`${MONTH_SHORT_NAMES[filter.month]} ${filter.year}`);
  } else if (filter.mode === 'date' && filter.startDate) {
    parts.push(formatDateKeyLabel(filter.startDate, true));
  } else if (filter.mode === 'range' && filter.startDate && filter.endDate) {
    parts.push(formatRangeLabel(filter.startDate, filter.endDate));
  }

  if (filter.timeframe === 'past') {
    parts.push('Past');
  } else if (filter.timeframe === 'upcoming') {
    parts.push('Upcoming');
  }

  if (filter.eventType === 'internal') {
    parts.push('Internal');
  } else if (filter.eventType === 'external') {
    parts.push('External');
  }

  if (parts.length === 0) {
    if (filter.dateSort === 'asc') return 'Oldest first';
    if (filter.dateSort === 'desc') return 'Newest first';
    return 'All dates';
  }

  return parts.join(' · ');
}

export function buildCalendarDayActivityMap(announcements = [], events = [], timeZone = 'local') {
  const map = new Map();

  const bumpDay = (key, field) => {
    const existing = map.get(key) || { notices: 0, events: 0 };
    existing[field] += 1;
    map.set(key, existing);
  };

  const addRangeToMap = (range, field) => {
    const start = parseDateKey(range.start);
    const end = parseDateKey(range.end);
    if (!start || !end) return;

    const startMs = Date.UTC(start.year, start.month, start.day);
    const endMs = Date.UTC(end.year, end.month, end.day);
    const maxDays = 60;
    const totalDays = Math.min(maxDays, Math.round((endMs - startMs) / 86400000) + 1);

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(startMs + i * 86400000);
      const key = toDateKey(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      bumpDay(key, field);
    }
  };

  announcements.forEach((notice) => {
    const ranges = getNoticeDateRanges(notice, timeZone);
    ranges.forEach((r) => addRangeToMap(r, 'notices'));
  });

  events.forEach((evt) => {
    const range = getEventDateRange(evt);
    if (range) addRangeToMap(range, 'events');
  });

  return map;
}
