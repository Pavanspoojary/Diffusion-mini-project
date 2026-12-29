export function getEventAttendanceCode(evt, type = 'entry') {
  if (!evt?.id) return '';
  const seed = `${evt.id}:${evt.qrPayload || evt.title}:${type}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0)
    .toString(36)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .padStart(4, '0')
    .slice(-4);
  return `${type === 'exit' ? 'EX' : 'IN'}${suffix}`;
}

export function buildAttendanceQrPayload(evt, type = 'entry') {
  const activeCode = getEventAttendanceCode(evt, type);
  return JSON.stringify({
    eventId: evt.id,
    eventTitle: evt.title,
    type,
    code: activeCode,
    token: `${evt.qrPayload || evt.id}_${type.toUpperCase()}_${Date.now()}`
  });
}

export function exportAttendanceCsv(evt) {
  if (!evt) return;
  const rows = [
    ['USN', 'Student Name', 'Check-In Time', 'Check-Out Time', 'Status'],
    ...(evt.attendance || []).map((a) => [a.usn, a.name, a.checkIn, a.checkOut, a.status])
  ];
  const csvContent =
    'data:text/csv;charset=utf-8,' +
    rows.map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.setAttribute('href', encodeURI(csvContent));
  link.setAttribute('download', `${String(evt.title || 'event').replace(/\s+/g, '_')}_Attendance.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
