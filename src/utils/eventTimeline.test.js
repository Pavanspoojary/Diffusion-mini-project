import test from 'node:test';
import assert from 'node:assert/strict';
import { partitionEvents } from './eventTimeline.js';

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
