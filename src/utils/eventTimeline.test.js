import test from 'node:test';
import assert from 'node:assert/strict';
import { attendanceStatus, partitionEvents, checkoutSchedule } from './eventTimeline.js';

const event = { date: 'Nov 07, 2026', time: '10:00 AM - 04:30 PM', deadline: 'Nov 06, 2026 05:00 PM' };
const at = time => Date.parse(time + '+05:30');

test('registration closes before attendance ends', () => {
  const deadline = at('2026-11-06T17:00');
  const end = at('2026-11-07T16:30');
  assert.equal(partitionEvents([event], deadline - 1).nextChange, deadline);
  const { active, nextChange } = partitionEvents([event], deadline);
  assert.equal(active[0].registrationClosed, true);
  assert.equal(nextChange, end);
  assert.equal(partitionEvents([event], end).past[0].event, event);
});

test('campus midnight, overnight ranges, duration and deadline fallback', () => {
  for (const [data, end] of [
    [{ date: 'Dec 31 - Jan 02, 2027' }, '2027-01-03T00:00'],
    [{ date: '2026-12-31', time: '23:00 – 01:00' }, '2027-01-01T01:00'],
    [{ date: 'Jan 08 - 09, 2027', time: '36 Hours Non-Stop (Starts 09:00 AM)' }, '2027-01-09T21:00'],
    [{ date: 'TBA', deadline: 'Dec 01, 2026 (Extended)' }, '2026-12-02T00:00']
  ]) {
    assert.equal(partitionEvents([data], at(end) - 1).nextChange, at(end));
    assert.equal(partitionEvents([data], at(end)).active.length, 0);
  }
});

test('latest first across years, unknown dates stay active', () => {
  const { past, active } = partitionEvents([event, { date: 'Feb 30, 2026' }, { date: '2027-02-12' }], at('2028-01-01T00:00'));
  assert.deepEqual(past.map(item => item.date), ['2027-02-12', '2026-11-07']);
  assert.equal(active.length, 1);
});

test('cached Hyderabad hackfest stays outside campus attendance', () => {
  const cached = { ...event, id: 'evt-cmr-hackfest-2027', type: 'internal', attendance: [{ usn: 'DEMO' }] };
  const { active } = partitionEvents([cached], at('2026-11-06T12:00'));
  assert.equal(active[0].type, 'external');
  assert.deepEqual(active[0].attendance, []);
  assert.equal(cached.attendance.length, 1);
});

test('event editor dates and time ranges use campus time across years', () => {
  const item = { date: 'Dec 31, 2026 – Jan 1, 2027', time: '9:30 PM – 1:00 AM', deadline: 'Dec 31, 2026 6:00 PM' };
  const result = partitionEvents([item], at('2026-12-31T18:00'));
  assert.equal(result.active[0].registrationClosed, true);
  assert.equal(result.nextChange, at('2027-01-01T01:00'));
});

test('campus entry and exit boundaries refresh without reopening the page', () => {
  const campus = { ...event, type: 'internal' };
  const start = at('2026-11-07T10:00');
  const end = at('2026-11-07T16:30');
  const cutoff = at('2026-11-07T17:00');
  const timeline = now => partitionEvents([campus], now);
  assert.equal(timeline(start - 1).nextChange, start);
  assert.ok(attendanceStatus(campus, start - 1).entry);
  assert.ok(attendanceStatus(campus, start - 1).exit);
  assert.equal(attendanceStatus(campus, start).entry, '');
  assert.equal(timeline(start).nextChange, end);
  assert.equal(attendanceStatus(campus, end - 1).entry, '');
  assert.ok(attendanceStatus(campus, end).entry);
  assert.equal(timeline(end).nextChange, cutoff);
  assert.equal(timeline(end).active[0].registrationClosed, true);
  assert.equal(attendanceStatus(campus, cutoff - 1).exit, '');
  assert.ok(attendanceStatus(campus, cutoff).exit);
  assert.equal(timeline(cutoff).past.length, 1);
});

test('attendance follows IST across midnight and multi-day schedules', () => {
  for (const [date, time, start, until] of [
    ['2027-01-01', 'All day', '2027-01-01T00:00', '2027-01-02T00:30'],
    ['2027-01-01', '23:00 – 01:00', '2027-01-01T23:00', '2027-01-02T01:30'],
    ['Jan 1, 2027 – Jan 3, 2027', '12:00 PM – 12:15 AM', '2027-01-01T12:00', '2027-01-03T00:45']
  ]) {
    const status = attendanceStatus({ type: 'internal', date, time }, at(start));
    assert.equal(status.starts, at(start));
    assert.equal(status.until, at(until));
  }
  assert.ok(attendanceStatus({ ...event, type: 'external' }, at('2026-11-07T12:00')).entry);
  assert.ok(attendanceStatus({ ...event, type: 'internal', time: 'TBA' }).exit);
});


test('checkout reminders follow the grace deadline and skip missed reminders', () => {
  const until = at('2026-11-07T17:00');
  const checked = { usn: '24AD023', checkIn: '10:15 AM', status: 'Checked In', checkOut: 'In Progress' };
  function schedule(minutes, record = checked, usn = '24ad023') {
    const now = until - minutes * 60000;
    const { active } = partitionEvents([{ ...event, type: 'internal', attendance: [record] }], now);
    return checkoutSchedule(active, usn, now);
  }
  assert.deepEqual(schedule(61), { due: [], next: until - 60 * 60000 });
  for (const [remaining, stage, next] of [[60,60,30], [30,30,10], [16,30,10], [10,10,0]]) {
    const result = schedule(remaining);
    assert.deepEqual(result.due.map(r => r.stage), [stage]);
    assert.equal(result.next, until - next * 60000);
  }
  assert.equal(schedule(0).due.length, 0);
  assert.equal(schedule(10, checked, '24AD024').due.length, 0);
  assert.equal(schedule(10, { ...checked, status: 'Completed' }).due.length, 0);
  assert.equal(schedule(10, { ...checked, checkOut: '04:45 PM' }).due.length, 0);
  assert.equal(schedule(10, { ...checked, checkIn: null }).due.length, 0);
});
