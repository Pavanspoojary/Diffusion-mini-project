import test from 'node:test';
import assert from 'node:assert/strict';
import { shareUrlFor, whatsappMessage } from './noticeShare.js';

const origin = 'https://hub.example';
const item = { id: 'post-1', author: 'Faculty Coordinator', branch: 'AI&DS', category: 'Academic' };
const url = shareUrlFor(item, origin);

test('WhatsApp separates a legacy headline and preserves times and instructions', () => {
  assert.equal(whatsappMessage({ ...item, text: 'Project review: Submit before Monday 5:00 PM.' }, url),
    '*Project review*\nFaculty Coordinator · AI&DS\n\nSubmit before Monday 5:00 PM.\n\nView notice on SMVITM Campus Hub\nhttps://hub.example/#notice-post-1');
});

test('explicit titles, multiple departments and line breaks survive sharing', () => {
  const text = 'Meet at 9:30 AM.\nBring ID & notes.';
  const message = whatsappMessage({ ...item, articleTitle: 'Lab schedule', branch: 'CS,EC', text }, url);
  assert.ok(message.startsWith(`*Lab schedule*\nFaculty Coordinator · CS, EC\n\n${text}`));
  assert.ok(whatsappMessage({ ...item, text }, url).startsWith('*Academic notice*'));
});

test('saved events link to the event and all-campus notices use a readable audience', () => {
  const event = { ...item, branch: 'ALL', isSavedEvent: true, eventId: 'e2', articleTitle: 'Workshop' };
  const message = whatsappMessage(event, shareUrlFor(event, origin));
  assert.ok(message.includes('All departments'));
  assert.ok(message.endsWith('View event on SMVITM Campus Hub\nhttps://hub.example/events#event-e2'));
});
