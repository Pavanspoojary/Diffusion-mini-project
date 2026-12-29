import { parseBranchList } from './collegeAuth.js';

export function shareUrlFor(item, origin) {
  return item.isSavedEvent
    ? `${origin}/events#event-${item.eventId}`
    : `${origin}/#notice-${item.id}`;
}

export function whatsappMessage(item, url) {
  const branches = parseBranchList(item.branch);
  const audience = branches.includes('ALL') ? 'All departments' : branches.join(', ');
  let title = item.articleTitle?.trim();
  let body = (item.text || '').trim();

  // Older notices use a short heading followed by a colon in the body.
  const heading = !title && body.match(/^([^.!?:\n]{4,100}):[ \t]+(?=\S)/);
  if (heading) {
    title = heading[1].trim();
    body = body.slice(heading[0].length);
  }
  const event = item.isSavedEvent || item.category === 'Events';
  const headline = title || (event ? 'Campus event' : `${item.category || 'Campus'} notice`);
  const byline = [item.author, audience].filter(Boolean).join(' · ');
  const action = event ? 'View event' : 'View notice';
  return [
    `*${headline}*\n${byline}`,
    body,
    `${action} on SMVITM Campus Hub\n${url}`
  ].filter(Boolean).join('\n\n');
}
