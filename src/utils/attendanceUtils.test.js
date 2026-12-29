import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_EVENTS } from '../data/initialData.js';
import { getEventAttendanceCode, buildAttendanceQrPayload } from './attendanceUtils.js';

test('campus QR and manual codes agree and have six distinct-phase digits', () => {
  for (const event of INITIAL_EVENTS.filter(item => item.type === 'internal')) {
    const entry = getEventAttendanceCode(event);
    assert.notEqual(entry, getEventAttendanceCode(event, 'exit'));
    for (const phase of ['entry', 'exit']) {
      const code = getEventAttendanceCode(event, phase);
      assert.match(code, /^\d{6}$/);
      assert.equal(JSON.parse(buildAttendanceQrPayload(event, phase)).code, code);
    }
  }
});
