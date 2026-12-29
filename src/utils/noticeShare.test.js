import test from 'node:test';
import assert from 'node:assert/strict';
import { shareUrlFor, whatsappMessage, bannerFile } from './noticeShare.js';

const origin = 'https://hub.example';
const item = { id: 'post-1', author: 'Faculty Coordinator', branch: 'AI&DS', category: 'Academic' };
const url = shareUrlFor(item, origin);

test('legacy titles keep deadlines and a single direct link', () => {
  assert.equal(whatsappMessage({ ...item, text: 'Project review: Submit before Monday 5:00 PM.' }, url),
    '*Project review*\n\nSubmit before Monday 5:00 PM.\n\nFaculty Coordinator · AI&DS\nhttps://hub.example/#notice-post-1');
});

test('avoid repeating the title, author and generic audience', () => {
  const text = 'Lab schedule\nFaculty Coordinator invites you at 9:30 AM.\nBring ID & notes.';
  const message = whatsappMessage({ ...item, articleTitle: 'Lab schedule', branch: 'ALL', text }, url);
  assert.equal(message, `*Lab schedule*\n\nFaculty Coordinator invites you at 9:30 AM.\nBring ID & notes.\n\n${url}`);
});

test('event captions prioritize schedule, venue and deadline', () => {
  const event = { title: 'Workshop', date: 'Jan 12', time: '9 AM', venue: 'Lab', deadline: 'Jan 10', organizer: 'IEEE' };
  const saved = { isSavedEvent: true, eventId: 'e2', event };
  assert.equal(whatsappMessage(saved, shareUrlFor(saved, origin)),
    '*Workshop*\n\n*Date:* Jan 12\n*Time:* 9 AM\n*Venue:* Lab\n*Register by:* Jan 10\n*Host:* IEEE\n\nhttps://hub.example/events#event-e2');
});

test('uploaded image data becomes a file and non-image responses are rejected', async () => {
  const file = await bannerFile('data:image/png;base64,iVBORw0KGgo=');
  assert.equal(file.type, 'image/png');
  assert.equal(file.size, 8);
  await assert.rejects(bannerFile('data:text/html,NotFound'), /Unsupported image/);
});

test('event notices keep multiline details tidy and omit missing fields', () => {
  const event = { title: 'Demo\n Workshop', time: 'Hybrid Mode', venue: 'Lab\n  B', deadline: 'Registration open' };
  assert.equal(whatsappMessage({ event, text: 'Duplicate schedule' }, url),
    `*Demo Workshop*\n\n*Format:* Hybrid Mode\n*Venue:* Lab B\n\n${url}`);
});
