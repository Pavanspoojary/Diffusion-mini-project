import { parseBranchList } from './collegeAuth.js';

export function shareUrlFor(item, origin) {
  return item.isSavedEvent
    ? `${origin}/events#event-${item.eventId}`
    : `${origin}/#notice-${item.id}`;
}

export function whatsappMessage(item, url) {
  let title = item.articleTitle?.trim().replace(/\s+/g, ' ');
  let body = (item.text || '').trim().replace(/\n{3,}/g, '\n\n');
  // Older notices include the heading in the first line.
  const heading = !title && body.match(/^([^.!?:\n]{4,100}):[ \t]+(?=\S)/);
  if (heading) {
    title = heading[1].trim();
    body = body.slice(heading[0].length);
  }
  if (title && (body === title || body.startsWith(title + '\n'))) body = body.slice(title.length).trim();

  if (item.event) {
    const { date, time, venue, deadline, organizer } = item.event;
    const schedule = [date, time].filter(Boolean).join(' · ');
    const registration = deadline && deadline !== 'Registration open' ? `Register by ${deadline}` : '';
    body = [schedule, venue, registration].filter(Boolean).join('\n');
    return [`*${title || item.event.title}*`, body, [organizer, url].filter(Boolean).join('\n')].filter(Boolean).join('\n\n');
  }
  const branches = parseBranchList(item.branch);
  const author = item.author?.trim();
  const credit = author && !body.toLowerCase().includes(author.toLowerCase()) ? author : '';
  const audience = branches.includes('ALL') ? '' : branches.join(', ');
  const byline = [credit, audience].filter(Boolean).join(' · ');
  const headline = title || `${item.category?.split(',')[0] || 'Campus'} notice`;
  return [`*${headline}*`, body, [byline, url].filter(Boolean).join('\n')].filter(Boolean).join('\n\n');
}

export async function bannerFile(src, signal) {
  const response = await fetch(src, { signal, credentials: 'omit' });
  if (!response.ok) throw new Error('Image unavailable');
  const blob = await response.blob();
  if (!/^image\/(png|jpeg|webp|gif|avif)$/i.test(blob.type)) throw new Error('Unsupported image');
  const ext = blob.type === 'image/jpeg' ? 'jpg' : blob.type.split('/')[1];
  return new File([blob], `Campus-Hub.${ext}`, { type: blob.type });
}
