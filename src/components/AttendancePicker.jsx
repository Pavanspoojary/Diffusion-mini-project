import React, { useState, useMemo, useRef, useEffect } from 'react';
import { IconCalendar, IconChevronDown, IconPin } from './Icons';
import { SMVITM_CAMPUS_LABEL, SMVITM_MAPS_URL } from '../utils/campusLocation';
import { eventDates } from '../utils/eventTimeline';
import './AttendanceAdminView.css';

export default function AttendancePicker({ events, event, onSelect, disabled }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const picker = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = e => {
      if (!picker.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);
  const sorted = useMemo(() => events.map(item => ({
    item, date: eventDates(item.date)?.start || 'z',
    text: [item.title, item.date, item.organizer, item.venue].join(' ').toLowerCase()
  })).sort((a, b) => a.date.localeCompare(b.date)), [events]);
  const term = query.trim().toLowerCase();
  const matches = open ? sorted.filter(row => row.text.includes(term)) : [];

  return (
    <div className="attendance-event-picker">
      <span className="attendance-picker-label">On-campus events · {events.length}</span>
      <div ref={picker} className="attendance-picker-anchor">
      <button ref={trigger} type="button" className="attendance-event-select" aria-expanded={open}
        disabled={disabled} onClick={() => { setQuery(''); setOpen(!open); }}>
        {event.title}<IconChevronDown />
      </button>
      {open && (
        <div className="attendance-options" onKeyDown={e => {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); trigger.current.focus({ preventScroll: true }); }
        }}>
          <input autoFocus type="search" aria-label="Find a campus event" className="attendance-roster-search"
            placeholder="Search by event, date, room or organizer" value={query} onChange={e => setQuery(e.target.value)} />
          <div className="attendance-results">
            {matches.map(({ item }) => (
              <button type="button" key={item.id} aria-pressed={event.id === item.id}
                onClick={() => { onSelect(item.id); setOpen(false); trigger.current.focus({ preventScroll: true }); }}>
                {item.title}
                <small>{item.date} · {item.organizer}</small>
              </button>
            ))}
            {!matches.length && <p role="status">No matching events. Try another name or date.</p>}
          </div>
        </div>
      )}
      </div>
      <div className="attendance-event-meta">
        <span><IconCalendar />{event.date}{event.time && ' · ' + event.time}</span>
        <a href={SMVITM_MAPS_URL} target="_blank" rel="noopener noreferrer"><IconPin />{SMVITM_CAMPUS_LABEL} ↗</a>
      </div>
      {event.venue && event.venue !== SMVITM_CAMPUS_LABEL && <small>{event.venue}</small>}
    </div>
  );
}
