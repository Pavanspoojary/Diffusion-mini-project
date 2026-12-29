import test from 'node:test';
import assert from 'node:assert/strict';
import { registrationLink } from './urlUtils.js';
import { eventNotice } from './eventNotice.js';

test('event notices preserve registration details without exposing attendance', () => {
  const event = {
    id: 'evt-42', title: 'Robotics', type: 'internal', date: 'Jan 12', time: '10 AM',
    organizer: 'IEEE', venue: 'SMVITM', poster: 'poster.jpg', link: 'https://example.org',
    deadline: 'Jan 10', attendance: [{ usn: 'private' }]
  };
  const notice = eventNotice(event);
  assert.equal(notice.id, 'notice-evt-42');
  assert.equal(notice.articleTitle, event.title);
  assert.equal(notice.linkUrl, event.link);
  assert.equal(notice.media, event.poster);
  assert.match(notice.text, /On campus · Jan 12 · 10 AM/);
  assert.match(notice.text, /Register by Jan 10/);
  assert.ok(!('attendance' in notice));
  const external = eventNotice({ ...event, type: 'external', deadline: 'Registration open' });
  assert.match(external.text, /^External/);
  assert.doesNotMatch(external.text, /Register by/);
});

test('registration links stay optional and preserve custom form URLs', () => {
  const url = 'https://forms.gle/example?event=42';
  assert.equal(registrationLink(url), url);
  for (const invalid of ['', null, 'javascript:alert(1)', 'invalid']) {
    assert.equal(registrationLink(invalid), null);
  }
});
