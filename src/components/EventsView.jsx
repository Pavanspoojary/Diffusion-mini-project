// sloppy-allow-file: WORD_BUDGET_EXCEEDED, AX-01
import { SMVITM_MAPS_URL } from '../utils/campusLocation';
import CampusMenuButton from './CampusMenuButton';
import React, { useState, useMemo, useEffect } from 'react';
import {
  IconQR, IconExternal, IconMedia, IconSidebarToggle, IconNotifications,
  IconTrash, IconSearch, IconClose, IconCalendar, IconClock, IconPin, IconChevronDown,
  IconBookmarkAction, IconShare
} from './Icons';
import './EventsView.css';
import CalendarFilterDropdown from './CalendarFilterDropdown';
import {
  MONTH_SHORT_NAMES,
  createDefaultCalendarFilter,
  isCalendarFilterActive,
  getEventDateRange,
  matchesCalendarFilter,
  buildCalendarDayActivityMap
} from '../utils/calendarUtils';
import { sanitizeHref } from '../utils/urlUtils';

export default function EventsView({
  events,
  pastEvents,
  currentUser,
  onOpenAttendance,
  onOpenCreateEvent,
  onOpenImage,
  searchQuery = '',
  setSearchQuery,
  isSidebarHidden,
  onToggleSidebar,
  unreadCount = 0,
  onOpenNotifications,
  isHeaderHidden = false,
  onDeleteEvent,
  savedEventIds = [],
  onToggleSaveEvent,
  onShareEvent,
  focusedEventTarget = null,
  onClearFocusedEvent
}) {
  const [activeTab, setActiveTab] = useState('internal');
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState(null);
  const [highlightedEventId, setHighlightedEventId] = useState(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [calendarFilter, setCalendarFilter] = useState(() => createDefaultCalendarFilter('local'));

  const sharedId = window.location.hash.match(/^#event-(.+)$/)?.[1];
  const sharedEvent = events.find(event => event.id === sharedId);
  const sharedTab = sharedEvent?.type || (pastEvents.some(entry => entry.event.id === sharedId) ? 'timeline' : null);

  useEffect(() => {
    if (!sharedTab || focusedEventTarget) return;
    setActiveTab(sharedTab);
    const frame = requestAnimationFrame(() => document.getElementById(`event-${sharedId}`)?.scrollIntoView({ block: 'center' }));
    return () => cancelAnimationFrame(frame);
  }, [sharedId, sharedTab]);

  useEffect(() => {
    if (!focusedEventTarget || !focusedEventTarget.id) return undefined;
    const { id, tab } = focusedEventTarget;
    if (tab && (tab === 'internal' || tab === 'external' || tab === 'timeline')) {
      setActiveTab(tab);
    }
    if (searchQuery) setSearchQuery?.('');
    if (isCalendarFilterActive(calendarFilter)) {
      setCalendarFilter(createDefaultCalendarFilter('local'));
    }
    setHighlightedEventId(id);

    const scrollTimer = setTimeout(() => {
      const el = document.getElementById(`event-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);

    const clearTimer = setTimeout(() => {
      setHighlightedEventId((prev) => (prev === id ? null : prev));
      onClearFocusedEvent?.();
    }, 1800);

    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [focusedEventTarget?.seq]);
  const isCalActive = isCalendarFilterActive(calendarFilter);
  const searchTerm = searchQuery.trim().toLowerCase();
  const canCreateEvent = currentUser.roleKey !== 'student';
  const primaryInternalEvent = events.find((evt) => evt.type === 'internal') || null;

  const timeline = activeTab === 'timeline';
  const matches = (event) => !searchTerm ||
    [event.title, event.organizer, event.venue].some((value) => value?.toLowerCase().includes(searchTerm));

  const eventsActivityMap = useMemo(() => {
    const scopeType = calendarFilter?.eventType || 'all';
    const pool = events.filter((evt) => {
      if (scopeType !== 'all' && evt.type !== scopeType) return false;
      return evt.type === activeTab;
    });
    return buildCalendarDayActivityMap([], pool, calendarFilter.timeZone);
  }, [events, activeTab, calendarFilter?.eventType, calendarFilter.timeZone]);

  const filteredEvents = useMemo(() => {
    const scopeType = calendarFilter?.eventType || 'all';
    const list = events.filter((event) => {
      if (event.type !== activeTab) return false;
      if (scopeType !== 'all' && event.type !== scopeType) return false;
      if (!matches(event)) return false;
      if (isCalActive) {
        const range = getEventDateRange(event);
        if (!range || !matchesCalendarFilter([range], calendarFilter)) return false;
      }
      return true;
    });
    if (calendarFilter?.dateSort === 'asc' || calendarFilter?.dateSort === 'desc') {
      const dir = calendarFilter.dateSort === 'asc' ? 1 : -1;
      return [...list].sort((a, b) => {
        const ra = getEventDateRange(a)?.start || '';
        const rb = getEventDateRange(b)?.start || '';
        return ra.localeCompare(rb) * dir;
      });
    }
    return list;
  }, [events, activeTab, searchTerm, isCalActive, calendarFilter]);

  return (
    <div className="events-view">
      {/* Sticky Top Header */}
      <div className={`sticky-header ${isHeaderHidden ? 'header-hidden' : ''}`}>
        <div className="header-top-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isSidebarHidden && (
              <button
                type="button"
                className="sidebar-hide-btn desktop-only"
                onClick={onToggleSidebar}
                title="Show side navigation (Press [)"
                aria-label="Show side navigation"
              >
                <IconSidebarToggle style={{ width: 18, height: 18 }} />
              </button>
            )}
            <CampusMenuButton onOpen={onToggleSidebar} />
            <div className="header-title-block">
              <h1 className="header-main-title">Events</h1>
              <span className="header-sub-title">Internal QR Attendance & External Opportunities</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!timeline && (primaryInternalEvent || currentUser.roleKey === 'student') && (
              <button
                type="button"
                className="header-notif-btn event-qr-top-btn"
                onClick={() => onOpenAttendance(primaryInternalEvent)}
                title="Attendance"
                aria-label="Attendance"
              >
                <IconQR style={{ width: 18, height: 18 }} />
              </button>
            )}
            <button
              type="button"
              className="header-notif-btn event-search-toggle"
              aria-label={isSearchOpen ? 'Close event search' : 'Search events'}
              aria-expanded={isSearchOpen}
              aria-controls="event-search"
              onClick={() => {
                if (isSearchOpen) setSearchQuery('');
                setIsSearchOpen(!isSearchOpen);
              }}
            >
              {isSearchOpen ? <IconClose /> : <IconSearch />}
            </button>
            {onOpenNotifications && (
              <button
                type="button"
                className="header-notif-btn"
                onClick={onOpenNotifications}
                title="Notifications"
                aria-label="Notifications"
              >
                <IconNotifications style={{ width: 19, height: 19 }} />
                {unreadCount > 0 && <span className="badge-dot" style={{ top: 2, right: 2 }} />}
              </button>
            )}
            {canCreateEvent && (
              <button
                type="button"
                className="btn-primary-post desktop-only"
                onClick={onOpenCreateEvent}
                style={{ fontSize: 13, padding: '6px 14px' }}
              >
                + Create Event
              </button>
            )}
          </div>
        </div>

        <div id="event-search" className="event-search" hidden={!isSearchOpen}>
          <IconSearch />
          {isSearchOpen && (
            <input
              type="search"
              aria-label="Filter events"
              placeholder="Search events, organizers, or venues"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              autoFocus
            />
          )}
        </div>

        <div className="tabs-bar" role="group" aria-label="Event type">
          {Object.entries({ internal: 'On campus', external: 'External', timeline: 'Timeline' })
            .map(([key, label]) => (
              <button key={key} type="button" className={`tab-item ${activeTab === key ? 'active' : ''}`}
                aria-pressed={activeTab === key} onClick={() => setActiveTab(key)}>
                <span className="tab-label">{label}</span>
                {activeTab === key && <div className="tab-active-indicator" />}
              </button>
            ))}
        </div>
      </div>

      {/* Events List */}
      <section className="events-stream" aria-label="Events Feed">
        {!timeline && (
          <div className="events-date-toolbar">
            <span className="events-date-count">
              {filteredEvents.length} {filteredEvents.length === 1 ? 'event' : 'events'}
            </span>
            <CalendarFilterDropdown
              value={calendarFilter}
              onChange={setCalendarFilter}
              activityMap={eventsActivityMap}
            />
          </div>
        )}
        {timeline ? (
          <EventTimeline
            entries={pastEvents}
            matches={matches}
            onOpenImage={onOpenImage}
            calendarFilter={calendarFilter}
            setCalendarFilter={setCalendarFilter}
            highlightedEventId={highlightedEventId}
          />
        ) : filteredEvents.length === 0 ? (
          <div style={{ padding: '64px 24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
              {searchTerm ? 'No events match your search' : activeTab === 'internal' ? 'No campus events' : 'No external events'}
            </h3>
            <p style={{ fontSize: 14 }}>Try adjusting your search criteria or switch to another tab.</p>
          </div>
        ) : (
          filteredEvents.map((evt, idx) => {
            const canDelete =
              Boolean(currentUser) &&
              (currentUser.roleKey === 'admin' ||
                evt.creatorId === currentUser.id ||
                evt.organizer === currentUser.name ||
                ((currentUser.roleKey === 'faculty' || currentUser.roleKey === 'coordinator') && evt.type === 'internal'));

            return (
              <article
                key={evt.id}
                id={`event-${evt.id}`}
                className={`event-card ${highlightedEventId === evt.id ? 'event-card-highlight' : ''}`}
              >
                {/* Competition Highlight Banner */}
                {(evt.banner || evt.poster) && (
                  <button
                    type="button"
                    className={`event-highlight-banner ${!evt.banner ? 'event-poster-only' : ''}`}
                    aria-label={`View full poster flyer for ${evt.title}`}
                    title="Click to view full poster flyer in lightbox"
                    onClick={() => onOpenImage(evt.poster || evt.banner)}
                  >
                    <img
                      src={evt.banner || evt.poster}
                      alt=""
                      className="event-highlight-banner-img"
                      loading={idx === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                    />

                    {/* Full Flyer Lightbox Action Pill */}
                    <span className="event-highlight-hint">
                      <IconMedia style={{ width: 12, height: 12 }} />
                      <span>View flyer</span>
                    </span>
                  </button>
                )}

                <div className="event-header">
                  <div className="event-heading">
                    {evt.badge && <p className="event-category">{evt.badge}</p>}
                    <h2 className="event-title">
                      {evt.title}
                    </h2>
                    <p className="event-organizer">{evt.organizer}</p>
                  </div>

                  {canDelete && onDeleteEvent && (
                    <button
                      type="button"
                      className="btn-event-delete"
                      onClick={() => setConfirmDeleteEvent(evt)}
                      aria-label="Delete event"
                      title="Delete event"
                    >
                      <IconTrash style={{ width: 14, height: 14 }} />
                      <span>Delete</span>
                    </button>
                  )}
                </div>

                {/* Event Metadata Grid */}
                <dl className="event-meta-grid">
                  {[
                    ['Date', evt.date, IconCalendar],
                    ['Time', evt.time, IconClock],
                    ['Venue', evt.venue, IconPin],
                    ['Register by', evt.deadline, IconCalendar]
                  ].filter(([, value]) => value).map(([label, value, Icon]) => (
                    <div className="event-meta-item" key={label}>
                      <Icon aria-hidden="true" />
                      <dt className="meta-label">{label}</dt>
                      <dd className="meta-value">{label === 'Venue' && evt.type === 'internal'
                        ? <a href={SMVITM_MAPS_URL} target="_blank" rel="noopener noreferrer">{value} ↗</a>
                        : value}</dd>
                    </div>
                  ))}
                </dl>

                {/* Event Action Suite */}
                {(evt.registrationClosed || sanitizeHref(evt.link)) && (
                  <div className="event-actions-bar">
                    <div className="event-action-buttons">
                      {evt.registrationClosed ? (
                        <span className="registration-closed">Registration closed</span>
                      ) : (
                        <a href={sanitizeHref(evt.link)} target="_blank" rel="noopener noreferrer" className="btn-event-register">
                          Register <IconExternal style={{ width: 14, height: 14 }} />
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {evt.description && (
                  <details className="event-details">
                    <summary>About this event <IconChevronDown aria-hidden="true" /></summary>
                    <p className="post-text">{evt.description}</p>
                  </details>
                )}

                <div className="event-card-footer">
                  <span className={`event-footer-scope ${evt.type === 'internal' ? 'internal' : 'external'}`}>
                    {evt.type === 'internal' ? 'On campus' : 'External'}
                  </span>
                  <div className="event-footer-actions">
                    {onToggleSaveEvent && (
                      <button
                        type="button"
                        className={`event-footer-btn ${savedEventIds.includes(evt.id) ? 'saved' : ''}`}
                        onClick={() => onToggleSaveEvent(evt.id)}
                        aria-label={savedEventIds.includes(evt.id) ? 'Remove event from saved' : 'Save event'}
                        aria-pressed={savedEventIds.includes(evt.id)}
                        title={savedEventIds.includes(evt.id) ? 'Saved' : 'Save event'}
                      >
                        <IconBookmarkAction filled={savedEventIds.includes(evt.id)} style={{ width: 17, height: 17 }} />
                        <span>{savedEventIds.includes(evt.id) ? 'Saved' : 'Save'}</span>
                      </button>
                    )}
                    {onShareEvent && (
                      <button
                        type="button"
                        className="event-footer-btn"
                        onClick={() => onShareEvent(evt)}
                        aria-label={`Share ${evt.title}`}
                        title="Share event"
                      >
                        <IconShare style={{ width: 17, height: 17 }} />
                        <span>Share</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Delete Event Confirmation Modal */}
      {confirmDeleteEvent && (
        <div
          className="confirm-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-event-title"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setConfirmDeleteEvent(null);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteEvent(null);
          }}
        >
          <div className="confirm-modal-box">
            <h3 id="confirm-delete-event-title" className="confirm-modal-title">Delete event?</h3>
            <p className="confirm-modal-desc">
              &quot;{confirmDeleteEvent.title}&quot; will be permanently removed. This action cannot be undone.
            </p>
            <div className="confirm-modal-actions">
              <button
                type="button"
                className="btn-confirm-delete"
                onClick={() => {
                  onDeleteEvent(confirmDeleteEvent.id);
                  setConfirmDeleteEvent(null);
                }}
              >
                Delete Event
              </button>
              <button
                type="button"
                className="btn-confirm-cancel"
                onClick={() => setConfirmDeleteEvent(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EventTimeline({ entries, matches, onOpenImage, calendarFilter, setCalendarFilter, highlightedEventId = null }) {
  const isCalActive = isCalendarFilterActive(calendarFilter);

  const activityMap = useMemo(() => {
    const scopeType = calendarFilter?.eventType || 'all';
    const matchingTypeEvents = entries
      .filter(({ event }) => scopeType === 'all' || event.type === scopeType)
      .map((e) => e.event);
    return buildCalendarDayActivityMap([], matchingTypeEvents, calendarFilter.timeZone);
  }, [entries, calendarFilter?.eventType, calendarFilter.timeZone]);

  const filteredEntries = useMemo(() => {
    const scopeType = calendarFilter?.eventType || 'all';
    const list = entries.filter(({ event, date }) => {
      if (scopeType !== 'all' && event.type !== scopeType) return false;
      if (!matches(event)) return false;
      if (isCalActive && !matchesCalendarFilter([{ start: date, end: date }], calendarFilter)) {
        return false;
      }
      return true;
    });
    if (calendarFilter?.dateSort === 'asc') {
      return [...list].sort((a, b) => a.date.localeCompare(b.date));
    }
    return list;
  }, [entries, matches, isCalActive, calendarFilter]);

  const years = [...new Set(filteredEntries.map((entry) => entry.date.slice(0, 4)))];

  return (
    <div className="event-history">
      <div className="history-toolbar">
        <h2>Event timeline</h2>
        <CalendarFilterDropdown
          value={calendarFilter}
          onChange={setCalendarFilter}
          activityMap={activityMap}
        />
      </div>
      {!entries.length && <p>Finished events will appear here automatically.</p>}
      {entries.length > 0 && filteredEntries.length === 0 && (
        <p>No events match the selected date filter.</p>
      )}
      {years.map((value) => {
        const items = filteredEntries.filter(({ date }) => date.startsWith(value));
        if (!items.length) return null;
        return (
          <section key={value}>
            <h3>{value}<span>{items.length} {items.length === 1 ? 'event' : 'events'}</span></h3>
            <ol>
              {items.map(({ event, date, deadlineOnly }) => (
                <li key={event.id} id={`event-${event.id}`}>
                  <time dateTime={date}>{MONTH_SHORT_NAMES[Number(date.slice(5, 7)) - 1]}<b>{date.slice(-2)}</b></time>
                  <article className={highlightedEventId === event.id ? 'event-card-highlight' : undefined}>
                    {(event.banner || event.poster) && (
                      <button type="button" aria-label={`View flyer for ${event.title}`}
                        onClick={() => onOpenImage(event.poster || event.banner)}>
                        <img loading="lazy" src={event.banner || event.poster} alt="" />
                      </button>
                    )}
                    <div className="history-body">
                      <span className={`history-kind ${event.type}`}>{event.type === 'internal' ? 'On campus' : 'External'}</span>
                      <h4>{event.title}</h4>
                      {deadlineOnly ? <p>Deadline · {event.deadline}</p> : (
                        <>
                          {event.date && <p><IconCalendar aria-hidden="true" />{event.date}</p>}
                          {event.time && <p><IconClock aria-hidden="true" />{event.time}</p>}
                        </>
                      )}
                      {event.venue && <p><IconPin aria-hidden="true" />{event.venue}</p>}
                      {(event.organizer || event.description) && (
                        <details>
                          <summary>Event details <IconChevronDown aria-hidden="true" /></summary>
                          {event.organizer && <strong>{event.organizer}</strong>}
                          {event.description && <div className="post-text">{event.description}</div>}
                        </details>
                      )}
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
