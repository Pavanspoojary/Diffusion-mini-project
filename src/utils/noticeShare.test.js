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
    '*Workshop*\n\nJan 12 · 9 AM\nLab\nRegister by Jan 10\n\nIEEE\nhttps://hub.example/events#event-e2');
});

test('uploaded image data becomes a file and non-image responses are rejected', async () => {
  const file = await bannerFile('data:image/png;base64,iVBORw0KGgo=');
  assert.equal(file.type, 'image/png');
  assert.equal(file.size, 8);
  await assert.rejects(bannerFile('data:text/html,NotFound'), /Unsupported image/);
});
