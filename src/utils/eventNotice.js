export function eventNotice(event) {
  const scope = event.type === 'internal' ? 'On campus' : 'External';
  const deadline = event.deadline && event.deadline !== 'Registration open'
    ? `Register by ${event.deadline}` : '';
  return {
    id: `notice-${event.id}`,
    branch: 'ALL',
    category: 'Events',
    articleTitle: event.title,
    text: [
      [scope, event.date, event.time].filter(Boolean).join(' · '),
      event.venue,
      `Organized by ${event.organizer}`,
      deadline,
      event.description
    ].filter(Boolean).join('\n'),
    media: event.poster || event.banner || null,
    mediaKind: event.poster || event.banner ? 'image' : null,
    linkUrl: event.link,
    linkLabel: 'Register'
  };
}
